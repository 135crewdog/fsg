// The picture's clock (src/render/between.js) and the picture's axes (src/render/frames.js).
// New in FSG, milestone 2 (pull request 3). The "done" lines are in docs/milestones/2.md, written before
// either was built. No real clock is read: the states and the frames arrive by a made-up feed (tests/phone-feed.js, written here at first).
//
// One of those lines was wrong in a word, and is kept here on record as failed. It said that after the Worker
// stalls for half a second the clock "holds the newest state, jumps forward and never back, and is inside
// those lines again within a second". It was written from a planning run whose feed made up the whole stall
// over the next firings. The real loop does not (loop.js; found in review of this pull request): it runs
// eight steps and drops the rest for good. So the states come back only 67 ms on, the clock is 33 ms off its
// trail, which is under its 50 ms jump, and it eases there. Measured: no jump; never back; 31 ms behind a
// second later, inside the line. The new line: after a stall it holds the newest state, never goes back, and
// is inside its lines again within a second; and a clock more than 50 ms behind jumps (its own test, below).
// The feed was corrected to drop time as the loop does. Nothing else about it was changed after a result.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JUMP, TRAIL, createBetween } from '../src/render/between.js';
import { angles, attitude, blend, poseReader, toPicture, turned } from '../src/render/frames.js';
import { motionAt, surfaceReader } from '../src/render/surfaces.js';
import { STATE } from '../src/sim/game.js';
import { partsBeside } from '../src/sim/flight-run.js';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { KC135R } from '../src/sim/aircraft/kc135r.js';
import { feed } from './phone-feed.js';
import { FT, toLatLon } from '../src/sim/world.js';

const DT = 1 / 120, DEG = Math.PI / 180;

const worst = (list) => list.reduce((a, b) => Math.max(a, b), -Infinity);

