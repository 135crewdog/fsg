// The simple F-4C, feel round 1 (docs/milestones/3-feel-round-1.md): the owner flew 0.0.24 on his iPhone on
// 28 November 2026 and found the roll "twitchy" ("trying to keep wings level is a constant balancing act") and
// the pattern hard ("never made it down to 150 on final"). This file holds the round's own "done" lines. Each was
// written before the change it tests was built and is not changed after a result; each test that holds one is
// named for it, in the line's words.
//
// (a) The softer middle to the roll. Version 0.0.26. The owner's word (28 November 2026): the roll stick goes
//     through the softer middle the data-built F-4C has ("Yes, like 0.0.22"), on roll only; the pitch stick stays
//     a straight line. The lines:
//       - full tilt still sends the full roll stick: the roll rate at full tilt at 250, 400 and 600 knots is
//         within 2% of what it was (93, 166, 173 degrees a second);
//       - one more degree of tilt past the dead zone gives a third of what it did, within 15%: 1.1 degrees a
//         second of roll at 250 knots and 2.0 at 400 (it was 3.3 and 5.9);
//       - the pitch stick sent is the stick held, to the last digit, at every tilt;
//       - the test pilot (0.3 s reaction, a hand unsteady by 1 degree) holding wings level for 30 s at 400 knots,
//         and holding a 45 degree banked level turn for 30 s at 250 knots: the bank's rms error is half of
//         0.0.24's or less in each (0.0.24: 1.5 and 1.2 degrees), flown on both so the test shows the before and
//         the after;
//       - every line of PR 3 and PR 4 still passes as written (tests/simple-f4c.test.js and
//         tests/simple-f4c-ground.test.js, whose "10 degree tilt" is now read through the stick as it is sent).
//     Reported, no pass or fail: the tilt a 45 degrees a second roll takes at 400 knots (it was 9 degrees); the
//     coast after letting go from 10 degrees of tilt; hands off from a 30 degree bank after 10 s (unchanged,
//     25 degrees: whether a bank should stay is still open); the ground steering beside 0.0.24's (printed by
//     tests/simple-f4c-ground.test.js).
//
// How each line is read, where its words leave a choice (the plain reading, as the investigation measured it):
//   "what it was"     0.0.24 is flown here beside the change: the same airplane with the roll stick sent as it is
//                     held, which is all 0.0.24 did differently. The figures in the lines are that flight's, rounded.
//   "the roll rate at full tilt"   as tests/simple-f4c-reported.test.js has always measured it: from level flight
//                     at 500 ft, the phone turned 30 degrees (all of the roll stick), the mean from 1.5 to 3 s.
//   "one more degree of tilt past the dead zone"   the phone turned 2.5 degrees (the dead zone is 1.5), held
//                     2.5 s from level flight at 3,000 ft: the mean roll rate over the last half second.
//   "at every tilt"   every tenth of a degree from 40 forward to 40 back, with any roll tilt beside it.
//   "the test pilot"  tests/checkride/tilt-pilot.js, whose rules are in its header: three hands, their mean.
//   "the bank's rms error"   over the 30 s after the 8 s the pilot has to capture the bank.
//   "half of 0.0.24's or less"   half of what the same pilot does in this test with the roll stick sent as held,
//                     and also half of the line's own figures (0.75 and 0.6 degrees).
//
// Every measured number is printed and kept in jsbsim/build/results/checkride-simple-f4c-feel.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { F4C_SIMPLE } from '../src/sim/aircraft/f4c-simple.js';
import { DT } from '../src/sim/game.js';
import { controlsFrom, gentle } from '../src/input/pilot.js';
import { MAPPING, shape } from '../src/input/tilt.js';
import { Report } from '../jsbsim/tests/lib/harness.js';
import { moduleWith } from './checkride/files.js';
import * as P from './checkride/simple-pilot.js';
import { PILOT, holdBankByHands, rollForTilt, rollStickHeld } from './checkride/tilt-pilot.js';

