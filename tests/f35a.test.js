// The F-35A Lightning II's airframe, in the air, flown directly: milestone 8, pull request 3 (docs/milestones/8.md).
// New in FSG, after the B-26B's test (tests/b26b.test.js) and the F-4C's (tests/f4c.test.js).
//
// The fleet's fifth airplane, and its only fly-by-wire one. This pull request has no FCS: the airplane is its
// numbers on the shared simple physics and control run, and these tests fly it as an analog airplane, the stick
// moving the surfaces directly, with a trim speed that is theirs alone. The FCS is pull request 4's
// (tests/f35a-fcs.test.js), its takeoff and landing pull request 5's.
//
// The plan's "done when" lines for this pull request, each in a test's name or its messages. Written before the
// build; a line a result did not meet stays on record in the plan.
//
// How each line is read (written before this file's first run):
//   "It stands level within 2 degrees on its three wheels"
//                 started on the runway as the game parks it and settled: the nose's angle, and what touches.
//   "the file's tyres and thrust point are within an inch of the model's"
//                 tests/model.test.js, the row of models/f35a.glb, which since this pull request names this file.
//   "Top speed in full afterburner: Mach 1.6 within 10% at its best height, reported with the height; at sea
//    level 700 knots within 10%. At MIL at sea level: reported."
//                 level at full throttle until the speed changes less than 0.02 knots a second. "Sea level" is
//                 500 ft, where the turn's line flies. Its best height is the highest of the heights flown,
//                 each 5,000 ft apart, at which JSBSim's own trim can start it level.
//   "Level at 150 knots with the gear and flaps down, the angle of attack is 13 degrees within 2."
//                 JSBSim's own trim, at 1,000 ft.
//   "Level at its limit angle with the power that takes: 110 to 120 knots, within 10% of that band's ends."
//                 the speed at which JSBSim's own trim finds level flight at 30 degrees, clean, at 1,000 ft:
//                 between 99 and 132 knots.
//   "Full back stick at 450 knots reaches 9 g within 0.5"
//                 from level flight at 5,000 ft in full afterburner, the stick put full back and held 4 s: the
//                 most g.
//   "the wing can reach 9 g at [405] knots within 10%"
//                 the speed at which the wing's most lift is nine times the weight: three times the file's clean
//                 stall speed. The g a full-back pull from level reaches at 405 knots is printed beside it.
//   "In full afterburner at 420 knots and 500 ft, a level turn that holds its speed pulls between 5 and 7.5 g."
//                 the held stick whose level turn through a full circle neither gains nor loses speed; its g
//                 coming out.
//   "A 9 g turn through 180 degrees from 450 knots ends at least 30 knots slower."
//                 full back stick held, level, at 5,000 ft in full afterburner.
//   "A loop from 350 knots in full afterburner goes over the top, with the speed there reported."
//                 the stick that gives 4 g at 350 knots, held without easing, from 5,000 ft: over the top is the
//                 fleet's (never stalled, never slower than the clean stall speed). Full back stick held is
//                 printed too: the bare airframe stalls when asked.
//   "Straight up from 400 knots: the height gained is reported."
//                 from 2,000 ft in full afterburner, a 5 g pull to the vertical, the nose held there until the
//                 speed is down to 150 knots.
//   "The ailerons alone can roll it 200 degrees a second at [300] knots and faster; the rate at 150 knots is
//    reported."   full roll stick from level flight at 2,000 ft, the mean rate from 1.5 to 3 s: 200 or more at 300,
//                 450 and 600 knots.
//   "Idle, level, slowing: the speed lost each second at 300 and at 150 knots, gear down, is reported, and the
//    speed of least drag gear up and gear down."
//                 held level at idle at 5,000 ft, over the 10 knots about each speed; least drag is the speed, to
//                 5 knots, at which level flight takes the least thrust at 1,000 ft.
//   "F135.xml is the tool's own output; J79.xml, Merlin.xml, F108.xml and R2800.xml are unchanged. No shared
//    file changes."
//                 the tables against the tool's, the four older files by their SHA-256; the shared files are in
//                 none of this pull request's changes (the pull request says so; the other airplanes' bit-for-bit
//                 tests would fail).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { B26B } from '../src/sim/aircraft/b26b.js';
import { F35A } from '../src/sim/aircraft/f35a.js';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { KC135R } from '../src/sim/aircraft/kc135r.js';
import { LIST } from '../src/sim/aircraft/list.js';
import { P51D } from '../src/sim/aircraft/p51d.js';
import { DT, Flight, SETTLE_SECONDS } from '../src/sim/game.js';
import { FT } from '../src/sim/world.js';
import { bitEqual, classA, classB, classN, describeN, fmt } from '../jsbsim/tests/lib/compare.js';
import { Report } from '../jsbsim/tests/lib/harness.js';
import { VARIANTS } from '../jsbsim/tests/lib/node.js';
import { headTrace, runNative } from '../jsbsim/tests/lib/scenario.js';
import * as THRUST from '../tools/simple-thrust.mjs';
import { REPO, bytesOf, flapSettingsOf, moduleWith, rootWith } from './checkride/files.js';
import * as BOOK from './checkride/f35a-book.js';
import * as P from './checkride/simple-pilot.js';
import { JUDGED, flyNative, flyWasm } from './checkride/tape.js';

const A = F35A;
const DEG = 180 / Math.PI;
const AB = 1;
const cite = (ref) => `${Array.isArray(ref.value) ? `[${ref.value.join(', ')}]` : ref.value} ${ref.unit} (${ref.source}, ${ref.where})`;
const within = (x, ref, share = BOOK.WITHIN.value) => Math.abs(x / ref - 1) <= share;
const show = (digits) => (x) => (x === null || x === undefined ? 'never' : x.toFixed(digits));
const f0 = show(0), f1 = show(1), f2 = show(2), f3 = show(3), f4 = show(4);
const file = bytesOf(A, A.files[0]).toString();
const declared = (name) => Number(file.match(new RegExp(`<property value="([^"]+)"> ${name} </property>`))[1]);
/** The airplane with JSBSim's own trim allowed to look a little past its limit angle, to find level flight at it. */
const TO_THE_LIMIT = { ...A, trimsToDeg: 32 };

const report = new Report('checkride-f35a');
test.after(() => report.save());
const say = (line) => report.line(`  ${line}`);

const loaded = {};
const module = (variant = 'weh') => (loaded[variant] ??= moduleWith(A, variant));
/** A JSBSim of its own for a start that may fail: a trim that fails kills the JSBSim it was asked of. */
const fresh = () => moduleWith(A, 'weh');

