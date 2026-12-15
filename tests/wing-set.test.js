// The wing set on the fuselage: milestone 6, feel round 1, part B (docs/milestones/6.md). The owner, 15 December
// 2026, after flying the KC-135R in 0.0.56: "In the real jet, I'm not used to having so many degrees of pitch"
// between the flight path marker and the waterline; on final at 149 knots with gear and flaps 50, where the game
// showed about 6 degrees, "About 3 to 4 degrees". To 0.0.57 the shared lift curve made no lift with the nose on
// the flight path, so every airplane carried all of its lift as nose-up angle. Since 0.0.58 the shared physics
// works on the wing's angle: the angle of attack plus the wing's incidence, JSBSim's own number in the airplane's
// metrics (aircraft/simple/aero.xml, "Lift"), and the KC-135R's incidence is the tunnel's zero-lift angle, 2.71
// degrees. The F-4C's and the P-51D's are nothing.
//
// This file's first run failed the second line, and found a fault: the first build read JSBSim's own angle for
// the wing (aero/alpha-wing-rad), which JSBSim works out after the shared physics' functions have run, so every
// airplane flew on its angle of a step ago and the F-4C's circuit came out four steps shorter (58,502 for 58,506).
// The shared physics adds the incidence itself now.
//
// The "done" lines were written in the plan before anything was flown for it, and are not changed after a
// result; each test is named for its line, in the line's words. Lines B3 and B4 are the tanker's own tests as
// they were written (tests/kc135r.test.js, tests/kc135r-ground.test.js), and B5 is reported there with the
// takeoff. How each line here is read, where its words leave a choice:
//   "declared by all three"   Each airplane's file has JSBSim's <wing_incidence> once, in its metrics, and JSBSim
//                     reads it back (metrics/iw-rad). The shared physics reads the wing's angle, and the
//                     fuselage's only to make the wing's from.
//   "the F-4C's circuit on each trim and a recorded takeoff of each of the two that works every control tape the
//   same bit for bit as on 0.0.57"   As milestone 6's pull request 3 did it (tests/flaps.test.js): recorded flights
//                     on the files as they are, in both builds, against the same flights on scratch copies of
//                     aero.xml and of the airplane's file as they were at 0.0.57 (the fuselage's angle read, no
//                     incidence given): the same inputs and the same state at every step, bit for bit. The
//                     takeoff that works every control is that pull request's flight (tests/checkride/
//                     same-flight.js) with the rudder slider worked too. The scratch copies fly on this build's
//                     code, so the same flights were flown as a throwaway against main's own files and code at
//                     24f99f4 (0.0.57) as well: the same hash each (docs/milestones/6.md has the count).
//   "the nose 3° to 4° above the flight path"   With the wings level and no slip, the nose above the flight path
//                     is the angle of attack, the fuselage's: what the HUD shows between the waterline and the
//                     flight path marker. Level: by JSBSim's own trim at 5,000 ft. "Down a 3° final there": the
//                     ground test's steady final (the nose held 3 degrees below where level flight had it, the
//                     speed held with the throttle), 60 s, the mean over the last 30.
//   "reported, each less than before"   Beside a twin: the same file with no incidence, which is the airplane
//                     of 0.0.57 in the air. "The climbout at flaps 20": the ground test's takeoff (full power,
//                     full back tilt from 80 knots, then the phone level), the mean over the 84 s from 20 s after
//                     liftoff, two of its slow swings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { KC135R } from '../src/sim/aircraft/kc135r.js';
import { P51D } from '../src/sim/aircraft/p51d.js';
import { DT, Flight } from '../src/sim/game.js';
import { Report } from '../jsbsim/tests/lib/harness.js';
import { VARIANTS, loadVariant } from '../jsbsim/tests/lib/node.js';
import { flyCircuit } from './checkride/circuit.js';
import { bytesOf, moduleWith, mount } from './checkride/files.js';
import { WING_SET } from './checkride/kc135r-book.js';
import { sameFlight, worksTheTrim } from './checkride/same-flight.js';
import * as P from './checkride/simple-pilot.js';

