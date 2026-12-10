// The Advanced trim switch, changed in flight: milestone 5, feel round 1 (docs/milestones/5.md, "Feel round 1"; the
// owner, 10 December 2026, after a screen recording of 0.0.52: "the Advanced trim switch should change the trim
// right away in flight, not wait for the next Restart"). To 0.0.52 the switch was read when a flight started, and a
// flight kept the trim it started with (milestone 4.5, section 6: a choice of Claude Code's, "for him to overrule
// in a feel round").
//
// The rule is in src/sim/assists.js ("The copilot's trim", "The switch"): turned on, the copilot takes the trim from
// where the configuration has it, so nothing moves; turned off, the configuration's trim counts again at once. The
// switch is an input of the flight at every step (src/sim/game.js, switchTrim), so a change is on the tape.
//
// This file holds the round's "done" lines. Each was written in the plan before anything was flown and is not
// changed after a result; each test is named for its line, in the line's words. Lines 8 (the circuit) and 12 (the
// app) are elsewhere: tests/f4c-copilot-trim.test.js, and the Chromium run (tests/browser/app.chromium.mjs, part 18).
//
// How the lines are flown: as tests/f4c-copilot-trim.test.js flies its own. "Level" is the checkride's level pilot
// with his hands through the tilt (tests/checkride/tilt-pilot.js); "the tilt held" is the lean that holds the stick
// sent; "a twin" is a second flight started the same and flown by the same pilot, its switch left alone; "the speed
// the phone level would hold" is what the flight says beside its state (Flight.trim).
//   "over the next second"   every step of the second after the switch is changed.
//   "his trim does not move"   the same number in the flight's input at every step.
//   "trimmed there with the Trim button"   level for 10 s, the button held half a second, let go at neutral, 3 s
//                     with the phone level.
//   "a burner takeoff"   full afterburner, full back tilt from 80 knots: the nosewheel's first step off above 30
//                     knots, and the first step from which no wheel touches for a second.
//   "the tape" (line 10)   a burner takeoff from the brakes' release on Simple Trim, the nose held 10 degrees up, the
//                     gear and flaps coming up; 20 s after liftoff the throttle to MIL and the height held; at 30 s
//                     the switch is turned on, and the copilot trims; at 60 s the Trim button is held 2 s as the phone
//                     is brought level; 5 s with the phone level; at 67 s the switch is turned off, and the height is
//                     held 8 s more. (A flight started in the air has no tape: JSBSim's own trim is not on it.)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { BUILDS, homeOf as pageHomeOf } from '../src/fdm.js';
import { C172X } from '../src/sim/aircraft/c172x.js';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { P51D } from '../src/sim/aircraft/p51d.js';
import { assistWrites } from '../src/sim/assists.js';
import { buildPack } from '../src/sim/files.js';
import { flightRun } from '../src/sim/flight-run.js';
import { DT, Flight } from '../src/sim/game.js';
import { WorkerClient, createHandler } from '../src/sim/worker-handler.js';
import { bitEqual, classB, fmt } from '../jsbsim/tests/lib/compare.js';
import { Report } from '../jsbsim/tests/lib/harness.js';
import { VARIANTS } from '../jsbsim/tests/lib/node.js';
import { bytesOf, moduleWith } from './checkride/files.js';
import * as P from './checkride/simple-pilot.js';
import { JUDGED, flyNative, flyWasm } from './checkride/tape.js';
import { nosePilot, throughTheTilt, tiltForPitchStick, wantedFor } from './checkride/tilt-pilot.js';
import { madeUpTimer } from './made-up-timer.js';

const A = F4C, MIL = A.mil;
const f0 = (x) => x.toFixed(0), f1 = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2), f3 = (x) => x.toFixed(3);
const TRIM = A.assists.copilotTrim.to, ON = A.assists.copilotTrim.on, STICK = A.assists.copilotTrim.stick;

const report = new Report('trim-switch');
test.after(() => report.save());
const say = (line) => report.line(`  ${line}`);
const loaded = {};
const module = (variant = 'weh', aircraft = A) => (loaded[`${variant} ${aircraft.model}`] ??= moduleWith(aircraft, variant));
const inputOf = (flight, name) => flight.inputs[flight.inputNames.indexOf(name)];

/**
 * Flies for `seconds`: before every step `pilot(r, t)` sees the flight and gives controls, or nothing. Each row is
 * what the pilot saw, and after the step: the g, the elevator (degrees), the tilt that holds the stick sent (degrees,
 * back positive), the copilot's trim as written, and what the flight says of it.
 */
