// The F-4C, feel round 1 (docs/milestones/3-feel-round-1.md): the owner flew 0.0.24 on his iPhone on
// 28 November 2026 and found the roll "twitchy" ("trying to keep wings level is a constant balancing act") and
// the pattern hard ("never made it down to 150 on final"). This file holds the round's own "done" lines. Each was
// written before the change it tests was built and is not changed after a result; each test that holds one is
// named for it, in the line's words.
//
// (a) The softer middle to the roll. Version 0.0.26. The owner's word (28 November 2026): the roll stick goes
//     through the softer middle the NASA F-4C has ("Yes, like 0.0.22"), on roll only; the pitch stick stays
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
//       - every line of PR 3 and PR 4 still passes as written (tests/f4c.test.js and
//         tests/f4c-ground.test.js, whose "10 degree tilt" is now read through the stick as it is sent).
//     Reported, no pass or fail: the tilt a 45 degrees a second roll takes at 400 knots (it was 9 degrees); the
//     coast after letting go from 10 degrees of tilt; hands off from a 30 degree bank after 10 s (unchanged,
//     25 degrees: whether a bank should stay is still open); the ground steering beside 0.0.24's (printed by
//     tests/f4c-ground.test.js).
//
// (b) The trim follows the flaps. Version 0.0.27. The owner's word (28 November 2026): "Full: 150. 1/2: about 200":
//     with gear and full flaps the phone level holds on-speed, about 150 knots; with flaps 1/2 about 200; clean, 350
//     as before. It is the airplane's own: a trim speed for each flap setting, declared in its file, and the shared
//     control run moves the stabilator with the flaps (aircraft/simple/controls.xml). The copilot does no trimming.
//     This replaces a line of the plan, by the owner's word and not as failed: PR 3's "Gear and flaps down: it
//     settles between 180 and 220 knots" (tests/f4c.test.js has the record). The lines:
//       - gear down and flaps Full, phone level: it settles between 135 and 165 knots (150 within 10%); gear down
//         and flaps 1/2: between 180 and 220; clean: PR 3's line unchanged;
//       - on a 3 degree final at 150 knots with gear and full flaps, the back tilt needed is 2 degrees or less
//         either side of phone level (it was 10.6 back);
//       - the takeoff as Wings' pilot flies it, unchanged: PR 3's rotation line passes as written, and the liftoff
//         speed and nose attitude are within 1 knot and 0.5 degree of 0.0.24's (177.9 knots, 10.3 degrees);
//       - both stalls with gear and full flaps (a knot a second descending, and held level) still within 10% of
//         125, and it is flying again within 5 s of letting go, upright;
//       - PR 4's circuit line passes as written; its tape replays in native JSBSim (tests/f4c-ground.test.js);
//       - every other line of PR 3 and PR 4 passes as written (tests/f4c.test.js, tests/f4c-ground.test.js).
//     Reported, no pass or fail, beside 0.0.24's: after liftoff with the phone let go level and the flaps left at
//     1/2, the nose 13 s later; the forward tilt that holds 250 knots on 1/2 flaps; full flaps put down at 250
//     knots with the tilt held, the height gained and the g 12 s later; the tilt that holds 200 knots with full
//     flaps; a go-around with the tilt held and the flaps brought from Full to 1/2; the test pilot's path error
//     on final.
//
// How each line is read, where its words leave a choice (the plain reading, as the investigation measured it):
//   "what it was"     0.0.24 is flown here beside the change: the same airplane with the roll stick sent as it is
//                     held, which is all 0.0.24 did differently. The figures in the lines are that flight's, rounded.
//   "the roll rate at full tilt"   as tests/f4c-reported.test.js has always measured it: from level flight
//                     at 500 ft, the phone turned 30 degrees (all of the roll stick), the mean from 1.5 to 3 s.
//   "one more degree of tilt past the dead zone"   the phone turned 2.5 degrees (the dead zone is 1.5), held
//                     2.5 s from level flight at 3,000 ft: the mean roll rate over the last half second.
//   "at every tilt"   every tenth of a degree from 40 forward to 40 back, with any roll tilt beside it.
//   "the test pilot"  tests/checkride/tilt-pilot.js, whose rules are in its header: three hands, their mean.
//   "the bank's rms error"   over the 30 s after the 8 s the pilot has to capture the bank.
//   "half of 0.0.24's or less"   half of what the same pilot does in this test with the roll stick sent as held,
//                     and also half of the line's own figures (0.75 and 0.6 degrees).
//
//   "it settles"      as PR 3's line it replaces was read (tests/f4c.test.js): from level flight at 250
//                     knots clean at 10,000 ft the gear and the flaps are put down and the stick let go, the
//                     throttle where level flight at the setting's own speed has it (150 knots with gear and full
//                     flaps, 200 with gear and flaps 1/2); the speed over the last 30 s of three minutes. What it
//                     does on the way is printed.
//   "the back tilt needed is 2 degrees or less either side of phone level"   NOT MET AS WRITTEN, and REPLACED BY
//                     THE OWNER'S WORD (28 November 2026). The tilt has a 2 degree dead zone, so any stick at all,
//                     however small, reads as more than 2 degrees of tilt: the line asked for a stick of exactly
//                     nothing, which hands that hold exactly 150 knots never have. Measured as the 10.6 was
//                     (simple-pilot.js, onFinal; 2 degrees of dead zone and 23 more for all of the stick, no
//                     rounding): the stick needed is about a thousandth of its travel, forward, which reads as
//                     2.03 degrees of forward tilt against the line's 2.0. Kept on record as not met, by 0.03 of
//                     a degree. His new line: "on a 3 degree final with gear and full flaps, the phone left level
//                     holds 150 knots within 5". The test below is named for it and asserts it; the old measure
//                     is still flown and printed, and still held where it can be: no back tilt at all is needed,
//                     and the forward stick is a tenth of a degree's worth at most (the airplane's landing trim
//                     speed is set on purpose a hair to the slow side; its file says so).
//   "0.0.24's"        (b) is flown beside 0.0.24's airplane where it is reported: the same files with the flaps'
//                     trim taken out of the control run's sum, which is all that differs.
//   "the liftoff speed and nose attitude"   at the first step with no wheel on the runway, none touching again for
//                     a second (simple-pilot.js, takeoff).
//
// Every measured number is printed and kept in jsbsim/build/results/checkride-f4c-feel.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { DT, Flight } from '../src/sim/game.js';
import { controlsFrom, gentle } from '../src/input/pilot.js';
import { MAPPING, shape } from '../src/input/tilt.js';
import { Report } from '../jsbsim/tests/lib/harness.js';
import { moduleWith } from './checkride/files.js';
import * as P from './checkride/simple-pilot.js';
import { bytesOf, mount } from './checkride/files.js';
import { loadVariant } from '../jsbsim/tests/lib/node.js';
import { PILOT, flyFinal, holdBankByHands, rollForTilt, rollStickHeld, settledOnPath, tiltForPitchStick } from './checkride/tilt-pilot.js';

