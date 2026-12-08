// The pilot's rudder, headless: milestone 4.5, pull request 6 (docs/milestones/4.5.md; issue #42). The owner's
// answers (7 December 2026): in the air the rudder asks for a slip and the copilot holds it (the Airbus A350's
// way), rudder centred is coordinated as today; a slip adds drag and takes a little lift. The control is the
// eighth, `rudder`, -1 to 1, right positive; an airplane has it only if its settings give it (the F-4C does).
// The slider on the screen is pull request 7; since pull request 8 it alone steers on the ground.
// The rule is in aircraft/simple/ (controls.xml, "Yaw"; aero.xml, "A slip"), the copilot's part in
// src/sim/assists.js ("The slip asked"), the F-4C's one new number in aircraft/f4c/f4c.xml.
//
// This file holds the pull request's "done" lines. Each was written in the plan before anything was built and is
// not changed after a result; each test is named for its line, in the line's words. ("Every checkride and ground
// line still met" is those files themselves: tests/f4c.test.js, f4c-feel.test.js, f4c-trim.test.js and
// f4c-ground.test.js, none of which moves the rudder.)
//
// How each line is read, where its words leave a choice (the plain reading, as the planning flights flew it):
//   "flies and tapes the same to the last digit"   a recorded minute's takeoff of each test airplane, flown twice:
//                     as always, and with full rudder sent with every control. The two tapes are the same bit for
//                     bit, and neither has a rudder of the pilot's in it. (That they are also the same as before
//                     this pull request was a throwaway comparison, in the pull request's text: a test cannot fly
//                     the code that is gone. GitHub's native replays of tests/tape.test.js and checkride.test.js
//                     go on judging them.)
//   "within 0.5 knot of before"   the two stall speeds and the two top speeds as tests/f4c.test.js flies them, beside
//                     what the same flights read on main before this pull request (commit c0764ae), written below.
//   "level at 5,000 ft, wings held level, full rudder held 6 s"   level and steady by JSBSim's own trim, 3 s of the
//                     checkride's level pilot (simple-pilot.js: levelPilot and wingsLevel), then the rudder put
//                     full right at once and held 6 s, then centred at once and watched 8 s; the same pilot
//                     throughout. "Steady": the mean of the last second held. "Most": the largest in the 6 s.
//                     "Within 0.5 of coordinated in": the last moment the slip is more than 0.5 degrees, after
//                     letting go.
//   "on the ground at 10 knots"   a straight taxi to 10 knots on the test field, then full right tilt in one
//                     flight and full right rudder in another, 2 s each: the nosewheel's angle at every step.
//                     "As full tilt does today" is full tilt in this build, which the ground tests hold to what
//                     it always was (tests/f4c-ground.test.js: the nosewheel's share at the speed).
//   "read back at the full slip"   the last step of each 6 s hold above: what the slip adds to the drag (of the
//                     wing's: a coefficient, as the file's other drag numbers are) and the share of its lift the
//                     wing keeps, as JSBSim has them; and that they are in the forces it adds up.
//   "a tape with rudder in it"   a minute and a half from the brakes' release: a nudge of rudder each way on the
//                     takeoff roll, the takeoff, level at 1,500 ft, then full right, centred, half left, centred
//                     and full left to full right at once.
//
// Reported, no pass or fail (the plan's): the sink on a 150 knot final with the rudder full and centred; and full
// back tilt and full rudder at the stall for 15 s (issue #92: spins are an idea for later).
//
// Every measured number is printed and kept in jsbsim/build/results/checkride-f4c-rudder.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BUILDS, homeOf as pageHomeOf } from '../src/fdm.js';
import { C172P } from '../src/sim/aircraft/c172p.js';
import { C172X } from '../src/sim/aircraft/c172x.js';
import { F16 } from '../src/sim/aircraft/f16.js';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { buildPack } from '../src/sim/files.js';
import { flightRun } from '../src/sim/flight-run.js';
import { DT, Flight, PARKED, parkedFor } from '../src/sim/game.js';
import { WorkerClient, createHandler } from '../src/sim/worker-handler.js';
import { bitEqual, classB, fmt } from '../jsbsim/tests/lib/compare.js';
import { Report } from '../jsbsim/tests/lib/harness.js';
import { VARIANTS } from '../jsbsim/tests/lib/node.js';
import { bytesOf, moduleWith } from './checkride/files.js';
import * as P from './checkride/simple-pilot.js';
import { JUDGED, flyNative, flyWasm } from './checkride/tape.js';
import { pathOf, settledOnPath } from './checkride/tilt-pilot.js';
import { madeUpTimer } from './made-up-timer.js';