function fly(flight, seconds, pilot = () => null) {
  const rows = [];
  for (let k = 0; k < Math.round(seconds / DT); k++) {
    const r = P.seen(flight), controls = pilot(r, k * DT);
    if (controls) flight.fly(controls);
    assert.equal(flight.step(1), 0, `JSBSim stopped: ${flight.fdm.lastError()}`);
    assert.equal(flight.ended, null, 'the flight goes on');
    const after = P.seen(flight);
    rows.push({ ...r, g: after.g, elevator: after.elevator, pitchAfter: after.pitch, tilt: tiltForPitchStick(flight.controls.pitch), trim: inputOf(flight, TRIM), on: inputOf(flight, ON), says: flight.trim });
  }
  return rows;
}
/** The level pilot's hands through the tilt, from the stick `stick`, the wings held level. */
const levelHands = (heightFt, stick) => { const level = P.levelPilot(heightFt, wantedFor(stick)); return (r) => ({ pitch: throughTheTilt(level(r)), roll: P.wingsLevel(r) }); };
const most = (rows, f) => Math.max(...rows.map(f)), mean = (rows, f) => rows.reduce((sum, r) => sum + f(r), 0) / rows.length;
/** The most the elevator (degrees) and the g differ between two flights' rows, step for step. */
const apart = (a, b) => ({ elevator: most(a, (r, i) => Math.abs(r.elevator - b[i].elevator)), g: most(a, (r, i) => Math.abs(r.g - b[i].g)) });
/** From when the tilt held is under `deg` to stay, seconds from the rows' start; Infinity if never. */
const underToStay = (rows, deg) => { const last = rows.findLastIndex((r) => Math.abs(r.tilt) >= deg); return last === rows.length - 1 ? Infinity : (last + 1) * DT; };

/**
 * A flight and its twin, started in the air on Simple Trim and flown level for `settle` seconds: each with its own
 * level pilot. Returns [{ flight, hands }, the twin's].
 */
function twins(m, aircraft, heightFt, knots, options = {}, settle = 5) {
  return [0, 1].map(() => {
    const flight = P.inTheAir(m, aircraft, heightFt, knots, options), hands = levelHands(heightFt, flight.trimmed.pitch);
    fly(flight, settle, hands);
    return { flight, hands };
  });
}

test('trim switch: "Simple to Advanced, nothing moves. Level at 500 knots and 5,000 ft clean, and at 160 knots with gear and full flaps, on Simple Trim. The switch is turned on. Over the next second the elevator is within 0.05° of the twin\'s and the g within 0.02. The speed the phone level would hold reads Simple Trim\'s for that configuration within 5 knots (350; 154)." and "Then he trims. At 500 knots, from the switch: the tilt held is under 4° within 12 s and inside 2.5° within 20 s."', async () => {
  const m = await module();
  for (const [name, heightFt, knots, options, holds] of [['500 kt clean', 5000, 500, {}, 350], ['160 kt, gear and full flaps', 2000, 160, { controls: { gear: true, flaps: 1 } }, 154]]) {
    const [his, twin] = twins(m, A, heightFt, knots, options);
    const before = fly(his.flight, DT, his.hands)[0];
    fly(twin.flight, DT, twin.hands);
    assert.ok(his.flight.copilotTrim === false && his.flight.trim === null && before.on === 0 && before.trim === 0, 'on Simple Trim: the switch and his trim are written as nothing');
    const rigging = his.flight.get('simple/rigging-trim');
    assert.equal(his.flight.switchTrim(true), true, 'the flight says it flies Advanced Trim');
    const said = his.flight.trim;
    assert.ok(said && said.has === false && said.trimming === 0 && said.can === true, `at once: ${JSON.stringify(said)}`);
    assert.equal(inputOf(his.flight, TRIM), rigging, 'his trim is the configuration\'s, as the control run had it');
    assert.equal(inputOf(his.flight, ON), 1);
    const [after, beside] = [fly(his.flight, 25, his.hands), fly(twin.flight, 25, twin.hands)], second = Math.round(1 / DT), d = apart(after.slice(0, second), beside.slice(0, second));
    assert.equal(his.flight.get(ON), 1, 'JSBSim has the switch');
    say(`${name}: the tilt held ${f2(before.tilt)} degrees; switched on, his trim ${f3(rigging)} (the configuration's), the phone level would hold ${f1(said.knots)} kt (the line: ${holds} within 5); over the next second the elevator is within ${d.elevator.toExponential(1)} degrees of the twin's and the g within ${d.g.toExponential(1)} (the lines: 0.05 and 0.02)`);
    assert.ok(d.elevator <= 0.05 && d.g <= 0.02, `the elevator ${d.elevator} degrees from the twin's, the g ${d.g}`);
    assert.ok(Math.abs(said.knots - holds) <= 5, `the phone level would hold ${said.knots} kt`);
    if (knots === 500) {
      const [four, inside] = [underToStay(after, 4), underToStay(after, 2.5)];
      say(`  then he trims: the tilt held is under 4 degrees from ${f1(four)} s after the switch and inside 2.5 from ${f1(inside)} s (the lines: 12 and 20); at 25 s it is ${f2(after.at(-1).tilt)} degrees and the phone level would hold ${f0(after.at(-1).says.knots)} kt; the twin still holds ${f2(beside.at(-1).tilt)}`);
      assert.ok(four <= 12, `under 4 degrees from ${four} s`);
      assert.ok(inside <= 20, `inside 2.5 degrees from ${inside} s`);
      assert.ok(Math.abs(beside.at(-1).tilt - before.tilt) < 0.5, 'the twin, on Simple Trim, holds what it held');
    }
    his.flight.dispose(); twin.flight.dispose();
  }
});