const A = F4C_SIMPLE;
const f0 = (x) => x.toFixed(0), f1 = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2), f3 = (x) => x.toFixed(3);
/** The roll stick as the app sends it for this airplane, and as 0.0.24 sent it (as held). */
const sentNow = (held) => controlsFrom({}, { pitch: 0, roll: held }, A).roll;
const sentBefore = (held) => held;
/** The lines' own figures for 0.0.24. */
const BEFORE = { fullTiltDps: { 250: 93, 400: 166, 600: 173 }, degreeDps: { 250: 3.3, 400: 5.9 }, pilotRms: { level400: 1.5, turn250: 1.2 } };

const report = new Report('checkride-simple-f4c-feel');
test.after(() => report.save());
const say = (line) => report.line(`  ${line}`);
let loaded;
const module = () => (loaded ??= moduleWith(A, 'weh'));

/** Full tilt from level flight at 500 ft: the steady roll rate, the mean from 1.5 to 3 s (tests/checkride/simple-pilot.js, rollRate, with the stick as sent). */
function fullTiltRate(m, knots, sent) {
  const flight = P.inTheAir(m, A, 500, knots), stick0 = flight.trimmed.pitch, power = flight.trimmed.throttle, roll = sent(rollStickHeld(MAPPING.rollFull));
  const rows = P.fly(flight, 3, () => ({ throttle: power, pitch: stick0, roll }));
  flight.dispose();
  const part = rows.filter((r) => r.t - rows[0].t >= 1.5);
  return { roll, dps: part.reduce((sum, r) => sum + r.rollRate, 0) / part.length };
}

test('simple f4c feel (a): "full tilt still sends the full roll stick: the roll rate at full tilt at 250, 400 and 600 knots is within 2% of what it was (93, 166, 173 degrees a second)"', async () => {
  const m = await module();
  assert.equal(sentNow(1), 1, 'full right sends all of it');
  assert.equal(sentNow(-1), -1, 'and full left');
  assert.equal(sentNow(rollStickHeld(MAPPING.rollFull)), 1, 'a 30 degree tilt is all of the roll stick');
  report.line('simple f4c feel (a): full tilt, from level flight at 500 ft, the steady roll rate:');
  for (const knots of [250, 400, 600]) {
    const now = fullTiltRate(m, knots, sentNow), before = fullTiltRate(m, knots, sentBefore), line = BEFORE.fullTiltDps[knots];
    say(`${knots} kt: ${f1(now.dps)} degrees a second (0.0.24, flown here: ${f1(before.dps)}; the line: within 2% of ${line}, ${f1(line * 0.98)} to ${f1(line * 1.02)})`);
    assert.equal(now.roll, 1);
    assert.ok(Math.abs(now.dps / line - 1) <= 0.02, `${knots} kt: ${now.dps} degrees a second against ${line}`);
    assert.ok(Math.abs(now.dps / before.dps - 1) <= 0.02, `${knots} kt: ${now.dps} against 0.0.24's ${before.dps}, flown here`);
  }
});

test('simple f4c feel (a): "one more degree of tilt past the dead zone gives a third of what it did, within 15%: 1.1 degrees a second of roll at 250 knots and 2.0 at 400 (it was 3.3 and 5.9)"', async () => {
  const m = await module(), tiltDeg = MAPPING.rollDeadband + 1;
  report.line(`simple f4c feel (a): the phone turned ${tiltDeg} degrees (one past the dead zone), from level flight at 3,000 ft, the steady roll rate:`);
  for (const [knots, line] of [[250, 1.1], [400, 2.0]]) {
    const now = rollForTilt(m, A, { knots, tiltDeg, sent: sentNow }), before = rollForTilt(m, A, { knots, tiltDeg, sent: sentBefore });
    say(`${knots} kt: ${f2(now.steady)} degrees a second, the roll stick sent ${f3(now.stick * 100)}% (0.0.24, flown here: ${f2(before.steady)} with ${f3(before.stick * 100)}%; the lines: ${line} within 15%, ${f2(line * 0.85)} to ${f2(line * 1.15)}, and a third of what it was within 15%: it is ${f3(now.steady / before.steady)} of it)`);
    assert.ok(Math.abs(before.steady / BEFORE.degreeDps[knots] - 1) <= 0.05, `0.0.24 flown here is the line's "it was": ${before.steady} against ${BEFORE.degreeDps[knots]}`);
    assert.ok(Math.abs(now.steady / line - 1) <= 0.15, `${knots} kt: ${now.steady} degrees a second against ${line}`);
    assert.ok(Math.abs(now.steady / before.steady / (1 / 3) - 1) <= 0.15, `${knots} kt: ${now.steady / before.steady} of what it was`);
  }
});

