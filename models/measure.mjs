// After 135crewdog/wings, models/measure.mjs, commit 6d689b7. Changed for FSG (milestone 3, pull request 4):
// FSG has no airplane "card", so the numbers go to the author of the airplane's JSBSim file (aircraft/);
// nothing is rounded until it is printed; and the engines' exits are found here (Wings measured them by hand).
//
// Where a model has the things its JSBSim file must agree with: its three wheels, the middle of each engine's
// exit, the middle of its open speedbrake panels, the points of its airframe that reach the ground first with
// the gear up, and whatever else hangs lowest with the gear down, at any attitude it might arrive in. In feet
// from the model's origin (the centre of gravity), in body axes: [forward, right, down]. Since milestone 7 (pull
// request 2, the B-26B), each propeller's hub too, and its size. Since milestone 8 (pull
// request 2, the F-35A), a nozzle whose lip is cut into teeth.
// tests/model.test.js checks an aircraft file's wheels and thrust points against these.

import { readGlb, worldMatrices, verticesUnder, bounds, poseOf } from './glb.mjs';

const FT = 0.3048;
// Model axes are nose -Z, right +X, up +Y, in metres; body axes are x forward, y right, z down, in feet.
const body = ([x, y, z]) => [-z / FT, x / FT, -y / FT];
const roots = (json) => json.scenes[json.scene ?? 0].nodes;

/**
 * A model's three tyres, as docs/models.md names them: the steered wheel first (`wheel_nose`, or a taildragger's
 * `wheel_tail`), then `wheel_left` and `wheel_right`. Milestone 5 (pull request 6): the P-51D is the first taildragger.
 */
export function wheelsOf({ json }) {
  const has = (name) => json.nodes.some((n) => n.name === name);
  return [has('wheel_tail') && !has('wheel_nose') ? 'wheel_tail' : 'wheel_nose', 'wheel_left', 'wheel_right'];
}

/**
 * A model's propellers, by the names docs/models.md gives them (`propeller`, or `propeller_left` and
 * `propeller_right`), left to right: for each, its hub ({ at }, feet from the centre of gravity, body axes), how far
 * the hub's own axis, the thrust line, is tilted nose-up on the fuselage ({ noseUpDeg }), and the circles its disc and
 * its blades' tips turn in ({ disc, blades }, feet across). Milestone 7 (pull request 2).
 */
export const PROPELLERS = ['propeller', 'propeller_left', 'propeller_right'];
export function propellersOf(glb) {
  const { json } = glb, world = worldMatrices(json, poseOf(glb)), index = (name) => json.nodes.findIndex((n) => n.name === name);
  return PROPELLERS.filter((name) => index(name) >= 0).map((name) => {
    const hub = world[index(name)];   // its third column is its own Z axis, which points aft; its fourth, where it is
    const across = (part) => 2 * Math.max(...verticesUnder(glb, index(name + part), world).map((p) => {
      const out = p.map((v, k) => v - hub[12 + k]), along = out.reduce((sum, v, k) => sum + v * hub[8 + k], 0);
      return Math.hypot(...out.map((v, k) => v - along * hub[8 + k]));
    })) / FT;
    return { name, at: body(hub.slice(12, 15)), noseUpDeg: (Math.asin(-hub[9]) * 180) / Math.PI, disc: across('_disc'), blades: across('_blades') };
  });
}

export function contactPoints(glb, wheelNames = wheelsOf(glb)) {
  const { json } = glb;
  const named = (name) => {
    const index = json.nodes.findIndex((n) => n.name === name);
    if (index < 0) throw new Error(`the model has no part named ${name}`);
    return index;
  };
  const all = (world) => roots(json).flatMap((root) => verticesUnder(glb, root, world));
  // Controls centred and flaps up, with the gear down and then up. (A fixed-gear model has no gear motion: the two are the same.)
  const down = worldMatrices(json, poseOf(glb, { gear: 1 })), up = worldMatrices(json, poseOf(glb, { gear: 0 }));
  // A wheel touches along the bottom of its tyre: under its middle, and as
  // wide as the tyre (or the pair of tyres) is.
  const wheel = (name) => {
    const box = bounds(verticesUnder(glb, named(name), down));
    return { at: [(box.min[0] + box.max[0]) / 2, box.min[1], (box.min[2] + box.max[2]) / 2], width: box.max[0] - box.min[0] };
  };
  const measured = Object.fromEntries(wheelNames.map((name) => [name.slice('wheel_'.length), wheel(name)]));   // nose (or tail), left, right
  const wheels = {}, tyres = {}, corners = [];
  for (const [name, w] of Object.entries(measured)) {
    wheels[name] = body(w.at);
    tyres[name] = w.width / FT;
    for (const side of [-1, 1]) corners.push([-w.at[2], w.at[0] + (side * w.width) / 2, -w.at[1]]);
  }
  const airframe = firstToTouch(all(up));
  // With the gear down, legs and doors hang below the airframe too: whatever
  // touches first then, that the tyres and the airframe points don't already cover.
  const known = [...airframe, ...corners];
  const gear = firstToTouch(all(down), known).filter((p) => !known.includes(p));
  return { wheels, tyres, propellers: propellersOf(glb), exits: engineExits(glb), speedbrake: speedbrakeAt(glb), airframe: airframe.map(feet), gear: gear.map(feet) };
}

