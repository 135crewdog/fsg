// Flaps that pitch: milestone 5, pull request 2 (docs/milestones/5.md). How the flaps pitch the nose is each
// airplane's own number, simple/flaps-pitch, in its file (negative: nose down), times the flaps' position: the
// form JSBSim's own P-51D has ("make it nose heavy when gear and/or flaps are extended", -0.025) and the pattern
// of the speedbrakes' pitch. The F-4C declares nothing, and flies as it did. The rule is in aircraft/simple/
// (aero.xml, simple/pitch; controls.xml, simple/rigging-trim) and in the copilot's trim (src/sim/assists.js).
//
// This file holds the pull request's "done" lines. Each was written in the plan before anything was built and is
// not changed after a result; each test is named for its line, in the line's words. The lines are flown on the
// F-4C with the number set at the start of the flight (`sets`, which the tape carries), as the plan says: no
// airplane of the app has a number yet.
//
// The number flown. The lines say "a nose-down number" and "a nose-up one" and leave the size open. Throwaway
// flights came first (level at 200 knots on Advanced Trim, trimmed, the flaps Up to Full with the phone still):
//     the number      the nose after 8 s      the wing's angle      the height
//     nothing         8.1 degrees higher      0.6 less              152 ft up
//     -0.025          2.0 higher              3.3 less              104 ft up
//     -0.05           4.1 lower               6.0 less              53 ft up
//     -0.08           11.6 lower              9.2 less              12 ft down
// The F-4C's flaps add a third to its lift, so with the phone still it balloons, and the balloon carries the
// nose up. A number as small as JSBSim's own P-51D's makes the balloon smaller and does not make the nose go
// down. So the lines are flown at -0.05 and +0.05: -0.05 is the least round number at which the F-4C's nose
// goes down as the line says. -0.025 is flown too and reported, with no pass or fail.
//
// How each line is read, where its words leave a choice:
//   "With 0, the F-4C's circuit tapes the same to the last digit as 0.0.49."   The circuit of tests/f4c.test.js,
//                     recorded, against the same circuit on scratch copies of the three files with this pull
//                     request's lines taken out: bit for bit. (Flown as a throwaway too on main's own files at
//                     b0d22d7, 0.0.49: the same hash of the 58,506-step tape, and of a 90 s takeoff on Advanced
//                     Trim with the flaps travelling and the Trim button pressed.)
//   "phone level holds"   From level flight by JSBSim's own trim (10,000 ft: flaps 1/2 at 200 knots; gear and
//                     flaps Full at 150), the stick let go and the throttle left, the wings held level, 3
//                     minutes: the mean speed over the last 30 s.
//   "the flaps travelling Up to Full at 200 knots move the g no more than 0.05 from the run with 0"   Level at
//                     200 knots clean at 5,000 ft, Full selected, 15 s, twice: with the stick held where level
//                     flight had it (a third of the back stick: the airplane is slower than its clean trim
//                     speed), and with the phone level. The g at every step against the same step with nothing.
//   "Advanced Trim, level at 200 knots, flaps Up to Full with the phone still"   In the air at 200 knots, the
//                     back tilt that holds it taken off with the Trim button, the phone level for 3 s; then Full
//                     selected and the phone left level for the 8 s the flaps take, the throttle left, the wings
//                     held level. "The nose goes down": at no step is it higher than it started, and with the
//                     flaps down it is lower. "Up": never lower than it started, higher at the end, and higher
//                     than the same flight with nothing at every step from 1 s (with nothing the nose rises too,
//                     on the balloon).
//   "held level, the back tilt it takes is taken off by the copilot to inside the dead zone within 20 s"
//                     Level at 200 knots with the flaps Full, from the clean setting, where a flight started in
//                     the air on Advanced Trim is: there level flight takes no tilt at all with a number of
//                     nothing (flown: the stick 0.000), so all of the back tilt held is what the flaps' pitch
//                     takes. Held level for 40 s by the level pilot's hands through the tilt, with each of the
//                     model pilot's three hands wandering 1 degree (tilt-pilot.js), the throttle left. "Taken
//                     off to inside the dead zone within 20 s": the tilt he means is inside the 2 degree dead
//                     zone at some step of the first 20 s; averaged from 20 to 30 s it is inside it; and at 20 s
//                     the speed his trim holds is within 5% of the speed flown (feel round 3's measure of him).
//                     Not "and stays inside at every step": under this hand it does not with a number of
//                     nothing either (the tilt he means wanders 3.5 degrees forward and back, on unchanged code).
//   "the Trim button's trim holds the stabilator within 0.01°"   The same start, the stick that holds level
//                     flight held; the button held 2 s as the phone is brought level, then let go at neutral
//                     for 20 s. The stabilator over the steps it is held and the two after.
//   "Full back and full forward tilt give the same as with 0 at 200 and 450 knots."   Read as milestone 4.5's
//                     rule, which this is ("a trim moves the tilt's middle and never its ends"): with the flaps
//                     Full, full back tilt asks all of the back stick and full forward all of the forward stick
//                     (simple/pitch-asked, -1 and 1), and the stabilator goes to the same angle as with nothing.
//                     At 200 knots from level flight by JSBSim's own trim. At 450 knots JSBSim's trim cannot
//                     start the flight with the flaps down (the wing's angle would be below zero), so the flaps
//                     come down in flight in afterburner (as much as holds 450), the level pilot holding the height, and the
//                     stabilator is held to what the speed curve gives there (the travel times the curve's
//                     share, read at the same step). NOT read as "the same g": the flaps' own pitch is still
//                     there with the stabilator on its stop, as on a real airplane, so with a nose-down number
//                     full back tilt pulls less with the flaps down. Reported, with no pass or fail, at 200 knots.
//
// Every measured number is printed and kept in jsbsim/build/results/checkride-f4c-flaps-pitch.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { DT, Flight } from '../src/sim/game.js';
import { bitEqual, classB, fmt } from '../jsbsim/tests/lib/compare.js';
import { Report } from '../jsbsim/tests/lib/harness.js';
import { VARIANTS, loadVariant } from '../jsbsim/tests/lib/node.js';
import { flyCircuit } from './checkride/circuit.js';
import { bytesOf, moduleWith, mount } from './checkride/files.js';
import * as P from './checkride/simple-pilot.js';
import { JUDGED, flyNative, flyWasm } from './checkride/tape.js';
import { PILOT, leanFor, pitchStickHeld, tiltForPitchStick, wander, wantedFor } from './checkride/tilt-pilot.js';

