// The flight on screen: Hawaii, the sky and the airplane, drawn on a canvas from the states the Worker sends.
// After 135crewdog/wings, src/flight.js, commit 6d689b7 (first after commit 557a8d0, milestone 2): the renderer, the
// fit to the screen, the look-around, the rule "draw only while something is moving" and, since milestone 4 (pull
// request 6), Hawaii under it with the camera kept above the ground under the airplane and under itself, are Wings'
// (Rage's before it). Wings flew its own simulation here, on the page, and drew between its last two steps. FSG's
// flies in a Worker (src/fdm.js), so the picture is drawn between the states that arrive, by its own clock
// (src/render/between.js). The flat test field of milestones 2 and 3 has left the app.
// Milestone 7.1, pull request 3 (docs/milestones/7.1.md): the airplane in the picture can be replaced. The next one's model
// is loaded beside the one shown, takes its place as its flight begins, and the one before is freed: two at most.
// Pull request 4: while the menu's Airplane tab is open the picture is the turntable's (src/render/turntable.js), the
// airplane picked there turning; it is one of the same two, so New flight finds it loaded. The flight is not touched.

import * as THREE from 'three';
import { FT, toWorld } from './sim/world.js';
import { focalLength } from './hud.js';
import { createVsi, instrumentReader, steerpointOf } from './instruments.js';
import { attachLook, createLook } from './input/look.js';
import { PROPELLERS, createAircraft } from './render/aircraft.js';
import { createBetween } from './render/between.js';
import { CLEAR, createChaseCamera } from './render/camera.js';
import { attitude, shownReader, toPicture } from './render/frames.js';
import { buffetOf } from './sim/buffet.js';
import { surfaceReader } from './render/surfaces.js';
import { createTurntable } from './render/turntable.js';
import { FAR, createWorld } from './render/world.js';

const DEG = Math.PI / 180, KT = 1.6878;
const MOST_MS = 250;   // the picture's delay is counted in whole milliseconds up to this

/**
 * Frames a second, by the half second: `fps` now, and `least` since it was made. `rest()` when the drawing stops: the
 * first second after it is not counted in the least, as the start is not the running (`warm` counts its half seconds).
 * `slowest` is the longest a frame took, ms: [while no new ground was arriving, while some was] (milestone 8.5, pull request
 * 3: whether the dips are the ground's).
 */
const createRate = () => {
  let count = 0, since = null, before = null;
  return {
    fps: 0, least: Infinity, warm: 0, slowest: [0, 0],
    rest() { count = 0; since = before = null; this.warm = 0; },
    tick(time, ground = false) {
      if (before !== null && this.warm >= 2) this.slowest[Number(ground)] = Math.max(this.slowest[Number(ground)], time - before);
      before = time;
      since ??= time;
      count++;
      if (time - since < 500) return;
      this.fps = (count * 1000) / (time - since);
      if (this.warm++ >= 2) this.least = Math.min(this.least, this.fps);
      count = 0; since = time;
    },
  };
};