const A = F4C;
const f0 = (x) => x.toFixed(0), f1 = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2), f3 = (x) => x.toFixed(3);
/** The roll stick as the app sends it for this airplane, and as 0.0.24 sent it (as held). */
const sentNow = (held) => controlsFrom({}, { pitch: 0, roll: held }, A).roll;
const sentBefore = (held) => held;
/** The lines' own figures for 0.0.24. */
const BEFORE = { fullTiltDps: { 250: 93, 400: 166, 600: 173 }, degreeDps: { 250: 3.3, 400: 5.9 }, pilotRms: { level400: 1.5, turn250: 1.2 } };

const report = new Report('checkride-f4c-feel');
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

test('f4c feel (a): "full tilt still sends the full roll stick: the roll rate at full tilt at 250, 400 and 600 knots is within 2% of what it was (93, 166, 173 degrees a second)"', async () => {
  const m = await module();
  assert.equal(sentNow(1), 1, 'full right sends all of it');
  assert.equal(sentNow(-1), -1, 'and full left');
  assert.equal(sentNow(rollStickHeld(MAPPING.rollFull)), 1, 'a 30 degree tilt is all of the roll stick');
  report.line('f4c feel (a): full tilt, from level flight at 500 ft, the steady roll rate:');
  for (const knots of [250, 400, 600]) {
    const now = fullTiltRate(m, knots, sentNow), before = fullTiltRate(m, knots, sentBefore), line = BEFORE.fullTiltDps[knots];
    say(`${knots} kt: ${f1(now.dps)} degrees a second (0.0.24, flown here: ${f1(before.dps)}; the line: within 2% of ${line}, ${f1(line * 0.98)} to ${f1(line * 1.02)})`);
    assert.equal(now.roll, 1);
    assert.ok(Math.abs(now.dps / line - 1) <= 0.02, `${knots} kt: ${now.dps} degrees a second against ${line}`);
    assert.ok(Math.abs(now.dps / before.dps - 1) <= 0.02, `${knots} kt: ${now.dps} against 0.0.24's ${before.dps}, flown here`);
  }
});

