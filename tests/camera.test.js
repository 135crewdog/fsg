// The chase camera's floor and its shake, in airplane sizes: milestone 5, feel round 2 (docs/milestones/5.md, whose
// "done" lines these are, written before the build). The owner, 11 December 2026, after flying 0.0.53: "on the
// ground I cannot see where I'm going ... The camera stays in position *but* will go no lower than X feet above
// the ground. X is some height that ensures the pilot can see the horizon", and of the P-51D's buffet, "It looks
// like the plane is going to rattle apart and fall to pieces."
//
// The game's own camera (src/render/camera.js) is looked through on an iPhone 16's landscape screen, 852 by 393
// points, with each airplane where its settings stand it and its model's own size and nose (models/*.glb). "Where
// 0.0.53 put it" is worked out here the plain way from Wings' numbers, not by the camera: 21 m behind and 4.2 m
// above a 17.7 m airplane, in the airplane's own frame, and never lower than 1.2 m above the ground.
//
// The milestone's closeout (the owner, 11 December 2026, after flying 0.0.54): the F-4C's view at rotation and in the
// flare "liked it lower", as 0.0.53 had it. The floor is only for an airplane that stands nose up on its wheels (a
// taildragger, `startsNoseUp`); feel round 2's line 4 (the horizon above the F-4C's nose at rotation) is overruled by
// him, and replaced below by the closeout's lines, written before the change.
//
// Milestone 8.5, pull request 7 (docs/milestones/8.5.md, "PR 7", whose "done" lines the last tests are; issue #185;
// the owner, 25 December 2026: it looks weird "Just after liftoff", and it is "The airplane slides"). The P-51D's
// takeoffs and landings are flown in JSBSim and every second step, a frame at 60 a second, is put through the game's
// own camera. How each line is read, written before this file's first run of them:
//   "the issue's two takeoffs"   1/2 flaps, full throttle, the nose eased to 10 degrees from 130 knots, and from 95.
//   "a three-point one"   full back tilt held until it flies, then eased to the same 10 degrees.
//   "a wheel landing and a three-point landing"   off a 3 degree final at 105 knots with gear and full flaps: flown on
//                     with some power, and held off to its standing angle; the Brakes from the touch to the stop.
//   "where it sits"   its centre of gravity, down the screen from the middle, as a share of the screen's height.
//   "in the climb"    where the ordinary chase view, with no ground near, has it: the same at every attitude.
//   "from liftoff on" from the first moment no wheel touches, none touching again for a second, for 10 s.
//   "the camera's rate against the airplane"   how fast the camera moves as seen from the airplane's centre of gravity.
// The last line is not met as written over a landing's touch, where the airplane itself is jolted and the ordinary
// view with no floor at all fails it too: held here outside the half second after the touch, and in its place, all the
// way through, by what the owner sees: the airplane's place on the screen (docs/milestones/8.5.md, PR 7, "Built").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readGlb, poseOf, verticesUnder, worldMatrices } from '../models/glb.mjs';
import { three } from './three.js';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { P51D } from '../src/sim/aircraft/p51d.js';
import { KC135R } from '../src/sim/aircraft/kc135r.js';
import { B26B } from '../src/sim/aircraft/b26b.js';
import { F35A } from '../src/sim/aircraft/f35a.js';
import { DT, Flight } from '../src/sim/game.js';
import { attitude } from '../src/render/frames.js';
import { moduleWith } from './checkride/files.js';
import * as P from './checkride/simple-pilot.js';

const FT = 0.3048, D = Math.PI / 180, W = 852, H = 393;
const say = (line) => console.log(`  camera: ${line}`);

/** A model's size as the page takes it (the larger of its length and span, gear up or down alike) and how far its nose is ahead of the origin, metres. */
function modelOf(file) {
  const glb = readGlb(new URL(`../${file}`, import.meta.url)), { json } = glb, world = worldMatrices(json, poseOf(glb, {}));
  const all = json.scenes[json.scene ?? 0].nodes.flatMap((root) => verticesUnder(glb, root, world));
  const least = (axis) => Math.min(...all.map((p) => p[axis])), most = (axis) => Math.max(...all.map((p) => p[axis]));
  const front = least(2), tip = all.filter((p) => p[2] < front + 0.05);   // the foremost 5 cm: the nose's tip, or the spinner's
  return { size: Math.max(most(2) - least(2), most(0) - least(0)), nose: [0, tip.reduce((sum, p) => sum + p[1], 0) / tip.length, front] };
}