test('simple f4c feel (a): "the pitch stick sent is the stick held, to the last digit, at every tilt"', () => {
  const pilot = { throttle: 0.4, gear: true, flaps: 0.5, speedbrake: false, brake: false };
  let tilts = 0, moved = 0;
  for (let tenths = -400; tenths <= 400; tenths++) {
    const held = shape(tenths / 10, MAPPING.pitchDeadband, MAPPING.pitchFull);
    for (const roll of [0, 0.117, -0.5, 1, -1]) {
      const sent = controlsFrom(pilot, { pitch: held, roll }, A);
      assert.ok(Object.is(sent.pitch, held) || (sent.pitch === 0 && held === 0), `at ${tenths / 10} degrees of tilt the pitch stick held is ${held} and ${sent.pitch} is sent`);
      assert.equal(sent.roll, gentle(roll), 'and the roll stick beside it goes through the softer middle');
    }
    tilts++;
    if (held !== 0) moved++;
  }
  assert.ok(moved > 700, 'most of those tilts are outside the dead zone');
  report.line(`simple f4c feel (a): the pitch stick sent is the stick held at each of ${tilts} tilts from 40 degrees forward to 40 back (${moved} of them outside the dead zone), whatever the roll tilt; half back tilt sends ${controlsFrom(pilot, { pitch: 0.5, roll: 0.5 }, A).pitch} and half right tilt ${controlsFrom(pilot, { pitch: 0.5, roll: 0.5 }, A).roll}`);
});

test('simple f4c feel (a): "the test pilot (0.3 s reaction, a hand unsteady by 1 degree) holding wings level for 30 s at 400 knots, and holding a 45 degree banked level turn for 30 s at 250 knots: the bank\'s rms error is half of 0.0.24\'s or less in each (0.0.24: 1.5 and 1.2 degrees)"', async () => {
  const m = await module();
  assert.deepEqual([PILOT.reactionSeconds, PILOT.handRmsDeg], [0.3, 1], 'the line\'s pilot');
  report.line(`simple f4c feel (a): the test pilot (tests/checkride/tilt-pilot.js: ${PILOT.reactionSeconds} s late, a hand that wanders ${PILOT.handRmsDeg} degree rms; ${PILOT.hands.length} hands, their mean), the bank over 30 s:`);
  for (const [what, knots, bank, line] of [['wings level at 400 kt', 400, 0, BEFORE.pilotRms.level400], ['a 45 degree banked level turn at 250 kt', 250, 45, BEFORE.pilotRms.turn250]]) {
    const before = holdBankByHands(m, A, { knots, bank, sent: sentBefore }), now = holdBankByHands(m, A, { knots, bank, sent: sentNow });
    const tell = (r) => `${f2(r.rms)} degrees rms (each hand ${r.hands.map((h) => f2(h.rms)).join(', ')}), from ${f1(r.low)} to ${f1(r.high)}, ${f1(r.swings)} swings`;
    say(`${what}: ${tell(now)}; 0.0.24, flown here: ${tell(before)}; the line: half of 0.0.24's ${line} or less (${f2(line / 2)}), and here ${f2(now.rms / before.rms)} of what it was`);
    assert.ok(Math.abs(before.rms - line) <= 0.1, `0.0.24 flown here is the line's figure: ${before.rms} against ${line}`);
    assert.ok(now.rms <= before.rms / 2, `${what}: ${now.rms} against half of ${before.rms}`);
    assert.ok(now.rms <= line / 2, `${what}: ${now.rms} against half of ${line}`);
  }
});

