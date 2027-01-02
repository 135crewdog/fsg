// The app turns every propeller a model has (src/render/aircraft.js), headless. New in FSG, milestone 7 (pull
// request 2), when the B-26B's model arrived with two; the "done" line is in docs/milestones/7.md: "Both propellers
// are found ... The app turns both and swaps each disc in when fast, by the rule the P-51D's one propeller has."
//
// The models' own parts, by their names and places, are handed to the app's airplane where the page's loader would
// hand it the file: nothing is drawn, so no picture is unpacked.
//
// Milestone 10 (pull request 3): the SPAD XIII's turns the other way, its windscreen is seen through beside its disc,
// and its wheels roll. The "done" lines are in docs/milestones/10.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readAccessor, readGlb } from '../models/glb.mjs';
import * as MEASURE from '../models/measure.mjs';
import { SPAD13 } from '../src/sim/aircraft/spad13.js';
import { three } from './three.js';

const THREE = await three();
const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
const { PROPELLERS, createAircraft } = await import('../src/render/aircraft.js');

/** A model's parts as the loader gives them: each node, with its name, its place, its points and a plain material for each the file has. */
function sceneOf(file) {
  const glb = readGlb(new URL(`../${file}`, import.meta.url)), { json } = glb, scene = new THREE.Group();
  const materials = json.materials.map(() => new THREE.MeshStandardMaterial());
  const shape = ({ attributes }) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(readAccessor(glb, attributes.POSITION).flat(), 3));
  const build = (index) => {
    const node = json.nodes[index], [skin] = json.meshes[node.mesh]?.primitives ?? [], part = skin ? new THREE.Mesh(shape(skin), materials[skin.material]) : new THREE.Group();
    part.name = node.name;
    if (node.translation) part.position.fromArray(node.translation);
    if (node.rotation) part.quaternion.fromArray(node.rotation);
    for (const child of node.children ?? []) part.add(build(child));
    return part;
  };
  for (const root of json.scenes[json.scene ?? 0].nodes) scene.add(build(root));
  return scene;
}
async function airplaneOf(glb, settings = {}) {
  const loads = GLTFLoader.prototype.loadAsync;
  GLTFLoader.prototype.loadAsync = async (file) => ({ scene: sceneOf(file), animations: [] });
  try { return await createAircraft({ glb, ...settings }).ready; } finally { GLTFLoader.prototype.loadAsync = loads; }
}
const axis = (hub) => new THREE.Vector3(0, 0, 1).applyQuaternion(hub.quaternion);
const RPM = 2 * Math.PI / 60;
// What the SPAD's settings say for the picture (src/sim/aircraft/spad13.js, since milestone 10's pull request 4; to pull request 3 written out here).
const SPAD = (({ leftHandedPropeller, glass, wheels, rolling }) => ({ leftHandedPropeller, glass, wheels, rolling }))(SPAD13);
assert.deepEqual(SPAD, { leftHandedPropeller: true, glass: ['Windscreen'], wheels: ['wheel_tail', 'wheel_left', 'wheel_right'], rolling: ['wheel_left', 'wheel_right'] });

// Each with the way its propellers turn, seen from the cockpit: -1 clockwise (backwards about an axis that points aft), 1 counter-clockwise.
for (const [glb, hubs, way, settings] of [
  ['./models/p51d.glb', ['propeller'], -1], ['./models/b26b.glb', ['propeller_left', 'propeller_right'], -1], ['./models/spad13.glb', ['propeller'], 1, SPAD],
]) {
  test(`${glb}: the app turns ${hubs.length > 1 ? 'both its propellers' : 'its propeller'} ${way < 0 ? 'clockwise' : 'counter-clockwise'} seen from the cockpit, at the engine's speed, about the thrust line, and swaps each disc in when fast`, async () => {
    const airplane = await airplaneOf(glb, settings), part = (name) => airplane.getObjectByName(name);
    const shown = () => hubs.map((hub) => [part(`${hub}_blades`).visible, part(`${hub}_disc`).visible]);
    const every = (blades, disc, why) => assert.deepEqual(shown(), hubs.map(() => [blades, disc]), why);
    every(true, false, 'parked: the blades, no disc');
    const axes = hubs.map((hub) => axis(part(hub))), from = hubs.map((hub) => part(hub).rotation.z);
    // First a twentieth of a turn, to see which way: seen from behind, a blade's tip at the top goes to the right (x) if it turns clockwise.
    for (const hub of hubs) {
      const held = part(hub).rotation.z;
      part(hub).rotation.z = 0;
      airplane.propeller(300, 0.01);
      const top = new THREE.Vector3(0, 1, 0).applyEuler(part(hub).rotation);
      assert.equal(Math.sign(top.x), -way, `${hub} goes ${way < 0 ? 'clockwise' : 'counter-clockwise'}`);
      part(hub).rotation.z = held;
    }
    hubs.forEach((hub, k) => { part(hub).rotation.z = from[k]; });
    // Slow: a tenth of a second at 300 rpm is half a turn.
    airplane.propeller(300, 0.1);
    every(true, false, '300 rpm: the blades');
    hubs.forEach((hub, k) => {
      assert.ok(Math.abs(part(hub).rotation.z - from[k] - way * 300 * RPM * 0.1) < 1e-9, `${hub} turned half a turn`);
      assert.ok(axis(part(hub)).distanceTo(axes[k]) < 1e-9, `${hub} turned about its own axis`);
      assert.ok(axes[k].z > 0.99, `${hub}'s axis points aft`);
    });
    airplane.propeller(450, 0.1);
    every(true, true, 'between 400 and 500 rpm: both, the one giving way to the other');
    airplane.propeller(1350, 0);
    every(false, true, '1,350 rpm: the disc alone');
    for (const hub of hubs) {
      const { material } = part(`${hub}_disc`);
      assert.ok(material.transparent && !material.depthWrite && material.opacity === 0.5, `${hub}: a see-through disc, at its faintest`);
    }
    // The skin, which every other part wears, is not the disc's to fade.
    assert.equal(part('airframe').material.opacity, 1);
    const fast = hubs.map((hub) => part(hub).rotation.z);
    airplane.propeller(1350, 1);
    hubs.forEach((hub, k) => assert.ok(Math.abs(part(hub).rotation.z - fast[k] - way * 1350 * RPM * 0.001) < 1e-9, `${hub}'s disc drifts, a thousandth of its speed`));
  });
}

