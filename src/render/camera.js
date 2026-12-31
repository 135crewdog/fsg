// The chase camera: behind and a little above the airplane, turning with it
// a beat late, so the airplane stays upright on screen and the horizon tilts.
// A look-around (src/input/look.js) swings it around the airplane.
// After 135crewdog/wings, src/render/camera.js, commit 6d689b7 (itself after Rage's; the same at 557a8d0). Changed for FSG: the
// distances are in airplane sizes, not metres, so one rule frames a Cessna and a Phantom alike. They are
// Wings' own view of its 17.7 m F-4C (21 m behind, 4.2 above, looking 18 m ahead and 3.2 above), divided out.
// An airplane's size is the larger of its length and its span: the F-4C is longer than it is wide, the
// Cessna wider than it is long, and framed by its length alone its tail fell off the bottom of the screen.
// Wings' buffet shake is kept as Wings has it, and since milestone 3 (pull request 10) it is fed (src/sim/buffet.js,
// src/flight.js); `shaking` says what the last frame did, for the browser checks.
// Milestone 5, feel round 2 (docs/milestones/5.md; the owner, 11 December 2026): two more things in airplane sizes.
// The shake: Wings' 0.14 m was for its F-4C with the camera 21 m behind, and behind the P-51D, 13 m off, the same
// 0.14 m was half as much again on screen ("It looks like the plane is going to rattle apart"). And the floor: the
// camera never goes lower above the ground than where it stands with the airplane level on its wheels (its standing
// height, and the camera's height above it), the owner's rule: "The camera stays in position *but* will go no lower
// than X feet above the ground. X is some height that ensures the pilot can see the horizon." A taildragger parked
// nose up swung the camera down onto Wings' 1.2 m, looking up past the tail with the runway behind the airplane.
// In the air nothing changes. Wings' 1.2 m is still the least for an airplane that gives no standing height.
// The milestone's closeout (the owner, 11 December 2026, after flying 0.0.54): the F-4C's view at rotation and in the
// flare was better as it was, the nose coming up past a camera that sinks behind the tail. So the floor is only for an
// airplane that stands nose up on its wheels (a taildragger, `startsNoseUp` in its settings), whose stance it undoes;
// one that stands level on its wheels already has that view parked, and keeps Wings' 1.2 m. One rule, by the kind of
// landing gear, which each airplane's settings already say.
// Milestone 8.5, pull request 7 (docs/milestones/8.5.md, issue #185; the owner: "Just after liftoff", "The airplane
// slides"): that floor held the camera down until well after liftoff and then let go in one frame. It is let go by
// the airspeed now: all of it to a taxi's (HELD_TO), none of it slower than a taildragger lifts off (GONE_BY), and
// back the same way as a landing slows. "Directly constraining the camera position may lead to non-continuous
// motion" (Haigh-Hutchinson, Real-Time Cameras), and one quantity drives it (Nesky, "50 Game Camera Mistakes").
// Three-point, 15 degrees and more nose up, a taildragger's camera then meets the 1.2 m itself, so that is eased onto
// too, and what lifts the camera there tips the view about the airplane, which keeps its place on the screen.
// Milestone 4 (pull request 6): the ground it keeps clear of may be given as a function of where the camera is,
// so over Hawaii it is the ground at the camera's own new place (Wings reads it where the camera was a frame before).

import * as THREE from 'three';

const F4C = 17.7;                                   // m: the airplane Wings' distances were set for
const BEHIND = 21 / F4C, ABOVE = 4.2 / F4C;         // airplane sizes from the airplane's centre of gravity
const AHEAD = 18 / F4C, AIM_ABOVE = 3.2 / F4C;      // where it looks: ahead of the airplane, so the airplane sits low on screen
const LAG = 0.12;                  // s: how late the camera follows a change of attitude
export const CLEAR = 1.2;          // m: the camera never goes lower than this above the ground, whatever the airplane
const NEAR = 0.5;                  // m: the nearest thing it draws (Wings had 1 m, behind a jet twice as far off)

const DEG = Math.PI / 180;
// A taildragger's floor, by calibrated airspeed, knots. The P-51D, the fleet's one: it is off three-point at 89 with full
// flaps and 92 at 1/2 (tests/camera.test.js). Between the two the view goes from the parked one to the ordinary one.
const HELD_TO = 55, GONE_BY = 88;
const SOFT = 1.5;                  // m: how far to either side a taildragger's camera eases onto a floor and off it
const PIVOT = AHEAD / BEHIND;      // the point looked at goes down this much for each metre the camera goes up, and the airplane between them stays put

