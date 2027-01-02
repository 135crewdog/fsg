// The SPAD XIII, Frank Luke's "26" (aircraft/spad13/, src/sim/aircraft/spad13.js) on the shared simple physics and
// control run (aircraft/simple/): its checkride in the air, headless. Milestone 10, pull request 4
// (docs/milestones/10.md, "PR 4: the file in the air, headless"). The "done" lines were written in the plan before
// any of this was built; each test that holds one is named for it, in the plan's words, and asserts what the line
// says. The test pilots are the fleet's (tests/checkride/simple-pilot.js, tilt-pilot.js); the book's figures and
// the owner's are tests/checkride/spad13-book.js. Not here: on its wheels and skid (the takeoff with the tail up,
// the landing, the stop on its skid, the steering, the points of its airframe, its wheels against the model's:
// pull request 5, tests/spad13-ground.test.js) and the app (6). To pull request 4 its wheels and skid were a first
// sitting; since pull request 5 they are the model's.
//
// How each line is read, where the plan's words leave a choice. Written before this file's first run, after the
// throwaway flights the plan asks for first (their results are in docs/milestones/10.md, pull request 4, "As built"):
//   "Stall at idle, a knot a second: 47 to 57 knots"   the fleet's stall (simple-pilot.js, `stallSpeed`): from
//                     level flight at 95 knots and 6,000 ft, idle, the nose slowing it a knot a second (0.7 to 1.3
//                     over the last 10 s), the speed at which the wing passes its stall angle.
//   "Let go, it is flying again within 2 s"   the fleet's power-off stall (`powerOffStall`): full back tilt held
//                     5 s, stalled at the end of it; let go, the wing below its stall angle within 2 s, upright.
//   "Top speed at 500 ft: 104 to 128 knots"   level at 500 ft at full throttle until the speed is steady.
//   "Climb to 6,500 ft and the ceiling are reported beside McCook's 6.5 minutes and 18,400 ft"   no pass or fail.
//                     The climb: full throttle from level flight at 100 ft, 65 knots held by the nose, the time to
//                     6,500 ft; and the climb rate near the ground at 60, 65, 70 and 80 knots. The ceiling: one
//                     long climb from 10,000 ft at 60 knots calibrated, to where it is down to 100 ft/min.
//   "Phone level holds 90 knots within 2 knots, as a mean over its swings, in level flight"   from level flight
//                     at 90 knots and 2,000 ft with the throttle where level flight had it, the stick let go for
//                     3 minutes: the mean speed over the last 90 s. Its long swing is printed (the slowest and the
//                     fastest of the whole 3 minutes). The same at full throttle and at idle, from 6,000 ft, is
//                     printed and held to the same 2 knots: one speed, always (the owner).
//   "Full back tilt at 110 knots gives 4.5 to 5.5 g; held at 80 it stalls"   the fleet's pull (`pull`): from level
//                     flight at 1,000 ft, full throttle, full back stick held 4 s: the most g. At 80 knots the
//                     wing passes its stall angle.
//   "A full-back turn through 180 degrees from 100 knots loses speed"   the fleet's level turn (`levelTurn`):
//                     full throttle, full back tilt, the bank holding the height, from 3,000 ft: it comes out
//                     slower than it went in.
//   "A loop entered at 115 knots goes over the top"   it cannot be started level at 115 knots (JSBSim's trim: it
//                     is nearly its top speed), so, as the B-26B's: from level flight at 100 knots at 3,000 ft,
//                     full throttle, the nose held 10 degrees down until 115 knots, then the stick held. Over the
//                     top is the fleet's (simple-pilot.js, `loop`): the nose passes straight up and comes on down
//                     to the horizon inverted, never stalled, never slower than its stall speed. NOT MET by that
//                     reading, on record (the throwaway flights): it goes over never stalled, with anything from
//                     75% to 95% of the back tilt, at 42 to 43 knots, under its 50 knot stall speed, floating at
//                     less than 1 g. Its energy sets that, not a number of its file: 115 knots is 585 ft of
//                     height, and the loop is 445 to 480 ft tall. The fleet's reading is printed, and asserted
//                     neither way. The owner was asked before the merge whether a loop that floats over the top
//                     is right for a SPAD: "Yes, floating is right" (2 January 2027). The line in its place,
//                     written before this file's first run: entered at 115 knots with 85% of the back tilt held, the nose passes straight up
//                     and comes on down to the horizon inverted, wings level, and the wing is never past its
//                     stall angle; the speed over the top is printed. Full back tilt held is printed too (it
//                     stalls in the pull: 115 knots is above its corner speed by 3). And the entry speed from
//                     which the fleet's reading is met is printed: 125 knots. The owner judges it flying.
//   "Full roll tilt at 90 knots: within 15% of its file's roll rate"   the fleet's roll (`rollRate`), at 2,000 ft.
//   "At 65 knots on a 3 degree path: the back tilt held, the throttle and the nose's angle are reported. Held by a
//   steady hand it stays within 3 knots"   started on the path by JSBSim's own trim (65 knots, 3 degrees down,
//                     from 3,000 ft): the stick and the throttle it finds are the ones reported, with the nose.
//                     A steady hand: that stick and that throttle held still for 60 s, the wings level: every
//                     speed within 3 knots of 65. Printed beside them, what the plan reasoned and this flies: the
//                     same start with the stick let go for 40 s (the least g, when it passes 88 knots, how far
//                     under the 3 degree path its first swing takes it), and the forward tilt level flight takes
//                     at 114 knots.
//   "Every other airplane's tests pass untouched: no shared file changed"   this pull request changes no file
//                     another airplane reads: nothing in aircraft/simple/, nothing in src/ but its own settings,
//                     no other airplane's folder. tools/simple-thrust.mjs, which gains an engine, is read by no
//                     flight, and the five older engine files are unchanged by their SHA-256. Their own tests run
//                     unchanged in GitHub. Held here: its own files are in its own folder, the other five list
//                     none of them, and it is not in the app's list.
//
// Every measured number is printed beside its reference and kept in jsbsim/build/results/checkride-spad13.txt.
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
import { SPAD13 } from '../src/sim/aircraft/spad13.js';
import { assistWrites } from '../src/sim/assists.js';
import { DT, Flight, SETTLE_SECONDS } from '../src/sim/game.js';
import { FT } from '../src/sim/world.js';
import { bitEqual, classA, classB, classN, describeN, fmt } from '../jsbsim/tests/lib/compare.js';
import { Report } from '../jsbsim/tests/lib/harness.js';
import { VARIANTS } from '../jsbsim/tests/lib/node.js';
import { headTrace, runNative } from '../jsbsim/tests/lib/scenario.js';
import { readGlb } from '../models/glb.mjs';
import { propellersOf } from '../models/measure.mjs';
import * as THRUST from '../tools/simple-thrust.mjs';
import { REPO, bytesOf, moduleWith, rootWith } from './checkride/files.js';
import * as BOOK from './checkride/spad13-book.js';
import * as P from './checkride/simple-pilot.js';
import { JUDGED, flyNative, flyWasm } from './checkride/tape.js';
import { tiltForPitchStick } from './checkride/tilt-pilot.js';

