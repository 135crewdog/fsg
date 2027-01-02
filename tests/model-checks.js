// The checks every model in models/ gets against docs/models.md, and against each JSBSim airplane that wears it: the
// body of tests/model.test.js's loop over its table, moved here unchanged in version 0.0.28 so that the NASA F-4C's
// own row (archive/f4c-nasa/tests/model.test.js) is checked by the same code. tests/model.test.js says what a row holds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { bounds, poseAt, poseOf, readAccessor, readGlb, verticesUnder, worldMatrices } from '../models/glb.mjs';
import { SPOILERS, engineExits, propellersOf, speedbrakeAt } from '../models/measure.mjs';
import { Flight } from '../src/sim/game.js';
import { bytesOf, moduleWith } from './checkride/files.js';

const here = (path) => new URL(`../${path}`, import.meta.url);
const IN = 0.0254, FT = 0.3048, DEG = 180 / Math.PI;

// docs/models.md's budget. Every model: under 2 MB and 50,000 triangles, its textures 1,024 pixels at most (a row's
// `pixels` may say otherwise, on the owner's word: the KC-135R's 2,048, milestone 6, pull request 2).
const BUDGET = {
  built: { materials: 1, textures: 2 },            // one material; colour, and roughness with metalness
  borrowed: { materials: Infinity, textures: 4 },  // its own materials, and up to four textures
};
// Where each motion rests: gear down, flaps up, speedbrakes in, controls centred. An airplane whose spoilers are its
// speedbrakes has a motion for each wing's (milestone 6, pull request 2: the KC-135R), and they rest flush.
const REST = { gear: 1, flaps: 0, leflap: 0, speedbrake: 0, elevator: 0.5, aileron: 0.5, rudder: 0.5, spoiler_left: 0, spoiler_right: 0 };

/**
 * The owner's F-4C model's own particulars, for a row of the table (tests/model.test.js says what each holds): all
 * but the airplane that wears it, its thrust line and its speedbrake point, which are that airplane's. The F-4C's
 * row (tests/model.test.js) and the NASA F-4C's (archive/f4c-nasa/tests/model.test.js) are each this and their own.
 */
export const F4C_MODEL = Object.freeze({
  file: 'models/f4c.glb', kind: 'built',
  real: { name: 'an F-4C\'s', lengthM: 17.7, spanM: 11.7, lengthWithin: 0.02, spanWithin: 0.02 },
  textures: ['f4c_skin', 'f4c_skin_orm'], keys: 25,
  // The degrees are docs/models.md's, the real jet's. It rolls with an aileron that only goes down and the other wing's spoiler.
  motions: {
    gear: ['door_main_in_L', 'door_main_in_R', 'door_nose_aft', 'gear_main_L', 'gear_main_R', 'gear_nose', 'wheel_left', 'wheel_right'],
    flaps: {
      flap_L: [[0, 0], [-1, 60]], flap_R: [[0, 0], [-1, 60]],
      leflap_in_L: [[0, 0], [-1, 30]], leflap_in_R: [[0, 0], [-1, 30]], leflap_out_L: [[0, 0], [-1, 30]], leflap_out_R: [[0, 0], [-1, 30]],
    },
    elevator: { stabilator: [[-1, 9], [1, 21]] },
    aileron: { aileron_L: [[0, 0], [-1, 30]], aileron_R: [[-1, 30], [0, 0]], spoiler_L: [[1, 45], [0, 0]], spoiler_R: [[0, 0], [1, 45]] },
    rudder: { rudder: [[-1, 30], [1, 30]] },
    speedbrake: { speedbrake_L: [[0, 0], [-1, 60]], speedbrake_R: [[0, 0], [-1, 60]] },
  },
  leading: ['leflap_in_L', 'leflap_in_R', 'leflap_out_L', 'leflap_out_R'], hinged: ['aileron', 'rudder'],   // the stabilator is all one piece, turning about its middle
  engines: 2,
});

/**
 * Which way round a model is, by two heights and lengths that were fixed distances to milestone 9 (a rudder 1 m above the
 * steered wheel, a propeller 1.5 m ahead of the origin) and are shares of the airplane's length since milestone 10 (pull
 * request 3): the SPAD XIII, 6.2 m long, is right and had neither. `length` in metres; the others are places in the
 * model's own axes, up and aft.
 */
export const RUDDER_ABOVE = 0.1, PROPELLER_AHEAD = 0.15;
export const rudderIsUp = (rudderUp, wheelUp, length) => rudderUp > wheelUp + RUDDER_ABOVE * length;
export const propellerIsAhead = (bladesAft, length) => bladesAft < -PROPELLER_AHEAD * length;

/**
 * How far a moving part goes from each key of its motion to the next: degrees for a turn, metres for a slide. Worked from
 * the turn between the two keys itself (its sine and its cosine both), which reads a step of nothing as nothing where the
 * cosine alone, in a file's single precision, reads some hundredths of a degree.
 */
export function keySteps(path, keys) {
  return keys.slice(1).map((b, k) => {
    const a = keys[k];
    if (path !== 'rotation') return Math.hypot(...b.map((x, i) => x - a[i]));
    const across = [a[3] * b[0] - b[3] * a[0] - a[1] * b[2] + a[2] * b[1], a[3] * b[1] - b[3] * a[1] - a[2] * b[0] + a[0] * b[2], a[3] * b[2] - b[3] * a[2] - a[0] * b[1] + a[1] * b[0]];
    return 2 * Math.atan2(Math.hypot(...across), Math.abs(a.reduce((sum, x, i) => sum + x * b[i], 0))) * DEG;
  });
}

/**
 * The stale keys in a part's steps (keySteps), by key, counted from 0: a key the exporter repeated, so that the part stands
 * still for one step and goes twice as far in the next (#212: about one of Blender's exports in four had one, on some
 * part). It is a step of nothing, then one within a quarter of twice the step on each side of the pair that moves at all.
 * A part that waits, or has arrived, is not one: it moves off at its own pace. (A stale last key has no step after it. It
 * leaves the part a step short of its travel, which the checks of each surface's travel and of the tyres' places catch.)
 */