const AIRPLANES = [
  { name: 'the F-4C', aircraft: F4C, ...modelOf('models/f4c.glb') },
  { name: 'the P-51D', aircraft: P51D, ...modelOf('models/p51d.glb') },
];

/** One look: the airplane `up` metres above the ground (its centre of gravity), nose `pitch` degrees up, banked `bank`; `buffet` 0 to 1. */
async function look(plane, up, pitch, bank = 0, buffet = 0) {
  const THREE = await three();
  const { createChaseCamera } = await import('../src/render/camera.js');
  const standing = plane.aircraft.standingFt * FT;
  const chase = createChaseCamera(20000);
  chase.camera.aspect = W / H;
  chase.camera.updateProjectionMatrix();
  chase.frame(plane.size, standing, plane.aircraft.startsNoseUp === true);   // as the page does (src/flight.js)
  const position = new THREE.Vector3(0, up, 0), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch * D, 0, -bank * D, 'YXZ'));
  chase.update(position, q, 1 / 60, 0, buffet);
  chase.camera.updateMatrixWorld();
  const down = (v) => (1 - v.project(chase.camera).y) / 2 * H;   // points down the screen
  // 0.0.53's camera, the plain way.
  const was = new THREE.Vector3(0, 4.2 / 17.7 * plane.size, 21 / 17.7 * plane.size).applyQuaternion(q).add(position);
  const unclamped = was.clone();
  was.y = Math.max(was.y, 1.2);
  return {
    camera: chase.camera.position.clone(), was, unclamped, floor: chase.floor, shake: chase.shaking.metres, standing,
    behind: 21 / 17.7 * plane.size,
    horizon: down(new THREE.Vector3(0, 0, -1e7)),
    runway150: down(new THREE.Vector3(0, 0, -150)),
    nose: down(new THREE.Vector3(...plane.nose).applyQuaternion(q).add(position)),
  };
}
const f1 = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2), f3 = (x) => x.toFixed(3);
const parked = (plane) => look(plane, plane.aircraft.standingFt * FT, plane.aircraft.standingPitchDeg);

test('"The P-51D parked: the horizon is drawn at least 15 points above the tip of its nose, and so is the runway 150 m ahead. The camera is its floor above the runway: 4.36 m, within 0.01"', async () => {
  const p = AIRPLANES[1], v = await parked(p);
  say(`the P-51D parked, ${P51D.standingPitchDeg} degrees nose up, ${f2(p.size)} m of airplane: the camera ${f2(v.camera.y)} m above the runway (its floor ${f2(v.floor)}; 0.0.53: ${f2(v.was.y)}); down the screen, the horizon ${f1(v.horizon)} points, the runway 150 m ahead ${f1(v.runway150)}, the tip of its nose ${f1(v.nose)}: the horizon ${f1(v.nose - v.horizon)} above the nose, the runway ${f1(v.nose - v.runway150)}`);
  assert.ok(v.nose - v.horizon >= 15, 'the horizon is 15 points or more above the nose');
  assert.ok(v.nose - v.runway150 >= 15, 'and so is the runway 150 m ahead');
  assert.ok(Math.abs(v.camera.y - v.floor) < 1e-9, 'the camera is on its floor');
  assert.ok(Math.abs(v.floor - 4.36) < 0.01, `the floor is 4.36 m: ${v.floor}`);
});

test('"The F-4C parked: the view it had. The camera is within 0.01 m of where 0.0.53 put it"', async () => {
  const v = await parked(AIRPLANES[0]);
  say(`the F-4C parked, ${F4C.standingPitchDeg} degrees: the camera ${f3(v.camera.y)} m above the runway (its floor ${f3(v.floor)}), 0.0.53 ${f3(v.was.y)}: ${f3(v.camera.distanceTo(v.was))} m apart; the horizon ${f1(v.horizon)} points down, the nose ${f1(v.nose)}`);
  assert.ok(v.camera.distanceTo(v.was) < 0.01, `within 0.01 m: ${v.camera.distanceTo(v.was)}`);
});

