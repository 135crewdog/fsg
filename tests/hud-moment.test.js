// The bank scale while the jet rolls, frame by frame, timed as on the owner's phone (issue #68). New in FSG.
//
// The owner's recording (29 November 2026: the F-4C at full afterburner, 550 to 600 knots, pulling 1 to 4 g and
// rolling) showed the bank pointer jumping back and forth against the arc's ticks. The arc turns with the horizon
// in the picture, which is drawn from the pose between two states, at the picture's own time; the pointer stands
// the jet's bank round the arc from its zero. If that bank is another moment's, the pointer is off the drawn
// airplane's bank by the roll rate times the gap, and the gap changes from one frame to the next as the states
// (every 10 ms) and the frames (16.7 ms, or 33.3 ms in Low Power Mode) fall against each other.
//
// The "done" line, written in the issue before this test was run: a steady roll at 90 degrees a second and a
// stick waggle at 4 g, with the states and frames timed as on the phone (tests/phone-feed.js); the tick under the
// pointer differs from the drawn airplane's bank by under 0.5 degrees in every frame.
//
// Each frame goes the way src/flight.js draws it: the picture's clock (src/render/between.js) gives its sample;
// src/render/frames.js's shownReader says which pose is drawn and which state the HUD reads; the game's chase
// camera follows the pose; src/instruments.js reads that state; src/hud.js draws on a made-up canvas that keeps
// every line, and the bank under the pointer is measured off the glass, from the zero tick to the pointer.
// The motions are made up, not flown: only the attitude matters here, and a made-up one is exact. The
// airplane stays in one place; the HUD's symbols are directions, which do not depend on where it is.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BANK_TICKS, focalLength } from '../src/hud.js';
import { instrumentReader } from '../src/instruments.js';
import { STATE } from '../src/sim/game.js';
import { toLatLon } from '../src/sim/world.js';
import { feed } from './phone-feed.js';
import { three } from './three.js';

const D = Math.PI / 180, W = 852, H = 393;   // a landscape iPhone, as in tests/hud.test.js
const NAMES = STATE.map(([name]) => name), AT = Object.fromEntries(NAMES.map((name, i) => [name, i]));
const wrap = (a) => ((a % 360) + 540) % 360 - 180;