// ---- reported, no pass or fail ----

test('simple f4c feel (a), reported (no pass or fail): the tilt a 45 degrees a second roll takes at 400 knots; the coast after letting go from 10 degrees of tilt; hands off from a 30 degree bank after 10 s', async () => {
  const m = await module();
  report.line('simple f4c feel (a), reported: beside 0.0.24, flown here with the roll stick sent as held:');
  // The tilt whose steady roll rate is 45 degrees a second at 400 knots, by halving.
  const tiltFor = (sent) => {
    let lo = MAPPING.rollDeadband, hi = MAPPING.rollFull;
    for (let k = 0; k < 12; k++) { const mid = (lo + hi) / 2; if (rollForTilt(m, A, { knots: 400, tiltDeg: mid, sent, hold: 2 }).steady > 45) hi = mid; else lo = mid; }
    return (lo + hi) / 2;
  };
  say(`a 45 degrees a second roll at 400 kt takes ${f1(tiltFor(sentNow))} degrees of tilt (0.0.24: ${f1(tiltFor(sentBefore))}; the line's figure for it: 9)`);
  for (const knots of [250, 400]) {
    const now = rollForTilt(m, A, { knots, tiltDeg: 10, sent: sentNow, hold: 1.5 }), before = rollForTilt(m, A, { knots, tiltDeg: 10, sent: sentBefore, hold: 1.5 });
    const tell = (r) => `rolling ${f1(r.rateAtLettingGo)} degrees a second it goes ${f1(r.coast)} degrees further (63% of the rate in ${f2(r.to63)} s; down to a tenth ${f2(r.stopped)} s after letting go)`;
    say(`${knots} kt, let go from 10 degrees of tilt: ${tell(now)}; 0.0.24: ${tell(before)}`);
  }
  // Hands off from a 30 degree bank: a level turn set up and held by steady hands for 25 s, then the roll stick let go for 10 s, the height still held.
  for (const knots of [250, 400]) {
    const flight = P.inTheAir(m, A, 3000, knots), level = P.levelPilot(3000, flight.trimmed.pitch);
    let power = flight.trimmed.throttle, hold = 0;
    const throttle = (r) => { power = P.clamp(power + 0.02 * DT * (knots - r.kt), 0, 1); return P.clamp(power + 0.05 * (knots - r.kt), 0, 1); };
    P.fly(flight, 25, (r, t) => {
      const want = Math.min(30, t * 15);
      hold = P.clamp(hold + 0.02 * DT * (want - r.bank), -0.3, 0.3);
      return { throttle: throttle(r), pitch: level(r), roll: P.clamp(hold + 0.03 * (want - r.bank) - 0.008 * r.rollRate, -1, 1) };
    });
    const held = flight.controls.roll, from = P.seen(flight), power0 = flight.controls.throttle;
    const rows = P.fly(flight, 10, (r) => ({ throttle: power0, pitch: level(r), roll: 0 }));
    flight.dispose();
    const at = (s) => rows.find((r) => r.t >= from.t + s - 1e-9) ?? rows.at(-1);
    say(`${knots} kt, hands off in roll from a ${f1(from.bank)} degree bank (held by ${f2(held * 100)}% of the roll stick as sent): ${f1(at(5).bank)} degrees after 5 s, ${f1(rows.at(-1).bank)} after 10 s (0.0.24: 25.2 at 250 kt and 25.9 at 400; the airplane is the same: whether a bank should stay is still open)`);
  }
});