const DEG = 180 / Math.PI, AERO = 'aircraft/simple/aero.xml';
const f1 = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2);
const mean = (rows, f) => rows.reduce((sum, r) => sum + f(r), 0) / rows.length;
const report = new Report('checkride-wing-set');
test.after(() => report.save());
const say = (line) => report.line(`  ${line}`);

const text = (aircraft, file = aircraft.files[0]) => bytesOf(aircraft, file).toString();
const bare = (xml) => xml.replace(/<!--[^]*?-->/g, '');
const INCIDENCE = /  <wing_incidence unit="DEG"> (\S+) <\/wing_incidence>\n/g;
const incidenceOf = (xml) => [...bare(xml).matchAll(INCIDENCE)].map((m) => Number(m[1]));
/** An airplane's own file with another incidence, or (null) with none given, as every file was to 0.0.57. */
const fileWith = (aircraft, deg) => text(aircraft).replace(INCIDENCE, deg === null ? '' : `  <wing_incidence unit="DEG"> ${deg} </wing_incidence>\n`);

test('wing set: "The angle at which the clean wing makes no lift is each airplane\'s own number, declared by all three. The F-4C\'s and the P-51D\'s are nothing"; the KC-135R\'s is the tunnel\'s, and the shared physics reads the wing\'s angle', async () => {
  for (const [aircraft, deg] of [[F4C, 0], [P51D, 0], [KC135R, WING_SET.value]]) {
    assert.deepEqual(incidenceOf(text(aircraft)), [deg], `${aircraft.model}'s file gives its wing's incidence once: ${deg} degrees`);
    const flight = Flight.start(await moduleWith(aircraft, 'weh'), aircraft, { settleSeconds: 0 });
    assert.ok(Math.abs(flight.get('metrics/iw-rad') * DEG - deg) < 1e-9, `${aircraft.model}: JSBSim reads it back`);
    assert.ok(Math.abs((flight.get('simple/wing-angle-rad') - flight.get('aero/alpha-rad')) * DEG - deg) < 1e-9, `${aircraft.model}: its wing's angle is the fuselage's and ${deg} degrees`);
    flight.dispose();
  }
  const aero = bare(text(F4C, AERO));
  assert.equal(aero.split('<property> simple/wing-angle-rad </property>').length - 1, 6, 'the shared physics reads the wing\'s angle: the stall, the lift, the stalled lift, the stalled drag twice and the nose\'s stiffness');
  assert.equal(aero.split('aero/alpha-rad').length - 1, 1, 'and the fuselage\'s only to make the wing\'s from');
  assert.ok(!aero.includes('alpha-wing-rad'), 'JSBSim\'s own angle for the wing, a step old where these functions run, is not read');
  report.line(`wing set: each airplane's file gives its wing's incidence, read back by JSBSim: the F-4C 0, the P-51D 0, the KC-135R ${WING_SET.value} degrees (${WING_SET.source}, ${WING_SET.where})`);
});