test('trim switch: "The afterburner\'s trim is taken, then left. Level at 500 knots clean, the throttle to full; 6 s later the switch is turned on: the speed the phone level would hold reads 450 knots within 10. The afterburner is then cancelled: over the next second his trim does not move."', async () => {
  const [{ flight, hands }] = twins(await module(), A, 5000, 500);
  fly(flight, 6, (r) => ({ ...hands(r), throttle: 1 }));
  flight.switchTrim(true);
  const said = flight.trim, trim = inputOf(flight, TRIM);
  const rows = fly(flight, 1, (r) => ({ ...hands(r), throttle: MIL }));
  const rise = flight.get('fcs/trim-speed-rise-kt');
  say(`in full afterburner at ${f0(rows[0].kt)} kt, switched on: the phone level would hold ${f1(said.knots)} kt (the line: 450 within 10); the afterburner cancelled, over the next second his trim is ${rows.every((r) => r.trim === trim) ? 'the same number at every step' : 'NOT the same'} (${f3(trim)}), while the configuration's rise falls to ${f1(rise)} kt`);
  assert.ok(Math.abs(said.knots - 450) <= 10, `the phone level would hold ${said.knots} kt`);
  assert.ok(rows.every((r) => r.trim === trim), 'his trim does not move');
  assert.ok(rise < 50, 'the configuration\'s own trim did move: the afterburner\'s rise is going');
  assert.ok(Math.abs(rows.at(-1).says.knots - 450) <= 10, 'and the phone level still holds what he took');
  flight.dispose();
});

/** Level at 600 knots and 5,000 ft on Advanced Trim, trimmed there with the Trim button. Returns the flight and the pilot's hands. */
function trimmedAt600(m) {
  const flight = P.inTheAir(m, A, 5000, 600, { copilotTrim: true }), hands = levelHands(5000, flight.trimmed.pitch);
  fly(flight, 10, hands);
  fly(flight, 0.5, (r) => ({ trim: true, roll: P.wingsLevel(r) }));
  fly(flight, 3, (r) => ({ trim: false, pitch: 0, roll: P.wingsLevel(r) }));
  return flight;
}

test('trim switch: "Advanced to Simple, at once. Level at 600 knots, trimmed there with the Trim button. The switch is turned off. From the next step the control run\'s switch reads nothing, the trim that counts is the configuration\'s, and the flight says nothing of the copilot\'s trim. The Trim button held then does nothing: a stick moved while it is held still moves the elevator." and "And it is Simple Trim from there. The same flight held level for 15 s more: over the last 5 s the tilt held is within 1° of what a flight on Simple Trim all along holds level at 600 knots."', async () => {
  const m = await module(), flight = trimmedAt600(m), held = flight.trim, was = P.seen(flight);
  assert.ok(held && Math.abs(held.knots - was.kt) < 25 && Math.abs(was.g - 1) < 0.1, `trimmed: the phone level holds ${held?.knots} kt at ${was.kt} kt, ${was.g} g`);
  assert.equal(flight.switchTrim(false), false, 'the flight says it does not fly Advanced Trim');
  assert.equal(flight.trim, null, 'and says nothing of the copilot\'s trim, at once');
  const first = fly(flight, DT, (r) => ({ pitch: 0, roll: P.wingsLevel(r) }))[0];
  const counts = flight.get('simple/trim'), rigging = flight.get('simple/rigging-trim');
  assert.ok(first.on === 0 && first.trim === 0 && flight.get(ON) === 0, 'from the next step the switch reads nothing, and his trim is written as nothing');
  assert.equal(counts, rigging, 'the trim that counts is the configuration\'s');
  assert.equal(first.says, null);
  // The Trim button, held: nothing. The stick moved while it is held still moves the elevator.
  const before = P.seen(flight).elevator;
  const pressed = fly(flight, 0.5, (r, t) => ({ trim: true, pitch: t < 0.25 ? 0 : -0.1, roll: P.wingsLevel(r) }));
  assert.ok(pressed.every((r) => r.says === null && r.on === 0), 'the flight says nothing, and the switch stays off');
  assert.equal(inputOf(flight, STICK), (A.controls.pitch.sign ?? 1) * -0.1, 'the pitch stick is sent as it is');
  const moved = Math.abs(pressed.at(-1).elevator - before);
  assert.ok(moved > 0.2, `the elevator moved ${moved} degrees with the stick`);
  say(`trimmed at ${f0(was.kt)} kt (the phone level held ${f0(held.knots)}); switched off: at the next step the switch reads ${first.on}, the trim that counts ${f3(counts)} is the configuration's ${f3(rigging)}, the flight says ${first.says}; the Trim button held and the stick moved a tenth forward: the elevator moves ${f2(moved)} degrees`);
  // Simple Trim from there: held level beside a flight on Simple Trim all along.
  const level = levelHands(5000, 0), rows = fly(flight, 15, (r) => ({ trim: false, ...level(r) }));
  const simple = P.inTheAir(m, A, 5000, 600), hands = levelHands(5000, simple.trimmed.pitch), beside = fly(simple, 15, hands);
  const last = (all) => mean(all.slice(-Math.round(5 / DT)), (r) => r.tilt), [tilt, theirs] = [last(rows), last(beside)];
  say(`held level 15 s more: over the last 5 s the tilt held is ${f2(tilt)} degrees at ${f0(rows.at(-1).kt)} kt; a flight on Simple Trim all along holds ${f2(theirs)} at ${f0(beside.at(-1).kt)} kt (the line: within 1)`);
  assert.ok(Math.abs(tilt - theirs) <= 1, `${tilt} degrees against ${theirs}`);
  flight.dispose(); simple.dispose();
});