test('"In the air nothing changes. Each airplane level and 15 degrees nose up at 100 m, and banked 60: the camera is where 0.0.53 put it, to the last digit"', async () => {
  for (const plane of AIRPLANES) {
    for (const [pitch, bank] of [[0, 0], [15, 0], [0, 60], [15, 60], [-20, -60]]) {
      const v = await look(plane, 100, pitch, bank);
      assert.deepEqual(v.camera.toArray(), v.was.toArray(), `${plane.name}, ${pitch} up, banked ${bank}`);
    }
  }
});

test('"The F-4C at rotation, 10 degrees nose up on its wheels, and 15 degrees up 2 m off the runway: the camera is where 0.0.53 put it, to the last digit; its floor is Wings\' 1.2 m" (the closeout)', async () => {
  const p = AIRPLANES[0];
  const v = await look(p, F4C.standingFt * FT + 0.5, 10), off = await look(p, F4C.standingFt * FT + 2, 15);
  say(`the F-4C 10 degrees up on its wheels: the camera ${f2(v.camera.y)} m up (0.0.53: ${f2(v.was.y)}; 0.0.54: 6.15), the horizon ${f1(v.horizon - v.nose)} points below the nose; 15 degrees up and 2 m off the runway: ${f2(off.camera.y)} m (0.0.53: ${f2(off.was.y)}), the horizon ${f1(off.horizon - off.nose)} below the nose`);
  assert.equal(v.floor, 1.2, 'the floor is Wings\' 1.2 m');
  assert.deepEqual(v.camera.toArray(), v.was.toArray(), 'at rotation, where 0.0.53 put it');
  assert.deepEqual(off.camera.toArray(), off.was.toArray(), 'just off the runway, where 0.0.53 put it');
});

test('"The shake is the same size on screen for every airplane", and "half of what it was: 0.07 m for each 17.7 m of airplane" (milestone 8.5\'s feel round)', async () => {
  const shares = [];
  for (const plane of AIRPLANES) {
    const v = await look(plane, 1000, 0, 0, 1);
    shares.push(v.shake / v.behind);
    say(`${plane.name}, ${f2(plane.size)} m, at full buffet: the camera moved ${f3(v.shake)} m at that moment, ${(v.shake / v.behind * 100).toFixed(2)}% of the ${f1(v.behind)} m it stands behind; at its worst ${f3(0.07 / 17.7 * plane.size)} m each way (to 0.0.77, ${f3(0.14 / 17.7 * plane.size)})`);
    // The three sums of sines are 1.5 at the most each, so the camera is never moved further than this; and at some moment of a second it is moved most of it.
    let most = 0;
    for (let k = 1; k <= 120; k++) most = Math.max(most, (await look(plane, 1000, 0, 0, 1, k / 120)).shake);
    const each = 0.07 / 17.7 * plane.size;
    assert.ok(most <= 1.5 * Math.sqrt(3) * each * 1.02 && most > 1.5 * each, `${plane.name}: moved ${most} m at the most, by 0.07 m for each 17.7 m of airplane (${each})`);
  }
  assert.ok(Math.abs(shares[1] / shares[0] - 1) < 0.01, `the same share of the distance behind, within 1%: ${shares}`);
  assert.ok(Math.abs(AIRPLANES[0].size / 17.7 - 1) < 0.02, `the F-4C's is within 2% of 0.0.53's: its model is ${AIRPLANES[0].size} m`);
  const half = await look(AIRPLANES[1], 1000, 0, 0, 0.5), full = await look(AIRPLANES[1], 1000, 0, 0, 1);
  assert.ok(Math.abs(half.shake / full.shake - 0.25) < 1e-9, 'and still by the square of the buffet');
});

test('an airplane that gives no standing height keeps Wings\' 1.2 m', async () => {
  const { createChaseCamera, CLEAR } = await import('../src/render/camera.js');
  const chase = createChaseCamera(20000);
  assert.equal(chase.floor, CLEAR);
  chase.frame(10);
  assert.equal(chase.floor, 1.2);
  chase.frame(10, 2);
  assert.equal(chase.floor, 1.2, 'nor does one that stands level on its wheels (the closeout)');
  chase.frame(10, 2, true);
  assert.ok(chase.floor > 1.2, 'one that stands nose up has the floor');
});

// ---- milestone 8.5, pull request 7: the P-51D's floor, let go by the airspeed (#185) ----

