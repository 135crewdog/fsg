// The HUD's air data below a slow taxi: angle of attack reads "α --" and the flight path marker is gone (issue
// #77, version 0.0.34). New in FSG.
//
// The owner saw it standing on the runway: the angle of attack flashing about wildly, so the instrument looked
// broken. Standing still, the only motion is the gear settling on its struts against the brakes and the engine,
// and the angle that motion makes with the nose is anything at all. The flight path marker comes from the same
// motion. The owner's choices (the issue): below a threshold speed, dashes and no marker; above it, both as
// before; the threshold measured, not picked, from the F-4C taxied and rolled slowly headless, with a gap so
// nothing flickers.
//
// The "done" lines are the issue's, written before any of this was run. How each is read, written down after the
// throwaway runs and before this file was first run:
//   "α holds within 0.2°"   from one frame to the next, the angle of attack the HUD reads changes by 0.2 degrees
//                     or less.
//   "the marker stops jumping (within a few pixels at the HUD's scale, frame to frame)"   the marker moves 3 px or
//                     less against the nose from one frame to the next, on an iPhone 16 in landscape (393 px
//                     tall, the chase camera's 55 degree view: 377 px a radian). Against the nose, because the
//                     camera follows the nose: the marker's motion on the glass that is its own.
//   "frame"           every second physics step (60 frames a second, the target), and every fourth (30 frames a
//                     second, Low Power Mode): a frame's motion is twice as big at 30.
//   "the lowest speed"   the lowest quarter knot from which every quarter knot up meets both lines, in every one of
//                     the runs below; a pair of frames counts at the slower of its two speeds.
//   "show above the measured speed, hide a few knots below it"   shown below the measured speed, the marker would
//                     still jump (7 px a frame at 3 knots, braking to a stop in a turn), so the gap is put above it:
//                     hidden below the measured speed at 30 frames a second rounded up to the knot, shown again 3
//                     knots higher. A departure from the issue's words, for the reason its own line gives.
//   "stopped, creeping and taxiing below the threshold ... in every frame"   every frame of every run below,
//                     drawn by src/hud.js on a made-up canvas that keeps what it writes and draws.
//   "doesn't flicker"   between the two speeds the HUD keeps what it showed the frame before; the air data comes
//                     and goes only when the airspeed crosses the gap's far side.
//
// Every measured number is printed and kept in jsbsim/build/results/checkride-hud-air-data.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AIR_DATA, airDataShown, alphaText, createHud, focalLength } from '../src/hud.js';
import { instrumentReader } from '../src/instruments.js';
import { F4C as A } from '../src/sim/aircraft/f4c.js';
import { DT, Flight, STATE } from '../src/sim/game.js';
import { Report } from '../jsbsim/tests/lib/harness.js';
import { moduleWith } from './checkride/files.js';

const W = 852, H = 393, FOCAL = focalLength(55, H), DEG = 180 / Math.PI;   // an iPhone 16 in landscape, as in tests/hud.test.js
const ALPHA_DEG = 0.2, MARKER_PX = 3, BAND = 0.25, GAP_KT = 3;
const read = instrumentReader(STATE.map(([name]) => name), A.standingFt);
const report = new Report('checkride-hud-air-data');
test.after(() => report.save());
let loaded = null;
const module = () => (loaded ??= moduleWith(A, 'weh'));

/** Where the marker is against the nose, degrees up and right in the jet's own axes. */
function markerOff(r) {
  const right = [r.nose[1] * r.up[2] - r.nose[2] * r.up[1], r.nose[2] * r.up[0] - r.nose[0] * r.up[2], r.nose[0] * r.up[1] - r.nose[1] * r.up[0]];
  const dot = (a) => a[0] * r.velocity[0] + a[1] * r.velocity[1] + a[2] * r.velocity[2];
  const ahead = dot(r.nose);
  return { up: Math.atan2(dot(r.up), ahead) * DEG, right: Math.atan2(dot(right), ahead) * DEG };
}

/** Holds a ground speed with the throttle and brakes: a little power below it, brakes above it. */
const hold = (kt) => (r) => ({ throttle: r.knots < kt - 0.3 ? 0.3 : 0, brake: r.knots > kt + 0.3 });

