// The airplane on screen. Any model built to docs/models.md works: the app knows no airplane's hinges, only
// the named motions a model carries, each one second long, where the time is the position.
// After 135crewdog/wings, src/render/aircraft.js, commits 557a8d0 and, for its afterburner plumes, commit 6d689b7
// (itself after Rage's). Changed for FSG: the aircraft's settings are handed in (src/sim/aircraft/), with its
// model's file and its plumes; each plume is lit by its own engine's afterburner, as JSBSim gives it, where
// Wings lit all of them from one number; a propeller is turned, as docs/models.md has it; and Wings' map
// silhouette (milestone 4, pull request 7) puts the moving parts and the plumes back as they were when it is done,
// since FSG's airplane stands parked, its gear down, before any flight sets them. An airplane may have two propellers
// (milestone 7, pull request 2: the B-26B): every one the model has is turned, all at the one speed. And an airplane that
// is replaced gives back what it holds on the graphics chip (`free`; milestone 7.1, pull request 3), as three.js's manual
// says to (threejs.org/manual, "How to dispose of objects": nothing is released by itself, and disposing of a material
// leaves its textures). And since milestone 10 (docs/milestones/10.md, pull request 3: the SPAD XIII), three things an
// airplane's settings may name: a propeller that turns the other way, glass that is seen through, and wheels that roll.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createPlume } from './plume.js';

const FT = 0.3048;

/**
 * The names a model gives its propellers (docs/models.md): one airplane's one, or a twin's two. Each is a hub that
 * holds two parts, `<its name>_blades` and `<its name>_disc`.
 */
export const PROPELLERS = ['propeller', 'propeller_left', 'propeller_right'];

/**
 * Returns the airplane's group at once, empty until the model at `aircraft.glb` has loaded; `ready` resolves with the
 * group when it has, and `size` is then the larger of the model's length and span, in metres (the chase
 * camera stands off by it).
 * `set({ flaps, elevator, aileron, rudder, gear })` puts each motion the model has at a position from 0 to 1:
 * gear and flaps from up to down; the controls from full forward or left, through neutral at 0.5, to full
 * back or right. Motions left out stay where they are; one the model lacks (a fixed gear) is passed over.
 * `shown()` reads the motions back from the model: where each one it has stands, 0 to 1 (for the browser checks).
 * `propeller(rpm, dt)` turns every propeller it has, all at the one speed and the same way round, for a frame `dt`
 * seconds long; an airplane with none is passed over. They turn clockwise seen from the cockpit, or counter-clockwise
 * where the settings say `leftHandedPropeller`.
 * `roll(forwardFps, touching, dt)` rolls the wheels the settings name (`rolling`) along the ground for a frame `dt`
 * seconds long: `forwardFps` is the airplane's speed over the ground along its nose, ft/s, and `touching` whether each of
 * its three wheels is on the ground, in the order of the settings' `wheels`. One in the air stands still.
 * The parts the settings name as `glass` are see-through, drawn with the propeller's disc, the farther of them first.
 * `burner(afterburners, dt)` lights the plume at each engine's exit (the settings' `plumes`) from what that
 * engine's afterburner gives, in the engines' order: 0 at dry power, up to 1 at full afterburner. `plumes` is
 * the plumes themselves (src/render/plume.js), for what they show. An airplane with no plumes has none.
 * `silhouette(renderer)`, once loaded, draws the airplane from straight above, gear and flaps up, onto a canvas
 * just its size, nose up: opaque where the airplane is, clear elsewhere (the pause screen's map, src/map.js). Wings'.
 * `free()` takes the airplane out of its scene for good and gives back its shapes, materials and pictures; a model still
 * loading is given back when it comes. The sky it mirrors is the world's (src/render/world.js), and stays.
 */