const A = F4C, MIL = A.mil;
/** The number, and the three flown: nose down, nose up, and JSBSim's own P-51D's (reported only). */
const NUMBER = 'simple/flaps-pitch', DOWN = -0.05, UP = 0.05, P51D = -0.025;
const TRIM = A.assists.copilotTrim.to;
const f0 = (x) => x.toFixed(0), f1 = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2), f3 = (x) => x.toFixed(3), f4 = (x) => x.toFixed(4);
const named = (number) => (number === 0 ? 'nothing' : `${number}`);
const file = bytesOf(A, A.files[0]).toString();
const declared = (name) => Number(file.match(new RegExp(`<property value="([^"]+)"> ${name} </property>`))[1]);

const report = new Report('checkride-f4c-flaps-pitch');
test.after(() => report.save());
const say = (line) => report.line(`  ${line}`);
const loaded = {};
const module = (variant = 'weh') => (loaded[variant] ??= moduleWith(A, variant));

const least = (rows, f) => Math.min(...rows.map(f)), most = (rows, f) => Math.max(...rows.map(f));
const mean = (rows, f) => rows.reduce((sum, r) => sum + f(r), 0) / rows.length;
const span = (rows, f, show = f2) => `${show(least(rows, f))} to ${show(most(rows, f))}`;
const back = (deg) => `${f2(Math.abs(deg))} degrees ${deg < 0 ? 'forward' : 'back'}`;
const at = (seconds) => Math.round(seconds / DT);

/** A flight with the number set at the start, read back: on the runway, or (`heightFt`, `knots`) in the air by JSBSim's own trim. */
function withNumber(m, number, { heightFt, knots, ...options } = {}) {
  const start = { ...options, sets: [[NUMBER, number]] };
  const flight = knots ? P.inTheAir(m, A, heightFt, knots, start) : Flight.start(m, A, start);
  assert.equal(flight.get(NUMBER), number, 'the number is what the flight was started with');
  return flight;
}
/** Like the checkride's `fly`, with the copilot's trim and what the flight says of it in every row (after the step). */
function fly(flight, seconds, pilot) {
  const rows = [];
  for (let k = 0; k < Math.round(seconds / DT); k++) {
    const r = P.seen(flight), controls = pilot(r, k * DT);
    if (controls) flight.fly(controls);
    assert.equal(flight.step(1), 0, `JSBSim stopped: ${flight.fdm.lastError()}`);
    assert.equal(flight.ended, null, 'the flight goes on');
    rows.push({ ...r, flaps: flight.get('fcs/flap-pos-norm'), trim: flight.copilotTrim ? flight.inputs[flight.inputNames.indexOf(TRIM)] : null, says: flight.trim });
  }
  return rows;
}

// ---- the number, and 0 ----

