// Advanced Trim, headless: milestone 4.5, pull request 11 (docs/milestones/4.5.md, section 6, "Copilot's Trim:
// the rule"; issue #103). The owner's rule (8 December 2026): the copilot takes off the tilt the pilot holds
// steady. He waits 1.5 s of steady flight (3 s to 0.0.46: feel round 2) with the tilt held outside its dead zone, then creeps his trim until the
// phone is inside the dead zone; he never trims nose-up to slower than the airplane's slowest trim speeds, nor
// while it is slower; held, the Trim button gives him the stabilator where it is, and on letting go that is the
// trim (in the air always, whatever the airplane is doing: the owner, 8 December 2026, after flying 0.0.45). The rule is in src/sim/assists.js ("The copilot's trim"), the two numbers the game writes in
// aircraft/simple/controls.xml ("Trim"), the card's numbers in aircraft/f4c/f4c.xml. Nothing of it is in the app
// yet: pull request 12 puts the switch and the button on the screen.
//
// Since milestone 5's feel round 1 (docs/milestones/5.md; the owner, 10 December 2026) the switch may be changed in
// flight (tests/trim-switch.test.js). The switch and the copilot's trim are then inputs at every step of every F-4C
// flight, nothing while it is off, so three readings below that said "not among the inputs" or "not on the tape" are
// replaced, each marked where it stood; the flights themselves are the same, bit for bit.
//
// This file holds the pull request's "done" lines. Each was written in the plan before anything was built and is
// not changed after a result; each test is named for its line, in the line's words. Advanced Trim is on unless a
// line says otherwise.
//
// How the lines are flown (section 6, "How the lines are flown"): the model pilot's hands go through the tilt
// (tests/checkride/tilt-pilot.js, throughTheTilt): the stick he wants becomes a lean of the phone, 25 degrees is
// all of it, and the 2 degree dead zone is taken out before it is sent. "Level" is the checkride's level pilot,
// "the nose held" its pilot who holds a pitch angle. "The tilt" a line measures is the lean that holds the stick
// sent (tiltForPitchStick: nothing inside the dead zone). "His trim does not move" is the same number in the
// flight's input from the first step of the line to the last. "The phone level would hold" is the speed the
// flight reports beside each state (Flight.trim).
//
// How each line is read, where its words leave a choice:
//   "the F-4C's checkride tape ... the same as before this pull request"   the checkride's circuit, recorded. Here
//                     it is flown again on a scratch copy of the control run with this pull request's lines taken
//                     out (the two numbers and the function that reads them): the same tape, bit for bit. The
//                     game's own side was a throwaway comparison, as pull request 6's was: the circuit's tape and a
//                     minute's takeoff of each airplane, the archived NASA F-4C among them, hashed on main before
//                     the first change and again at the end, on both builds: the same; and the same again with
//                     Advanced Trim asked for and the Trim button held, on every airplane but the F-4C.
//   "the archived NASA F-4C"   that throwaway comparison only: nothing in the regular tests reads the archive.
//   "on the numbers with 1/2 flaps"   parked, a second after the start, beside a flight on Simple Trim.
//   "nosewheel off and liftoff"   full back tilt from 80 knots (Wings' test pilot), in full afterburner: the
//                     nosewheel's last touch above 30 knots, and the first step from which no wheel touches for a
//                     second. It is the burner takeoff's own roll, below.
//   "the configuration sets nothing"   level at 250 knots and 5,000 ft; the Trim button gives the copilot the trim
//                     that holds it (so his trim is not nothing); then the phone level, the flaps to Full for 12 s
//                     and up for 12 s, the throttle full for 6 s and back for 6 s, the wings held level.
//   "steady at 600 knots and 500 ft"   level by JSBSim's own trim, the throttle left where that put it, the level
//                     pilot holding 500 ft for 25 s; then the stick at neutral for 30 s.
//   "a level burner run from 350 to 700 knots at 500 ft"   the throttle full from the first step, the level pilot
//                     holding 500 ft, until 700 knots; then 73% for 60 s. Flown on Simple Trim too, beside it.
//   "a burner takeoff"   full afterburner and full back tilt from 80 knots; from liftoff the nose pilot holds 10
//                     degrees up, the gear goes up 3 s after liftoff and the flaps from 220 knots.
//   "the pattern"     the checkride circuit's own numbers (tests/checkride/circuit.js): level at 1,500 ft and 250
//                     knots, the gear and full flaps put down and the throttle to idle, the height held to 150
//                     knots; then a 3 degree final at 150 for 30 s, the stick holding the path and the throttle the
//                     speed (the loops of simple-pilot.js, onFinal). "Within 20 s of starting down": to stay, from
//                     no later than 20 s; "then holds": at 20 s.
//   "a final flown at 140 knots"   the same flight carried on: the same final, the speed now 140, for 40 s; the
//                     back tilt left is the last 10 s. (See the result kept on record, below.)
//   "the slowest trim speed"   watched at every step of every flight this file flies with Advanced Trim on: at a
//                     step where his trim moves nose-up in the air, the speed the phone level would hold is not
//                     below the slowest trim speed for the flaps (where the flaps did not move in that step), and
//                     the wing is asked for no more lift than level flight at that speed takes ("judged by angle of
//                     attack", section 6: from JSBSim's own lift numbers).
//   "the stall, clean, idle, the height held from 300 knots"   at 10,000 ft, the level pilot, to the stall angle;
//                     the tilt held at the stall is the last step's; then full back tilt for 15 s, then let go.
//   "a loop from 450 knots"   at 5,000 ft, full throttle, 45% of the back stick held all the way round.
//   "a level turn"    at 350 knots and 5,000 ft, the level pilot, the throttle holding the speed; "flown 3 degrees
//                     either side": the bank asked swings 3 degrees each way, once in 10 s.
//   "trimmed for 600"   by the button: level at 600 knots, the button held half a second, let go at neutral.
//   "brought level over 1.5 s"   the stick eased in a straight line from where it was to neutral.
//   "the roll rate from full stick"   at 8,000 ft; the mean from 1.5 to 3 s of full roll stick.
//   "after it, full back tilt in 0.4 s"   a second after the button is let go, the stick in a straight line to
//                     full back; "half a second on": from the start of the pull.
//   "level at 160 knots clean" (feel round 1)   by JSBSim's own trim: slower than the slowest trim speed, so the
//                     button's is a nose-up trim the copilot would not make by himself.
//   "the stabilator stays ... where it was at the press" (feel round 1)   over every step the button is held and
//                     the two after it is let go, against the step it was pressed at.
//   "a pull", "a push" (feel round 1)   from level at 8,000 ft, the stick held 1.5 s (half of the back stick at
//                     300 knots, 45% at 450, 30% at 600; half of the forward stick), then the button for 1 s, the
//                     stick let go half way through it.
//   "the stick still flies the airplane"   on the runway: the stick is moved a tenth further back while the button
//                     is held, and the stabilator follows it.
//   "the wandering hand" (feel round 3)   the level pilot's hands through the tilt, as "level" is everywhere here,
//                     with the model pilot's hand wander added to the lean before the dead zone is taken out
//                     (tilt-pilot.js, wander: 1 degree, changing over 0.4 s; its three hands). "The tilt the pilot
//                     means" is the lean before the wander. "The speed flown" is the airspeed at that step; "past
//                     the one flown": further from the clean setting's 350 knots than the speed flown is.
//   "a gentle pull" (feel round 3)   level at 5,000 ft by JSBSim's own trim, then that much tilt held, the wings
//                     held level and the throttle left alone, for 8 s; the g is read from 1 s on.
//   "trimmed by the button at 160 knots clean and at the stall" (feel round 3)   as feel round 1's lines fly them:
//                     level at 160 knots, the button held half a second with the stick where it was, let go at
//                     neutral; and idle from 300 knots to the stall, full back tilt 3 s, the button 1 s. Then one
//                     step each of full forward tilt, full back, level and a tenth of the forward stick, and what
//                     the control run asks of the stabilator read back after it (simple/pitch-asked).
//   "on 0.0.47's control run" (feel round 3)   a scratch copy of the control run with feel round 3's stretch of
//                     the forward half taken out, as "before this pull request" is flown above.
//   "the same controls sent twice"   every step's controls given to the flight twice: the same flight.
//   "a tape of a flight with his trim moving and the button held"   a burner takeoff, levelled at MIL, his trim
//                     moving all the way, then the button held as the phone is brought level: both builds, and
//                     native JSBSim in GitHub.
//
// One result is kept on record. "A final flown at 140 knots" was first flown as a pattern of its own, slowed level
// straight to 140 and then down the final: 13.2 degrees of back tilt were left with the pilot, against the line's
// 2.5 to 6. Slowing 4 knots a second gives the copilot no 3 steady seconds above 150 knots, and below it he does
// not trim nose-up at all: that is his rule, not a fault. Read as the same flight carried on (the 150 knot final,
// then flown at 140), the trim the 150 final left him holds 153.7 knots and 4.6 degrees of back tilt are left, the
// planning flights' own figure to the tenth; so that is how they were flown, and how the line is read here.
//
// Feel round 3 (docs/milestones/4.5.md; the owner, 9 December 2026): the copilot judges the g and the tilt's side
// over the wait as a whole, and takes off only the tilt that is holding the airplane; full forward tilt gives the
// whole push whatever the trim. Its lines are at the foot, flown by a hand that wanders.
//
// A second result is kept on record, and its line REPLACED in feel round 3. Pull request 11's "A burner takeoff
// ... He first trims between 3 and 8 s after liftoff" was met to 0.0.47 (4.9 s with the 3 s wait, 3.4 s with
// 1.5 s). On feel round 3's rule it is NOT MET: he first trims 2.66 s after liftoff. The 3 was pull request 11's 3
// s wait; with feel round 2's 1.5 s wait the line stood only because the g of the rotation, judged at each step,
// kept starting the wait again, and the owner's rule now judges the g over the wait as a whole. The line was wrong
// for that rule, and the plan says so. Its replacement, written before this file was run: "He first trims no
// sooner than 1.5 s after liftoff and within 8 s." The takeoff's other lines stand as they were written.
//
// Every measured number is printed and kept in jsbsim/build/results/checkride-f4c-copilot-trim.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BUILDS, homeOf as pageHomeOf } from '../src/fdm.js';
import { C172P } from '../src/sim/aircraft/c172p.js';
import { C172X } from '../src/sim/aircraft/c172x.js';
import { F16 } from '../src/sim/aircraft/f16.js';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { Lately, TRIM as RULE } from '../src/sim/assists.js';
import { buildPack } from '../src/sim/files.js';
import { flightRun } from '../src/sim/flight-run.js';
import { DT, Flight, PARKED, parkedFor } from '../src/sim/game.js';
import { WorkerClient, createHandler } from '../src/sim/worker-handler.js';
import { bitEqual, classB, fmt } from '../jsbsim/tests/lib/compare.js';
import { Report } from '../jsbsim/tests/lib/harness.js';
import { VARIANTS, loadVariant } from '../jsbsim/tests/lib/node.js';
import { flyCircuit } from './checkride/circuit.js';
import { bytesOf, moduleWith, mount } from './checkride/files.js';
import * as P from './checkride/simple-pilot.js';
import { JUDGED, flyNative, flyWasm } from './checkride/tape.js';
import { PILOT, leanFor, nosePilot, pathOf, pitchStickHeld, throughTheTilt, tiltForPitchStick, wander, wantedFor } from './checkride/tilt-pilot.js';
import { madeUpTimer } from './made-up-timer.js';

const A = F4C, DEG = 180 / Math.PI, MIL = A.mil;
const f0 = (x) => x.toFixed(0), f1 = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2), f3 = (x) => x.toFixed(3), f4 = (x) => x.toFixed(4);
const file = bytesOf(A, A.files[0]).toString();
const declared = (name) => Number(file.match(new RegExp(`<property value="([^"]+)"> ${name} </property>`))[1]);
/** The copilot's trim and its switch, as JSBSim has them (aircraft/simple/controls.xml). */
const TRIM = A.assists.copilotTrim.to, ON = A.assists.copilotTrim.on;
/** The card's slowest trim speeds, knots, by flap setting; on straight lines between. */
const SLOWEST = [[0, declared('copilot/slowest-trim-kt')], [0.5, declared('copilot/slowest-trim-half-flaps-kt')], [1, declared('copilot/slowest-trim-landing-kt')]];
const slowestAt = (flaps) => {
  for (let i = 1; i < SLOWEST.length; i++) if (flaps <= SLOWEST[i][0]) return SLOWEST[i - 1][1] + (SLOWEST[i][1] - SLOWEST[i - 1][1]) * (flaps - SLOWEST[i - 1][0]) / (SLOWEST[i][0] - SLOWEST[i - 1][0]);
  return SLOWEST.at(-1)[1];
};
const STALL_CLEAN = declared('simple/stall-clean-kt'), LIFT_SLOPE = declared('simple/lift-slope');

const report = new Report('checkride-f4c-copilot-trim');
test.after(() => report.save());
const say = (line) => report.line(`  ${line}`);
const loaded = {};
const module = (variant = 'weh', aircraft = A) => (loaded[`${variant} ${aircraft.model}`] ??= moduleWith(aircraft, variant));

/** "The slowest trim speed": what the watch saw, over every flight of this file that flies Advanced Trim. */
const WATCH = { steps: 0, noseUp: 0, noseDown: 0, margin: Infinity, slowestHeld: { 0: Infinity, 0.5: Infinity, 1: Infinity } };
const trimOf = (flight) => flight.inputs[flight.inputNames.indexOf(TRIM)];