/**
 * Where the speedbrakes' drag acts: the middle of every part the
 * `speedbrake` motion moves, with them fully open, on the centreline (the
 * panels come in pairs, so their side forces cancel). Feet from the centre
 * of gravity, body axes. Null for a model with no speedbrakes.
 *
 * Milestone 6 (pull request 2): an airplane whose spoilers are its speedbrakes, as the KC-135R's are, has no
 * `speedbrake` motion. Its spoilers both roll it and slow it, so each wing's are a motion of their own,
 * `spoiler_left` and `spoiler_right` (docs/models.md), and its speedbrakes are both sides' together, fully up.
 */
export const SPOILERS = ['spoiler_left', 'spoiler_right'];
export function speedbrakeAt(glb) {
  const { json } = glb;
  const motions = json.animations?.some((a) => a.name === 'speedbrake') ? ['speedbrake'] : SPOILERS.filter((name) => json.animations?.some((a) => a.name === name));
  if (!motions.length) return null;
  const open = worldMatrices(json, poseOf(glb, Object.fromEntries(motions.map((name) => [name, 1]))));
  const parts = [...new Set(json.animations.filter((a) => motions.includes(a.name)).flatMap((a) => a.channels.map((c) => c.target.node)))];
  const points = parts.flatMap((part) => verticesUnder(glb, part, open));
  const mean = [0, 1, 2].map((k) => points.reduce((sum, p) => sum + p[k], 0) / points.length);
  const [x, , z] = body(mean);
  return [x, 0, z];
}

/**
 * The engines' exits, left to right: for each, the middle of the opening ({ at }, feet from the centre of
 * gravity, body axes) and the opening's radius ({ radius }, feet). New in FSG. docs/models.md asks for nothing
 * named: an exit is found by its shape, as the rear end of an open pipe:
 *   - a round rim: at least 12 points of the skin at one station, all within 6 cm of one circle (a nozzle's
 *     lip has an inner and an outer edge), the opening at least 15 cm in radius;
 *   - open at the back: nothing of the airplane inside the opening for the first metre behind it (Wings'
 *     rule for its plumes: the flame comes out into open air);
 *   - a pipe, not a cap or a cone: nothing inside the opening for the half metre ahead of it either.
 * An airplane with no jet engine has none: a model with a propeller is not looked at (since milestone 7, pull request 2:
 * the first rule took a ring of the B-26B's glazed nose, which is hollow behind, for an exit).
 *
 * Milestone 6 (pull request 2), for the KC-135R: a fan engine's (a turbofan's) exit is not an open pipe, and is
 * found by a second rule (fanExits, below). An engine has one exit: where a rim found by the first rule lies on a
 * fan's axis (the back of its fan's hub), the fan's exit is the engine's. The F-4C's two are found as they were, to
 * the last digit.
 *
 * Milestone 8 (pull request 2), for the F-35A: an open pipe whose lip the first rule cannot join up, because it is cut
 * into teeth or drawn with few sides (the F-35A's ten teeth stand 29 cm apart), is found about the axis of another rim
 * on it, by the rings the fan's rule uses (in fanExits, below). The other models' exits are found as they were.
 */