const A = F4C, DEG = 180 / Math.PI, KT = 1.6878;
const f0 = (x) => x.toFixed(0), f1 = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2), f4 = (x) => x.toFixed(4);
const file = bytesOf(A, A.files[0]).toString();
const declared = (name) => Number(file.match(new RegExp(`<property value="([^"]+)"> ${name} </property>`))[1]);
/** The pilot's rudder as JSBSim has it: the control run's own command, positive nose left. */
const PILOTS = A.controls.rudder.to[0], COPILOTS = A.assists.feet.to;
/** The slip full rudder holds by itself, degrees: the airplane's own numbers. */
const FULL_SLIP = (declared('simple/rudder-power') / declared('simple/yaw-stiffness')) * DEG;
const SLIP_DRAG = declared('simple/drag-in-a-slip');
/** What the same flights read on main before this pull request (commit c0764ae; throwaway flights, 7 December 2026), knots. */
const BEFORE = { stallClean: 142.2718, stallLanding: 121.2624, topLow: 765.5645, topHigh: 720.5166 };

const report = new Report('checkride-f4c-rudder');
test.after(() => report.save());
const say = (line) => report.line(`  ${line}`);
const loaded = {};
const module = (variant = 'weh', aircraft = A) => (loaded[`${variant} ${aircraft.model}`] ??= moduleWith(aircraft, variant));

test('f4c rudder: an eighth control, the pilot\'s rudder, on an airplane whose settings give it, and on no other', async () => {
  assert.deepEqual(A.controls.rudder, { to: ['fcs/pilot-rudder-cmd-norm'], sign: -1 }, 'the F-4C has it: the control run\'s own command, in JSBSim\'s sense');
  assert.deepEqual(parkedFor(A), { ...PARKED, flaps: 0.5, rudder: 0, trim: false }, 'and is parked with it centred (and, since pull request 11, the Trim button let go)');
  assert.ok(!('rudder' in PARKED), 'the parked controls every airplane shares have no rudder');
  for (const aircraft of [C172X, C172P, F16]) {
    assert.ok(!('rudder' in aircraft.controls), `${aircraft.model} has no such control`);
    assert.ok(!('rudder' in parkedFor(aircraft)), `${aircraft.model} is parked as it always was`);
    assert.ok(!aircraft.assists.feet?.slip, `${aircraft.model}'s copilot holds no slip`);
  }
  assert.ok(Math.abs(FULL_SLIP - 6.0) < 0.05, `the slip full rudder holds, from the F-4C's own numbers: ${FULL_SLIP} degrees`);
  // Read back in JSBSim: the control reaches its command, right rudder as nose right, and nothing else of the pilot's moves.
  const flight = Flight.start(await module(), A);
  assert.ok(flight.inputNames.includes(PILOTS) && flight.inputNames.includes(COPILOTS) && PILOTS !== COPILOTS, 'the pilot\'s rudder and the copilot\'s are separate inputs');
  assert.ok(flight.get(PILOTS) === 0, 'centred at the start');
  for (const rudder of [1, -0.25, 0]) {
    flight.fly({ rudder });
    assert.equal(flight.step(1), 0);
    assert.ok(flight.get(PILOTS) === -rudder, `rudder ${rudder}: ${flight.get(PILOTS)}`);
    assert.ok(flight.get('simple/ground-pedals') === rudder, 'on the ground it is the pedals, with the tilt at neutral');
  }
  flight.dispose();
  say(`the F-4C's eighth control: rudder, -1 to 1, right positive, to ${PILOTS} (the copilot's stays on ${COPILOTS}); full rudder asks for ${f2(FULL_SLIP)} degrees of slip, its rudder's power over its fin's stiffness`);
});

/** A minute's crude takeoff, recorded (as tests/tape.test.js flies it), with `more` sent beside every control. */
function crudeTakeoff(m, aircraft, rotateKt, more) {
  const flight = Flight.start(m, aircraft, { record: true });
  let airborne = false;
  for (let step = 0; step < 60 / DT; step++) {
    const knots = flight.value('velocities/vc-kts'), pitch = flight.value('attitude/theta-rad') * DEG, bank = flight.value('attitude/phi-rad');
    airborne ||= flight.value('position/h-agl-ft') > aircraft.standingFt + 5;
    flight.fly({ throttle: 1, brake: false, pitch: airborne ? P.clamp(0.08 * (8 - pitch), -1, 1) : knots > rotateKt ? 0.3 : 0, roll: airborne ? P.clamp(-2 * bank, -1, 1) : 0, ...more });
    assert.equal(flight.step(1), 0);
  }
  const out = { tape: flight.tape(), controls: { ...flight.controls }, agl: flight.value('position/h-agl-ft') };
  flight.dispose();
  return out;
}

test('f4c rudder: "An airplane without the control flies and tapes the same to the last digit (the Cessnas, the F-16)."', async () => {
  for (const variant of VARIANTS) {
    for (const [aircraft, rotateKt] of [[C172X, 55], [C172P, 55], [F16, 150]]) {
      const m = await module(variant, aircraft), plain = crudeTakeoff(m, aircraft, rotateKt, {}), given = crudeTakeoff(m, aircraft, rotateKt, { rudder: 1 });
      assert.ok(plain.agl > 100, `${aircraft.model} flew: ${plain.agl} ft up at the end`);
      assert.deepEqual(given.tape.ins, plain.tape.ins, 'the same inputs');
      assert.ok(!plain.tape.ins.includes(PILOTS), 'and no rudder of the pilot\'s among them');
      assert.ok(!('rudder' in given.controls), 'a rudder it is sent is not taken');
      assert.ok(bitEqual({ columns: plain.tape.ins, rows: plain.tape.steps, data: plain.tape.inputs }, { columns: given.tape.ins, rows: given.tape.steps, data: given.tape.inputs }).equal, `${variant}, ${aircraft.model}: the same inputs at every step, bit for bit`);
      assert.ok(bitEqual(plain.tape.states, given.tape.states).equal, `${variant}, ${aircraft.model}: the same flight, bit for bit`);
      say(`${variant}, ${aircraft.model}: a ${plain.tape.steps}-step takeoff with full rudder sent at every step is the same tape, bit for bit, as without (${plain.tape.ins.length} inputs a step, none of them the pilot's rudder)`);
    }
  }
});

