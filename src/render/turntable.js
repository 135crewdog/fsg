// The airplane on the menu's Airplane tab, turning slowly under the game's own sky. New in FSG (milestone 7.1, pull
// request 4: docs/milestones/7.1.md), as the owner judged it on the mockup: once round in 20 s, seen from 14 degrees
// above, its gear down, in the middle of the space over the card and as wide as fits there at any heading. It is a second
// scene on the flight's own renderer (src/render/world.js, `stage`), with no land in it, so the flight's picture is not
// touched and a frame is one light model and the sky.
import * as THREE from 'three';
import { FAR } from './world.js';

const ROUND_S = 20, ABOVE = 14 * Math.PI / 180, FIRST = -0.7;   // seconds a turn; the camera's height, and the first heading, radians
const ACROSS = 0.85, TALL = 2;   // the airplane's size on the screen: this much of the space's width, or of its height if that is less
const STANDING = { gear: 1, flaps: 0, speedbrake: 0, elevator: 0.5, aileron: 0.5, rudder: 0.5 };

/**
 * `world` is src/render/world.js's. Returns { scene, camera, heading, put(airplane, seconds, space, view) }: `put` readies
 * a frame, `seconds` on from the last, with `airplane` (src/render/aircraft.js's, loaded; it leaves the scene it was in)
 * or null, the sky alone. `space` is the place it has on the screen, { left, top, width, height }, and `view` the whole
 * picture's { width, height }, all in CSS pixels.
 */
export function createTurntable(world) {
  const { scene, follow } = world.stage();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, FAR);
  let heading = FIRST, on = null;
  return {
    scene, camera,
    get heading() { return heading; },
    put(airplane, seconds, space, view) {
      if (on !== airplane && on?.parent === scene) scene.remove(on);
      on = airplane;
      const focal = view.height / 2 / Math.tan(camera.fov * Math.PI / 360);
      if (airplane) {
        if (airplane.parent !== scene) scene.add(airplane);
        heading = (heading + seconds * 2 * Math.PI / ROUND_S) % (2 * Math.PI);
        airplane.position.set(0, 0, 0);
        airplane.rotation.set(0, heading, 0);
        airplane.set(STANDING);
        airplane.propeller(0, 0);
        airplane.burner(null, 0);
        const away = airplane.size * focal / Math.min(space.width * ACROSS, space.height * TALL) + airplane.size / 2;
        camera.position.set(0, away * Math.sin(ABOVE), away * Math.cos(ABOVE));
        camera.lookAt(0, 0, 0);
      }
      camera.aspect = view.width / view.height;
      camera.setViewOffset(view.width, view.height, view.width / 2 - (space.left + space.width / 2), view.height / 2 - (space.top + space.height / 2), view.width, view.height);
      follow(camera);
    },
  };
}