export function staleKeys(steps) {
  const least = 1e-3;   // of a degree, or a metre: less is standing still
  return steps.flatMap((step, k) => {
    const next = steps[k + 1], beside = [steps[k - 1], steps[k + 2]].filter((s) => s > least);
    return step < least && next > least && beside.length && beside.every((s) => Math.abs(next / (2 * s) - 1) <= 0.25) ? [k + 1] : [];
  });
}

/** Every check of one row of the table (tests/model.test.js), each a test of its own. */
export function checkModel(model) {
  const { file, aircraft, real, motions } = model, path = here(file);
  // Its propellers' hubs, by name: one airplane's one, or a twin's two (milestone 7, pull request 2: the B-26B).
  const hubs = model.propeller ? model.propeller.hubs ?? ['propeller'] : [];
  const glb = readGlb(path), { json } = glb;
  const named = (name) => {
    const index = json.nodes.findIndex((n) => n.name === name);
    assert.ok(index >= 0, `the model has a part named ${name}`);
    return index;
  };
  // The whole airplane posed: every motion at its position in `positions`, or else at rest (glb.mjs, poseOf). A
  // file's own resting pose is never used: an exporter may leave it at every motion's 0 s end.
  const world = (positions) => worldMatrices(json, poseOf(glb, positions));
  /** Every vertex of one part (and the parts it carries), where it is in the model's axes (x right, y up, z aft), in a pose. */
  const points = (name, positions) => verticesUnder(glb, named(name), world(positions));
  const everyPoint = (positions) => json.scenes[json.scene ?? 0].nodes.flatMap((root) => verticesUnder(glb, root, world(positions)));
  /** Every triangle of the named parts (and the parts they carry), its corners where they are in a pose. */
  const faces = (names, positions) => {
    const at = world(positions), out = [];
    const under = (index) => [index, ...(json.nodes[index].children ?? []).flatMap(under)];
    for (const index of new Set(names.flatMap((name) => under(named(name))))) {
      const m = at[index], place = ([x, y, z]) => [0, 1, 2].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]);
      for (const p of json.meshes[json.nodes[index].mesh]?.primitives ?? []) {
        const corners = readAccessor(glb, p.attributes.POSITION).map(place), list = json.accessors[p.indices], from = json.bufferViews[list.bufferView].byteOffset;
        const order = Array.from({ length: list.count }, (_, k) => (list.componentType === 5123 ? glb.bin.readUInt16LE(from + 2 * k) : glb.bin.readUInt32LE(from + 4 * k)));
        for (let k = 0; k < order.length; k += 3) out.push([corners[order[k]], corners[order[k + 1]], corners[order[k + 2]]]);
      }
    }
    return out;
  };
  const span = (list, axis) => Math.max(...list.map((p) => p[axis])) - Math.min(...list.map((p) => p[axis]));
  const middle = (list, axis) => (Math.max(...list.map((p) => p[axis])) + Math.min(...list.map((p) => p[axis]))) / 2;
  const partsOf = (motion) => (Array.isArray(motions[motion]) ? motions[motion] : Object.keys(motions[motion]));
  // Its rudder: one, or both fins' together (milestone 8, pull request 2: the F-35A).
  const rudders = () => partsOf('rudder').flatMap((name) => points(name));
  // The model itself is checked once (`it`); what an aircraft file must agree with it on, for every airplane that wears it (`wears`).
  // Its three tyres, the steered wheel first (docs/models.md): a nosewheel airplane's, or the row's (a taildragger's).
  const tyreNames = model.wheels ?? ['wheel_nose', 'wheel_left', 'wheel_right'], steered = tyreNames[0];
  const label = model.again ? `${file}, as ${aircraft.model} wears it` : file;
  const say = (line) => console.log(`  ${label}: ${line}`);
  const it = (name, ...rest) => { if (!model.again) test(`${file}: ${name}`, ...rest); };
  // A model that comes before its airplane's file (the KC-135R's, milestone 6, pull request 2; its file is pull request 4's)
  // has no airplane yet: the checks against the file join in when it does.
  const wears = (name, ...rest) => { if (aircraft) test(`${label}: ${name}`, ...rest); };
  const pixels = model.pixels ?? 1024;

  it(`the budget: under 2 MB and 50,000 triangles; ${model.kind === 'built' ? `one material${hubs.length ? ", the propeller discs' see-through one" : ''}${model.glass ? ", its glass's see-through one" : ''} and two textures at most` : 'a borrowed stand-in\'s four textures'}, of ${pixels.toLocaleString('en-US')} pixels at most`, () => {
    const budget = BUDGET[model.kind], bytes = statSync(path).size;
    assert.ok(bytes < 2e6, `${bytes} bytes`);
    const triangles = json.meshes.reduce((sum, m) => sum + m.primitives.reduce((s, p) => s + json.accessors[p.indices ?? p.attributes.POSITION].count / 3, 0), 0);
    assert.ok(triangles < 50000, `${triangles} triangles`);
    assert.ok(json.images.length <= budget.textures, `${json.images.length} textures`);
    // A propeller's disc may have a material of its own, see-through, which nothing else wears (docs/models.md).
    const wearing = (material) => json.nodes.filter((n) => n.mesh !== undefined && json.meshes[n.mesh].primitives.some((p) => p.material === material)).map((n) => n.name);
    const discs = json.materials.filter((m, k) => m.alphaMode === 'BLEND' && wearing(k).every((name) => hubs.some((hub) => name === `${hub}_disc`)));
    // And so may the glass its settings name (`glass`; milestone 10, pull request 3: the SPAD's windscreen).
    const panes = json.materials.filter((m, k) => m.alphaMode === 'BLEND' && !discs.includes(m) && wearing(k).every((name) => model.glass?.includes(name)));
    assert.equal(panes.length, model.glass ? 1 : 0, `its glass has a see-through material of its own`);
    assert.ok((model.glass ?? []).every((name) => panes.includes(json.materials[json.meshes[json.nodes[named(name)].mesh].primitives[0].material])), 'every part named as glass wears it');
    assert.ok(json.materials.length - (model.kind === 'built' ? discs.length + panes.length : 0) <= budget.materials && (model.kind !== 'built' || discs.length <= 1), `${json.materials.length} materials, ${discs.length} of them a propeller disc's, ${panes.length} its glass's`);
    if (model.kind === 'built') assert.ok(json.materials.every((m) => discs.includes(m) || panes.includes(m) || (m.alphaMode ?? 'OPAQUE') === 'OPAQUE'), 'nothing but a propeller\'s disc, and glass its settings name, is see-through');
    const sizes = [];
    for (const image of json.images) {
      const view = json.bufferViews[image.bufferView], data = glb.bin.subarray(view.byteOffset, view.byteOffset + view.byteLength);
      let size;
      if (image.mimeType === 'image/png') size = [data.readUInt32BE(16), data.readUInt32BE(20)];
      else {
        let i = 2;   // JPEG: walk the segments to the frame header, which holds the size
        while (!(data[i] === 0xff && data[i + 1] >= 0xc0 && data[i + 1] <= 0xc2)) i += 2 + data.readUInt16BE(i + 2);
        size = [data.readUInt16BE(i + 7), data.readUInt16BE(i + 5)];
      }
      assert.ok(Math.max(...size) <= pixels, `${image.name} is ${size.join(' x ')}`);
      sizes.push(`${image.name} ${size.join(' x ')}`);
    }
    assert.deepEqual(json.images.map((i) => i.name).sort(), model.textures);
    if (model.kind === 'built') {
      // Built for the game: single-sided, colour and roughness with metalness only, and nothing left over from modelling.
      for (const material of json.materials) assert.ok(!material.doubleSided && !material.normalTexture && !material.emissiveTexture && !material.occlusionTexture, `${material.name}: single-sided, no normal or emission map`);
      assert.ok(!json.cameras && !json.extensions?.KHR_lights_punctual, 'no cameras or lights');
      assert.deepEqual(json.nodes.filter((n) => n.mesh === undefined).map((n) => n.name).sort(), hubs, 'no empties but the propellers\' hubs');
    }
    say(`${bytes} bytes, ${triangles} triangles, ${json.images.length} textures, ${json.materials.length} material${json.materials.length === 1 ? '' : 's'} (${sizes.join(', ')})`);
  });

  if (model.leftOut) {
    it(`a borrowed model brought nothing the game leaves out (${model.leftOut.source.replaceAll('|', ', ')})`, () => {
      for (const name of [...json.nodes, ...json.meshes, ...json.materials].map((x) => x.name)) assert.doesNotMatch(name, model.leftOut);
    });
  }

  it(`real size: the length${real.lengthOf ? ` of its ${real.lengthOf}` : ''} within ${real.lengthWithin * 100}% of ${real.name} ${real.lengthM.toFixed(2)} m, the wing span within ${real.spanWithin * 100}% of its ${real.spanM.toFixed(2)} m; nose along -Z, up +Y, the origin inside it`, () => {
    const all = everyPoint(motions.gear ? { gear: 0 } : {}), box = bounds(all), length = span(all, 2), wide = span(all, 0);
    // The published length may leave out what sticks out past the airframe (the B-26B's gun barrels): then `lengthOf` names the part it is of.
    const measured = real.lengthOf ? span(points(real.lengthOf), 2) : length;
    if (real.lengthOf) say(`over everything ${length.toFixed(2)} m`);
    say(`length ${measured.toFixed(2)} m against ${real.lengthM} m (${((measured / real.lengthM - 1) * 100).toFixed(2)}%); span ${wide.toFixed(2)} m against ${real.spanM.toFixed(2)} m (${((wide / real.spanM - 1) * 100).toFixed(2)}%)`);
    assert.ok(Math.abs(measured / real.lengthM - 1) < real.lengthWithin, `length ${measured}`);
    assert.ok(Math.abs(wide / real.spanM - 1) < real.spanWithin, `span ${wide}`);
    // Nose along -Z, right wing along +X, up along +Y: the nose wheel is ahead of the main wheels (a tailwheel
    // behind them), the rudder at the back and above the wheels, and it is the same either side.
    const behind = (list) => (middle(list, 2) - box.min[2]) / length, back = (name) => behind(points(name));
    assert.ok((steered === 'wheel_tail' ? back(steered) > back('wheel_left') : back(steered) < back('wheel_left')) && behind(rudders()) > 0.8, 'nose to -Z: the rudder is in the last fifth of its length');
    const rudderUp = middle(rudders(), 1), wheelUp = middle(points(steered), 1);
    say(`its rudder is ${(rudderUp - wheelUp).toFixed(2)} m above its steered wheel, ${((rudderUp - wheelUp) / length * 100).toFixed(1)}% of its length`);
    assert.ok(rudderIsUp(rudderUp, wheelUp, length), 'up along +Y: the rudder is above the wheels');
    // And the check can fail: the same airplane turned over, nose to tail (about its wingtips), is the wrong way up.
    assert.ok(!rudderIsUp(-rudderUp, -wheelUp, length), 'turned over, the check says so');
    assert.ok(Math.abs(middle(all, 0)) < 0.05 && Math.abs(middle(points('airframe'), 0)) < 0.05, 'the centreline is x = 0');
    assert.ok(box.min[1] < 0 && box.max[1] > 0 && box.min[2] < 0 && box.max[2] > 0, 'the origin is inside the airplane');
  });

  it(`the ${Object.keys(motions).length} motions (${Object.keys(motions).join(', ')}), each exactly one second, each part in one motion only`, () => {
    assert.deepEqual(json.animations.map((a) => a.name).sort(), Object.keys(motions).sort());   // a fixed-gear airplane has no `gear`
    const moved = new Map();
    for (const animation of json.animations) {
      for (const channel of animation.channels) {
        const times = readAccessor(glb, animation.samplers[channel.sampler].input).map((v) => v[0]);
        assert.ok(times[0] === 0 && times.at(-1) === 1 && times.includes(0.5), `${animation.name}: keys from 0 to 1 s, with one at 0.5 (${times[0]} to ${times.at(-1)})`);
        assert.equal(times.length, model.keys, `${animation.name}: ${model.keys} keys`);
        assert.ok(times.every((t, k) => k === 0 || t > times[k - 1]), `${animation.name}: its keys are in order`);
        const node = json.nodes[channel.target.node].name;
        assert.ok(!moved.has(node) || moved.get(node) === animation.name, `${node} is moved by one motion only`);
        moved.set(node, animation.name);
      }
      assert.deepEqual([...new Set(animation.channels.map((c) => json.nodes[c.target.node].name))].sort(), [...partsOf(animation.name)].sort());
    }
    say(Object.keys(motions).map((motion) => `${motion}: ${partsOf(motion).length} part${partsOf(motion).length === 1 ? '' : 's'}`).join(', '));
  });

  it('no motion has a stale key: a part that stands still for one key and goes twice as far in the next (#212)', () => {
    const stale = json.animations.flatMap((animation) => animation.channels.flatMap((channel) =>
      staleKeys(keySteps(channel.target.path, readAccessor(glb, animation.samplers[channel.sampler].output))).map((key) => `${animation.name}: ${json.nodes[channel.target.node].name}, key ${key}`)));
    assert.deepEqual(stale, [], 'the keys the exporter repeated');
  });

  it(`each motion moves the right way, about its hinge, to ${model.asBuilt ? 'the travel it was built with (the real airplane\'s is reported)' : 'the real airplane\'s travel'} within 0.5 degrees`, () => {
    // How far a part has turned between two moments of its motion (after Wings' test).
    const turned = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.reduce((sum, x, k) => sum + x * b[k], 0)))) * DEG;
    for (const [motion, parts] of Object.entries(motions)) {
      if (Array.isArray(parts)) continue;   // the gear: below
      const travels = [];
      for (const [part, ends] of Object.entries(parts)) {
        const index = named(part), rest = points(part, { [motion]: REST[motion] }), axis = motion === 'rudder' ? 0 : 1;
        const rear = rest.reduce((best, p, k) => (p[2] > rest[best][2] ? k : best), 0), front = rest.reduce((best, p, k) => (p[2] < rest[best][2] ? k : best), 0);
        const edge = model.leading?.includes(part) ? front : rear;   // the edge that moves: the trailing edge, but for a leading-edge flap
        const at = (t) => poseAt(glb, motion, t)[index].rotation;
        ends.forEach(([way, degrees], t) => {
          const angle = turned(at(REST[motion]), at(t)), now = points(part, { [motion]: t });
          assert.ok(Math.abs(angle - degrees) <= 0.5, `${part} at ${t} s is turned ${angle.toFixed(2)} degrees, not ${degrees}`);
          if (way) assert.ok((now[edge][axis] - rest[edge][axis]) * way > 0.01, `${part} at ${t} s: its ${edge === rear ? 'trailing' : 'leading'} edge goes ${way > 0 ? (axis ? 'up' : 'right') : (axis ? 'down' : 'left')}`);
          else assert.ok(Math.hypot(...now[edge].map((x, k) => x - rest[edge][k])) < 0.001, `${part} at ${t} s has not moved`);
          // A hinge: the points on the hinge line do not move. The part's foremost point stays within 8 cm.
          if (model.hinged.includes(motion) && !model.allMoving?.includes(part)) assert.ok(Math.hypot(...now[front].map((x, k) => x - rest[front][k])) < 0.08, `${part} turns about its leading edge`);
          travels.push(`${part} ${angle.toFixed(1)}${way ? (way > 0 ? (axis ? ' up' : ' right') : (axis ? ' down' : ' left')) : ''} at ${t} s`);
        });
      }
      say(`${motion}: ${travels.join(', ')}${model.asBuilt?.[motion] ? `; the real airplane's: ${model.asBuilt[motion]}` : ''}`);
    }
    // At rest it is the same either side, and every control is centred.
    const resting = everyPoint();
    assert.ok(Math.abs(Math.max(...resting.map((p) => p[0])) + Math.min(...resting.map((p) => p[0]))) < 0.02, 'the same either side at rest');
    assert.ok(Math.abs(middle(rudders(), 0)) < 0.02, 'the rudder sits on the centreline');
    for (const part of model.slides ?? []) {
      const up = points(part, { flaps: 0 }), down = points(part, { flaps: 1 });
      assert.ok(middle(down, 2) > middle(up, 2) && middle(down, 1) < middle(up, 1), `the ${part} slide back and down as they lower`);
    }
    if (motions.gear) {
      // Gear up, nothing hangs below the belly: the airplane is at least half a metre shallower. Down, the tyres are the lowest things on it.
      // The belly is the airframe's: a propeller's tips, which turn below it, are left out (the P-51D's hang 11 in above its tyres),
      // and so are engine pods that hang below the wing (`pods`: the KC-135R's inboard pair hang 1.37 ft above its tyres).
      const turning = new Set(hubs.flatMap((hub) => points(hub, { gear: 0 }).map(String))), belly = (positions) => everyPoint(positions).filter((p) => !turning.has(String(p)));
      const pods = new Set((model.pods ?? []).flatMap((name) => points(name, { gear: 0 }).map(String)));
      const up = bounds(belly({ gear: 0 }).filter((p) => !pods.has(String(p)))), down = bounds(belly({ gear: 1 }));
      const tyres = Math.min(...tyreNames.map((name) => bounds(points(name, { gear: 1 })).min[1]));
      say(`gear: down, the tyres are ${((up.min[1] - down.min[1]) / FT).toFixed(2)} ft below the belly`);
      if (pods.size) say(`gear: down, the tyres are ${((Math.min(...[...pods].map((p) => Number(p.split(',')[1]))) - down.min[1]) / FT).toFixed(2)} ft below the lowest pod`);
      assert.ok(up.min[1] > down.min[1] + 0.5, 'gear up, the airplane is at least half a metre shallower');
      assert.ok(Math.abs(tyres - down.min[1]) < 0.001, 'gear down, the tyres are the lowest things on it');
    }
    if (motions.speedbrake) {
      // One panel each side, so they slow it without turning it; open, they hang well below where they sit shut.
      const sides = partsOf('speedbrake').map((part) => Math.sign(middle(points(part), 0)));
      assert.ok(sides.includes(-1) && sides.includes(1), 'a speedbrake panel each side');
      const lowest = (t) => Math.min(...partsOf('speedbrake').map((part) => bounds(points(part, { speedbrake: t })).min[1]));
      say(`speedbrake: open, the panels hang ${((lowest(0) - lowest(1)) / FT).toFixed(2)} ft lower than shut`);
      // An airplane whose speedbrakes are its control surfaces (the F-35A: its rudders toe in) has no panels to hang.
      if (model.brakes !== 'surfaces') assert.ok(lowest(1) < lowest(0) - 0.2, 'open, the panels hang well below where they sit shut');
    }
    if (motions.spoiler_left || motions.spoiler_right) {
      // Spoilers that are the speedbrakes too (milestone 6, pull request 2): each wing's in a motion of its own, on its own
      // side, and up, they stand well above where they sit flush.
      assert.ok(SPOILERS.every((motion) => motions[motion]) && !motions.speedbrake, 'both wings\' spoilers, and no `speedbrake` motion');
      SPOILERS.forEach((motion, k) => {
        assert.ok(partsOf(motion).every((part) => Math.sign(middle(points(part), 0)) === (k ? 1 : -1)), `${motion}: every part on its own wing`);
        const highest = (t) => Math.max(...partsOf(motion).map((part) => bounds(points(part, { [motion]: t })).max[1]));
        say(`${motion}: up, the spoilers stand ${((highest(1) - highest(0)) / FT).toFixed(2)} ft higher than flush`);
        assert.ok(highest(1) > highest(0) + 0.2, `${motion}: up, they stand well above where they sit flush`);
      });
    }
  });

  if (model.level) {
    it('gear down, its three tyres stand on one level line within an inch', () => {
      const lowest = tyreNames.map((name) => bounds(points(name)).min[1]);
      say(`its tyres' lowest points: ${tyreNames.map((name, k) => `${name} ${(lowest[k] / FT).toFixed(3)} ft`).join(', ')}`);
      assert.ok(Math.max(...lowest) - Math.min(...lowest) <= IN);
    });
  }

  if (model.doors) {
    it('gear up, nothing of the gear is outside the airframe: its doors\' outlines lie on the skin within 4 cm (a door is 3 thick), and its legs and wheels are inside', () => {
      const doors = model.doors, up = { gear: 0 }, inside = partsOf('gear').filter((name) => !doors.includes(name));
      const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], less = (a, b) => a.map((v, k) => v - b[k]);
      // How far a point is from a triangle (Ericson, Real-Time Collision Detection, 5.1.5: over the face, or else off its nearest edge).
      const off = (p, [a, b, c]) => {
        const n = cross(less(b, a), less(c, a)), size = Math.hypot(...n);
        if (size > 0 && [[a, b], [b, c], [c, a]].every(([s, e]) => dot(cross(less(e, s), less(p, s)), n) >= 0)) return Math.abs(dot(less(p, a), n)) / size;
        return Math.min(...[[a, b], [b, c], [c, a]].map(([s, e]) => {
          const along = less(e, s), t = Math.min(1, Math.max(0, dot(less(p, s), along) / (dot(along, along) || 1)));
          return Math.hypot(...less(p, s.map((v, k) => v + t * along[k])));
        }));
      };
      // The doors: every corner of a door's outline (an edge that only one of its faces has) against the airframe, or against the door it closes on.
      const outline = (triangles) => {
        const key = (p) => p.map((v) => v.toFixed(4)).join(), edges = new Map();
        for (const t of triangles) for (const [p, q] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) { const k = [key(p), key(q)].sort().join('|'); (edges.get(k) ?? edges.set(k, []).get(k)).push(p, q); }
        return [...edges.values()].filter((ends) => ends.length === 2).flat();
      };
      let worst = 0;
      for (const door of doors) {
        const rest = faces(['airframe', ...doors.filter((name) => name !== door)], up);
        for (const p of outline(faces([door], up))) worst = Math.max(worst, Math.min(...rest.map((t) => off(p, t))));
      }
      say(`gear up, its doors' outlines are ${(worst * 100).toFixed(1)} cm or less from the skin`);
      assert.ok(worst < 0.04, `a door's outline is ${worst} m from the skin`);
      // The rest: from every point of it, the airplane's skin is above and below, to the left and right, ahead and behind. Looked
      // for 2 cm to either side too, or a point just over the seam where two doors meet would be seen through it.
      const others = json.nodes.filter((n) => n.mesh !== undefined && !partsOf('gear').includes(n.name) && !tyreNames.includes(n.name) && n.name !== 'canopy').map((n) => n.name);
      const skin = faces([...others, ...doors], up);
      const hit = (p, axis, way) => skin.some(([a, b, c]) => {
        const [i, j] = [0, 1, 2].filter((k) => k !== axis);
        const area = (q, r, s) => (r[i] - q[i]) * (s[j] - q[j]) - (r[j] - q[j]) * (s[i] - q[i]), whole = area(a, b, c);
        if (Math.abs(whole) < 1e-12) return false;
        const u = area(p, b, c) / whole, v = area(a, p, c) / whole, w = 1 - u - v;
        return u >= 0 && v >= 0 && w >= 0 && (u * a[axis] + v * b[axis] + w * c[axis] - p[axis]) * way > 0;
      });
      const covered = (p, axis, way) => [0, 0.02, -0.02].some((aside) => hit(p.map((v, k) => (k === (axis ? 0 : 1) ? v + aside : v)), axis, way));
      const seen = new Set();
      for (const name of inside) for (const p of points(name, up)) for (const axis of [0, 1, 2]) for (const way of [-1, 1]) if (!covered(p, axis, way)) seen.add(name);
      assert.deepEqual([...seen], [], 'the parts that can be seen');
      // And the test can fail: gear down, every wheel is out.
      for (const name of tyreNames) assert.ok(points(name).some((p) => !covered(p, 1, -1)), `${name} is outside, gear down`);
    });
  }

  if (model.engines) {
    it(`models/measure.mjs finds its ${model.engines} engine exit${model.engines === 1 ? ', on the centreline' : 's, the same either side'}`, () => {
      const exits = engineExits(glb), half = model.engines / 2;
      exits.forEach((exit, k) => say(`exit ${k + 1} of ${exits.length}: its middle [${exit.at.map((feet) => feet.toFixed(2)).join(', ')}] ft forward, right and down, its opening ${(2 * exit.radius).toFixed(2)} ft across`));
      assert.equal(exits.length, model.engines);
      if (model.exitM) assert.ok(Math.abs(exits[0].radius * FT * 2 / model.exitM.across - 1) < model.exitM.within, `the opening is ${exits[0].radius * FT * 2} m across, not ${model.exitM.across} m`);
      for (let k = 0; k < half; k++) {
        const left = exits[k], right = exits[model.engines - 1 - k];
        assert.ok(Math.abs(left.at[0] - right.at[0]) < 0.01 && Math.abs(left.at[1] + right.at[1]) < 0.01 && Math.abs(left.at[2] - right.at[2]) < 0.01 && Math.abs(left.radius - right.radius) < 0.01, `exits ${k + 1} and ${model.engines - k} are a pair`);
      }
    });
  }

  if (model.propeller) {
    const { name: whose, diameterM, within, blades: sized } = model.propeller;
    for (const hub of hubs) it(`the propeller${hubs.length > 1 ? 's' : ''}: a part named \`${hub}\` on the thrust line, at the front, holding the blades and a see-through disc, ${sized ? 'each ' : 'the disc '}${(diameterM / IN).toFixed(0)} in across (${whose}) within ${within * 100}%`, () => {
      const propeller = json.nodes[named(hub)];
      assert.deepEqual(propeller.children.map((c) => json.nodes[c].name), [`${hub}_blades`, `${hub}_disc`]);
      const local = (name) => json.meshes[json.nodes[named(name)].mesh].primitives.flatMap((p) => readAccessor(glb, p.attributes.POSITION));
      const disc = local(`${hub}_disc`), blades = local(`${hub}_blades`);
      // About the hub's own Z axis: the disc is flat across it and centred on it, and so are the blades.
      assert.ok(span(disc, 2) < 0.2 && Math.abs(middle(disc, 0)) < 0.02 && Math.abs(middle(disc, 1)) < 0.02, 'the disc is square to the thrust line and centred on it');
      assert.ok(Math.abs(middle(blades, 0)) < 0.03 && Math.abs(middle(blades, 1)) < 0.03, 'the blades are centred on the hub');
      const across = (list) => Math.max(span(list, 0), span(list, 1));
      // Blades are measured in a box: right for two or four that stand upright, narrow for four drawn on the diagonal (measure.mjs has their tips' circle, below).
      say(`${hub}: the disc ${across(disc).toFixed(3)} m across${sized ? ` and the blades ${across(blades).toFixed(3)} m` : ''}, against ${diameterM.toFixed(3)} m`);
      for (const [part, list] of [['disc', disc], ...(sized ? [['blades', blades]] : [])]) assert.ok(Math.abs(across(list) / diameterM - 1) < within, `the ${part} ${across(list)} m across`);
      const material = json.materials[json.meshes[json.nodes[named(`${hub}_disc`)].mesh].primitives[0].material];
      assert.equal(material.alphaMode, 'BLEND');
      const all = everyPoint(motions.gear ? { gear: 0 } : {}), length = span(all, 2), aft = middle(points(`${hub}_blades`), 2);
      say(`${hub}: ${(-aft).toFixed(2)} m ahead of the origin, ${(-aft / length * 100).toFixed(1)}% of its length`);
      assert.ok(propellerIsAhead(aft, length), 'the propeller is at the front');
      assert.ok(!propellerIsAhead(-aft, length), 'and turned back to front, the check says so');
    });

    it(`models/measure.mjs finds ${hubs.length > 1 ? 'both propellers, the same either side of the centreline within 2 cm' : 'its propeller, on the centreline within 2 cm'}, and no jet's exit`, () => {
      const found = propellersOf(glb);
      found.forEach((p) => say(`${p.name}: its hub [${p.at.map((feet) => feet.toFixed(2)).join(', ')}] ft forward, right and down, its axis ${p.noseUpDeg.toFixed(2)} degrees nose-up on the fuselage; its disc ${p.disc.toFixed(2)} ft across, its blades' tips ${p.blades.toFixed(2)}`));
      assert.deepEqual(found.map((p) => p.name), hubs);
      const left = found[0], right = found.at(-1), off = [left.at[0] - right.at[0], left.at[1] + right.at[1], left.at[2] - right.at[2], left.disc - right.disc, left.blades - right.blades];
      assert.ok(off.every((feet) => Math.abs(feet) * FT < 0.02), `they are ${off.map((feet) => (feet * FT * 100).toFixed(1)).join(', ')} cm from a pair`);
      if (hubs.length > 1) assert.ok(left.at[1] < 0 && right.at[1] > 0, '`propeller_left` is on the left');
      assert.deepEqual(engineExits(glb), []);
    });
  }

  if (model.rolling) {
    it(`its wheels that roll (${model.rolling.join(', ')}): each its own object, its origin on its axle, its own Z axis along it to the left wingtip, and round about it, with no motion of its own`, () => {
      const at = world(), driven = new Set(json.animations.flatMap((a) => a.channels.map((c) => c.target.node)));
      for (const name of model.rolling) {
        const index = named(name), m = at[index];   // its third column is its own Z axis; its fourth, its origin
        assert.ok(Math.abs(m[8] + 1) < 1e-4 && Math.hypot(m[9], m[10]) < 1e-3, `${name}'s own Z axis points to the left wingtip (${[m[8], m[9], m[10]].map((v) => v.toFixed(4)).join(', ')})`);
        assert.ok(!driven.has(index), `${name} is in no motion: the app turns it`);
        const tyre = json.meshes[json.nodes[index].mesh].primitives.flatMap((p) => readAccessor(glb, p.attributes.POSITION)), radius = Math.max(...tyre.map(([x, y]) => Math.hypot(x, y)));
        assert.ok(Math.abs(middle(tyre, 2)) < 0.01, `${name}'s origin is in the middle of its tyre`);
        // Turned through a whole turn in steps of 5 degrees, how far its lowest point is below its axle: the same, but for its tyre's flat sides.
        const reach = Array.from({ length: 72 }, (_, k) => k * 5 / DEG).map((turn) => Math.max(...tyre.map(([x, y]) => x * Math.sin(turn) + y * Math.cos(turn))));
        say(`${name}: ${(2 * radius).toFixed(3)} m across; as it turns, its foot is ${Math.min(...reach).toFixed(3)} to ${Math.max(...reach).toFixed(3)} m below its axle`);
        assert.ok(Math.max(...reach) - Math.min(...reach) < 0.02, `${name} turns true`);
      }
    });
  }

  // What the airplane's settings name for the picture is what the model has (milestone 10, pull request 3): the motions they
  // drive (so a model has no `flaps` only where its airplane has none), its glass, its wheels that roll and the way its propeller turns.
  wears('its settings drive every motion the model has and no other, and name its glass, its wheels that roll and a left-handed propeller as the model has them', () => {
    assert.deepEqual(Object.keys(aircraft.surfaces).sort(), Object.keys(motions).sort());
    assert.deepEqual(aircraft.glass ?? [], model.glass ?? []);
    assert.deepEqual(aircraft.rolling ?? [], model.rolling ?? []);
    assert.equal(aircraft.leftHandedPropeller ?? false, model.propeller?.leftHanded ?? false);
  });

  // JSBSim's own answer: the airplane stood on its wheels on level ground as the game parks it (engines idling,
  // brakes on, flaps down or at its takeoff setting) for ten seconds, with none of the copilot's trim. Read back.
  let stood;
  const standing = () => (stood ??= (async () => {
    const flight = Flight.start(await moduleWith(aircraft, 'weh'), aircraft, { assists: null });
    for (let k = 0; k < 3; k++) assert.equal(flight.get(`gear/unit[${k}]/WOW`), 1, `wheel ${k} is on the ground`);
    for (const name of aircraft.controls.brake.to) assert.equal(flight.get(name), 1, `${name}: brakes on`);
    if (aircraft.controls.gear.to.length) assert.equal(flight.get('gear/gear-pos-norm'), 1, 'gear down');
    const cg = ['x', 'y', 'z'].map((axis) => flight.get(`inertia/cg-${axis}-in`));   // station (aft), buttline (right) and waterline (up), inches
    const wheels = [0, 1, 2].map((k) => ({ at: ['x', 'y', 'z'].map((axis) => flight.get(`gear/unit[${k}]/${axis}-position`)), givenIn: flight.get(`gear/unit[${k}]/compression-ft`) * 12 }));
    const answer = { cg, wheels, heightFt: flight.get('position/h-agl-ft'), pitch: flight.get('attitude/theta-rad') };
    flight.dispose();
    return answer;
  })());

  wears(`the wheels are where JSBSim's ${aircraft?.model ?? 'airplane'} has them: standing in JSBSim, every tyre within 1 in of its wheel fore and aft, sideways and in height`, async () => {
    const { cg, wheels, heightFt, pitch } = await standing();
    if (model.script) {
      // The numbers the script sat the model to are these, read back.
      const script = readFileSync(here(model.script), 'utf8'), written = (name) => Number(script.match(new RegExp(`^${name} = ([-\\d.]+)`, 'm'))[1]);
      assert.ok(Math.abs(written('CG_X_IN') - cg[0]) < 0.05, `the centre of gravity is at station ${cg[0]}`);
      assert.ok(Math.abs(written('STANDING_CG_FT') - heightFt) < 0.01, `it stands with its centre of gravity ${heightFt} ft up`);
      assert.ok(Math.abs(written('STANDING_PITCH_DEG') - pitch * DEG) < 0.1, `it stands ${pitch * DEG} degrees nose up`);
    } else {
      // Built to the handoff: its origin is the centre of gravity as loaded, and it stands at the height and pitch the game's settings give.
      assert.ok(cg.every((inches) => Math.abs(inches) <= 0.1), `the centre of gravity as loaded is at the model's origin (${cg.join(', ')} in)`);
      assert.ok(Math.abs(heightFt - aircraft.standingFt) < 0.01, `it stands with its centre of gravity ${heightFt} ft up; the settings say ${aircraft.standingFt}`);
      assert.ok(Math.abs(pitch * DEG - aircraft.standingPitchDeg) < 0.05, `it stands ${pitch * DEG} degrees nose up; the settings say ${aircraft.standingPitchDeg}`);
    }
    say(`JSBSim stands it with its centre of gravity ${heightFt.toFixed(4)} ft up, ${(pitch * DEG).toFixed(3)} degrees nose up`);
    // Each wheel in the aircraft file: fore and aft from the centre of gravity as loaded, sideways from the
    // centreline. In height its contact point is the ground the airplane stands on.
    const above = (p) => heightFt * FT - p[2] * Math.sin(pitch) + p[1] * Math.cos(pitch);   // of a point of the model, standing
    tyreNames.forEach((name, k) => {
      const tyre = points(name), ahead = -middle(tyre, 2) / IN, right = middle(tyre, 0) / IN, lowest = Math.min(...tyre.map(above)) / IN;
      say(`${name}: ${(ahead - (cg[0] - wheels[k].at[0])).toFixed(2)} in ahead of JSBSim's, ${(right - wheels[k].at[1]).toFixed(2)} in right of it, ${lowest.toFixed(2)} in above the ground (its leg has given ${wheels[k].givenIn.toFixed(2)} in)`);
      assert.ok(Math.abs(ahead - (cg[0] - wheels[k].at[0])) <= 1, `${name} fore and aft`);
      assert.ok(Math.abs(right - wheels[k].at[1]) <= 1, `${name} sideways`);
      assert.ok(Math.abs(lowest) <= 1, `${name} on the ground`);
    });
    // Nothing of the airplane is below the ground it stands on.
    assert.ok(Math.min(...everyPoint().map(above)) / IN > -1, 'nothing reaches below the tyres');
  });

  if (model.engines && aircraft) {
    wears(model.thrust.line ?? '"The file\'s two thrust points are within 1 in of the model\'s engine exits fore and aft and sideways ... In height the thrust line is CR-2144\'s; how far that is from the model\'s exits is reported"', async () => {
      const { cg } = await standing(), { tilt, aboveCg } = model.thrust;
      // The model: each exit's middle and its opening (models/measure.mjs finds them by their shape), in feet forward, right and down.
      const exits = engineExits(glb);
      assert.equal(exits.length, model.engines, `the model has ${model.engines} engine exits`);
      // The aircraft file: each engine's thrust point (station aft, buttline right, waterline up, inches) and its tilt.
      const xml = bytesOf(aircraft, aircraft.files[0]).toString();
      const thrusters = [...xml.matchAll(/<thruster file="[^"]+">\s*<location unit="IN">\s*<x>\s*([-\d.]+)\s*<\/x>\s*<y>\s*([-\d.]+)\s*<\/y>\s*<z>\s*([-\d.]+)\s*<\/z>\s*<\/location>\s*<orient unit="DEG">\s*<roll>\s*([-\d.]+)\s*<\/roll>\s*<pitch>\s*([-\d.]+)\s*<\/pitch>/g)]
        .map((m) => m.slice(1).map(Number)).sort((a, b) => a[1] - b[1]);
      assert.equal(thrusters.length, model.engines, `the aircraft file has ${model.engines} thrust points`);
      thrusters.forEach(([x, y, z, , pitch], k) => {
        const exit = exits[k], behind = (x - cg[0]) - -exit.at[0] * 12, right = y - exit.at[1] * 12, below = -(z - cg[2]) - exit.at[2] * 12;
        // The thrust line: through the thrust point, rising forward at the tilt. How far above the centre of gravity it passes, and how far below the exit's middle.
        const rad = pitch / DEG, passes = ((x - cg[0]) * Math.sin(rad) + (z - cg[2]) * Math.cos(rad)) / 12;
        say(`${model.engines === 2 ? `${k ? 'right' : 'left'} engine` : `engine ${k + 1} of ${model.engines}, from the left`}: the exit's middle is [${exit.at.map((feet) => feet.toFixed(3)).join(', ')}] ft forward, right and down, its opening ${(2 * exit.radius).toFixed(2)} ft across`);
        say(`  the thrust point is ${behind.toFixed(2)} in behind it and ${right.toFixed(2)} in right of it; within 1 in`);
        say(`  in height the thrust point is ${below.toFixed(2)} in below it (the thrust line passes ${(below * Math.cos(rad)).toFixed(2)} in from the exit's middle): the line is tilted ${pitch} degrees and passes ${passes.toFixed(3)} ft above the centre of gravity; ${model.thrust.whose ?? 'CR-2144\'s'} is ${tilt.value} and ${aboveCg.value}`);
        assert.ok(Math.abs(behind) <= 1, 'fore and aft');
        assert.ok(Math.abs(right) <= 1, 'sideways');
        assert.equal(pitch, tilt.value, 'the thrust line\'s tilt');
        assert.ok(Math.abs(passes - aboveCg.value) < 0.005, 'the thrust line passes above the centre of gravity by CR-2144\'s figure');
      });
      // From the left: each exit and the one as far out on the other side are a pair (the F-4C's two; the KC-135R's outboard two and its inboard two).
      for (let k = 0; k < exits.length / 2; k++) {
        const left = exits[k].at, right = exits[exits.length - 1 - k].at;
        assert.ok(Math.abs(left[0] - right[0]) < 0.01 && Math.abs(left[1] + right[1]) < 0.01 && Math.abs(left[2] - right[2]) < 0.01, 'the exits are side by side in pairs, the same either side of the centreline');
      }
    });
  }

  if (model.speedbrake) {
    const reference = model.speedbrake;
    it('the reference number for the speedbrake panels is the model\'s: the middle of the two open panels, on the centreline', () => {
      const at = speedbrakeAt(glb);
      say(`the open panels' middle is [${at.map((feet) => feet.toFixed(3)).join(', ')}] ft forward, right and down; the reference has [${reference.value.join(', ')}] (${reference.source}, ${reference.where})`);
      at.forEach((feet, k) => assert.ok(Math.abs(feet - reference.value[k]) <= 0.005, 'the reference is the model\'s, to the hundredth of a foot'));
    });

    wears('"its speedbrake point within 1 in of the model\'s panels"', async () => {
      // The aircraft file's speedbrakes (pull request 7): their drag is an external force, acting at a point in
      // the structural frame (inches, x aft, y right, z up), here from the centre of gravity as loaded.
      const { cg } = await standing();
      const xml = bytesOf(aircraft, aircraft.files[0]).toString().replace(/<!--[^]*?-->/g, '');
      const force = xml.match(/<force name="speedbrake"[^>]*>([^]*?)<\/force>/);
      assert.ok(force, `${aircraft.files[0]} has a speedbrake force`);
      const [x, y, z] = ['x', 'y', 'z'].map((axis) => Number(force[1].match(new RegExp(`<location unit="IN">[^]*?<${axis}>\\s*([-\\d.]+)\\s*</${axis}>`))[1]));
      const inFile = [-(x - cg[0]) / 12, (y - cg[1]) / 12, -(z - cg[2]) / 12], model = speedbrakeAt(glb);   // feet forward, right and down
      const off = inFile.map((feet, k) => (feet - model[k]) * 12);
      say(`the aircraft file's speedbrake point is [${inFile.map((feet) => feet.toFixed(3)).join(', ')}] ft forward, right and down; the model's open panels' middle [${model.map((feet) => feet.toFixed(3)).join(', ')}]: ${off.map((inches) => inches.toFixed(2)).join(', ')} in off`);
      off.forEach((inches) => assert.ok(Math.abs(inches) <= 1, `${inches} in`));
    });
  }
}