test('f4c feel (a): "one more degree of tilt past the dead zone gives a third of what it did, within 15%: 1.1 degrees a second of roll at 250 knots and 2.0 at 400 (it was 3.3 and 5.9)"', async () => {
  const m = await module(), tiltDeg = MAPPING.rollDeadband + 1;
  report.line(`f4c feel (a): the phone turned ${tiltDeg} degrees (one past the dead zone), from level flight at 3,000 ft, the steady roll rate:`);
  for (const [knots, line] of [[250, 1.1], [400, 2.0]]) {
    const now = rollForTilt(m, A, { knots, tiltDeg, sent: sentNow }), before = rollForTilt(m, A, { knots, tiltDeg, sent: sentBefore });
    say(`${knots} kt: ${f2(now.steady)} degrees a second, the roll stick sent ${f3(now.stick * 100)}% (0.0.24, flown here: ${f2(before.steady)} with ${f3(before.stick * 100)}%; the lines: ${line} within 15%, ${f2(line * 0.85)} to ${f2(line * 1.15)}, and a third of what it was within 15%: it is ${f3(now.steady / before.steady)} of it)`);
    assert.ok(Math.abs(before.steady / BEFORE.degreeDps[knots] - 1) <= 0.05, `0.0.24 flown here is the line's "it was": ${before.steady} against ${BEFORE.degreeDps[knots]}`);
    assert.ok(Math.abs(now.steady / line - 1) <= 0.15, `${knots} kt: ${now.steady} degrees a second against ${line}`);
    assert.ok(Math.abs(now.steady / before.steady / (1 / 3) - 1) <= 0.15, `${knots} kt: ${now.steady / before.steady} of what it was`);
  }
});

test('f4c feel (a): "the pitch stick sent is the stick held, to the last digit, at every tilt"', () => {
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
  report.line(`f4c feel (a): the pitch stick sent is the stick held at each of ${tilts} tilts from 40 degrees forward to 40 back (${moved} of them outside the dead zone), whatever the roll tilt; half back tilt sends ${controlsFrom(pilot, { pitch: 0.5, roll: 0.5 }, A).pitch} and half right tilt ${controlsFrom(pilot, { pitch: 0.5, roll: 0.5 }, A).roll}`);
});