/** The three files as they were before this pull request: the term, the rigging's share and the declaration taken out. */
function filesBefore() {
  const paths = { aero: 'aircraft/simple/aero.xml', controls: 'aircraft/simple/controls.xml', own: A.files[0] };
  const now = Object.fromEntries(Object.entries(paths).map(([key, path]) => [key, bytesOf(A, path).toString()]));
  const term = '   <product> <property> simple/flaps-pitch </property> <property> fcs/flap-pos-norm </property> </product>\n';
  const rigging = /<function name="simple\/rigging-trim">[^]*?<\/function>/;
  // The rigging's trim as 0.0.49 had it, character for character.
  const riggingBefore = `<function name="simple/rigging-trim">
  <quotient>
   <difference> <sin> <property> simple/trim-angle-now-rad </property> </sin> <sin> <property> simple/trim-angle-rad </property> </sin> </difference>
   <max> <value> 0.01 </value> <difference> <sin> <property> simple/full-back-angle-rad </property> </sin> <sin> <property> simple/trim-angle-rad </property> </sin> </difference> </max>
  </quotient>
 </function>`;
  const declaration = '  <property value="0"> simple/flaps-pitch </property>\n';
  assert.equal(now.aero.split(term).length, 2, 'the physics has the flaps\' pitch once, in simple/pitch');
  assert.ok(now.aero.indexOf(term) > now.aero.indexOf('<function name="simple/pitch">') && now.aero.indexOf(term) < now.aero.indexOf('<!-- ==== roll and yaw ==== -->'));
  assert.ok(rigging.test(now.controls) && now.controls.match(rigging)[0].includes('simple/flaps-pitch'), 'the rigging\'s trim reads it');
  assert.equal(now.own.split(declaration).length, 2, 'the F-4C declares the number once, as nothing');
  const before = { aero: now.aero.replace(term, ''), controls: now.controls.replace(rigging, riggingBefore), own: now.own.replace(declaration, '') };
  // Nothing of it is left but in the comments.
  for (const text of Object.values(before)) assert.ok(!text.replace(/<!--[^]*?-->/g, '').includes('flaps-pitch'), 'the scratch copies have nothing of the number');
  return { paths, before };
}
const inputsOf = (tape) => ({ columns: tape.ins, rows: tape.steps, data: tape.inputs });

test('f4c flaps pitch: every airplane declares the number; the F-4C\'s is nothing; a flight may be started with another, and it is on the tape', async () => {
  assert.equal(declared(NUMBER), 0, 'the F-4C\'s flaps lift without pitching');
  const m = await module(), plain = Flight.start(m, A), set = withNumber(m, DOWN, { record: true });
  assert.equal(plain.get(NUMBER), 0, 'read back in JSBSim: nothing');
  // Parked at 1/2 flaps: the flaps' pitch is the number times their position, and the rigging holds that much more of the back stick.
  const share = (flight) => flight.get('simple/rigging-trim');
  const more = share(set) - share(plain), flaps = set.get('fcs/flap-pos-norm');
  assert.equal(flaps, 0.5, 'parked at 1/2 flaps');
  assert.ok(Math.abs(more - -DOWN * flaps / declared('simple/tail-power')) < 1e-12, `the rigging's trim is ${more} more: the number times the flaps' position, over the tail's power`);
  assert.ok(Math.abs((set.get('fcs/elevator-pos-deg') - plain.get('fcs/elevator-pos-deg')) + more * declared('simple/elevator-up-deg')) < 1e-9, 'and the stabilator that much further nose up');
  set.step(10);
  assert.deepEqual(set.tape().sets.at(-1), [NUMBER, DOWN], 'the number is part of the start, so of the tape');
  say(`the F-4C declares ${NUMBER} as ${declared(NUMBER)}; started with ${DOWN}, parked at 1/2 flaps: the rigging's trim ${f4(share(set))} of the back stick against ${f4(share(plain))}, the stabilator ${f3(-set.get('fcs/elevator-pos-deg'))} degrees nose up against ${f3(-plain.get('fcs/elevator-pos-deg'))}`);
  plain.dispose(); set.dispose();
});

test('f4c flaps pitch: "With 0, the F-4C\'s circuit tapes the same to the last digit as 0.0.49."', async () => {
  const now = flyCircuit(await module(), A, { record: true });
  assert.ok(now.marks.stopped && now.ended === null && now.touchdowns.length > 0, 'the circuit was flown to a stop');
  assert.ok(!now.tape.sets.some(([name]) => name === NUMBER) && !now.tape.ins.includes(NUMBER), 'the number is not on the tape: it is the file\'s');
  const { paths, before } = filesBefore(), scratch = mount(await loadVariant('weh'), A);
  for (const [key, path] of Object.entries(paths)) scratch.writeFile(`/data/${path}`, before[key]);
  const was = flyCircuit(scratch, A, { record: true });
  assert.deepEqual(was.tape.ins, now.tape.ins, 'the same inputs');
  assert.deepEqual(was.tape.sets, now.tape.sets, 'the same start');
  assert.equal(was.tape.steps, now.tape.steps, 'the same length');
  assert.ok(bitEqual(inputsOf(was.tape), inputsOf(now.tape)).equal, 'the same inputs at every step, bit for bit');
  assert.ok(bitEqual(was.tape.states, now.tape.states).equal, 'the same flight, bit for bit');
  say(`with ${NUMBER} declared as 0: the circuit's ${now.tape.steps}-step tape is the same, bit for bit, on scratch copies of aero.xml, controls.xml and f4c.xml without this pull request's lines`);
});

