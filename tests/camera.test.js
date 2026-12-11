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
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readGlb, poseOf, verticesUnder, worldMatrices } from '../models/glb.mjs';
import { three } from './three.js';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { P51D } from '../src/sim/aircraft/p51d.js';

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

test('"The shake is the same size on screen for every airplane", and "the F-4C\'s shake is what it was: 0.14 m for each 17.7 m of airplane"', async () => {
  const shares = [];
  for (const plane of AIRPLANES) {
    const v = await look(plane, 1000, 0, 0, 1);
    shares.push(v.shake / v.behind);
    say(`${plane.name}, ${f2(plane.size)} m, at full buffet: the camera moved ${f3(v.shake)} m at that moment, ${(v.shake / v.behind * 100).toFixed(2)}% of the ${f1(v.behind)} m it stands behind; at its worst ${f3(0.14 / 17.7 * plane.size)} m each way (0.0.53: 0.140)`);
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