const STATION = 0.01, LINK = 0.2, LIP = 0.06, SMALLEST = 0.15;   // m
export function engineExits(glb) {
  const { json } = glb;
  if (json.nodes.some((n) => PROPELLERS.includes(n.name))) return [];
  const world = worldMatrices(json, poseOf(glb));
  const skin = roots(json).flatMap((root) => verticesUnder(glb, root, world));
  const stations = new Map();
  for (const p of skin) { const k = Math.round(p[2] / STATION); (stations.get(k) ?? stations.set(k, []).get(k)).push(p); }
  const rims = [], pipes = [];
  for (const points of stations.values()) {
    if (points.length < 12) continue;
    // The rims at this station: points joined to their neighbours (within 20 cm of one another).
    const left = [...points];
    while (left.length) {
      const rim = [left.pop()];
      for (let i = 0; i < rim.length; i++) for (let j = left.length - 1; j >= 0; j--) if (Math.hypot(left[j][0] - rim[i][0], left[j][1] - rim[i][1]) < LINK) rim.push(...left.splice(j, 1));
      if (rim.length < 12) continue;
      const box = bounds(rim), cx = (box.min[0] + box.max[0]) / 2, cy = (box.min[1] + box.max[1]) / 2, cz = (box.min[2] + box.max[2]) / 2;
      const out = rim.map((p) => Math.hypot(p[0] - cx, p[1] - cy)), radius = Math.min(...out);
      if (radius < SMALLEST || Math.max(...out) - radius > LIP) continue;
      rims.push([cx, cy]);
      const inside = (from, to) => skin.some((p) => p[2] > cz + from && p[2] < cz + to && Math.hypot(p[0] - cx, p[1] - cy) < radius * 0.8);
      if (inside(0.05, 1) || inside(-0.5, -0.05)) continue;
      pipes.push({ at: body([cx, cy, cz]), radius: radius / FT });
    }
  }
  const fans = fanExits(skin, stations, rims, pipes);
  const onAxis = (pipe) => fans.some((fan) => Math.hypot(fan.at[1] - pipe.at[1], fan.at[2] - pipe.at[2]) * FT < AXIS);
  return [...pipes.filter((pipe) => !onAxis(pipe)), ...fans].sort((a, b) => a.at[1] - b.at[1]);
}

/**
 * A fan engine's exits (milestone 6, pull request 2). A turbofan's fan stream leaves through a ring round its core,
 * whose cowl and plug run on for more than a metre behind the fan nozzle, so the nozzle is not an open pipe. And a
 * big nozzle drawn with few sides (the KC-135R's have ten) has its corners further apart than the first rule's 20 cm,
 * so its rim is not found by joining neighbours. So a fan is found about an axis: the middle of any round rim the
 * first rule found (the back of a fan's hub is one), and at each station the rings about that axis:
 *   - a ring: at least 12 points of the skin at one station, all within 6 cm of one circle about the axis and all
 *     round it (no gap between them of more than 60 degrees), at least 30 cm in radius: a fan's nozzle is big (the
 *     KC-135R's is a metre), and a small cone that closes behind its rim, such as the cap on top of its fin, is not one;
 *   - its duct ends there: nothing of the airplane within a tenth of its radius of its circle from 10 cm to a metre
 *     behind it (a lip's other edge is closer than 10 cm; a pylon above the core is further in);
 *   - with a core inside it: something of the airplane well inside the opening (within eight tenths of it) in the
 *     metre and a half behind it.
 * Of the rings on one axis that pass, the exit is the widest lip, where most of its stream leaves: at the lip's
 * rearmost edge, its opening the lip's inside (its edges within 6 cm of the widest).
 *
 * A jet's nozzle that narrows to a lip further aft looks the same from its front rim: a ring with something inside it
 * behind. So first, on an axis where the first rule found no pipe, a ring is looked for that is itself an open pipe by
 * that rule's own two tests (nothing inside it for a metre behind, nor for the half metre ahead); if there is one, the
 * rearmost is the exit, at its teeth's tips if it has them. A fan's core has its plug inside it, and is not one.
 */