test('f4c feel (a): "the test pilot (0.3 s reaction, a hand unsteady by 1 degree) holding wings level for 30 s at 400 knots, and holding a 45 degree banked level turn for 30 s at 250 knots: the bank\'s rms error is half of 0.0.24\'s or less in each (0.0.24: 1.5 and 1.2 degrees)"', async () => {
  const m = await module();
  assert.deepEqual([PILOT.reactionSeconds, PILOT.handRmsDeg], [0.3, 1], 'the line\'s pilot');
  report.line(`f4c feel (a): the test pilot (tests/checkride/tilt-pilot.js: ${PILOT.reactionSeconds} s late, a hand that wanders ${PILOT.handRmsDeg} degree rms; ${PILOT.hands.length} hands, their mean), the bank over 30 s:`);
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

test('f4c feel (a), reported (no pass or fail): the tilt a 45 degrees a second roll takes at 400 knots; the coast after letting go from 10 degrees of tilt; hands off from a 30 degree bank after 10 s', async () => {
  const m = await module();
  report.line('f4c feel (a), reported: beside 0.0.24, flown here with the roll stick sent as held:');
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

// ==== (b) the trim follows the flaps ====

const WITHIN = 0.1, LANDING_STALL = 125;
/** A pitch stick as a pilot holds it: degrees of tilt, back positive, the way "10.6 back" was made; a stick of nothing is the phone level. */
const tiltText = (stick) => (Math.abs(stick) < 0.0005 ? `the phone level (${f2(stick * 100)}% of the stick)` : `${f1(Math.abs(tiltForPitchStick(stick)))} degrees ${stick > 0 ? 'back' : 'forward'} (${f1(Math.abs(stick) * 100)}% of the stick)`);
/**
 * 0.0.24's airplane, to fly beside this one: the same files with the rigging's trim (the flaps', and since 0.0.40 the
 * afterburner's) held at nothing in the control run,
 * and (since issue #63, 0.0.33) the afterburner's light: 0.0.24's afterburner came in at once, which is the light's
 * share of the way to go each step held at 1.
 */
let before024;
const before = () => (before024 ??= (async () => {
  const m = mount(await loadVariant('weh'), A), path = 'aircraft/simple/controls.xml', text = bytesOf(A, path).toString(), trim = /<function name="simple\/rigging-trim">[^]*?<\/function>/;
  assert.equal(text.split(trim).length, 2, 'the control run works out the rigging\'s trim once');
  m.writeFile(`/data/${path}`, text.replace(trim, '<function name="simple/rigging-trim"> <value> 0 </value> </function>'));
  const own = bytesOf(A, A.files[0]).toString(), light = /<fcs_function name="fcs\/afterburner-share">[^]*?<\/fcs_function>/;
  assert.equal(own.split(light).length, 2, 'the airplane\'s file has the afterburner\'s light once');
  m.writeFile(`/data/${A.files[0]}`, own.replace(light, '<fcs_function name="fcs/afterburner-share"> <function> <value> 1 </value> </function> </fcs_function>'));
  return m;
})());
const file = bytesOf(A, A.files[0]).toString();
const declared = (name) => Number(file.match(new RegExp(`<property value="([^"]+)"> ${name} </property>`))[1]);

test('f4c feel (b): the trim speeds are the airplane\'s own numbers; the shared control run adds the flaps\' trim to the stick, nothing with the flaps up, and the copilot writes nothing for it', async () => {
  const speeds = [declared('simple/trim-speed-kt'), declared('simple/trim-speed-half-flaps-kt'), declared('simple/trim-speed-landing-kt')];
  assert.ok(speeds[0] === 350 && speeds[1] > 195 && speeds[1] < 210 && speeds[2] > 148 && speeds[2] < 160, `the file declares ${speeds.join(', ')}`);
  assert.deepEqual(A.assists.trim.sets, [['fcs/pitch-trim-cmd-norm', 0]], 'the copilot still holds the pitch trim at zero');
  const m = await module(), read = [];
  for (const [flaps, gear] of [[0, false], [0.5, true], [1, true]]) {
    const flight = P.inTheAir(m, A, 3000, 250, { controls: { gear, flaps } });
    P.fly(flight, 1, () => ({ pitch: flight.trimmed.pitch }));
    read.push({ flaps, trim: flight.get('simple/rigging-trim'), speed: flight.get('simple/trim-speed-now-kt'), angle: flight.get('simple/trim-angle-now-rad') * 180 / Math.PI, clean: flight.get('simple/trim-angle-rad') * 180 / Math.PI, copilot: flight.get('fcs/pitch-trim-cmd-norm') });
    flight.dispose();
  }
  report.line(`f4c feel (b): the trim speeds declared: ${speeds[0]} kt clean, ${speeds[1]} with the flaps half down, ${speeds[2]} fully down (gliding at idle); read back from JSBSim: ${read.map((r) => `flaps ${r.flaps}: ${f1(r.speed)} kt, held at ${f2(r.angle)} degrees of angle of attack by ${f1(r.trim * 100)}% of the back stick`).join('; ')}; the copilot's pitch trim reads ${read.map((r) => r.copilot).join(', ')}`);
  assert.equal(read[0].trim, 0, 'flaps up: no trim at all, to the last digit');
  assert.equal(read[0].angle, read[0].clean, 'flaps up: the angle held is the trim angle');
  assert.deepEqual(read.map((r) => r.speed), speeds, 'the trim speed at each setting is the file\'s');
  assert.ok(read[1].trim > 0.1 && read[1].trim < 0.25 && read[2].trim > 0.3 && read[2].trim < 0.45 && read[2].trim > read[1].trim, 'more back stick the further down the flaps');
  assert.ok(read.every((r) => r.copilot === 0), 'the copilot\'s trim is zero');
});

test('f4c feel (b): "gear down and flaps Full, phone level: it settles between 135 and 165 knots (150 within 10%); gear down and flaps 1/2: between 180 and 220; clean: PR 3\'s line unchanged"', async () => {
  const m = await module(), old = await before();
  report.line('f4c feel (b): phone level. From level flight at 250 kt clean at 10,000 ft, the gear and flaps put down and the stick let go, for three minutes:');
  for (const [name, flaps, knots, low, high] of [['Full', 1, 150, 135, 165], ['1/2', 0.5, 200, 180, 220]]) {
    const told = [];
    for (const [which, mod] of [['now', m], ['0.0.24', old]]) {
      const level = P.inTheAir(mod, A, 10000, knots, { controls: { gear: true, flaps } }), power = level.trimmed.throttle;
      level.dispose();
      const down = P.handsOff(mod, A, { heightFt: 10000, knots: 250, seconds: 180, throttle: power, controls: { gear: true, flaps } }), settled = down.last(30), angle = P.stallAngle(P.inTheAir(mod, A, 10000, 250));
      told.push(`${which === 'now' ? '' : '0.0.24: '}over the last 30 s ${f1(settled.slow)} to ${f1(settled.fast)} kt, ${f0(settled.fpm)} ft/min (the throttle at ${f0(power * 100)}%, where level flight at ${knots} kt with them down has it); on the way ${f0(down.slow)} to ${f0(down.fast)} kt, the angle of attack up to ${f1(Math.max(...down.rows.map((r) => r.alpha)))} of the ${f1(angle)} it stalls at, ${f0(Math.max(...down.rows.map((r) => r.ft)) - 10000)} ft higher at most`);
      if (which === 'now') {
        assert.ok(down.end.ft > 1000, 'it did not reach the ground');
        assert.ok(settled.slow >= low && settled.fast <= high, `gear and flaps ${name}: it settles at ${settled.slow} to ${settled.fast} kt; the line: ${low} to ${high}`);
      }
    }
    say(`gear down and flaps ${name} (the line: ${low} to ${high} kt): ${told.join('; ')}`);
  }
  // Clean: PR 3's line, as tests/f4c.test.js flies it.
  const trim = A.assists.trim, minute = P.handsOff(m, A, { heightFt: trim.heightFt, knots: trim.knots, seconds: 60 }), was = P.handsOff(old, A, { heightFt: trim.heightFt, knots: trim.knots, seconds: 60 });
  say(`clean, phone level from ${trim.knots} kt for 60 s: ${f1(minute.slow)} to ${f1(minute.fast)} kt (PR 3's line: within 35 kt); 0.0.24: ${f1(was.slow)} to ${f1(was.fast)}; the two flights end ${minute.end.kt === was.end.kt && minute.end.ft === was.end.ft ? 'the same to the last digit' : `${Math.abs(minute.end.kt - was.end.kt)} kt apart`}`);
  assert.ok(minute.slow >= trim.knots - 35 && minute.fast <= trim.knots + 35, 'clean: within 35 kt for the whole minute');
  assert.ok(minute.end.kt === was.end.kt && minute.end.ft === was.end.ft, 'clean, the flaps\' trim changes nothing at all');
});

test('f4c feel (b): "on a 3 degree final with gear and full flaps, the phone left level holds 150 knots within 5" (the owner\'s line of 28 November 2026; it replaces "the back tilt needed is 2 degrees or less either side of phone level (it was 10.6 back)", not met as written by 0.03 of a degree: see the top of this file)', async () => {
  const m = await module(), final = P.onFinal(m, A, { knots: 150 }), was = P.onFinal(await before(), A, { knots: 150 });
  /** The back tilt a stick needs, degrees, with no rounding: a stick held forward needs no back tilt (its forward tilt is the negative of this). */
  const backTilt = (stick) => tiltForPitchStick(stick), tilt = backTilt(final.stick), wasTilt = backTilt(was.stick), hair = 0.1 / 23;
  report.line(`f4c feel (b): on a ${f1(final.slopeDeg)} degree final at ${f1(final.kt)} kt with gear and full flaps (${f0(-final.fpm)} ft/min down, the angle of attack ${f1(final.alpha)} of the ${f1(final.angle)} it stalls at, the throttle at ${f0(final.throttle * 100)}%): the stick needed is ${(Math.abs(final.stick) * 100).toFixed(3)}% ${final.stick > 0 ? 'back' : 'forward'}; the back tilt needed is ${final.stick > 0 ? `${tilt.toFixed(3)} degrees` : `none (the stick is a hair forward: ${(-tilt).toFixed(3)} degrees of forward tilt, where the dead zone ends at 2)`} (the line: 2 or less); 0.0.24: ${wasTilt.toFixed(3)} degrees back (${f1(was.stick * 100)}% of the stick), the throttle at ${f0(was.throttle * 100)}%`);
  assert.ok(Math.abs(final.kt - 150) < 0.5 && Math.abs(final.slopeDeg - 3) < 0.1, 'it is that final');
  assert.equal(wasTilt.toFixed(1), '10.6', '0.0.24 flown here is the line\'s "it was"');
  // The old line's measure, kept: no back tilt is needed. (Its other side is the 0.03 of a degree it missed by: the forward stick below reads as just over 2 degrees of forward tilt.)
  assert.ok(tilt <= 2, `the back tilt needed is ${tilt} degrees, with no rounding`);
  assert.ok(final.stick <= 0 && final.stick >= -hair, `the stick needed is nothing or a hair forward (a tenth of a degree's worth at most): ${final.stick}`);
  // The owner's line: the phone left level (a stick of nothing) and the throttle left where those hands had it, for 60 s.
  const { flight, throttle } = settledOnPath(m, A, { knots: 150, heightFt: 6000 }), rows = P.fly(flight, 60, (r) => ({ throttle, pitch: 0, roll: P.wingsLevel(r) })), last = rows.filter((r) => r.t >= rows.at(-1).t - 30);
  const vg = flight.value('velocities/vg-fps');
  flight.dispose();
  const slowest = Math.min(...last.map((r) => r.kt)), fastest = Math.max(...last.map((r) => r.kt));
  assert.ok(slowest >= 145 && fastest <= 155, `the phone left level holds 150 knots within 5: ${slowest} to ${fastest} kt over the last 30 s`);
  say(`the owner's line: the same final with the phone left level and the throttle where it was, 60 s: over the last 30 s ${f1(Math.min(...last.map((r) => r.kt)))} to ${f1(Math.max(...last.map((r) => r.kt)))} kt, coming down ${f0(-last.reduce((sum, r) => sum + r.fpm, 0) / last.length)} ft/min (${f1(Math.atan2(-rows.at(-1).fpm / 60, vg) * 180 / Math.PI)} degrees)`);
});

test('f4c feel (b): "the takeoff as Wings\' pilot flies it, unchanged: ... the liftoff speed and nose attitude are within 1 knot and 0.5 degree of 0.0.24\'s (177.9 knots, 10.3 degrees)"', async () => {
  const t = P.takeoff(await module(), A, P.wingsTakeoffPilot, { flaps: 0.5 }), was = P.takeoff(await before(), A, P.wingsTakeoffPilot, { flaps: 0.5 });
  const tell = (x) => `the nosewheel off at ${f1(x.nose.kt)} kt, airborne at ${f1(x.off.kt)} kt after ${f0(x.off.rollFt)} ft with the nose ${f1(x.off.pitch)} degrees up; 5 s later ${f0(x.after(5).kt)} kt, climbing ${f0(x.after(5).fpm)} ft/min, the nose ${f1(x.after(5).pitch)} up${x.touched.length ? `; touched: ${x.touched.join(', ')}` : '; nothing but wheels touched'}`;
  report.line(`f4c feel (b): the takeoff as Wings' pilot flies it (1/2 flaps, full afterburner, full back tilt from 80 kt, then the nose held 10 degrees up): ${tell(t)}`);
  say(`0.0.24, flown here: ${tell(was)}; the line: the liftoff within 1 kt and 0.5 degree of 177.9 kt and 10.3 degrees`);
  assert.ok(Math.abs(was.off.kt - 177.9) < 0.05 && Math.abs(was.off.pitch - 10.3) < 0.05, '0.0.24 flown here is the line\'s figures');
  assert.ok(Math.abs(t.off.kt - 177.9) <= 1, `airborne at ${t.off.kt} kt`);
  assert.ok(Math.abs(t.off.pitch - 10.3) <= 0.5, `the nose ${t.off.pitch} degrees up`);
  assert.ok(Math.abs(t.nose.kt / 150 - 1) <= WITHIN && t.touched.length === 0 && t.after(5).fpm > 0 && t.after(5).alpha < t.angle, 'PR 3\'s rotation line');
});

test('f4c feel (b): "both stalls with gear and full flaps (a knot a second descending, and held level) still within 10% of 125, and it is flying again within 5 s of letting go, upright"', async () => {
  const m = await module(), old = await before(), how = { fromKt: 170, heightFt: 6000, gear: true, flaps: 1 };
  const s = P.stallSpeed(m, A, how), level = P.levelStall(m, A, how), held = P.powerOffStall(m, A, { fromKt: 170, gear: true, flaps: 1 });
  const s0 = P.stallSpeed(old, A, how), level0 = P.levelStall(old, A, how), held0 = P.powerOffStall(old, A, { fromKt: 170, gear: true, flaps: 1 });
  report.line(`f4c feel (b): the stalls with gear and full flaps (the line: within 10% of ${LANDING_STALL} kt, ${f1(LANDING_STALL * (1 - WITHIN))} to ${f1(LANDING_STALL * (1 + WITHIN))}):`);
  say(`slowing a knot a second at idle, descending: stalled at ${f1(s.kt)} kt (0.0.24: ${f1(s0.kt)}); at idle holding its height: ${f1(level.at.kt)} kt (0.0.24: ${f1(level0.at.kt)}), level within ${f0(Math.max(level.high - 6000, 6000 - level.low))} ft`);
  say(`full back tilt at ${f1(held.fullBackAt.kt)} kt, held 5 s: ${held.held.stalledAtTheEnd ? 'stalled at the end' : 'not stalled at the end'}, the angle of attack ${f0(held.held.alpha[0])} to ${f0(held.held.alpha[1])} degrees; let go: flying again after ${f2(held.after.flying)} s, ${held.after.uprightThen ? 'upright then' : 'not upright then'}, ${f0(held.after.lostFt)} ft lost, the nose down to ${f0(held.after.lowestNose)} (0.0.24: ${f2(held0.after.flying)} s, ${f0(held0.after.lostFt)} ft, the nose down to ${f0(held0.after.lowestNose)})`);
  assert.ok(Math.abs(s.kt / LANDING_STALL - 1) <= WITHIN, `a knot a second: ${s.kt} kt`);
  assert.ok(Math.abs(level.at.kt / LANDING_STALL - 1) <= WITHIN && level.high - 6000 <= 200 && 6000 - level.low <= 200, `held level: ${level.at.kt} kt`);
  assert.ok(held.held.stalledAtTheEnd, 'full back tilt held 5 s: stalled');
  assert.ok(held.after.flying !== null && held.after.flying <= 5 && held.after.uprightThen, `let go: flying again after ${held.after.flying} s, upright ${held.after.uprightThen}`);
});

test('f4c feel (b), reported (no pass or fail), beside 0.0.24\'s: after liftoff with the phone let go level and the flaps left at 1/2; the forward tilt that holds 250 knots on 1/2 flaps; full flaps put down at 250 knots with the tilt held; the tilt that holds 200 knots with full flaps; a go-around with the tilt held; the test pilot\'s path error on final', async () => {
  const m = await module(), old = await before(), both = (f) => [f(m), f(old)];
  report.line('f4c feel (b), reported: each beside 0.0.24, flown here (the same airplane without the flaps\' trim):');
  // After liftoff: Wings' pilot to 3 s after the wheels leave, then the phone level for 10 s more; gear up, flaps left at 1/2, full afterburner.
  const letGo = both((mod) => {
    const flight = Flight.start(mod, A, { controls: { flaps: 0.5 } });
    let off = null;
    const rows = P.fly(flight, 60, (r) => {
      if (!r.onWheels && off === null) off = r.t;
      if (off !== null && r.t > off + 13) return false;
      return { throttle: 1, brake: false, flaps: 0.5, gear: off === null, pitch: off !== null && r.t > off + 3 ? 0 : P.wingsTakeoffPilot(r), roll: 0 };
    });
    flight.dispose();
    const at = (s) => rows.find((r) => r.t >= off + s) ?? rows.at(-1);
    return `the nose ${f1(at(3).pitch)} degrees up as it is let go, then ${f1(at(5).pitch)}, ${f1(at(8).pitch)} and ${f1(at(13).pitch)} at 5, 8 and 13 s after the liftoff; ${f0(at(13).kt)} kt and ${f0(at(13).agl)} ft then; the angle of attack ${f1(Math.max(...rows.filter((r) => r.t > off + 3).map((r) => r.alpha)))} at most`;
  });
  say(`after liftoff, the phone let go level 3 s on, the flaps left at 1/2, the gear up, full afterburner: ${letGo[0]}; 0.0.24: ${letGo[1]}`);
  // The tilt that holds level flight.
  const holds = (mod, knots, gear, flaps) => { const flight = P.inTheAir(mod, A, 1500, knots, { controls: { gear, flaps } }), stick = flight.trimmed.pitch; flight.dispose(); return tiltText(stick); };
  say(`level at 250 kt on 1/2 flaps, gear up: ${holds(m, 250, false, 0.5)}; 0.0.24: ${holds(old, 250, false, 0.5)}`);
  say(`level at 200 kt with gear and full flaps: ${holds(m, 200, true, 1)}; 0.0.24: ${holds(old, 200, true, 1)}`);
  say(`level at 250 kt with gear and full flaps: ${holds(m, 250, true, 1)}; 0.0.24: ${holds(old, 250, true, 1)}`);
  // Flaps put down with the tilt held where level flight had it, the throttle too: what the next 12 s and the next minute do.
  const flapsDown = (mod, knots, from, to) => {
    const flight = P.inTheAir(mod, A, 1500, knots, { controls: { gear: true, flaps: from } }), level = P.levelPilot(1500, flight.trimmed.pitch), power = flight.trimmed.throttle, angle = P.stallAngle(flight);
    P.fly(flight, 4, (r) => ({ throttle: power, pitch: level(r), roll: 0 }));
    const stick = flight.controls.pitch, r0 = P.seen(flight), rows = P.fly(flight, 60, (r) => ({ throttle: power, pitch: stick, flaps: to, roll: P.wingsLevel(r) })), first = rows.filter((r) => r.t <= r0.t + 12);
    flight.dispose();
    const slowest = rows.reduce((a, r) => (r.kt < a.kt ? r : a));
    return `12 s later ${f0(first.at(-1).ft - r0.ft)} ft higher, the nose ${f0(first.at(-1).pitch - r0.pitch)} degrees higher, ${f2(Math.max(...first.map((r) => r.g)))} g at most, ${f0(first.at(-1).kt)} kt; over the minute after, ${f0(Math.max(...rows.map((r) => r.ft)) - r0.ft)} ft higher at most, the slowest ${f0(slowest.kt)} kt, the angle of attack up to ${f0(Math.max(...rows.map((r) => r.alpha)))} of the ${f0(angle)} it stalls at`;
  };
  say(`full flaps put down from up at 250 kt, gear down, the tilt held (${holds(m, 250, true, 0)}): ${flapsDown(m, 250, 0, 1)}; 0.0.24: ${flapsDown(old, 250, 0, 1)}`);
  say(`the flaps to 1/2 from up at 250 kt the same way: ${flapsDown(m, 250, 0, 0.5)}; 0.0.24: ${flapsDown(old, 250, 0, 0.5)}`);
  say(`the flaps to Full from 1/2 at 200 kt the same way: ${flapsDown(m, 200, 0.5, 1)}; 0.0.24: ${flapsDown(old, 200, 0.5, 1)}`);
  // A go-around from a 3 degree final at 150 kt: full afterburner, gear up, the flaps from Full to 1/2, the tilt held where it was.
  const goAround = both((mod) => {
    const { flight, stick } = settledOnPath(mod, A, { knots: 150, heightFt: 1500, seconds: 40 }), r0 = P.seen(flight), angle = P.stallAngle(flight);
    const rows = P.fly(flight, 12, (r) => ({ throttle: 1, gear: false, flaps: 0.5, pitch: stick, roll: P.wingsLevel(r) }));
    flight.dispose();
    const at = (s) => rows.find((r) => r.t >= r0.t + s) ?? rows.at(-1);
    return `the tilt held at ${tiltText(stick)}: the nose ${f1(r0.pitch)} degrees up, then ${f1(at(3).pitch)}, ${f1(at(6).pitch)} and ${f1(at(12).pitch)} at 3, 6 and 12 s; ${f0(at(12).ft - r0.ft)} ft higher and ${f0(at(12).kt)} kt then; the lowest ${f0(Math.min(...rows.map((r) => r.ft)) - r0.ft)} ft; the angle of attack ${f1(Math.max(...rows.map((r) => r.alpha)))} of ${f1(angle)} at most`;
  });
  say(`a go-around from a 3 degree final at 150 kt (full afterburner, gear up, flaps from Full to 1/2): ${goAround[0]}; 0.0.24: ${goAround[1]}`);
  // The test pilot on final.
  const onFinal = both((mod) => { const r = flyFinal(mod, A, { knots: 150 }); return `the path's angle ${f2(r.pathRms)} degrees rms off, ${f0(r.highRms)} ft rms off the line, ${f0(r.slowest)} to ${f0(r.fastest)} kt, the angle of attack ${f1(r.alphaLow)} to ${f1(r.alphaHigh)}, holding ${f1(r.heldTiltDeg)} degrees of tilt`; });
  say(`the test pilot (${PILOT.reactionSeconds} s late, a hand that wanders ${PILOT.handRmsDeg} degree rms) on a 3 degree final at 150 kt for 35 s, the power left alone: ${onFinal[0]}; 0.0.24: ${onFinal[1]}`);
});