function run(flight, seconds, each) {
  for (let k = 0; k < Math.round(seconds / DT); k++) {
    if (each) each(k * DT);
    assert.equal(flight.step(1), 0, 'JSBSim stepped');
  }
}
/** Level flight as JSBSim's own trim finds it: what the pilot sees, the throttle and stick it takes, and the thrust. */
function level(m, aircraft, heightFt, knots, controls = {}) {
  const flight = P.inTheAir(m, aircraft, heightFt, knots, { controls });
  const out = { ...P.seen(flight), throttle: flight.trimmed.throttle, stick: flight.trimmed.pitch, thrust: flight.get('propulsion/engine[0]/thrust-lbs') };
  flight.dispose();
  return out;
}
/** The speed at which level flight takes `deg` of angle of attack, come at from the fast side (a start too slow to fly level kills the JSBSim). */
function speedAt(m, heightFt, deg, controls = {}, from = 170) {
  let knots = from, r = level(m, TO_THE_LIMIT, heightFt, knots, controls);
  for (let k = 0; k < 40 && Math.abs(r.alpha - deg) > 0.01; k++) { knots *= (r.alpha / deg) ** 0.35; r = level(m, TO_THE_LIMIT, heightFt, knots, controls); }
  return r;
}

// ---- 1. It is what its files say ----

test('f35a: "`F135.xml` is the tool\'s own output; `J79.xml`, `Merlin.xml`, `F108.xml` and `R2800.xml` are unchanged"; standing still at sea level it gives 28,000 lb at MIL and 43,000 lb in full afterburner within 2%, and 5% of MIL at idle; no afterburner at dry power; the thrust does not pitch the nose; the spool, reported', async () => {
  for (const [path, { rule, machs, says }] of Object.entries(THRUST.ENGINES)) assert.equal(THRUST.inFile(path).tables, THRUST.asXml(THRUST.thrustTables(rule, machs), says), `node tools/simple-thrust.mjs --write would change nothing in ${path}`);
  assert.deepEqual(Object.keys(THRUST.ENGINES), [F4C.files[1], P51D.files[1], KC135R.files[1], B26B.files[1], A.files[1]], 'the tool writes the J79, the Merlin, the F108, the R-2800 and the F135, and nothing else');
  assert.equal(THRUST.ENGINES[A.files[1]].rule, THRUST.ENGINES[F4C.files[1]].rule, 'the F135 is on the jet\'s rule, as the J79 is');
  // The four older engines' files are the ones of the commit before this pull request. A pull request that changes one on purpose changes its line.
  const sha = (path) => createHash('sha256').update(readFileSync(join(REPO, path))).digest('hex');
  const older = [[F4C, 'J79', 'b70b413c6ef516043a6f70d83d99aab9bb592134fc7677e8133299935c56b7b9'], [P51D, 'Merlin', '21b3b8ce819bd19067ae26651bf40a13af8db0271acd2440f85dd189414031b0'],
    [KC135R, 'F108', '02da276a863027c6c67ad590dbbdd70546807c34bb44de44e7807650d926c0eb'], [B26B, 'R2800', '3c804cfde6941150b6ac5ee25bcc95814a3605489a9036cd2e950a7f1993410e']];
  for (const [other, name, was] of older) assert.equal(sha(other.files[1]), was, `${name}.xml is unchanged`);
  const engine = bytesOf(A, A.files[1]).toString(), rating = (name) => Number(engine.match(new RegExp(`<${name}>\\s*(\\S+)\\s*</${name}>`))[1]);
  assert.deepEqual([rating('milthrust'), rating('maxthrust'), rating('idlen2'), rating('maxn2')], [BOOK.MIL_THRUST.value, BOOK.FULL_THRUST.value, A.gauge.idle, A.gauge.mil], 'the two ratings are the book\'s, and the gauge\'s two readings the engine\'s');
  assert.deepEqual([A.mil, Number(file.match(/<property value="(\S+)"> fcs\/mil-throttle-norm <\/property>/)[1])], [BOOK.MIL_AT.value, BOOK.MIL_AT.value], 'MIL is at 0.8 of the throttle, in the settings and in the file');

  const flight = Flight.start(await module(), A, { sets: [['forces/hold-down', 1]] });
  const thrust = () => flight.get('propulsion/engine[0]/thrust-lbs'), seen = [];
  for (const [what, throttle, lb, burner] of [['idle', 0, BOOK.IDLE_THRUST.value * BOOK.MIL_THRUST.value, 0], ['MIL', A.mil, BOOK.MIL_THRUST.value, 0], ['idle again', 0, BOOK.IDLE_THRUST.value * BOOK.MIL_THRUST.value, 0], ['full afterburner', AB, BOOK.FULL_THRUST.value, 1]]) {
    flight.fly({ throttle });
    const from = thrust(), steps = [];
    run(flight, 20, (t) => steps.push([t, thrust()]));
    const to = thrust(), most = steps.find(([, x]) => Math.abs(x - from) >= 0.95 * Math.abs(to - from));
    assert.ok(flight.value('velocities/vg-fps') < 0.001, 'held down: standing still');
    assert.ok(Math.abs(to / lb - 1) <= 0.02, `at ${what}: ${to} lb`);
    assert.equal(flight.get('fcs/afterburner-norm'), burner, `at ${what}: the afterburner's number`);
    assert.ok(Math.abs(flight.get(A.gauge.from) - (throttle ? A.gauge.mil : A.gauge.idle)) < 0.01, `at ${what} the gauge reads ${flight.get(A.gauge.from)}`);
    for (const moment of ['m', 'n', 'l']) assert.ok(Math.abs(flight.get(`moments/${moment}-prop-lbsft`)) < 1, `at ${what} the thrust's ${moment} moment is nothing`);
    seen.push(`${what} ${f0(to)} lb, RPM ${f0(flight.get(A.gauge.from))}%${what === 'idle' ? '' : ` (95% of the change after ${f1(most[0])} s)`}`);
  }
  flight.dispose();
  report.line(`f35a: the F135's tables are the tool's (the jet's rule, the J79's); J79.xml, Merlin.xml, F108.xml and R2800.xml are unchanged (SHA-256 ${older.map(([, , was]) => `${was.slice(0, 12)}...`).join(', ')})`);
  say(`standing still at sea level: ${seen.join('; ')} (${cite(BOOK.MIL_THRUST)}; ${cite(BOOK.FULL_THRUST)}; within 2%); the thrust pitches and turns the nose with 0 lb-ft`);
});