/**
 * Flies like the checkride's `fly` (simple-pilot.js): before every step `pilot(r, t)` sees the flight and gives
 * controls, or nothing, or false to stop. Each row is what the pilot saw, and after the step: the stick sent, the
 * tilt that holds it (degrees, back positive), the copilot's trim, what the flight says of it, and the throttle.
 * On a flight that flies Advanced Trim every step is watched for the slowest trim speed (the header).
 */
function fly(flight, seconds, pilot = () => null) {
  const rows = [], watched = flight.copilotTrim;
  for (let k = 0; k < Math.round(seconds / DT); k++) {
    const r = P.seen(flight), controls = pilot(r, k * DT);
    if (controls === false) break;
    if (controls) flight.fly(controls);
    const was = watched ? trimOf(flight) : 0, flaps = watched ? flight.get('fcs/flap-pos-norm') : 0, lift = watched ? LIFT_SLOPE * r.alpha / DEG + flight.get('simple/lift-flaps') : 0;
    assert.equal(flight.step(1), 0, `JSBSim stopped: ${flight.fdm.lastError()}`);
    assert.equal(flight.ended, null, 'the flight goes on');
    const trim = watched ? trimOf(flight) : null, says = flight.trim;
    if (watched) {
      WATCH.steps++;
      if (trim < was) WATCH.noseDown++;
      if (trim > was && !r.onWheels && !says.has) {   // the Trim button's trim is the pilot's own (feel round 1)
        WATCH.noseUp++;
        const slowest = slowestAt(flaps), most = flight.get('simple/lift-max') * (STALL_CLEAN / slowest) ** 2;
        assert.ok(lift <= most + 1e-9, `he trimmed nose-up at ${r.kt} kt with the wing asked for ${lift} of lift: more than level flight at ${slowest} kt takes (${most})`);
        if (flight.get('fcs/flap-pos-norm') === flaps) {
          assert.ok(says.knots >= slowest - 1e-6, `he trimmed nose-up to ${says.knots} kt, flaps ${flaps}: slower than ${slowest}`);
          WATCH.margin = Math.min(WATCH.margin, says.knots - slowest);
          if (flaps in WATCH.slowestHeld) WATCH.slowestHeld[flaps] = Math.min(WATCH.slowestHeld[flaps], says.knots);
        }
      }
    }
    const sent = flight.controls.pitch;
    rows.push({ ...r, sent, tilt: tiltForPitchStick(sent), trim, says, throttle: flight.controls.throttle });
  }
  return rows;
}
const least = (rows, f) => Math.min(...rows.map(f)), most = (rows, f) => Math.max(...rows.map(f));
const span = (rows, f, show = f2) => `${show(least(rows, f))} to ${show(most(rows, f))}`;
const back = (deg) => `${f2(Math.abs(deg))} degrees ${deg < 0 ? 'forward' : 'back'}`;
/** How many times his trim changed over the rows. */
const moved = (rows) => rows.filter((r, i) => i > 0 && r.trim !== rows[i - 1].trim).length;
/** In the air at a height and speed, level and steady by JSBSim's own trim, on Advanced Trim (or, told so, on Simple Trim). */
const inTheAir = (m, heightFt, knots, copilotTrim = true) => P.inTheAir(m, A, heightFt, knots, { copilotTrim });
/** The level pilot's hands through the tilt, from the stick the flight was trimmed with. */
const levelHands = (flight, heightFt) => { const level = P.levelPilot(heightFt, wantedFor(flight.trimmed.pitch)); return (r) => throughTheTilt(level(r)); };

// ---- off, and the airplanes without it ----

/**
 * The control run as it was before this pull request: the function that reads the two numbers taken out, and the
 * stick's neutral reading the rigging's trim, as it did. (To 0.0.52 the two numbers' declarations were taken out too.
 * Since milestone 5's feel round 1 the game writes both at every step of every F-4C flight, nothing while the switch is
 * off, and JSBSim refuses an input no file declares; so they stay, declared as nothing, with nothing reading them.)
 */
function controlRunBefore() {
  const path = A.files.find((name) => name.endsWith('simple/controls.xml')), now = bytesOf(A, path).toString();
  const without = now
    .replace(/ <function name="simple\/trim">[\s\S]*?<\/function>\n/, '')
    .replaceAll('<property> simple/trim </property>', '<property> simple/rigging-trim </property>');
  assert.ok(now.includes('<property value="0"> fcs/copilot-trim-on </property>') && now.includes('<property value="0"> fcs/copilot-trim-norm </property>'), 'the control run declares both numbers as nothing');
  assert.ok(!/<property> fcs\/copilot-trim/.test(without) && !without.includes('simple/trim"') && !without.includes('> simple/trim <'), 'in the scratch copy nothing reads either number, and the function is gone');
  assert.equal(now.split('<property> simple/trim </property>').length - 1, 3, 'the stick\'s neutral reads the trim in three places');
  return { path, without };
}