// The runs: the issue's list (stopped on the brakes at idle and MIL, creeping, taxiing with turns, a slow roll up
// through 50 knots), and the stops after them, where the throwaway runs found the worst. `controls(t, reading)`.
// Since milestone 4.5, pull request 8 (docs/milestones/4.5.md) the turns are steered by the rudder slider, as the
// app steers them: the same share of the pedals the tilt asked for before, so the runs are the ones first measured.
const turns = (tilt) => (t) => (t > 15 ? tilt * Math.sign(Math.sin((t * Math.PI) / 6)) : 0);   // side to side every 6 s
const RUNS = [
  { name: 'stopped on the brakes at idle', seconds: 20, below: true, controls: () => ({ brake: true, throttle: 0 }) },
  { name: 'stopped on the brakes at MIL', seconds: 20, below: true, controls: () => ({ brake: true, throttle: A.mil }) },
  { name: 'MIL on the brakes for 10 s, let go and idle', seconds: 60, controls: (t) => ({ brake: t < 10, throttle: t < 10 ? A.mil : 0 }) },
  { name: 'creeping at idle from a stop', seconds: 60, below: true, controls: () => ({ brake: false, throttle: 0 }) },
  ...[3, 5, 8, 12, 16, 20].flatMap((kt) => [1, 0.5].map((tilt) => ({
    name: `taxiing at ${kt} knots, the slider ${tilt === 1 ? 'full' : 'half'} over, side to side`, seconds: 60, below: kt <= 5,
    controls: (t, r) => ({ ...hold(kt)(r), rudder: turns(tilt)(t) }),
  }))),
  { name: 'a slow roll at a quarter throttle up through 50 knots', seconds: 120, controls: (t, r) => ({ brake: false, throttle: r.knots < 60 ? 0.25 : 0 }) },
  { name: 'half throttle for 30 s, then idle and the brakes to a stop', seconds: 90, controls: (t) => ({ brake: t > 30, throttle: t > 30 ? 0 : 0.5 }) },
  { name: '0.4 throttle for 25 s, then idle and the brakes in a full turn to a stop', seconds: 90, controls: (t) => ({ brake: t > 25, throttle: t > 25 ? 0 : 0.4, rudder: t > 25 ? 1 : 0 }) },
];

/** Flies a run from the numbers; every(frame) for each step, { k, r } with the HUD's reading after it. */
async function fly(run, every) {
  const flight = Flight.start(await module(), A);
  for (let k = 0; k < run.seconds / DT; k++) {
    const r0 = read(flight.state);
    flight.fly({ pitch: 0, roll: 0, rudder: 0, ...run.controls(k * DT, r0) });
    assert.equal(flight.step(1), 0, 'JSBSim stepped');
    every({ k, r: read(flight.state) });
  }
  flight.dispose();
}

/** The HUD on a made-up canvas: draw(reading) → { alpha, marker }: what it wrote for the angle of attack, and whether it drew the marker. */
function glass() {
  globalThis.window ??= { devicePixelRatio: 1 };
  let written = [], circles = 0;
  const ctx = new Proxy({
    fillText(s) { written.push(s); }, arc(x, y, r) { if (r === 7) circles++; },   // the marker is the HUD's only circle of 7 px
  }, { get: (t, k) => (k in t ? t[k] : () => {}), set: () => true });
  const hud = createHud({ clientWidth: W, clientHeight: H, width: 0, height: 0, getContext: () => ctx }, () => ({ left: 0, right: W, top: 0, bottom: H }));
  // A camera on the nose, as the chase camera is when not dragged: a direction's place on the glass.
  return (r) => {
    written = []; circles = 0;
    const project = (d) => {
      const right = [r.nose[1] * r.up[2] - r.nose[2] * r.up[1], r.nose[2] * r.up[0] - r.nose[0] * r.up[2], r.nose[0] * r.up[1] - r.nose[1] * r.up[0]];
      const dot = (a) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2], ahead = dot(r.nose);
      return { x: W / 2 + (FOCAL * dot(right)) / ahead, y: H / 2 - (FOCAL * dot(r.up)) / ahead, visible: ahead > 0 };
    };
    hud.draw({ ...r, airspeed: '0', altitude: '0', vsi: 0, jet: true }, project, { focal: FOCAL });
    return { alpha: written.find((s) => s.startsWith('α')), marker: circles > 0 };   // each symbol is stroked twice, outline then green
  };
}