const AXIS = 0.1;      // m: rims whose middles are this close across are on one axis
const ROUND = 60;      // degrees: the most a ring's points may leave open between them
const FAN = 0.3;       // m: the smallest fan nozzle's radius
function fanExits(skin, stations, rims, pipes) {
  const axes = [];
  for (const [cx, cy] of rims) if (!axes.some(([x, y]) => Math.hypot(x - cx, y - cy) < AXIS)) axes.push([cx, cy]);
  const exits = [];
  for (const [cx, cy] of axes) {
    const across = (p) => Math.hypot(p[0] - cx, p[1] - cy);
    const rings = [];
    for (const points of stations.values()) {
      if (points.length < 12) continue;
      // Group the station's points by their distance from the axis: a group ends where the next is more than 6 cm further out.
      const sorted = points.map((p) => [across(p), Math.atan2(p[1] - cy, p[0] - cx), p[2]]).sort((a, b) => a[0] - b[0]);
      for (let i = 0; i < sorted.length;) {
        let j = i + 1;
        while (j < sorted.length && sorted[j][0] - sorted[i][0] <= LIP) j++;
        const group = sorted.slice(i, j);
        i = j;
        if (group.length < 12 || group[0][0] < FAN) continue;
        const angles = group.map((g) => g[1]).sort((a, b) => a - b);
        const gap = Math.max(...angles.map((a, k) => (k ? a - angles[k - 1] : a + 2 * Math.PI - angles.at(-1))));
        if (gap > (ROUND * Math.PI) / 180) continue;
        rings.push({ radius: group[0][0], cz: group.reduce((sum, g) => sum + g[2], 0) / group.length });
      }
    }
    const near = (cz, from, to, test) => skin.some((p) => p[2] > cz + from && p[2] < cz + to && test(across(p)));
    if (!pipes.some((pipe) => Math.hypot(pipe.at[1] * FT - cx, -pipe.at[2] * FT - cy) < AXIS)) {
      const within = (radius) => (r) => r < radius * 0.8;
      const open = rings.filter(({ radius, cz }) => !near(cz, 0.05, 1, within(radius)) && !near(cz, -0.5, -0.05, within(radius)));
      if (open.length) {
        const lip = open.reduce((a, r) => (r.cz > a.cz ? r : a));
        exits.push({ at: body([cx, cy, lip.cz]), radius: lip.radius / FT });
        continue;
      }
    }
    const fan = rings.filter(({ radius, cz }) => !near(cz, 0.1, 1, (r) => Math.abs(r - radius) < radius * 0.1) && near(cz, 0.1, 1.5, (r) => r < radius * 0.8));
    if (!fan.length) continue;
    const widest = Math.max(...fan.map((r) => r.radius)), lip = fan.filter((r) => r.radius > widest - LIP);
    const rear = lip.reduce((a, r) => (r.cz > a.cz ? r : a));
    exits.push({ at: body([cx, cy, rear.cz]), radius: Math.min(...lip.map((r) => r.radius)) / FT });
  }
  return exits;
}

const feet = (p) => p.map((v) => v / FT);
const DEG = Math.PI / 180;

/** How far below the centre of gravity a body-axes point hangs with the airplane pitched and rolled (radians). */
export const depth = ([x, y, z], pitch, roll) => -Math.sin(pitch) * x + Math.cos(pitch) * (Math.sin(roll) * y + Math.cos(roll) * z);

// The attitudes an airplane might meet the ground in: nose 10 degrees down to
// 20 up, 30 degrees of bank either way.
export const ARRIVALS = [];
for (let pitch = -10; pitch <= 20; pitch += 2.5) for (let roll = -30; roll <= 30; roll += 5) ARRIVALS.push([pitch * DEG, roll * DEG]);

/**
 * The airframe's contact points, in metres in body axes: for each arrival
 * attitude, the point of the skin that hangs lowest. Points within 30 cm
 * of one already chosen (or already `known`) are the same corner; the set is
 * the same both sides.
 */
const RADIUS = 0.3;   // m: points closer together than this are the same corner

export function firstToTouch(skin, known = []) {
  const points = skin.map(([x, y, z]) => [-z, x, -y]);   // model axes to body axes
  const chosen = [...known];
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < RADIUS;
  for (const [pitch, roll] of ARRIVALS) {
    const low = points.reduce((a, p) => (depth(p, pitch, roll) > depth(a, pitch, roll) ? p : a));
    const p = Math.abs(low[1]) < 0.05 ? [low[0], 0, low[2]] : low;
    if (chosen.some((q) => near(p, q))) continue;
    // A point off the centreline always brings its mirror image, even when
    // the two are close together: the airplane banks both ways.
    chosen.push(p);
    if (p[1] !== 0) chosen.push([p[0], -p[1], p[2]]);
  }
  return chosen.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
}

// Run as a tool, it prints what it measured, to the hundredth of a foot, for the aircraft file's author:
//   node models/measure.mjs models/f4c.glb
if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const round = (value) => (typeof value === 'number' ? Math.round(value * 100) / 100 : value);
  console.log('feet from the model\'s origin (the centre of gravity), [forward, right, down]:');
  console.log(JSON.stringify(contactPoints(readGlb(process.argv[2])), (key, value) => round(value), 1).replace(/\[\s+([-\d.]+),\s+([-\d.]+),\s+([-\d.]+)\s+\]/g, '[$1, $2, $3]'));
}