// ---- Simple Trim ----

test('f4c flaps pitch: "With a nose-down number set, Simple Trim: phone level holds within 2 knots of what it holds with 0 at flaps 1/2 and Full, and the flaps travelling Up to Full at 200 knots move the g no more than 0.05 from the run with 0."', async () => {
  const m = await module();
  // Phone level: three minutes from level flight, the mean speed over the last 30 s.
  for (const [name, controls, knots] of [['flaps 1/2', { flaps: 0.5 }, 200], ['gear and flaps Full', { gear: true, flaps: 1 }, 150]]) {
    const holds = {};
    for (const number of [0, DOWN, UP]) {
      const flight = withNumber(m, number, { heightFt: 10000, knots, controls }), power = flight.trimmed.throttle, rigging = flight.get('simple/rigging-trim');
      const rows = fly(flight, 180, (r) => ({ throttle: power, pitch: 0, roll: P.wingsLevel(r) })), last = rows.slice(-at(30));
      flight.dispose();
      holds[number] = { knots: mean(last, (r) => r.kt), rigging };
      assert.ok(most(last, (r) => r.kt) - least(last, (r) => r.kt) < 2, `${name}, ${named(number)}: settled (${span(last, (r) => r.kt, f3)} kt over the last 30 s)`);
    }
    say(`Simple Trim, ${name}, the phone level for 3 minutes: it holds ${f3(holds[0].knots)} kt with nothing, ${f3(holds[DOWN].knots)} with ${DOWN} and ${f3(holds[UP].knots)} with ${UP} (the line: the nose-down number within 2 kt of nothing; flown: the same to a thousandth of a knot); the rigging's trim ${f4(holds[0].rigging)}, ${f4(holds[DOWN].rigging)} and ${f4(holds[UP].rigging)} of the back stick`);
    assert.ok(Math.abs(holds[DOWN].knots - holds[0].knots) <= 2, `${name}: ${holds[DOWN].knots} kt with the nose-down number, ${holds[0].knots} with nothing`);
    assert.ok(holds[DOWN].rigging > holds[0].rigging + 0.1 && holds[UP].rigging < holds[0].rigging - 0.1, 'the rigging took the flaps\' pitch out: more of the back stick for nose-down flaps, less for nose-up');
  }
  // The flaps travelling Up to Full at 200 knots: the stick held where level flight had it, and the phone level.
  for (const [hands, stickOf] of [['the stick held where level flight had it', (flight) => flight.trimmed.pitch], ['the phone level', () => 0]]) {
    const runs = {};
    for (const number of [0, DOWN, UP]) {
      const flight = withNumber(m, number, { heightFt: 5000, knots: 200 }), power = flight.trimmed.throttle, stick = stickOf(flight);
      runs[number] = fly(flight, 15, (r) => ({ throttle: power, pitch: stick, flaps: 1, roll: P.wingsLevel(r) }));
      runs[number].stick = stick;
      assert.equal(runs[number].at(-1).flaps, 1, 'the flaps are Full');
      flight.dispose();
    }
    const off = (number) => most(runs[number], (r) => Math.abs(r.g - runs[0][runs[number].indexOf(r)].g));
    say(`Simple Trim, the flaps Up to Full at 200 kt, ${hands} (${back(tiltForPitchStick(runs[0].stick))}), 15 s: ${span(runs[0], (r) => r.g)} g with nothing; with ${DOWN} the g is within ${f4(off(DOWN))} of that at every step (the line: 0.05; flown 0.027 and 0.0006), with ${UP} within ${f4(off(UP))} (reported)`);
    assert.ok(off(DOWN) <= 0.05, `${hands}: the g moves ${off(DOWN)} from the run with nothing`);
  }
});

// ---- Advanced Trim ----

/** Level at 200 knots on Advanced Trim, the back tilt that holds it taken off with the Trim button, the phone level for 3 s. */
function trimmedAt200(m, number) {
  const flight = withNumber(m, number, { heightFt: 5000, knots: 200, copilotTrim: true }), power = flight.trimmed.throttle, stick = flight.trimmed.pitch;
  fly(flight, 0.5, (r) => ({ throttle: power, pitch: stick, roll: P.wingsLevel(r) }));
  fly(flight, 0.5, (r) => ({ throttle: power, trim: true, pitch: stick, roll: P.wingsLevel(r) }));
  const level = fly(flight, 3, (r) => ({ throttle: power, trim: false, pitch: 0, roll: P.wingsLevel(r) }));
  assert.ok(level.every((r) => Math.abs(r.g - level[0].g) < 0.02 && Math.abs(r.kt - 200) < 1), 'trimmed: the phone level holds it');
  return { flight, power };
}