test('trim switch: "On and off again. At 500 knots clean, on for 1 s and off again: over the 2 s after the first change the elevator is within 0.05° of the twin\'s and the g within 0.02."', async () => {
  const [his, twin] = twins(await module(), A, 5000, 500);
  his.flight.switchTrim(true);
  const on = fly(his.flight, 1, his.hands);
  his.flight.switchTrim(false);
  const rows = [...on, ...fly(his.flight, 1, his.hands)], beside = fly(twin.flight, 2, twin.hands), d = apart(rows, beside);
  say(`at 500 kt clean, on for 1 s and off again: over the 2 s the elevator is within ${d.elevator.toExponential(1)} degrees of the twin's and the g within ${d.g.toExponential(1)} (the lines: 0.05 and 0.02)`);
  assert.ok(on.every((r) => r.on === 1 && r.says) && rows.slice(on.length).every((r) => r.on === 0 && r.says === null), 'on for the first second, off for the second');
  assert.ok(d.elevator <= 0.05 && d.g <= 0.02, `the elevator ${d.elevator} degrees from the twin's, the g ${d.g}`);
  his.flight.dispose(); twin.flight.dispose();
});

/** A burner takeoff from a parked flight: full afterburner, full back tilt from 80 knots. Returns where the nosewheel left and where it flew off. */
function burnerRoll(flight) {
  let clear = 0, first = null, off = null, nose = null;
  for (let k = 0; k < 120 / DT && !off; k++) {
    const r = P.seen(flight);
    if (!nose && r.kt > 30 && !r.touching.includes('nose wheel')) nose = r;
    clear = r.onWheels ? 0 : clear + 1;
    if (clear === 1) first = r;
    if (clear >= 1 / DT) off = first;
    flight.fly({ throttle: 1, brake: false, pitch: r.kt > 80 ? 1 : 0, roll: 0 });
    assert.equal(flight.step(1), 0);
  }
  return { nose, off };
}

test('trim switch: "On the ground. Parked on Simple Trim, the switch turned on: the phone level would hold 200 knots within 5 (takeoff trim), and the Trim button does nothing. A burner takeoff from there, full back tilt from 80 knots: the nosewheel comes off and it lifts off within 1 knot of a flight started with Advanced Trim."', async () => {
  const m = await module(), flight = Flight.start(m, A), started = Flight.start(m, A, { copilotTrim: true });
  assert.equal(flight.trim, null);
  flight.switchTrim(true);
  const parked = fly(flight, 1, () => ({ trim: true })).at(-1);
  assert.ok(parked.says.has === false && parked.says.can === false && parked.says.trimming === 0, `the Trim button, held on the runway: ${JSON.stringify(parked.says)}`);
  assert.ok(Math.abs(parked.says.knots - 200) <= 5, `the phone level would hold ${parked.says.knots} kt`);
  assert.equal(parked.trim, fly(started, 1).at(-1).trim, 'the same trim, to the last digit, as a flight started with Advanced Trim');
  flight.fly({ trim: false });
  const [his, theirs] = [burnerRoll(flight), burnerRoll(started)];
  say(`parked on Simple Trim, switched on: the phone level would hold ${f1(parked.says.knots)} kt (the line: 200 within 5), and the Trim button held does nothing; the burner takeoff: the nosewheel off at ${f2(his.nose.kt)} kt and airborne at ${f2(his.off.kt)}; started with Advanced Trim, ${f2(theirs.nose.kt)} and ${f2(theirs.off.kt)} (the line: within 1 kt)`);
  assert.ok(Math.abs(his.nose.kt - theirs.nose.kt) <= 1 && Math.abs(his.off.kt - theirs.off.kt) <= 1);
  flight.dispose(); started.dispose();
});