/**
 * Puts the flight on a canvas: `first`, an airplane's settings (src/sim/aircraft/), under the sky. Hawaii is laid under it once it is
 * on the device (land). Until a flight has begun the airplane stands parked on the numbers, from its settings.
 * Returns {
 *   ready             resolves when the first airplane's model has loaded
 *   load(aircraft)    the model of the airplane to fly next, made ready beside the one shown; resolves when it is. The
 *                     airplane shown stays as it is until began()
 *   land(hawaii, at)  Hawaii (src/hawaii.js's, all on the device) under the sky, and the airplane parked at `at`,
 *                     a start of src/sim/world.js's runwayStart, until a flight begins
 *   began(start, aircraft)   a new flight, in `aircraft`, the one shown or the one loaded: `start` is the Worker's reply to "fly", its `start` the place, heading and
 *                     runway height the Worker parked it on. It is shown standing still
 *   state(message)    a state from the Worker; one of an earlier flight is dropped
 *   fly()             time runs: the picture moves, and every frame is drawn
 *   hold()            time stands still (the pause screen): the picture stays as it is
 *   show(aircraft)    the menu's Airplane tab is open on this airplane: loaded if it is not, and turning in the picture in the
 *                     flight's place; null shows the sky alone (Random), and undefined, the tab closed, the flight again
 *   redraw()          something outside the flight changed what is drawn (the HUD's switch): draw again
 *   onWheels          true while any wheel is on the ground in the newest state (and before any flight: it stands
 *                     parked). The Brakes button reads it (src/ui/brakes.js)
 *   status()          what is on screen and how it is running, for the debug overlay and the browser checks
 *   framed()          where the airplane falls on the screen, the one the frame last drawn shows, for the browser checks
 *   silhouette()      the airplane seen from above, nose up, for the pause screen's map (src/map.js); null until
 *                     the model has loaded (Wings')
 * }
 * `space()` gives the place on the screen the tab's airplane has, { left, top, width, height } in CSS pixels.
 * `onReadout(reading, project, view)` is called every frame drawn once a flight has begun, for the HUD (as in
 * Wings): the readings at the moment the picture shows (src/instruments.js, with `vsi`, the smoothed climb rate, and `jet`,
 * and once Hawaii is laid, `steer`, the way to the HNL VORTAC, as Wings' HUD has it: milestone 4, pull request 7);
 * `project`, which puts a north, east, down direction on the screen as the camera sees it; and the view:
 * { looking, yaw, pitch, focal }, how far it is swung and the camera's focal length in px.
 */