test('f4c flaps pitch: "Advanced Trim, level at 200 knots, flaps Up to Full with the phone still: the nose goes down with a nose-down number and up with a nose-up one"', async () => {
  const m = await module(), runs = {};
  for (const number of [0, P51D, DOWN, UP]) {
    const { flight, power } = trimmedAt200(m, number), from = P.seen(flight), trim = flight.inputs[flight.inputNames.indexOf(TRIM)];
    const rows = fly(flight, 8.5, (r) => ({ throttle: power, pitch: 0, flaps: 1, roll: P.wingsLevel(r) }));
    const end = P.seen(flight);
    flight.dispose();
    assert.ok(rows.at(-1).flaps === 1 && rows.every((r) => r.trim === trim && r.says.trimming === 0), 'the flaps are Full, and the copilot\'s trim did not move: the configuration sets no trim');
    runs[number] = { from, rows, end, nose: (r) => r.pitch - from.pitch };
    const run = runs[number];
    say(`Advanced Trim, level at ${f0(from.kt)} kt, trimmed, the phone still, the flaps Up to Full, with ${named(number)}: the nose ${[1, 2, 4, 6, 8].map((s) => f2(run.nose(rows[at(s)]))).join(', ')} degrees from where it was after 1, 2, 4, 6 and 8 s (${f2(least(rows, run.nose))} to ${f2(most(rows, run.nose))}); the wing's angle ${f2(end.alpha - from.alpha)} degrees; ${span(rows, (r) => r.g)} g; ${f0(end.ft - from.ft)} ft; ${f0(end.kt)} kt`);
  }
  const down = runs[DOWN], up = runs[UP], none = runs[0];
  assert.ok(most(down.rows, down.nose) <= 0.02 && down.end.pitch < down.from.pitch - 1, `a nose-down number: the nose goes down (${least(down.rows, down.nose)} to ${most(down.rows, down.nose)} degrees)`);
  assert.ok(least(up.rows, up.nose) >= -0.02 && up.end.pitch > up.from.pitch + 1, `a nose-up number: the nose goes up (${least(up.rows, up.nose)} to ${most(up.rows, up.nose)} degrees)`);
  for (let k = at(1); k < none.rows.length; k++) {
    assert.ok(down.rows[k].pitch < none.rows[k].pitch && down.rows[k].alpha < none.rows[k].alpha, 'nose-down: lower than with nothing at every step from 1 s, the nose and the wing\'s angle');
    assert.ok(up.rows[k].pitch > none.rows[k].pitch && up.rows[k].alpha > none.rows[k].alpha, 'nose-up: higher than with nothing at every step from 1 s');
  }
  // Reported: JSBSim's own P-51D's number does not beat the balloon of the F-4C's flaps.
  const small = runs[P51D];
  say(`reported: with ${P51D}, JSBSim's own P-51D's number, the F-4C's nose is ${f2(small.nose(small.end))} degrees ${small.end.pitch > small.from.pitch ? 'higher' : 'lower'} after the flaps' travel (with nothing ${f2(none.nose(none.end))} higher): the flaps' lift balloons it ${f0(small.end.ft - small.from.ft)} ft (with nothing ${f0(none.end.ft - none.from.ft)}), and the balloon carries the nose up`);
});