test('wing set: "the F-4C\'s circuit on each trim and a recorded takeoff of each of the two that works every control tape the same bit for bit as on 0.0.57."', async () => {
  const WING = /\n <!-- The wing's angle:[^\n]*-->\n <function name="simple\/wing-angle-rad">[^]*?<\/function>\n/;
  const aero = text(F4C, AERO), aeroBefore = aero.replace(WING, '').replaceAll('<property> simple/wing-angle-rad </property>', '<property> aero/alpha-rad </property>');
  assert.ok(WING.test(aero) && !bare(aeroBefore).includes('wing-angle') && bare(aeroBefore).split('aero/alpha-rad').length - 1 === 6, 'the scratch physics reads the fuselage\'s angle, as it did');
  for (const variant of VARIANTS) for (const aircraft of [F4C, P51D]) {
    const own = fileWith(aircraft, null);
    assert.deepEqual(incidenceOf(own), [], 'the scratch file gives no incidence, as it did not');
    const now = await moduleWith(aircraft, variant), before = mount(await loadVariant(variant), aircraft);
    before.writeFile(`/data/${AERO}`, aeroBefore);
    before.writeFile(`/data/${aircraft.files[0]}`, own);
    for (const copilotTrim of [false, true]) {
      const trim = copilotTrim ? 'Advanced Trim' : 'Simple Trim';
      if (aircraft === F4C) {
        const flown = flyCircuit(now, aircraft, { record: true, copilotTrim }), was = flyCircuit(before, aircraft, { record: true, copilotTrim });
        assert.ok(flown.marks.stopped && flown.ended === null && flown.touchdowns.length > 0, `${trim}: the circuit was flown to a stop`);
        sameFlight(was.tape, flown.tape, `${variant}: the F-4C's circuit on ${trim}`);
        say(`${variant}, f4c, ${trim}: the circuit's ${flown.tape.steps}-step tape is the same, bit for bit, on scratch copies of aero.xml and f4c.xml as they were at 0.0.57`);
      }
      const flown = worksTheTrim(now, aircraft, copilotTrim, { rudder: true }), was = worksTheTrim(before, aircraft, copilotTrim, { rudder: true });
      assert.ok(flown.seen.between > 1000 && flown.seen.switched === !copilotTrim, `${aircraft.model}, ${trim}: the flaps travelled and the switch was changed in flight`);
      sameFlight(was.tape, flown.tape, `${variant}: ${aircraft.model} on ${trim}, a takeoff that works every control`);
      say(`${variant}, ${aircraft.model}, ${trim}: a ${flown.tape.steps}-step takeoff that works every control (the throttle, the gear, the flaps to every setting, the speedbrakes, the rudder slider, the Trim button, the Advanced trim switch) is the same, bit for bit`);
    }
  }
});

// ---- the KC-135R's nose above its flight path, beside a twin with no incidence ----

const A = KC135R, FLAPS_20 = 0.4;
/** The twin: the tanker's file with no incidence, and its settings' two angles the wing's own again (the airplane of 0.0.57 in the air). */
const TWIN = { ...A, trimsToDeg: A.trimsToDeg + WING_SET.value, buffet: { onsetDeg: A.buffet.onsetDeg + WING_SET.value, fullDeg: A.buffet.fullDeg + WING_SET.value } };
const modules = {};
const moduleOf = (aircraft) => (modules[aircraft === A ? 'now' : 'twin'] ??= (async () => {
  const m = await moduleWith(A, 'weh');
  if (aircraft !== A) m.writeFile(`/data/${A.files[0]}`, fileWith(A, 0));
  return m;
})());

/** Level by JSBSim's own trim: the nose above the flight path, degrees. */
async function level(aircraft, knots, controls = {}) {
  const flight = P.inTheAir(await moduleOf(aircraft), aircraft, 5000, knots, { controls }), r = P.seen(flight);
  flight.dispose();
  assert.ok(Math.abs(r.kt - knots) < 0.5 && Math.abs(r.fpm) < 5 && Math.abs(r.pitch - r.alpha) < 0.01, `level at ${knots} kt`);
  return r.alpha;
}
/** The ground test's steady final with gear and flaps 50: the nose held 3 degrees below where level flight had it, the speed with the throttle. The means over the last 30 s of 60. */
async function final(aircraft, knots) {
  const flight = P.inTheAir(await moduleOf(aircraft), aircraft, 6000, knots, { controls: { gear: true, flaps: 1 } }), level0 = P.seen(flight).pitch;
  let trim = flight.trimmed.pitch, power = flight.trimmed.throttle;
  const rows = P.fly(flight, 60, (r) => {
    power = P.clamp(power + 0.006 * DT * (knots - r.kt), 0, 1);
    trim = P.clamp(trim + 0.03 * DT * (level0 - 3 - r.pitch), -1, 1);
    return { throttle: P.clamp(power + 0.03 * (knots - r.kt), 0, 1), pitch: P.clamp(trim + 0.08 * (level0 - 3 - r.pitch) - 0.03 * r.pitchRate, -1, 1), roll: P.wingsLevel(r) };
  }).filter((r, k, all) => r.t >= all.at(-1).t - 30);
  flight.dispose();
  return { above: mean(rows, (r) => r.alpha), path: mean(rows, (r) => r.pitch - r.alpha), kt: mean(rows, (r) => r.kt), fpm: mean(rows, (r) => r.fpm), nose: mean(rows, (r) => r.pitch) };
}
/** The ground test's takeoff: flaps 20, full power, full back tilt from 80 knots until it flies, then the phone level. The means over the 84 s from 20 s after liftoff. */
async function climbout(aircraft) {
  const flight = Flight.start(await moduleOf(aircraft), aircraft, {});
  let off = null, clear = 0;
  const rows = P.fly(flight, 150, (r) => {
    if (off === null) { clear = r.onWheels ? 0 : clear + 1; if (clear > 1 / DT) off = r.t - 1; }
    return off !== null && r.t > off + 104 ? false : { throttle: 1, brake: false, flaps: FLAPS_20, pitch: off === null && r.kt > 80 ? 1 : 0, roll: r.onWheels ? 0 : P.wingsLevel(r), rudder: 0 };
  }).filter((r) => off !== null && r.t >= off + 20 && r.t < off + 104);
  flight.dispose();
  assert.ok(off !== null && rows.length > 83 / DT, 'it flew off and climbed');
  return { above: mean(rows, (r) => r.alpha), kt: mean(rows, (r) => r.kt), nose: mean(rows, (r) => r.pitch) };
}