test('trim switch: "Untouched is unchanged." in the regular tests: on an airplane whose copilot can trim the switch and his trim are inputs at every step, written as nothing with the switch off; the airplanes without the setting have the inputs they had', async () => {
  for (const aircraft of [F4C, P51D]) {
    const { on, to } = aircraft.assists.copilotTrim;
    assert.ok(assistWrites(aircraft.assists).includes(on) && assistWrites(aircraft.assists).includes(to), `${aircraft.model}: both are the copilot's to write`);
    const flight = Flight.start(await module('weh', aircraft), aircraft);
    assert.ok(flight.inputNames.includes(on) && flight.inputNames.includes(to));
    for (let k = 0; k < 240; k++) {
      flight.fly({ throttle: 1, brake: false, trim: k > 120 });
      assert.equal(flight.step(1), 0);
      assert.ok(inputOf(flight, on) === 0 && inputOf(flight, to) === 0 && flight.get(on) === 0 && flight.get(to) === 0 && flight.trim === null && flight.copilotTrim === false, `${aircraft.model}, step ${k}: both nothing`);
    }
    assert.ok(!flight.startSets.some(([name]) => name === on || name === to), 'and neither is set at the start');
    flight.dispose();
  }
  const cessna = Flight.start(await module('weh', C172X), C172X, { copilotTrim: true });
  assert.ok(!cessna.inputNames.includes(ON) && !cessna.inputNames.includes(TRIM) && cessna.switchTrim(true) === false && cessna.trim === null, 'the Cessna has neither, and told to switch it does not');
  cessna.dispose();
  say('the F-4C and the P-51D: the switch and the copilot\'s trim are inputs, written as 0 at every step of a flight on Simple Trim, the Trim button held or not; the Cessna has neither, and told to switch does not');
});

/** The tape of line 10 (the header). With `again`, the switch as it is is told to the flight again before every step, and every step's controls twice. */
function switchedFlight(m, again = false) {
  const flight = Flight.start(m, A, { record: true }), hold = nosePilot(10), seen = { off: null, on: 0, has: 0, trims: new Set(), switched: [] };
  let level = null, last = 0, t0 = null, from = null, back = null;
  for (let k = 0; k < 200 / DT; k++) {
    const r = P.seen(flight);
    if (seen.off === null && !r.onWheels && r.agl > 20) seen.off = r.t;
    const since = seen.off === null ? -1 : r.t - seen.off;
    if (since >= 75) break;
    const want = since >= 30 && since < 67;
    if (want !== flight.copilotTrim) { flight.switchTrim(want); seen.switched.push({ on: want, kt: r.kt, ft: r.ft, tilt: tiltForPitchStick(last) }); }
    if (again) flight.switchTrim(want);
    let controls;
    if (since < 20) controls = { throttle: 1, brake: false, gear: since < 3, flaps: since >= 0 && r.kt >= 220 ? 0 : 0.5, pitch: r.onWheels ? (r.kt > 80 ? 1 : 0) : throughTheTilt(hold(r)), roll: r.onWheels ? 0 : P.wingsLevel(r) };
    else if (since < 60) { level ??= P.levelPilot(r.ft, wantedFor(last)); controls = { throttle: MIL, gear: false, flaps: 0, pitch: throughTheTilt(level(r)), roll: P.wingsLevel(r) }; }
    else if (since < 62) { t0 ??= r.t; from ??= last; controls = { trim: true, pitch: from * (1 - Math.min(1, (r.t - t0 + DT) / 1.5)), roll: P.wingsLevel(r) }; }
    else if (since < 67) controls = { trim: false, pitch: 0, roll: P.wingsLevel(r) };
    else { back ??= P.levelPilot(r.ft, wantedFor(0)); controls = { pitch: throughTheTilt(back(r)), roll: P.wingsLevel(r) }; }
    for (let i = 0; i < (again ? 2 : 1); i++) flight.fly(controls);
    last = flight.controls.pitch;
    assert.equal(flight.step(1), 0);
    if (inputOf(flight, ON) === 1) { seen.on++; seen.trims.add(inputOf(flight, TRIM)); }
    if (flight.trim?.has) seen.has++;
  }
  const end = P.seen(flight), tape = flight.tape();
  flight.dispose();
  return { tape, end, ...seen };
}
const inputsOf = (tape) => ({ columns: tape.ins, rows: tape.steps, data: tape.inputs });
/** Two tapes are the same flight: the same inputs' names, the same start, the same inputs and states at every step, bit for bit. */
function sameTape(a, b, what) {
  assert.deepEqual(b.ins, a.ins, `${what}: the same inputs`);
  assert.deepEqual(b.sets, a.sets, `${what}: the same start`);
  assert.equal(b.steps, a.steps, `${what}: the same length`);
  assert.ok(bitEqual(inputsOf(a), inputsOf(b)).equal, `${what}: the same inputs at every step, bit for bit`);
  assert.ok(bitEqual(a.states, b.states).equal, `${what}: the same flight, bit for bit`);
}

