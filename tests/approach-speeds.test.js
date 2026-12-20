// The approach speeds, precise: the copilot's slowest trim speeds on Advanced Trim, below which he never trims
// nose-up by himself, for the F-4C and the P-51D. New in FSG, milestone 6.5, pull request 4
// (docs/milestones/6.5.md, "The approach speeds, precise"; issue #161; the owner, 19 December 2026: "Precision is
// good. Not whole numbers."). To 0.0.62 they were in whole fives: 175, 155 and 150 knots, and 105, 100 and 100.
//
// The rule is the F-4C's, of milestone 4.5: 1.2 times the stall for the flaps. Clean and at Full the stall is the
// airplane's own number in its file (`simple/stall-clean-kt`, `simple/stall-landing-kt`). At 1/2 flaps a file
// has no stall speed, so it is the stall as flown there.
//
// The plan's "done" lines, written before anything was flown, and how each is judged here:
//   "Each airplane's 1/2 flap stall is flown as its clean and landing stalls are (idle, slowing a knot a second
//    by the nose, gear down), in both builds, as a test line. Its file's 1/2 number is 1.2 times that, to a tenth
//    of a knot, the precision its other trim speeds carry, and the test holds the two together within 0.05."
//                     `stallSpeed` of tests/checkride/simple-pilot.js, the helper the two airplanes' own stall
//                     lines fly (tests/f4c.test.js at 6,000 ft, tests/p51d.test.js at 12,000 ft: each airplane's
//                     1/2 flap stall is flown at its own height), with the gear down and the flaps at 1/2, in
//                     each build. The speed really fell 0.7 to 1.3 knots a second, as those lines ask.
//   "If the F-4C's comes out further than a knot from 156, or the two builds disagree in the first decimal, the
//    chat reports it and does not go looking for the old method."
//                     both are asserted: neither happened (156.75, and the builds agree to the last digit).
//   "On Simple Trim the F-4C's circuit and a recorded takeoff of each airplane tape the same bit for bit as on
//    0.0.59."         against scratch copies of the two files with the three numbers as they were (the numbers
//                     are all that changed in what JSBSim reads; the comments beside them changed too), in each
//                     build: the circuit of tests/checkride/circuit.js, and a recorded minute's takeoff that
//                     works the gear and the flaps to every setting. 0.0.59's files and 0.0.62's are the same
//                     in these numbers. The KC-135R's file is not changed, nor anything it loads, nor the
//                     copilot's code, so nothing of its flight can differ; its numbers are held by its own test
//                     (tests/kc135r.test.js, "the slowest trim speeds are the approach speeds").
//   "No comment in either file says 'whole fives'."   read.
// The Advanced Trim lines are the airplanes' own tests' (tests/f4c-copilot-trim.test.js, tests/p51d.test.js,
// tests/trim-button.test.js, tests/trim-switch.test.js, tests/f4c-flaps-pitch.test.js).
import assert from 'node:assert/strict';
import test from 'node:test';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { P51D } from '../src/sim/aircraft/p51d.js';
import { DT, Flight } from '../src/sim/game.js';
import { Report } from '../jsbsim/tests/lib/harness.js';
import { VARIANTS, loadVariant } from '../jsbsim/tests/lib/node.js';
import { flyCircuit } from './checkride/circuit.js';
import { bytesOf, moduleWith, mount } from './checkride/files.js';
import { sameFlight } from './checkride/same-flight.js';
import * as P from './checkride/simple-pilot.js';

const report = new Report('approach-speeds');
test.after(() => report.save());
const say = (line) => report.line(`  ${line}`);

const NAMES = ['copilot/slowest-trim-kt', 'copilot/slowest-trim-half-flaps-kt', 'copilot/slowest-trim-landing-kt'];
/** Each airplane: how its 1/2 flap stall is flown (its own stall lines' height), the plan's estimate, and the three numbers as they were to 0.0.62. */
const AIRPLANES = [
  { aircraft: F4C, how: { fromKt: 180, heightFt: 6000, gear: true, flaps: 0.5 }, estimate: 156, before: [175, 155, 150] },
  { aircraft: P51D, how: { fromKt: 120, heightFt: 12000, gear: true, flaps: 0.5 }, estimate: 102, before: [105, 100, 100] },
];
const fileOf = (aircraft) => bytesOf(aircraft, aircraft.files[0]).toString();
const declared = (file, name) => Number(file.match(new RegExp(`<property value="([^"]+)"> ${name} </property>`))[1]);
const toATenth = (x) => Math.round(x * 10) / 10;