test('f4c rudder: "F-4C, rudder never moved: [...] the two stall speeds and the two top speeds within 0.5 knot of before."', async () => {
  const m = await module();
  const clean = P.stallSpeed(m, A, { fromKt: 190, heightFt: 6000 }), landing = P.stallSpeed(m, A, { fromKt: 170, heightFt: 6000, gear: true, flaps: 1 });
  const low = P.topSpeed(m, A, { heightFt: 500, knots: 700 }), high = P.topSpeed(m, A, { heightFt: 40000, knots: 650, seconds: 600 });
  const now = { stallClean: clean.kt, stallLanding: landing.kt, topLow: low.kt, topHigh: high.kt };
  const names = { stallClean: 'the stall, clean', stallLanding: 'the stall, gear and full flaps', topLow: 'the top speed at 500 ft', topHigh: 'the top speed at 40,000 ft' };
  for (const [key, name] of Object.entries(names)) {
    say(`${name}: ${f2(now[key])} kt; before this pull request ${f2(BEFORE[key])} (the line: within 0.5)`);
    assert.ok(Math.abs(now[key] - BEFORE[key]) <= 0.5, `${name}: ${now[key]} kt against ${BEFORE[key]}`);
  }
  // And a rudder never moved is nothing at every step: a takeoff and a climbing turn, the pilot's command read at each.
  const flight = Flight.start(m, A, { record: true });
  P.fly(flight, 40, (r) => ({ throttle: 1, brake: false, pitch: P.wingsTakeoffPilot(r), roll: r.onWheels ? 0 : P.bankTo(r, 30) }));
  const tape = flight.tape(), at = tape.ins.indexOf(PILOTS);
  flight.dispose();
  assert.ok(at >= 0 && tape.steps > 40 / DT);
  for (let k = 0; k < tape.steps; k++) assert.ok(tape.inputs[k * tape.ins.length + at] === 0, `step ${k}`);
});

/** Level at 5,000 ft at a speed, wings held level: 3 s, then `rudder` held 6 s, then centred and watched 8 s. */
const holds = new Map();
async function held(knots, rudder) {
  const key = `${knots} ${rudder}`;
  if (holds.has(key)) return holds.get(key);
  const flight = P.inTheAir(await module(), A, 5000, knots), level = P.levelPilot(5000, flight.trimmed.pitch), throttle = flight.trimmed.throttle;
  const pilot = (rudderNow) => (r) => ({ throttle, pitch: level(r), roll: P.wingsLevel(r), rudder: rudderNow });
  P.fly(flight, 3, pilot(0));
  const before = P.seen(flight), hold = P.fly(flight, 6, pilot(rudder));
  const read = (name) => flight.get(name);
  const beta = read('aero/beta-rad'), qS = read('aero/qbar-psf') * read('metrics/Sw-sqft');
  const end = {
    beta, dragSlip: read('simple/drag-slip'), liftKept: read('simple/lift-in-a-slip'), rudderDeg: read('fcs/rudder-pos-deg'), copilot: read(COPILOTS), pilots: read(PILOTS),
    // The forces JSBSim adds up, over dynamic pressure and wing area, beside the parts this file's rules make them of.
    drag: read('aero/force/drag-lbs') / qS, lift: read('aero/force/lift-lbs') / qS, dragParts: read('simple/drag-own') + (1 - read('simple/stalled')) * read('simple/drag-per-lift2') * read('simple/lift-flying') ** 2,
    liftParts: read('simple/lift-flying'), stalled: read('simple/stalled'),
  };
  const after = P.fly(flight, 8, pilot(0)), t0 = after[0].t;
  flight.dispose();
  const last = hold.filter((r) => r.t >= hold.at(-1).t - 1);
  let back = 0;
  for (const r of after) if (Math.abs(r.slip) > 0.5) back = r.t - t0 + DT;
  const out = {
    knots, rudder, before, end, steady: last.reduce((sum, r) => sum + r.slip, 0) / last.length, most: Math.max(...hold.map((r) => Math.abs(r.slip))), back,
    bank: Math.max(...hold.map((r) => Math.abs(r.bank))), ft: [Math.min(...hold.map((r) => r.ft)), Math.max(...hold.map((r) => r.ft))], turned: hold.at(-1).heading - hold[0].heading, endKt: hold.at(-1).kt,
    atRest: after.at(-1).slip,
  };
  holds.set(key, out);
  return out;
}