test('the taxi test: the F-4C taxied and rolled slowly, its angle of attack and flight path marker frame to frame against speed, set the speeds the air data hides below and shows from', async () => {
  // Each run is flown once; its frames are taken every way they can fall on the physics steps: both ways at 60
  // frames a second and all four at 30. (The first version of this test took one way only and found 6.0 knots at
  // 30 frames a second; the throwaway runs, another way, 6.25.)
  const measured = {}, rates = [[60, 2], [30, 4]];
  const bands = Object.fromEntries(rates.map(([fps]) => [fps, new Map()]));   // quarter knot → { alpha, marker, frames, and in which runs }
  for (const run of RUNS) {
    const last = {};
    await fly(run, ({ k, r }) => {
      const off = markerOff(r);
      for (const [fps, steps] of rates) {
        const phase = `${fps}:${k % steps}`, before = last[phase];
        last[phase] = { alpha: r.alpha, knots: r.knots, off };
        if (!before) continue;
        const band = Math.floor(Math.min(r.knots, before.knots) / BAND) * BAND;
        const alpha = Math.abs(r.alpha - before.alpha), marker = Math.hypot(off.up - before.off.up, off.right - before.off.right) / DEG * FOCAL;
        const b = bands[fps].get(band) ?? { alpha: 0, marker: 0, frames: 0, alphaRun: '', markerRun: '' };
        if (alpha > b.alpha) Object.assign(b, { alpha, alphaRun: run.name });
        if (marker > b.marker) Object.assign(b, { marker, markerRun: run.name });
        b.frames++;
        bands[fps].set(band, b);
      }
    });
  }
  for (const [fps] of rates) {
    const sorted = [...bands[fps]].sort((a, b) => a[0] - b[0]);
    const lowest = (ok) => { let low = null; for (let i = sorted.length - 1; i >= 0 && ok(sorted[i][1]); i--) low = sorted[i][0]; return low; };
    const m = measured[fps] = { alpha: lowest((b) => b.alpha <= ALPHA_DEG), marker: lowest((b) => b.marker <= MARKER_PX) };
    m.both = Math.max(m.alpha, m.marker);
    report.line(`hud air data, ${fps} frames a second: the angle of attack holds within ${ALPHA_DEG} degrees frame to frame from ${m.alpha} knots up; the flight path marker moves ${MARKER_PX} px a frame or less from ${m.marker} knots up; both from ${m.both}`);
    report.line(`  by speed (knots: frames, the most the angle of attack changed in a frame, the most the marker moved in a frame, and in which runs):`);
    for (const [band, b] of sorted.filter(([band]) => band < 12 || band % 2 === 0)) {
      report.line(`  ${band.toFixed(2)}: ${b.frames}, ${b.alpha.toFixed(3)} deg (${b.alphaRun}), ${b.marker.toFixed(2)} px (${b.markerRun})`);
    }
    assert.ok(sorted.at(-1)[0] >= 50, 'rolled up through 50 knots');
  }
  const hide = Math.ceil(measured[30].both);
  report.line(`hud air data: hidden below ${hide} knots, shown from ${hide + GAP_KT} (the settings: ${AIR_DATA.hideBelowKt} and ${AIR_DATA.showFromKt})`);
  assert.ok(measured[30].both >= measured[60].both, 'a frame at 30 a second moves as much as two at 60');
  assert.equal(AIR_DATA.hideBelowKt, hide, 'the HUD hides the air data below the measured speed, rounded up to the knot');
  assert.equal(AIR_DATA.showFromKt, hide + GAP_KT, 'and shows it again 3 knots higher');
});