test('trim switch: "Told twice changes nothing. The same switch sent again at every step is the same tape, bit for bit." and "On the tape. A flight that is switched on in the air, trimmed with the button, and switched off again, recorded: both builds record the same flight bit for bit, and GitHub\'s native replay matches it by milestone 1\'s lines."', async () => {
  const flown = {};
  for (const variant of VARIANTS) flown[variant] = switchedFlight(await module(variant));
  const { tape, end, on, has, trims, switched } = flown.weh;
  report.line(`trim switch: a ${tape.steps}-step tape from the brakes' release on Simple Trim: ${switched.map((s) => `switched ${s.on ? 'on' : 'off'} at ${f0(s.kt)} kt and ${f0(s.ft)} ft with ${f1(s.tilt)} degrees of tilt held`).join(', ')}; on for ${on} steps, his trim through ${trims.size} values, the Trim button taken for ${has} steps; it ends at ${f0(end.kt)} kt and ${f0(end.ft)} ft`);
  assert.deepEqual(switched.map((s) => s.on), [true, false], 'switched on, then off');
  assert.ok(on > 4000 && trims.size > 500 && has > 200, 'on, his trim moved, and the button was taken');
  assert.ok(tape.ins.includes(ON) && tape.ins.includes(TRIM) && !tape.sets.some(([name]) => name === ON), 'the switch and his trim are among the tape\'s inputs; the start, on Simple Trim, sets neither');
  sameTape(tape, switchedFlight(await module(), true).tape, 'the switch told again at every step, and every step\'s controls twice');
  assert.ok(bitEqual(flown.weh.tape.states, flown.jseh.tape.states).equal && bitEqual(inputsOf(flown.weh.tape), inputsOf(flown.jseh.tape)).equal, 'both builds recorded the same flight');
  // Matching native over the whole flight, by milestone 1's lines, as tests/f4c-copilot-trim.test.js has them.
  const { native, ensemble } = flyNative(tape, 'trim-switch-f4c');
  for (const variant of VARIANTS) {
    const whole = classB(native, flyWasm(await module(variant), tape, `trim-switch-f4c-${variant}-judged`, JUDGED, { stepByStep: true }), ensemble);
    say(`${variant} against native, whole flight: ${whole.refused ? `REFUSED: ${whole.refused}` : whole.pass ? 'pass' : 'FAIL'} (${whole.rowsJudged} rows)`);
    for (const col of whole.columns) say(`  ${col.column}: largest difference ${fmt(col.maxAbs)}; allowed ${fmt(col.allowed)} (line ${fmt(col.cap)}, native's own spread ${fmt(col.spread)})`);
    assert.ok(whole.pass, `${variant}: the whole flight against native`);
  }
});