test('f4c rudder: "Level at 5,000 ft, wings held level, full rudder held 6 s at 200, 300 and 450 knots: steady slip 5.0 to 6.5 degrees; most 7.0 or less; after letting go, within 0.5 of coordinated in 3.5 s at 200 knots and 1.5 s at 300 and 450. Half rudder at 300 knots: 2.4 to 3.4."', async () => {
  report.line('f4c rudder: level at 5,000 ft, wings held level, the rudder put over at once, held 6 s and let go (the slip: the nose right of the way it is going):');
  const planned = { 200: '6.6 / 5.8, 2.7 s', 300: '6.2 / 5.8, 0.85 s', 450: '5.7 / 5.6, 0.72 s' };
  for (const [knots, within] of [[200, 3.5], [300, 1.5], [450, 1.5]]) {
    const h = await held(knots, 1), slip = -h.steady;
    say(`${knots} kt, full right rudder: the slip ${f2(h.most)} degrees at most and ${f2(slip)} steady (the line: 7.0 or less; 5.0 to 6.5); the rudder ${f1(-h.end.rudderDeg)} degrees right (the copilot's feet asking ${f1(Math.abs(h.end.copilot) * 100)}% ${h.end.copilot > 0 ? 'left' : 'right'}); banked ${f1(h.bank)} at most, the heading ${f0(h.turned)} degrees round, ${f0(h.ft[0])} to ${f0(h.ft[1])} ft, ${f0(h.endKt)} kt at the end; let go, within 0.5 of coordinated in ${f2(h.back)} s (the line: ${within}) | the planning flights: ${planned[knots]}`);
    assert.ok(Math.abs(h.before.slip) < 0.05 && Math.abs(h.before.kt - knots) < 2 && Math.abs(h.before.ft - 5000) < 20, 'it starts level, at the speed, coordinated');
    assert.equal(h.end.pilots, -1, 'the pilot\'s rudder is all the way over');
    assert.ok(slip >= 5.0 && slip <= 6.5, `${knots} kt: steady slip ${slip} degrees`);
    assert.ok(h.most <= 7.0, `${knots} kt: the most slip ${h.most} degrees`);
    assert.ok(h.back <= within, `${knots} kt: coordinated again in ${h.back} s`);
    assert.ok(Math.abs(h.atRest) < 0.1, `${knots} kt: and it stays coordinated (${h.atRest} degrees 8 s on)`);
    // The other way is the same flight in a mirror.
    const left = await held(knots, -1);
    assert.ok(Math.abs(left.steady + h.steady) < 0.02 && Math.abs(left.most - h.most) < 0.02 && Math.abs(left.back - h.back) < 0.05, `${knots} kt, full left rudder: ${left.steady} steady, ${left.most} at most, ${left.back} s`);
  }
  const half = await held(300, 0.5), slip = -half.steady;
  say(`300 kt, half right rudder: the slip ${f2(slip)} degrees steady (the line: 2.4 to 3.4), ${f2(half.most)} at most; let go, coordinated in ${f2(half.back)} s`);
  assert.ok(slip >= 2.4 && slip <= 3.4, `half rudder at 300 kt: ${slip} degrees`);
});

test('f4c rudder: "Read back at the full slip: the drag is up by 0.019 of the wing\'s, within 10%; the lift is down 1.0%, within 0.2."', async () => {
  assert.equal(SLIP_DRAG, 0.19, 'the F-4C\'s one new number');
  for (const knots of [200, 300, 450]) {
    const { end } = await held(knots, 1), slip = Math.abs(end.beta) * DEG, down = (1 - end.liftKept) * 100;
    say(`${knots} kt, at the slip full rudder holds (${f2(slip)} degrees): the slip adds ${f4(end.dragSlip)} to the drag, of the wing's (the line: 0.019 within 10%, 0.0171 to 0.0209), ${f1((end.dragSlip / (end.drag - end.dragSlip)) * 100)}% more than it had; the lift is down ${f2(down)}% (the line: 1.0 within 0.2)`);
    assert.ok(Math.abs(end.dragSlip / 0.019 - 1) <= 0.10, `${knots} kt: the drag is up ${end.dragSlip}`);
    assert.ok(Math.abs(down - 1.0) <= 0.2, `${knots} kt: the lift is down ${down}%`);
    // They are the rules, to the last digit, and they are in the forces JSBSim adds up.
    assert.equal(end.dragSlip, SLIP_DRAG * Math.abs(end.beta), 'the drag: the number times the slip');
    assert.ok(Math.abs(end.liftKept - Math.cos(end.beta) ** 2) < 1e-15, 'the lift: the cosine of the slip, squared');
    assert.equal(end.stalled, 0, 'flying, not stalled');
    assert.ok(Math.abs(end.drag - (end.dragParts + end.dragSlip)) < 1e-12, `the drag JSBSim adds up has it: ${end.drag} against ${end.dragParts} and ${end.dragSlip}`);
    assert.ok(Math.abs(end.lift - end.liftKept * end.liftParts) < 1e-12, `and the lift: ${end.lift} against ${end.liftKept} of ${end.liftParts}`);
  }
  // Coordinated, a slip costs nothing to speak of: the same read-back with the rudder centred.
  const flight = P.inTheAir(await module(), A, 5000, 300), level = P.levelPilot(5000, flight.trimmed.pitch), throttle = flight.trimmed.throttle;
  P.fly(flight, 6, (r) => ({ throttle, pitch: level(r), roll: P.wingsLevel(r) }));
  const none = { drag: flight.get('simple/drag-slip'), kept: flight.get('simple/lift-in-a-slip') };
  flight.dispose();
  say(`300 kt, the rudder centred: the slip adds ${none.drag.toExponential(1)} to the drag and the wing keeps ${none.kept} of its lift`);
  assert.ok(none.drag < 1e-5 && 1 - none.kept < 1e-8, 'coordinated: nothing');
});