export function createAircraft(aircraft) {
  const airplane = new THREE.Group();
  // Feet in body axes (forward, right, down) to metres in the model's (right, up, aft), as Wings has it.
  const model = ([x, y, z]) => [y * FT, -z * FT, -x * FT];
  const { exits = [], radiusFt = 0, flame = null } = aircraft.plumes ?? {};
  const plumes = exits.map((at) => createPlume(model(at), radiusFt * FT, flame));
  for (const plume of plumes) airplane.add(plume.mesh);
  airplane.plumes = plumes;
  airplane.burner = (afterburners, dt) => { plumes.forEach((plume, k) => plume.update(afterburners?.[k] ?? 0, dt)); };
  const actions = {};
  let mixer = null, propellers = [], rolling = [], freed = false;
  airplane.size = 0;
  airplane.ready = new GLTFLoader().loadAsync(aircraft.glb).then((gltf) => {
    mixer = new THREE.AnimationMixer(gltf.scene);
    for (const clip of gltf.animations) {
      const action = mixer.clipAction(clip);
      action.play();
      action.paused = true;   // the app sets the time; nothing plays by itself
      actions[clip.name] = action;
    }
    // Drawn after the runway, which lies in the ground's own plane and is drawn in order, not by depth. The
    // order is set on every part: a model is groups within groups, and each group would start the order afresh.
    gltf.scene.traverse((part) => { part.renderOrder = 2; });
    propellers = PROPELLERS.map((name) => ['', '_blades', '_disc'].map((part) => gltf.scene.getObjectByName(name + part) ?? null))
      .filter(([hub]) => hub).map(([hub, blades, disc]) => ({ hub, blades, disc }));
    // What is seen through is drawn last, after the whole airplane, and all in one order: three.js then draws the farther
    // first, by each part's own middle (WebGLRenderer, `projectObject`), so the SPAD's windscreen and its propeller's disc
    // show through one another from ahead and from behind.
    const seenThrough = (root) => root?.traverse((part) => { if (part.material) { part.material.transparent = true; part.material.depthWrite = false; part.renderOrder = 3; } });
    for (const { disc } of propellers) seenThrough(disc);
    for (const name of aircraft.glass ?? []) seenThrough(gltf.scene.getObjectByName(name));
    // A rolling wheel's radius is its own, from its axle (its own Z axis) to its tyre's outside.
    rolling = (aircraft.rolling ?? []).map((name) => {
      const wheel = gltf.scene.getObjectByName(name), points = wheel.geometry.attributes.position;
      let radius = 0;
      for (let k = 0; k < points.count; k++) radius = Math.max(radius, Math.hypot(points.getX(k), points.getY(k)));
      return { wheel, unit: aircraft.wheels.indexOf(name), radius };
    });
    // Measured before it joins the airplane's group, which may already be turned: nose to tail is the model's
    // own z, wingtip to wingtip its x.
    const box = new THREE.Box3().setFromObject(gltf.scene);
    airplane.size = Math.max(box.max.z - box.min.z, box.max.x - box.min.x);
    airplane.add(gltf.scene);
    airplane.set({ gear: 1, flaps: 0, elevator: 0.5, aileron: 0.5, rudder: 0.5 });
    airplane.propeller(0, 0);
    if (freed) airplane.free();
    return airplane;
  });
  airplane.free = () => {
    freed = true;
    airplane.removeFromParent();
    airplane.traverse((part) => {
      part.geometry?.dispose();
      for (const material of [part.material ?? []].flat()) {
        for (const [name, value] of Object.entries(material)) {
          if (!value?.isTexture || name === 'envMap') continue;
          value.dispose();
          value.source.data?.close?.();   // a picture decoded off the page (an ImageBitmap) is given back by hand too
        }
        material.dispose();
      }
    });
  };
  airplane.set = (positions) => {
    if (!mixer) return;
    for (const [name, position] of Object.entries(positions)) {
      const action = actions[name];
      // Just short of the end: at exactly its duration a clip wraps round to its start.
      if (action) action.time = Math.min(Math.max(position, 0), 1) * action.getClip().duration * 0.999999;
    }
    mixer.update(0);
  };
  airplane.silhouette = (renderer, tall = 256) => {
    if (!mixer) return null;
    const parent = airplane.parent, position = airplane.position.clone(), quaternion = airplane.quaternion.clone();
    const parts = airplane.shown(), lit = plumes.map((plume) => plume.mesh.visible);   // FSG: put back when done
    const looks = new THREE.Scene();
    looks.add(airplane);
    airplane.position.set(0, 0, 0);
    airplane.quaternion.identity();
    for (const plume of plumes) plume.mesh.visible = false;
    airplane.set({ gear: 0, flaps: 0, speedbrake: 0, elevator: 0.5, aileron: 0.5, rudder: 0.5 });
    airplane.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(airplane);
    // Looking straight down, the nose (-z) at the top of the picture and the right wing (+x) on the right.
    const camera = new THREE.OrthographicCamera(box.min.x, box.max.x, -box.min.z, -box.max.z, 0.1, 2 * (box.max.y - box.min.y) + 10);
    camera.position.set(0, box.max.y + 5, 0);
    camera.up.set(0, 0, -1);
    camera.lookAt(0, box.min.y, 0);
    const wide = Math.max(1, Math.round((tall * (box.max.x - box.min.x)) / (box.max.z - box.min.z)));
    const target = new THREE.WebGLRenderTarget(wide, tall);
    const clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
    renderer.setRenderTarget(target);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(looks, camera);
    const pixels = new Uint8Array(wide * tall * 4);
    renderer.readRenderTargetPixels(target, 0, 0, wide, tall, pixels);
    renderer.setRenderTarget(null);
    renderer.setClearColor(clear, alpha);
    target.dispose();
    parent?.add(airplane);
    airplane.position.copy(position);
    airplane.quaternion.copy(quaternion);
    airplane.set(parts);
    plumes.forEach((plume, k) => { plume.mesh.visible = lit[k]; });
    // WebGL's rows run bottom up; a canvas's top down. Opaque where anything was drawn.
    const image = new ImageData(wide, tall);
    for (let y = 0; y < tall; y++) {
      for (let x = 0; x < wide; x++) {
        const from = ((tall - 1 - y) * wide + x) * 4, to = (y * wide + x) * 4;
        if (pixels[from + 3] > 32) image.data.set([255, 255, 255, 255], to);
      }
    }
    const canvas = new OffscreenCanvas(wide, tall);
    canvas.getContext('2d').putImageData(image, 0, 0);
    return canvas;
  };
  airplane.shown = () => Object.fromEntries(Object.entries(actions).map(([name, action]) => [name, action.time / action.getClip().duration]));
  // The propellers, each as FlightGear draws its Cessna's (c172p-team, Models/c172p.xml): the solid blades below
  // 500 RPM, turning at the engine's speed; the blurred disc above 400, more see-through the faster it
  // turns (up to half), and drifting round slowly, a thousandth of the real speed, so it does not strobe.
  // Clockwise seen from the cockpit: backwards about the hub's own Z axis, which points aft. A twin's two turn the
  // same way, as the B-26's engines did. The SPAD's geared Hispano-Suiza turns its the other way.
  const way = aircraft.leftHandedPropeller ? 1 : -1;
  airplane.propeller = (rpm, dt) => {
    const fast = rpm > 400, solid = rpm < 500;
    for (const { hub, blades, disc } of propellers) {
      if (blades) blades.visible = solid;
      if (disc) {
        disc.visible = fast;
        disc.traverse((part) => { if (part.material) part.material.opacity = 1 - Math.min(0.5, rpm * 0.0004); });
      }
      hub.rotation.z += way * (rpm / 60) * 2 * Math.PI * dt * (solid ? 1 : 0.001);
    }
  };
  // A wheel rolls its own radius along the ground for each radian it turns. Its own Z axis points to the left wingtip
  // (docs/models.md), so forward is a positive turn about it.
  airplane.roll = (forwardFps, touching, dt) => {
    for (const { wheel, unit, radius } of rolling) if (touching[unit]) wheel.rotateZ((forwardFps * FT * dt) / radius);
  };
  return airplane;
}