for (const variant of VARIANTS) {
  test(`${variant}, trim switch: "Through the Worker. A message switches the flight under way, held or running, and its reply says whether the flight now flies Advanced Trim and what the copilot says of his trim; the states that follow say the same. ... An airplane whose copilot cannot trim answers that it does not, and flies the same to the last digit."`, async () => {
    const inSrc = (path) => new URL(path, new URL('../src/', import.meta.url));
    const workerWith = async (aircraft, list, ask = {}) => {
      const timer = madeUpTimer(), states = [];
      let handle;
      const client = new WorkerClient((message) => void handle(message));
      handle = createHandler((message) => {
        if (message.type === 'state') states.push(message);
        else queueMicrotask(() => client.receive(message));
      }, flightRun(timer, list));
      const pack = buildPack(new Map(aircraft.files.map((path) => [path, aircraft.own ? readFileSync(fileURLToPath(inSrc(pageHomeOf(aircraft) + path))) : bytesOf(aircraft, path)])));
      await client.request({ type: 'init', moduleUrl: inSrc(BUILDS[variant].module).href, packs: [['/data', pack]] });
      const started = await client.request({ type: 'fly', aircraft: aircraft.model, ...ask });
      const run = (ms) => { timer.fire(); timer.run(ms); return states.at(-1); };
      return { started, states, timer, run, request: (body) => client.request(body), end: () => client.request({ type: 'end' }) };
    };
    // The F-4C, started on Simple Trim and running.
    const w = await workerWith(A);
    assert.ok(w.started.copilotTrim === false && w.started.trim === null && w.started.inputNames.includes(ON) && w.started.inputNames.includes(TRIM), 'started on Simple Trim: nothing said; the switch and his trim are among its inputs');
    assert.equal(w.run(500).trim, null);
    const on = await w.request({ type: 'copilot-trim', on: true });
    assert.ok(on.copilotTrim === true && on.trim.has === false && on.trim.can === false && Math.abs(on.trim.knots - 200) <= 5, `running, switched on: ${JSON.stringify(on)}`);
    const after = w.run(500);
    assert.ok(after.trim && Math.abs(after.trim.knots - 200) <= 5, 'and the states that follow say what the copilot says');
    // Held: the switch is taken at once, and holds when the flight is let go.
    await w.request({ type: 'hold', on: true });
    const off = await w.request({ type: 'copilot-trim', on: false });
    assert.ok(off.copilotTrim === false && off.trim === null, 'held, switched off: at once');
    const again = await w.request({ type: 'copilot-trim', on: true });
    assert.ok(again.copilotTrim === true && again.trim && w.timer.running === false, 'held, switched on: at once, and the Worker still rests');
    await w.request({ type: 'hold', on: false });
    assert.ok(w.run(500).trim, 'let go: it flies Advanced Trim');
    await w.request({ type: 'copilot-trim', on: false });
    assert.equal(w.run(500).trim, null, 'switched off, running: the states say nothing of the copilot\'s trim');
    // A restart starts as it is asked, whatever the last flight was switched to.
    await w.request({ type: 'copilot-trim', on: true });
    const next = await w.request({ type: 'fly', aircraft: A.model });
    assert.ok(next.copilotTrim === false && next.trim === null, 'a new flight starts as it is asked: off unless told');
    await w.end();
    await assert.rejects(w.request({ type: 'copilot-trim', on: true }), /send fly first/);
    // An airplane without it: it answers that it does not, and flies the same to the last digit.
    const final = [];
    for (const told of [false, true]) {
      const cessna = await workerWith(C172X, { c172x: C172X });
      if (told) { const says = await cessna.request({ type: 'copilot-trim', on: true }); assert.ok(says.copilotTrim === false && says.trim === null, 'it answers that it does not'); }
      await cessna.request({ type: 'controls', controls: { throttle: 0.5 } });
      const message = cessna.run(3000);
      assert.equal(message.trim, null);
      final.push(message.state);
      await cessna.end();
    }
    assert.ok(final[0].length > 34 && final[0].every((x, i) => Object.is(x, final[1][i])), 'the Cessna, told to switch: the same state, to the last digit');
    console.log(`  ${variant}: through the Worker, the F-4C parked and running on Simple Trim, switched on: the phone level would hold ${f1(on.trim.knots)} kt; held, off and on again at once; a new flight starts as asked; the Cessna, told, is unmoved`);
  });
}

test('trim switch: "The P-51D. Level at 150 knots and 5,000 ft clean on Simple Trim (its clean trim speed is 220, so back tilt is held). The switch is turned on: over the next second the elevator is within 0.05° of the twin\'s and the g within 0.02; within 15 s the tilt held is under half of what it was, or inside 2.5°."', async () => {
  const [his, twin] = twins(await module('weh', P51D), P51D, 5000, 150);
  const before = fly(his.flight, DT, his.hands)[0];
  fly(twin.flight, DT, twin.hands);
  assert.ok(before.tilt > 2, `back tilt is held: ${before.tilt} degrees`);
  his.flight.switchTrim(true);
  const said = his.flight.trim, [after, beside] = [fly(his.flight, 15, his.hands), fly(twin.flight, 15, twin.hands)], second = Math.round(1 / DT), d = apart(after.slice(0, second), beside.slice(0, second));
  const end = after.at(-1);
  say(`the P-51D at ${f0(before.kt)} kt clean on Simple Trim holds ${f2(before.tilt)} degrees of back tilt; switched on, the phone level would hold ${f1(said.knots)} kt (Simple Trim's 220); over the next second the elevator is within ${d.elevator.toExponential(1)} degrees of the twin's and the g within ${d.g.toExponential(1)} (the lines: 0.05 and 0.02); 15 s on the tilt held is ${f2(end.tilt)} degrees (the line: under ${f2(before.tilt / 2)}, or inside 2.5) and the phone level would hold ${f0(end.says.knots)} kt; the twin holds ${f2(beside.at(-1).tilt)}`);
  assert.ok(d.elevator <= 0.05 && d.g <= 0.02, `the elevator ${d.elevator} degrees from the twin's, the g ${d.g}`);
  assert.ok(Math.abs(said.knots - 220) <= 5, `he took Simple Trim's: the phone level would hold ${said.knots} kt`);
  assert.ok(Math.abs(end.tilt) < before.tilt / 2 || Math.abs(end.tilt) < 2.5, `the tilt held is ${end.tilt} degrees, from ${before.tilt}`);
  his.flight.dispose(); twin.flight.dispose();
});