for (const [fps, line] of [[60, 1], [30, 1.5]]) {
  test(`the picture's clock at ${fps} frames a second for two minutes: each frame it moves on by the frame's own time within ${line} ms; never ahead of the newest state, never backwards; 35 ms or less behind real time`, () => {
    const off = [], behind = [], ahead = [];
    let before = null, count = 0;
    feed({ fps }, (f) => {
      if (count++ < 30) { before = f.time; return; }   // the first half second: the clock starts from a standstill
      off.push(Math.abs(f.time - before - f.dt) * 1000);
      assert.ok(f.time >= before, 'never backwards');
      ahead.push(f.time - f.newest);
      behind.push(f.behind * 1000);
      // The picture is drawn between two states that are either side of its time.
      assert.ok(f.sample.before.seconds <= f.time + 1e-12 && f.sample.after.seconds >= f.time - 1e-12 && f.sample.fraction >= 0 && f.sample.fraction <= 1);
      assert.ok(Math.abs(f.sample.before.seconds + (f.sample.after.seconds - f.sample.before.seconds) * f.sample.fraction - f.time) < 1e-9, 'the share between them is the time');
      before = f.time;
    });
    console.log(`  ${fps} frames a second, ${off.length} frames: off the frame's own time by ${worst(off).toFixed(2)} ms at most; nearest to the newest state ${(-worst(ahead) * 1000).toFixed(2)} ms behind it; behind real time ${worst(behind).toFixed(1)} ms at most`);
    assert.ok(worst(off) <= line, `${worst(off)} ms`);
    assert.ok(worst(ahead) <= 0, 'never ahead of the newest state');
    assert.ok(worst(behind) <= 35, `${worst(behind)} ms behind`);
  });

  for (const [what, stall] of [['the Worker', { workerStall: [30, 0.5] }], ['the page', { pageStall: [30, 0.5] }]]) {
    test(`at ${fps} frames a second, after ${what} stalls for half a second: the clock holds the newest state, never goes back, and is inside its lines again within a second`, () => {
      let before = null, heldNewest = 0, jumped = 0;
      const off = [], behind = [];
      feed({ fps, seconds: 60, ...stall }, (f) => {
        if (before !== null) {
          assert.ok(f.time >= before, 'never backwards');
          assert.ok(f.time <= f.newest, 'never ahead of the newest state');
          if (f.real > 30 && f.real < 31) {
            if (f.time === f.newest) heldNewest++;
            if (f.time - before > f.dt + JUMP / 2) jumped++;
          }
          if (f.real > 31.5 || (f.real > 1 && f.real < 30)) { off.push(Math.abs(f.time - before - f.dt) * 1000); behind.push(f.behind * 1000); }
        }
        before = f.time;
      });
      console.log(`  ${fps} frames a second, ${what} stalled: ${heldNewest} frames on the newest state, ${jumped} jump forward; outside the stall off by ${worst(off).toFixed(2)} ms and behind by ${worst(behind).toFixed(1)} ms at most`);
      // The Worker stalled: no states came, so the clock ran up to the newest and held it. When they came
      // again, eight steps on, it eased back to its trail: no jump was needed (the note at the top of this file).
      // The page stalled: its one late frame is as long as the stall, and takes the clock there.
      if (what === 'the Worker') assert.ok(heldNewest > 0, 'it held the newest state while none came');
      assert.ok(worst(off) <= line && worst(behind) <= 35, 'inside its lines before the stall, and again a second after it');
    });
  }

  test(`at ${fps} frames a second, held and let go: held, the clock stands still; afterwards no frame shows a moment from before, and none sits on the newest state`, () => {
    let atHold = null, before = null, after = 0;
    const off = [];
    feed({ fps, seconds: 60, hold: [20, 23] }, (f) => {
      if (f.held) {
        atHold ??= before;
        assert.equal(f.time, atHold, 'held: the clock stands still');
      } else if (atHold !== null) {
        after++;
        assert.ok(f.time >= atHold, 'no moment from before the hold');
        assert.ok(f.time < f.newest, 'not on the newest state');
        if (f.real > 23.5) off.push(Math.abs(f.time - before - f.dt) * 1000);
      }
      before = f.time;
    });
    assert.ok(atHold !== null && after > 100);
    assert.ok(worst(off) <= line, `half a second after it is let go it is inside its line again (${worst(off)} ms)`);
  });

  test(`at ${fps} frames a second, a restart: no frame shows a state of the flight before, and none sits on the newest state once the new flight is moving`, () => {
    let frames = 0;
    feed({ fps, seconds: 40, restart: 20 }, (f) => {
      if (f.flight !== 2) return;
      frames++;
      assert.ok(f.sample.before.flight === 2 && f.sample.after.flight === 2, 'only the new flight is drawn');
      assert.ok(f.time >= 10, 'the new flight\'s own time');
      if (frames > 5) assert.ok(f.time < f.newest, 'not on the newest state');
    });
    assert.ok(frames > 100);
  });
}

test('a clock more than 50 ms behind where it should be jumps there in one frame; nearer than that, it eases; and it never goes back', () => {
  const between = createBetween(), frame = 1 / 60;
  for (let k = 0; k <= 6; k++) between.push(k * DT, k);   // 50 ms of states
  let time = between.advance(frame);
  for (let n = 0; n < 300; n++) { for (let k = 0; k < 2; k++) between.push(between.newest.seconds + DT, 0); time = between.advance(frame); }   // five seconds of states, two a frame
  assert.ok(Math.abs(between.newest.seconds - time - TRAIL) < 0.002, 'running: on its trail');
  // The states leap 200 ms on: the clock is far behind, and jumps to its trail.
  between.push(between.newest.seconds + 0.2, 0);
  const jumped = between.advance(frame);
  assert.ok(Math.abs(between.newest.seconds - TRAIL - jumped) < 1e-9, `it jumped to its trail (${(between.newest.seconds - jumped) * 1000} ms behind the newest)`);
  // They leap 40 ms on: under the jump, so it eases, a little each frame.
  between.push(between.newest.seconds + 0.04 + frame, 0);
  const eased = between.advance(frame);
  assert.ok(eased - jumped > frame && eased - jumped < frame + 0.005, `it eased (${(eased - jumped - frame) * 1000} ms more than the frame)`);
  // No more states come: frame after frame it runs up to the newest and stays; it never goes back.
  let before = eased;
  for (let n = 0; n < 30; n++) { const now = between.advance(frame); assert.ok(now >= before && now <= between.newest.seconds); before = now; }
  assert.equal(before, between.newest.seconds, 'it holds the newest state');
});