const A = SPAD13;
const OTHERS = [F4C, P51D, KC135R, B26B, F35A];
const DEG = 180 / Math.PI;
const cite = (ref) => `${Array.isArray(ref.value) ? `[${ref.value.join(', ')}]` : ref.value} ${ref.unit} (${ref.source}, ${ref.where})`;
const between = (x, [low, high]) => x >= low && x <= high;
const show = (digits) => (x) => (x === null || x === undefined ? 'never' : x.toFixed(digits));
const f0 = show(0), f1 = show(1), f2 = show(2), f3 = show(3), f4 = show(4);
const least = (rows, f) => Math.min(...rows.map(f)), most = (rows, f) => Math.max(...rows.map(f)), mean = (rows, f) => rows.reduce((sum, r) => sum + f(r), 0) / rows.length;
const tilt = (stick) => `${f1(Math.abs(tiltForPitchStick(stick)))} degrees of ${stick < 0 ? 'forward' : 'back'} tilt`;
const feet = (ft) => ft.toLocaleString('en-US');
const file = bytesOf(A, A.files[0]).toString();
const declared = (name) => Number(file.match(new RegExp(`<property value="([^"]+)"> ${name} </property>`))[1]);
const STALL_KT = declared('simple/stall-clean-kt');

const report = new Report('checkride-spad13');
test.after(() => report.save());
const say = (line) => report.line(`  ${line}`);

const loaded = {};
const module = (variant = 'weh') => (loaded[variant] ??= moduleWith(A, variant));

/** Runs a flight for some seconds. */
function run(flight, seconds) {
  for (let k = 0; k < Math.round(seconds / DT); k++) assert.equal(flight.step(1), 0, 'JSBSim stepped');
}

// ---- 1. It is what its files say ----

test('spad13: `HS8Be.xml` is the tool\'s own output and the five older engine files are unchanged; the propeller\'s rule where a pilot can check it; standing still at sea level it gives 900 lb at full throttle within 2% and 5% of it at idle; its thrust pitches the nose not at all; the propeller is drawn at 0.75 of the engine\'s speed, where the model\'s is', async () => {
  for (const [path, { rule, machs, says }] of Object.entries(THRUST.ENGINES)) assert.equal(THRUST.inFile(path).tables, THRUST.asXml(THRUST.thrustTables(rule, machs), says), `node tools/simple-thrust.mjs --write would change nothing in ${path}`);
  assert.deepEqual(Object.keys(THRUST.ENGINES), [...OTHERS.map((other) => other.files[1]), A.files[1]], 'the tool writes the J79, the Merlin, the F108, the R-2800, the F135 and the Hispano-Suiza 8Be, and nothing else');
  // The five older engines' files are the ones of the commit before this pull request. A pull request that changes one on purpose changes its line.
  const sha = (path) => createHash('sha256').update(readFileSync(join(REPO, path))).digest('hex');
  const OLDER = { J79: [F4C, 'b70b413c6ef516043a6f70d83d99aab9bb592134fc7677e8133299935c56b7b9'], Merlin: [P51D, '21b3b8ce819bd19067ae26651bf40a13af8db0271acd2440f85dd189414031b0'], F108: [KC135R, '02da276a863027c6c67ad590dbbdd70546807c34bb44de44e7807650d926c0eb'], R2800: [B26B, '3c804cfde6941150b6ac5ee25bcc95814a3605489a9036cd2e950a7f1993410e'], F135: [F35A, '80a222fd361cf6a70a723b4fb834c4c417f0134ae13a2317016d1f6e06f5c1ad'] };
  for (const [name, [other, was]] of Object.entries(OLDER)) assert.equal(sha(other.files[1]), was, `${name}.xml is unchanged`);
  // The propeller's rule at places a pilot can check by hand: standing still all of its static thrust; moving, its power's worth, falling with the air's density from the ground up.
  const rule = THRUST.propeller(THRUST.HS8BE), { horsepower, efficiency, staticLb, fullToFt, idle } = THRUST.HS8BE;
  assert.deepEqual([rule(0, 0).mil, rule(0, 0).idle], [1, idle], 'standing still at sea level: 1, and the idle share');
  const fast = 0.15, powerAt = (ft) => rule(fast, ft).mil * staticLb * fast * THRUST.speedOfSoundFps(ft) / (efficiency * horsepower * 550);
  assert.ok(Math.abs(powerAt(0) - 1) < 1e-12, `at Mach ${fast} at sea level the thrust is the power's worth`);
  assert.ok(Math.abs(powerAt(10000) - THRUST.densityRatio(10000)) < 1e-12, 'and above it the power falls with the air\'s density: it is not supercharged');
  assert.deepEqual([horsepower, efficiency, staticLb, fullToFt, idle], [BOOK.HORSEPOWER.value, BOOK.EFFICIENCY.value, BOOK.STATIC_THRUST.value, 0, BOOK.IDLE_THRUST.value], 'the tool\'s Hispano-Suiza is the plan\'s');

  const flight = Flight.start(await module(), A, { sets: [['forces/hold-down', 1]] });
  const thrust = () => flight.get('propulsion/engine[0]/thrust-lbs'), rpm = () => flight.get(A.propellerRpm), seen = [];
  const [gearing, mostRpm] = BOOK.PROPELLER.value;
  for (const [what, throttle, lb] of [['idle', 0, idle * staticLb], ['full throttle', 1, staticLb]]) {
    flight.fly({ throttle });
    run(flight, 15);
    assert.ok(flight.value('velocities/vg-fps') < 0.001, 'held down: standing still');
    assert.ok(Math.abs(thrust() / lb - 1) <= 0.02, `at ${what}: ${thrust()} lb`);
    for (const moment of ['m', 'n', 'l']) assert.ok(Math.abs(flight.get(`moments/${moment}-prop-lbsft`)) < 1, `at ${what} the thrust's ${moment} moment is nothing: no torque, no pitch with power`);
    assert.ok(Math.abs(flight.get('forces/fbz-prop-lbs')) < 1e-6, 'and it is along the body\'s axis');
    const gauge = flight.get(A.gauge.from), want = throttle ? 100 : A.gauge.idle;
    assert.ok(Math.abs(gauge - want) < 0.01, `the gauge reads ${gauge}% at ${what}`);
    assert.ok(Math.abs(rpm() / (mostRpm * want / 100) - 1) < 0.001, `the propeller is drawn at ${rpm()} rpm at ${what}: ${gearing} of the engine's speed`);
    seen.push(`${what} ${f0(thrust())} lb, the gauge at RPM ${f0(gauge)}%, the propeller shown at ${f0(rpm())} rpm`);
  }
  flight.dispose();
  // The thrust point against the model's hub.
  const point = file.match(/<thruster file="direct">\s*<location unit="IN">\s*<x> ([-\d.]+) <\/x>\s*<y> ([-\d.]+) <\/y>\s*<z> ([-\d.]+) <\/z>/).slice(1, 4).map(Number);
  const hubs = propellersOf(readGlb(join(REPO, 'models/spad13.glb')));
  assert.deepEqual(hubs.map((hub) => hub.name), ['propeller']);
  const apart = [hubs[0].at[0] * 12 + point[0], hubs[0].at[1] * 12 - point[1]];
  assert.ok(Math.abs(apart[0]) <= 1 && Math.abs(apart[1]) <= 1, `the thrust point is ${apart[0]} in behind the model's hub and ${apart[1]} in left of it`);
  assert.equal(point[2], 0, 'in height the thrust acts at the centre of gravity\'s: the fleet\'s rule');
  report.line(`spad13: the Hispano-Suiza 8Be's tables are the tool's (the propeller's rule: ${horsepower} hp at ${efficiency * 100}% over the true airspeed, never more than ${staticLb} lb, falling with the air's density from the ground up); the five older engine files are unchanged (SHA-256 ${Object.values(OLDER).map(([, was]) => `${was.slice(0, 8)}…`).join(', ')})`);
  say(`standing still at sea level: ${seen.join('; ')} (${cite(BOOK.STATIC_THRUST)}; ${cite(BOOK.PROPELLER)}); the thrust pitches and turns the nose with 0 lb-ft`);
  say(`the thrust point against the model's hub, fore and aft and sideways: ${f2(apart[0])} and ${f2(apart[1])} in (within an inch); in height the thrust is at the centre of gravity's and the model's hub ${f2(-hubs[0].at[2])} ft above it`);
});