/** A straight taxi to 10 knots on the test field, then `pilot` held 2 s: the nosewheel, the rudder and the ailerons at every step. */
function taxi(m, pilot) {
  const flight = Flight.start(m, A), groundKt = () => flight.value('velocities/vg-fps') / KT;
  P.fly(flight, 60, () => (groundKt() >= 10 ? false : { throttle: 0.4, brake: false }));
  const from = { kt: groundKt(), heading: flight.value('attitude/psi-rad') * DEG }, rows = [];
  for (let k = 0; k < Math.round(2 / DT); k++) {
    flight.fly({ throttle: 0.4, brake: false, ...pilot });
    assert.equal(flight.step(1), 0);
    rows.push({ wheel: flight.value('fcs/steer-pos-deg'), rudder: flight.value('fcs/rudder-pos-rad') * DEG, aileron: flight.value('fcs/left-aileron-pos-rad') * DEG, share: flight.get('simple/wheel-share'), kt: groundKt(), copilot: flight.get(COPILOTS) });
  }
  const end = { heading: flight.value('attitude/psi-rad') * DEG, onWheels: P.seen(flight).onWheels };
  flight.dispose();
  return { from, rows, end };
}

// Pull request 6's line compared the rudder with the tilt, which steered then. Since pull request 8 (the owner, 7
// December 2026: the slider steers, the tilt is the ailerons, always) the tilt steers nothing, so the line is held
// to the figure full tilt gave when it was written: all of the rudder, and all of the nosewheel's travel by its
// share at that speed. What the two did together (added, to the pedals' stops) is replaced by that decision.
test('f4c rudder: "On the ground at 10 knots, full rudder turns the nosewheel as far as full tilt does today (read back)": as far as full tilt did until pull request 8; since then the tilt turns neither', async () => {
  const m = await module(), NOSEWHEEL = Number(file.match(/<max_steer unit="DEG"> (\d+) <\/max_steer>/)[1]), RUDDER = declared('simple/rudder-deg'), AILERON = declared('simple/aileron-deg');
  const tilt = taxi(m, { roll: 1 }), rudder = taxi(m, { rudder: 1 }), both = taxi(m, { roll: 1, rudder: 1 }), against = taxi(m, { roll: 1, rudder: -1 }), part = taxi(m, { roll: 0.3, rudder: 0.3 }), left = taxi(m, { rudder: -1 });
  assert.ok(Math.abs(tilt.from.kt - 10) < 0.1 && tilt.from.kt === rudder.from.kt && Math.abs(tilt.from.heading - 90) < 0.01, `a straight taxi to ${tilt.from.kt} kt`);
  const first = rudder.rows[0], last = rudder.rows.at(-1);
  say(`on the ground at ${f1(rudder.from.kt)} kt, full right rudder: the nosewheel ${f2(first.wheel)} degrees right at once (${f0(first.share * 100)}% of its ${NOSEWHEEL}) and ${f2(last.wheel)} 2 s on at ${f1(last.kt)} kt, the rudder ${f1(-last.rudder)} degrees right, the heading ${f1(rudder.end.heading - rudder.from.heading)} degrees round; full right tilt: the nosewheel ${f2(tilt.rows[0].wheel)} and ${f2(tilt.rows.at(-1).wheel)}, the rudder ${f1(-tilt.rows.at(-1).rudder)}, the left aileron ${f1(tilt.rows.at(-1).aileron)}, ${f2(tilt.end.heading - tilt.from.heading)} degrees round`);
  assert.ok(first.wheel > 60 && rudder.end.heading - rudder.from.heading > 10 && rudder.end.onWheels, 'it steers, to the right');
  rudder.rows.forEach((row, k) => {
    assert.ok(Math.abs(row.wheel - row.share * NOSEWHEEL) < 1e-9 && Math.abs(row.rudder + RUDDER) < 1e-9, `step ${k}: all of the rudder, and the nosewheel's share at this speed, as full tilt turned them`);
    assert.equal(row.aileron, 0, 'the slider does not move the ailerons');
    assert.ok(tilt.rows[k].wheel === 0 && tilt.rows[k].rudder === 0 && Math.abs(tilt.rows[k].aileron - AILERON) < 1e-9, `step ${k}: full tilt turns neither, and is all of the ailerons`);
  });
  assert.ok(Math.abs(tilt.end.heading - tilt.from.heading) < 0.5, `full tilt: straight ahead (${tilt.end.heading - tilt.from.heading} degrees)`);
  // The tilt adds nothing to the slider and takes nothing from it; and left is right in a mirror.
  // (The ailerons lean the airplane a little, so its speed and the nosewheel's share are its own from the second step on.)
  assert.ok(both.rows[0].wheel === rudder.rows[0].wheel && both.rows.every((row) => Math.abs(row.wheel - row.share * NOSEWHEEL) < 1e-9 && Math.abs(row.rudder + RUDDER) < 1e-9), 'full tilt and full rudder together: the rudder\'s alone');
  assert.ok(against.rows[0].wheel === left.rows[0].wheel && against.rows.every((row) => Math.abs(row.wheel + row.share * NOSEWHEEL) < 1e-9 && Math.abs(row.rudder - RUDDER) < 1e-9), 'full right tilt against full left rudder: the rudder\'s alone, to the left');
  assert.ok(Math.abs(part.rows[0].wheel - 0.3 * part.rows[0].share * NOSEWHEEL) < 1e-9 && Math.abs(part.rows[0].rudder + 0.3 * RUDDER) < 1e-9, 'three tenths of each: three tenths of the pedals');
  const mirror = { wheel: Math.max(...left.rows.map((row, k) => Math.abs(row.wheel + rudder.rows[k].wheel))), heading: Math.abs((left.end.heading - left.from.heading) + (rudder.end.heading - rudder.from.heading)) };
  assert.ok(mirror.wheel < 0.01 && mirror.heading < 0.01, `full left rudder: the same, to the left (the nosewheel within ${mirror.wheel} degrees of the mirror, the turn within ${mirror.heading})`);
  say(`full tilt and full rudder together: the nosewheel ${f2(both.rows[0].wheel)} degrees (the rudder's alone); full right tilt against full left rudder: ${f2(against.rows[0].wheel)}; three tenths of each: ${f2(part.rows[0].wheel)}`);
});