test('f35a: the settings name its three wheels, the nosewheel first and the only one that steers; one throttle, one engine; flown directly, with the tests\' own trim and no Trim button; flaps up and down; not yet in the app\'s list', async () => {
  const flight = Flight.start(await module(), A);
  assert.equal(flight.get('gear/num-units'), A.contacts.length);
  const contacts = [...file.matchAll(/<contact type="(BOGEY|STRUCTURE)" name="([A-Z_]+)">([^]*?)<\/contact>/g)].map(([, type, name, body]) => ({ type, name, steer: Number(body.match(/<max_steer unit="DEG"> (\S+) <\/max_steer>/)?.[1] ?? 0), brake: body.match(/<brake_group> (\S+) <\/brake_group>/)?.[1] ?? null }));
  assert.deepEqual(contacts.map((c) => [c.type, c.name, c.brake, c.steer !== 0]), [['BOGEY', 'NOSE_WHEEL', 'NONE', true], ['BOGEY', 'LEFT_MAIN_WHEEL', 'LEFT', false], ['BOGEY', 'RIGHT_MAIN_WHEEL', 'RIGHT', false]], 'its three wheels and nothing else yet: the points of its airframe are pull request 5\'s');
  assert.deepEqual(A.contacts, ['nose wheel', 'left main wheel', 'right main wheel']);
  assert.ok(contacts[0].steer > 0, 'a nosewheel\'s way');
  assert.deepEqual(Object.keys(A.controls), ['pitch', 'roll', 'throttle', 'gear', 'flaps', 'speedbrake', 'brake', 'rudder'], 'the game\'s controls, less the Trim button: a fly-by-wire airplane has no trim');
  assert.deepEqual(A.controls.throttle.to, ['fcs/throttle-cmd-norm'], 'one throttle, one engine');
  assert.deepEqual(A.stepping, F4C.stepping, 'stepped as the F-4C is');
  assert.deepEqual(Object.keys(A.assists), ['trim', 'feet'], 'the tests\' stand-in for the FCS: a trim held at nothing and coordinating feet; no copilot\'s trim, no feet on the ground');
  assert.deepEqual(A.assists.trim.sets, [['fcs/pitch-trim-cmd-norm', 0]]);
  const flaps = flapSettingsOf(file);
  assert.deepEqual(flaps.map((s) => [s.at, s.name]), [[0, 'simple/trim-speed-kt'], [1, 'simple/trim-speed-flaps-down-kt']], 'the file\'s function has a trim speed with the flaps up and one with them down');
  assert.deepEqual(A.flaps.settings.map((s) => [s.at, s.reads]), [[0, 'Up'], [1, 'Down']]);
  assert.deepEqual(flaps.map((s) => declared(s.name)), BOOK.TEST_TRIM.value, `the tests' trim speeds: ${cite(BOOK.TEST_TRIM)}`);
  assert.equal(A.assists.trim.knots, BOOK.TEST_TRIM.value[0]);
  run(flight, 1);
  assert.equal(flight.get('fcs/flap-pos-norm'), 1, 'parked with the flaps down, as they are with the gear');
  assert.equal(flight.get('gear/gear-pos-norm'), 1);
  const angle = flight.get('simple/stall-angle-rad') * DEG, corner = flight.get('simple/corner-speed-kt');
  assert.equal(flight.get('metrics/iw-rad'), 0, 'its wing\'s angle is the fuselage\'s');
  assert.ok(angle > BOOK.LIMIT_ANGLE.value && angle < BOOK.LIMIT_ANGLE.value + 4, `the stall angle, ${angle}, is a little past the ${BOOK.LIMIT_ANGLE.value} degrees the FCS will hold it to`);
  assert.equal(A.trimsToDeg, BOOK.LIMIT_ANGLE.value, 'where JSBSim\'s own trim stops looking is the limit angle');
  assert.deepEqual([A.buffet.onsetDeg, A.buffet.fullDeg], BOOK.BUFFET.value, `the buffet: ${cite(BOOK.BUFFET)}`);
  assert.deepEqual(A.limits, { g: BOOK.G_LIMIT.value, knots: BOOK.TOP_KNOTS.value, gear: { knots: BOOK.GEAR.value[1], g: BOOK.G_LIMIT.value } }, 'the limits, reported and never enforced');
  assert.deepEqual(A.gauge, { label: 'RPM', from: 'propulsion/engine[0]/n2', idle: 60, mil: 100 });
  assert.ok(!LIST.some((entry) => entry.aircraft === A || entry.aircraft?.model === A.model), 'not in the app\'s list: that is pull request 6\'s');
  assert.equal(A.glb, './models/f35a.glb');
  report.line(`f35a: ${contacts.length} contact points, its three wheels (the nosewheel steers ${contacts[0].steer} degrees either way); the stall angle is ${f2(angle)} degrees, the trim angle ${f2(flight.get('simple/trim-angle-rad') * DEG)}, the stick's corner speed ${f0(corner)} kt; ${[...file.matchAll(/<property value="[^"]*"> simple\//g)].length} numbers in the file`);
  flight.dispose();
});