test('f4c flaps pitch: "held level, the back tilt it takes is taken off by the copilot to inside the dead zone within 20 s"', async () => {
  const m = await module(), DEAD = 2;
  // What level flight takes, from the clean setting: nothing with a number of nothing, back tilt with a nose-down one.
  const takes = {};
  for (const number of [0, DOWN]) { const flight = withNumber(m, number, { heightFt: 5000, knots: 200, copilotTrim: true, controls: { flaps: 1 } }); takes[number] = flight.trimmed.pitch; flight.dispose(); }
  say(`Advanced Trim, level at 200 kt with the flaps Full, from the clean setting: level flight takes ${f3(takes[0])} of the stick with nothing and ${f3(takes[DOWN])} with ${DOWN}, ${back(tiltForPitchStick(takes[DOWN]))}: the back tilt the flaps' pitch takes`);
  assert.ok(Math.abs(takes[0]) < 0.01, `with nothing, level flight there takes no tilt (${takes[0]} of the stick)`);
  assert.ok(tiltForPitchStick(takes[DOWN]) > 5, `with the nose-down number it takes back tilt (${tiltForPitchStick(takes[DOWN])} degrees)`);
  for (const seed of PILOT.hands) {
    const flight = withNumber(m, DOWN, { heightFt: 5000, knots: 200, copilotTrim: true, controls: { flaps: 1 } }), power = flight.trimmed.throttle;
    const level = P.levelPilot(5000, wantedFor(flight.trimmed.pitch)), hand = wander(PILOT.handRmsDeg, PILOT.handSlowSeconds, seed), meant = [];
    const rows = fly(flight, 40, (r) => { meant.push(leanFor(level(r))); return { throttle: power, pitch: pitchStickHeld(meant.at(-1) + hand()), roll: P.wingsLevel(r) }; });
    flight.dispose();
    const first = meant.findIndex((lean) => Math.abs(lean) < DEAD) * DT, later = mean(meant.slice(at(20), at(30)), (lean) => lean), then = rows[at(20)], off = (r) => (r.says.knots - r.kt) / r.kt;
    const trimming = 100 * rows.slice(0, at(20)).filter((r) => r.says.trimming !== 0).length / at(20), taken = then.trim / takes[DOWN];
    say(`held level by the hand ${seed}, wandering ${PILOT.handRmsDeg} degree: the tilt meant ${back(meant[0])} at first; first inside the ${DEAD} degree dead zone at ${f1(first)} s (the line: within 20; flown 7.8 to 13.3); ${back(later)} on average from 20 to 30 s (the line: inside it; flown 0.8 at the most); at 20 s his trim holds ${f1(then.says.knots)} kt with ${f1(then.kt)} flown, ${f1(100 * Math.abs(off(then)))}% apart (the line: within 5%; flown 1.4 to 4.1: the speed flown wanders with the height, the throttle left), ${f1(rows.at(-1).says.knots)} with ${f1(rows.at(-1).kt)} at the end; the height ${span(rows, (r) => r.ft, f0)} ft; reported: by 20 s his trim has taken ${f0(100 * taken)}% of the stick held at first, and he trims ${f0(trimming)}% of the first 20 s`);
    assert.ok(rows.every((r) => r.says.has === false && r.flaps === 1), 'the flaps Full throughout, the button not held');
    assert.ok(first >= 0 && first <= 20, `hand ${seed}: the tilt meant is first inside the dead zone at ${first} s`);
    assert.ok(Math.abs(later) < DEAD, `hand ${seed}: the tilt meant from 20 to 30 s is ${later} degrees on average`);
    assert.ok(Math.abs(off(then)) <= 0.05, `hand ${seed}: at 20 s his trim holds ${then.says.knots} kt with ${then.kt} flown`);
    assert.ok(rows[0].trim < 0.01 && taken > 0.5, `hand ${seed}: the copilot took it off: from the clean setting his trim is ${then.trim} of the back stick at 20 s, of the ${takes[DOWN]} held at first`);
  }
});

test('f4c flaps pitch: "the Trim button\'s trim holds the stabilator within 0.01°", and takeoff trim is where Simple Trim has it', async () => {
  const m = await module(), says = {};
  for (const number of [0, DOWN, UP]) {
    const flight = withNumber(m, number, { heightFt: 5000, knots: 200, copilotTrim: true, controls: { flaps: 1 } }), power = flight.trimmed.throttle, stick = flight.trimmed.pitch;
    fly(flight, 0.5, (r) => ({ throttle: power, pitch: stick, roll: P.wingsLevel(r) }));
    const from = P.seen(flight);
    const held = fly(flight, 2, (r, t) => ({ throttle: power, trim: true, pitch: stick * (1 - Math.min(1, t / 1.5)), roll: P.wingsLevel(r) }));
    const after = fly(flight, 20, (r) => ({ throttle: power, trim: false, pitch: 0, roll: P.wingsLevel(r) })), all = [...held, ...after];
    flight.dispose();
    const stays = most([...held, ...after.slice(0, 2)], (r) => Math.abs(r.elevator - held[0].elevator));
    says[number] = after.at(-1).says.knots;
    say(`the Trim button, level at ${f0(from.kt)} kt with the flaps Full, with ${named(number)}: ${back(tiltForPitchStick(stick))} tilt held, the stabilator ${f3(from.elevator)} degrees; held 2 s as the phone comes level, the stabilator within ${f4(stays)} degrees (the line: 0.01); held and 20 s after with the phone level: ${span(all, (r) => r.g, f3)} g, ${span(all, (r) => r.kt, f1)} kt, the height within ${f1(most(all, (r) => Math.abs(r.ft - from.ft)))} ft; his trim ${f4(after.at(-1).trim)}, which the flight says holds ${f2(says[number])} kt`);
    assert.ok(held.every((r) => r.says.has) && after.every((r) => !r.says.has), 'he has the stabilator while the button is held, and not after');
    assert.ok(stays <= 0.01, `${named(number)}: the stabilator within ${stays} degrees of where it was at the press`);
    assert.ok(all.every((r) => Math.abs(r.g - from.g) <= 0.03 && Math.abs(r.kt - from.kt) <= 5 && Math.abs(r.ft - from.ft) <= 50), 'the phone level then holds it: the g within 0.03, 5 kt and 50 ft');
    if (number !== 0) assert.ok(Math.abs(stick - 0) > 0.2, `there was tilt to take off (${stick} of the stick)`);
  }
  // The speed the flight says his trim holds counts the flaps' pitch: the same speed, whatever the number.
  assert.ok(Math.abs(says[DOWN] - says[0]) < 0.5 && Math.abs(says[UP] - says[0]) < 0.5 && Math.abs(says[0] - 200) < 5, `the phone level is said to hold ${says[0]}, ${says[DOWN]} and ${says[UP]} kt`);
  // Takeoff trim: on the runway on Advanced Trim his trim is the rigging's on Simple Trim, whatever the number.
  for (const number of [0, DOWN, UP]) {
    const his = withNumber(m, number, { copilotTrim: true }), simple = withNumber(m, number);
    const trim = his.inputs[his.inputNames.indexOf(TRIM)], rigging = simple.get('simple/rigging-trim'), deg = [his.get('fcs/elevator-pos-deg'), simple.get('fcs/elevator-pos-deg')];
    say(`takeoff trim with ${named(number)}: parked at 1/2 flaps on Advanced Trim his trim is ${f4(trim)} of the back stick, the stabilator ${f3(-deg[0])} degrees nose up; on Simple Trim the rigging's is ${f4(rigging)}, ${f3(-deg[1])} degrees; the flight says his holds ${f1(his.trim.knots)} kt`);
    assert.ok(Math.abs(trim - rigging) < 1e-9 && Math.abs(deg[0] - deg[1]) < 1e-6, `${named(number)}: takeoff trim is where Simple Trim has it (${trim} and ${rigging})`);
    assert.ok(Math.abs(his.trim.knots - declared(A.assists.copilotTrim.takeoff.knots)) < 0.01, 'and it holds the card\'s takeoff trim speed');
    his.dispose(); simple.dispose();
  }
});