/** A state at `seconds` for an attitude in degrees, flying at `knots` along its nose, pulling `g`. */
function stateOf(seconds, { heading, pitch, bank, knots = 550, g = 1 }) {
  const s = new Float64Array(NAMES.length), { lat, lon } = toLatLon(0, 0), fps = knots * 1.6878, h = heading * D, t = pitch * D;
  s[AT['simulation/sim-time-sec']] = seconds;
  s[AT['position/lat-geod-rad']] = lat; s[AT['position/long-gc-rad']] = lon;
  s[AT['position/h-sl-ft']] = 10000; s[AT['position/h-agl-ft']] = 10000;
  s[AT['attitude/phi-rad']] = Math.atan2(Math.sin(bank * D), Math.cos(bank * D));   // -pi to pi, as JSBSim has it
  s[AT['attitude/theta-rad']] = t;
  s[AT['attitude/psi-rad']] = ((h % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);  // 0 to 2 pi
  s[AT['velocities/v-north-fps']] = fps * Math.cos(t) * Math.cos(h); s[AT['velocities/v-east-fps']] = fps * Math.cos(t) * Math.sin(h);
  s[AT['velocities/v-down-fps']] = -fps * Math.sin(t);
  s[AT['velocities/vc-kts']] = knots; s[AT['velocities/mach']] = knots / 638;
  s[AT['accelerations/Nz']] = g; s[AT['fcs/throttle-pos-norm']] = 2;
  return s;
}

// The two maneuvers of the done line, as attitude against time (degrees, seconds).
const MANEUVERS = {
  // Wings level to start, then rolling right at 90 degrees a second, round and round.
  'a steady roll at 90 degrees a second': (t) => ({ heading: 90, pitch: 2, bank: 90 * t }),
  // A hard turn at 4 g, about 60 degrees of bank, the stick waggled: the bank swings 35 degrees either way
  // a little faster than once a second (up to about 260 degrees a second), the nose bobs 5 degrees, and the
  // heading comes round at about 8 degrees a second, as 4 g does at 550 knots.
  'a stick waggle at 4 g': (t) => ({ heading: 90 + 7.7 * t, pitch: 5 * Math.sin(2 * Math.PI * 0.4 * t), bank: 60 + 35 * Math.sin(2 * Math.PI * 1.2 * t), g: 4 }),
};

/** The HUD and chase camera headless, as tests/hud.test.js draws them (issue #55): returns frame(shown, dt) → the bank read under the pointer. */
async function scale() {
  const THREE = await three();
  const { createHud } = await import('../src/hud.js');
  const { createChaseCamera } = await import('../src/render/camera.js');
  const { toPicture } = await import('../src/render/frames.js');
  globalThis.window ??= { devicePixelRatio: 1 };
  let paths = [], path = [];
  const ctx = new Proxy({
    beginPath() { path = []; }, moveTo(x, y) { path.push([x, y]); }, lineTo(x, y) { path.push([x, y]); },
    closePath() { path.closed = true; }, stroke() { paths.push(path); },
  }, { get: (t, k) => (k in t ? t[k] : () => {}), set: () => true });
  const hud = createHud({ clientWidth: W, clientHeight: H, width: 0, height: 0, getContext: () => ctx }, () => ({ left: 0, right: W, top: 0, bottom: H }));
  const chase = createChaseCamera(20000);
  chase.camera.aspect = W / H;
  chase.camera.updateProjectionMatrix();
  const v = new THREE.Vector3(), position = new THREE.Vector3(), quaternion = new THREE.Quaternion();
  const project = (ned) => {   // as src/flight.js puts a direction on the glass
    const [x, y, z] = toPicture(ned), from = chase.camera.position;
    v.set(from.x + x * 10000, from.y + y * 10000, from.z + z * 10000).project(chase.camera);
    return { x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H, visible: v.z < 1 };
  };
  const glass = (from, to) => Math.atan2(to[0] - from.x, -(to[1] - from.y)) / D;   // clockwise from screen-up
  const instruments = instrumentReader(NAMES);
  const radius = Math.min(140, H / 2 - 8 - 60);
  return (shown, dt) => {
    chase.update(position.set(...shown.pose.position), quaternion.set(...shown.pose.quaternion), dt, -1e6);
    chase.camera.updateMatrixWorld();
    const reading = instruments(shown.hud);
    paths = [];
    hud.draw({ airspeed: '550', altitude: '10000', vsi: 0, ...reading, jet: true }, project, { focal: focalLength(55, H) });
    const n = project(reading.nose);
    const onArc = (p, out = 0) => Math.abs(Math.hypot(p[0] - n.x, p[1] - n.y) - radius - out) < 1e-6;
    const ticks = paths.filter((p) => p.length === 2 && !p.closed && onArc(p[0]) && (onArc(p[1], 6) || onArc(p[1], 12)));
    const pointer = paths.find((p) => p.length === 3 && p.closed && onArc(p[0]));
    assert.equal(ticks.length, 2 * BANK_TICKS.length, 'the bank scale is drawn, every tick');
    return wrap(glass(n, pointer[0]) - glass(n, ticks[2 * BANK_TICKS.indexOf(0)][0]));
  };
}

for (const [name, motion] of Object.entries(MANEUVERS)) {
  for (const fps of [60, 30]) {
    test(`${name}, ${fps} frames a second, timed as on the phone: the tick under the bank pointer is within 0.5 degrees of the drawn airplane's bank in every frame (issue #68)`, async () => {
      const { angles, shownReader } = await import('../src/render/frames.js');
      const shownOf = shownReader(NAMES), frame = await scale();
      const offs = [];
      let worst = { off: -1 }, count = 0, last = null, swing = 0;   // swing: how far the pointer jumps against the drawn bank from one frame to the next
      feed({ fps, seconds: 20, state: (seconds) => stateOf(seconds, motion(seconds)) }, (f) => {
        if (count++ < 30) return;   // the first half second: the picture's clock starts from a standstill
        const shown = shownOf(f.sample, f.newestState);
        const read = frame(shown, f.dt), drawn = angles(shown.pose.quaternion).bank / D;
        const signed = wrap(read - drawn), off = Math.abs(signed);
        if (last !== null) swing = Math.max(swing, Math.abs(signed - last));
        last = signed;
        offs.push(off);
        if (off > worst.off) worst = { off, real: f.real, read, drawn, behindMs: (f.newest - f.time) * 1000 };
      });
      offs.sort((a, b) => a - b);
      console.log(`  ${name}, ${fps} fps, ${offs.length} frames: the pointer off the drawn bank by ${offs[Math.floor(offs.length / 2)].toFixed(3)} degrees in the middle frame, ${offs.at(-1).toFixed(3)} at worst, jumping ${swing.toFixed(3)} from one frame to the next at most`
        + ` (at ${worst.real.toFixed(3)} s: read ${worst.read.toFixed(2)}, drawn ${worst.drawn.toFixed(2)}, the picture ${worst.behindMs.toFixed(1)} ms behind the newest state)`);
      assert.ok(offs.length > fps * 15, `${offs.length} frames drawn`);
      assert.ok(worst.off < 0.5, `in every frame within 0.5 degrees: worst ${worst.off.toFixed(3)} degrees`);
    });
  }
}