const SMALL = 0.1;   // the line's tenth
/** A hand: the stick goes toward what is asked over about a third of a second. */
const hand = (at = 0) => (to) => (at += (P.clamp(to, -1, 1) - at) * DT / 0.3);
/** The stick that takes the nose to an angle. */
const nose = (r, deg) => 0.08 * (deg - r.pitch) - 0.03 * r.pitchRate;
let loaded = null;
const module = () => (loaded ??= moduleWith(P51D, 'weh'));

/** A takeoff at full throttle: `stick(r, seconds off the runway)`. Its rows to 10 s after liftoff, and the liftoff. */
async function takeoff(stick, flaps = 0.5) {
  const flight = Flight.start(await module(), P51D), hands = hand();
  let off = null, left = null;
  const rows = P.fly(flight, 60, (r) => {
    if (off === null) { left = r.onWheels ? null : left ?? r.t; if (left !== null && r.t > left + 1) off = left; }
    if (off !== null && r.t > off + 10) return false;
    return { throttle: 1, brake: false, flaps, pitch: hands(stick(r, left === null ? 0 : r.t - left)), roll: r.onWheels ? 0 : P.wingsLevel(r) };
  });
  flight.dispose();
  return { rows, off };
}
const eased = (kt) => (r) => (r.kt > kt ? nose(r, 10) : 0);
const threePoint = (r, up) => (up <= 0 ? 1 : nose(r, Math.max(10, 16 - 3 * up)));

/** A landing off a 105 knot final from 300 ft: on its main wheels with some power on, or held off to a three-point one. Its rows to 2 s of standing still, and the touch. */
async function landing(three) {
  const flight = P.inTheAir(await module(), P51D, 300, 105, { controls: { gear: true, flaps: 1 }, crashOverride: false });
  const level = P.seen(flight).pitch, hands = hand(flight.trimmed.pitch);
  let trim = flight.trimmed.pitch, power = flight.trimmed.throttle, lean = 0, down = null, still = 0;
  const rows = P.fly(flight, 120, (r) => {
    const up = r.agl - P51D.standingFt;
    if (down === null && r.onWheels) down = r;
    if (down) return r.kt < 1 && ++still > 2 / DT ? false : { throttle: 0, brake: true, roll: 0, pitch: hands(three ? 1 / 3 : 0) };
    const flare = P.clamp((40 - up) / 36, 0, 1), final = level - 3;
    let throttle, deg;
    if (flare === 0 || !three) {   // the speed on the throttle; the wheel landing's sink rate eases with the height
      power = P.clamp(power + 0.006 * DT * (105 - r.kt), 0, 1);
      throttle = power + 0.03 * (105 - r.kt);
      deg = flare === 0 ? final : P.clamp(level + 0.02 * (-(15 * up + 100) - r.fpm), level - 5, 14.5);
    } else {   // held off: the nose to its standing angle, the sink rate on the throttle
      const sink = -(100 + 460 * (1 - flare));
      lean += 0.0006 * DT * (sink - r.fpm);
      throttle = power + lean + 0.0008 * (sink - r.fpm);
      deg = final + (13.6 - final) * flare;
    }
    trim = P.clamp(trim + (flare === 0 ? 0.03 : 0.12) * DT * (deg - r.pitch), -1, 1);
    return { throttle: P.clamp(throttle, 0, 1), brake: false, roll: P.wingsLevel(r), pitch: hands(trim + nose(r, deg)) };
  });
  assert.equal(flight.ended, null, 'the flight goes on');
  flight.dispose();
  return { rows, down };
}