test('an airplane with no propeller is passed over, and the names are the same for the app and for models/measure.mjs', async () => {
  const airplane = await airplaneOf('./models/kc135r.glb');
  assert.doesNotThrow(() => airplane.propeller(0, 0.1));
  assert.deepEqual(PROPELLERS, MEASURE.PROPELLERS);
});

test('./models/spad13.glb: its windscreen is seen through, drawn in the propeller disc\'s order, so the farther of the two is drawn first from ahead and from behind', async () => {
  const airplane = await airplaneOf('./models/spad13.glb', SPAD), glass = airplane.getObjectByName('Windscreen'), disc = airplane.getObjectByName('propeller_disc');
  assert.ok(glass.material.transparent && !glass.material.depthWrite && glass.renderOrder === disc.renderOrder && glass.renderOrder > airplane.getObjectByName('airframe').renderOrder);
  assert.ok(glass.material !== disc.material, 'and the disc fades without it');
  // three.js draws parts of one order by how far their own middles are from the camera (WebGLRenderer, `projectObject`): the far one first.
  airplane.updateMatrixWorld(true);
  const middle = (part) => { part.geometry.computeBoundingSphere(); return part.geometry.boundingSphere.center.clone().applyMatrix4(part.matrixWorld); };
  for (const [from, z, first] of [['behind', 12, disc], ['ahead', -12, glass]]) {
    const camera = new THREE.PerspectiveCamera(50, 2, 0.5, 1000);
    camera.position.set(0, 3, z);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);
    const depth = (part) => middle(part).project(camera).z;
    assert.equal(depth(disc) > depth(glass) ? disc : glass, first, `from ${from}`);
  }
  // The P-51D's settings name no glass: its canopy is painted, and drawn with its skin.
  assert.equal((await airplaneOf('./models/p51d.glb')).getObjectByName('airframe').renderOrder, 2);
});

test('./models/spad13.glb: its main wheels roll along the ground, once round for each 2 pi of their radius, forward when it goes forward, each only while it is on the ground', async () => {
  const airplane = await airplaneOf('./models/spad13.glb', SPAD), FT = 0.3048, names = SPAD.rolling;
  const wheel = (name) => airplane.getObjectByName(name), points = wheel('wheel_left').geometry.attributes.position;
  const radius = Math.max(...Array.from({ length: points.count }, (_, k) => Math.hypot(points.getX(k), points.getY(k))));
  assert.ok(Math.abs(radius - 0.3365) < 0.001, `its tyre is ${radius} m in radius`);
  // Where the spot of each wheel that was at its top is now, from its axle, in the airplane's axes (x right, y up, z aft).
  const tops = names.map((name) => new THREE.Vector3(0, 1, 0).applyQuaternion(wheel(name).quaternion.clone().invert()));
  const top = (k) => tops[k].clone().applyQuaternion(wheel(names[k]).quaternion);
  // (Within a millionth: the file keeps its turns in single precision.)
  const near = (v, x, y, z, why) => assert.ok(v.distanceTo(new THREE.Vector3(x, y, z)) < 1e-6, `${why}: ${v.toArray()}`);
  const down = [true, true, true], round = 2 * Math.PI * radius / FT;   // feet rolled in one turn
  airplane.roll(round, down, 0.25);   // a quarter of a turn, at a turn a second
  for (const k of [0, 1]) near(top(k), 0, 0, -1, 'forward: the top of the wheel has gone to the front');
  airplane.roll(round, down, 0.75);
  for (const k of [0, 1]) near(top(k), 0, 1, 0, 'one turn: where it was');
  airplane.roll(-round, down, 0.25);
  for (const k of [0, 1]) near(top(k), 0, 0, 1, 'pushed back, it rolls back');
  airplane.roll(round, [true, false, true], 0.25);
  near(top(0), 0, 0, 1, 'the left wheel is off the ground: it stands still');
  near(top(1), 0, 1, 0, 'the right one rolls');
  airplane.roll(round, [false, false, false], 1);
  airplane.roll(round, down, 0);   // paused
  near(top(0), 0, 0, 1, 'in the air, and paused: still');
  near(top(1), 0, 1, 0, 'in the air, and paused: still');
  // Every other airplane names none, and is passed over.
  const mustang = await airplaneOf('./models/p51d.glb'), before = mustang.getObjectByName('wheel_left').quaternion.toArray();
  mustang.roll(100, down, 1);
  assert.deepEqual(mustang.getObjectByName('wheel_left').quaternion.toArray(), before);
});