test('wing set: "The KC-135R level at 149 knots with gear and flaps 50, and down a 3° final there: the nose 3° to 4° above the flight path (the owner\'s figure). Level clean at 250 and 280 knots, level at 180 at flaps 20 and in the climbout at flaps 20: reported, each less than before."', async () => {
  const landing = { gear: true, flaps: 1 };
  const now = { level: await level(A, 149, landing), final: await final(A, 149) }, was = { level: await level(TWIN, 149, landing), final: await final(TWIN, 149) };
  report.line(`wing set: the KC-135R's nose above its flight path, degrees, beside a twin with no incidence (the airplane of 0.0.57). Gear and flaps 50 at 149 kt: level ${f2(now.level)} (the twin ${f2(was.level)}); down the final ${f2(now.final.above)} (the twin ${f2(was.final.above)}), the line 3 to 4`);
  say(`the final as flown: ${f1(now.final.kt)} kt, ${f1(-now.final.path)} degrees down, ${Math.round(-now.final.fpm)} ft/min, the nose ${f2(now.final.nose)} degrees from level (the twin: ${f1(was.final.kt)} kt, ${f1(-was.final.path)} degrees down, the nose ${f2(was.final.nose)})`);
  assert.ok(Math.abs(now.final.kt - 149) < 2 && Math.abs(now.final.path + 3) < 0.5, `the final is steady at 149 kt down 3 degrees (${now.final.kt} kt, ${now.final.path})`);
  assert.ok(now.level >= 3 && now.level <= 4, `level at 149 kt with gear and flaps 50 the nose is ${now.level} degrees above the flight path`);
  assert.ok(now.final.above >= 3 && now.final.above <= 4, `down the 3 degree final it is ${now.final.above} degrees above the flight path`);
  const reported = [];
  for (const [what, knots, controls] of [['level clean at 250 kt', 250, {}], ['level clean at 280 kt', 280, {}], ['level at 180 kt at flaps 20', 180, { flaps: FLAPS_20 }]]) {
    const a = await level(A, knots, controls), b = await level(TWIN, knots, controls);
    assert.ok(a < b, `${what}: less than before (${a} against ${b})`);
    reported.push(`${what} ${f2(a)} (the twin ${f2(b)})`);
  }
  const up = await climbout(A), upWas = await climbout(TWIN);
  assert.ok(up.above < upWas.above, `the climbout: less than before (${up.above} against ${upWas.above})`);
  reported.push(`in the climbout at flaps 20, phone level at full power, ${f2(up.above)} at a mean ${f1(up.kt)} kt with the nose ${f1(up.nose)} degrees up (the twin ${f2(upWas.above)} at ${f1(upWas.kt)} kt, the nose ${f1(upWas.nose)} up)`);
  say(`reported, each less than before: ${reported.join('; ')}`);
});