test('f35a: every number the shared physics asks for is declared once in the airplane\'s file, each with a comment, and nothing else is but the flaps-down trim speed; the headline numbers are the book\'s; no note is left to fill in', () => {
  const aero = bytesOf(A, 'aircraft/simple/aero.xml').toString(), controls = bytesOf(A, 'aircraft/simple/controls.xml').toString();
  const listed = [...aero.slice(aero.indexOf('THE NUMBERS AN AIRPLANE\'S FILE DECLARES'), aero.indexOf('THE FLAP SETTINGS')).matchAll(/simple\/([a-z0-9-]+)/g)].map((m) => m[1]);
  const names = [...file.matchAll(/<property value="[^"]*"> simple\/([a-z0-9-]+) <\/property>/g)].map((m) => m[1]);
  assert.deepEqual(names.filter((name) => name !== 'trim-speed-flaps-down-kt').sort(), [...new Set(listed)].sort(), 'the file declares exactly the numbers aero.xml lists, and a trim speed for its flaps down');
  assert.equal(new Set(names).size, names.length, 'each once');
  const read = new Set([...(aero + controls + file).replace(/<!--[^]*?-->/g, '').matchAll(/<(?:property|input)>\s*simple\/([a-z0-9-]+)\s*<\/(?:property|input)>/g)].map((m) => m[1]));
  for (const name of names) assert.ok(read.has(name), `simple/${name} is used`);
  assert.deepEqual([...file.matchAll(/<property value="[^"]*"> (copilot\/[a-z0-9-]+) <\/property>/g)], [], 'no copilot\'s numbers: it will have no copilot');
  const [up, down, aileron, rudder] = BOOK.TRAVELS.value;
  assert.deepEqual([declared('simple/elevator-up-deg'), declared('simple/elevator-down-deg'), declared('simple/aileron-deg'), declared('simple/rudder-deg')], [up, down, aileron, rudder], `the travels: ${cite(BOOK.TRAVELS)}`);
  assert.deepEqual([A.surfaces.elevator.at[0] * DEG, -A.surfaces.elevator.at[2] * DEG, A.surfaces.aileron.at[2] * DEG / 2, A.surfaces.rudder.at[0] * DEG].map((x) => Math.round(x * 1e6) / 1e6), [down, up, aileron, rudder], 'and the picture\'s are the file\'s');
  assert.equal(declared('simple/g-limit-push'), BOOK.G_LIMIT_PUSH.value);
  assert.ok(declared('simple/g-limit') >= BOOK.G_LIMIT.value && declared('simple/g-limit') <= BOOK.G_LIMIT.value + 1, 'the stick\'s number is the g limit or a little over it, so that full back stick reaches the limit (the file says why)');
  assert.ok(Math.abs(declared('simple/rudder-power') - declared('simple/yaw-stiffness') * BOOK.SLIP.value / DEG) < 1e-4, `full rudder holds ${cite(BOOK.SLIP)}`);
  assert.deepEqual([declared('simple/flaps-pitch'), declared('simple/boards-pitch')], [0, 0], 'neither the flaps nor the speedbrakes pitch the nose');
  assert.ok(declared('simple/drag-boards') > 0, 'it has speedbrakes, as drag');
  assert.deepEqual([declared('simple/brakes-hold'), declared('simple/brakes-start')], [1, 0.45], 'its brakes start at 0.45 of JSBSim\'s brake, as every airplane\'s');
  const metric = (name, unit) => Number(file.match(new RegExp(`<${name} unit="${unit}"> (\\S+) </${name}>`))[1]);
  assert.deepEqual([metric('wingarea', 'FT2'), metric('wingspan', 'FT'), metric('wing_incidence', 'DEG')], [BOOK.WING_AREA.value, BOOK.WING_SPAN.value, 0], 'the wing is the book\'s');
  assert.deepEqual(['ixx', 'iyy', 'izz'].map((axis) => metric(axis, 'SLUG\\*FT2')), BOOK.INERTIAS.value, 'the inertias are the estimates on record');
  const gearRate = Number(file.match(/<kinematic name="[^"]*[Gg]ear[^"]*">[^]*?<time>\s*(\S+)\s*<\/time>\s*<\/setting>\s*<\/traverse>/)?.[1] ?? NaN);
  assert.equal(gearRate, BOOK.GEAR.value[0], `the gear travels in ${cite(BOOK.GEAR)}`);
  const numbers = file.slice(file.indexOf('<system name="numbers">'), file.indexOf('</system>'));
  assert.ok([...numbers.matchAll(/<!--/g)].length >= 25, 'the numbers carry their comments');
  for (const text of [file, bytesOf(A, A.files[1]).toString()]) assert.doesNotMatch(text.replace(/[A-Z_]+_WHEEL/g, ''), /\b[A-Z]+_[A-Z_]+\b/, 'no note is left to fill in');
});

// ---- 2. It loads, and stands ----

const SPRINGS = [...file.matchAll(/<contact type="BOGEY"[^]*?<spring_coeff unit="LBS\/FT"> (\S+) <\/spring_coeff>/g)].map((m) => Number(m[1]));

for (const variant of VARIANTS) {
  test(`${variant}, f35a: it loads from its listed files and not without any one of them; "It stands level within 2° on its three wheels"`, async () => {
    assert.ok(A.own && A.files.every((path) => path.startsWith('aircraft/f35a/') || path.startsWith('aircraft/simple/')), 'its files are FSG\'s own');
    const m = await moduleWith(A, variant), flight = Flight.start(m, A);
    for (const missing of A.files) {
      const without = await moduleWith(A, variant, A.files.filter((path) => path !== missing));
      assert.throws(() => Flight.start(without, A, { settleSeconds: 0 }), (error) => error instanceof Error && error.message.length > 0, `it loaded without ${missing}`);
    }
    const weight = flight.get('inertia/weight-lbs'), cg = ['x', 'y', 'z'].map((axis) => flight.get(`inertia/cg-${axis}-in`));
    report.line(`f35a, ${variant}: loads from ${A.files.join(', ')}; not without any one of them`);
    say(`${variant}: weight ${weight} lb (${cite(BOOK.WEIGHT)}; within 5); centre of gravity as loaded ${cg.join(', ')} in from the file's origin (within 0.1)`);
    assert.ok(Math.abs(weight - BOOK.WEIGHT.value) <= 5);
    assert.ok(cg.every((inches) => Math.abs(inches) <= 0.1));
    assert.ok(Math.abs(flight.fdm.simTime - SETTLE_SECONDS) < 1e-9, 'settled');
    const at = flight.where(), pitch = flight.get('attitude/theta-deg'), standing = P.seen(flight);
    assert.ok(Math.abs(at.aboveGroundFt - A.standingFt) < 0.01, `its centre of gravity stands ${at.aboveGroundFt} ft up; the settings say ${A.standingFt}`);
    assert.ok(Math.abs(pitch - A.standingPitchDeg) < 0.05, `it stands ${pitch} degrees nose up; the settings say ${A.standingPitchDeg}`);
    assert.deepEqual(standing.touching, A.contacts, 'on its three wheels and nothing else');
    assert.ok(Math.abs(pitch) <= BOOK.STANDING_LEVEL_WITHIN.value, `level within 2 degrees (${pitch})`);
    const lb = SPRINGS.map((spring, k) => spring * flight.get(`gear/unit[${k}]/compression-ft`));
    assert.ok(Math.abs(lb[1] - lb[2]) < 5, 'the main legs share alike');
    assert.ok(Math.abs((lb[0] + lb[1] + lb[2]) / weight - 1) < 0.01, 'the three carry the weight');
    assert.equal(flight.controls.brake, true, 'brakes on');
    const ten = P.fly(flight, 10), then = flight.where(), movedFt = Math.hypot(then.north - at.north, then.east - at.east) / FT;
    assert.ok(movedFt < 1 && ten.every((r) => r.touching.length === 3), `at idle with the brakes on it moved ${movedFt} ft in 10 s`);
    say(`${variant}: it stands with its centre of gravity ${f4(at.aboveGroundFt)} ft up, ${f3(pitch)} degrees nose up (the line: level within ${BOOK.STANDING_LEVEL_WITHIN.value}), on ${standing.touching.join(', ')} and nothing else; the springs carry ${lb.map(f0).join(', ')} lb, the nose leg ${f1(lb[0] / (lb[0] + lb[1] + lb[2]) * 100)}%; idling at ${f0(flight.get('propulsion/engine[0]/thrust-lbs'))} lb with the brakes on it moved ${f3(movedFt)} ft in 10 s`);
    flight.dispose();
  });
}

test('f35a: it loads in native JSBSim from its listed files: the shared physics and the shared control run load from the folder beside the airplane\'s', () => {
  // As the other four: a folder holding only its listed files, and each one left out but the shared physics,
  // without which native JSBSim v1.3.3 ends the whole process.
  const leftOut = A.files.filter((path) => path !== 'aircraft/simple/aero.xml');
  const cases = [['all', A.files], ...leftOut.map((missing) => [`without ${missing}`, A.files.filter((path) => path !== missing)])];
  const scenarios = cases.map(([, files], i) => ({
    name: `simple-f35a-files-${i}`, root: rootWith(A, `simple-f35a-files-${i}`, files), dt: DT, model: A.model,
    sets: [['ic/h-agl-ft', A.standingFt], ['propulsion/set-running', -1], ['propulsion/fuel_freeze', 1]],
    outs: ['inertia/weight-lbs', 'inertia/cg-x-in', 'inertia/cg-z-in', 'propulsion/engine[0]/thrust-lbs', 'simple/stall-angle-rad', 'simple/pitch-gearing', 'attitude/theta-deg'], outGear: true, steps: 120,
  }));
  const runs = runNative(scenarios, 'simple-f35a-files');
  for (const [i, { meta, trace }] of runs.entries()) {
    say(`native, ${cases[i][0]}: ${meta.stage === 'done' ? `loaded and ran ${meta.stepsDone} steps` : `stopped at "${meta.stage}": ${meta.message.split('\n').find((line) => /Could not open|No filename/.test(line))?.replace(/\S*\/roots\//, '') ?? meta.message.split('\n')[0]}`}`);
    if (i > 0) { assert.ok(!meta.loaded && meta.stage === 'load' && meta.message.length > 0, `native JSBSim loaded it ${cases[i][0]}`); continue; }
    assert.ok(meta.loaded && meta.stage === 'done' && meta.stepsDone === 120, `native JSBSim: ${meta.stage}: ${meta.message}`);
    const last = [...trace.data.subarray((trace.rows - 1) * trace.columns.length)], number = (name) => last[trace.columns.indexOf(name)];
    assert.equal(number('inertia/weight-lbs'), BOOK.WEIGHT.value, 'the weight reads back');
    assert.ok(Math.abs(number('inertia/cg-x-in')) <= 0.1 && Math.abs(number('inertia/cg-z-in')) <= 0.1, 'the centre of gravity reads back');
    assert.ok(number('propulsion/engine[0]/thrust-lbs') > 100, 'the engine idling');
    assert.deepEqual([0, 1, 2].map((k) => number(`gear/unit[${k}]/WOW`)), [1, 1, 1], 'on its wheels');
    assert.ok(Math.abs(number('attitude/theta-deg')) < 1, 'level, as it stands');
    assert.ok(number('simple/stall-angle-rad') * DEG > BOOK.LIMIT_ANGLE.value && number('simple/pitch-gearing') === 1, 'the shared physics and control run are loaded');
  }
});

// ---- 3. The speeds ----

test('f35a: "Top speed in full afterburner: Mach 1.6 within 10% at its best height, reported with the height; at sea level 700 knots within 10%. At MIL at sea level: reported."', async () => {
  const low = P.topSpeed(await fresh(), A, { heightFt: 500, knots: 620, seconds: 1500 });
  const mil = P.topSpeed(await fresh(), A, { heightFt: 500, knots: 560, throttle: A.mil, seconds: 1500 });
  const high = [];
  for (const [heightFt, knots] of [[30000, 520], [35000, 480], [40000, 450], [45000, 420], [50000, 400]]) {
    try { high.push({ heightFt, ...P.topSpeed(await fresh(), A, { heightFt, knots, seconds: 1500 }) }); } catch (error) { high.push({ heightFt, failed: String(error.message ?? error).split('\n')[0] }); }
  }
  const flown = high.filter((h) => !h.failed), best = flown.reduce((a, b) => (b.mach > a.mach ? b : a));
  report.line(`f35a: top speed in full afterburner at 500 ft: ${f1(low.kt)} kt, Mach ${f3(low.mach)} (${cite(BOOK.TOP_KNOTS)}; within 10%: 630 to 770), still changing ${f3(low.knotsASecond)} kt/s, the height held ${f0(low.low)} to ${f0(low.high)} ft; at MIL there: ${f1(mil.kt)} kt, Mach ${f3(mil.mach)} (reported)`);
  for (const h of high) say(h.failed ? `at ${h.heightFt} ft: it cannot be started level (${h.failed.slice(0, 80)})` : `at ${h.heightFt} ft: Mach ${f3(h.mach)}, ${f1(h.kt)} kt calibrated, after ${f0(h.seconds)} s, still changing ${f3(h.knotsASecond)} kt/s, the height held ${f0(h.low)} to ${f0(h.high)} ft`);
  say(`its best height of those flown: ${best.heightFt} ft, Mach ${f3(best.mach)} (${cite(BOOK.TOP_MACH)}; within 10%: 1.44 to 1.76)`);
  assert.ok(within(low.kt, BOOK.TOP_KNOTS.value), `${low.kt} kt at 500 ft`);
  assert.ok(Math.abs(low.knotsASecond) < 0.02 && low.high - low.low < 200, 'steady and level there');
  assert.ok(within(best.mach, BOOK.TOP_MACH.value), `Mach ${best.mach} at ${best.heightFt} ft`);
  assert.ok(Math.abs(best.knotsASecond) < 0.02 && best.high - best.low < 500, 'steady and level there');
  assert.ok(flown.length >= 3 && mil.kt < low.kt && mil.kt > 500);
});

test('f35a: "Level at 150 knots with the gear and flaps down, the angle of attack is 13° within 2." "Level at its limit angle with the power that takes: 110 to 120 knots, within 10% of that band\'s ends."', async () => {
  const m = await fresh(), [wanted, slack] = BOOK.APPROACH_ANGLE.value, [slowest, fastest] = BOOK.SLOW_PASS.value;
  const final = level(m, A, 1000, BOOK.APPROACH.value, { gear: true, flaps: 1 });
  const limit = speedAt(m, 1000, BOOK.LIMIT_ANGLE.value), down = speedAt(m, 1000, BOOK.LIMIT_ANGLE.value, { gear: true, flaps: 1 }, 150);
  report.line(`f35a: level at ${BOOK.APPROACH.value} kt with the gear and flaps down: the angle of attack is ${f2(final.alpha)} degrees (${cite(BOOK.APPROACH_ANGLE)}), the throttle ${f0(final.throttle * 100)}%, ${f0(final.thrust)} lb of thrust`);
  say(`level at ${BOOK.LIMIT_ANGLE.value} degrees, clean: ${f1(limit.kt)} kt, the throttle ${f0(limit.throttle * 100)}%, ${f0(limit.thrust)} lb (${cite(BOOK.SLOW_PASS)}; within 10% of the band's ends: ${f0(slowest * 0.9)} to ${f0(fastest * 1.1)}); with the gear and flaps down: ${f1(down.kt)} kt, ${f0(down.thrust)} lb (reported)`);
  assert.ok(Math.abs(final.alpha - wanted) <= slack, `${final.alpha} degrees at 150 knots`);
  assert.ok(Math.abs(final.kt - BOOK.APPROACH.value) < 0.5 && Math.abs(final.fpm) < 20, 'level at 150 knots');
  assert.ok(Math.abs(limit.alpha - BOOK.LIMIT_ANGLE.value) < 0.02 && Math.abs(limit.fpm) < 20, 'level at its limit angle');
  assert.ok(limit.kt >= slowest * 0.9 && limit.kt <= fastest * 1.1, `${limit.kt} kt at its limit angle`);
  assert.ok(limit.throttle < 1 && final.throttle < A.mil, 'each with power in hand');
});

// ---- 4. G, and energy ----

test('f35a: "Full back stick at 450 knots reaches 9 g within 0.5; the wing can reach 9 g at [405] knots within 10%."', async () => {
  const m = await module(), [at, slack] = BOOK.G_AT.value;
  const pulls = [BOOK.CORNER.value, at, 500, 550].map((knots) => [knots, P.pull(m, A, { heightFt: 5000, knots, stick: 1, throttle: AB })]);
  const wing = declared('simple/stall-clean-kt') * Math.sqrt(BOOK.G_LIMIT.value);
  report.line(`f35a: full back stick held 4 s from level flight at 5,000 ft in full afterburner: ${pulls.map(([knots, p]) => `from ${knots} kt ${f2(p.mostG)} g at the most (${p.stalledAfter === null ? 'never stalled' : `stalled after ${f1(p.stalledAfter)} s`}, ${f0(p.ktAfter)} kt after)`).join('; ')} (${cite(BOOK.G_AT)}; ${cite(BOOK.G_LIMIT)})`);
  say(`the wing's most lift is ${BOOK.G_LIMIT.value} times the weight at ${f0(wing)} kt, three times its clean stall speed of ${declared('simple/stall-clean-kt')} (${cite(BOOK.CORNER)}; within 10%: 364.5 to 445.5)`);
  const p = pulls[1][1];
  assert.ok(Math.abs(p.mostG - BOOK.G_LIMIT.value) <= slack, `${p.mostG} g at ${at} knots`);
  assert.ok(within(wing, BOOK.CORNER.value), `${wing} knots`);
  assert.ok(pulls.every(([, pull]) => pull.mostG < BOOK.G_LIMIT.value + 1), 'the bare stick never asks for more than a g over the limit');
});

test('f35a: "In full afterburner at 420 knots and 500 ft, a level turn that holds its speed pulls between 5 and 7.5 g. A 9 g turn through 180° from 450 knots ends at least 30 knots slower."', async () => {
  const m = await module(), [knots, heightFt, leastG, mostG] = BOOK.SUSTAINED.value, [from, loses] = BOOK.TURN_LOSES.value;
  const held = P.sustainedTurn(m, A, { heightFt, knots, throttle: AB });
  const hard = P.levelTurn(m, A, { heightFt: 5000, knots: from, throttle: AB, stick: 1 });
  report.line(`f35a: a level turn at ${knots} kt and ${heightFt} ft in full afterburner that holds its speed: ${f2(held.out.g)} g (the stick ${f0(held.stick * 100)}% back; out at ${f1(held.out.kt)} kt; ${f0(held.low)} to ${f0(held.high)} ft) (${cite(BOOK.SUSTAINED)})`);
  say(`full back stick held through 180 degrees, level, from ${from} kt at 5,000 ft in full afterburner: out at ${f1(hard.out.kt)} kt after ${f1(hard.seconds)} s, ${f2(hard.mostG)} g at the most, past the stall angle for ${f1(hard.stalledFor)} s, ${f0(hard.low)} to ${f0(hard.high)} ft (${cite(BOOK.TURN_LOSES)})`);
  assert.ok(held.out && held.out.g >= leastG && held.out.g <= mostG, `${held.out?.g} g`);
  assert.ok(Math.abs(held.out.kt - knots) < 3 && held.high - held.low < 300, 'it held its speed, level');
  assert.ok(hard.out && hard.out.kt <= from - loses, `out at ${hard.out?.kt} kt`);
  assert.ok(hard.mostG > BOOK.G_LIMIT.value - 0.5 && hard.high - hard.low < 500, 'a 9 g turn, level');
});

test('f35a: "A loop from 350 knots in full afterburner goes over the top, with the speed there reported. Straight up from 400 knots: the height gained is reported."', async () => {
  const m = await module(), knots = BOOK.LOOP_FROM.value, slowestKt = declared('simple/stall-clean-kt');
  const stick = P.stickForG(m, A, { g: 4, heightFt: 5000, knots, throttle: AB });
  const loop = P.loop(m, A, { heightFt: 5000, knots, throttle: AB, stick, slowestKt });
  const full = P.loop(m, A, { heightFt: 5000, knots, throttle: AB, stick: 1, slowestKt });
  report.line(`f35a: a loop from ${knots} kt at 5,000 ft in full afterburner, the stick that gives 4 g there (${f0(stick * 100)}% back) held without easing: ${loop.overTheTop ? 'over the top' : 'NOT over the top'} at ${f0(loop.top?.kt)} kt, ${f0(loop.gainedFt)} ft higher, never slower than ${f0(loop.slowest)} kt, ${loop.stalled ? `stalled at ${f0(loop.stalled.kt)} kt` : 'never stalled'}, ${f1(loop.mostG)} g at the most`);
  say(`the same with full back stick held: ${full.overTheTop ? 'over the top' : `not over the top: ${full.stalled ? `stalled at ${f0(full.stalled.kt)} kt` : `slowest ${f0(full.slowest)} kt`}`} (reported: flown directly, the bare airframe stalls when asked; the FCS will not ask)`);
  assert.ok(loop.overTheTop && !loop.stalled, 'over the top, never stalled');
  // Straight up: a 5 g pull to the vertical, then the nose held there (on its back the pitch reads the other way).
  const upStick = P.stickForG(m, A, { g: 5, heightFt: 2000, knots: BOOK.UP_FROM.value, throttle: AB });
  const flight = P.inTheAir(m, A, 2000, BOOK.UP_FROM.value), from = P.seen(flight);
  let up = null, out = null;
  P.fly(flight, 180, (r) => {
    if (!up && r.pitch > 75) up = { ...r };
    if (up && r.kt < 150) { out = { ...r }; return false; }
    return { throttle: AB, roll: 0, pitch: up ? P.clamp((Math.abs(r.bank) < 90 ? 1 : -1) * 0.08 * (90 - r.pitch) - 0.03 * r.pitchRate, -1, 1) : upStick };
  });
  flight.dispose();
  say(`straight up from ${BOOK.UP_FROM.value} kt at 2,000 ft in full afterburner (a 5 g pull, then the nose held vertical): down to 150 kt after ${f0(out?.t - from.t)} s, ${f0(out?.ft - from.ft)} ft higher, the nose ${f0(out?.pitch)} degrees up (reported)`);
  assert.ok(out && out.ft - from.ft > 5000 && out.pitch > 80, 'it went straight up');
});

test('f35a: "The ailerons alone can roll it 200° a second at [300] knots and faster; the rate at 150 knots is reported."', async () => {
  const m = await module(), [rate, from] = BOOK.ROLL.value;
  const rolls = [150, 200, from, 450, 600].map((knots) => [knots, P.rollRate(m, A, { heightFt: 2000, knots })]);
  report.line(`f35a: full roll stick from level flight at 2,000 ft, the mean rate from 1.5 to 3 s: ${rolls.map(([knots, r]) => `${f0(r.dps)} degrees a second at ${knots} kt (slipping ${f1(r.mostSlip)} degrees at the most)`).join('; ')} (${cite(BOOK.ROLL)})`);
  for (const [knots, r] of rolls) if (knots >= from) assert.ok(r.dps >= rate, `${r.dps} degrees a second at ${knots} knots`);
  assert.ok(rolls.every(([, r]) => r.dps < 1.35 * rate), 'and never a third more: the FCS has room, not a different airplane');
  assert.ok(rolls[0][1].dps < rolls[2][1].dps, 'slower at 150 knots');
});

test('f35a, reported: "Idle, level, slowing: the speed lost each second at 300 and at 150 knots, gear down, is reported, and the speed of least drag gear up and gear down."; a step of the stick; the stick at neutral', async () => {
  const m = await module(), down = { gear: true, flaps: 1 };
  const slowing = [['clean', 300, {}], ['clean', 150, {}], ['gear and flaps down', 300, down], ['gear and flaps down', 150, down]].map(([name, knots, controls]) => {
    const rows = P.flyLevel(m, A, { heightFt: 5000, knots: knots + 20, throttle: 0, controls, seconds: 60, until: (r) => r.kt < knots - 10 });
    return [name, knots, 10 / P.secondsBetween(rows, knots + 5, knots - 5)];
  });
  report.line(`f35a: at idle, held level at 5,000 ft: ${slowing.map(([name, knots, each]) => `${name} at ${knots} kt it loses ${f2(each)} kt a second`).join('; ')}`);
  const least = {};
  for (const [name, controls] of [['clean', {}], ['gear and flaps down', down]]) {
    for (let knots = 140; knots <= 340; knots += 5) { const r = level(m, A, 1000, knots, controls); if (!least[name] || r.thrust < least[name].thrust) least[name] = r; }
    say(`least drag, ${name}: ${f0(least[name].kt)} kt, ${f0(least[name].thrust)} lb of thrust, the angle of attack ${f1(least[name].alpha)} degrees`);
  }
  assert.ok(slowing.every(([, , each]) => each > 0.5 && each < 12), 'it slows at idle');
  assert.ok(least['gear and flaps down'].kt > BOOK.APPROACH.value && least.clean.kt > least['gear and flaps down'].kt, `the approach at ${BOOK.APPROACH.value} knots is on the back side of the drag curve, as the plan says`);
  for (const [heightFt, knots] of [[2000, 250], [2000, 450], [2000, 600], [20000, 350], [40000, 300], [40000, 450]]) {
    const s = P.stickStep(m, A, { heightFt, knots, more: 0.2 });
    say(`a fifth more stick at ${knots} kt and ${heightFt} ft (Mach ${f2(s.mach)}): ${f2(s.g0)} to ${f2(s.g)} g, ${f1(s.overshoot * 100)}% past it at the most`);
    assert.ok(s.overshoot < 0.15, `the g overshoots ${s.overshoot} at ${knots} knots and ${heightFt} ft`);
  }
  const [clean, flapsDown] = BOOK.TEST_TRIM.value;
  const neutral = [level(m, A, A.assists.trim.heightFt, clean), level(m, A, 1000, flapsDown, down)];
  say(`the stick that level flight takes at the tests' trim speeds: ${f3(neutral[0].stick)} at ${clean} kt clean, ${f3(neutral[1].stick)} at ${flapsDown} kt with the gear and flaps down (${cite(BOOK.TEST_TRIM)})`);
  assert.ok(neutral.every((r) => Math.abs(r.stick) < 0.06), 'neutral, near enough (with the flaps down the engine carries some of the weight at 13 degrees, so level flight takes a little forward stick)');
});

// ---- 5. The other airplanes are as they were ----

test('f35a: "No shared file changes": no file another airplane reads is this airplane\'s, and none of theirs is its', () => {
  const others = [F4C, P51D, KC135R, B26B], shared = ['aircraft/simple/aero.xml', 'aircraft/simple/controls.xml'];
  const own = A.files.filter((path) => !shared.includes(path));
  assert.deepEqual(A.files.filter((path) => shared.includes(path)), shared, 'it flies on the shared physics and control run, as they are');
  assert.ok(own.every((path) => path.startsWith('aircraft/f35a/')), 'its other files are in its own folder');
  for (const other of others) assert.ok(!other.files.some((path) => own.includes(path)), `${other.model} reads none of them`);
  report.line(`f35a: its own files are ${own.join(', ')}; the other four airplanes read none of them, and it changes none of theirs (against main, git diff is empty for every file they read: docs/milestones/8.md, pull request 3)`);
});

// ---- 6. The tape ----

/**
 * Ninety seconds from the runway (a flight started in the air cannot be taped: JSBSim's own trim is not part of a
 * tape): full afterburner, the nose eased to 10 degrees up, the gear and flaps up at 200 ft, level at 3,000 ft at
 * MIL, a turn with some rudder, the speedbrakes, then idle with the gear and flaps down. Its takeoff is not judged
 * here: the tail's power and the takeoff's lines are pull request 5's.
 */
function ninetySeconds(m) {
  const flight = Flight.start(m, A, { record: true }), level = P.levelPilot(3000), seen = { moved: new Set(), highest: 0, off: null, mostAlpha: 0 };
  let cleaned = false, levelling = false;
  P.fly(flight, 90, (r, t) => {
    cleaned ||= r.agl > 200; levelling ||= r.ft > 2500;
    const turning = t > 40 && t < 55, slowing = t > 70;
    const c = { throttle: slowing ? 0 : levelling ? A.mil : AB, brake: false, gear: !cleaned || t > 75, flaps: !cleaned || t > 75 ? 1 : 0, speedbrake: t > 60 && t < 68, rudder: turning ? 0.2 : 0,
      pitch: levelling ? level(r) : r.kt < 130 ? 0 : P.clamp(0.3 + 0.08 * (10 - r.pitch) - 0.03 * r.pitchRate, -1, 1), roll: r.onWheels ? 0 : P.bankTo(r, turning ? 45 : 0) };
    if (!r.onWheels && seen.off === null) seen.off = r.kt;
    for (const [name, value] of Object.entries(c)) if (value !== flight.controls[name]) seen.moved.add(name);
    seen.highest = Math.max(seen.highest, r.ft); seen.mostAlpha = Math.max(seen.mostAlpha, r.alpha);
    return c;
  });
  const end = P.seen(flight), tape = flight.tape();
  flight.dispose();
  return { tape, end, ...seen };
}

test('f35a: a ninety-second tape replays in native JSBSim by milestone 1\'s lines: the F135, its afterburner, and every control the bare airframe has', async () => {
  const flown = {};
  for (const variant of VARIANTS) flown[variant] = ninetySeconds(await module(variant));
  const { tape, end, moved, highest, off, mostAlpha } = flown.weh;
  assert.equal(tape.steps, Math.round((SETTLE_SECONDS + 90) / DT));
  assert.equal(tape.own, true, 'the tape says the aircraft is FSG\'s own');
  assert.deepEqual(tape.stepping, A.stepping, 'and carries its stepping');
  assert.deepEqual([...moved].sort(), ['brake', 'flaps', 'gear', 'pitch', 'roll', 'rudder', 'speedbrake', 'throttle'], 'every control it has was moved');
  assert.ok(off > 100 && highest > 2500 && mostAlpha < 25, `it took off and climbed, never near the stall (off at ${off} kt, up to ${highest} ft, ${mostAlpha} degrees at the most)`);
  report.line(`f35a: a ${tape.steps}-step tape (${SETTLE_SECONDS} s settling, then ninety seconds: off the runway in full afterburner at ${f0(off)} kt (not judged: pull request 5's), up to ${f0(highest)} ft, a 45 degree banked turn with some rudder, the speedbrakes, then idle with the gear and flaps down; it ends at ${f0(end.kt)} kt and ${f0(end.ft)} ft), ${tape.ins.length} inputs a step, ${tape.sets.length} values in the start`);
  assert.ok(bitEqual(flown.weh.tape.states, flown.jseh.tape.states).equal, 'both builds recorded the same ninety seconds');

  const { native, ensemble } = flyNative(tape, 'simple-f35a-ninety-seconds');
  const last = native.rows - 1, numberAt = (name) => native.data[last * native.columns.length + native.columns.indexOf(name)];
  assert.ok(Math.abs(numberAt('velocities/vc-kts') - end.kt) < 1, `native JSBSim flew the same flight: it ends at ${numberAt('velocities/vc-kts')} kt`);
  for (const variant of VARIANTS) {
    const wasm = flyWasm(await module(variant), tape, `simple-f35a-${variant}-judged`, JUDGED, { stepByStep: true });
    const whole = classB(native, wasm, ensemble);
    say(`${variant} against native, the whole flight: ${whole.refused ? `REFUSED: ${whole.refused}` : whole.pass ? 'pass' : 'FAIL'} (${whole.rowsJudged} rows)`);
    for (const c of whole.columns) say(`  ${c.column}: largest difference ${fmt(c.maxAbs)}; allowed ${fmt(c.allowed)} (line ${fmt(c.cap)}, native's own spread ${fmt(c.spread)})`);
    assert.ok(whole.pass, `${variant}: the whole-flight line`);
    const rows = Math.round(1 / DT) + 1;
    const first = classN(headTrace(native, rows), headTrace(wasm, rows), ensemble.map((member) => headTrace(member, rows)), { tolerance: classA });
    say(`${variant} against native, first second: ${describeN(first)}`);
    assert.ok(first.pass, `${variant}: the first-second line`);
  }
});

test('f35a: every book number names its source and where in it', () => {
  const entries = Object.entries(BOOK);
  assert.equal(entries.length, 30);
  for (const [name, ref] of entries) {
    assert.deepEqual(Object.keys(ref).sort(), ['source', 'unit', 'value', 'where'], `${name} is a value, a unit, a source and where`);
    assert.ok([ref.value].flat(2).every((x) => typeof x === 'number' && Number.isFinite(x)), `${name}: a number`);
    assert.ok(typeof ref.unit === 'string' && ref.unit.trim().length > 0, `${name}: its unit`);
    for (const key of ['source', 'where']) assert.ok(typeof ref[key] === 'string' && ref[key].trim().length > 5, `${name}: its ${key}`);
    assert.match(ref.source, /^(docs\/milestones\/8\.md|Flightglobal, 7 February 2013|The Aviationist, 28 July 2020|Code One, 17 May 2013)$/, `${name}: a source we have read`);
  }
  console.log(`  ${entries.length} book numbers, each with its source and where`);
});