for (const variant of VARIANTS) {
  test(`${variant}, f4c rudder: the control goes through the Worker's messages, to the F-4C and to no airplane without it`, async () => {
    const inSrc = (path) => new URL(path, new URL('../src/', import.meta.url));
    const workerWith = async (aircraft, list) => {
      const timer = madeUpTimer(), states = [];
      let handle;
      const client = new WorkerClient((message) => void handle(message));
      handle = createHandler((message) => {
        if (message.type === 'state') states.push(message);
        else queueMicrotask(() => client.receive(message));
      }, flightRun(timer, list));
      const pack = buildPack(new Map(aircraft.files.map((path) => [path, aircraft.own ? readFileSync(fileURLToPath(inSrc(pageHomeOf(aircraft) + path))) : bytesOf(aircraft, path)])));
      await client.request({ type: 'init', moduleUrl: inSrc(BUILDS[variant].module).href, packs: [['/data', pack]] });
      const started = await client.request({ type: 'fly', aircraft: aircraft.model });
      const send = async (controls, ms) => { await client.request({ type: 'controls', controls }); timer.fire(); timer.run(ms); return states.at(-1).state; };
      return { started, send, end: () => client.request({ type: 'end' }) };
    };
    // The F-4C, by the app's own list: parked, the brakes on, the rudder follows the message (on the ground it is the pedals).
    const f4c = await workerWith(A, undefined), at = (name) => f4c.started.stateNames.indexOf(name);
    assert.ok(f4c.started.inputNames.includes(PILOTS), 'the flight\'s inputs have the pilot\'s rudder');
    assert.equal(f4c.started.stateNames.length, 34 + A.contacts.length, 'the state is milestone 1\'s 34 numbers and the contact points: nothing added to it');
    const right = await f4c.send({ rudder: 1 }, 500), centred = await f4c.send({ rudder: 0 }, 500), left = await f4c.send({ rudder: -0.5 }, 500);
    assert.ok(Math.abs(right[at('fcs/rudder-pos-rad')] * DEG + 30) < 1e-9 && right[at('fcs/steer-pos-deg')] > 60, `full right rudder: the rudder ${right[at('fcs/rudder-pos-rad')] * DEG} degrees, the nosewheel ${right[at('fcs/steer-pos-deg')]}`);
    assert.ok(centred[at('fcs/rudder-pos-rad')] === 0 && centred[at('fcs/steer-pos-deg')] === 0, 'centred: straight');
    assert.ok(Math.abs(left[at('fcs/rudder-pos-rad')] * DEG - 15) < 1e-9 && left[at('fcs/steer-pos-deg')] < -30, 'half left rudder: half of each, to the left');
    await f4c.end();
    // An airplane without it, handed in (it is not in the app): the message changes nothing in the state it gives out.
    const states = [];
    for (const controls of [{ throttle: 0.5 }, { throttle: 0.5, rudder: 1 }]) {
      const cessna = await workerWith(C172X, { c172x: C172X });
      assert.ok(!cessna.started.inputNames.includes(PILOTS));
      states.push(await cessna.send(controls, 3000));
      await cessna.end();
    }
    assert.ok(states[0].length > 34 && states[0].every((x, i) => Object.is(x, states[1][i])), 'the Cessna, sent a rudder: the same state, to the last digit');
    console.log(`  ${variant}: through the Worker, the F-4C's rudder ${f1(-right[at('fcs/rudder-pos-rad')] * DEG)} degrees right at full right rudder and ${f1(left[at('fcs/rudder-pos-rad')] * DEG)} left at half left; the Cessna, sent a rudder, is unmoved`);
  });
}