test('spad13: the settings name its skid and wheels, the skid first and the only one that steers; no brakes on any wheel; the gear, flaps, speedbrake and brake go nowhere and it has no trim control, no copilot\'s trim and no flap settings; the copilot\'s rudder and feet are the P-51D\'s; not in the app\'s list', async () => {
  const flight = Flight.start(await module(), A);
  assert.equal(flight.get('gear/num-units'), A.contacts.length);
  const contacts = [...file.matchAll(/<contact type="(BOGEY|STRUCTURE)" name="([A-Z_]+)">([^]*?)<\/contact>/g)].map(([, type, name, body]) => ({ type, name, steer: Number(body.match(/<max_steer unit="DEG"> (\S+) <\/max_steer>/)?.[1] ?? 0), brake: body.match(/<brake_group> (\S+) <\/brake_group>/)?.[1] ?? null, retractable: body.match(/<retractable> ?(\S+) ?<\/retractable>/)?.[1] ?? null }));
  const airframe = contacts.splice(3);
  assert.deepEqual(contacts.map((c) => c.name), ['TAIL_SKID', 'LEFT_MAIN_WHEEL', 'RIGHT_MAIN_WHEEL'], 'the file\'s skid and wheels, in order');
  assert.ok(airframe.length === 9 && airframe.every((c) => c.type === 'STRUCTURE'), 'then the points of its airframe (pull request 5: tests/spad13-ground.test.js)');
  assert.deepEqual(A.contacts.slice(0, 3), ['tail skid wheel', 'left main wheel', 'right main wheel'], 'and the settings\' names for them');
  assert.equal(A.contacts.length, 12, 'a name for every point');
  assert.deepEqual(contacts.map((c) => c.steer !== 0), [true, false, false], 'the skid is first, and the only one that steers');
  assert.ok(contacts[0].steer < 0, 'a tail\'s way');
  assert.deepEqual(contacts.map((c) => c.brake), ['NONE', 'NONE', 'NONE'], 'no brakes, as the real one');
  assert.deepEqual(contacts.map((c) => c.retractable), ['0', '0', '0'], 'fixed gear');
  // What goes nowhere, and what it does not have.
  assert.deepEqual(Object.keys(A.controls), ['pitch', 'roll', 'throttle', 'gear', 'flaps', 'speedbrake', 'brake', 'rudder'], 'the game\'s controls, with no Trim button');
  assert.deepEqual([A.controls.gear.to, A.controls.flaps.to, A.controls.speedbrake.to, A.controls.brake.to], [[], [], [], []], 'the gear, the flaps, the speedbrake and the brake go nowhere');
  assert.ok(!('copilotTrim' in A.assists) && !('flaps' in A) && !('tab' in A) && !('starts' in A), 'no copilot\'s trim and no flap settings; its card and its starts are pull request 6\'s');
  assert.doesNotMatch(file, /<channel name="(Flaps|Landing gear)">/, 'no Flaps channel and no Landing gear channel');
  assert.deepEqual([...file.matchAll(/<channel name="([^"]+)">/g)].map((found) => found[1]), ['Propeller'], 'its one channel of its own is the picture\'s propeller');
  assert.doesNotMatch(file, /copilot\//, 'no copilot\'s number in its file');
  // The copilot: the rudder in the air and the feet on the ground, as the P-51D's.
  assert.deepEqual(Object.keys(A.assists).sort(), ['feet', 'groundFeet', 'trim']);
  assert.deepEqual([A.assists.feet, A.assists.groundFeet], [P51D.assists.feet, P51D.assists.groundFeet], 'the copilot\'s rudder and feet are the P-51D\'s (flown on its skid in pull request 5: tests/spad13-ground.test.js)');
  const { copilotTrim, ...p51dAssists } = P51D.assists;
  assert.deepEqual(assistWrites(A.assists), assistWrites(p51dAssists), 'he writes what the P-51D\'s writes, less its trim');
  assert.deepEqual(A.assists.trim, { knots: BOOK.PHONE_LEVEL.value, heightFt: 2000, sets: [['fcs/pitch-trim-cmd-norm', 0]] });
  assert.deepEqual(A.stepping, F4C.stepping, 'stepped as the F-4C is');
  assert.deepEqual(A.stick, { pitch: 'straight', roll: 'gentle' }, 'the fleet\'s stick');
  // With no channels JSBSim's own flaps stay up and its gear down, whatever is sent.
  flight.fly({ gear: false, flaps: 1, speedbrake: true, brake: true });
  run(flight, 2);
  assert.deepEqual([flight.get('fcs/flap-pos-norm'), flight.get('gear/gear-pos-norm'), flight.get('fcs/speedbrake-pos-norm'), flight.get('fcs/left-brake-cmd-norm'), flight.get('fcs/pitch-trim-cmd-norm')], [0, 1, 0, 0, 0], 'flaps up, gear down, no boards, no brake, no trim, whatever the buttons');
  // The buffet band is its own stall, by the wing's angle; JSBSim's trim stops at the fuselage's.
  const set = flight.get('metrics/iw-rad') * DEG, wing = flight.get('simple/stall-angle-rad') * DEG, corner = flight.get('simple/corner-speed-kt');
  assert.ok(Math.abs(set - A.buffet.setDeg) < 1e-9 && Math.abs(wing - A.buffet.fullDeg) < 0.01, `the buffet is full at the wing's stall angle (${wing}), the wing set ${set} degrees`);
  assert.ok(Math.abs(A.buffet.onsetDeg - wing * (STALL_KT / (STALL_KT + 3)) ** 2) < 0.01, 'and begins 3 knots above the stall in level flight');
  assert.ok(Math.abs(A.trimsToDeg - (wing - set)) < 0.01, 'JSBSim\'s trim stops at its stall angle, the fuselage\'s');
  assert.deepEqual(A.limits, { g: BOOK.G_LIMIT.value, knots: BOOK.NEVER_EXCEED.value });
  assert.deepEqual(A.gauge, { label: 'RPM', from: 'propulsion/engine[0]/n2', idle: 26 });
  assert.deepEqual([A.leftHandedPropeller, A.glass, A.rolling, A.wheels], [true, ['Windscreen'], ['wheel_left', 'wheel_right'], ['wheel_tail', 'wheel_left', 'wheel_right']], 'the picture\'s three new things, as pull request 3 named them');
  assert.ok(!LIST.some(({ aircraft }) => aircraft === A), 'not in the app\'s list: pull request 6');
  report.line(`spad13: ${contacts.length} contact points, the skid first (it steers ${contacts[0].steer} degrees either way), no brakes; the stall angle is ${f2(wing - set)} degrees of the fuselage's (the wing's ${f2(wing)}), the trim angle ${f2(flight.get('simple/trim-angle-rad') * DEG)}, corner speed ${f0(corner)} kt; the buffet from ${f1(A.buffet.onsetDeg - A.buffet.setDeg)} degrees`);
  flight.dispose();
});

test('spad13: every number the shared physics asks for is declared once in the airplane\'s file, and nothing else is; its flap, gear, board and brake numbers are nothing, its landing stall the clean one and its one trim speed the owner\'s 90 knots; the headline numbers are the book\'s and the plan\'s', () => {
  const aero = bytesOf(A, 'aircraft/simple/aero.xml').toString(), controls = bytesOf(A, 'aircraft/simple/controls.xml').toString();
  const listed = [...aero.slice(aero.indexOf('THE NUMBERS AN AIRPLANE\'S FILE DECLARES'), aero.indexOf('THE FLAP SETTINGS')).matchAll(/simple\/([a-z0-9-]+)/g)].map((m) => m[1]);
  const names = [...file.matchAll(/<property value="[^"]*"> simple\/([a-z0-9-]+) <\/property>/g)].map((m) => m[1]);
  assert.deepEqual([...names].sort(), [...new Set(listed)].sort(), 'the file declares exactly the numbers aero.xml lists');
  assert.equal(new Set(names).size, names.length, 'each once');
  const read = new Set([...(aero + controls + file).replace(/<!--[^]*?-->/g, '').matchAll(/<(?:property|input)>\s*simple\/([a-z0-9-]+)\s*<\/(?:property|input)>/g)].map((m) => m[1]));
  for (const name of names) assert.ok(read.has(name), `simple/${name} is used`);
  // One trim speed: the function the shared physics reads is the clean trim speed alone.
  assert.match(file, /<function name="simple\/trim-speed-flaps-kt" type="post">\s*<property> simple\/trim-speed-kt <\/property>\s*<\/function>/, 'its trim speed for the flaps is its one trim speed');
  assert.equal(declared('simple/trim-speed-kt'), BOOK.PHONE_LEVEL.value, `the phone level: ${cite(BOOK.PHONE_LEVEL)}`);
  for (const nothing of ['drag-gear', 'drag-flaps', 'drag-boards', 'boards-pitch', 'flaps-pitch', 'brakes-hold']) assert.equal(declared(`simple/${nothing}`), 0, `simple/${nothing} is nothing`);
  assert.equal(declared('simple/stall-landing-kt'), STALL_KT, 'no flaps: the landing stall is the clean one');
  assert.deepEqual([STALL_KT, declared('simple/g-limit'), declared('simple/lift-slope'), declared('simple/roll-rate-dps'), declared('simple/roll-rate-at-kt')],
    [BOOK.STALL_FILE.value, BOOK.G_LIMIT.value, BOOK.LIFT_SLOPE.value, BOOK.ROLL_RATE.value, BOOK.PHONE_LEVEL.value], 'the headline numbers are the book\'s and the plan\'s');
  assert.ok(between(STALL_KT, BOOK.STALL.value), 'its stall speed is between the sources');
  const [elevatorUp, elevatorDown, rudder] = BOOK.CONTROL_TRAVELS.value;
  assert.deepEqual([declared('simple/elevator-up-deg'), declared('simple/elevator-down-deg'), declared('simple/rudder-deg')], [elevatorUp, elevatorDown, rudder], `the travels: ${cite(BOOK.CONTROL_TRAVELS)}`);
  const metric = (name, unit) => Number(file.match(new RegExp(`<${name} unit="${unit}"> (\\S+) </${name}>`))[1]);
  assert.deepEqual([metric('wingarea', 'FT2'), metric('wingspan', 'FT'), metric('wing_incidence', 'DEG')], [BOOK.WING_AREA.value, BOOK.WING_SPAN.value, BOOK.WING_SET.value], 'the wing is the sheet\'s, set as the plan has it');
  assert.deepEqual(['ixx', 'iyy', 'izz'].map((axis) => metric(axis, 'SLUG\\*FT2')), BOOK.INERTIAS.value, 'the inertias are the sheet\'s estimates');
  const numbers = file.slice(file.indexOf('<system name="numbers">'), file.indexOf('</system>'));
  assert.ok([...numbers.matchAll(/<!--/g)].length >= 25, 'the numbers carry their comments');
});

// ---- 2. It loads, and stands ----

for (const variant of VARIANTS) {
  test(`${variant}, spad13: it loads from its listed files and not without any one of them; it weighs 1,852 lb; it stands on its skid and two wheels where its settings say, and at idle it does not move`, async () => {
    assert.ok(A.own && A.files.every((path) => path.startsWith('aircraft/spad13/') || path.startsWith('aircraft/simple/')), 'its files are FSG\'s own');
    const m = await moduleWith(A, variant), flight = Flight.start(m, A);
    for (const missing of A.files) {
      const without = await moduleWith(A, variant, A.files.filter((path) => path !== missing));
      assert.throws(() => Flight.start(without, A, { settleSeconds: 0 }), (error) => error instanceof Error && error.message.length > 0, `it loaded without ${missing}`);
    }
    const weight = flight.get('inertia/weight-lbs'), cg = ['x', 'y', 'z'].map((axis) => flight.get(`inertia/cg-${axis}-in`));
    assert.ok(Math.abs(weight - BOOK.WEIGHT.value) <= 1, `${weight} lb`);
    assert.ok(cg.every((inches) => Math.abs(inches) <= 0.1), 'the centre of gravity as loaded is the file\'s origin');
    assert.ok(Math.abs(flight.fdm.simTime - SETTLE_SECONDS) < 1e-9, 'settled');
    const at = flight.where(), pitch = flight.get('attitude/theta-deg'), standing = P.seen(flight);
    assert.ok(Math.abs(at.aboveGroundFt - A.standingFt) < 0.01, `its centre of gravity stands ${at.aboveGroundFt} ft up; the settings say ${A.standingFt}`);
    assert.ok(Math.abs(pitch - A.standingPitchDeg) < 0.05, `it stands ${pitch} degrees nose up; the settings say ${A.standingPitchDeg}`);
    assert.deepEqual(flight.startSets.find(([name]) => name === 'ic/theta-deg'), ['ic/theta-deg', A.standingPitchDeg], 'a taildragger: its start has its standing angle');
    assert.deepEqual(standing.touching, A.contacts.slice(0, 3), 'on its skid and its two wheels');
    const ten = P.fly(flight, 10), then = flight.where(), movedFt = Math.hypot(then.north - at.north, then.east - at.east) / FT;
    assert.ok(movedFt < 1, `it moved ${movedFt} ft in 10 s at idle, with no brakes: its skid holds it`);
    assert.ok(ten.every((r) => r.touching.length === 3), 'still on all three');
    report.line(`spad13, ${variant}: loads from ${A.files.join(', ')}; not without any one of them`);
    say(`${variant}: weight ${weight} lb (${cite(BOOK.WEIGHT)}); it stands with its centre of gravity ${f4(at.aboveGroundFt)} ft up, ${f3(pitch)} degrees nose up, on ${standing.touching.join(', ')} (the model's wheels and skid, since pull request 5); idling at ${f0(flight.get('propulsion/engine[0]/thrust-lbs'))} lb with no brakes it moved ${f3(movedFt)} ft in 10 s`);
    flight.dispose();
  });
}

test('spad13: it loads in native JSBSim from its listed files: the shared physics and the shared control run load from the folder beside the airplane\'s', () => {
  // As the others: a folder holding only its listed files, and each one left out but the shared physics, without
  // which native JSBSim v1.3.3 ends the whole process.
  const leftOut = A.files.filter((path) => path !== 'aircraft/simple/aero.xml');
  const cases = [['all', A.files], ...leftOut.map((missing) => [`without ${missing}`, A.files.filter((path) => path !== missing)])];
  const scenarios = cases.map(([, files], i) => ({
    name: `simple-spad13-files-${i}`, root: rootWith(A, `simple-spad13-files-${i}`, files), dt: DT, model: A.model,
    sets: [['ic/h-agl-ft', A.standingFt], ['ic/theta-deg', A.standingPitchDeg], ['propulsion/set-running', -1], ['propulsion/fuel_freeze', 1]],
    outs: ['inertia/weight-lbs', 'inertia/cg-x-in', 'inertia/cg-z-in', 'propulsion/engine[0]/thrust-lbs', 'simple/stall-angle-rad', 'metrics/iw-rad', 'simple/pitch-gearing', 'attitude/theta-deg', A.propellerRpm], outGear: true, steps: 120,
  }));
  const runs = runNative(scenarios, 'simple-spad13-files');
  for (const [i, { meta, trace }] of runs.entries()) {
    say(`native, ${cases[i][0]}: ${meta.stage === 'done' ? `loaded and ran ${meta.stepsDone} steps` : `stopped at "${meta.stage}": ${meta.message.split('\n').find((line) => /Could not open|No filename/.test(line))?.replace(/\S*\/roots\//, '') ?? meta.message.split('\n')[0]}`}`);
    if (i > 0) { assert.ok(!meta.loaded && meta.stage === 'load' && meta.message.length > 0, `native JSBSim loaded it ${cases[i][0]}`); continue; }
    assert.ok(meta.loaded && meta.stage === 'done' && meta.stepsDone === 120, `native JSBSim: ${meta.stage}: ${meta.message}`);
    const last = [...trace.data.subarray((trace.rows - 1) * trace.columns.length)], number = (name) => last[trace.columns.indexOf(name)];
    assert.equal(number('inertia/weight-lbs'), BOOK.WEIGHT.value, 'the weight reads back');
    assert.ok(Math.abs(number('inertia/cg-x-in')) <= 0.1 && Math.abs(number('inertia/cg-z-in')) <= 0.1, 'the centre of gravity reads back');
    assert.ok(number('propulsion/engine[0]/thrust-lbs') > 10 && number(A.propellerRpm) > 100, 'the engine idling, the propeller turning');
    assert.deepEqual([0, 1, 2].map((k) => number(`gear/unit[${k}]/WOW`)), [1, 1, 1], 'on its skid and wheels');
    assert.ok(Math.abs(number('attitude/theta-deg') - A.standingPitchDeg) < 1, 'nose up, as it stands');
    assert.ok(Math.abs(number('simple/stall-angle-rad') * DEG - A.buffet.fullDeg) < 0.05 && Math.abs(number('metrics/iw-rad') * DEG - A.buffet.setDeg) < 1e-9 && number('simple/pitch-gearing') === 1, 'the shared physics and control run are loaded');
  }
});

// ---- 3. The speeds a pilot flies by ----

test('spad13: "Stall at idle, a knot a second: 47 to 57 knots. Let go, it is flying again within 2 s."', async () => {
  const m = await module(), how = { fromKt: 95, heightFt: 6000 };
  const s = P.stallSpeed(m, A, how), level = P.levelStall(m, A, how), held = P.powerOffStall(m, A, how), h = held.held, a = held.after;
  report.line(`spad13: the stall, idle, slowing a knot a second by the nose from level flight at 95 kt and 6,000 ft: the angle of attack passes ${f2(s.angle)} degrees at ${f2(s.kt)} kt (${f2(s.g)} g, the nose ${f1(s.pitch)} degrees up, descending ${f0(-s.fpm)} ft/min, slowing ${f2(s.knotsASecond)} kt a second over the last 10 s). The line: ${cite(BOOK.STALL)}. The file's ${STALL_KT} kt; the plan's starting number ${BOOK.STALL_PLANNED.value}`);
  say(`holding its height at idle instead it slows ${f1(level.knotsASecond)} kt a second and stalls at ${f1(level.at.kt)} kt with the nose ${f1(level.at.pitch)} degrees up`);
  say(`the power-off stall: the stick reaches full back at ${f1(held.fullBackAt.kt)} kt; held 5 s: ${h.stalledAtTheEnd ? 'stalled' : 'NOT stalled'} at the end (stalled for ${f0(h.stalledShare * 100)}% of it; angle of attack ${f1(h.alpha[0])} to ${f1(h.alpha[1])} degrees, ${f0(h.kt[0])} to ${f0(h.kt[1])} kt, the nose ${f0(h.nose[0])} to ${f0(h.nose[1])} degrees up, ${f0(h.fpm[0])} to ${f0(h.fpm[1])} ft/min, banked ${f0(h.mostBank)} degrees at the most); let go: flying again after ${f2(a.flying)} s, ${a.uprightThen ? 'upright then' : 'NOT upright then'}; ${f0(a.lostFt)} ft lost to 5 s after that, the nose down to ${f0(a.lowestNose)} degrees (the line: ${cite(BOOK.FLYING_AGAIN)})`);
  assert.ok(s.knotsASecond > 0.7 && s.knotsASecond < 1.3, `slowing a knot a second (${s.knotsASecond})`);
  assert.ok(between(s.kt, BOOK.STALL.value), `${s.kt} kt`);
  assert.ok(h.stalledAtTheEnd, 'full back tilt held stalls it');
  assert.ok(a.flying !== null && a.flying <= BOOK.FLYING_AGAIN.value, `flying again within 2 s (${a.flying})`);
  assert.ok(a.uprightThen, 'upright as it is flying again');
});

/** A steady climb at full throttle, a speed held with the nose by an unhurried hand, from level flight (the B-26B's): every step's row, until `until` says. */
function climbAt(m, heightFt, knots, seconds, until = () => false) {
  const flight = P.inTheAir(m, A, heightFt, knots), nose = P.seen(flight).pitch;
  let trim = flight.trimmed.pitch, lean = 0;
  const rows = P.fly(flight, seconds, (r) => {
    if (until(r)) return false;
    const fast = r.kt - knots;
    lean = P.clamp(lean + 0.08 * DT * fast, -30, 30);
    const off = nose + lean + P.clamp(0.4 * fast, -6, 6) - r.pitch;
    trim = P.clamp(trim + 0.02 * DT * off, -1, 1);
    return { throttle: 1, pitch: P.clamp(trim + 0.05 * off - 0.03 * r.pitchRate, -1, 1), roll: P.wingsLevel(r) };
  });
  flight.dispose();
  return rows;
}

test('spad13: "Top speed at 500 ft: 104 to 128 knots. Climb to 6,500 ft and the ceiling are reported beside McCook\'s 6.5 minutes and 18,400 ft."', async () => {
  const m = await module();
  const top = P.topSpeed(m, A, { heightFt: 500, knots: 100, seconds: 300 });
  report.line(`spad13: top speed at 500 ft, level at full throttle: ${f2(top.kt)} kt (still gaining ${f3(top.knotsASecond)} kt a second; between ${f0(top.low)} and ${f0(top.high)} ft). The line: ${cite(BOOK.TOP_SPEED)}`);
  assert.ok(Math.abs(top.knotsASecond) < 0.05, 'the speed is steady');
  assert.ok(between(top.kt, BOOK.TOP_SPEED.value), `${top.kt} kt`);
  // The climb, reported.
  const rates = [60, 65, 70, 80].map((knots) => { const last = climbAt(m, 500, knots, 90).filter((r, k, rows) => r.t >= rows[0].t + 60); return `${f0(mean(last, (r) => r.fpm))} ft/min at ${knots} kt, the nose ${f0(mean(last, (r) => r.pitch))} degrees up`; });
  const to = climbAt(m, 100, 65, 1200, (r) => r.ft >= 6500), minutes = (to.at(-1).t - to[0].t) / 60;
  assert.ok(to.at(-1).ft >= 6500, 'it got there');
  say(`the climb, reported: from level flight at 100 ft at full throttle, 65 kt held by the nose, 6,500 ft comes after ${f2(minutes)} minutes. Beside it: ${cite(BOOK.CLIMB)}. Near the ground: ${rates.join('; ')}. Strong beside the real one, as the owner's sheet warned ("Watch the climb"): the fleet's propeller rule has one efficiency at every speed, set by the top speed, where a fixed-pitch propeller is well below its best in a climb`);
  // The ceiling, reported: one long climb, to where it is down to 100 ft/min.
  const long = climbAt(m, 10000, 60, 3600), t0 = long[0].t, windows = [];
  for (let t = 60; t <= long.at(-1).t - t0; t += 60) { const minute = long.filter((r) => r.t - t0 > t - 60 && r.t - t0 <= t); windows.push({ t, ft: minute.at(-1).ft, fpm: mean(minute, (r) => r.fpm) }); }
  const ceiling = windows.find((w) => w.fpm < 100) ?? null;
  say(`the ceiling, reported: one climb at full throttle from 10,000 ft at 60 kt calibrated: ${[5, 15, 30].map((k) => windows[k - 1]).map((w) => `${f0(w.fpm)} ft/min through ${feet(Math.round(w.ft / 100) * 100)} ft`).join(', ')}; down to 100 ft/min at ${ceiling === null ? `a height it has not reached after an hour (${f0(windows.at(-1).ft)} ft)` : `about ${feet(Math.round(ceiling.ft / 100) * 100)} ft, ${f0(ceiling.t / 60)} minutes on`}. Beside it: ${cite(BOOK.CEILING)}`);
});

test('spad13: "Phone level holds 90 knots within 2 knots, as a mean over its swings, in level flight."; the same at full throttle and at idle, printed and held', async () => {
  const m = await module(), want = BOOK.PHONE_LEVEL.value, by = BOOK.PHONE_LEVEL_WITHIN.value;
  for (const [what, heightFt, throttle] of [['the throttle where level flight had it', 2000, null], ['full throttle', 6000, 1], ['idle', 6000, 0]]) {
    const h = P.handsOff(m, A, { heightFt, knots: want, seconds: 180, throttle }), last = h.rows.filter((r) => r.t >= h.rows.at(-1).t - 90), kt = mean(last, (r) => r.kt);
    report.line(`spad13: phone level from level flight at ${want} kt and ${feet(heightFt)} ft, ${what} (${f0(h.throttle * 100)}%), the stick let go for 3 minutes: the mean over the last 90 s is ${f2(kt)} kt, ${f0(mean(last, (r) => r.fpm))} ft/min; over the whole 3 minutes ${f1(h.slow)} to ${f1(h.fast)} kt, and ${f1(least(last, (r) => r.kt))} to ${f1(most(last, (r) => r.kt))} over the last 90 s; the stick that held level flight at the start was ${f4(h.trimmedStick)}. The line: ${cite(BOOK.PHONE_LEVEL)}, ${cite(BOOK.PHONE_LEVEL_WITHIN)}`);
    assert.ok(Math.abs(kt - want) <= by, `${what}: ${kt} kt`);
  }
});

// ---- 4. G, energy and roll ----

test('spad13: "Full back tilt at 110 knots gives 4.5 to 5.5 g; held at 80 it stalls."', async () => {
  const m = await module(), pulls = {};
  for (const knots of [110, 100, 90, 80]) {
    const p = pulls[knots] = P.pull(m, A, { heightFt: 1000, knots, stick: 1, throttle: 1 });
    say(`full back tilt held 4 s from level flight at ${knots} kt and 1,000 ft, full throttle: ${f2(p.mostG)} g at the most, ${f2(p.heldG)} g held; ${p.stalledAfter === null ? 'never stalled' : `stalled after ${f2(p.stalledAfter)} s at ${f2(p.stalledG)} g`}; the wing's angle to ${f1(p.mostAlpha)} degrees of the fuselage's; ${f0(p.ktAfter)} kt after`);
  }
  report.line(`spad13: full back tilt at 110 kt: ${f2(pulls[110].mostG)} g. The line: ${cite(BOOK.G_AT_110)}; ${cite(BOOK.G_LIMIT)}. On record: with the plan's starting stall speed, ${BOOK.STALL_PLANNED.value} kt, it was 4.28 g (110 / 52 squared is 4.47), which failed the line; the file's ${STALL_KT} kt is Loftin's`);
  assert.ok(between(pulls[110].mostG, BOOK.G_AT_110.value), `${pulls[110].mostG} g`);
  assert.ok(pulls[80].stalledAfter !== null, 'held at 80 knots it stalls');
});

/** A loop entered from a shallow dive (it cannot fly level at 115 knots at full throttle for JSBSim's trim): level at 100 knots at 3,000 ft, full throttle, the nose 10 degrees down to the entry speed, then the stick held. Read as simple-pilot.js's `loop` reads one. */
function loopFrom(m, entryKt, stick) {
  const flight = P.inTheAir(m, A, 3000, 100), angle = P.stallAngle(flight), level = flight.trimmed.pitch;
  let entry = null, onItsBack = false, top = null, stalled = null, slowest = Infinity, mostG = 0, highest = -Infinity, noseHighest = -Infinity;
  P.fly(flight, 120, (r) => {
    if (entry === null) {
      if (r.kt < entryKt) return { throttle: 1, pitch: P.clamp(level + 0.08 * (-10 - r.pitch) - 0.03 * r.pitchRate, -1, 1), roll: P.wingsLevel(r) };
      entry = { ...r };
    }
    if (stalled === null && Math.abs(r.alpha) > angle) stalled = { ...r };
    slowest = Math.min(slowest, r.kt); mostG = Math.max(mostG, r.g); highest = Math.max(highest, r.ft);
    if (!onItsBack) noseHighest = Math.max(noseHighest, r.pitch);
    if (Math.abs(r.bank) > 90 && r.pitch > 45) onItsBack = true;
    if (onItsBack && r.pitch <= 0) { top = { ...r }; return false; }
    if (!onItsBack && r.t - entry.t > 3 && r.pitch < -15) return false;
    return { throttle: 1, pitch: stick, roll: 0 };
  });
  flight.dispose();
  const inverted = top !== null && Math.abs(top.bank) > 150;
  return { entry, top, stalled, slowest, mostG, gainedFt: highest - entry.ft, noseHighest, inverted, overTheTop: inverted && stalled === null && slowest >= STALL_KT };
}
const tellLoop = (l) => `${l.top ? `on its back with the nose on the horizon after ${f1(l.top.t - l.entry.t)} s at ${f1(l.top.kt)} kt, banked ${f0(Math.abs(l.top.bank))} degrees` : `the nose got ${f0(l.noseHighest)} degrees up and no further`}; the slowest ${f1(l.slowest)} kt; ${l.stalled ? `stalled at ${f0(l.stalled.kt)} kt with the nose ${f0(l.stalled.pitch)} degrees up` : 'never stalled'}; ${f0(l.gainedFt)} ft gained; ${f1(l.mostG)} g at the most`;

test('spad13: "A full-back turn through 180° from 100 knots loses speed."; "A loop entered at 115 knots goes over the top" (NOT MET by the fleet\'s reading, on record: it goes over never stalled, but slower than its stall speed; met as written anew before this file\'s first run: over the top inverted and never stalled)', async () => {
  const m = await module();
  const turn = P.levelTurn(m, A, { heightFt: 3000, knots: 100, throttle: 1, stick: 1 });
  report.line(`spad13: a full-back level turn through 180 degrees from 100 kt at 3,000 ft at full throttle: out at ${f1(turn.out?.kt)} kt after ${f1(turn.seconds)} s; ${f2(turn.mostG)} g at the most; stalled for ${f1(turn.stalledFor)} s of it; between ${f0(turn.low)} and ${f0(turn.high)} ft`);
  assert.ok(turn.out !== null && turn.out.kt < 100 - 5, `it comes out slower (${turn.out?.kt} kt)`);
  // The loop.
  const entryKt = BOOK.LOOP_ENTRY.value, held = 0.85, loop = loopFrom(m, entryKt, held), full = loopFrom(m, entryKt, 1);
  report.line(`spad13: the loop, ${f0(held * 100)}% of the back tilt held from ${f0(loop.entry.kt)} kt (reached in a 10 degree dive at full throttle, at ${f0(loop.entry.ft)} ft): ${tellLoop(loop)}`);
  say(`by the fleet's reading (never stalled and never slower than its ${STALL_KT} kt stall speed): ${loop.overTheTop ? 'over the top' : 'NOT over the top'}. The plan's line, ${cite(BOOK.LOOP_ENTRY)}, is on record as not met by that reading`);
  say(`full back tilt held from ${f0(full.entry.kt)} kt: ${tellLoop(full)}`);
  for (const [knots, stick] of [[115, 0.75], [115, 0.95], [120, 0.85], [125, 0.85], [130, 0.85]]) { const l = loopFrom(m, knots, stick); say(`reported: ${f0(stick * 100)}% of the back tilt held from ${knots} kt: ${tellLoop(l)}: ${l.overTheTop ? 'over the top by the fleet\'s reading' : 'not by the fleet\'s reading'}`); }
  // The fleet's reading is printed above and not asserted either way: it is on record as not met at 115 knots, and a change that met it would be welcome.
  // The line in its place, which the owner took before the merge (2 January 2027, asked whether a loop that floats over the top is right for a SPAD: "Yes, floating is right").
  assert.ok(loop.inverted, 'the nose passes straight up and comes on down to the horizon inverted, wings level');
  assert.equal(loop.stalled, null, 'never past its stall angle');
  assert.ok(loop.noseHighest > 89, 'through the vertical');
});

test('spad13: "Full roll tilt at 90 knots: within 15% of its file\'s roll rate."', async () => {
  const m = await module(), want = declared('simple/roll-rate-dps');
  const rolls = [65, 90, 110].map((knots) => [knots, P.rollRate(m, A, { heightFt: 2000, knots })]);
  report.line(`spad13: full roll tilt at 2,000 ft: ${rolls.map(([knots, r]) => `${f1(r.dps)} degrees a second at ${knots} kt (slipping ${f1(r.mostSlip)} degrees at the most)`).join('; ')}. The file's ${want} at 90 kt: ${cite(BOOK.ROLL_RATE)}; ${cite(BOOK.ROLL_WITHIN)}`);
  assert.ok(Math.abs(rolls[1][1].dps / want - 1) <= BOOK.ROLL_WITHIN.value, `${rolls[1][1].dps} degrees a second`);
  for (const knots of [70, 90, 110]) { const s = P.stickStep(m, A, { heightFt: 2000, knots, more: 0.05 }); say(`a step of the stick at ${knots} kt, a twentieth more back, held 4 s: from ${f2(s.g0)} g it settles at ${f2(s.g)} g, ${f2(s.most)} at the most`); }
});

// ---- 5. The approach: back tilt held all the way down ----

test('spad13: "At 65 knots on a 3° path: the back tilt held, the throttle and the nose\'s angle are reported. Held by a steady hand it stays within 3 knots."; reported beside it: the same final let go, and the forward tilt flat out', async () => {
  const m = await module(), knots = BOOK.APPROACH.value, onThePath = () => P.inTheAir(m, A, 3000, knots, { sets: [['ic/gamma-deg', -3]] });
  const flight = onThePath(), start = P.seen(flight), stick = flight.trimmed.pitch, power = flight.trimmed.throttle;
  const held = P.fly(flight, 60, (r) => ({ throttle: power, pitch: stick, roll: P.wingsLevel(r) }));
  flight.dispose();
  report.line(`spad13: on a 3 degree path at ${knots} kt from 3,000 ft (JSBSim's own trim): ${f0(stick * 100)}% of the back stick, ${tilt(stick)}; the throttle at ${f0(power * 100)}%; the nose ${f1(start.pitch)} degrees ${start.pitch < 0 ? 'below' : 'above'} the horizon, the fuselage ${f1(start.alpha)} degrees to the air; descending ${f0(-start.fpm)} ft/min. That stick and throttle held still for 60 s: ${f1(least(held, (r) => r.kt))} to ${f1(most(held, (r) => r.kt))} kt, ${f0(-most(held, (r) => r.fpm))} to ${f0(-least(held, (r) => r.fpm))} ft/min down. The line: ${cite(BOOK.APPROACH)}, ${cite(BOOK.APPROACH_WITHIN)}`);
  assert.ok(Math.abs(start.kt - knots) < 0.5 && Math.abs(start.fpm + Math.sin(3 / DEG) * knots * 101.27) < 40, 'it starts on the path at the approach speed');
  assert.ok(stick > 0.05, 'back tilt is held: the phone level wants 90 knots');
  assert.ok(held.every((r) => Math.abs(r.kt - knots) <= BOOK.APPROACH_WITHIN.value), 'held by a steady hand it stays within 3 knots');
  // Let go: what a Final start does with the phone level (the plan's arithmetic, flown).
  const free = onThePath(), go = P.fly(free, 40, () => ({ throttle: power, pitch: 0, roll: 0 }));
  free.dispose();
  const since = (r) => r.t - go[0].t, under = (r) => go[0].ft + since(r) * go[0].fpm / 60 - r.ft;
  const lightest = go.reduce((a, r) => (r.g < a.g ? r : a)), at88 = go.find((r) => r.kt >= 88), firstTop = go.find((r, k) => k > 0 && since(r) > 2 && r.fpm >= go[0].fpm) ?? go.at(-1);
  const swing = go.filter((r) => r.t <= firstTop.t), lowest = swing.reduce((a, r) => (under(r) > under(a) ? r : a));
  say(`the same final with the stick let go (the phone level), the throttle left: the least g is ${f2(lightest.g)}, ${f1(since(lightest))} s on; it passes 88 kt after ${f1(at88 ? since(at88) : null)} s; the nose goes ${f0(-least(go, (r) => r.pitch))} degrees down at the lowest; the fastest ${f1(most(go, (r) => r.kt))} kt; in its first swing it is ${f0(under(lowest))} ft under the 3 degree path at the most, ${f1(since(lowest))} s on; after 40 s, ${f1(go.at(-1).kt)} kt and ${f0(under(go.at(-1)))} ft under the path (the plan reasoned: about half a g, to 90 knots, about 200 ft)`);
  // Flat out: what the phone level wanting 90 knots costs at the top.
  const fast = P.inTheAir(m, A, 500, 114), seen = P.seen(fast);
  say(`level at 114 kt at 500 ft takes ${tilt(fast.trimmed.pitch)} (${f0(-fast.trimmed.pitch * 100)}% of the forward stick) and ${f0(fast.trimmed.throttle * 100)}% throttle, the nose ${f1(seen.pitch)} degrees to the horizon`);
  fast.dispose();
  const trimmed = P.inTheAir(m, A, 2000, 90), level = P.seen(trimmed);
  say(`level at 90 kt at 2,000 ft: ${f0(trimmed.trimmed.throttle * 100)}% throttle, the stick ${f4(trimmed.trimmed.pitch)}, the nose ${f1(level.pitch)} degrees above the horizon`);
  trimmed.dispose();
});

// ---- 6. Nothing of the others' ----

test('spad13: "Every other airplane\'s tests pass untouched: no shared file changed": no file another airplane reads is this airplane\'s, and none of theirs is its', () => {
  const shared = ['aircraft/simple/aero.xml', 'aircraft/simple/controls.xml'];
  const own = A.files.filter((path) => !shared.includes(path));
  assert.deepEqual(A.files.filter((path) => shared.includes(path)), shared, 'it flies on the shared physics and control run, as they are');
  assert.ok(own.every((path) => path.startsWith('aircraft/spad13/')), 'its other files are in its own folder');
  for (const other of OTHERS) assert.ok(!other.files.some((path) => own.includes(path)), `${other.model} reads none of them`);
  // The shared files are the ones of the commit before this pull request. A pull request that changes one on purpose changes its line.
  const sha = (path) => createHash('sha256').update(readFileSync(join(REPO, path))).digest('hex');
  assert.equal(sha(shared[0]), '27cd4b88719591d03737136fda8d18078763b91bf604bff0af6b515ae1583d7a', 'aircraft/simple/aero.xml is unchanged');
  assert.equal(sha(shared[1]), 'be7fa38124ec1cf25a74ae09bcb75fe4b5c22516d23af60767e8dfabc1efcf02', 'aircraft/simple/controls.xml is unchanged');
  report.line(`spad13: its own files are ${own.join(', ')}; the other five read none of them, and the shared physics and control run are unchanged (SHA-256 ${sha(shared[0]).slice(0, 8)}… and ${sha(shared[1]).slice(0, 8)}…)`);
});

// ---- 7. The tape ----

/** Two minutes from the runway: full throttle with the phone level until it flies off, a climb, a level turn with some rudder, then idle. */
function twoMinutes(m) {
  const flight = Flight.start(m, A, { record: true }), level = P.levelPilot(1500), seen = { controls: new Set(), highest: 0, off: null, touched: new Set() };
  let levelling = false;
  P.fly(flight, 120, (r, t) => {
    levelling ||= r.ft > 1200;
    const turning = t > 60 && t < 85, slowing = t > 95;
    const c = { throttle: slowing ? 0 : levelling ? 0.7 : 1, rudder: turning ? 0.2 : 0, pitch: r.onWheels ? 0 : levelling ? level(r) : P.clamp(0.08 * (10 - r.pitch) - 0.03 * r.pitchRate, -1, 1), roll: r.onWheels ? 0 : P.bankTo(r, turning ? 45 : 0) };
    if (!r.onWheels && seen.off === null) seen.off = r.kt;
    for (const name of r.touching) if (!/wheel/.test(name)) seen.touched.add(name);
    for (const [name, value] of Object.entries(c)) if (value !== flight.controls[name]) seen.controls.add(name);
    seen.highest = Math.max(seen.highest, r.ft);
    return c;
  });
  const end = P.seen(flight), tape = flight.tape();
  flight.dispose();
  return { tape, end, ...seen };
}

test('spad13: a two-minute tape replays in native JSBSim by milestone 1\'s lines, from its nose-up start', async () => {
  const flown = {};
  for (const variant of VARIANTS) flown[variant] = twoMinutes(await module(variant));
  const { tape, end, controls, highest, off, touched } = flown.weh;
  assert.equal(tape.steps, Math.round((SETTLE_SECONDS + 120) / DT));
  assert.equal(tape.own, true, 'the tape says the aircraft is FSG\'s own');
  assert.deepEqual(tape.stepping, A.stepping, 'and carries its stepping');
  assert.deepEqual(tape.sets.find(([name]) => name === 'ic/theta-deg'), ['ic/theta-deg', A.standingPitchDeg], 'and its nose-up start');
  assert.deepEqual([...controls].sort(), ['pitch', 'roll', 'rudder', 'throttle'], 'every control it has was moved');
  assert.ok(off > 60 && highest > 1000 && touched.size === 0, `it took off and climbed, and nothing but its skid and wheels touched (off at ${off} kt, up to ${highest} ft, touched ${[...touched].join(', ')})`);
  report.line(`spad13: a ${tape.steps}-step tape (${SETTLE_SECONDS} s settling, then two minutes: full throttle with the phone level, off at ${f0(off)} kt (the takeoff is tests/spad13-ground.test.js's), up to ${f0(highest)} ft, a 45 degree banked turn with some rudder, then idle; it ends at ${f0(end.kt)} kt and ${f0(end.ft)} ft), ${tape.ins.length} inputs a step, ${tape.sets.length} values in the start`);
  assert.ok(bitEqual(flown.weh.tape.states, flown.jseh.tape.states).equal, 'both builds recorded the same two minutes');

  // Matching native, by milestone 1's lines, as the other airplanes' tapes are judged.
  const { native, ensemble } = flyNative(tape, 'simple-spad13-two-minutes');
  const last = native.rows - 1, numberAt = (name) => native.data[last * native.columns.length + native.columns.indexOf(name)];
  assert.ok(Math.abs(numberAt('velocities/vc-kts') - end.kt) < 1, `native JSBSim flew the same flight: it ends at ${numberAt('velocities/vc-kts')} kt`);
  for (const variant of VARIANTS) {
    const wasm = flyWasm(await module(variant), tape, `simple-spad13-${variant}-judged`, JUDGED, { stepByStep: true });
    const whole = classB(native, wasm, ensemble);
    say(`${variant} against native, the whole two minutes: ${whole.refused ? `REFUSED: ${whole.refused}` : whole.pass ? 'pass' : 'FAIL'} (${whole.rowsJudged} rows)`);
    for (const c of whole.columns) say(`  ${c.column}: largest difference ${fmt(c.maxAbs)}; allowed ${fmt(c.allowed)} (line ${fmt(c.cap)}, native's own spread ${fmt(c.spread)})`);
    assert.ok(whole.pass, `${variant}: the whole-flight line`);
    const rows = Math.round(1 / DT) + 1;
    const first = classN(headTrace(native, rows), headTrace(wasm, rows), ensemble.map((member) => headTrace(member, rows)), { tolerance: classA });
    say(`${variant} against native, first second: ${describeN(first)}`);
    assert.ok(first.pass, `${variant}: the first-second line`);
  }
});

test('spad13: every book number names its source and where in it', () => {
  const entries = Object.entries(BOOK);
  assert.equal(entries.length, 29);
  for (const [name, ref] of entries) {
    assert.deepEqual(Object.keys(ref).sort(), ['source', 'unit', 'value', 'where'], `${name} is a value, a unit, a source and where`);
    assert.ok([ref.value].flat(2).every((x) => typeof x === 'number' && Number.isFinite(x)), `${name}: a number`);
    assert.ok(typeof ref.unit === 'string' && ref.unit.trim().length > 0, `${name}: its unit`);
    for (const key of ['source', 'where']) assert.ok(typeof ref[key] === 'string' && ref[key].trim().length > 5, `${name}: its ${key}`);
    assert.match(ref.source, /^(docs\/milestones\/10-data\.md|docs\/milestones\/10\.md)$/, `${name}: a source we have read`);
  }
  console.log(`  ${entries.length} book numbers, each with its source and where`);
});