/** A flight's rows through the game's camera, a frame every second step. `free`: the ordinary chase view, with no ground near. */
async function filmed(rows, free = false) {
  const THREE = await three(), { createChaseCamera } = await import('../src/render/camera.js'), plane = AIRPLANES[1];
  const chase = createChaseCamera(20000), { camera } = chase, position = new THREE.Vector3(), q = new THREE.Quaternion();
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  chase.frame(plane.size, P51D.standingFt * FT, true);
  const down = (v) => (1 - v.project(camera).y) / 2 * 100;   // down the screen, per cent of its height
  return rows.filter((r, k) => k % 2 === 0).map((r) => {
    position.set(0, r.agl * FT, 0);
    q.set(...attitude(0, r.pitch * D, r.bank * D));
    chase.update(position, q, 2 * DT, free ? -1000 : 0, 0, undefined, r.kt);
    camera.updateMatrixWorld();
    return { t: r.t, kt: r.kt, agl: r.agl, pitch: r.pitch, height: camera.position.y, from: camera.position.clone().sub(position).toArray(),
      sits: down(position.clone()) - 50, overNose: down(new THREE.Vector3(...plane.nose).applyQuaternion(q).add(position)) - down(new THREE.Vector3(0, 0, -1e7)) };
  });
}
/** The most a rate changes from one frame to the next, as a share of its largest: of `of(frame)`, a list of numbers. `counts(t)`: whether a change then is judged. */
function sudden(frames, of, counts = () => true) {
  const rates = frames.slice(1).map((f, k) => of(f).map((x, i) => (x - of(frames[k])[i]) / (2 * DT)));
  const largest = Math.max(...rates.map((v) => Math.hypot(...v)));
  let change = 0, at = null;
  for (let k = 1; k < rates.length; k++) {
    const d = Math.hypot(...rates[k].map((x, i) => x - rates[k - 1][i]));
    if (d > change && counts(frames[k].t)) { change = d; at = frames[k].t; }
  }
  return { largest, share: change / largest, at };
}
const strays = (frames, sits) => Math.max(...frames.map((f) => Math.abs(f.sits - sits)));
const from = (f) => f.from, place = (f) => [f.sits];

test('the P-51D\'s takeoffs: "From liftoff on ... the P-51D stays within 1% of the screen\'s height of where it sits in the climb", and "the camera\'s rate against the airplane never changes by more than a tenth of its largest from one frame to the next"', async () => {
  const takeoffs = [['the nose eased up from 130 knots', eased(130)], ['the nose eased up from 95 knots', eased(95)], ['three-point, 1/2 flaps', threePoint], ['three-point, full flaps', threePoint, 1], ['the phone level to liftoff', (r, up) => (up <= 0 ? 0 : nose(r, 10))]];
  for (const [name, stick, flaps] of takeoffs) {
    const { rows, off } = await takeoff(stick, flaps), frames = await filmed(rows), free = await filmed(rows, true);
    const climb = free.at(-1).sits, flying = frames.filter((f) => f.t >= off - 1e-9), away = strays(flying, climb), camera = sudden(frames, from), seen = sudden(frames, place);
    const hidden = frames.filter((f) => f.t < off && f.overNose < 0);
    say(`takeoff, ${name}: off at ${f1(flying[0].kt)} kt, ${f1(flying[0].pitch)} degrees up; from there it sits within ${f2(away)}% of the screen's height of its ${f1(climb)}% in the climb (parked ${f1(frames[0].sits)}%); the camera's rate, ${f2(camera.largest)} m/s at the most, changes by ${f1(camera.share * 100)}% of that in a frame at the most, the airplane's place on the screen by ${f1(seen.share * 100)}%; the camera never lower than ${f2(Math.min(...frames.map((f) => f.height)))} m`);
    say(`  reported, the horizon over the tip of its nose, % of the screen's height: ${[0, 40, 55, 65, 75, 85, 95, 105].map((kt) => frames.find((f) => f.t < off && f.kt >= kt && (kt === 0 || f.t > 11))).filter(Boolean).map((f) => `${f1(f.overNose)} at ${f.kt.toFixed(0)} kt`).join(', ')}, ${f1(flying[0].overNose)} at liftoff; under it on the runway ${hidden.length ? `from ${hidden[0].kt.toFixed(0)} to ${hidden.at(-1).kt.toFixed(0)} kt, ${f1(hidden.length * 2 * DT)} s` : 'never'}`);
    assert.ok(away <= 1, `${name}: within 1% (${away})`);
    assert.ok(camera.share <= SMALL, `${name}: the camera's rate, ${camera.share} at ${camera.at}`);
    assert.ok(seen.share <= SMALL, `${name}: and its place on the screen, ${seen.share} at ${seen.at}`);
    assert.ok(Math.min(...frames.map((f) => f.height)) >= 1.2, 'the camera is never lower than 1.2 m');
  }
});