test('approach speeds: "Each airplane\'s 1/2 flap stall is flown as its clean and landing stalls are (idle, slowing a knot a second by the nose, gear down), in both builds, as a test line. Its file\'s 1/2 number is 1.2 times that, to a tenth of a knot, and the test holds the two together within 0.05."; clean and at Full, 1.2 times the file\'s own stall speeds', async () => {
  for (const { aircraft, how, estimate } of AIRPLANES) {
    const file = fileOf(aircraft), [clean, half, landing] = NAMES.map((name) => declared(file, name));
    assert.deepEqual(aircraft.assists.copilotTrim.slowest.map(([, name]) => name), NAMES, 'the copilot reads these three');
    const flown = [];
    for (const variant of VARIANTS) {
      const s = P.stallSpeed(await moduleWith(aircraft, variant), aircraft, how);
      flown.push(s.kt);
      say(`${variant}, ${aircraft.model}: the stall with gear and flaps 1/2, idle, slowing a knot a second by the nose from level flight at ${s.fromKt.toFixed(0)} kt and ${how.heightFt.toLocaleString('en-US')} ft: the angle of attack passes ${s.angle.toFixed(2)} degrees at ${s.kt.toFixed(2)} kt (slowing ${s.knotsASecond.toFixed(2)} kt a second over the last 10 s); 1.2 times that is ${(1.2 * s.kt).toFixed(2)} kt, and the file has ${half}`);
      assert.ok(s.knotsASecond > 0.7 && s.knotsASecond < 1.3, `slowing a knot a second (${s.knotsASecond})`);
      assert.ok(Math.abs(half - 1.2 * s.kt) <= 0.05, `${aircraft.model}: the file's ${half} kt at 1/2 is 1.2 times the stall flown there (${1.2 * s.kt})`);
    }
    assert.equal(half, toATenth(half), 'to a tenth of a knot');
    assert.equal(toATenth(flown[0]), toATenth(flown[1]), `the two builds agree in the first decimal (${flown.join(', ')})`);
    if (aircraft === F4C) assert.ok(Math.abs(1.2 * flown[0] - estimate) <= 1, `within a knot of the plan's ${estimate} (${1.2 * flown[0]})`);
    // Clean and at Full: the file's own stall speeds.
    const stalls = [declared(file, 'simple/stall-clean-kt'), declared(file, 'simple/stall-landing-kt')];
    assert.equal(clean, toATenth(1.2 * stalls[0]), `clean: 1.2 times the file's ${stalls[0]}`);
    assert.equal(landing, toATenth(1.2 * stalls[1]), `at Full: 1.2 times the file's ${stalls[1]}`);
    say(`${aircraft.model}: the slowest trim speeds ${clean}, ${half} and ${landing} kt (clean, 1/2, Full): 1.2 times ${stalls[0]}, the ${flown[0].toFixed(2)} flown, and ${stalls[1]}; the plan's estimate at 1/2 was ${aircraft === F4C ? '' : 'about '}${estimate}`);
  }
});

test('approach speeds: "No comment in either file says \'whole fives\'."', () => {
  for (const { aircraft } of AIRPLANES) assert.ok(!/whole\s+fives/.test(fileOf(aircraft)), aircraft.files[0]);
});

/** A recorded minute: a takeoff at full throttle from the takeoff setting, the gear up at 20 s, then the flaps to every setting, 8 s at each. */
function takeoff(module, aircraft) {
  const flight = Flight.start(module, aircraft, { record: true }), ats = aircraft.flaps.settings.map((s) => s.at), order = [0, 2, 1, 0, 1];
  let airborne = 0;
  for (let k = 0; k < Math.round(60 / DT); k++) {
    const t = k * DT, r = P.seen(flight);
    if (!r.onWheels) airborne++;
    flight.fly({ brake: false, throttle: 1, gear: t < 20, flaps: ats[t < 20 ? aircraft.flaps.takeoff : order[Math.floor((t - 20) / 8)]], roll: r.onWheels ? 0 : P.wingsLevel(r), pitch: P.wingsTakeoffPilot(r) });
    assert.equal(flight.step(1), 0, `JSBSim stopped: ${flight.fdm.lastError()}`);
  }
  const tape = flight.tape();
  flight.dispose();
  return { tape, airborne };
}

test('approach speeds: "On Simple Trim the F-4C\'s circuit and a recorded takeoff of each airplane tape the same bit for bit as on 0.0.59."', async () => {
  for (const variant of VARIANTS) for (const { aircraft, before: numbers } of AIRPLANES) {
    // The file as it was: the three numbers of 0.0.59 (and of every version to 0.0.62).
    let own = fileOf(aircraft);
    NAMES.forEach((name, i) => {
      const line = new RegExp(`<property value="[^"]+"> ${name} </property>`);
      assert.equal(own.split(line).length, 2, `${name} is declared once`);
      own = own.replace(line, `<property value="${numbers[i]}"> ${name} </property>`);
    });
    assert.deepEqual(NAMES.map((name) => declared(own, name)), numbers, 'the scratch copy has the numbers as they were');
    const now = await moduleWith(aircraft, variant), before = mount(await loadVariant(variant), aircraft);
    before.writeFile(`/data/${aircraft.files[0]}`, own);
    if (aircraft === F4C) {
      const flown = flyCircuit(now, aircraft, { record: true }), was = flyCircuit(before, aircraft, { record: true });
      assert.ok(flown.marks.stopped && flown.ended === null && flown.touchdowns.length > 0, 'the circuit was flown to a stop');
      sameFlight(was.tape, flown.tape, `${variant}: the F-4C's circuit on Simple Trim`);
      say(`${variant}, f4c, Simple Trim: the circuit's ${flown.tape.steps}-step tape is the same, bit for bit, on a scratch copy of f4c.xml with ${numbers.join(', ')}`);
    }
    const flown = takeoff(now, aircraft), was = takeoff(before, aircraft);
    assert.ok(flown.airborne > 20 / DT, `${aircraft.model}: it took off (${flown.airborne} steps in the air)`);
    sameFlight(was.tape, flown.tape, `${variant}: ${aircraft.model}'s takeoff on Simple Trim`);
    say(`${variant}, ${aircraft.model}, Simple Trim: a ${flown.tape.steps}-step takeoff that works the gear and every flap setting is the same, bit for bit, on a scratch copy of its file with ${numbers.join(', ')}`);
  }
});