test('f4c rudder, reported (no pass or fail; docs/milestones/4.5.md, pull request 6): the sink on a 150 knot final with the rudder full and centred; full back tilt and full rudder at the stall for 15 s', async () => {
  const m = await module();
  // The final: steady hands on a 3 degree final at 150 knots with gear and full flaps; then, for 40 s, the throttle
  // left where it was, the speed held with the nose, and the rudder as given. Two pilots: one who keeps the track
  // with opposite bank (a forward slip, as it is flown), one who only holds the wings level (it skids round a turn).
  report.line('f4c rudder, reported: a 3 degree final at 150 kt, gear and full flaps, the throttle fixed, the speed held with the nose, the last 10 s of 40:');
  const sinks = {};
  for (const [name, rollOf] of [['the track kept with opposite bank (a forward slip)', (flight, r) => P.bankTo(r, P.clamp(-3 * (Math.atan2(flight.value('velocities/v-east-fps'), flight.value('velocities/v-north-fps')) * DEG - 90), -25, 25))], ['the wings only held level', (flight, r) => P.wingsLevel(r)]]) {
    for (const rudder of [0, 0.5, 1]) {
      const { flight, stick, throttle } = settledOnPath(m, A, { knots: 150 }), from = P.seen(flight);
      let trim = stick, lean = 0;
      const rows = P.fly(flight, 40, (r) => {
        const fast = r.kt - 150;
        lean = P.clamp(lean + 0.05 * DT * fast, -20, 20);
        const off = from.pitch + lean + P.clamp(0.5 * fast, -10, 10) - r.pitch;
        trim = P.clamp(trim + 0.03 * DT * off, -1, 1);
        return { throttle, pitch: P.clamp(trim + 0.06 * off - 0.025 * r.pitchRate, -1, 1), roll: rollOf(flight, r), rudder };
      });
      const last = rows.filter((r) => r.t >= rows.at(-1).t - 10), mean = (of) => last.reduce((sum, r) => sum + of(r), 0) / last.length, path = pathOf(flight, rows.at(-1));
      flight.dispose();
      sinks[`${name} ${rudder}`] = mean((r) => r.fpm);
      say(`${name}, rudder ${rudder === 0 ? 'centred' : rudder === 1 ? 'full right' : 'half right'}: ${f0(-mean((r) => r.fpm))} ft/min down at ${f1(mean((r) => r.kt))} kt (${f0(sinks[`${name} 0`] - mean((r) => r.fpm))} more than centred), the path ${f1(-path)} degrees down, the slip ${f1(-mean((r) => r.slip))} degrees, banked ${f1(Math.abs(mean((r) => r.bank)))} ${mean((r) => r.bank) < -0.05 ? 'left' : mean((r) => r.bank) > 0.05 ? 'right' : ''}`);
    }
  }
  say('the planning flight (docs/milestones/4.5.md, section 1, with the drag alone): about 230 ft/min more at full rudder');

  // The stall: slowing a knot a second at idle to full back tilt (the checkride's), then full back tilt and full
  // rudder held 15 s with the roll stick left alone; then everything let go for a second, and a pilot's pull-out.
  report.line('f4c rudder, reported: full back tilt and full right rudder at the stall for 15 s, the roll stick left alone, idle (issue #92):');
  const { flight, angle } = P.slowDown(m, A, { fromKt: 190, heightFt: 15000, until: (r, stick) => stick >= 1 }), at = P.seen(flight);
  const hold = P.fly(flight, 15, () => ({ throttle: 0, pitch: 1, roll: 0, rudder: 1 })), t0 = P.seen(flight).t;
  const gone = P.fly(flight, 1, () => ({ throttle: 0, pitch: 0, roll: 0, rudder: 0 })), g = P.gPilot(0);
  const out = P.fly(flight, 30, (r) => (r.pitch >= 0 ? false : { throttle: 0, pitch: g(r, 4), roll: P.wingsLevel(r), rudder: 0 }));
  flight.dispose();
  const rec = P.recovery([...gone, ...out], t0, angle), end = hold.at(-1), rolled = hold.reduce((sum, r) => sum + r.rollRate * DT, 0);
  say(`full back tilt reached at ${f0(at.kt)} kt and ${f0(at.ft)} ft; held 15 s with full right rudder: stalled ${f0((hold.filter((r) => Math.abs(r.alpha) > angle).length / hold.length) * 100)}% of the time, the slip ${f1(Math.max(...hold.map((r) => Math.abs(r.slip))))} degrees at most, it rolled ${f0(rolled)} degrees in all (${f0(end.rollRate)} a second at the end, past ${f0(Math.max(...hold.map((r) => Math.abs(r.bank))))} of bank), the nose to ${f0(-Math.min(...hold.map((r) => r.pitch)))} degrees down, ${f0(hold[0].ft - end.ft)} ft lost, ${f0(Math.min(...hold.map((r) => r.kt)))} to ${f0(Math.max(...hold.map((r) => r.kt)))} kt`);
  say(`let go: flying again ${rec.flying === null ? 'never' : `${f2(rec.flying)} s`} later${rec.uprightThen ? ', upright' : ''}, the nose ${f0(-gone.at(-1).pitch)} degrees down at ${f0(gone.at(-1).kt)} kt a second on; a 4 g pull-out from there: level ${f1(out.at(-1).t - t0)} s after letting go, ${f0(end.ft - Math.min(...out.map((r) => r.ft)))} ft lower, ${f0(out.at(-1).kt)} kt | the planning flights: no spin, the jet rolled through inverted and dropped its nose, 1,700 ft lost in 15 s, flying again 0.4 s after letting go`);
});