test('stopped, creeping and taxiing below the threshold, every frame reads "α --" with no flight path marker; above it both show as before; in the gap, as the frame before', async () => {
  const lines = [];
  for (const run of RUNS) {
    const draw = glass();
    let shown = false, frames = 0, hidden = 0, top = 0;
    await fly(run, ({ k, r }) => {
      if (k % 2) return;
      const seen = draw(r), drawnNow = seen.alpha !== 'α --';
      frames++; top = Math.max(top, r.knots);
      if (r.knots < AIR_DATA.hideBelowKt) assert.equal(drawnNow, false, `${run.name}: hidden at ${r.knots.toFixed(2)} knots`);
      else if (r.knots >= AIR_DATA.showFromKt) assert.equal(drawnNow, true, `${run.name}: shown at ${r.knots.toFixed(2)} knots`);
      else assert.equal(drawnNow, shown, `${run.name}: in the gap at ${r.knots.toFixed(2)} knots, as the frame before`);
      if (drawnNow) {
        assert.equal(seen.alpha, `α ${r.alpha.toFixed(1)}`, 'shown, the angle of attack reads as before');
        assert.equal(seen.marker, true, `${run.name}: shown, the marker is drawn at ${r.knots.toFixed(2)} knots`);
      } else {
        assert.equal(seen.alpha, 'α --');
        assert.equal(seen.marker, false, `${run.name}: hidden, no marker at ${r.knots.toFixed(2)} knots`);
        hidden++;
      }
      if (run.below) assert.equal(drawnNow, false, `${run.name}: never shown`);
      shown = drawnNow;
    });
    lines.push(`${run.name}: up to ${top.toFixed(1)} knots, hidden in ${hidden} of ${frames} frames`);
  }
  for (const line of lines) report.line(`hud air data, every frame drawn: ${line}`);
});

test('slowing through the gap and speeding back up does not make the air data flicker', async () => {
  // The rule alone: a speed wandering anywhere inside the gap keeps what it had, shown or hidden.
  for (const before of [true, false]) {
    let shown = before;
    for (let i = 0; i < 10000; i++) {
      const kt = AIR_DATA.hideBelowKt + 0.001 + (AIR_DATA.showFromKt - AIR_DATA.hideBelowKt - 0.002) * (0.5 + 0.5 * Math.sin(i * 0.37) * Math.cos(i * 0.011));
      shown = airDataShown(kt, shown);
      assert.equal(shown, before, `${kt.toFixed(3)} knots`);
    }
  }
  assert.equal(airDataShown(NaN, true), false, 'a speed that is not a number shows nothing');
  assert.equal(alphaText(4.24, true), 'α 4.2');
  assert.equal(alphaText(4.24, false), 'α --');
  // The F-4C, flown: up to 15 knots, slowed into the gap and held there, up again, down to 3, up into the gap, and
  // away. The air data comes on at the first 10 knots, goes at the slow to 3, and comes on again at the last climb
  // through 10: three changes, each where the speed crossed the gap's far side.
  const legs = [[15, 25], [8.5, 15], [9.5, 10], [7.5, 10], [15, 10], [3, 20], [9, 15], [20, 15]];
  const ends = legs.reduce((all, [, s]) => [...all, (all.at(-1) ?? 0) + s], []);
  const draw = glass(), changes = [];
  let shown = false, knots = 0;
  await fly({ seconds: ends.at(-1), controls: (t, r) => hold(legs[ends.findIndex((e) => t < e)][0])(r) }, ({ k, r }) => {
    if (k % 2) return;
    const now = draw(r).alpha !== 'α --';
    if (now !== shown) changes.push({ t: k * DT, now, knots: r.knots, before: knots });
    shown = now; knots = r.knots;
  });
  report.line(`hud air data, slowing through the gap and back: ${changes.map((c) => `${c.now ? 'on' : 'off'} at ${c.t.toFixed(1)} s, ${c.knots.toFixed(2)} knots`).join('; ')}`);
  assert.deepEqual(changes.map((c) => c.now), [true, false, true], 'on, off, on: no flicker');
  for (const c of changes) {
    if (c.now) assert.ok(c.knots >= AIR_DATA.showFromKt && c.before < AIR_DATA.showFromKt, `on as it passed ${AIR_DATA.showFromKt} knots`);
    else assert.ok(c.knots < AIR_DATA.hideBelowKt && c.before >= AIR_DATA.hideBelowKt, `off as it passed ${AIR_DATA.hideBelowKt} knots`);
  }
});