test('the P-51D\'s landings: "A wheel landing and a three-point landing: within 1% from 50 ft to the touch, and back to the parked view by the stop, with the same smoothness"', async () => {
  const parkedAt = await parked(AIRPLANES[1]);
  for (const [name, three] of [['on its main wheels', false], ['three-point', true]]) {
    const { rows, down } = await landing(three), frames = await filmed(rows), free = await filmed(rows, true), last = frames.at(-1);
    const jolt = (t) => t >= down.t - 0.02 && t < down.t + 0.5, climb = free[0].sits;
    const over = strays(frames.filter((f) => f.agl - P51D.standingFt <= 50 && f.t <= down.t), climb);
    const camera = sudden(frames, from, (t) => !jolt(t)), whole = sudden(frames, from), ordinary = sudden(free, from), seen = sudden(frames, place);
    say(`landing, ${name}: touches at ${f1(down.kt)} kt, ${f1(down.pitch)} degrees up, sinking ${(-down.fpm).toFixed(0)} ft/min; from 50 ft to the touch it sits within ${f2(over)}% of its place in the climb; stopped, the camera ${f2(last.height)} m up (parked ${f2(parkedAt.camera.y)}) and the airplane at ${f1(last.sits)}% (parked ${f1((await filmed([{ t: 0, kt: 0, agl: P51D.standingFt, pitch: P51D.standingPitchDeg, bank: 0 }]))[0].sits)}%)`);
    say(`  the camera's rate, ${f2(camera.largest)} m/s at the most, changes by ${f1(camera.share * 100)}% of that in a frame at the most but for the half second after the touch, where it is ${f1(whole.share * 100)}% (${f1(ordinary.share * 100)}% of its own largest for the ordinary view with no floor); the airplane's place on the screen by ${f1(seen.share * 100)}%, all the way`);
    if (three) assert.ok(down.pitch > 13 && down.pitch < 16, `three-point: ${down.pitch} degrees up at the touch`);
    assert.ok(-down.fpm < 300, `a landing, not an arrival: ${down.fpm}`);
    assert.ok(over <= 1, `${name}: within 1% from 50 ft to the touch (${over})`);
    assert.ok(Math.abs(last.height - parkedAt.floor) < 0.05, `the parked view by the stop: ${last.height} m`);
    assert.ok(camera.share <= SMALL, `${name}: the camera's rate, ${camera.share} at ${camera.at}, the touch at ${down.t}`);
    assert.ok(seen.share <= SMALL, `${name}: its place on the screen, ${seen.share} at ${seen.at}, the touch at ${down.t}`);
  }
});

test('"The other four airplanes\' views are the same to the last digit, parked, at rotation and in the air", at any airspeed', async () => {
  const THREE = await three(), { createChaseCamera } = await import('../src/render/camera.js');
  for (const [file, aircraft] of [['f4c', F4C], ['kc135r', KC135R], ['b26b', B26B], ['f35a', F35A]]) {
    const { size } = modelOf(`models/${file}.glb`), standing = aircraft.standingFt * FT, chase = createChaseCamera(20000), was = new THREE.PerspectiveCamera(55, 1, 0.5, 20000);
    chase.frame(size, standing, aircraft.startsNoseUp === true);
    for (const [up, pitch, bank, knots] of [[0, aircraft.standingPitchDeg, 0, 0], [0, aircraft.standingPitchDeg, 0, 70], [0.5, 10, 0, 130], [2, 15, 3, 160], [0.2, 18, 0, 90], [100, 0, 0, 250], [100, 15, 60, 250], [100, -20, -60, 450]]) {
      const position = new THREE.Vector3(0, standing + up, 0), q = new THREE.Quaternion(...attitude(0, pitch * D, bank * D));
      chase.reset();
      chase.update(position, q, 1 / 60, 0, 0, undefined, knots);
      // 0.0.76's camera, the plain way.
      const at = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(q);
      was.position.copy(position).add(at(0, 4.2 / 17.7 * size, 21 / 17.7 * size));
      was.position.y = Math.max(was.position.y, 1.2);
      was.up.copy(at(0, 1, 0));
      was.lookAt(at(0, 3.2 / 17.7 * size, -(18 / 17.7) * size).add(position));
      assert.deepEqual(chase.camera.position.toArray(), was.position.toArray(), `${file}, ${pitch} degrees up at ${knots} kt: where it is`);
      assert.deepEqual(chase.camera.quaternion.toArray(), was.quaternion.toArray(), `${file}, ${pitch} degrees up at ${knots} kt: which way it looks`);
    }
  }
});