/** How much of a taildragger's floor there is at an airspeed, 1 to 0: a smooth step (Perlin's), no corner at either end. */
const floorHeld = (knots) => {
  const x = Math.min(1, Math.max(0, (GONE_BY - knots) / (GONE_BY - HELD_TO)));
  return x * x * (3 - 2 * x);
};
/** The larger of x and nothing, its corner rounded over SOFT either side; never less than either. */
const over = (x) => (x >= SOFT ? x : x <= -SOFT ? 0 : (x + SOFT) ** 2 / (4 * SOFT));
const SHAKE = 0.07 / F4C;          // airplane sizes: how far buffet moves the camera at its worst (half Wings' 0.14 m for its F-4C, which was "Too big, all of them": the owner, 30 December 2026, #128)

/**
 * Returns { camera, reset(), update(position, quaternion, dt, groundY, buffet, look, knots) }.
 * `buffet` (0 none to 1 stalled) shakes the camera, as the airframe shakes
 * near the stall. The shake is after Rage's: a few fast sine waves, so it
 * looks rough but is the same on every phone. `look` is the look-around:
 * { yaw, pitch } in degrees, positive left and up, in the airplane's frame.
 * `groundY` is the height of the ground in metres, or a function that gives it for a place: groundY(position),
 * where the camera would stand (three.js axes). The camera stays CLEAR above it.
 * `knots` is the calibrated airspeed: how much of a taildragger's floor there is; no other airplane reads it.
 * `far` is how far it sees (metres): as far as the haze lets it. `size` is the airplane's, in metres (the
 * larger of its length and span), and can be set again when the model has loaded, with how high its centre of
 * gravity stands on its wheels (metres) and whether it stands nose up there, which set the floor.
 */
export function createChaseCamera(far, size = F4C) {
  const camera = new THREE.PerspectiveCamera(55, 1, NEAR, far);
  const q = new THREE.Quaternion(), offset = new THREE.Vector3(), aim = new THREE.Vector3(), shake = new THREE.Vector3();
  const turned = new THREE.Quaternion(), swing = new THREE.Quaternion(), euler = new THREE.Euler();
  let first = true, t = 0, floor = CLEAR, eases = false;
  const shaking = { buffet: 0, metres: 0 };
  return {
    camera,
    /** The last frame's shake: the buffet it was given (0 to 1) and how far it moved the camera, metres. */
    shaking,
    /**
     * The airplane's size, metres: the camera stands off in proportion. `standing` is how high its centre of
     * gravity stands on its wheels, metres, and `noseUp` whether it stands nose up there (a taildragger): if so,
     * the camera's floor, to a taxi's speed, is where it stands with the airplane level on its wheels, and
     * otherwise Wings' 1.2 m.
     */
    frame(metres, standing = 0, noseUp = false) {
      size = metres;
      eases = noseUp && standing > 0;
      floor = Math.max(CLEAR, eases ? standing + ABOVE * size : 0);
      first = true;
    },
    /** How far above the ground the camera stays, metres: a taildragger's, parked. */
    get floor() { return floor; },
    /** The next update snaps to the airplane instead of easing: for a new flight. */
    reset() { first = true; },
    update(position, quaternion, dt, groundY, buffet = 0, look = { yaw: 0, pitch: 0 }, knots = 0) {
      q.slerp(quaternion, first ? 1 : 1 - Math.exp(-dt / LAG));
      first = false;
      turned.copy(q).multiply(swing.setFromEuler(euler.set(look.pitch * DEG, look.yaw * DEG, 0, 'YXZ')));
      camera.position.copy(position).add(offset.set(0, ABOVE * size, BEHIND * size).applyQuaternion(turned));
      t += dt;
      shaking.buffet = buffet;
      shaking.metres = 0;
      if (buffet > 0) {
        shake.set(Math.sin(t * 61.3) + 0.5 * Math.sin(t * 97.1), Math.sin(t * 73.7 + 1.3) + 0.5 * Math.sin(t * 113.9), Math.sin(t * 53.1 + 2.1));
        camera.position.add(shake.multiplyScalar(SHAKE * size * buffet * buffet).applyQuaternion(q));
        shaking.metres = shake.length();
      }
      aim.set(0, AIM_ABOVE * size, -AHEAD * size).applyQuaternion(turned).add(position);
      const ground = typeof groundY === 'function' ? groundY(camera.position) : groundY;
      if (eases) {
        const free = camera.position.y - ground, held = floorHeld(knots);
        const y = CLEAR + over(free + held * over(floor - free) - CLEAR);
        aim.y -= (1 - held) * (y - free) * PIVOT;
        camera.position.y = ground + y;
      } else camera.position.y = Math.max(camera.position.y, ground + floor);
      camera.up.set(0, 1, 0).applyQuaternion(turned);
      camera.lookAt(aim);
    },
  };
}