export function startFlight(canvas, first, { onReadout, space } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const scene = new THREE.Scene();
  const world = createWorld(scene, renderer);
  const turntable = createTurntable(world);
  const chase = createChaseCamera(FAR);
  const look = createLook();   // a finger dragged across the view looks around; let go and the view comes back
  const between = createBetween();
  // An airplane for the picture: its settings, its model (empty until `ready`) and, once loaded, `silhouette`, the
  // airplane from above, for the menu's map (Wings').
  const bring = (aircraft) => {
    const one = { aircraft, airplane: createAircraft(aircraft), silhouette: null, loaded: false, gone: false };
    one.ready = one.airplane.ready.then(() => {
      if (one.gone) return;   // replaced before its model came
      world.lightAirplane(one.airplane);   // it mirrors the drawn sky (milestone 6.5, pull request 3; #158)
      one.silhouette = one.airplane.silhouette(renderer);
      one.loaded = true;
    });
    return one;
  };
  const free = (one) => { one.gone = true; world.forgetAirplane(one.airplane); one.airplane.free(); };
  let onShow = bring(first), next = null;   // the flight's airplane, and the one loaded beside it: to take its place, or shown on the menu's Airplane tab
  let { aircraft, airplane } = onShow;
  scene.add(airplane);
  let hawaii = null;    // src/hawaii.js's, once it is on the device: the page's own ground, for the camera
  let steerpoint = null;   // the HUD's steerpoint, the HNL VORTAC, once Hawaii is laid
  let parkedY = 0;      // m: the ground the airplane is parked on before a flight, and a flight's runway: until the page reads its own

  // Before any flight: parked on the numbers, on the runway's heading, its centre of gravity as high and its
  // nose as far up as JSBSim stands it (tests/c172p.test.js and tests/f4c.test.js hold the settings to JSBSim's own figures).
  let parkedAt = null;
  const park = ({ north, east, headingDeg, heightFt }) => {
    parkedY = heightFt * FT;
    parkedAt = { position: toPicture([north, east, -(heightFt + aircraft.standingFt) * FT]), quaternion: attitude(headingDeg * DEG, aircraft.standingPitchDeg * DEG, 0) };
  };
  park({ north: 0, east: 0, headingDeg: 90, heightFt: 0 });

  // The ground, metres, at a place in the picture (x east, z south): the page's own reading of Hawaii's finest
  // tiles, the very posts JSBSim flies on (src/hawaii.js), or null where that tile is not decoded yet.
  const pageGround = (x, z) => hawaii?.heightAt(-z, x) ?? null;
  // The ground under the airplane: the page's, or where its tile is not decoded yet, JSBSim's own under it in the
  // moment shown (its height less its height above the ground); before a flight, the runway it is parked on.
  const groundUnderJet = () => pageGround(airplane.position.x, airplane.position.z)
    ?? (shown && at ? (shown.hud[at.height] - shown.hud[at.agl]) * FT : parkedY);
  // What the camera keeps clear of: the higher of the ground under the airplane and under the camera's own place.
  const cameraGround = (place) => Math.max(groundUnderJet(), pageGround(place.x, place.z) ?? -Infinity);

  // ---- the flight being shown ----
  let flight = 0, read = null, surfaces = null, at = null, newest = null, flying = false;
  let instruments = null, names = null, reading = null, drawnParts = null, shown = null;   // drawnParts: where the moving parts were set at the last frame drawn
  const vsi = createVsi();
  // How it is running, over the whole flight: for the debug overlay. The worst of each number is kept
  // from Fly until a new flight begins, across any pause, so a slow stretch cannot be lost from a screenshot.
  const fresh = () => ({ states: 0, missing: 0, outOfOrder: 0, lastN: 0, steps: 0, seconds: 0, lastSeconds: null, dropped: 0,
    rate: createRate(), behind: new Uint32Array(MOST_MS + 1), behindCount: 0, behindNow: 0, behindMost: 0,
    waited: 0, clearance: Infinity, clearanceUnread: 0 });   // seconds waited for ground; the camera's least height over the page's ground, m, and frames it could not be read
  let run = fresh();

  let place = null;   // the start of the flight shown: { north, east, headingDeg, groundFt }, from the Worker
  const began = (start, flown = aircraft) => {
    if (flown !== aircraft) {
      free(onShow);
      onShow = next;
      next = null;
      ({ aircraft, airplane } = onShow);
      scene.add(airplane);
      frame();
    } else if (next && next.aircraft !== tabbed) { free(next); next = null; }   // loaded for a flight that was never made, and not on the tab
    flight = start.flight;
    place = start.start;
    parkedY = place.groundFt * FT;
    read = shownReader(start.stateNames);
    surfaces = surfaceReader(aircraft.surfaces, start.stateNames, Object.keys(start.parts ?? {}));
    names = start.stateNames;
    instruments = instrumentReader(names, aircraft.standingFt, steerpoint);
    vsi.set(instruments(start.state).climb);
    const index = (name) => start.stateNames.indexOf(name);
    at = { time: index('simulation/sim-time-sec'), lat: index('position/lat-geod-rad'), lon: index('position/long-gc-rad'), height: index('position/h-sl-ft'), agl: index('position/h-agl-ft'),
      heading: index('attitude/psi-rad'), pitch: index('attitude/theta-rad'), roll: index('attitude/phi-rad'), down: index('velocities/v-down-fps'), knots: index('velocities/vc-kts'), alpha: index('aero/alpha-rad'), flaps: index('fcs/flap-pos-norm'), vn: index('velocities/v-north-fps'), ve: index('velocities/v-east-fps'),
      wheels: start.stateNames.map((name, i) => (/^gear\/unit\[\d+\]\/WOW$/.test(name) ? i : -1)).filter((i) => i >= 0) };
    newest = { state: start.state, propellerRpm: start.propellerRpm, engines: start.engines ?? null, gauge: start.gauge ?? null, parts: start.parts ?? null, ended: null, totalSteps: 0 };
    between.reset();
    between.push(start.state[at.time], start.state);
    between.hold(true);
    flying = false;
    run = fresh();
    chase.reset();
    look.reset();
    wake();
  };
  const state = (message) => {
    if (message.flight !== flight) return;   // a state of the flight before a restart
    if (message.n === run.lastN + 1 || run.lastN === 0) run.states++;
    else if (message.n > run.lastN) { run.states++; run.missing += message.n - run.lastN - 1; } else run.outOfOrder++;
    run.lastN = Math.max(run.lastN, message.n);
    // Steps a second, by the Worker's own clock, over the time it was running: the gap that spans a hold is left out.
    if (run.lastSeconds !== null) { run.steps += message.steps; run.seconds += message.seconds - run.lastSeconds; }
    run.lastSeconds = message.seconds;
    run.dropped = message.droppedSeconds;
    run.waited = message.waitedSeconds ?? 0;
    newest = message;
    between.push(message.state[at.time], message.state);
  };

  // Where a north, east, down direction falls on the screen, as the camera sees it: for the HUD's conformal
  // symbols (Wings' way).
  const projected = new THREE.Vector3();
  const project = (ned) => {
    const [x, y, z] = toPicture(ned), from = chase.camera.position;
    projected.set(from.x + x * 10000, from.y + y * 10000, from.z + z * 10000).project(chase.camera);
    return { x: ((projected.x + 1) / 2) * canvas.clientWidth, y: ((1 - projected.y) / 2) * canvas.clientHeight, visible: projected.z < 1 };
  };

  const fit = () => {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width === Math.round(width * ratio) && canvas.height === Math.round(height * ratio)) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    chase.camera.aspect = width / height;
    chase.camera.updateProjectionMatrix();
  };

  // Draw only while the app is on screen, and only while something is moving: in flight, every frame;
  // otherwise a few frames after anything changes, then rest, so a paused game costs the battery nothing.
  // One loop at most: a frame still waiting when the app is hidden is cancelled, so coming back never starts
  // a second loop beside it.
  const SETTLE = 30;   // frames drawn after a change: the camera eases in, and iOS can report a new size late
  let arriving = 0;   // more than nothing within three frames of new ground going in, for `slowest`: the graphics chip can be a frame or two behind the page
  let last = null, waiting = null, settle = SETTLE, frames = 0, withModel = 0;
  const pose = { position: [0, 0, 0], quaternion: [0, 0, 0, 1] };
  // The menu's Airplane tab: the airplane it is open on, null for none (Random), or undefined while it is closed; how
  // its turntable is running; and what the frame last drawn shows, for `framed`.
  let tabbed, turning = createRate(), drawn = null;
  const drawTurntable = (time, elapsed) => {
    const one = tabbed && [onShow, next].find((held) => held?.loaded && held.aircraft === tabbed);
    turntable.put(one?.airplane ?? null, elapsed, space(), { width: canvas.clientWidth, height: canvas.clientHeight });
    renderer.render(turntable.scene, turntable.camera);
    drawn = one ? { airplane: one.airplane, camera: turntable.camera, onTab: tabbed.model } : null;
    if (one) turning.tick(time);
    return Boolean(one);
  };
  const draw = (time) => {
    const elapsed = last === null ? 0 : Math.min((time - last) / 1000, 0.25);
    last = time;
    fit();   // every frame: iOS can report the new size late after a rotation
    // An airplane turning is drawn every frame; the sky alone (Random, or a model on its way) rests like anything else.
    if (tabbed === undefined) drawFlight(time, elapsed);
    const moving = tabbed === undefined ? flying || !world.settled : drawTurntable(time, elapsed);   // at rest, draw on until all the ground round the camera is in (Wings')
    frames++;
    settle = moving ? SETTLE : settle - 1;
    waiting = settle > 0 ? requestAnimationFrame(draw) : null;
    if (waiting === null) last = null;   // resting: the next frame starts the clock afresh
  };
  function drawFlight(time, elapsed) {
    if (airplane.parent !== scene) scene.add(airplane);   // back from the menu's Airplane tab
    if (!read) {
      airplane.position.set(...parkedAt.position);
      airplane.quaternion.set(...parkedAt.quaternion);
    } else {
      // The picture's clock says which moment to draw; the airplane is put between the two states either side of it.
      const pictureTime = between.advance(flying ? elapsed : 0);
      shown = read(between.sample());
      pose.position = shown.pose.position; pose.quaternion = shown.pose.quaternion;
      airplane.position.set(...shown.pose.position);
      airplane.quaternion.set(...shown.pose.quaternion);
      // Its moving parts, its propeller and its plumes are the newest state's: they are not blended. The plumes
      // show what each engine's afterburner gives, from JSBSim, not the throttle (as in Wings).
      drawnParts = surfaces(newest.state, newest.parts);
      airplane.set(drawnParts);
      airplane.propeller(newest.propellerRpm ?? 0, flying ? elapsed : 0);
      airplane.burner(newest.engines?.afterburner, flying ? elapsed : 0);
      if (flying) {
        // For the overlay: frames a second, and how far the picture is behind the newest state.
        run.rate.tick(time, arriving > 0);
        const behind = Math.max(0, (newest.state[at.time] - pictureTime) * 1000);
        run.behindNow = behind;
        if (run.rate.warm >= 2) { run.behind[Math.min(MOST_MS, Math.round(behind))]++; run.behindCount++; run.behindMost = Math.max(run.behindMost, behind); }
      }
    }
    look.update(elapsed);
    // The buffet shakes the camera near the stall (milestone 3, pull request 10): from the newest state, as the moving parts
    // are, through the aircraft's own band (src/sim/buffet.js). Only while time runs: a paused picture stands still.
    const buffet = read && flying ? buffetOf(aircraft.buffet, newest.state[at.alpha] * 180 / Math.PI, newest.state[at.knots], newest.state[at.flaps]) : 0;
    // The tiles round the airplane, decoded for the camera's ground, ahead of it.
    hawaii?.near(-airplane.position.z, airplane.position.x);
    chase.update(airplane.position, airplane.quaternion, elapsed, cameraGround, buffet, look);
    if (flying) {
      // For the browser checks: how high the camera has been over the page's ground at its own place, at the least.
      const under = pageGround(chase.camera.position.x, chase.camera.position.z);
      if (under === null) run.clearanceUnread++; else run.clearance = Math.min(run.clearance, chase.camera.position.y - under);
    }
    const waited = !world.settled;
    world.follow(chase.camera);
    arriving = waited || !world.settled ? 3 : Math.max(0, arriving - 1);
    renderer.render(scene, chase.camera);
    drawn = { airplane, camera: chase.camera };
    if (instruments) {
      // The HUD reads the moment the picture shows (issue #68): its symbols are laid on the view just drawn, on the airplane as drawn.
      reading = instruments(shown.hud);
      reading.vsi = vsi.toward(reading.climb, flying ? elapsed : 0);
      reading.jet = aircraft.jet === true;
      // The engine's own gauge (milestone 6.5, pull request 1; the KC-135R's N1 since milestone 6): its label and the newest reading, per cent, from JSBSim's spool;
      // and its readings at idle and MIL, where the HUD writes the words (pull request 6, #166).
      reading.gauge = aircraft.gauge && Number.isFinite(newest.gauge) ? { label: aircraft.gauge.label, idle: aircraft.gauge.idle, mil: aircraft.gauge.mil, percent: newest.gauge } : null;
      onReadout?.(reading, project, { looking: look.active, yaw: look.yaw, pitch: look.pitch, focal: focalLength(chase.camera.fov, canvas.clientHeight) });
    }
    if (onShow.loaded) withModel++;
  }
  // Something changed: draw again for a moment, even at rest.
  function wake() {
    settle = SETTLE;
    if (waiting === null && !document.hidden) waiting = requestAnimationFrame(draw);
  }
  const restart = () => {
    if (waiting !== null) cancelAnimationFrame(waiting);
    waiting = null;
    last = null;
    turning.rest();
    wake();
  };
  document.addEventListener('visibilitychange', restart);
  // A new size, a turned phone, or the model arriving all change the picture.
  new ResizeObserver(wake).observe(canvas);
  for (const type of ['resize', 'orientationchange']) window.addEventListener(type, wake);
  attachLook(canvas, look, () => flying);
  // Its size, how high it stands and whether it stands nose up: the camera's floor (milestone 5, feel round 2 and closeout).
  function frame() { chase.frame(airplane.size, (aircraft.standingFt ?? 0) * 0.3048, aircraft.startsNoseUp === true); }
  const launched = onShow, ready = launched.ready.then(() => {
    if (launched.gone) return;
    frame();
    wake();
  });
  restart();

  const load = async (wanted) => {
    if (wanted === aircraft) return onShow.ready;
    if (next?.aircraft !== wanted) {
      if (next) free(next);
      next = bring(wanted);
    }
    const one = next;
    try {
      await one.ready;
      if (!one.gone) renderer.compile(one.airplane, chase.camera, scene);   // its shaders made now, not in the new flight's first frame
    } catch (error) {
      if (next === one) next = null;   // asked for again, it is loaded again
      free(one);
      throw error;
    }
  };

  const box = new THREE.Box3(), nose = new THREE.Vector3();
  return {
    ready, began, state, load,
    show(wanted) {
      tabbed = wanted;
      turning = createRate();
      if (wanted) load(wanted).then(wake, () => {});   // one that cannot be loaded leaves the sky alone: New flight, or the next tap, asks again
      wake();
    },
    redraw: wake,
    silhouette: () => onShow.silhouette,
    land(islands, start) {
      hawaii = islands;
      steerpoint = steerpointOf(islands.index);
      if (names) instruments = instrumentReader(names, aircraft.standingFt, steerpoint);   // a flight already shown gets it too
      world.land(islands);
      if (!read) park(start);   // a flight already shown stays where it is
      chase.reset();
      wake();
    },
    fly() {
      flying = true;
      between.hold(false);
      // The flight's numbers carry on. Only the clocks start afresh: the gap in the Worker's clock across the
      // hold is not time it was running, and the first second after letting go is not counted.
      run.lastSeconds = null;
      run.rate.rest();
      look.reset();
      wake();
    },
    hold() {
      flying = false;
      between.hold(true);
      look.release();
      wake();
    },
    get onWheels() { return newest === null || at.wheels.some((i) => newest.state[i] === 1); },
    /**
     * For the browser checks (milestone 6, pull request 6: "all of it and its wingtips are in the picture"): where the
     * airplane falls on the screen in the frame last drawn, from every point of its model as drawn, wingtips and all:
     * { left, right, top, bottom } in CSS pixels from the canvas's top left, `behind` the points behind the camera,
     * and the canvas's `width` and `height`. Null until the model has loaded. Not for the phone: it visits every point.
     */
    framed() {
      if (!drawn || !onShow.loaded) return null;
      const { airplane, camera } = drawn;
      airplane.updateMatrixWorld(true);
      const width = canvas.clientWidth, height = canvas.clientHeight, point = new THREE.Vector3();
      const out = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity, behind: 0, width, height };
      airplane.traverseVisible((part) => {
        const points = part.isMesh ? part.geometry.attributes.position : null;
        for (let k = 0; points && k < points.count; k++) {
          point.fromBufferAttribute(points, k).applyMatrix4(part.matrixWorld).project(camera);
          if (point.z > 1) { out.behind++; continue; }
          const x = ((point.x + 1) / 2) * width, y = ((1 - point.y) / 2) * height;
          out.left = Math.min(out.left, x); out.right = Math.max(out.right, x); out.top = Math.min(out.top, y); out.bottom = Math.max(out.bottom, y);
        }
      });
      return out;
    },
    /** For the debug overlay and the browser checks. Angles in degrees, distances in feet. */
    status() {
      // `frames` counts every frame drawn; `withModel`, those drawn since the airplane's model arrived.
      const out = { loaded: onShow.loaded, frames, withModel, resting: waiting === null, flying, flight, draws: renderer.info.render.calls, triangles: renderer.info.render.triangles,
        // The menu's Airplane tab: whose model is drawn there (null: none), its heading, and how it is running. Undefined while it is closed.
        turntable: tabbed === undefined ? undefined : { model: drawn?.onTab ?? null, heading: turntable.heading, fps: turning.fps, leastFps: Number.isFinite(turning.least) ? turning.least : 0 },
        landed: hawaii !== null, settled: world.settled, tilesWaiting: world.terrain?.queued ?? 0, start: place,
        held: { geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures } };   // on the graphics chip: an airplane replaced leaves nothing
      if (onShow.loaded) {
        airplane.updateMatrixWorld(true);
        // How far each tyre's lowest point is above the ground under the airplane, inches; and which way the nose points (x east, y up, z south).
        // Measured on the tyre's own points (`precise`): the quick box, the tyre's box turned and boxed again, reaches lower than
        // the tyre once the airplane stands nose up (the P-51D at 14.8 degrees: 3.5 in below the runway where the tyres touch it).
        const ground = groundUnderJet();
        // The model's three tyres (docs/models.md): a nosewheel airplane's, or the names its settings give (a taildragger's).
        out.wheelsIn = (aircraft.wheels ?? ['wheel_nose', 'wheel_left', 'wheel_right']).map((name) => (box.setFromObject(airplane.getObjectByName(name), true).min.y - ground) / 0.0254);
        out.nose = nose.set(0, 0, -1).applyQuaternion(airplane.quaternion).toArray();
        out.sizeM = airplane.size;
        out.camera = chase.camera.position.toArray();
        // The camera over the ground at its own place, metres: now, and the least since Fly (and frames where the page had not read it).
        const under = pageGround(chase.camera.position.x, chase.camera.position.z);
        out.cameraClearM = { now: under === null ? null : chase.camera.position.y - under, least: Number.isFinite(run.clearance) ? run.clearance : null, unread: run.clearanceUnread, line: CLEAR };
        // Each propeller the model has, as drawn: how far round it is, and whether its blur disc shows. One, a twin's two (the left first), or none.
        const hubs = PROPELLERS.filter((name) => airplane.getObjectByName(name));
        out.propellerTurns = hubs.map((name) => airplane.getObjectByName(name).rotation.z);
        out.discsShown = hubs.map((name) => airplane.getObjectByName(`${name}_disc`)?.visible ?? null);
        out.model = airplane.shown();   // where the model's own motions stand, 0 to 1: its flaps, elevator, ailerons and rudder as drawn
        out.drawn = drawnParts;         // and where JSBSim had those parts in the state that frame was drawn from
        out.plumes = airplane.plumes.map((plume) => plume.shown());   // each engine's plume as drawn: lit or not, where it starts, how long
        out.shake = { ...chase.shaking };   // the camera's buffet shake at the last frame drawn: the buffet (0 to 1) and how far it moved the camera, metres
      }
      if (newest) {
        const s = newest.state, here = toWorld(s[at.lat], s[at.lon]), pageFt = hawaii?.heightAt(here.north, here.east);
        let count = 0, within = 0;   // 99 frames in 100 are no further behind than this
        for (; within <= MOST_MS; within++) { count += run.behind[within]; if (count >= run.behindCount * 0.99) break; }
        Object.assign(out, {
          time: s[at.time], pictureTime: between.time, northFt: here.north / FT, eastFt: here.east / FT, aboveGroundFt: s[at.agl],
          // The newest state's attitude, height and climb, for the browser checks' made-up pilot (the HUD's reading is the picture's, a frame's worth older).
          pitchDeg: s[at.pitch] / DEG, rollDeg: s[at.roll] / DEG, heightFt: s[at.height], climbFpm: -s[at.down] * 60,
          // The ground under the airplane in the newest state: JSBSim's own, and the page's at the same place (null until decoded).
          groundFt: { jsbsim: s[at.height] - s[at.agl], page: pageFt === null || pageFt === undefined ? null : pageFt / FT }, waitedSeconds: run.waited, headingDeg: s[at.heading] / DEG, knots: s[at.knots],
          groundKt: Math.hypot(s[at.vn], s[at.ve]) / KT, wheelsDown: at.wheels.filter((i) => s[i] === 1).length, propellerRpm: newest.propellerRpm,
          engines: newest.engines, gauge: newest.gauge ?? null, surfaces: surfaces(s, newest.parts), ended: newest.ended,
          states: run.states, missing: run.missing, outOfOrder: run.outOfOrder, steps: run.steps, seconds: run.seconds, stepsPerSecond: run.seconds > 0 ? run.steps / run.seconds : 0, droppedSeconds: run.dropped,
          slowestMs: run.rate.slowest, fps: run.rate.fps, leastFps: Number.isFinite(run.rate.least) ? run.rate.least : 0, behindMs: run.behindNow, behindWithinMs: run.behindCount ? within : 0, behindMostMs: run.behindMost,
          look: { yaw: look.yaw, pitch: look.pitch },
          reading,
        });
      }
      return out;
    },
  };
}