/** A minute's crude takeoff, recorded (as tests/tape.test.js flies it), with `more` sent beside every control and `options` at the start. */
function crudeTakeoff(m, aircraft, rotateKt, more = {}, options = {}) {
  const flight = Flight.start(m, aircraft, { record: true, ...options });
  let airborne = false;
  for (let step = 0; step < 60 / DT; step++) {
    const knots = flight.value('velocities/vc-kts'), pitch = flight.value('attitude/theta-rad') * DEG, bank = flight.value('attitude/phi-rad');
    airborne ||= flight.value('position/h-agl-ft') > aircraft.standingFt + 5;
    flight.fly({ throttle: 1, brake: false, pitch: airborne ? P.clamp(0.08 * (8 - pitch), -1, 1) : knots > rotateKt ? 0.3 : 0, roll: airborne ? P.clamp(-2 * bank, -1, 1) : 0, ...more });
    assert.equal(flight.step(1), 0);
  }
  const out = { tape: flight.tape(), controls: { ...flight.controls }, agl: flight.value('position/h-agl-ft'), copilotTrim: flight.copilotTrim, says: flight.trim };
  flight.dispose();
  return out;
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

test('f4c copilot\'s trim: a ninth control, the Trim button, and a start option, on an airplane whose settings give them, and on no other', async () => {
  assert.deepEqual(A.controls.trim, { to: [] }, 'the F-4C has the control: it drives no command of JSBSim\'s, the copilot reads it');
  assert.deepEqual(parkedFor(A), { ...PARKED, flaps: 0.5, rudder: 0, trim: false }, 'and is parked with it let go');
  assert.ok(!('trim' in PARKED), 'the parked controls every airplane shares have no Trim button');
  for (const aircraft of [C172X, C172P, F16]) {
    assert.ok(!('trim' in aircraft.controls) && !aircraft.assists?.copilotTrim, `${aircraft.model} has neither the control nor the setting`);
    assert.ok(!('trim' in parkedFor(aircraft)), `${aircraft.model} is parked as it always was`);
  }
  // The card's numbers, each where the plan put it.
  // To 0.0.55 takeoff trim was a number of its own in the file, copilot/takeoff-trim-kt, held here to the half-flap trim speed, with
  // copilot/takeoff-trim-flaps-norm. Since milestone 6 (docs/milestones/6.md, pull request 3) the copilot reads the half-flap trim
  // speed itself, and his settings say where the flaps are there.
  assert.equal(A.assists.copilotTrim.takeoff.knots, 'simple/trim-speed-half-flaps-kt', 'takeoff trim is the trim Simple Trim holds on 1/2 flaps');
  assert.equal(A.assists.copilotTrim.takeoff.flaps, parkedFor(A).flaps, 'at the flaps the flight starts with');
  assert.deepEqual(SLOWEST.map(([, knots]) => knots), [174, 156.7, 150], 'the slowest trim speeds: 174 knots clean, 156.7 at 1/2, 150 at Full (175, 155 and 150 to 0.0.62; restated at the owner\'s word, #161: docs/milestones/6.5.md, pull request 4)');
  // Read back in JSBSim: off, both numbers read nothing and are not the game's to write; on, the switch is set from the start.
  const m = await module();
  const off = Flight.start(m, A), on = Flight.start(m, A, { copilotTrim: true });
  // To 0.0.52 this read "off unless told: no trim of the copilot's among the inputs". Since milestone 5's feel round 1 (docs/milestones/5.md)
  // the switch may be changed in flight, so the switch and his trim are inputs of every F-4C flight, written as nothing while it is off.
  assert.ok(off.copilotTrim === false && off.trim === null && off.inputNames.includes(TRIM) && off.inputNames.includes(ON), 'off unless told: nothing said of the copilot\'s trim; it and the switch are among the inputs, as nothing');
  assert.ok(off.get(ON) === 0 && off.get(TRIM) === 0, 'and both numbers read nothing');
  assert.ok(on.copilotTrim === true && on.inputNames.includes(TRIM) && on.get(ON) === 1, 'on: his trim is an input, and the switch reads 1');
  assert.deepEqual(Object.keys(on.trim), ['has', 'trimming', 'knots', 'can'], 'and the flight says whether he has the stabilator, which way he trims and the speed the phone level would hold');
  off.dispose(); on.dispose();
  say(`the F-4C's ninth control: trim, held or not, read by the copilot alone; Advanced Trim is a start option, off unless told; the card: takeoff trim ${declared(A.assists.copilotTrim.takeoff.knots)} kt at flaps ${A.assists.copilotTrim.takeoff.flaps}, slowest trim speeds ${SLOWEST.map(([flaps, knots]) => `${knots} kt at flaps ${flaps}`).join(', ')}`);
});

test('f4c copilot\'s trim: "Off is Simple Trim, untouched. With Copilot\'s Trim off, the F-4C\'s checkride tape is the same to the last digit as before this pull request, and the copilot\'s trim reads nothing at every step."', async () => {
  const read = { on: new Set(), trim: new Set(), says: new Set() };
  const now = flyCircuit(await module(), A, { record: true, watch: (flight) => { read.on.add(flight.get(ON)); read.trim.add(flight.get(TRIM)); read.says.add(flight.trim); } });
  assert.ok(now.marks.stopped && now.ended === null && now.touchdowns.length > 0, 'the circuit was flown to a stop');
  assert.deepEqual([[...read.on], [...read.trim], [...read.says]], [[0], [0], [null]], 'the switch and the copilot\'s trim read nothing at every step, and the flight says nothing of them');
  // To 0.0.52 this read "neither is on the tape". Since milestone 5's feel round 1 both are among the tape's inputs, nothing at every
  // step, so that a switch changed in flight is on the tape; the start still sets neither. The flight itself is the same, bit for bit:
  // below, and docs/milestones/5.md, "Feel round 1", line 8, against 0.0.52 itself.
  const columnOf = (name) => { const c = now.tape.ins.indexOf(name), w = now.tape.ins.length; return Array.from({ length: now.tape.steps }, (_, row) => now.tape.inputs[row * w + c]); };
  assert.ok(now.tape.ins.includes(ON) && now.tape.ins.includes(TRIM) && columnOf(ON).every((x) => x === 0) && columnOf(TRIM).every((x) => x === 0), 'both are on the tape, as nothing at every step');
  assert.ok(!now.tape.sets.some(([name]) => name === ON || name === TRIM), 'and the start sets neither');
  // The same circuit on the control run as it was.
  const { path, without } = controlRunBefore(), scratch = mount(await loadVariant('weh'), A);
  scratch.writeFile(`/data/${path}`, without);
  const before = flyCircuit(scratch, A, { record: true });
  sameTape(before.tape, now.tape, 'the circuit on the control run without Copilot\'s Trim');
  // The Trim button, held all the way, on a flight that does not fly Advanced Trim: the control is taken and moves nothing.
  for (const variant of VARIANTS) {
    const m = await module(variant), plain = crudeTakeoff(m, A, 150), held = crudeTakeoff(m, A, 150, { trim: true });
    assert.ok(plain.agl > 100 && held.controls.trim === true && held.copilotTrim === false && held.says === null);
    sameTape(plain.tape, held.tape, `${variant}: the Trim button held on Simple Trim`);
  }
  say(`Advanced Trim off: the circuit's ${now.tape.steps}-step tape is the same, bit for bit, on a scratch copy of the control run without this pull request's lines; ${ON} and ${TRIM} read 0 at every step; a takeoff with the Trim button held all the way is the same tape as without`);
});

test('f4c copilot\'s trim: "An airplane without the setting or the control flies and tapes the same to the last digit (the Cessnas, the F-16, the archived NASA F-4C)."', async () => {
  for (const variant of VARIANTS) {
    for (const [aircraft, rotateKt] of [[C172X, 55], [C172P, 55], [F16, 150]]) {
      const m = await module(variant, aircraft), plain = crudeTakeoff(m, aircraft, rotateKt), asked = crudeTakeoff(m, aircraft, rotateKt, { trim: true }, { copilotTrim: true });
      assert.ok(plain.agl > 100, `${aircraft.model} flew: ${plain.agl} ft up at the end`);
      assert.ok(asked.copilotTrim === false && asked.says === null, 'asked for Copilot\'s Trim, it does not fly it');
      assert.ok(!('trim' in asked.controls), 'a Trim button it is sent is not taken');
      assert.ok(!plain.tape.ins.includes(TRIM));
      sameTape(plain.tape, asked.tape, `${variant}, ${aircraft.model}`);
      say(`${variant}, ${aircraft.model}: a ${plain.tape.steps}-step takeoff started with Advanced Trim asked for and the Trim button held at every step is the same tape, bit for bit, as without`);
    }
  }
  say('the archived NASA F-4C: compared by throwaway flights, as nothing here reads the archive (the header)');
});

// ---- the takeoff ----

/**
 * A burner takeoff: full afterburner, full back tilt from 80 knots; from liftoff `nose(r)` is the stick, the gear
 * goes up 3 s after liftoff and the flaps from 220 knots. Flown until `seconds` after liftoff. Returns the rows from
 * liftoff, where the nosewheel left, and the parked flight's readings a second after the start.
 */
function burnerTakeoff(m, { copilotTrim = true, seconds = 45 } = {}) {
  const flight = Flight.start(m, A, { copilotTrim }), hold = nosePilot(10);
  const parked = fly(flight, 1).at(-1);
  let clear = 0, off = null, nose = null;
  const rows = fly(flight, 120, (r) => {
    if (!nose && r.kt > 30 && !r.touching.includes('nose wheel')) nose = r;
    if (off === null) { clear = r.onWheels ? 0 : clear + 1; if (clear >= 1 / DT) off = r.t - (clear - 1) * DT; }
    if (off !== null && r.t - off >= seconds) return false;
    const airborne = !r.onWheels, since = off ?? (airborne ? r.t - (clear - 1) * DT : null);
    return { throttle: 1, brake: false, gear: !(since !== null && r.t - since >= 3), flaps: airborne && r.kt >= 220 ? 0 : 0.5, pitch: airborne ? throughTheTilt(hold(r)) : r.kt > 80 ? 1 : 0, roll: airborne ? P.wingsLevel(r) : 0 };
  });
  flight.dispose();
  const air = rows.filter((r) => r.t >= off - 1e-9);
  return { parked, nose, off: air[0], air, since: (r) => r.t - air[0].t };
}

test('f4c copilot\'s trim: "Takeoff trim. On the numbers with 1/2 flaps the trim is where Simple Trim has it there: the phone level would hold 200 knots within 5. Nosewheel off and liftoff within 0.5 knot of 148.4 and 177.9."', async () => {
  const m = await module(), his = burnerTakeoff(m, { seconds: 2 }), simple = burnerTakeoff(m, { copilotTrim: false, seconds: 2 });
  say(`parked on the numbers, 1/2 flaps: the stabilator ${f3(his.parked.elevator)} degrees on Advanced Trim and ${f3(simple.parked.elevator)} on Simple Trim; the phone level would hold ${f1(his.parked.says.knots)} kt (the line: 200 within 5); the nosewheel off at ${f2(his.nose.kt)} kt, airborne at ${f2(his.off.kt)} kt (the line: within 0.5 of 148.4 and 177.9; on Simple Trim ${f2(simple.nose.kt)} and ${f2(simple.off.kt)})`);
  assert.ok(Math.abs(his.parked.elevator - simple.parked.elevator) < 1e-9, 'the stabilator is where Simple Trim has it');
  assert.ok(Math.abs(his.parked.says.knots - 200) <= 5, `the phone level would hold ${his.parked.says.knots} kt`);
  assert.ok(his.parked.says.has === false && his.parked.says.trimming === 0, 'on the ground he does not trim, and does not have the stabilator');
  assert.ok(Math.abs(his.nose.kt - 148.4) <= 0.5, `the nosewheel off at ${his.nose.kt} kt`);
  assert.ok(Math.abs(his.off.kt - 177.9) <= 0.5, `airborne at ${his.off.kt} kt`);
});

test('f4c copilot\'s trim: "A burner takeoff, the nose held 10° up for 45 s, gear up at 3 s, flaps up from 220 knots. He first trims no sooner than 1.5 s after liftoff and within 8 s (feel round 3; it replaces \'between 3 and 8 s\', not met on its rule: the header). After liftoff the back tilt is never more than 4° and the forward tilt never more than 9°; from 35 to 45 s it is under 4.5°."', async () => {
  const m = await module();
  for (const copilotTrim of [true, false]) {
    const t = burnerTakeoff(m, { copilotTrim }), air = t.air, late = air.filter((r) => t.since(r) >= 35), end = air.at(-1);
    const first = copilotTrim ? air.find((r, i) => i > 0 && r.trim !== air[i - 1].trim) : null;
    say(`${copilotTrim ? 'Copilot\'s Trim' : 'Simple Trim, the same pilot'}: airborne at ${f1(t.off.kt)} kt; ${copilotTrim ? `he first trims ${f2(t.since(first))} s after liftoff (the line: 1.5 to 8; flown 2.66. Pull request 11's line, 3 to 8, is ${t.since(first) >= 3 ? 'met' : 'NOT MET'}: replaced in feel round 3, the header); ` : ''}after liftoff the most back tilt ${f2(Math.max(0, most(air, (r) => r.tilt)))} degrees and the most forward ${f2(Math.max(0, -least(air, (r) => r.tilt)))} (the lines: 4 and 9; flown 1.5 and 7.0); from 35 to 45 s ${span(late, (r) => Math.abs(r.tilt))} degrees (the line: under 4.5; flown 1.8 to 3.2), ${f0(end.kt)} kt at ${f0(end.ft)} ft at the end, the nose ${span(late, (r) => r.pitch, f1)} degrees up`);
    if (!copilotTrim) continue;
    assert.ok(first && t.since(first) >= RULE.waitSeconds && t.since(first) <= 8, `he first trims ${first && t.since(first)} s after liftoff`);
    assert.ok(most(air, (r) => r.tilt) <= 4, `back tilt ${most(air, (r) => r.tilt)} degrees`);
    assert.ok(-least(air, (r) => r.tilt) <= 9, `forward tilt ${-least(air, (r) => r.tilt)} degrees`);
    assert.ok(most(late, (r) => Math.abs(r.tilt)) < 4.5, `from 35 to 45 s: ${most(late, (r) => Math.abs(r.tilt))} degrees`);
    assert.ok(late.every((r) => Math.abs(r.pitch - 10) < 2), 'the nose was held 10 degrees up');
  }
});

// ---- in the air ----

test('f4c copilot\'s trim: "The configuration sets nothing. In the air with the tilt inside the dead zone, the flaps run from Up to Full and back and the afterburner is lit and cancelled: the copilot\'s trim does not move, and the stabilator at neutral stays within 0.01° of where it was."', async () => {
  const flight = inTheAir(await module(), 5000, 250), stick = flight.trimmed.pitch, power = flight.trimmed.throttle, seen = { flaps: new Set(), lit: false };
  fly(flight, 1, (r) => ({ throttle: power, pitch: stick, roll: P.wingsLevel(r) }));
  fly(flight, 0.5, (r) => ({ throttle: power, trim: true, pitch: stick, roll: P.wingsLevel(r) }));
  const from = fly(flight, 1, (r) => ({ throttle: power, trim: false, pitch: 0, roll: P.wingsLevel(r) })).at(-1);
  const watch = (controls) => (r) => { seen.flaps.add(flight.get('fcs/flap-pos-norm')); seen.lit ||= flight.get('fcs/afterburner-lit-norm') > 0; return { ...controls, pitch: 0, roll: P.wingsLevel(r) }; };
  const rows = [...fly(flight, 12, watch({ flaps: 1 })), ...fly(flight, 12, watch({ flaps: 0 })), ...fly(flight, 6, watch({ throttle: 1 })), ...fly(flight, 6, watch({ throttle: power }))];
  const end = flight.get('fcs/flap-pos-norm');
  flight.dispose();
  // After the step it is read: the stabilator of each row is the step before's, so the first row's is `from`'s own.
  say(`at 250 kt, his trim ${f3(from.trim)} (the button, from ${back(tiltForPitchStick(stick))} held), then the phone level: the flaps to Full and back, the afterburner lit and cancelled (${f0(least(rows, (r) => r.kt))} to ${f0(most(rows, (r) => r.kt))} kt, ${span(rows, (r) => r.g)} g): his trim ${span(rows, (r) => r.trim, f3)}, the stabilator ${span(rows, (r) => r.elevator, f3)} degrees (${f3(from.elevator)} before); the speed the phone level would hold went from ${span(rows, (r) => r.says.knots, f1)} kt with the flaps: the pilot's own`);
  assert.ok(Math.abs(from.trim) > 0.05 && from.says.has === false, 'his trim is not nothing, and he has let the stabilator go');
  assert.ok(seen.flaps.has(1) && seen.flaps.has(0) && end === 0 && seen.lit, 'the flaps went to Full and back up, and the afterburner lit');
  assert.ok(most(rows, (r) => r.kt) < 400, 'below corner speed (423 knots) throughout');
  assert.ok(rows.every((r) => r.trim === from.trim && r.says.trimming === 0), 'his trim does not move');
  assert.ok(rows.every((r) => Math.abs(r.elevator - from.elevator) <= 0.01), `the stabilator stays within 0.01 degrees (${span(rows, (r) => r.elevator - from.elevator, f3)})`);
});

test('f4c copilot\'s trim: "Steady at 600 knots and 500 ft, 9° of forward tilt held, from the clean setting. He first trims no sooner than 1.5 s. The tilt held is under 4° within 20 s and inside 2.5° to stay by 25 s. On the way the height stays within 150 ft and the g between 0.75 and 1.25. Then the phone left level for 30 s: within 15 knots of 600 and within 300 ft."', async () => {
  const flight = inTheAir(await module(), 500, 600), power = flight.trimmed.throttle, held = tiltForPitchStick(flight.trimmed.pitch), hands = levelHands(flight, 500);
  const rows = fly(flight, 25, (r) => ({ throttle: power, pitch: hands(r), roll: P.wingsLevel(r) }));
  const first = rows.findIndex((r) => r.trim !== 0) * DT, under4 = rows.findIndex((r) => Math.abs(r.tilt) < 4) * DT, inside = (rows.findLastIndex((r) => Math.abs(r.tilt) >= 2.5) + 1) * DT, end = rows.at(-1);
  const level = fly(flight, 30, (r) => ({ throttle: power, pitch: 0, roll: P.wingsLevel(r) }));
  flight.dispose();
  say(`level at 600 kt and 500 ft from the clean setting, ${back(held)} held: he first trims at ${f2(first)} s (the line: no sooner than 1.5; with the 3 s wait of 0.0.44 to 0.0.46, flown 3.00); the tilt is under 4 degrees at ${f2(under4)} s (the line: within 20; flown 15.1) and inside 2.5 to stay from ${f2(inside)} s (the line: by 25; flown 16.8); the height ${span(rows, (r) => r.ft, f1)} ft (the line: within 150 of 500), ${span(rows, (r) => r.g)} g (the line: 0.75 to 1.25); his trim ${f3(end.trim)}, the phone level would hold ${f1(end.says.knots)} kt`);
  say(`then the phone level for 30 s: ${span(level, (r) => r.kt, f1)} kt, ${span(level, (r) => r.ft, f1)} ft (the lines: within 15 of 600, within 300 ft; flown 598 to 599 kt, 141 ft up)`);
  assert.ok(held < -8 && held > -10, `the tilt that holds 600 knots at the clean setting: ${held} degrees`);
  assert.ok(first >= RULE.waitSeconds - 1e-9 && RULE.waitSeconds === 1.5, `he first trims at ${first} s`);
  assert.ok(rows.every((r, i) => i === 0 || r.trim <= rows[i - 1].trim), 'and only nose-down');
  assert.ok(under4 >= 0 && under4 <= 20, `under 4 degrees at ${under4} s`);
  assert.ok(inside <= 25, `inside 2.5 degrees to stay from ${inside} s`);
  assert.ok(rows.every((r) => Math.abs(r.ft - 500) <= 150), 'the height within 150 ft');
  assert.ok(rows.every((r) => r.g >= 0.75 && r.g <= 1.25), 'the g between 0.75 and 1.25');
  assert.ok(level.every((r) => Math.abs(r.kt - 600) <= 15 && Math.abs(r.ft - end.ft) <= 300 && Math.abs(r.ft - 500) <= 300), 'the phone level: within 15 knots of 600 and within 300 ft');
});

test('f4c copilot\'s trim: "A level burner run from 350 to 700 knots at 500 ft. The tilt is never more than 7.5° and is more than 4° for less than 22 s. Then the throttle to 73% and the height held for 60 s: never more than 5°."', async () => {
  const m = await module();
  for (const copilotTrim of [true, false]) {
    const flight = inTheAir(m, 500, 350, copilotTrim), hands = levelHands(flight, 500);
    const run = fly(flight, 120, (r) => (r.kt >= 700 ? false : { throttle: 1, pitch: hands(r), roll: P.wingsLevel(r) }));
    const hold = fly(flight, 60, (r) => ({ throttle: 0.73, pitch: hands(r), roll: P.wingsLevel(r) }));
    flight.dispose();
    const tilt = (r) => Math.abs(r.tilt), top = run.reduce((a, r) => (tilt(r) > tilt(a) ? r : a)), over4 = run.filter((r) => tilt(r) > 4).length * DT, after = hold.reduce((a, r) => (tilt(r) > tilt(a) ? r : a));
    say(`${copilotTrim ? 'Copilot\'s Trim' : 'Simple Trim, the same pilot'}: 350 to 700 kt in ${f1(run.length * DT)} s, the height ${span(run, (r) => r.ft, f0)} ft: the most tilt ${back(top.tilt)} at ${f0(top.kt)} kt, more than 4 degrees for ${f1(over4)} s; then 73% throttle for 60 s (to ${f0(hold.at(-1).kt)} kt): the most ${back(after.tilt)}, ${back(hold.at(-1).tilt)} at the end ${copilotTrim ? '(the lines: 7.5, less than 22 s, 5; flown 6.0 at 493 kt, 16 of 36 s, 3.6)' : '(the planning flights: 7.7 at 700 kt, 28 s, 11.8 at most and 9.0 for good)'}`);
    if (!copilotTrim) continue;
    assert.ok(run.at(-1).kt >= 699 && run.every((r) => Math.abs(r.ft - 500) < 150), 'the run was flown level to 700 knots');
    assert.ok(tilt(top) <= 7.5, `the most tilt ${tilt(top)} degrees`);
    assert.ok(over4 < 22, `more than 4 degrees for ${over4} s`);
    assert.ok(tilt(after) <= 5, `then never more than ${tilt(after)} degrees`);
  }
});

test('f4c copilot\'s trim: "The pattern. Slowed level with gear and full flaps, then down a 3° final at 150 knots: the back tilt is under 4° within 20 s of starting down and the phone level then holds 150 to 160 knots. A final flown at 140 knots: he trims no slower than 150, and 2.5° to 6° of back tilt is left with the pilot."', async () => {
  const m = await module();
  for (const copilotTrim of [true, false]) {
    const flight = inTheAir(m, 1500, 250, copilotTrim), level = P.levelPilot(1500, wantedFor(flight.trimmed.pitch));
    let wanted = 0;
    const slow = fly(flight, 120, (r) => { if (r.kt <= 150) return false; wanted = level(r); return { throttle: 0, gear: true, flaps: 1, pitch: throughTheTilt(wanted), roll: P.wingsLevel(r) }; });
    // The final: the loops of simple-pilot.js, onFinal, their stick through the tilt.
    let trim = wanted, nose = P.seen(flight).pitch - 3, power = 0.5;
    const final = (knots) => (r) => {
      const high = -3 - pathOf(flight, r);
      nose = P.clamp(nose + 0.5 * DT * high, -15, 25);
      const off = nose + high - r.pitch;
      trim = P.clamp(trim + 0.03 * DT * off, -1, 1);
      power = P.clamp(power + 0.006 * DT * (knots - r.kt), 0, 1);
      return { throttle: P.clamp(power + 0.03 * (knots - r.kt), 0, 1), pitch: throughTheTilt(P.clamp(trim + 0.06 * off - 0.025 * r.pitchRate, -1, 1)), roll: P.wingsLevel(r) };
    };
    const down = fly(flight, 30, final(150)), at20 = down[Math.round(20 / DT)], under4 = (down.findLastIndex((r) => Math.abs(r.tilt) >= 4) + 1) * DT;
    const slower = fly(flight, 40, final(140)), last = slower.filter((r, i) => i * DT >= 30);
    flight.dispose();
    say(`${copilotTrim ? 'Copilot\'s Trim' : 'Simple Trim, the same pilot'}: from 250 kt at 1,500 ft, gear and full flaps down at idle, level to 150 kt in ${f1(slow.length * DT)} s (the tilt ${span(slow, (r) => r.tilt)} degrees, back positive; ${span(slow, (r) => r.ft, f0)} ft)${copilotTrim ? `, his trim then holding ${f1(slow.at(-1).says.knots)} kt` : ''}; down the 3 degree final at 150: the tilt under 4 degrees to stay from ${f1(under4)} s, ${back(down[Math.round(10 / DT)].tilt)} at 10 s, ${back(at20.tilt)} at 20 s${copilotTrim ? `, the phone level then holding ${f1(at20.says.knots)} kt (the lines: within 20 s; 150 to 160; flown 2.6 degrees at 10 s, 156 kt)` : ''}; at 30 s ${back(down.at(-1).tilt)}${copilotTrim ? ` and ${f1(down.at(-1).says.knots)} kt` : ''}`);
    say(`  the same final then flown at 140 kt: over its last 10 s ${span(last, (r) => r.kt, f1)} kt down ${span(last, (r) => -pathOf(flight, r))} degrees, the back tilt ${span(last, (r) => r.tilt)} degrees${copilotTrim ? `; the phone level would hold ${span(slower, (r) => r.says.knots, f1)} kt (the lines: no slower than 150; 2.5 to 6 degrees; flown 4.6)` : ''}`);
    if (!copilotTrim) continue;
    assert.ok(slow.every((r) => Math.abs(r.ft - 1500) < 200), 'slowed level');
    assert.ok(under4 <= 20 && Math.abs(at20.tilt) < 4, `the back tilt under 4 degrees from ${under4} s (${at20.tilt} at 20 s)`);
    assert.ok(at20.says.knots >= 150 && at20.says.knots <= 160, `the phone level then holds ${at20.says.knots} kt`);
    assert.ok(Math.abs(down.at(-1).kt - 150) < 2 && last.every((r) => Math.abs(r.kt - 140) < 2 && Math.abs(pathOf(flight, r) + 3) < 0.5), 'the finals were flown: 150 and then 140 knots, 3 degrees down');
    assert.ok(slower.every((r) => r.says.knots >= 150), `at 140 knots he trims no slower than 150 (${least(slower, (r) => r.says.knots)})`);
    assert.ok(last.every((r) => r.tilt >= 2.5 && r.tilt <= 6), `back tilt left with the pilot: ${span(last, (r) => r.tilt)} degrees`);
  }
});

/** A stall as the line flies it: idle, the height held to the stall angle; full back tilt 15 s; let go. */
function heldStall(m, { copilotTrim = true, gear = false, flaps = 0, fromKt }) {
  const flight = inTheAir(m, 10000, fromKt, copilotTrim), angle = P.stallAngle(flight), level = levelHands(flight, 10000);
  const entry = fly(flight, 200, (r) => (r.alpha > angle ? false : { throttle: 0, gear, flaps, pitch: level(r), roll: P.wingsLevel(r) }));
  let lastUp = null;
  if (copilotTrim) for (let i = 1; i < entry.length; i++) if (entry[i].trim > entry[i - 1].trim) lastUp = entry[i];
  const held = fly(flight, 15, (r) => ({ throttle: 0, pitch: 1, roll: P.wingsLevel(r) }));
  const t0 = P.seen(flight).t, after = fly(flight, 20, () => ({ throttle: 0, pitch: 0, roll: 0 })), rec = P.recovery(after, t0, angle);
  flight.dispose();
  const at = entry.at(-1), tenBefore = entry.at(-1 - Math.round(10 / DT));
  return { at, entry, lastUp, held, rec, lowestNose: least(after.filter((r) => r.t <= t0 + (rec.upright ?? 0) + 5), (r) => r.pitch), knotsASecond: (tenBefore.kt - at.kt) / 10 };
}

test('f4c copilot\'s trim: "The stall, clean, idle, the height held from 300 knots. He last trims nose-up between 168 and 188 knots. The back tilt held at the stall is 8° to 16°. Full back tilt then held 15 s: his trim does not move. Let go: flying again within 5 s, upright."', async () => {
  const m = await module(), his = heldStall(m, { fromKt: 300 }), simple = heldStall(m, { copilotTrim: false, fromKt: 300 });
  say(`clean, idle, the height held from 300 kt (${span(his.entry, (r) => r.ft, f0)} ft, ${f1(his.knotsASecond)} kt a second at the end): he last trims nose-up at ${f1(his.lastUp.kt)} kt (the line: 168 to 188; flown 178), his trim then holding ${f1(his.at.says.knots)} kt; at the stall, ${f1(his.at.kt)} kt, the back tilt held is ${f2(his.at.tilt)} degrees (the line: 8 to 16; flown 12.1; Simple Trim, the same pilot: ${f2(simple.at.tilt)} at ${f1(simple.at.kt)} kt; the planning flights 22.2)`);
  say(`full back tilt held 15 s: his trim changed ${moved(his.held)} times; let go: flying again in ${f2(his.rec.flying)} s, upright, the nose ${f1(-his.lowestNose)} degrees down at its lowest (the line: within 5 s, upright; flown 0.85 s and 16)`);
  assert.ok(his.lastUp.kt >= 168 && his.lastUp.kt <= 188, `he last trims nose-up at ${his.lastUp.kt} kt`);
  assert.ok(his.at.tilt >= 8 && his.at.tilt <= 16, `the back tilt held at the stall: ${his.at.tilt} degrees`);
  assert.ok(his.held.every((r) => r.trim === his.at.trim), 'full back tilt held 15 s: his trim does not move');
  assert.ok(his.rec.flying !== null && his.rec.flying <= 5 && his.rec.uprightThen, `flying again in ${his.rec.flying} s, upright`);
});

/** A level turn at a bank, the bank asked swung `swing` degrees either side once in 10 s, the throttle holding the speed; then the roll-out, the phone level, 10 s. */
function turn(m, { bank, swing = 0, seconds, knots = 350, heightFt = 5000 }) {
  const flight = inTheAir(m, heightFt, knots), hands = levelHands(flight, heightFt);
  let throttle = flight.trimmed.throttle;
  const rows = fly(flight, seconds, (r, t) => {
    throttle = P.clamp(throttle + 0.02 * DT * (knots - r.kt), 0, 1);
    return { throttle: P.clamp(throttle + 0.05 * (knots - r.kt), 0, 1), pitch: hands(r), roll: P.bankTo(r, bank + swing * Math.sin(2 * Math.PI * t / 10)) };
  });
  const out = fly(flight, 10, (r) => ({ pitch: 0, roll: P.wingsLevel(r) }));
  flight.dispose();
  return { rows, settled: rows.slice(Math.round(10 / DT)), out, end: rows.at(-1) };
}

test('f4c copilot\'s trim: "Where he does not trim. A loop from 450 knots, a level turn at 60° of bank for 40 s, and a turn at 38° of bank, flown 3° either side, for 45 s: his trim does not move. A turn at 30° of bank, flown 3° either side, for 45 s at 350 knots: he trims (more than 1% of the stick)."', async () => {
  const m = await module();
  // The loop: 45% of the back stick held all the way round, full throttle.
  const flight = inTheAir(m, 5000, 450);
  let over = false;
  const loop = fly(flight, 60, (r, t) => { over ||= Math.abs(r.bank) > 90 && r.pitch > 45; return over && Math.abs(r.bank) < 90 && r.pitch > -5 && t > 10 ? false : { throttle: 1, pitch: 0.45, roll: 0 }; });
  flight.dispose();
  say(`a loop from 450 kt (${f1(loop.length * DT)} s round, ${f1(most(loop, (r) => r.g))} g at the most, ${f0(least(loop, (r) => r.kt))} kt over the top, ${f0(most(loop, (r) => r.ft) - 5000)} ft up): his trim changed ${moved(loop)} times`);
  assert.ok(over && loop.length * DT < 59 && most(loop, (r) => r.g) > 3, 'it went over the top and came round');
  assert.ok(loop.every((r) => r.trim === 0 && r.says.trimming === 0), 'a loop: his trim does not move');
  const steep = turn(m, { bank: 60, seconds: 40 }), middle = turn(m, { bank: 38, swing: 3, seconds: 45 }), gentle = turn(m, { bank: 30, swing: 3, seconds: 45 });
  for (const [name, t] of [['60 degrees of bank for 40 s', steep], ['38 degrees, 3 either side, for 45 s', middle], ['30 degrees, 3 either side, for 45 s', gentle]]) {
    say(`a level turn at 350 kt, ${name}: the bank ${span(t.settled, (r) => r.bank, f1)} degrees, ${span(t.settled, (r) => r.g)} g, ${span(t.rows, (r) => r.ft, f0)} ft, ${back(t.end.tilt)} held at the end: his trim changed ${moved(t.rows)} times, to ${f1(t.end.trim * 100)}% of the stick`);
    assert.ok(t.rows.every((r) => Math.abs(r.ft - 5000) < 200) && Math.abs(t.end.kt - 350) < 5, 'the turn was level, at 350 knots');
  }
  assert.ok(steep.rows.every((r) => r.trim === 0), 'at 60 degrees of bank his trim does not move');
  assert.ok(middle.rows.every((r) => r.trim === 0) && most(middle.settled, (r) => r.bank) > 40 && least(middle.settled, (r) => r.bank) < 36, 'at 38 degrees, flown 3 either side, his trim does not move');
  assert.ok(Math.abs(gentle.end.trim) > 0.01, `at 30 degrees he trims: ${gentle.end.trim * 100}% of the stick (flown 3.1%)`);
  say(`reported: the roll-out after the 30 degree turn, the phone level: ${f2(most(gentle.out, (r) => r.g))} g, the nose ${f1(most(gentle.out, (r) => r.pitch) - gentle.end.pitch)} degrees up, ${f0(gentle.out.at(-1).ft - gentle.end.ft)} ft up in 10 s | the planning flights: 1.14 g, 4.4 degrees, 246 ft`);
});

// ---- the Trim button ----

/** Level at 600 knots by JSBSim's own trim, a second of the stick that holds it (9 degrees of forward tilt). */
function at600(m, heightFt = 500) {
  const flight = inTheAir(m, heightFt, 600), stick = flight.trimmed.pitch, power = flight.trimmed.throttle;
  const from = fly(flight, 1, (r) => ({ throttle: power, pitch: stick, roll: P.wingsLevel(r) })).at(-1);
  return { flight, stick, power, from: { ...from, g: P.seen(flight).g, ft: P.seen(flight).ft } };
}

test('f4c copilot\'s trim: "The button, level at 600 knots and 500 ft, 9° of forward tilt held. The button held, the phone brought level over 1.5 s, over 4 s, and not moved at all for 5 s, then let go with the stick at neutral: the g stays within 0.03 of what it was throughout, the height within 20 ft, and the phone level then holds 590 to 620 knots. A press and release in one step does the same."', async () => {
  const m = await module();
  for (const [name, seconds, eased] of [['the phone brought level over 1.5 s', 1.5, true], ['brought level over 4 s', 4, true], ['not moved at all for 5 s', 5, false], ['a press and release in one step', DT, false]]) {
    const { flight, stick, power, from } = at600(m);
    const held = fly(flight, seconds, (r, t) => ({ throttle: power, trim: true, pitch: eased ? stick * (1 - Math.min(1, (t + DT) / seconds)) : stick, roll: P.wingsLevel(r) }));
    const after = fly(flight, 3, (r) => ({ throttle: power, trim: false, pitch: 0, roll: P.wingsLevel(r) })), all = [...held, ...after, P.seen(flight)], holds = after.at(-1).says.knots;
    flight.dispose();
    say(`${name} (from ${back(tiltForPitchStick(stick))}, ${f3(from.g)} g): held and 3 s after, ${span(all, (r) => r.g, f3)} g, the height within ${f1(most(all, (r) => Math.abs(r.ft - from.ft)))} ft, the stabilator ${span(all, (r) => r.elevator, f3)} degrees; his trim ${f3(after.at(-1).trim)}, the phone level then holds ${f1(holds)} kt (the lines: within 0.03 g, 20 ft, 590 to 620 kt; flown 0.99 g, 3 ft, 605 kt)`);
    assert.ok(held.every((r) => r.says.has) && after.every((r) => !r.says.has), 'he has the stabilator while the button is held, and not after');
    assert.ok(all.every((r) => Math.abs(r.g - from.g) <= 0.03), `the g within 0.03 of ${from.g}`);
    assert.ok(all.every((r) => Math.abs(r.ft - from.ft) <= 20), 'the height within 20 ft');
    assert.ok(holds >= 590 && holds <= 620, `the phone level then holds ${holds} kt`);
    assert.ok(after.every((r) => r.trim === held.at(-1).trim && r.sent === 0), 'on letting go the trim is where the stabilator was held, and the stick is at neutral');
  }
});

test('f4c copilot\'s trim: "While it is held the pitch stick does nothing (full back tilt for 1 s: the g within 0.03) and the roll stick rolls the airplane as it does without (the roll rate from full stick within 5%)." and "After it, full back tilt in 0.4 s: 3 g or more half a second on and 8.5 g within 3% at the most."', async () => {
  const m = await module(), { flight, stick, power, from } = at600(m);
  fly(flight, 0.5, (r) => ({ throttle: power, trim: true, pitch: stick, roll: P.wingsLevel(r) }));
  const held = [...fly(flight, 1, (r) => ({ throttle: power, trim: true, pitch: 1, roll: P.wingsLevel(r) })), P.seen(flight)];
  say(`the button held, full back tilt for 1 s: ${span(held, (r) => r.g, f3)} g (${f3(from.g)} before; the line: within 0.03), the stabilator ${span(held, (r) => r.elevator, f3)} degrees`);
  assert.ok(held.every((r) => Math.abs(r.g - from.g) <= 0.03), 'the pitch stick does nothing');
  // After it: let go at neutral, a second, then full back in 0.4 s.
  fly(flight, 1, (r) => ({ throttle: power, trim: false, pitch: 0, roll: P.wingsLevel(r) }));
  const pull = [...fly(flight, 3.5, (r, t) => ({ throttle: power, pitch: Math.min(1, (t + DT) / 0.4), roll: P.wingsLevel(r) })), P.seen(flight)], half = pull[Math.round(0.5 / DT)].g, top = most(pull, (r) => r.g);
  flight.dispose();
  const simple = inTheAir(m, 500, 600, false), s = simple.trimmed.pitch;
  fly(simple, 1, (r) => ({ pitch: s, roll: P.wingsLevel(r) }));
  const simplePull = fly(simple, 3.5, (r, t) => ({ pitch: s + (1 - s) * Math.min(1, (t + DT) / 0.4), roll: P.wingsLevel(r) }));
  simple.dispose();
  say(`after it, full back tilt in 0.4 s: ${f2(half)} g half a second on (the line: 3 or more; flown 3.65) and ${f2(top)} g at the most (the line: 8.5 within 3%); Simple Trim, from the same 9 degrees forward: ${f2(simplePull[Math.round(0.5 / DT)].g)} g half a second on, ${f2(most(simplePull, (r) => r.g))} at the most (the planning flights: 4.21)`);
  assert.ok(half >= 3, `${half} g half a second on`);
  assert.ok(Math.abs(top / 8.5 - 1) <= 0.03, `${top} g at the most`);
  // The roll stick, the button held and not: full stick for 3 s at 8,000 ft.
  const rate = {};
  for (const button of [true, false]) {
    const b = at600(m, 8000), rows = fly(b.flight, 3, () => ({ throttle: b.power, trim: button, pitch: b.stick, roll: 1 })), part = rows.filter((r, i) => i * DT >= 1.5);
    assert.equal(rows.every((r) => r.says.has), button);
    rate[button] = part.reduce((sum, r) => sum + r.rollRate, 0) / part.length;
    b.flight.dispose();
  }
  say(`full roll stick at 600 kt: ${f1(rate.true)} degrees a second with the button held, ${f1(rate.false)} without (the line: within 5%)`);
  assert.ok(rate.false > 100 && Math.abs(rate.true / rate.false - 1) <= 0.05, 'the roll stick rolls the airplane as it does without');
});

test('f4c copilot\'s trim: "Full back tilt is full back tilt. At 600 knots, trimmed for 600: 8.5 g within 3%."', async () => {
  const m = await module();
  for (const trimmed of [true, false]) {
    const { flight, stick, power } = at600(m);
    if (trimmed) {
      fly(flight, 0.5, (r) => ({ throttle: power, trim: true, pitch: stick, roll: P.wingsLevel(r) }));
      fly(flight, 1, (r) => ({ throttle: power, trim: false, pitch: 0, roll: P.wingsLevel(r) }));
    }
    const from = P.seen(flight), holds = flight.trim.knots, pull = [...fly(flight, 3, (r) => ({ throttle: power, pitch: 1, roll: P.wingsLevel(r) })), P.seen(flight)], top = most(pull, (r) => r.g), asked = flight.get('simple/pitch-asked');
    flight.dispose();
    say(`full back tilt at ${f0(from.kt)} kt, ${trimmed ? `trimmed for it (the phone level holds ${f0(holds)} kt)` : `from the clean setting (the phone level holds ${f0(holds)} kt)`}: ${f2(top)} g at the most (the line: 8.5 within 3%, 8.25 to 8.76; flown ${trimmed ? '8.39' : '8.38'}), the stabilator to ${f2(-least(pull, (r) => r.elevator))} degrees nose up`);
    assert.ok(Math.abs(from.kt - 600) < 2 && Math.abs(holds - (trimmed ? 600 : 350)) < 10);
    assert.equal(asked, -1, 'full back tilt is all of the back stick');
    assert.ok(Math.abs(top / 8.5 - 1) <= 0.03, `${top} g`);
  }
});

// The feel round after 0.0.45 (docs/milestones/4.5.md, "Feel round 1 of Copilot's Trim"; the owner, 8 December 2026:
// "Trim whatever I'm doing", and nose-up below the approach speed "Yes, always"). Its lines replace pull request
// 11's "Where the button does nothing: on the runway, in a level turn at 60° of bank, and with back tilt held at 160
// knots clean", which passed as written (the button held 2 s: the stabilator his at 0 steps in all three) and is
// kept on record in the plan. Only the runway is left of it.

/** The stabilator stays where it was at the press: over the steps the button is held, and the two after it is let go. */
const stays = (name, held, after, within = 0.02) => {
  const at = held[0].elevator, rows = [...held, ...after.slice(0, 2)], off = most(rows, (r) => Math.abs(r.elevator - at));
  assert.ok(held.every((r) => r.says.has), `${name}: the flight says he has the stabilator at every step the button is held`);
  assert.ok(after.every((r) => !r.says.has), `${name}: and not after`);
  assert.ok(off <= within, `${name}: the stabilator within ${within} degrees of where it was (${off})`);
  return off;
};

test('f4c copilot\'s trim, feel round 1: "The button, at any bank and g. In a level turn at 60° of bank, in a pull at 300, at 450 and at 600 knots, and in a push at 450 knots: the button held, the stick moved while it is held, then let go at neutral: the flight says he has the stabilator at every step it is held, and the stabilator stays within 0.02° of where it was at the press."', async () => {
  const m = await module();
  // A level turn at 60 degrees of bank: the button held 2 s, the stick a tenth further back for the second of them.
  const turning = inTheAir(m, 5000, 350), hands = levelHands(turning, 5000);
  fly(turning, 15, (r) => ({ throttle: MIL, pitch: hands(r), roll: P.bankTo(r, 60) }));
  const stick = turning.controls.pitch, from = P.seen(turning);
  assert.ok(Math.abs(from.bank - 60) < 2 && from.g > 1.8, `a level turn at ${from.bank} degrees of bank, ${from.g} g`);
  const held = fly(turning, 2, (r, t) => ({ trim: true, pitch: P.clamp(stick + (t >= 1 ? 0.1 : 0), -1, 1), roll: P.bankTo(r, 60) }));
  const after = fly(turning, 10, (r) => ({ trim: false, pitch: 0, roll: P.bankTo(r, 60) }));
  say(`a level turn at ${f0(from.bank)} degrees of bank, ${f2(from.g)} g and ${f0(from.kt)} kt, ${back(tiltForPitchStick(stick))} tilt held: the button held 2 s, the stabilator within ${f4(stays('the turn', held, after))} degrees; let go, the phone level for 10 s of the turn: ${span(after, (r) => r.g)} g, ${span(after, (r) => r.ft, f0)} ft, his trim ${moved(after) === 0 ? 'not moved' : 'moved'} (the planning flight: 1.97 to 2.17 g)`);
  assert.equal(moved(after), 0, 'at 60 degrees of bank he does not trim by himself');
  // Reported: rolled out of it with the phone level.
  const out = fly(turning, 10, (r) => ({ pitch: 0, roll: P.wingsLevel(r) }));
  turning.dispose();
  say(`reported: rolled out with the phone level, 10 s: ${span(out, (r) => r.g)} g, the nose to ${f0(most(out, (r) => r.pitch))} degrees up, ${f0(out.at(-1).ft - out[0].ft)} ft up (the planning flight: 2.05 to 2.27 g, 34 degrees, 2,100 ft)`);
  // Pulls and a push, from level: the stick held 1.5 s, the button 1 s with the stick let go half way through it.
  for (const [knots, to, planned] of [[300, 0.5, '2.4 g'], [450, 0.45, '4.5 g'], [600, 0.3, '4.3 g'], [450, -0.5, '-0.2 g']]) {
    const flight = inTheAir(m, 8000, knots), power = flight.trimmed.throttle, name = `a ${to > 0 ? 'pull' : 'push'} at ${knots} kt`;
    fly(flight, 1.5, (r) => ({ throttle: power, pitch: to, roll: P.wingsLevel(r) }));
    const at = P.seen(flight), pressed = fly(flight, 1, (r, t) => ({ trim: true, pitch: t > 0.5 ? 0 : to, roll: P.wingsLevel(r) }));
    const let_ = fly(flight, 1, (r) => ({ trim: false, pitch: 0, roll: P.wingsLevel(r) }));
    flight.dispose();
    say(`${name}, ${f2(at.g)} g (the planning flight: ${planned}), the stabilator ${f2(at.elevator)} degrees: the button held 1 s, the stabilator within ${f4(stays(name, pressed, let_))} degrees, ${span(pressed, (r) => r.g)} g; his trim ${f3(let_.at(-1).trim)}`);
    assert.ok(to > 0 ? at.g > 2 : at.g < 0.5, `${name}: ${at.g} g`);
    assert.equal(let_.at(-1).trim, let_[0].trim, 'let go, the trim stays');
  }
});

test('f4c copilot\'s trim, feel round 1: "The button, slower than the approach speed. Level at 160 knots clean, the back tilt that holds it held: the button held 2 s as the phone is brought level, then let go at neutral: he has the stabilator throughout, the g stays within 0.03, and the phone level for 30 s holds 155 to 170 knots within 50 ft. By himself he still does not trim nose-up there (more back tilt held 8 s: his trim does not move), and nose-down he does (forward tilt held 12 s at full throttle)."', async () => {
  const m = await module(), flight = inTheAir(m, 5000, 160), stick = flight.trimmed.pitch, power = flight.trimmed.throttle;
  fly(flight, 0.5, (r) => ({ throttle: power, pitch: stick, roll: P.wingsLevel(r) }));
  const from = P.seen(flight);
  assert.ok(tiltForPitchStick(stick) > 10 && Math.abs(from.kt - 160) < 2, 'back tilt held at 160 knots');
  const held = fly(flight, 2, (r, t) => ({ throttle: power, trim: true, pitch: stick * (1 - Math.min(1, t / 1.5)), roll: P.wingsLevel(r) }));
  const after = fly(flight, 30, (r) => ({ throttle: power, trim: false, pitch: 0, roll: P.wingsLevel(r) })), all = [...held, ...after], holds = after.at(-1).says.knots;
  say(`${back(tiltForPitchStick(stick))} tilt held at ${f0(from.kt)} kt clean: the button held 2 s, the stabilator within ${f4(stays('160 knots clean', held, after))} degrees; held and 30 s after with the phone level: ${span(all, (r) => r.g, f3)} g, ${span(all, (r) => r.kt, f1)} kt, the height within ${f1(most(all, (r) => Math.abs(r.ft - from.ft)))} ft; his trim ${f3(after.at(-1).trim)}, which holds ${f1(holds)} kt (the planning flight: 160 kt, 0 ft, 164.5 kt)`);
  assert.ok(all.every((r) => Math.abs(r.g - from.g) <= 0.03), 'the g within 0.03');
  assert.ok(after.every((r) => r.kt >= 155 && r.kt <= 170 && Math.abs(r.ft - from.ft) <= 50), 'the phone level holds 155 to 170 knots within 50 ft');
  assert.ok(holds < slowestAt(0), 'the button trimmed slower than his slowest trim speed');
  const more = fly(flight, 8, (r) => ({ throttle: power, pitch: 0.15, roll: P.wingsLevel(r) }));
  assert.ok(more.every((r) => r.trim === after.at(-1).trim && r.says.trimming === 0), 'by himself he does not trim nose-up there');
  const forward = fly(flight, 12, (r) => ({ throttle: 1, pitch: -0.15, roll: P.wingsLevel(r) }));
  flight.dispose();
  say(`then more back tilt held 8 s (to ${f0(more.at(-1).kt)} kt): his trim ${span(more, (r) => r.trim, f3)}; then forward tilt held 12 s at full throttle (to ${f0(forward.at(-1).kt)} kt): his trim to ${f3(forward.at(-1).trim)} (the planning flight: 0.601 to 0.563)`);
  assert.ok(forward.at(-1).trim < after.at(-1).trim - 0.01 && forward.every((r, i) => i === 0 || r.trim <= forward[i - 1].trim), 'nose-down he does');
});

test('f4c copilot\'s trim, feel round 1: "The button, at the stall. Clean, idle, the height held from 300 knots to the stall, full back tilt held 3 s, then the button 1 s: he has the stabilator, and his trim is all of the back stick. Then full forward tilt: below the stall angle within 2 s."', async () => {
  const m = await module(), flight = inTheAir(m, 10000, 300), level = levelHands(flight, 10000), angle = P.stallAngle(flight);
  fly(flight, 200, (r) => (r.alpha > angle ? false : { throttle: 0, pitch: level(r), roll: P.wingsLevel(r) }));
  fly(flight, 3, (r) => ({ throttle: 0, pitch: 1, roll: P.wingsLevel(r) }));
  const from = P.seen(flight), held = fly(flight, 1, (r) => ({ throttle: 0, trim: true, pitch: 1, roll: P.wingsLevel(r) }));
  // Reported: the phone level for 10 s, trimmed there.
  const after = fly(flight, 10, (r) => ({ throttle: 0, trim: false, pitch: 0, roll: P.wingsLevel(r) }));
  const push = fly(flight, 8, (r) => ({ throttle: 0, pitch: -1, roll: P.wingsLevel(r) })), flying = push.findIndex((r) => r.alpha < angle) * DT;
  flight.dispose();
  say(`full back tilt held at the stall, ${f0(from.kt)} kt, the wing at ${f1(from.alpha)} degrees (it stalls at ${f1(angle)}): the button held 1 s, the stabilator within ${f4(stays('the stall', held, after))} degrees, his trim ${f3(held.at(-1).trim)}`);
  say(`reported: the phone level for 10 s, trimmed there: it stays stalled, the wing at ${span(after, (r) => r.alpha, f1)} degrees, ${span(after, (r) => r.kt, f0)} kt, ${f0(after[0].ft - after.at(-1).ft)} ft lost (the planning flight: 26.5 to 27.5 degrees, 130 to 147 kt, 960 ft)`);
  say(`then full forward tilt: below the stall angle in ${f2(flying)} s (the line: within 2; the planning flight 0.60), the stabilator to ${f2(most(push, (r) => r.elevator))} degrees at the most (its forward stop is 9: to 0.0.47 a nose-up trim took that much of the forward stick, and here it only centred; feel round 3)`);
  assert.equal(held.at(-1).trim, 1, 'his trim is all of the back stick');
  assert.ok(flying >= 0 && flying <= 2, `below the stall angle in ${flying} s`);
});

test('f4c copilot\'s trim, feel round 1: "On the ground the button does nothing. On the runway at 100 knots, held 2 s: the stick still flies the airplane, his trim does not move, and the flight says he does not have the stabilator. Held from 100 knots through the liftoff and 5 s on: the same at every step; let go and pressed again in the air, he has the stabilator."', async () => {
  const m = await module();
  // On the runway, at 100 knots on the takeoff roll: the button held 2 s, the stick a tenth further back for the second of them.
  const roll = Flight.start(m, A, { copilotTrim: true });
  fly(roll, 60, (r) => (r.kt >= 100 ? false : { throttle: 1, brake: false, pitch: 0 }));
  const from = fly(roll, 0.5, () => ({ throttle: 1, trim: false, pitch: 0.2 })).at(-1);
  const rows = fly(roll, 2, (r, t) => ({ throttle: 1, trim: true, pitch: t >= 1 ? 0.3 : 0.2 }));
  roll.dispose();
  const first = rows.slice(0, Math.round(1 / DT)), second = rows.slice(Math.round(1 / DT) + 12), went = least(first, (r) => r.elevator) - least(second, (r) => r.elevator);
  say(`on the runway at ${f0(from.kt)} kt: the button held 2 s: the flight says he has the stabilator at ${rows.filter((r) => r.says.has).length} steps; his trim ${span(rows, (r) => r.trim, f3)} (${f3(from.trim)} before); a tenth more back stick moves the stabilator ${f2(went)} degrees nose up`);
  assert.ok(rows.every((r) => r.onWheels) && from.kt > 95, 'on the runway');
  assert.ok(rows.every((r) => r.says.has === false && r.trim === from.trim && r.says.trimming === 0), 'he does not have the stabilator, and his trim does not move');
  assert.ok(rows.every((r) => r.sent !== 0) && went > 0.5, `the stick still flies the airplane (${went} degrees)`);
  // Held from 100 knots through the liftoff, Wings' test pilot flying, and 5 s on.
  const flight = Flight.start(m, A, { copilotTrim: true });
  fly(flight, 60, (r) => (r.kt >= 100 ? false : { throttle: 1, brake: false, pitch: 0 }));
  let up = null;
  const through = fly(flight, 60, (r, t) => { if (!r.onWheels && r.agl > 20) up ??= t; return up !== null && t > up + 5 ? false : { throttle: 1, trim: true, pitch: P.wingsTakeoffPilot(r), roll: P.wingsLevel(r) }; });
  const airborne = through.filter((r) => !r.onWheels);
  fly(flight, 0.1, (r) => ({ trim: false, pitch: P.wingsTakeoffPilot(r), roll: P.wingsLevel(r) }));
  const again = fly(flight, 1, (r) => ({ trim: true, pitch: P.wingsTakeoffPilot(r), roll: P.wingsLevel(r) }));
  flight.dispose();
  say(`held from 100 kt on the roll through the liftoff and 5 s on (${airborne.length} steps in the air, to ${f0(through.at(-1).kt)} kt): the flight says he has the stabilator at ${through.filter((r) => r.says.has).length} steps, and the stick was sent at every one; let go and pressed again: at ${again.filter((r) => r.says.has).length} of ${again.length}`);
  assert.ok(airborne.length > 500, 'it flew');
  assert.ok(through.every((r) => !r.says.has), 'a press begun on the ground does nothing after the liftoff either');
  assert.ok(again.every((r) => r.says.has), 'pressed again in the air, he has the stabilator');
});

// ---- feel round 3 ----

/** Level at a speed and 3,000 ft from the clean setting, the level pilot's hands through the tilt with one of the model pilot's hands wandering; each row also has the tilt he means, degrees, back positive. */
function wanderingLevel(m, knots, seed, seconds = 40) {
  const flight = inTheAir(m, 3000, knots), power = flight.trimmed.throttle, level = P.levelPilot(3000, wantedFor(flight.trimmed.pitch)), hand = wander(PILOT.handRmsDeg, PILOT.handSlowSeconds, seed), meant = [];
  const rows = fly(flight, seconds, (r) => { meant.push(leanFor(level(r))); return { throttle: power, pitch: pitchStickHeld(meant.at(-1) + hand()), roll: P.wingsLevel(r) }; });
  flight.dispose();
  return rows.map((r, i) => ({ ...r, meant: meant[i] }));
}
const mean = (rows, f) => rows.reduce((sum, r) => sum + f(r), 0) / rows.length;

test('f4c copilot\'s trim, feel round 3: "The wandering hand, level. Level at 250, at 450 and at 600 knots at 3,000 ft from the clean setting, 40 s, by each of the model pilot\'s three hands wandering 1°. At every step from 25 s on his trim holds a speed within 5% of the speed flown. At no step does it hold a speed past the one flown by more than 2%. The tilt the pilot means, averaged over the last 10 s, is inside 2°. The height stays within 100 ft."', async () => {
  const m = await module(), at = (seconds) => Math.round(seconds / DT);
  for (const knots of [250, 450, 600]) for (const seed of PILOT.hands) {
    const rows = wanderingLevel(m, knots, seed), way = Math.sign(rows[0].meant), off = (r) => (r.says.knots - r.kt) / r.kt;
    const toStay = (rows.findLastIndex((r) => Math.abs(off(r)) > 0.05) + 1) * DT, past = most(rows, (r) => -way * off(r)), left = mean(rows.slice(at(30)), (r) => r.meant);
    const trimming = (list) => 100 * list.filter((r) => r.says.trimming !== 0).length / list.length;
    say(`feel round 3, level at ${knots} kt by the hand ${seed}, wandering ${PILOT.handRmsDeg} degree: the tilt meant ${back(rows[0].meant)} at first; his trim holds within 5% of the speed flown, to stay, from ${f1(toStay)} s (the line: from 25; flown 12.0 to 20.9), ${f1(rows.at(-1).says.knots)} kt at the end with ${f1(rows.at(-1).kt)} flown; past the speed flown by ${f2(100 * past)}% at the most (the line: 2; flown 0.8 at the most; less than nothing is never); the tilt meant over the last 10 s ${back(left)} on average (the line: inside 2; flown 1.3 at the most; on 0.0.47, 7.9 forward at 600 kt), ${f2(Math.max(0, most(rows.slice(at(20)), (r) => -way * r.meant)))} degrees the far side at the most from 20 s; the height ${span(rows, (r) => r.ft, f1)} ft (the line: within 100 of 3,000), ${span(rows, (r) => r.g)} g; reported: he trims ${f1(trimming(rows))}% of the time, ${f1(trimming(rows.slice(0, at(15))))}% of the first 15 s (on 0.0.47: 6% to 18%)`);
    assert.ok(Math.abs(rows[0].meant) > 5, `there is tilt to take off: ${rows[0].meant} degrees`);
    assert.ok(rows.every((r) => r.says.knots > 0 && r.says.has === false), 'the phone level would hold a speed at every step, and the button is not held');
    assert.ok(rows.slice(at(25)).every((r) => Math.abs(off(r)) <= 0.05), `${knots} kt, hand ${seed}: from 25 s on his trim holds within 5% of the speed flown (to stay from ${toStay} s)`);
    assert.ok(past <= 0.02, `${knots} kt, hand ${seed}: his trim holds a speed past the one flown by ${100 * past}%`);
    assert.ok(Math.abs(left) < 2, `${knots} kt, hand ${seed}: the tilt meant over the last 10 s is ${left} degrees`);
    assert.ok(rows.every((r) => Math.abs(r.ft - 3000) <= 100), `${knots} kt, hand ${seed}: the height ${span(rows, (r) => r.ft, f1)} ft`);
  }
});

test('f4c copilot\'s trim, feel round 3: "A gentle pull is not trimmed past. Level at 350 knots from the clean setting, 3° of back tilt held 8 s (about 1.2 g): at no step does his trim hold a speed more than 2% slower than the speed flown. 3° of forward tilt (about 0.9 g): never more than 2% faster. 4° of back tilt (1.3 to 1.4 g): his trim does not move."', async () => {
  const m = await module();
  for (const tilt of [3, -3, 4]) {
    const flight = inTheAir(m, 5000, 350), power = flight.trimmed.throttle;
    const rows = fly(flight, 8, (r) => ({ throttle: power, pitch: pitchStickHeld(tilt), roll: P.wingsLevel(r) })), held = rows.slice(Math.round(1 / DT)), end = rows.at(-1);
    flight.dispose();
    const off = (r) => (r.says.knots - r.kt) / r.kt;
    say(`feel round 3, level at 350 kt, ${back(tilt)} held 8 s: ${span(held, (r) => r.g)} g from 1 s on, to ${f1(end.kt)} kt; his trim moved at ${moved(rows)} steps, to ${f2(100 * end.trim)}% of the stick, and holds ${f1(end.says.knots)} kt; against the speed flown ${span(rows, (r) => 100 * off(r))}% (the lines: no more than 2% slower in the pull, nor faster in the push; flown 341.0 at 341.4 kt and 352.8 at 353.4; and at 4 degrees his trim does not move)`);
    if (tilt === 3) assert.ok(held.every((r) => r.g > 1.1 && r.g <= 1.25) && rows.every((r) => off(r) >= -0.02), `a pull inside his g band: ${span(held, (r) => r.g)} g, his trim against the speed flown ${span(rows, (r) => 100 * off(r))}%`);
    if (tilt === -3) assert.ok(held.every((r) => r.g >= 0.85 && r.g < 0.97) && rows.every((r) => off(r) <= 0.02), `a push inside his g band: ${span(held, (r) => r.g)} g, his trim against the speed flown ${span(rows, (r) => 100 * off(r))}%`);
    if (tilt === 4) assert.ok(held.every((r) => r.g > 1.25) && moved(rows) === 0 && rows.every((r) => r.says.trimming === 0), `a pull outside his g band: ${span(held, (r) => r.g)} g, his trim moved at ${moved(rows)} steps`);
  }
});

/** The control run as it was to 0.0.47: feel round 3's stretch of the forward half, for a nose-up trim, taken out (a nose-up trim added plainly). */
function controlRunBeforeTheStretch() {
  const path = A.files.find((name) => name.endsWith('simple/controls.xml')), now = bytesOf(A, path).toString();
  const stretch = /<ifthen>\s*<gt> <property> simple\/stick-asked <\/property> <value> 0 <\/value> <\/gt>[\s\S]*?<\/ifthen>/;
  assert.equal(now.match(new RegExp(stretch, 'g'))?.length, 1, 'the control run stretches the forward half in one place');
  const without = now.replace(stretch, '<value> 1 </value>');
  assert.ok(!without.includes('<pow> <min> <value> 1 </value> <property> simple/stick-asked </property>'), 'the scratch copy has no stretch');
  return { path, without };
}

test('f4c copilot\'s trim, feel round 3: "Full forward tilt gives the whole push. On Simple Trim with gear and full flaps at 150 knots and with 1/2 flaps at 200 knots, and on Copilot\'s Trim trimmed by the button at 160 knots clean and at the stall: full forward tilt asks all of the forward stick (simple/pitch-asked reads 1 within 0.0001) and the stabilator is at its forward stop, 9° within 0.01°." and "And nothing else moves. In each of those four: full back tilt asks all of the back stick (-1 within 0.0001); with the tilt level the stabilator is asked what the trim alone asks (the stick\'s neutral, within 0.0001); a tenth of the forward stick is asked within 0.011 of what 0.0.47 asked, the stick and the neutral added. And with a trim at or forward of the clean setting nothing changes at all: clean on Simple Trim from 350 knots, full forward and full back tilt with the afterburner in and out, is the same flight to the last digit as on 0.0.47\'s control run."', async () => {
  const m = await module(), { path, without } = controlRunBeforeTheStretch(), before = mount(await loadVariant('weh'), A);
  before.writeFile(`/data/${path}`, without);
  const STOP = declared('simple/elevator-down-deg');
  assert.equal(STOP, 9, 'the F-4C\'s forward stop');
  /** Each trim of the line, on a control run: the flight, and the throttle it is left with. */
  const trims = {
    'Simple Trim, gear and full flaps at 150 kt': (module) => { const flight = P.inTheAir(module, A, 5000, 150, { controls: { gear: true, flaps: 1 } }); return { flight, power: flight.trimmed.throttle }; },
    'Simple Trim, 1/2 flaps at 200 kt': (module) => { const flight = P.inTheAir(module, A, 5000, 200, { controls: { flaps: 0.5 } }); return { flight, power: flight.trimmed.throttle }; },
    'Copilot\'s Trim, trimmed by the button at 160 kt clean': (module) => {
      const flight = inTheAir(module, 5000, 160), power = flight.trimmed.throttle, held = flight.trimmed.pitch;
      fly(flight, 0.5, (r) => ({ throttle: power, trim: true, pitch: held, roll: P.wingsLevel(r) }));
      fly(flight, 1, (r) => ({ throttle: power, trim: false, pitch: 0, roll: P.wingsLevel(r) }));
      return { flight, power };
    },
    'Copilot\'s Trim, trimmed by the button at the stall': (module) => {
      const flight = inTheAir(module, 10000, 300), level = levelHands(flight, 10000), angle = P.stallAngle(flight);
      fly(flight, 200, (r) => (r.alpha > angle ? false : { throttle: 0, pitch: level(r), roll: P.wingsLevel(r) }));
      fly(flight, 3, (r) => ({ throttle: 0, pitch: 1, roll: P.wingsLevel(r) }));
      fly(flight, 1, (r) => ({ throttle: 0, trim: true, pitch: 1, roll: P.wingsLevel(r) }));
      fly(flight, DT, () => ({ throttle: 0, trim: false, pitch: 0, roll: 0 }));
      return { flight, power: 0 };
    },
  };
  for (const [name, start] of Object.entries(trims)) {
    const { flight, power } = start(m), read = {};
    // One step of each tilt, and what the control run asks of the stabilator after it.
    for (const [what, pitch] of [['level', 0], ['a tenth forward', -0.1], ['full back', 1], ['full forward', -1]]) {
      fly(flight, DT, () => ({ throttle: power, pitch, roll: 0 }));
      read[what] = { stick: flight.get('simple/stick-asked'), neutral: flight.get('simple/stick-neutral'), asked: flight.get('simple/pitch-asked'), deg: flight.get('fcs/elevator-pos-deg') };
    }
    // Reported: full forward tilt held 2 s, here and on 0.0.47's control run.
    const pushed = [flight, start(before).flight].map((f) => { const from = P.seen(f), rows = fly(f, 2, (r) => ({ throttle: power, pitch: -1, roll: P.wingsLevel(r) })); f.dispose(); return { from, rows }; });
    const neutral = read.level.neutral, tenth = read['a tenth forward'], plain = tenth.stick + tenth.neutral;
    say(`feel round 3, ${name}: the stick's neutral ${f4(neutral)} (a nose-up trim: back of the middle); full forward tilt asks ${f4(read['full forward'].asked)} and the stabilator goes to ${f3(read['full forward'].deg)} degrees (the line: 1 and 9; on 0.0.47 it asked ${f4(Math.min(1, 1 + neutral))}); full back asks ${f4(read['full back'].asked)}; level asks ${f4(read.level.asked)}; a tenth of the forward stick asks ${f4(tenth.asked)}, ${f4(tenth.asked - plain)} from 0.0.47's ${f4(plain)} (the line: within 0.011)`);
    say(`  reported: full forward tilt held 2 s: ${f2(least(pushed[0].rows, (r) => r.g))} g at the least and the nose from ${f1(pushed[0].from.pitch)} to ${f1(pushed[0].rows.at(-1).pitch)} degrees; on 0.0.47's control run ${f2(least(pushed[1].rows, (r) => r.g))} g and to ${f1(pushed[1].rows.at(-1).pitch)} degrees, the stabilator ${f2(most(pushed[1].rows, (r) => r.elevator))} degrees at the most`);
    assert.ok(neutral < -0.1, `${name}: a nose-up trim (the stick's neutral reads ${neutral})`);
    assert.ok(Math.abs(read['full forward'].stick - 1) < 1e-9 && Math.abs(read['full back'].stick + 1) < 1e-9 && Math.abs(read.level.stick) < 1e-9 && Math.abs(tenth.stick - 0.1) < 1e-9, `${name}: the sticks were sent`);
    assert.ok(Math.abs(read['full forward'].asked - 1) <= 1e-4, `${name}: full forward tilt asks ${read['full forward'].asked} of the forward stick`);
    assert.ok(Math.abs(read['full forward'].deg - STOP) <= 0.01, `${name}: the stabilator at ${read['full forward'].deg} degrees`);
    assert.ok(Math.abs(read['full back'].asked + 1) <= 1e-4, `${name}: full back tilt asks ${read['full back'].asked}`);
    assert.ok(Math.abs(read.level.asked - neutral) <= 1e-4, `${name}: level asks ${read.level.asked}, the neutral is ${neutral}`);
    assert.ok(Math.abs(tenth.asked - plain) <= 0.011, `${name}: a tenth of the forward stick asks ${tenth.asked}; 0.0.47 asked ${plain}`);
    assert.ok(most(pushed[1].rows, (r) => r.elevator) < STOP - 0.5, `${name}: on 0.0.47's control run full forward tilt stopped short (${most(pushed[1].rows, (r) => r.elevator)} degrees)`);
  }
  // A trim at or forward of the clean setting: nothing changes at all.
  const clean = (module) => {
    const flight = P.inTheAir(module, A, 8000, 350), power = flight.trimmed.throttle, held = flight.trimmed.pitch, numbers = [], seen = { lit: false, forward: false, stops: new Set() };
    for (const [seconds, pitch, throttle] of [[2, held, power], [1.5, -1, power], [2, held, power], [1.5, 1, power], [3, held, 1], [1, -1, 1], [1, -0.3, 1], [3, held, 1], [1, 0.5, power], [3, held, power]]) {
      for (const r of fly(flight, seconds, (now) => ({ throttle, pitch, roll: P.wingsLevel(now) }))) numbers.push(r.elevator, r.alpha, r.pitch, r.bank, r.kt, r.ft, r.g);
      numbers.push(flight.get('simple/pitch-asked'), flight.get('simple/stick-neutral'));
      seen.lit ||= flight.get('fcs/trim-speed-rise-kt') > 50;
      seen.forward ||= flight.get('simple/stick-neutral') > 0.05;
      seen.stops.add(Math.round(flight.get('simple/pitch-asked') * 1000) / 1000);
    }
    flight.dispose();
    return { numbers, seen };
  };
  const now = clean(m), was = clean(before);
  say(`feel round 3, clean on Simple Trim from 350 kt, full forward and full back tilt, the afterburner in and out: ${now.numbers.length} numbers over ${Math.floor(now.numbers.length / 7)} steps, the same to the last digit on 0.0.47's control run: ${now.numbers.every((x, i) => Object.is(x, was.numbers[i]))}`);
  assert.ok(now.seen.lit && now.seen.forward && now.seen.stops.has(1) && now.seen.stops.has(-1), 'the afterburner lit, the trim went forward, and both stops were asked');
  assert.ok(now.numbers.length === was.numbers.length && now.numbers.every((x, i) => Object.is(x, was.numbers[i])), 'the same flight to the last digit');
});

// ---- found in review (Codex, on pull request 106) ----

test('f4c copilot\'s trim: the window he judges "still" by keeps the least and the most of the last values, whatever their order (found in review)', () => {
  // As it was first written a value that kept rising or falling for longer than the window lost its extremes:
  // 1, 2, 3, 4 through a window of three read a range of nothing.
  const three = new Lately(3);
  for (const x of [1, 2, 3, 4]) three.push(x);
  assert.equal(three.range, 2, '1, 2, 3, 4 through a window of three: 2 to 4');
  assert.equal(three.mean, 3);
  // Against the plain way: ramps up and down, steps, repeats and noise, through windows of several sizes, cleared part way.
  let seed = 12345;
  const noise = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  for (const n of [1, 2, 7, 361]) {
    const window = new Lately(n);
    let kept = [], checked = 0;
    for (let k = 0; k < 4000; k++) {
      if (k === 2500) { window.clear(); kept = []; }
      const part = Math.floor(k / 500) % 4, x = part === 0 ? k * 0.01 : part === 1 ? -k * 0.01 : part === 2 ? Math.round(noise() * 3) : noise() + Math.sin(k / 40);
      window.push(x);
      kept.push(x);
      if (kept.length > n) kept.shift();
      assert.equal(window.range, Math.max(...kept) - Math.min(...kept), `a window of ${n}, value ${k}: the range`);
      assert.ok(window.least === Math.min(...kept) && window.most === Math.max(...kept), `a window of ${n}, value ${k}: the least and the most`);
      assert.ok(Math.abs(window.mean - kept.reduce((sum, y) => sum + y, 0) / kept.length) < 1e-9, `a window of ${n}, value ${k}: the mean`);
      checked++;
    }
    assert.equal(checked, 4000);
  }
});

test('f4c copilot\'s trim: the button holds the stabilator\'s angle as the speed changes, nose up above corner speed too (found in review)', async () => {
  // Above corner speed a share of the back stick is fewer degrees the faster the airplane goes (the speed curve),
  // so a nose-up angle taken with the button is held as an angle, not as a share. Level at 600 knots, the stick
  // put a little back and the button pressed at the next step, before the g has built; then idle for 4 s.
  const flight = inTheAir(await module(), 5000, 600), power = flight.trimmed.throttle;
  fly(flight, 1, (r) => ({ throttle: power, pitch: flight.trimmed.pitch, roll: P.wingsLevel(r) }));
  fly(flight, DT, () => ({ pitch: 0.06, roll: 0 }));
  const held = fly(flight, 4, () => ({ throttle: 0, speedbrake: true, trim: true, pitch: 0.06, roll: 0 })), at = held[1].elevator, rest = held.slice(1);
  const end = P.seen(flight);
  flight.dispose();
  say(`found in review: the button pressed at ${f0(held[0].kt)} kt with the stabilator ${f3(-at)} degrees nose up, then idle and the boards out for 4 s (to ${f0(end.kt)} kt): the stabilator ${span([...rest, end], (r) => r.elevator, f4)} degrees, his trim ${span(held, (r) => r.trim, f4)} of the back stick`);
  assert.ok(held.every((r) => r.says.has), 'he has the stabilator');
  assert.ok(at < -0.2 && held[0].kt > 500 && end.kt > 430 && held[0].kt - end.kt > 20, 'nose up, above corner speed, and the speed changed');
  assert.ok(most(held, (r) => r.trim) - least(held, (r) => r.trim) > 0.002, 'his trim, a share of the stick, follows the speed');
  assert.ok([...rest, end].every((r) => Math.abs(r.elevator - at) < 0.002), 'and the stabilator stays where it was taken');
});

// ---- the tape ----

/**
 * A minute and a half from the brakes' release, recorded: a burner takeoff, the nose held 10 degrees up, the gear
 * and flaps coming up; 20 s after liftoff the throttle to MIL and the height held there for 40 s, the copilot
 * trimming; then the Trim button held 2 s as the phone is brought level, and 5 s with the phone level. With
 * `times` 2, every step's controls are given to the flight twice.
 */
function trimmedFlight(module, times = 1) {
  const flight = Flight.start(module, A, { record: true, copilotTrim: true }), hold = nosePilot(10), seen = { trims: new Set(), up: 0, down: 0, has: 0, off: null, pressedAt: null, eased: null };
  let level = null, last = 0, was = 0, t0 = null, from = 0;
  for (let k = 0; k < 150 / DT; k++) {
    const r = P.seen(flight);
    if (seen.off === null && !r.onWheels && r.agl > 20) seen.off = r.t;
    const since = seen.off === null ? -1 : r.t - seen.off;
    let controls;
    if (since < 20) controls = { throttle: 1, brake: false, gear: since < 3, flaps: since >= 0 && r.kt >= 220 ? 0 : 0.5, pitch: r.onWheels ? (r.kt > 80 ? 1 : 0) : throughTheTilt(hold(r)), roll: r.onWheels ? 0 : P.wingsLevel(r) };
    else if (since < 60) { level ??= P.levelPilot(r.ft, wantedFor(last)); controls = { throttle: MIL, gear: false, flaps: 0, pitch: throughTheTilt(level(r)), roll: P.wingsLevel(r) }; }
    else if (since < 62) { t0 ??= r.t; from = seen.eased ??= last; controls = { trim: true, pitch: from * (1 - Math.min(1, (r.t - t0 + DT) / 1.5)), roll: P.wingsLevel(r) }; }
    else if (since < 67) controls = { trim: false, pitch: 0, roll: P.wingsLevel(r) };
    else break;
    for (let i = 0; i < times; i++) flight.fly(controls);
    last = flight.controls.pitch;
    assert.equal(flight.step(1), 0);
    const trim = trimOf(flight), says = flight.trim;
    seen.trims.add(trim);
    if (trim > was && !r.onWheels) seen.up++;
    if (trim < was) seen.down++;
    if (says.has) { seen.has++; seen.pressedAt ??= r.kt; }
    was = trim;
  }
  const end = P.seen(flight), tape = flight.tape(), holds = flight.trim.knots;
  flight.dispose();
  return { tape, end, holds, ...seen };
}

test('f4c copilot\'s trim: "The same controls sent twice change nothing, and a tape of a flight with his trim moving and the button held replays in native JSBSim (GitHub)."', async () => {
  const flown = {};
  for (const variant of VARIANTS) flown[variant] = trimmedFlight(await module(variant));
  const { tape, end, holds, trims, up, down, has, pressedAt } = flown.weh;
  report.line(`f4c copilot's trim: a ${tape.steps}-step tape: a burner takeoff, the nose held 10 degrees up, levelled at MIL; his trim moved nose-down at ${down} steps and nose-up at ${up}, through ${trims.size} different values; the Trim button held at ${f0(pressedAt)} kt for ${has} steps as the phone came level; it ends at ${f0(end.kt)} kt and ${f0(end.ft)} ft, the phone level holding ${f0(holds)} kt`);
  assert.ok(down > 500 && trims.size > 500, 'his trim moved');
  assert.ok(has > 200, 'and the button was held, with the stabilator his');
  assert.ok(tape.ins.includes(TRIM) && tape.sets.some(([name, value]) => name === ON && value === 1), 'his trim is among the tape\'s inputs, and the switch among its start');
  assert.equal(tape.own, true);
  // Sent twice: the same flight.
  const twice = trimmedFlight(await module(), 2);
  sameTape(tape, twice.tape, 'every step\'s controls sent twice');
  assert.ok(bitEqual(flown.weh.tape.states, flown.jseh.tape.states).equal && bitEqual(inputsOf(flown.weh.tape), inputsOf(flown.jseh.tape)).equal, 'both builds recorded the same flight');
  // Matching native over the whole flight, by milestone 1's lines, as tests/f4c-trim.test.js has them.
  const { native, ensemble } = flyNative(tape, 'copilot-trim-f4c');
  for (const variant of VARIANTS) {
    const whole = classB(native, flyWasm(await module(variant), tape, `copilot-trim-f4c-${variant}-judged`, JUDGED, { stepByStep: true }), ensemble);
    say(`${variant} against native, whole flight: ${whole.refused ? `REFUSED: ${whole.refused}` : whole.pass ? 'pass' : 'FAIL'} (${whole.rowsJudged} rows)`);
    for (const col of whole.columns) say(`  ${col.column}: largest difference ${fmt(col.maxAbs)}; allowed ${fmt(col.allowed)} (line ${fmt(col.cap)}, native's own spread ${fmt(col.spread)})`);
    assert.ok(whole.pass, `${variant}: the whole flight against native`);
  }
});

for (const variant of VARIANTS) {
  test(`${variant}, f4c copilot's trim: the start option and the Trim button go through the Worker's messages, and what the copilot is doing comes back beside every state`, async () => {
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
      const send = async (controls, ms) => { await client.request({ type: 'controls', controls }); timer.fire(); timer.run(ms); return states.at(-1); };
      return { started, send, end: () => client.request({ type: 'end' }) };
    };
    // The F-4C asked for Advanced Trim: parked on takeoff trim; the button on the runway does nothing.
    const on = await workerWith(A, undefined, { copilotTrim: true });
    assert.ok(on.started.copilotTrim === true && on.started.inputNames.includes(TRIM), 'the reply says the flight flies Copilot\'s Trim');
    assert.equal(on.started.stateNames.length, 34 + A.contacts.length, 'the state is milestone 1\'s 34 numbers and the contact points: nothing added to it');
    const parked = await on.send({ trim: true }, 500);
    assert.deepEqual(Object.keys(parked.trim), ['has', 'trimming', 'knots', 'can']);
    assert.ok(parked.trim.has === false && parked.trim.trimming === 0 && Math.abs(parked.trim.knots - 200) <= 5, `parked: ${JSON.stringify(parked.trim)}`);
    await on.end();
    // Not asked: Simple Trim, and nothing said of the copilot's.
    const off = await workerWith(A, undefined);
    assert.ok(off.started.copilotTrim === false && off.started.trim === null && off.started.inputNames.includes(TRIM), 'off unless told (his trim is among the inputs all the same, since milestone 5\'s feel round 1: as nothing)');
    assert.equal((await off.send({ trim: true }, 500)).trim, null);
    await off.end();
    // An airplane without it, handed in and asked: it flies as it always did.
    const states = [];
    for (const [ask, controls] of [[{}, { throttle: 0.5 }], [{ copilotTrim: true }, { throttle: 0.5, trim: true }]]) {
      const cessna = await workerWith(C172X, { c172x: C172X }, ask);
      assert.ok(cessna.started.copilotTrim === false && cessna.started.trim === null);
      const message = await cessna.send(controls, 3000);
      assert.equal(message.trim, null);
      states.push(message.state);
      await cessna.end();
    }
    assert.ok(states[0].length > 34 && states[0].every((x, i) => Object.is(x, states[1][i])), 'the Cessna, asked for Copilot\'s Trim and sent the button: the same state, to the last digit');
    console.log(`  ${variant}: through the Worker, the F-4C parked on Advanced Trim: the phone level would hold ${f1(parked.trim.knots)} kt; off, nothing is said; the Cessna, asked, is unmoved`);
  });
}

// ---- reported ----

test('f4c copilot\'s trim, reported (no pass or fail; docs/milestones/4.5.md, pull request 11): the nose held 20 and 40 degrees up and down; trimmed at the clean stop, then full afterburner; the stall with 1/2 flaps and with gear and full flaps', async () => {
  const m = await module();
  report.line('f4c copilot\'s trim, reported:');
  for (const deg of [20, 40, -20, -40]) {
    const flight = inTheAir(m, 15000, 400), hold = nosePilot(deg, wantedFor(flight.trimmed.pitch));
    const rows = fly(flight, 25, (r) => ({ throttle: deg > 0 ? 1 : 0, pitch: throughTheTilt(hold(r)), roll: P.wingsLevel(r) }));
    flight.dispose();
    say(`the nose held ${Math.abs(deg)} degrees ${deg > 0 ? 'up in full afterburner' : 'down at idle'} for 25 s from 400 kt at 15,000 ft (to ${f0(rows.at(-1).kt)} kt): his trim changed ${moved(rows)} times, to ${f1(rows.at(-1).trim * 100)}% of the stick | the planning flights: at 20 he trims; at 40 up he does not, and at 40 down hardly (0.7%)`);
  }
  {
    // Trimmed at the clean stop: the stall's own slow-down to 160 knots; then full afterburner, the phone level.
    const flight = inTheAir(m, 10000, 300), level = levelHands(flight, 10000);
    fly(flight, 120, (r) => (r.kt <= 160 ? false : { throttle: 0, pitch: level(r), roll: P.wingsLevel(r) }));
    const from = P.seen(flight), holds = flight.trim.knots, angle = P.stallAngle(flight), go = fly(flight, 15, (r) => ({ throttle: 1, pitch: 0, roll: P.wingsLevel(r) }));
    flight.dispose();
    say(`trimmed at the clean stop (slowed level at idle to ${f0(from.kt)} kt, his trim holding ${f1(holds)} kt), then full afterburner with the phone level for 15 s: the nose to ${f0(most(go, (r) => r.pitch))} degrees up, ${f0(least(go, (r) => r.kt))} kt at the slowest, the angle of attack ${f1(most(go, (r) => r.alpha))} degrees at the most (it stalls at ${f1(angle)}), his trim ${moved(go) === 0 ? 'not moved' : 'moved'} | the planning flights: the nose to 50 degrees up, 198 kt at the slowest, not stalled`);
  }
  {
    // A knot a second, as the checkride's stalls are flown (simple-pilot.js, slowDown): idle, descending, clean, from 230 knots.
    const flight = inTheAir(m, 12000, 230), angle = P.stallAngle(flight), from = P.seen(flight);
    let trim = wantedFor(flight.trimmed.pitch), lean = 0;
    const rows = fly(flight, 240, (r, t) => {
      if (r.alpha > angle) return false;
      const fast = r.kt - (from.kt - t);
      lean = P.clamp(lean + 0.05 * DT * fast, -20, 20);
      const off = from.pitch + lean + P.clamp(0.5 * fast, -10, 10) - r.pitch;
      trim = P.clamp(trim + 0.03 * DT * off, -1, 1);
      return { throttle: 0, pitch: throughTheTilt(P.clamp(trim + 0.06 * off - 0.025 * r.pitchRate, -1, 1)), roll: P.wingsLevel(r) };
    });
    flight.dispose();
    let lastUp = null;
    for (let i = 1; i < rows.length; i++) if (rows[i].trim > rows[i - 1].trim) lastUp = rows[i];
    const at = rows.at(-1);
    say(`slowed a knot a second at idle, descending, clean, from 230 kt: he last trims nose-up at ${f1(lastUp.kt)} kt, and the slowest his trim would hold is ${f1(least(rows, (r) => r.says.knots))} kt (the card: ${SLOWEST[0][1]}); at the stall, ${f1(at.kt)} kt, the back tilt held is ${f2(at.tilt)} degrees`);
  }
  for (const [name, gear, flaps, fromKt, planned] of [['1/2 flaps', false, 0.5, 250, '15.6 degrees of back tilt at 131 kt'], ['gear and full flaps', true, 1, 220, 'it slows about 4 kt a second and he hardly trims: 21 degrees of back tilt at the stall; Simple Trim 17']]) {
    const his = heldStall(m, { gear, flaps, fromKt }), simple = heldStall(m, { copilotTrim: false, gear, flaps, fromKt });
    say(`the stall with ${name}, idle, the height held from ${fromKt} kt: ${f2(his.at.tilt)} degrees of back tilt at ${f1(his.at.kt)} kt, slowing ${f1(his.knotsASecond)} kt a second; he last trims nose-up at ${his.lastUp ? `${f1(his.lastUp.kt)} kt` : 'no speed'}, his trim holding ${f1(his.at.says.knots)} kt; Simple Trim, the same pilot: ${f2(simple.at.tilt)} degrees at ${f1(simple.at.kt)} kt | the planning flights: ${planned}`);
  }
});

// Last, so that it has seen every flight above.
// Reworded by feel round 1 (the owner, 8 December 2026): "unless the pilot's own flaps put it there" became "unless
// the pilot's own flaps or his Trim button put it there", and "he never" became "by himself he never".
test('f4c copilot\'s trim: "The slowest trim speed. At no step of any flight in the test file would the phone level hold less than 174 knots clean, 156.7 at 1/2 or 150 at Full (on straight lines between as the flaps travel), unless the pilot\'s own flaps or his Trim button put it there: by himself he never trims nose-up to slower, and never nose-up while the airplane is slower."', () => {
  say(`over ${WATCH.steps} steps flown on Advanced Trim, his trim moved nose-up in the air at ${WATCH.noseUp} and nose-down at ${WATCH.noseDown}; at every nose-up step the wing was asked for no more lift than level flight at the slowest trim speed takes, and the speed the phone level would hold was never below it: the slowest he trimmed to, clean ${f1(WATCH.slowestHeld[0])} kt (${SLOWEST[0][1]}), at Full ${f1(WATCH.slowestHeld[1])} kt (${SLOWEST[2][1]}); the least margin ${f2(WATCH.margin)} kt`);
  assert.ok(WATCH.noseUp > 1000 && WATCH.noseDown > 1000, 'he trimmed both ways, and every step was watched (the assertions are in `fly`)');
  assert.ok(WATCH.margin >= -1e-6);
});