test('the clock\'s numbers: two steps behind, and a jump when it is more than 50 ms out', () => {
  assert.equal(TRAIL, 2 / 120);
  assert.equal(JUMP, 0.05);
  const between = createBetween();
  assert.equal(between.advance(1 / 60), null, 'no state yet: nothing to draw');
  assert.equal(between.sample(), null);
  between.push(10, 'a');
  assert.deepEqual(between.sample(), { before: 'a', after: 'a', fraction: 0 }, 'one state: that state');
  between.push(9.9, 'late');   // an older state than the newest is dropped
  assert.equal(between.newest.state, 'a');
});

// ---- the axes ----
const near = (a, b, within = 1e-9) => a.every((x, k) => Math.abs(x - b[k]) <= within);
const NOSE = [0, 0, -1], RIGHT_WING = [1, 0, 0], TOP = [0, 1, 0];   // a model's own axes (docs/models.md)

test('the picture\'s axes: an airplane on heading 090 has its nose to the east; nose up is up; right bank puts the right wing down', () => {
  assert.ok(near(turned(attitude(90 * DEG, 0, 0), NOSE), [1, 0, 0]), 'heading 090: the nose points east (+x)');
  assert.ok(near(turned(attitude(0, 0, 0), NOSE), [0, 0, -1]), 'heading 000: north (-z)');
  assert.ok(near(turned(attitude(90 * DEG, 0, 0), TOP), [0, 1, 0]), 'level: its top is up (+y)');
  assert.ok(turned(attitude(90 * DEG, 10 * DEG, 0), NOSE)[1] > 0.17, 'pitched up 10 degrees: the nose is up');
  assert.ok(near(turned(attitude(90 * DEG, 10 * DEG, 0), NOSE), [Math.cos(10 * DEG), Math.sin(10 * DEG), 0]), 'and still to the east');
  assert.ok(near(turned(attitude(90 * DEG, 0, 30 * DEG), RIGHT_WING), [0, -Math.sin(30 * DEG), Math.cos(30 * DEG)]), 'banked 30 degrees right on 090: the right wing is down, and to the south (+z)');
  for (let k = 0; k < 200; k++) {   // any attitude: a turn, with nothing stretched or mirrored
    const q = attitude(k * 0.7, Math.sin(k) * 1.5, k * 1.3);
    assert.ok(Math.abs(Math.hypot(...q) - 1) < 1e-12);
    const [n, r, u] = [NOSE, RIGHT_WING, TOP].map((v) => turned(q, v));
    const cross = [n[1] * r[2] - n[2] * r[1], n[2] * r[0] - n[0] * r[2], n[0] * r[1] - n[1] * r[0]];
    assert.ok(near(cross, u.map((x) => -x), 1e-9), 'right-handed still');
  }
});

test('the picture\'s place: 1,000 m north, 2,000 m east and 3,000 ft up is at x 2,000, y 914.4, z -1,000, within 0.01 m, read from a state', () => {
  assert.deepEqual(toPicture([1000, 2000, -914.4]), [2000, 914.4, -1000]);
  const names = STATE.map(([name]) => name), state = new Float64Array(names.length);
  const { lat, lon } = toLatLon(1000, 2000);
  state[names.indexOf('position/lat-geod-rad')] = lat;
  state[names.indexOf('position/long-gc-rad')] = lon;
  state[names.indexOf('position/h-sl-ft')] = 3000;
  state[names.indexOf('attitude/psi-rad')] = 90 * DEG;
  const pose = poseReader(names)(state);
  assert.ok(near(pose.position, [2000, 3000 * FT, -1000], 0.01), `${pose.position}`);
  assert.ok(near(turned(pose.quaternion, NOSE), [1, 0, 0]), 'and its nose to the east');
  assert.throws(() => poseReader(['simulation/sim-time-sec']), /is not in the state/);
});