test('trim switch, reported, not judged: what the nose does when Simple Trim takes over from a trim that was somewhere else, the phone level', async () => {
  const m = await module();
  // From 600 knots clean, trimmed there (at 5,000 ft that takes the afterburner, so Simple Trim's is 450 knots).
  const fast = trimmedAt600(m), from = P.seen(fast), throttle = fast.controls.throttle;
  fast.switchTrim(false);
  const up = fly(fast, 5, (r) => ({ pitch: 0, roll: P.wingsLevel(r) }));
  say(`600 kt clean at 5,000 ft, trimmed there (the throttle ${f0(throttle * 100)}%, in afterburner, so Simple Trim's is 450 kt): switched to Simple Trim with the phone level, ${f2(from.g)} g becomes ${f2(most(up.slice(0, Math.round(2 / DT)), (r) => r.g))} g at the most in 2 s; the nose is ${f1(up[Math.round(2 / DT)].pitchAfter - from.pitch)} degrees higher after 2 s and ${f1(up.at(-1).pitchAfter - from.pitch)} after 5, ${f0(up.at(-1).ft - from.ft)} ft up`);
  fast.dispose();
  // From 500 knots clean at less than MIL, trimmed there (no afterburner, so Simple Trim's is 350 knots).
  const mil = P.inTheAir(m, A, 5000, 500, { copilotTrim: true }), milHands = levelHands(5000, mil.trimmed.pitch);
  fly(mil, 10, milHands);
  fly(mil, 0.5, (r) => ({ trim: true, roll: P.wingsLevel(r) }));
  fly(mil, 3, (r) => ({ trim: false, pitch: 0, roll: P.wingsLevel(r) }));
  const was = P.seen(mil), had = mil.trim.knots;
  mil.switchTrim(false);
  const rise = fly(mil, 5, (r) => ({ pitch: 0, roll: P.wingsLevel(r) }));
  say(`500 kt clean at 5,000 ft, trimmed there (the throttle ${f0(mil.controls.throttle * 100)}%, no afterburner; the phone level held ${f0(had)} kt, and Simple Trim's is 350): switched to Simple Trim with the phone level, ${f2(was.g)} g becomes ${f2(most(rise.slice(0, Math.round(2 / DT)), (r) => r.g))} g at the most in 2 s; the nose is ${f1(rise[Math.round(2 / DT)].pitchAfter - was.pitch)} degrees higher after 2 s and ${f1(rise.at(-1).pitchAfter - was.pitch)} after 5, ${f0(rise.at(-1).ft - was.ft)} ft up`);
  mil.dispose();
  // From a final at 140 knots, gear and full flaps, trimmed there (Simple Trim's is 154).
  const slow = P.inTheAir(m, A, 2000, 140, { copilotTrim: true, controls: { gear: true, flaps: 1 } }), hands = levelHands(2000, slow.trimmed.pitch);
  fly(slow, 10, hands);
  fly(slow, 0.5, (r) => ({ trim: true, roll: P.wingsLevel(r) }));
  fly(slow, 3, (r) => ({ trim: false, pitch: 0, roll: P.wingsLevel(r) }));
  const at = P.seen(slow), held = slow.trim.knots;
  slow.switchTrim(false);
  const down = fly(slow, 5, (r) => ({ pitch: 0, roll: P.wingsLevel(r) }));
  say(`140 kt with gear and full flaps, trimmed there (the phone level held ${f0(held)} kt; Simple Trim's is 154): switched to Simple Trim with the phone level, ${f2(at.g)} g becomes ${f2(Math.min(...down.slice(0, Math.round(2 / DT)).map((r) => r.g)))} g at the least in 2 s; the nose is ${f1(at.pitch - down[Math.round(2 / DT)].pitchAfter)} degrees lower after 2 s and ${f1(at.pitch - down.at(-1).pitchAfter)} after 5, ${f0(at.ft - down.at(-1).ft)} ft down`);
  slow.dispose();
});