// ---- the stick's ends ----

test('f4c flaps pitch: "Full back and full forward tilt give the same as with 0 at 200 and 450 knots."', async () => {
  const m = await module(), UP_DEG = declared('simple/elevator-up-deg'), DOWN_DEG = declared('simple/elevator-down-deg');
  /** One step of each tilt, and what the control run asks of the stabilator after it. */
  const ends = (flight, power) => {
    const read = {};
    for (const [what, pitch] of [['level', 0], ['full back', 1], ['full forward', -1]]) {
      fly(flight, DT, () => ({ throttle: power, pitch, roll: 0 }));
      read[what] = { asked: flight.get('simple/pitch-asked'), deg: flight.get('fcs/elevator-pos-deg'), neutral: flight.get('simple/stick-neutral'), back: flight.get('simple/pitch-gearing'), forward: flight.get('simple/push-gearing') };
    }
    return read;
  };
  for (const copilotTrim of [false, true]) {
    const trim = copilotTrim ? 'Advanced Trim' : 'Simple Trim';
    // 200 knots: level by JSBSim's own trim with the flaps Full.
    const at200 = {};
    for (const number of [0, DOWN, UP]) {
      const start = () => withNumber(m, number, { heightFt: 5000, knots: 200, copilotTrim, controls: { flaps: 1 } });
      const flight = start(), read = ends(flight, flight.trimmed.throttle);
      flight.dispose();
      // Reported: each held 2 s.
      const g = {};
      for (const [what, pitch] of [['full back', 1], ['full forward', -1]]) {
        const held = start(), power = held.trimmed.throttle, rows = fly(held, 2, (r) => ({ throttle: power, pitch, roll: P.wingsLevel(r) }));
        held.dispose();
        g[what] = pitch > 0 ? most(rows, (r) => r.g) : least(rows, (r) => r.g);
      }
      at200[number] = { read, g };
      say(`${trim}, 200 kt, the flaps Full, with ${named(number)}: the stick's neutral ${f4(read.level.neutral)}; full back tilt asks ${f4(read['full back'].asked)} and the stabilator goes to ${f4(read['full back'].deg)} degrees; full forward asks ${f4(read['full forward'].asked)}, to ${f4(read['full forward'].deg)} degrees; reported, each held 2 s: ${f2(g['full back'])} g at the most and ${f2(g['full forward'])} g at the least`);
    }
    for (const number of [DOWN, UP]) for (const what of ['full back', 'full forward']) {
      const now = at200[number].read[what], none = at200[0].read[what];
      assert.ok(Math.abs(now.asked - (what === 'full back' ? -1 : 1)) <= 1e-4, `${trim}, ${named(number)}: ${what} tilt asks ${now.asked}`);
      assert.ok(Math.abs(now.deg - none.deg) <= 1e-4, `${trim}, ${named(number)}: ${what} tilt, the stabilator at ${now.deg} degrees; with nothing ${none.deg}`);
    }
    if (!copilotTrim) assert.ok(at200[DOWN].read.level.neutral < at200[0].read.level.neutral - 0.1 && at200[UP].read.level.neutral > at200[0].read.level.neutral + 0.1, 'Simple Trim: the number moved the stick\'s neutral, and not its ends');
    // 450 knots: the flaps come down in flight, in as much afterburner as holds the speed, the level pilot holding the height.
    for (const number of [0, DOWN, UP]) {
      const flight = withNumber(m, number, { heightFt: 5000, knots: 450, copilotTrim }), level = P.levelPilot(5000, flight.trimmed.pitch);
      const rows = fly(flight, 9, (r) => ({ throttle: P.clamp(1 + 0.05 * (450 - r.kt), MIL, 1), flaps: 1, pitch: level(r), roll: P.wingsLevel(r) })), from = P.seen(flight), read = ends(flight, 1);
      flight.dispose();
      const corner = declared('simple/stall-clean-kt') * Math.sqrt(declared('simple/g-limit'));
      say(`${trim}, the flaps brought down at 450 kt in afterburner, with ${named(number)}: at ${f0(from.kt)} kt (corner speed ${f0(corner)}), the flaps Full, the stick's neutral ${f4(read.level.neutral)}; full back tilt asks ${f4(read['full back'].asked)} and the stabilator goes to ${f4(read['full back'].deg)} degrees, the travel times the speed curve's ${f4(read['full back'].back)}; full forward asks ${f4(read['full forward'].asked)}, to ${f4(read['full forward'].deg)} degrees, the travel times ${f4(read['full forward'].forward)}`);
      assert.ok(rows.at(-1).flaps === 1 && Math.abs(from.kt - 450) < 25, `the flaps are Full at ${from.kt} kt, above corner speed`);
      assert.ok(read['full back'].back < 1, 'above corner speed full back tilt is less than all of the travel');
      assert.ok(Math.abs(read['full back'].asked + 1) <= 1e-4 && Math.abs(read['full forward'].asked - 1) <= 1e-4, `${trim}, ${named(number)}: full back asks ${read['full back'].asked}, full forward ${read['full forward'].asked}`);
      assert.ok(Math.abs(read['full back'].deg + UP_DEG * read['full back'].back) <= 1e-6, `${trim}, ${named(number)}: full back tilt is the stabilator's travel by the speed curve (${read['full back'].deg} degrees)`);
      assert.ok(Math.abs(read['full forward'].deg - DOWN_DEG * read['full forward'].forward) <= 1e-6, `${trim}, ${named(number)}: full forward tilt is the travel the other way by its curve (${read['full forward'].deg} degrees)`);
    }
  }
});