test('between two states: the position in a straight line, the attitude the short way round at an even rate', () => {
  const a = { position: [0, 100, 0], quaternion: attitude(350 * DEG, 0, 0) }, b = { position: [10, 104, -20], quaternion: attitude(10 * DEG, 0, 20 * DEG) };
  assert.deepEqual(blend(a, b, 0).position, a.position);
  assert.ok(near(blend(a, b, 0.25).position, [2.5, 101, -5]));
  assert.ok(near(blend(a, b, 1).quaternion, b.quaternion, 1e-12) || near(blend(a, b, 1).quaternion, b.quaternion.map((x) => -x), 1e-12));
  // Heading 350 to 010 goes through north, not round by the south; and half way is half the turn.
  const half = turned(blend(a, { ...b, quaternion: attitude(10 * DEG, 0, 0) }, 0.5).quaternion, NOSE);
  assert.ok(near(half, [0, 0, -1], 1e-9), `half way from 350 to 010 is north (${half})`);
  const quarter = turned(blend(a, { ...b, quaternion: attitude(10 * DEG, 0, 0) }, 0.25).quaternion, NOSE);
  assert.ok(Math.abs(Math.atan2(quarter[0], -quarter[2]) / DEG - -5) < 1e-6, 'a quarter of the way is heading 355');
});

// ---- the model's moving parts (src/render/surfaces.js) ----
test('a surface at a share of its travel in JSBSim is drawn at that share of the model\'s travel, each way from neutral', () => {
  const elevator = [23, 0, -28];   // degrees at the motion's 0, 0.5 and 1: full forward, neutral, full back
  assert.deepEqual([23, 11.5, 0, -14, -28].map((degrees) => motionAt(degrees, elevator)), [0, 0.25, 0.5, 0.75, 1]);
  assert.equal(motionAt(40, elevator), 0, 'past its stop: at its stop');
  assert.equal(motionAt(-40, elevator), 1);
  assert.deepEqual([0, 0.3, 1].map((share) => motionAt(share, [0, 0.5, 1])), [0, 0.3, 1], 'flaps: a share already');
  const read = surfaceReader({ flaps: { from: 'b', at: [0, 0.5, 1] }, rudder: { from: 'a', at: [16, 0, -16] } }, ['a', 'b']);
  assert.deepEqual(read([8, 1]), { flaps: 1, rudder: 0.25 });
  assert.throws(() => surfaceReader({ flaps: { from: 'c', at: [0, 0.5, 1] } }, ['a', 'b']), /c is not in the state/);
  // Milestone 6, pull request 6: a number not in the state goes beside it (the KC-135R's spoilers), and is read from there.
  const beside = surfaceReader({ spoiler: { from: 'c', at: [0, 30, 60] }, rudder: { from: 'a', at: [16, 0, -16] } }, ['a', 'b'], ['c']);
  assert.deepEqual(beside([8, 1], { c: 45 }), { spoiler: 0.75, rudder: 0.25 });
  assert.deepEqual(partsBeside({ spoiler: { from: 'c', at: [0, 30, 60] }, aileron: { from: 'a', minus: 'd', at: [-1, 0, 1] }, flaps: { from: 'b', at: [0, 0.5, 1] } }, ['a', 'b']), ['c', 'd']);
  assert.deepEqual(partsBeside(F4C.surfaces, STATE.map(([name]) => name)), [], 'the F-4C\'s parts are all in the state');
  assert.deepEqual(partsBeside(KC135R.surfaces, STATE.map(([name]) => name)), ['fcs/spoiler-left-pos-deg', 'fcs/spoiler-right-pos-deg'], 'the KC-135R\'s spoilers go beside it');
});

test('a pose\'s heading, pitch and bank read back from its quaternion as they went in (issue #68)', () => {
  let worst = 0;
  for (let h = 0; h < 360; h += 15) for (let p = -85; p <= 85; p += 5) for (let b = -175; b <= 180; b += 5) {
    const a = angles(attitude(h * DEG, p * DEG, b * DEG));
    const off = (x, y) => Math.abs(((x - y) / DEG % 360 + 540) % 360 - 180);
    worst = Math.max(worst, off(a.heading, h * DEG), off(a.pitch, p * DEG), off(a.bank, b * DEG));
    assert.ok(a.heading >= 0 && a.heading < 2 * Math.PI, 'heading 0 to 2 pi, as JSBSim has it');
  }
  assert.ok(worst < 1e-9, `${worst} degrees`);
});