/** A minute and a half from the brakes' release: a nudge of rudder each way on the roll, the takeoff, level at 1,500 ft, and the rudder full, centred, half the other way and thrown from stop to stop. */
function rudderInAndOut(m) {
  const flight = Flight.start(m, A, { record: true }), level = P.levelPilot(1500), seen = { most: 0, off: null, onTheRoll: 0 };
  let up = false, levelling = false;
  P.fly(flight, 90, (r, t) => {
    up ||= !r.onWheels && r.agl > 50;
    levelling ||= r.ft > 1200;
    if (!r.onWheels && seen.off === null) seen.off = r.kt;
    const rudder = t < 3 ? 0 : t < 4 ? 0.15 : t < 5 ? -0.15 : t < 45 ? 0 : t < 51 ? 1 : t < 56 ? 0 : t < 62 ? -0.5 : t < 68 ? 0 : t < 72 ? -1 : t < 78 ? 1 : 0;
    if (r.onWheels && rudder !== 0) seen.onTheRoll = Math.max(seen.onTheRoll, Math.abs(flight.value('fcs/steer-pos-deg')));
    if (!r.onWheels) seen.most = Math.max(seen.most, Math.abs(r.slip));
    return { throttle: levelling ? 0.7 : 1, brake: false, gear: !up, flaps: up ? 0 : 0.5, speedbrake: false, pitch: levelling ? level(r) : P.wingsTakeoffPilot(r), roll: r.onWheels ? 0 : P.wingsLevel(r), rudder };
  });
  const end = P.seen(flight), tape = flight.tape();
  flight.dispose();
  return { tape, end, ...seen };
}

test('f4c rudder: "GitHub\'s native replay of a tape with rudder in it."', async () => {
  const flown = {};
  for (const variant of VARIANTS) flown[variant] = rudderInAndOut(await module(variant));
  const { tape, end, most, off, onTheRoll } = flown.weh, at = tape.ins.indexOf(PILOTS), sent = new Set();
  for (let k = 0; k < tape.steps; k++) sent.add(-tape.inputs[k * tape.ins.length + at] || 0);
  report.line(`f4c rudder: a ${tape.steps}-step tape: a nudge of rudder each way on the takeoff roll (the nosewheel to ${f1(onTheRoll)} degrees), airborne at ${f0(off)} kt, level at 1,500 ft, the rudder full right, centred, half left, centred, and full left to full right at once (on the tape: ${[...sent].sort((a, b) => a - b).join(', ')}); the most slip ${f1(most)} degrees; it ends at ${f0(end.kt)} kt and ${f0(end.ft)} ft, the slip ${f2(end.slip)}`);
  assert.deepEqual([...sent].sort((a, b) => a - b), [-1, -0.5, -0.15, 0, 0.15, 1], 'the pilot\'s rudder is on the tape, all the way both ways');
  assert.ok(most > 5 && most < 12 && onTheRoll > 1, 'it slipped in the air and steered on the roll');
  assert.ok(Math.abs(end.slip) < 0.5 && Math.abs(end.ft - 1500) < 200, 'and ends level and coordinated');
  assert.equal(tape.own, true);
  assert.deepEqual(tape.stepping, A.stepping);
  assert.ok(bitEqual(flown.weh.tape.states, flown.jseh.tape.states).equal, 'both builds recorded the same flight');
  // Matching native over the whole flight, by milestone 1's lines, as tests/f4c-ground.test.js has them for the circuit.
  const { native, ensemble } = flyNative(tape, 'rudder-f4c');
  for (const variant of VARIANTS) {
    const whole = classB(native, flyWasm(await module(variant), tape, `rudder-f4c-${variant}-judged`, JUDGED, { stepByStep: true }), ensemble);
    say(`${variant} against native, whole flight: ${whole.refused ? `REFUSED: ${whole.refused}` : whole.pass ? 'pass' : 'FAIL'} (${whole.rowsJudged} rows)`);
    for (const col of whole.columns) say(`  ${col.column}: largest difference ${fmt(col.maxAbs)}; allowed ${fmt(col.allowed)} (line ${fmt(col.cap)}, native's own spread ${fmt(col.spread)})`);
    assert.ok(whole.pass, `${variant}: the whole flight against native`);
  }
});