// ---- native ----

test('f4c flaps pitch: a flight with a nose-down number, the flaps Up to Full and back on Simple Trim and on Advanced Trim, replays in native JSBSim (GitHub)', async () => {
  /** A burner takeoff by Wings' test pilot, levelled at MIL; the flaps Up at 20 s, Full at 35 s, 1/2 at 50 s; 60 s in all. */
  const flown = (m, copilotTrim) => {
    const flight = withNumber(m, DOWN, { record: true, copilotTrim });
    let up = false;
    fly(flight, 60, (r, t) => {
      up ||= !r.onWheels && r.agl > 20;
      return { throttle: t < 15 ? 1 : MIL, brake: false, gear: !up, flaps: t < 20 ? 0.5 : t < 35 ? 0 : t < 50 ? 1 : 0.5, pitch: P.wingsTakeoffPilot(r), roll: up ? P.wingsLevel(r) : 0 };
    });
    const out = { tape: flight.tape(), end: P.seen(flight) };
    flight.dispose();
    return out;
  };
  for (const copilotTrim of [false, true]) {
    const name = copilotTrim ? 'advanced' : 'simple', runs = {};
    for (const variant of VARIANTS) runs[variant] = flown(await module(variant), copilotTrim);
    const { tape, end } = runs.weh;
    report.line(`f4c flaps pitch, ${copilotTrim ? 'Advanced Trim' : 'Simple Trim'}: a ${tape.steps}-step tape with ${NUMBER} set to ${DOWN} at the start: a burner takeoff, the flaps Up, Full and 1/2 again; it ends at ${f0(end.kt)} kt and ${f0(end.ft)} ft`);
    assert.ok(end.ft > 500 && tape.sets.some(([n, value]) => n === NUMBER && value === DOWN), 'it flew, with the number in its start');
    assert.ok(bitEqual(runs.weh.tape.states, runs.jseh.tape.states).equal, 'both builds recorded the same flight');
    const { native, ensemble } = flyNative(tape, `flaps-pitch-f4c-${name}`);
    for (const variant of VARIANTS) {
      const whole = classB(native, flyWasm(await module(variant), tape, `flaps-pitch-f4c-${name}-${variant}-judged`, JUDGED, { stepByStep: true }), ensemble);
      say(`${variant} against native, whole flight: ${whole.refused ? `REFUSED: ${whole.refused}` : whole.pass ? 'pass' : 'FAIL'} (${whole.rowsJudged} rows)`);
      for (const col of whole.columns) say(`  ${col.column}: largest difference ${fmt(col.maxAbs)}; allowed ${fmt(col.allowed)} (line ${fmt(col.cap)}, native's own spread ${fmt(col.spread)})`);
      assert.ok(whole.pass, `${variant}: the whole flight against native`);
    }
  }
});
