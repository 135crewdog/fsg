// The app turns every propeller a model has (src/render/aircraft.js), headless. New in FSG, milestone 7 (pull
// request 2), when the B-26B's model arrived with two; the "done" line is in docs/milestones/7.md: "Both propellers
// are found ... The app turns both and swaps each disc in when fast, by the rule the P-51D's one propeller has."
//
// The models' own parts, by their names and places, are handed to the app's airplane where the page's loader would
// hand it the file: nothing is drawn, so no picture is unpacked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readGlb } from '../models/glb.mjs';
import * as MEASURE from '../models/measure.mjs';
import { three } from './three.js';

const THREE = await three();
const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
const { PROPELLERS, createAircraft } = await import('../src/render/aircraft.js');

/** A model's parts as the loader gives them: each node, with its name, its place and a plain material for each the file has. */
function sceneOf(file) {
  const { json } = readGlb(new URL(`../${file}`, import.meta.url)), scene = new THREE.Group();
  const materials = json.materials.map(() => new THREE.MeshStandardMaterial());
  const build = (index) => {
    const node = json.nodes[index], part = node.mesh === undefined ? new THREE.Group() : new THREE.Mesh(new THREE.BoxGeometry(), materials[json.meshes[node.mesh].primitives[0].material]);
    part.name = node.name;
    if (node.translation) part.position.fromArray(node.translation);
    if (node.rotation) part.quaternion.fromArray(node.rotation);
    for (const child of node.children ?? []) part.add(build(child));
    return part;
  };
  for (const root of json.scenes[json.scene ?? 0].nodes) scene.add(build(root));
  return scene;
}
async function airplaneOf(glb) {
  const loads = GLTFLoader.prototype.loadAsync;
  GLTFLoader.prototype.loadAsync = async (file) => ({ scene: sceneOf(file), animations: [] });
  try { return await createAircraft({ glb }).ready; } finally { GLTFLoader.prototype.loadAsync = loads; }
}
const axis = (hub) => new THREE.Vector3(0, 0, 1).applyQuaternion(hub.quaternion);
const RPM = 2 * Math.PI / 60;

for (const [glb, hubs] of [['./models/p51d.glb', ['propeller']], ['./models/b26b.glb', ['propeller_left', 'propeller_right']]]) {
  test(`${glb}: the app turns ${hubs.length > 1 ? 'both its propellers' : 'its propeller'} at the engine's speed, about the thrust line, and swaps each disc in when fast`, async () => {
    const airplane = await airplaneOf(glb), part = (name) => airplane.getObjectByName(name);
    const shown = () => hubs.map((hub) => [part(`${hub}_blades`).visible, part(`${hub}_disc`).visible]);
    const every = (blades, disc, why) => assert.deepEqual(shown(), hubs.map(() => [blades, disc]), why);
    every(true, false, 'parked: the blades, no disc');
    const axes = hubs.map((hub) => axis(part(hub))), from = hubs.map((hub) => part(hub).rotation.z);
    // Slow: a tenth of a second at 300 rpm is half a turn, clockwise seen from the cockpit (backwards about an axis that points aft).
    airplane.propeller(300, 0.1);
    every(true, false, '300 rpm: the blades');
    hubs.forEach((hub, k) => {
      assert.ok(Math.abs(part(hub).rotation.z - from[k] + 300 * RPM * 0.1) < 1e-9, `${hub} turned half a turn`);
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
    hubs.forEach((hub, k) => assert.ok(Math.abs(part(hub).rotation.z - fast[k] + 1350 * RPM * 0.001) < 1e-9, `${hub}'s disc drifts, a thousandth of its speed`));
  });
}

test('an airplane with no propeller is passed over, and the names are the same for the app and for models/measure.mjs', async () => {
  const airplane = await airplaneOf('./models/kc135r.glb');
  assert.doesNotThrow(() => airplane.propeller(0, 0.1));
  assert.deepEqual(PROPELLERS, MEASURE.PROPELLERS);
});
