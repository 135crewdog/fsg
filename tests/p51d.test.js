// The P-51D Mustang (aircraft/p51d/, src/sim/aircraft/p51d.js) on the shared simple physics and control run
// (aircraft/simple/): its checkride in the air, headless. Milestone 5, pull request 3 (docs/milestones/5.md,
// "PR 3. The P-51D's file, in the air, headless"). The "done" lines were written in the plan before any of this
// was built; each test that holds one is named for it, in the plan's words, and asserts what the line says. The
// test pilots are the F-4C's (tests/checkride/simple-pilot.js, tilt-pilot.js); the book's figures are
// tests/checkride/p51d-book.js. Not here: the ground (the copilot's feet, pull request 4; the brakes, pull
// request 5), the picture (6) and the app (7).
//
// How each line is read, where the plan's words leave a choice. Written before this file's first run, after
// the throwaway flights the plan asks for first (their results are in docs/milestones/5.md, "As built"):
//   "the tailwheel carrying 10% to 20% of the weight"   its spring's load (how far it is pressed in, times its
//                     stiffness) as a share of the three wheels' loads, standing still after the start.
//   "moves under 1 ft in 10 s"   over the ground, in the 10 s after the start has settled, idling, brakes on.
//   "Stall, idle, a knot a second"   slowing a knot a second with the nose, descending as it must (at idle no
//                     airplane holds its height and loses only a knot a second: the F-4C's finding, #58). The
//                     speed at the moment the angle of attack first passes the file's stall angle. Holding its
//                     height instead is printed beside it.
//   "full back tilt held stalls it; let go, it is flying again within 2 s"   the F-4C's power-off stall: slowed
//                     so to full back tilt, held 5 s, stalled at the end of them; then the stick let go: the
//                     moment it came back below the stall angle to stay for 2 s is within 2 s of letting go, and
//                     it is upright then. Clean, and with gear and full flaps: both.
//   "at sea level"    level at 500 ft over the sea, as the F-4C's top speed is flown.
//   "380 true at 25,000 ft"   the Mach number there times the standard atmosphere's speed of sound.
//   "The climb is reported"   the steady climb at full throttle through 1,000 to 3,000 ft at three speeds; the
//                     best is printed beside the book's. No pass or fail.
//   "8 g, never over 8.5"   from level flight at 5,000 ft, full throttle, wings level, full back tilt for 4 s:
//                     the most g and the g held from 1 to 2 s in are each within 10% of 8, and the most is not
//                     over 8.5.
//   "at 150 knots it stalls instead"   the same pull from 150 knots stalls, and never reaches 8 g.
//   "a full-back level turn"   full throttle, from 5,000 ft, level within 500 ft all the way round; the speed at
//                     the moment the heading has changed 180 degrees.
//   "a loop entered at 260 knots"   the tilt that gives 4 g at 260 knots (held from 1 to 2 s in), held without
//                     easing, full throttle, from 5,000 ft. Over the top is the F-4C's: the nose passes straight
//                     up and comes on down to wings-level inverted, never stalled, never slower than the clean
//                     stall speed. "Entered at 150 it does not": that tilt, a quarter, a half and full back
//                     tilt held from 150 knots, none gets over the top.
//   "Roll: full tilt at 260 knots"   the steady roll rate from level flight at 2,000 ft. (NACA's chart is at
//                     10,000 ft and by indicated speed; the roll there is printed.)
//   "phone level holds"   started level and steady at that speed in that configuration by JSBSim's own trim at
//                     2,000 ft, the stick let go to neutral and the throttle left where level flight had it,
//                     three minutes: every speed of the last 30 s is within 5 knots. "140 at 1/2" is with the
//                     gear up (gear down is printed); "105 with gear and Full" is level, not down a final (the
//                     final is printed).
//   "level at 300 knots from the clean setting"   at 2,000 ft, by the level pilot's hands through the tilt, on
//                     Advanced Trim: the tilt held is under 4 degrees at some moment within 15 s, and at 15 s.
//                     The same by each of the model pilot's wandering hands is printed.
//   "by himself he never trims nose-up below 105 knots clean or 100 with flaps"   judged as the F-4C's is
//                     (tests/f4c-copilot-trim.test.js, "the slowest trim speed"), at every step of every
//                     flight this file flies on Advanced Trim: where his trim moved nose-up by itself, the
//                     wing was asked for no more lift than level flight at that speed takes, and the speed the
//                     phone level would then hold is not below it. Three stalls are flown for it, at idle with
//                     the height held: clean, at 1/2 and at Full. The airspeed at his last nose-up step is
//                     printed, and is within a knot of the line (the throwaway flights read 0.2 to 0.3 knots
//                     under: slowing at idle the wing is at a hair less than level flight's angle).
//   "Flaps, Advanced Trim, level at 140 knots, 1/2 to Full with the phone still"   at 3,000 ft with the gear up,
//                     trimmed for 140 knots at 1/2 with the Trim button (the phone level then holds it: shown);
//                     Full selected, the stick left at neutral, the wings held level, the throttle left.
//   "the nose drops 2 to 5 degrees in 3 s"   the pitch angle 3 s after Full is selected, less the pitch angle then.
//                     The flaps travel 1/2 to Full in 4 s, so at 3 s they are still going down.
//   "holding height takes 2 to 5 degrees of back tilt"   the back tilt, from that 1/2 trim, that puts the
//                     elevator where level flight at 140 knots with the flaps Full has it. Measured so, at
//                     once, because held for long the copilot takes it off (that is his job).
//   "The F-4C's circuit tapes the same to the last digit"   as before this pull request: against the circuit
//                     flown on scratch copies of controls.xml and f4c.xml with the control run's fixed 28
//                     knots back and the F-4C's declaration out. Bit for bit.
//   "`J79.xml` is unchanged"   its bytes are those of the commit before (114d25f), by their SHA-256, and the
//                     tool would write them again.
//
// Every measured number is printed beside its reference and kept in jsbsim/build/results/checkride-p51d.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { LIST } from '../src/sim/aircraft/list.js';
import { P51D } from '../src/sim/aircraft/p51d.js';
import { assistWrites } from '../src/sim/assists.js';
import { DT, Flight, SETTLE_SECONDS } from '../src/sim/game.js';
import { FT } from '../src/sim/world.js';
import { bitEqual, classA, classB, classN, describeN, fmt } from '../jsbsim/tests/lib/compare.js';
import { Report } from '../jsbsim/tests/lib/harness.js';
import { VARIANTS, loadVariant } from '../jsbsim/tests/lib/node.js';
import { headTrace, runNative } from '../jsbsim/tests/lib/scenario.js';
import * as THRUST from '../tools/simple-thrust.mjs';
import { flyCircuit } from './checkride/circuit.js';
import { REPO, bytesOf, moduleWith, mount, rootWith } from './checkride/files.js';
import * as BOOK from './checkride/p51d-book.js';
import * as P from './checkride/simple-pilot.js';
import { JUDGED, flyNative, flyWasm } from './checkride/tape.js';
import { PILOT, leanFor, pitchStickHeld, throughTheTilt, tiltForPitchStick, wander, wantedFor } from './checkride/tilt-pilot.js';

const A = P51D;
const { WEIGHT, STATIC_THRUST, ENGINE_RPM, IDLE_RPM, REDUCTION_GEAR, JSBSIM_CG, JSBSIM_MAIN_WHEEL, JSBSIM_TAIL_WHEEL, STALL_CLEAN, STALL_LANDING, HANDBOOK_STALL_CLEAN, HANDBOOK_STALL_LANDING,
  TOP_SPEED_LOW, TOP_SPEED_HIGH, LOFTIN_TOP_SPEED, CLIMB, HANDBOOK_CLIMB, G_LIMIT, G_LIMIT_PUSH, ROLL_RATE, NACA_ROLL_RATE, STALL_WARNING, TRIM_SPEEDS, APPROACH_SPEEDS, STANDING_NOSE_UP, STANDING_TAIL_SHARE, WITHIN } = BOOK;
const DEG = 180 / Math.PI, MPH = 0.868976;
const cite = (ref) => `${Array.isArray(ref.value) ? `[${ref.value.join(', ')}]` : ref.value} ${ref.unit} (${ref.source}, ${ref.where})`;
const within = (x, ref, share = WITHIN.value) => Math.abs(x / ref - 1) <= share;
const band = (ref, share = WITHIN.value) => `${(ref * (1 - share)).toFixed(ref < 10 ? 2 : 1)} to ${(ref * (1 + share)).toFixed(ref < 10 ? 2 : 1)}`;
const show = (digits) => (x) => (x === null || x === undefined ? 'never' : x.toFixed(digits));
const f0 = show(0), f1 = show(1), f2 = show(2), f3 = show(3), f4 = show(4);
const least = (rows, f) => Math.min(...rows.map(f)), most = (rows, f) => Math.max(...rows.map(f)), mean = (rows, f) => rows.reduce((sum, r) => sum + f(r), 0) / rows.length;
const span = (rows, f, as = f1) => `${as(least(rows, f))} to ${as(most(rows, f))}`;
const back = (deg) => `${f2(Math.abs(deg))} degrees ${deg < 0 ? 'forward' : 'back'}`;
const file = bytesOf(A, A.files[0]).toString();
const declared = (name) => Number(file.match(new RegExp(`<property value="([^"]+)"> ${name} </property>`))[1]);

const report = new Report('checkride-p51d');
test.after(() => report.save());
const say = (line) => report.line(`  ${line}`);

const loaded = {};
const module = (variant = 'weh') => (loaded[variant] ??= moduleWith(A, variant));

/** Runs a flight for some seconds, calling `each(t)` before every step. */
function run(flight, seconds, each) {
  for (let k = 0; k < Math.round(seconds / DT); k++) {
    if (each) each(k * DT);
    assert.equal(flight.step(1), 0, 'JSBSim stepped');
  }
}

// ---- 1. It is what its files say ----

test('p51d: "`Merlin.xml` is the tool\'s output character for character" and "`J79.xml` is unchanged"; standing still at sea level the propeller gives 4,500 lb at full throttle within 2% and 3% of it at idle; the thrust does not pitch the nose; the propeller\'s shown speed', async () => {
  for (const [path, { rule, machs, says }] of Object.entries(THRUST.ENGINES)) assert.equal(THRUST.inFile(path).tables, THRUST.asXml(THRUST.thrustTables(rule, machs), says), `node tools/simple-thrust.mjs --write would change nothing in ${path}`);
  assert.deepEqual(Object.keys(THRUST.ENGINES), [F4C.files[1], A.files[1]], 'the tool writes the J79 and the Merlin, and nothing else');
  // The J79's file is the one of the commit before this pull request (114d25f). A pull request that changes the F-4C's engine on purpose changes this line.
  const j79 = createHash('sha256').update(readFileSync(join(REPO, F4C.files[1]))).digest('hex');
  assert.equal(j79, 'b70b413c6ef516043a6f70d83d99aab9bb592134fc7677e8133299935c56b7b9', 'J79.xml is unchanged');
  // The propeller's rule at places a pilot can check by hand: standing still it gives all of its static thrust; moving, its power's worth.
  const rule = THRUST.propeller(THRUST.MERLIN), { horsepower, efficiency, staticLb, fullToFt, idle } = THRUST.MERLIN;
  assert.deepEqual([rule(0, 0).mil, rule(0, 0).idle], [1, idle], 'standing still at sea level: 1, and the idle share');
  // Moving: the thrust times the true airspeed is the power times the propeller's efficiency, all of it up to the critical height and less above, as the air thins.
  const fast = 0.5, powerAt = (feet) => rule(fast, feet).mil * staticLb * fast * THRUST.speedOfSoundFps(feet) / (efficiency * horsepower * 550);
  assert.ok(Math.abs(powerAt(0) - 1) < 1e-12 && Math.abs(powerAt(fullToFt) - 1) < 1e-12, `at Mach ${fast} the thrust is the power's worth, at sea level and at the critical height (${rule(fast, 0).mil * staticLb} lb at sea level)`);
  assert.ok(Math.abs(powerAt(30000) - THRUST.densityRatio(30000) / THRUST.densityRatio(fullToFt)) < 1e-12, 'and above it the power falls with the air\'s density');
  assert.ok(Math.abs(THRUST.speedOfSoundFps(0) - 1116.45) < 0.01 && Math.abs(THRUST.speedOfSoundFps(25000) / 1.6878 - 602.0) < 0.5, `the standard atmosphere's speed of sound: ${THRUST.speedOfSoundFps(25000) / 1.6878} kt at 25,000 ft`);
  assert.deepEqual([horsepower, fullToFt, staticLb], [BOOK.POWER.value, BOOK.CRITICAL_HEIGHT.value, STATIC_THRUST.value], 'the tool\'s Merlin is the book\'s');

  const flight = Flight.start(await module(), A, { sets: [['forces/hold-down', 1]] });
  const thrust = () => flight.get('propulsion/engine[0]/thrust-lbs'), rpm = () => flight.get(A.propellerRpm), seen = [];
  for (const [what, throttle, lb] of [['idle', 0, idle * staticLb], ['full throttle', 1, staticLb]]) {
    flight.fly({ throttle });
    run(flight, 12);
    assert.ok(flight.value('velocities/vg-fps') < 0.001, 'held down: standing still');
    assert.ok(Math.abs(thrust() / lb - 1) <= 0.02, `at ${what}: ${thrust()} lb`);
    assert.ok(Math.abs(flight.get('moments/m-prop-lbsft')) < 1 && Math.abs(flight.get('forces/fbz-prop-lbs')) < 1e-6, `at ${what} the thrust is along the body's axis at the centre of gravity's height: no pitching moment`);
    seen.push(`${what} ${f0(thrust())} lb, the propeller shown at ${f0(rpm())} rpm`);
    // The picture's propeller: the engine's speed over the reduction gear, 650 to 700 rpm at idle and 3,000 at full power.
    const engine = rpm() * REDUCTION_GEAR.value;
    if (throttle) assert.ok(Math.abs(engine / ENGINE_RPM.value - 1) < 0.01, `the engine at ${engine} rpm at full throttle`);
    else assert.ok(engine >= IDLE_RPM.value[0] - 5 && engine <= IDLE_RPM.value[1] + 5, `the engine at ${engine} rpm at idle`);
  }
  report.line(`p51d: the Merlin's tables are the tool's (the propeller's rule: ${horsepower} hp at ${efficiency * 100}% over the true airspeed, never more than ${staticLb} lb, held to ${fullToFt} ft); the J79's file is unchanged (SHA-256 ${j79.slice(0, 12)}...)`);
  say(`standing still at sea level: ${seen.join('; ')} (${cite(STATIC_THRUST)}; within 2%; the engine: ${cite(ENGINE_RPM)}, ${cite(IDLE_RPM)}, ${cite(REDUCTION_GEAR)}); the thrust pitches the nose with 0 lb-ft`);
  flight.dispose();
});

test('p51d: the settings name its contact points, the tailwheel first and the only wheel that steers; the copilot holds the pitch trim at zero; it is not yet in the app\'s list', async () => {
  const flight = Flight.start(await module(), A);
  assert.equal(flight.get('gear/num-units'), A.contacts.length);
  const contacts = [...file.matchAll(/<contact type="(BOGEY|STRUCTURE)" name="([A-Z_]+)">([^]*?)<\/contact>/g)].map(([, type, name, body]) => ({ type, name, steer: Number(body.match(/<max_steer unit="DEG"> (\S+) <\/max_steer>/)?.[1] ?? 0), brake: body.match(/<brake_group> (\S+) <\/brake_group>/)?.[1] ?? null }));
  assert.deepEqual(contacts.map((c) => c.name), ['TAIL_WHEEL', 'LEFT_MAIN_WHEEL', 'RIGHT_MAIN_WHEEL', 'PROPELLER', 'NOSE', 'BELLY', 'RADIATOR_SCOOP', 'LEFT_WINGTIP', 'RIGHT_WINGTIP', 'TAIL_UNDERSIDE', 'FIN_TOP', 'CANOPY'], 'the file\'s contact points, in order');
  assert.deepEqual(A.contacts, ['tail wheel', 'left main wheel', 'right main wheel', 'propeller', 'nose', 'belly', 'radiator scoop', 'left wingtip', 'right wingtip', 'tail underside', 'top of the fin', 'canopy'], 'and the settings\' names for them');
  // The game reads the steering as the first wheel's (fcs/steer-pos-deg): so the steered wheel, the tailwheel, is first.
  assert.deepEqual(contacts.map((c) => c.steer !== 0), [true, ...contacts.slice(1).map(() => false)], 'the tailwheel is first, and the only wheel that steers');
  assert.ok(contacts[0].steer < 0, 'a tailwheel turns the other way from a nosewheel for the same turn');
  assert.deepEqual(contacts.slice(0, 3).map((c) => c.brake), ['NONE', 'LEFT', 'RIGHT'], 'brakes on the main wheels only');
  assert.deepEqual(contacts.map((c) => c.type), ['BOGEY', 'BOGEY', 'BOGEY', ...contacts.slice(3).map(() => 'STRUCTURE')]);
  // The copilot, as the F-4C's: he writes the rudder, and holds the pitch trim at zero.
  assert.deepEqual(assistWrites(A.assists), ['fcs/pitch-trim-cmd-norm', 'fcs/rudder-cmd-norm']);
  assert.deepEqual(A.assists.trim.sets, [['fcs/pitch-trim-cmd-norm', 0]]);
  assert.deepEqual(Object.keys(A.controls), Object.keys(F4C.controls), 'the game\'s nine controls, as the F-4C has them');
  assert.deepEqual([A.controls.speedbrake.to, A.controls.trim.to, A.controls.throttle.to.length], [[], [], 1], 'no speedbrakes; the Trim button drives no command; one throttle');
  assert.deepEqual(A.stepping, F4C.stepping, 'stepped as the F-4C is');
  run(flight, 1);
  assert.equal(flight.get('fcs/pitch-trim-cmd-norm'), 0);
  // The buffet band is this airplane's own stall: full at the angle the file's numbers give, and beginning 3 knots above the stall speed.
  const angle = flight.get('simple/stall-angle-rad') * DEG, corner = flight.get('simple/corner-speed-kt');
  assert.ok(Math.abs(A.buffet.fullDeg - angle) < 0.05, `the buffet is full at the stall angle, ${angle}`);
  assert.ok(Math.abs(A.buffet.onsetDeg - angle * (STALL_CLEAN.value / (STALL_CLEAN.value + 3)) ** 2) < 0.1, 'and begins 3 knots above the stall');
  assert.ok(Math.abs(corner - STALL_CLEAN.value * Math.sqrt(G_LIMIT.value)) < 0.01);
  assert.equal(A.limits.g, G_LIMIT.value);
  assert.ok(Math.abs(A.limits.knots - BOOK.AIRSPEED_LIMIT.value * MPH) < 2, 'the airspeed limit is the handbook\'s 505 mph');
  // Flown headless until it has its picture (pull requests 6 and 7).
  assert.ok(!LIST.some(({ aircraft }) => aircraft === A || aircraft.model === A.model), 'not yet in the app\'s list');
  report.line(`p51d: ${contacts.length} contact points, the tailwheel first (it steers ${Math.abs(contacts[0].steer)} degrees either way); the stall angle is ${f2(angle)} degrees, the trim angle ${f2(flight.get('simple/trim-angle-rad') * DEG)}, corner speed ${f0(corner)} kt; the buffet from ${A.buffet.onsetDeg} degrees (${cite(STALL_WARNING)}); ${[...file.matchAll(/<property value="[^"]*"> simple\//g)].length} numbers in the file`);
  flight.dispose();
});

test('p51d: every number the shared physics asks for is declared once in the airplane\'s file, each with a comment, and nothing else is; the F-4C declares its steering speed as the 28 knots the control run had', () => {
  const aero = bytesOf(A, 'aircraft/simple/aero.xml').toString(), controls = bytesOf(A, 'aircraft/simple/controls.xml').toString();
  const listed = [...aero.slice(aero.indexOf('THE NUMBERS AN AIRPLANE\'S FILE DECLARES'), aero.indexOf('What this file gives back')).matchAll(/simple\/([a-z0-9-]+)/g)].map((m) => m[1]);
  const names = [...file.matchAll(/<property value="[^"]*"> simple\/([a-z0-9-]+) <\/property>/g)].map((m) => m[1]);
  assert.deepEqual([...names].sort(), [...new Set(listed)].sort(), 'the file declares exactly the numbers aero.xml lists');
  assert.equal(new Set(names).size, names.length, 'each once');
  const read = new Set([...(aero + controls).replace(/<!--[^]*?-->/g, '').matchAll(/<(?:property|input)>\s*simple\/([a-z0-9-]+)\s*<\/(?:property|input)>/g)].map((m) => m[1]));
  for (const name of names) assert.ok(read.has(name), `simple/${name} is used`);
  // The copilot's numbers, as the F-4C's file has them, and the ones the settings name.
  const copilot = [...file.matchAll(/<property value="[^"]*"> (copilot\/[a-z0-9-]+) <\/property>/g)].map((m) => m[1]);
  assert.deepEqual(copilot.sort(), [A.assists.copilotTrim.takeoff.knots, A.assists.copilotTrim.takeoff.flaps, ...A.assists.copilotTrim.slowest.map(([, name]) => name)].sort());
  assert.equal(declared('copilot/takeoff-trim-kt'), declared('simple/trim-speed-half-flaps-kt'), 'takeoff trim is the trim Simple Trim holds at 1/2 flaps');
  assert.equal(declared('copilot/takeoff-trim-flaps-norm'), A.flaps.settings[A.flaps.takeoff].at, 'at the takeoff setting');
  assert.deepEqual(A.assists.copilotTrim.slowest.map(([, name]) => declared(name)), APPROACH_SPEEDS.value, `the slowest trim speeds are the approach speeds: ${cite(APPROACH_SPEEDS)}`);
  assert.deepEqual([declared('simple/stall-clean-kt'), declared('simple/stall-landing-kt'), declared('simple/g-limit'), declared('simple/g-limit-push'), declared('simple/roll-rate-dps'), declared('simple/drag-clean')],
    [STALL_CLEAN.value, STALL_LANDING.value, G_LIMIT.value, G_LIMIT_PUSH.value, ROLL_RATE.value, BOOK.DRAG_CLEAN.value], 'the headline numbers are the book\'s and the plan\'s');
  assert.equal(declared('simple/trim-speed-kt'), TRIM_SPEEDS.value[0]);
  // A comment stands before every number (or before the group it is the next of).
  const numbers = file.slice(file.indexOf('<system name="numbers">'), file.indexOf('</system>'));
  assert.ok([...numbers.matchAll(/<!--/g)].length >= 30, 'the numbers carry their comments');
  // The steered wheel's fade, the control run's fixed 28 knots until this pull request: each airplane's own number now.
  assert.ok(!controls.replace(/<!--[^]*?-->/g, '').includes('<value> 28 </value>'), 'the control run has no 28 knots of its own');
  const f4c = bytesOf(F4C, F4C.files[0]).toString();
  assert.equal(Number(f4c.match(/<property value="([^"]+)"> simple\/steer-fade-kt <\/property>/)[1]), 28, 'the F-4C\'s is the 28 knots it always had');
  // The wheels are JSBSim's own P-51D's, moved by its centre of gravity (until the model's are measured, pull request 6); and the book has JSBSim's as its file does.
  const theirs = readFileSync(join(REPO, 'jsbsim/jsbsim-data/aircraft/p51d/p51d.xml'), 'utf8');
  const placeIn = (text, re) => { const body = text.match(re)[1]; return ['x', 'y', 'z'].map((axis) => Number(body.match(new RegExp(`<${axis}>\\s*(\\S+)\\s*</${axis}>`))[1])); };
  assert.deepEqual(placeIn(theirs, /<location name="CG" unit="IN">([^]*?)<\/location>/), JSBSIM_CG.value);
  assert.deepEqual(placeIn(theirs, /<contact type="BOGEY" name="RIGHT_MLG">([^]*?)<\/location>/), JSBSIM_MAIN_WHEEL.value);
  assert.deepEqual(placeIn(theirs, /<contact type="BOGEY" name="TAIL_LG">([^]*?)<\/location>/), JSBSIM_TAIL_WHEEL.value);
  const moved = (ref) => ref.value.map((inches, i) => inches - JSBSIM_CG.value[i]);
  assert.deepEqual(placeIn(file, /<contact type="BOGEY" name="RIGHT_MAIN_WHEEL">([^]*?)<\/location>/), moved(JSBSIM_MAIN_WHEEL));
  assert.deepEqual(placeIn(file, /<contact type="BOGEY" name="LEFT_MAIN_WHEEL">([^]*?)<\/location>/), moved(JSBSIM_MAIN_WHEEL).map((inches, i) => (i === 1 ? -inches : inches)));
  assert.deepEqual(placeIn(file, /<contact type="BOGEY" name="TAIL_WHEEL">([^]*?)<\/location>/), moved(JSBSIM_TAIL_WHEEL));
});

// ---- 2. It loads, and stands ----

/** Each wheel's spring load, lb: how far it is pressed in times its stiffness (the file's), tailwheel first. */
const SPRINGS = [...file.matchAll(/<contact type="BOGEY"[^]*?<spring_coeff unit="LBS\/FT"> (\S+) <\/spring_coeff>/g)].map((m) => Number(m[1]));
const loads = (flight) => SPRINGS.map((spring, k) => spring * flight.get(`gear/unit[${k}]/compression-ft`));

for (const variant of VARIANTS) {
  test(`${variant}, p51d: it loads from its listed files and not without any one of them; "It stands at the start on three wheels and nothing else, nose 11° to 13° up, the tailwheel carrying 10% to 20% of the weight, and moves under 1 ft in 10 s."`, async () => {
    assert.ok(A.own && A.files.every((path) => path.startsWith('aircraft/p51d/') || path.startsWith('aircraft/simple/')), 'its files are FSG\'s own');
    const m = await moduleWith(A, variant), flight = Flight.start(m, A);
    for (const missing of A.files) {
      const without = await moduleWith(A, variant, A.files.filter((path) => path !== missing));
      assert.throws(() => Flight.start(without, A, { settleSeconds: 0 }), (error) => error instanceof Error && error.message.length > 0, `it loaded without ${missing}`);
    }
    const weight = flight.get('inertia/weight-lbs'), cg = ['x', 'y', 'z'].map((axis) => flight.get(`inertia/cg-${axis}-in`));
    report.line(`p51d, ${variant}: loads from ${A.files.join(', ')}; not without any one of them`);
    say(`${variant}: weight ${weight} lb (${cite(WEIGHT)}; within 5); centre of gravity as loaded ${cg.join(', ')} in from the file's origin (within 0.1)`);
    assert.ok(Math.abs(weight - WEIGHT.value) <= 5);
    assert.ok(cg.every((inches) => Math.abs(inches) <= 0.1));
    // Standing, as the game parks it.
    assert.ok(Math.abs(flight.fdm.simTime - SETTLE_SECONDS) < 1e-9, 'settled');
    const at = flight.where(), pitch = flight.get('attitude/theta-deg'), standing = P.seen(flight);
    assert.ok(Math.abs(at.aboveGroundFt - A.standingFt) < 0.01, `its centre of gravity stands ${at.aboveGroundFt} ft up; the settings say ${A.standingFt}`);
    assert.ok(Math.abs(pitch - A.standingPitchDeg) < 0.05, `it stands ${pitch} degrees nose up; the settings say ${A.standingPitchDeg}`);
    assert.deepEqual(standing.touching, A.contacts.slice(0, 3), 'on three wheels and nothing else');
    assert.ok(pitch >= STANDING_NOSE_UP.value[0] && pitch <= STANDING_NOSE_UP.value[1], `nose ${pitch} degrees up`);
    const lb = loads(flight), share = lb[0] / (lb[0] + lb[1] + lb[2]);
    assert.ok(share >= STANDING_TAIL_SHARE.value[0] && share <= STANDING_TAIL_SHARE.value[1], `the tailwheel carries ${share} of the weight`);
    assert.ok(Math.abs(lb[1] - lb[2]) < 5, 'the main wheels share alike');
    assert.equal(flight.get('fcs/flap-pos-norm'), 0.5, 'parked at 1/2 flaps');
    assert.equal(flight.controls.brake, true, 'brakes on');
    const ten = P.fly(flight, 10), then = flight.where(), movedFt = Math.hypot(then.north - at.north, then.east - at.east) / FT;
    assert.ok(movedFt < 1, `it moved ${movedFt} ft in 10 s`);
    assert.ok(ten.every((r) => r.touching.length === 3 && r.touching.every((name) => /wheel/.test(name))), 'still on three wheels and nothing else');
    say(`${variant}: it stands with its centre of gravity ${f4(at.aboveGroundFt)} ft up, ${f3(pitch)} degrees nose up (the line: ${STANDING_NOSE_UP.value.join(' to ')}), on ${standing.touching.join(', ')} and nothing else; the springs carry ${lb.map(f0).join(', ')} lb, the tailwheel ${f1(share * 100)}% (the line: 10% to 20%); idling at ${f0(flight.get('propulsion/engine[0]/thrust-lbs'))} lb with the brakes on it moved ${f3(movedFt)} ft in 10 s (the line: under 1)`);
    flight.dispose();

    // "A start at the standing nose-up angle for an airplane whose settings ask for it": it begins as it stands,
    // and does not drop onto its tailwheel; an airplane that does not ask starts level, as before.
    const raw = Flight.start(m, A, { settleSeconds: 0 }), first = P.seen(raw);
    assert.deepEqual(raw.startSets.find(([name]) => name === 'ic/theta-deg'), ['ic/theta-deg', A.standingPitchDeg], 'the start has the standing angle');
    assert.ok(Math.abs(first.pitch - A.standingPitchDeg) < 1e-6, `it begins ${first.pitch} degrees nose up`);
    const settling = P.fly(raw, SETTLE_SECONDS);
    assert.ok(settling.every((r) => r.touching.every((name) => /wheel/.test(name))), 'nothing but wheels touches as it settles');
    say(`${variant}: started at ${A.standingPitchDeg} degrees nose up, before any settling: over the ${SETTLE_SECONDS} s it settles the nose is ${span(settling, (r) => r.pitch, f2)} degrees up and its centre of gravity ${span(settling, (r) => r.agl, f3)} ft; sinking ${f0(most(settling, (r) => -r.fpm))} ft/min at the most; nothing but wheels touches`);
    assert.ok(most(settling, (r) => Math.abs(r.pitch - A.standingPitchDeg)) < 1, 'it does not drop onto its tailwheel');
    raw.dispose();
    if (variant === VARIANTS[0]) {
      const f4c = Flight.start(await moduleWith(F4C, variant), F4C, { settleSeconds: 0 });
      assert.ok(!f4c.startSets.some(([name]) => name === 'ic/theta-deg'), 'the F-4C does not ask: its start has no angle, as before');
      f4c.dispose();
    }
  });
}

test('p51d: it loads in native JSBSim from its listed files: the shared physics and the shared control run load from the folder beside the airplane\'s', () => {
  // As the F-4C's (tests/f4c.test.js): a folder holding only its listed files, and each one left out but the
  // shared physics, without which native JSBSim v1.3.3 ends the whole process.
  const leftOut = A.files.filter((path) => path !== 'aircraft/simple/aero.xml');
  const cases = [['all', A.files], ...leftOut.map((missing) => [`without ${missing}`, A.files.filter((path) => path !== missing)])];
  const scenarios = cases.map(([, files], i) => ({
    name: `simple-p51d-files-${i}`, root: rootWith(A, `simple-p51d-files-${i}`, files), dt: DT, model: A.model,
    sets: [['ic/h-agl-ft', A.standingFt], ['ic/theta-deg', A.standingPitchDeg], ['propulsion/set-running', -1], ['propulsion/fuel_freeze', 1]],
    outs: ['inertia/weight-lbs', 'inertia/cg-x-in', 'inertia/cg-z-in', 'propulsion/engine[0]/thrust-lbs', 'simple/stall-angle-rad', 'simple/pitch-gearing', 'attitude/theta-deg', A.propellerRpm], outGear: true, steps: 120,
  }));
  const runs = runNative(scenarios, 'simple-p51d-files');
  for (const [i, { meta, trace }] of runs.entries()) {
    say(`native, ${cases[i][0]}: ${meta.stage === 'done' ? `loaded and ran ${meta.stepsDone} steps` : `stopped at "${meta.stage}": ${meta.message.split('\n').find((line) => /Could not open|No filename/.test(line))?.replace(/\S*\/roots\//, '') ?? meta.message.split('\n')[0]}`}`);
    if (i > 0) { assert.ok(!meta.loaded && meta.stage === 'load' && meta.message.length > 0, `native JSBSim loaded it ${cases[i][0]}`); continue; }
    assert.ok(meta.loaded && meta.stage === 'done' && meta.stepsDone === 120, `native JSBSim: ${meta.stage}: ${meta.message}`);
    const last = [...trace.data.subarray((trace.rows - 1) * trace.columns.length)], number = (name) => last[trace.columns.indexOf(name)];
    assert.equal(number('inertia/weight-lbs'), WEIGHT.value, 'the weight reads back');
    assert.ok(Math.abs(number('inertia/cg-x-in')) <= 0.1 && Math.abs(number('inertia/cg-z-in')) <= 0.1, 'the centre of gravity reads back');
    assert.ok(number('propulsion/engine[0]/thrust-lbs') > 50 && number(A.propellerRpm) > 100, 'the engine idling, the propeller turning');
    assert.deepEqual([0, 1, 2].map((k) => number(`gear/unit[${k}]/WOW`)), [1, 1, 1], 'on its wheels');
    assert.ok(Math.abs(number('attitude/theta-deg') - A.standingPitchDeg) < 1, 'nose up, as it stands');
    assert.ok(Math.abs(number('simple/stall-angle-rad') * DEG - A.buffet.fullDeg) < 0.05 && number('simple/pitch-gearing') === 1, 'the shared physics and control run are loaded');
  }
});

// ---- 3. The speeds a pilot flies by ----

const tellStall = (s) => {
  const h = s.held, a = s.after;
  return `the stick reaches full back at ${f1(s.fullBackAt.kt)} kt; held 5 s: ${h.stalledAtTheEnd ? 'stalled' : 'NOT stalled'} at the end (stalled for ${f0(h.stalledShare * 100)}% of it; angle of attack ${f1(h.alpha[0])} to ${f1(h.alpha[1])} degrees, ${f0(h.kt[0])} to ${f0(h.kt[1])} kt, the nose ${f0(h.nose[0])} to ${f0(h.nose[1])} degrees up, ${f0(h.fpm[0])} to ${f0(h.fpm[1])} ft/min, banked ${f0(h.mostBank)} degrees at the most)`
    + (s.sloppy ? `; then full right tilt too: banked ${f0(s.sloppy.end.bank)} degrees after 5 s (${f0(s.sloppy.mostBank)} at most), still ${s.sloppy.stalledAtTheEnd ? 'stalled' : 'NOT stalled'}` : '')
    + `; let go: flying again after ${f2(a.flying)} s, ${a.uprightThen ? 'upright then' : `NOT upright then (flying and upright after ${f2(a.upright)} s)`}; ${f0(a.lostFt)} ft lost to 5 s after that, the nose down to ${f0(a.lowestNose)} degrees`;
};

test('p51d: "Stall, idle, a knot a second: 88 knots clean and 82 with gear and full flaps, each within 10%; full back tilt held stalls it; let go, it is flying again within 2 s."', async () => {
  const m = await module();
  for (const [name, ref, handbook, how] of [['clean', STALL_CLEAN, HANDBOOK_STALL_CLEAN, { fromKt: 130 }], ['with gear and full flaps', STALL_LANDING, HANDBOOK_STALL_LANDING, { fromKt: 120, gear: true, flaps: 1 }]]) {
    const s = P.stallSpeed(m, A, how), level = P.levelStall(m, A, how), held = P.powerOffStall(m, A, how);
    report.line(`p51d: the stall ${name}, idle, slowing a knot a second by the nose from level flight at ${f0(s.fromKt)} kt and 12,000 ft: the angle of attack passes ${f2(s.angle)} degrees at ${f1(s.kt)} kt (${f2(s.g)} g, the nose ${f1(s.pitch)} degrees up, descending ${f0(-s.fpm)} ft/min, slowing ${f2(s.knotsASecond)} kt a second over the last 10 s)`);
    say(`reference ${cite(ref)}; within 10%: ${band(ref.value)}. The handbook: ${cite(handbook)}, which is ${f1(handbook.value * MPH)} kt`);
    say(`holding its height at idle instead it slows ${f1(level.knotsASecond)} kt a second and stalls at ${f1(level.at.kt)} kt with the nose ${f1(level.at.pitch)} degrees up`);
    say(`the power-off stall ${name}, from 15,000 ft: ${tellStall(held)}`);
    assert.ok(s.knotsASecond > 0.7 && s.knotsASecond < 1.3, `slowing a knot a second (${s.knotsASecond})`);
    assert.ok(within(s.kt, ref.value), `${s.kt} kt`);
    assert.ok(held.held.stalledAtTheEnd, 'full back tilt held stalls it');
    assert.ok(held.after.flying !== null && held.after.flying <= 2, `flying again within 2 s (${held.after.flying})`);
    assert.ok(held.after.uprightThen, 'upright as it is flying again');
  }
  const half = P.powerOffStall(m, A, { fromKt: 120, gear: true, flaps: 0.5 });
  say(`reported, with gear and flaps 1/2: ${tellStall(half)}`);
});

/** A steady climb at full throttle held at a speed with the nose, from level flight at 1,000 ft: the climb rate over the last 10 s of 40. */
function climbAt(m, knots) {
  const flight = P.inTheAir(m, A, 1000, knots), nose = P.seen(flight).pitch;
  let trim = flight.trimmed.pitch, lean = 0;
  const rows = P.fly(flight, 40, (r) => {
    const fast = r.kt - knots;
    lean = P.clamp(lean + 0.3 * DT * fast, -30, 30);
    const off = nose + lean + P.clamp(0.8 * fast, -10, 10) - r.pitch;
    trim = P.clamp(trim + 0.03 * DT * off, -1, 1);
    return { throttle: 1, pitch: P.clamp(trim + 0.06 * off - 0.025 * r.pitchRate, -1, 1), roll: P.wingsLevel(r) };
  });
  flight.dispose();
  const last = rows.filter((r) => r.t >= rows.at(-1).t - 10);
  return { knots, fpm: mean(last, (r) => r.fpm), kt: [least(last, (r) => r.kt), most(last, (r) => r.kt)], ft: [last[0].ft, last.at(-1).ft], nose: last.at(-1).pitch };
}

test('p51d: "Top speed, full throttle, level: 325 knots at sea level and 380 true at 25,000 ft, each within 10%. The climb is reported beside 3,200 ft/min."', async () => {
  const m = await module(), high = TOP_SPEED_HIGH.value, feet = 25000;
  const low = P.topSpeed(m, A, { heightFt: 500, knots: 280 }), up = P.topSpeed(m, A, { heightFt: feet, knots: 230, seconds: 600 }), ktas = up.mach * THRUST.speedOfSoundFps(feet) / 1.6878;
  report.line(`p51d: top speed, full throttle, level at 500 ft: ${f1(low.kt)} kt (Mach ${f3(low.mach)}; still changing ${f3(low.knotsASecond)} kt a second after ${f0(low.seconds)} s; height ${f0(low.low)} to ${f0(low.high)} ft). Reference ${cite(TOP_SPEED_LOW)}; within 10%: ${band(TOP_SPEED_LOW.value)}`);
  say(`level at 25,000 ft: ${f1(ktas)} kt true (Mach ${f3(up.mach)}, ${f1(up.kt)} kt calibrated; still changing ${f3(up.knotsASecond)} kt a second after ${f0(up.seconds)} s; height ${f0(up.low)} to ${f0(up.high)} ft). Reference ${cite(TOP_SPEED_HIGH)}; within 10%: ${band(high)}. Beside it: ${cite(LOFTIN_TOP_SPEED)}, which is ${f0(LOFTIN_TOP_SPEED.value * MPH)} kt`);
  for (const [flown, at] of [[low, 500], [up, feet]]) {
    assert.ok(flown.low > at - 200 && flown.high < at + 200, 'level');
    assert.ok(Math.abs(flown.knotsASecond) < 0.1, `it has stopped speeding up (${flown.knotsASecond} kt a second)`);
  }
  assert.ok(within(low.kt, TOP_SPEED_LOW.value), `${low.kt} kt`);
  assert.ok(within(ktas, high), `${ktas} kt true`);
  const climbs = [140, 150, 180].map((knots) => climbAt(m, knots)), best = climbs.reduce((a, b) => (b.fpm > a.fpm ? b : a));
  say(`the climb, reported: full throttle at ${climbs.map((c) => `${c.knots} kt ${f0(c.fpm)} ft/min (through ${f0(c.ft[0])} to ${f0(c.ft[1])} ft, the nose ${f0(c.nose)} degrees up)`).join(', ')}; the best ${f0(best.fpm)} ft/min at ${best.knots} kt. Beside it: ${cite(CLIMB)}; ${cite(HANDBOOK_CLIMB)}. All of the game's throttle is war emergency power, and the propeller's rule gives its best low and slow`);
  assert.ok(climbs.every((c) => Number.isFinite(c.fpm) && c.fpm > 0), 'it climbs');
});

// ---- 4. Common sense on energy ----

test('p51d: "Full back tilt at 280 knots: 8 g, never over 8.5; at 150 knots it stalls instead."', async () => {
  const m = await module(), limit = G_LIMIT.value, at = (knots, stick = 1) => P.pull(m, A, { heightFt: 5000, knots, stick, throttle: 1 });
  const fast = at(280), slow = at(150);
  report.line(`p51d: full back tilt from level flight at 5,000 ft, full throttle, wings level, 4 s:`);
  say(`at 280 kt: ${f2(fast.mostG)} g at most, ${f2(fast.heldG)} g held from 1 to 2 s in, ${fast.stalledAfter === null ? 'never stalled' : `stalled after ${f2(fast.stalledAfter)} s as it slows below corner speed`} (angle of attack ${f1(fast.mostAlpha)} at most, ${f0(fast.ktAfter)} kt after the 4 s); reference ${cite(G_LIMIT)}; within 10%: ${band(limit)}; never over 8.5`);
  say(`at 150 kt: stalled after ${f2(slow.stalledAfter)} s at ${f2(slow.stalledG)} g, the most g before then ${f2(slow.mostGBeforeStall)} and in all ${f2(slow.mostG)}`);
  for (const knots of [200, 250, 300]) { const p = at(knots); say(`reported, at ${knots} kt: ${f2(p.mostG)} g at most, ${f2(p.heldG)} held, ${p.stalledAfter === null ? 'never stalled' : `stalled after ${f2(p.stalledAfter)} s at ${f2(p.stalledG)} g`}`); }
  for (const knots of [150, 280]) { const p = at(knots, -1); say(`reported, full forward tilt at ${knots} kt: ${f2(p.heldG)} g held from 1 to 2 s in (${cite(G_LIMIT_PUSH)})`); }
  assert.ok(within(fast.mostG, limit), `the most g at 280 kt: ${fast.mostG}`);
  assert.ok(within(fast.heldG, limit), `the g held at 280 kt: ${fast.heldG}`);
  assert.ok(fast.mostG <= 8.5, `never over 8.5 (${fast.mostG})`);
  assert.ok(slow.stalledAfter !== null, 'at 150 kt it stalls');
  assert.ok(slow.mostG < limit, `and never reaches 8 g (${slow.mostG})`);
});

test('p51d: "Energy: a full-back level turn through 180° from 250 knots ends at least 40 knots slower; a loop entered at 260 knots goes over the top; entered at 150 it does not."', async () => {
  const m = await module(), slowestKt = STALL_CLEAN.value;
  const t = P.levelTurn(m, A, { heightFt: 5000, knots: 250, throttle: 1, stick: 1 });
  report.line(`p51d: a hard turn, full back tilt from ${f1(t.from.kt)} kt at 5,000 ft at full throttle: through 180 degrees in ${f1(t.seconds)} s, out at ${f1(t.out?.kt)} kt (${f1(t.from.kt - (t.out?.kt ?? NaN))} lost), ${f1(t.mostG)} g at most and ${f1(t.out?.g)} coming out, stalled for ${f1(t.stalledFor)} s of it; height ${f0(t.low)} to ${f0(t.high)} ft`);
  assert.ok(t.out, 'it got round');
  assert.ok(Math.abs(t.from.kt - 250) < 1 && Math.abs(t.from.ft - 5000) < 1, 'from 250 kt at 5,000 ft');
  assert.ok(t.low >= 4500 && t.high <= 5500, 'level: within 500 ft all the way round');
  assert.ok(t.out.kt <= t.from.kt - 40, 'at least 40 kt slower');

  const stick = P.stickForG(m, A, { g: 4, heightFt: 5000, knots: 260, throttle: 1 }), check = P.pull(m, A, { heightFt: 5000, knots: 260, stick, throttle: 1, seconds: 2.1 });
  const tell = (l) => `${l.overTheTop ? 'over the top' : 'NOT over the top'}: ${l.top ? `on its back with the nose on the horizon after ${f1(l.seconds)} s at ${f0(l.top.kt)} kt, banked ${f0(Math.abs(l.top.bank))} degrees` : `the nose got ${f0(l.noseHighest)} degrees up and no further`}; the slowest ${f0(l.slowest)} kt; ${l.stalled ? `stalled at ${f0(l.stalled.kt)} kt with the nose ${f0(l.stalled.pitch)} degrees up` : 'never stalled'}; ${f0(l.gainedFt)} ft gained; ${f1(l.mostG)} g at most`;
  const loop = (knots, held) => P.loop(m, A, { heightFt: 5000, knots, throttle: 1, stick: held, slowestKt });
  const fast = loop(260, stick);
  say(`the loop. The tilt that gives 4 g at 260 kt is ${f0(stick * 100)}% back stick (${f1(tiltForPitchStick(stick))} degrees of tilt; it holds ${f2(check.heldG)} g from 1 to 2 s in). Held from 260 kt at 5,000 ft at full throttle: ${tell(fast)}`);
  assert.ok(Math.abs(check.heldG - 4) < 0.05, `the tilt gives 4 g (${check.heldG})`);
  assert.ok(fast.overTheTop, 'entered at 260 kt it goes over the top');
  for (const [name, held] of [['that same tilt', stick], ['a quarter back tilt', 0.25], ['a half', 0.5], ['full back tilt', 1]]) {
    const slow = loop(150, held);
    say(`from 150 kt at full throttle, ${name} held: ${tell(slow)}`);
    assert.ok(!slow.overTheTop, `entered at 150 kt with ${name} it does not get over the top`);
  }
  for (const knots of [200, 230]) say(`reported: the 4 g tilt at 260 kt held from ${knots} kt: ${tell(loop(knots, stick))}`);
});

test('p51d: "Roll: full tilt at 260 knots, 95° a second within 10%."', async () => {
  const m = await module(), roll = P.rollRate(m, A, { heightFt: 2000, knots: 260 });
  report.line(`p51d: full tilt from level flight at 260 kt and 2,000 ft: ${f1(roll.dps)} degrees a second (the mean from 1.5 to 3 s), through 90 degrees in ${f2(roll.secondsTo90)} s, ${f2(roll.mostSlip)} degrees of sideslip at the most. Reference ${cite(ROLL_RATE)}; within 10%: ${band(ROLL_RATE.value)}. Beside it: ${cite(NACA_ROLL_RATE)}`);
  for (const [knots, feet] of [[150, 2000], [200, 2000], [300, 2000], [220, 10000]]) say(`reported, at ${knots} kt and ${feet.toLocaleString('en-US')} ft: ${f1(P.rollRate(m, A, { heightFt: feet, knots }).dps)} degrees a second`);
  assert.ok(within(roll.dps, ROLL_RATE.value), `${roll.dps} degrees a second`);
});

// ---- 5. The trims ----

/** Phone level: started level and steady at a speed in a configuration by JSBSim's own trim, the stick let go, the throttle left; the last 30 s. */
function phoneLevel(m, { knots, gear = false, flaps = 0, heightFt = 2000, seconds = 180 }) {
  const flight = P.inTheAir(m, A, heightFt, knots, { controls: { gear, flaps } }), power = flight.trimmed.throttle, stick = flight.trimmed.pitch;
  const rows = P.fly(flight, seconds, () => ({ throttle: power, pitch: 0, roll: 0 }));
  flight.dispose();
  const last = rows.filter((r) => r.t >= rows.at(-1).t - 30);
  return { stick, power, slow: least(last, (r) => r.kt), fast: most(last, (r) => r.kt), fpm: mean(last, (r) => r.fpm), all: [least(rows, (r) => r.kt), most(rows, (r) => r.kt)], ft: rows.at(-1).ft - rows[0].ft };
}

test('p51d: "Simple Trim: phone level holds 220 clean, 140 at 1/2 and 105 with gear and Full, each within 5 knots."', async () => {
  const m = await module(), [clean, half, full] = TRIM_SPEEDS.value;
  assert.equal(A.assists.trim.knots, clean);
  report.line(`p51d: Simple Trim, phone level for three minutes from level flight at 2,000 ft, the throttle left where level flight had it (${cite(TRIM_SPEEDS)}; each within 5 kt over the last 30 s):`);
  for (const [name, knots, how, held] of [['clean', clean, {}, true], ['flaps 1/2, gear up', half, { flaps: 0.5 }, true], ['flaps 1/2, gear down', half, { flaps: 0.5, gear: true }, false], ['gear and flaps Full', full, { flaps: 1, gear: true }, true]]) {
    const p = phoneLevel(m, { knots, ...how });
    say(`${name}, from ${knots} kt: ${f1(p.slow)} to ${f1(p.fast)} kt over the last 30 s (${f1(p.all[0])} to ${f1(p.all[1])} in all), ${f0(p.fpm)} ft/min, ${f0(p.ft)} ft from where it began; level flight at ${knots} kt there takes ${f1(p.power * 100)}% throttle and the stick at ${f4(p.stick)}${held ? '' : ' (reported)'}`);
    if (held) assert.ok(p.slow >= knots - 5 && p.fast <= knots + 5, `${name}: ${p.slow} to ${p.fast} kt`);
  }
  // What the two flap trim speeds were set by (aircraft/p51d/p51d.xml): level at 140 knots with 1/2 flaps takes no tilt, and a 3 degree final at 105 with gear and Full takes none.
  const level = P.inTheAir(m, A, 2000, half, { controls: { flaps: 0.5 } }), levelStick = level.trimmed.pitch;
  level.dispose();
  const final = P.onFinal(m, A, { knots: full });
  say(`level at ${half} kt with flaps 1/2 takes the stick at ${f4(levelStick)}; a 3 degree final at ${f1(final.kt)} kt with gear and flaps Full takes ${f4(final.stick)} (${f0(final.throttle * 100)}% throttle, ${f0(final.fpm)} ft/min, the wing at ${f1(final.alpha)} degrees of ${f1(final.angle)}, the nose ${f1(final.nose)} degrees up): each inside a hundredth of the stick, where the tilt's dead zone is 2 degrees of 25`);
  assert.ok(Math.abs(levelStick) < 0.01 && Math.abs(final.stick) < 0.01, 'neither takes any tilt');
  assert.ok(Math.abs(final.kt - full) < 1 && Math.abs(final.slopeDeg - 3) < 0.3, 'the final was flown');
});

/** The copilot's trim, as JSBSim has it (aircraft/simple/controls.xml). */
const TRIM = A.assists.copilotTrim.to;
const trimOf = (flight) => flight.inputs[flight.inputNames.indexOf(TRIM)];
/** The slowest trim speeds, knots, by flap setting; on straight lines between. */
const SLOWEST = A.assists.copilotTrim.slowest.map(([flaps, name]) => [flaps, declared(name)]);
const slowestAt = (flaps) => {
  for (let i = 1; i < SLOWEST.length; i++) if (flaps <= SLOWEST[i][0]) return SLOWEST[i - 1][1] + (SLOWEST[i][1] - SLOWEST[i - 1][1]) * (flaps - SLOWEST[i - 1][0]) / (SLOWEST[i][0] - SLOWEST[i - 1][0]);
  return SLOWEST.at(-1)[1];
};
/** "By himself he never trims nose-up below ...": what the watch saw, over every flight of this file that flies Advanced Trim. */
const WATCH = { steps: 0, noseUp: 0, noseDown: 0, slowestHeld: { 0: Infinity, 0.5: Infinity, 1: Infinity }, slowestFlown: { 0: Infinity, 0.5: Infinity, 1: Infinity } };

/**
 * Flies like the checkride's `fly`, and on a flight that flies Advanced Trim watches every step for the slowest
 * trim speed, as the F-4C's test does (tests/f4c-copilot-trim.test.js). Each row is what the pilot saw, and after
 * the step: the stick sent, the tilt that holds it (degrees, back positive), the copilot's trim and what the
 * flight says of it.
 */
function fly(flight, seconds, pilot = () => null) {
  const rows = [], watched = flight.copilotTrim, slope = declared('simple/lift-slope'), stall = declared('simple/stall-clean-kt');
  for (let k = 0; k < Math.round(seconds / DT); k++) {
    const r = P.seen(flight), controls = pilot(r, k * DT);
    if (controls === false) break;
    if (controls) flight.fly(controls);
    const was = watched ? trimOf(flight) : 0, flaps = flight.get('fcs/flap-pos-norm'), lift = watched ? slope * r.alpha / DEG + flight.get('simple/lift-flaps') : 0;
    assert.equal(flight.step(1), 0, `JSBSim stopped: ${flight.fdm.lastError()}`);
    assert.equal(flight.ended, null, 'the flight goes on');
    const trim = watched ? trimOf(flight) : null, says = flight.trim;
    if (watched) {
      WATCH.steps++;
      if (trim < was) WATCH.noseDown++;
      if (trim > was && !r.onWheels && !says.has) {   // the Trim button's trim is the pilot's own
        WATCH.noseUp++;
        const slowest = slowestAt(flaps), mostLift = flight.get('simple/lift-max') * (stall / slowest) ** 2;
        assert.ok(lift <= mostLift + 1e-9, `he trimmed nose-up at ${r.kt} kt with the wing asked for ${lift} of lift: more than level flight at ${slowest} kt takes (${mostLift})`);
        if (flight.get('fcs/flap-pos-norm') === flaps) {
          assert.ok(says.knots >= slowest - 1e-6, `he trimmed nose-up to ${says.knots} kt, flaps ${flaps}: slower than ${slowest}`);
          if (flaps in WATCH.slowestHeld) { WATCH.slowestHeld[flaps] = Math.min(WATCH.slowestHeld[flaps], says.knots); WATCH.slowestFlown[flaps] = Math.min(WATCH.slowestFlown[flaps], r.kt); }
        }
      }
    }
    const sent = flight.controls.pitch;
    rows.push({ ...r, sent, tilt: tiltForPitchStick(sent), trim, says, flaps: flight.get('fcs/flap-pos-norm') });
  }
  return rows;
}
/** The level pilot's hands through the tilt, from the stick the flight was trimmed with. */
const levelHands = (flight, heightFt) => { const level = P.levelPilot(heightFt, wantedFor(flight.trimmed.pitch)); return (r) => throughTheTilt(level(r)); };

test('p51d: "Advanced Trim: level at 300 knots from the clean setting, the forward tilt is under 4° within 15 s; by himself he never trims nose-up below 105 knots clean or 100 with flaps."', async () => {
  const m = await module(), heightFt = 2000, knots = 300;
  const flight = P.inTheAir(m, A, heightFt, knots, { copilotTrim: true }), power = flight.trimmed.throttle, held = tiltForPitchStick(flight.trimmed.pitch), hands = levelHands(flight, heightFt);
  assert.ok(flight.copilotTrim && flight.trim !== null, 'the flight flies Advanced Trim');
  const rows = fly(flight, 25, (r) => ({ throttle: power, pitch: hands(r), roll: P.wingsLevel(r) }));
  const first = rows.findIndex((r) => r.trim !== 0) * DT, under4 = rows.findIndex((r) => Math.abs(r.tilt) < 4) * DT, inside = (rows.findLastIndex((r) => Math.abs(r.tilt) >= 2.5) + 1) * DT, at15 = rows[Math.round(15 / DT)];
  const level = fly(flight, 30, (r) => ({ throttle: power, pitch: 0, roll: P.wingsLevel(r) }));
  flight.dispose();
  report.line(`p51d: Advanced Trim, level at ${knots} kt and ${heightFt.toLocaleString('en-US')} ft from the clean setting (${declared('simple/trim-speed-kt')} kt), ${back(held)} held at first: he first trims at ${f2(first)} s; the tilt is under 4 degrees at ${f2(under4)} s (the line: within 15), ${back(at15.tilt)} at 15 s, and inside 2.5 to stay from ${f2(inside)} s; the height ${span(rows, (r) => r.ft, f0)} ft, the g ${span(rows, (r) => r.g, f2)}; his trim then holds ${f1(rows.at(-1).says.knots)} kt, and the phone left level for 30 s flies ${span(level, (r) => r.kt)} kt, ${span(level, (r) => r.ft, f0)} ft`);
  assert.ok(held < -4, `level at ${knots} kt from the clean setting takes more than 4 degrees of forward tilt (${held})`);
  assert.ok(first >= 1.5, `he waits for a steady hand (${first} s)`);
  assert.ok(under4 >= 0 && under4 <= 15, `under 4 degrees at ${under4} s`);
  assert.ok(Math.abs(at15.tilt) < 4, `and at 15 s (${at15.tilt})`);
  assert.ok(least(level, (r) => r.kt) > knots - 15 && most(level, (r) => r.kt) < knots + 15, 'the phone level then holds the speed flown');
  // The same by a hand that wanders (tilt-pilot.js): a copilot's rule is flown by one, or the test cannot see it fail.
  for (const seed of PILOT.hands) {
    const f = P.inTheAir(m, A, heightFt, knots, { copilotTrim: true }), pilot = P.levelPilot(heightFt, wantedFor(f.trimmed.pitch)), hand = wander(PILOT.handRmsDeg, PILOT.handSlowSeconds, seed), meant = [];
    const flown = fly(f, 40, (r) => { const lean = leanFor(pilot(r)); meant.push(lean); return { throttle: f.trimmed.throttle, pitch: pitchStickHeld(lean + hand()), roll: P.wingsLevel(r) }; });
    const toStay = (meant.findLastIndex((lean) => Math.abs(lean) >= 4) + 1) * DT, last = meant.slice(-Math.round(10 / DT));
    say(`reported, by the hand ${seed} wandering ${PILOT.handRmsDeg} degree: the tilt he means is under 4 degrees to stay from ${f1(toStay)} s, ${back(last.reduce((a, b) => a + b, 0) / last.length)} on average over the last 10 s of 40; his trim holds ${f1(flown.at(-1).says.knots)} kt with ${f1(flown.at(-1).kt)} flown; the height ${span(flown, (r) => r.ft, f0)} ft`);
    f.dispose();
  }
  // The slowest trim speed: three stalls at idle with the height held, the copilot trimming as the tilt comes back.
  for (const [name, gear, flaps, fromKt] of [['clean', false, 0, 220], ['gear and flaps 1/2', true, 0.5, 160], ['gear and flaps Full', true, 1, 150]]) {
    const f = P.inTheAir(m, A, 8000, fromKt, { copilotTrim: true }), angle = P.stallAngle(f), hold = levelHands(f, 8000);
    const entry = fly(f, 300, (r) => (r.alpha > angle ? false : { throttle: 0, gear, flaps, pitch: hold(r), roll: P.wingsLevel(r) }));
    const ups = entry.filter((r, i) => i > 0 && r.trim > entry[i - 1].trim && r.flaps === flaps), lastUp = ups.at(-1), at = entry.at(-1), slowest = slowestAt(flaps);
    f.dispose();
    say(`slowed level at idle from ${fromKt} kt, ${name}, to the stall: by himself he last trims nose-up at ${f1(lastUp?.kt)} kt, and the slowest his trim would hold is ${f1(least(ups, (r) => r.says.knots))} kt (the line: ${slowest}); at the stall, ${f1(at.kt)} kt, the back tilt held is ${f2(at.tilt)} degrees and his trim holds ${f1(at.says.knots)} kt`);
    assert.ok(ups.length > 0, 'he trimmed nose-up on the way');
    assert.ok(least(ups, (r) => r.says.knots) >= slowest, `he never trims nose-up to slower than ${slowest} kt`);
    assert.ok(lastUp.kt >= slowest - 1, `nor while the airplane is slower (his last nose-up step at ${lastUp.kt} kt)`);
    assert.ok(at.tilt > 4, 'the rest of the way to the stall is the pilot\'s own back tilt');
  }
});

/** Level at 140 knots and 3,000 ft with flaps 1/2, gear up, on Advanced Trim, trimmed there with the Trim button; then the phone level for 3 s. */
function trimmedAtHalf(m) {
  const flight = P.inTheAir(m, A, 3000, 140, { copilotTrim: true, controls: { flaps: 0.5 } }), power = flight.trimmed.throttle, stick = flight.trimmed.pitch;
  fly(flight, 0.5, (r) => ({ throttle: power, pitch: stick, roll: P.wingsLevel(r) }));
  fly(flight, 0.5, (r) => ({ throttle: power, trim: true, pitch: stick, roll: P.wingsLevel(r) }));
  const level = fly(flight, 3, (r) => ({ throttle: power, trim: false, pitch: 0, roll: P.wingsLevel(r) }));
  return { flight, power, stick, level };
}

test('p51d: "Flaps, Advanced Trim, level at 140 knots, 1/2 to Full with the phone still: the nose drops 2° to 5° in 3 s, and holding height takes 2° to 5° of back tilt."', async () => {
  const m = await module(), { flight, power, stick, level } = trimmedAtHalf(m), from = P.seen(flight), holds = flight.trim.knots;
  assert.ok(Math.abs(from.kt - 140) < 1 && level.every((r) => Math.abs(r.g - 1) < 0.03), 'trimmed at 140 knots with flaps 1/2: the phone level holds it');
  const rows = [...fly(flight, 8, (r) => ({ throttle: power, pitch: 0, flaps: 1, roll: P.wingsLevel(r) })), P.seen(flight)], at = (s) => rows[Math.round(s / DT)];
  const drop = from.pitch - at(3).pitch;
  flight.dispose();
  report.line(`p51d: flaps that pitch (the number ${declared('simple/flaps-pitch')}), Advanced Trim, level at 140 kt and 3,000 ft with flaps 1/2: the Trim button takes off the ${back(tiltForPitchStick(stick))} it took from the clean setting; the phone level then holds ${span(level, (r) => r.kt)} kt at ${span(level, (r) => r.g, f3)} g (his trim: ${f1(holds)} kt)`);
  say(`Full selected with the phone still: the nose is ${[1, 2, 3, 4, 6, 8].map((s) => `${f2(from.pitch - at(s).pitch)}`).join(', ')} degrees lower after 1, 2, 3, 4, 6 and 8 s (the line: 2 to 5 at 3 s; the flaps reach Full at 4 s); the g ${span(rows, (r) => r.g, f2)}; ${f0(at(3).ft - from.ft)} ft at 3 s and ${f0(at(8).ft - from.ft)} at 8 s, ${f1(at(8).kt)} kt then; his trim did not move by itself: ${rows.every((r) => r.trim === undefined || r.trim === rows[0].trim) ? 'so' : 'NOT SO'}`);
  assert.ok(drop >= 2 && drop <= 5, `the nose drops ${drop} degrees in 3 s`);
  // Holding height: where level flight at 140 knots with the flaps Full has the elevator, and the stick, from the 1/2 trim, that puts it there.
  const full = P.inTheAir(m, A, 3000, 140, { copilotTrim: true, controls: { flaps: 1 } }), elevatorFull = full.get('fcs/elevator-pos-deg'), powerFull = full.trimmed.throttle;
  full.dispose();
  const again = trimmedAtHalf(m), elevatorHalf = again.flight.get('fcs/elevator-pos-deg');
  let lo = -1, hi = 1;
  for (let k = 0; k < 30; k++) {
    const mid = (lo + hi) / 2;
    again.flight.fly({ pitch: mid });
    assert.equal(again.flight.step(1), 0);
    if (again.flight.get('fcs/elevator-pos-deg') < elevatorFull) hi = mid; else lo = mid;   // JSBSim's elevator: negative is trailing edge up
  }
  again.flight.dispose();
  const needs = (lo + hi) / 2, tilt = tiltForPitchStick(needs);
  say(`holding the height: level flight at 140 kt with the flaps Full has the elevator ${f2(-elevatorFull)} degrees up (${f2(-elevatorHalf)} at 1/2 as trimmed; ${f0(powerFull * 100)}% throttle against ${f0(power * 100)}%); from the 1/2 trim that takes ${f1(needs * 100)}% back stick, ${back(tilt)} (the line: 2 to 5)`);
  assert.ok(tilt >= 2 && tilt <= 5, `holding height takes ${tilt} degrees of back tilt`);
});

test('p51d: "by himself he never trims nose-up below 105 knots clean or 100 with flaps": over every flight this file flew on Advanced Trim', () => {
  say(`over ${WATCH.steps} steps flown on Advanced Trim, his trim moved nose-up by itself at ${WATCH.noseUp} and nose-down at ${WATCH.noseDown}; at every nose-up step the wing was asked for no more lift than level flight at the slowest trim speed takes, and the speed the phone level would hold was never below it: the slowest he trimmed to, clean ${f1(WATCH.slowestHeld[0])} kt (${SLOWEST[0][1]}), at 1/2 ${f1(WATCH.slowestHeld[0.5])} (${SLOWEST[1][1]}), at Full ${f1(WATCH.slowestHeld[1])} (${SLOWEST[2][1]}); the slowest airspeed at such a step ${f1(WATCH.slowestFlown[0])}, ${f1(WATCH.slowestFlown[0.5])} and ${f1(WATCH.slowestFlown[1])} kt`);
  assert.ok(WATCH.noseUp > 100 && WATCH.noseDown > 100, 'he trimmed both ways');
  for (const [flaps, knots] of SLOWEST) assert.ok(WATCH.slowestHeld[flaps] >= knots, `never below ${knots} kt at flaps ${flaps}`);
});

// ---- 6. The F-4C is as it was ----

const inputsOf = (tape) => ({ columns: tape.ins, rows: tape.steps, data: tape.inputs });

test('p51d: "The F-4C\'s circuit tapes the same to the last digit": against scratch copies of the control run with its fixed 28 knots and of the F-4C\'s file without the number', async () => {
  const now = flyCircuit(await moduleWith(F4C, 'weh'), F4C, { record: true });
  assert.ok(now.marks.stopped && now.ended === null && now.touchdowns.length > 0, 'the circuit was flown to a stop');
  const paths = { controls: 'aircraft/simple/controls.xml', own: F4C.files[0] }, text = Object.fromEntries(Object.entries(paths).map(([key, path]) => [key, bytesOf(F4C, path).toString()]));
  const reads = '<product> <property> simple/steer-fade-kt </property> <value> 1.6878 </value> </product>', fixed = '<product> <value> 28 </value> <value> 1.6878 </value> </product>';
  const declaration = '  <property value="28"> simple/steer-fade-kt </property>\n';
  assert.equal(text.controls.split(reads).length, 2, 'the control run reads the number once');
  assert.equal(text.own.split(declaration).length, 2, 'the F-4C declares it once');
  const before = { controls: text.controls.replace(reads, fixed), own: text.own.replace(declaration, '') };
  for (const scratchText of Object.values(before)) assert.ok(!scratchText.replace(/<!--[^]*?-->/g, '').includes('steer-fade'), 'the scratch copies have nothing of the number');
  const scratch = mount(await loadVariant('weh'), F4C);
  for (const [key, path] of Object.entries(paths)) scratch.writeFile(`/data/${path}`, before[key]);
  const was = flyCircuit(scratch, F4C, { record: true });
  assert.deepEqual(was.tape.ins, now.tape.ins, 'the same inputs');
  assert.deepEqual(was.tape.sets, now.tape.sets, 'the same start');
  assert.ok(!now.tape.sets.some(([name]) => name === 'ic/theta-deg'), 'and no nose-up angle in it');
  assert.equal(was.tape.steps, now.tape.steps, 'the same length');
  assert.ok(bitEqual(inputsOf(was.tape), inputsOf(now.tape)).equal, 'the same inputs at every step, bit for bit');
  assert.ok(bitEqual(was.tape.states, now.tape.states).equal, 'the same flight, bit for bit');
  report.line(`p51d: the F-4C's circuit, a ${now.tape.steps}-step tape, is the same bit for bit on scratch copies of controls.xml with the fixed 28 knots and of f4c.xml without simple/steer-fade-kt; its start has no nose-up angle`);
});

// ---- 7. The tape, and what else was flown ----

/** A pilot's feet on the runway, until the copilot has his (pull request 4): the rudder slider holds the heading. */
const feetHold = (flight, heading) => (r) => P.clamp(-0.4 * (((r.heading - heading + 540) % 360) - 180) - 0.15 * flight.value('velocities/r-rad_sec') * DEG, -1, 1);

/**
 * A takeoff from the numbers with 1/2 flaps and full throttle, the pilot's feet holding the heading with the rudder
 * slider, `stick(r, off)` the pitch stick. Returns where the tailwheel left, where the last wheel did, the lowest
 * the nose went on the roll, what else touched, and `after(s)`.
 */
function takeoff(m, stick, { seconds = 45 } = {}) {
  const flight = Flight.start(m, A), from = flight.where(), heading = P.seen(flight).heading, feet = feetHold(flight, heading), out = { tailUp: null, off: null, lowestNose: Infinity, offHeading: 0, touched: new Set(), angle: P.stallAngle(flight) };
  let clear = 0, candidate = null;
  const rows = P.fly(flight, seconds, (r) => {
    if (out.off && r.t > out.off.t + 6) return false;
    if (!out.tailUp && !r.touching.includes('tail wheel')) out.tailUp = { ...r };
    if (!out.off) {
      out.lowestNose = Math.min(out.lowestNose, r.pitch); out.offHeading = Math.max(out.offHeading, Math.abs(((r.heading - heading + 540) % 360) - 180));
      if (r.onWheels) { clear = 0; candidate = null; } else {
        if (clear === 0) { const at = flight.where(); candidate = { ...r, rollFt: Math.hypot(at.north - from.north, at.east - from.east) / FT }; }
        if (++clear >= 1 / DT) out.off = candidate;
      }
    }
    for (const name of r.touching) if (!/wheel/.test(name)) out.touched.add(name);
    return { throttle: 1, brake: false, flaps: 0.5, pitch: stick(r, out.off), roll: out.off ? P.wingsLevel(r) : 0, rudder: r.onWheels ? feet(r) : 0 };
  });
  flight.dispose();
  out.touched = [...out.touched];
  out.after = (s) => (out.off ? rows.find((r) => r.t >= out.off.t + s) ?? null : null);
  return Object.assign(out, { seconds, fastest: most(rows, (r) => r.kt) });
}

test('p51d, reported, no pass or fail: how it handles besides the lines: a step of the stick, a sloppy stall, a power-on stall, full rudder, and the takeoff pull request 4 will fly', async () => {
  const m = await module();
  report.line('p51d, reported:');
  for (const [feet, knots] of [[2000, 250], [10000, 220], [25000, 200]]) { const s = P.stickStep(m, A, { heightFt: feet, knots, more: 0.05 }); say(`a step of 5% of the stick at ${knots} kt and ${feet.toLocaleString('en-US')} ft: ${f2(s.g0)} to ${f2(s.g)} g, ${f2(s.most)} at the most: ${f0(s.overshoot * 100)}% of overshoot`); }
  const sloppy = P.powerOffStall(m, A, { fromKt: 130, sloppy: 5 });
  say(`the sloppy stall, clean: ${tellStall(sloppy)}`);
  const on = P.powerOnStall(m, A, { knots: 120, throttle: 1 });
  say(`the power-on stall, from level flight at ${f0(on.from.kt)} kt and 15,000 ft, full throttle, full back tilt over 2 s and held 10 s: stalled for ${f0(on.held.stalledShare * 100)}% of it, the nose ${f0(on.held.nose[0])} to ${f0(on.held.nose[1])} degrees up, ${f0(on.held.kt[0])} to ${f0(on.held.kt[1])} kt; let go: flying again after ${f2(on.after.flying)} s, ${f0(on.after.lostFt)} ft lost`);
  for (const knots of [120, 200, 280]) {
    const flight = P.inTheAir(m, A, 3000, knots), power = flight.trimmed.throttle, level = P.levelPilot(3000, flight.trimmed.pitch);
    const rows = P.fly(flight, 8, (r) => ({ throttle: power, pitch: level(r), roll: P.wingsLevel(r), rudder: 1 })), last = rows.slice(-Math.round(2 / DT));
    flight.dispose();
    say(`full right rudder held 8 s at ${knots} kt, wings held level: ${span(last, (r) => Math.abs(r.slip), f2)} degrees of sideslip over the last 2 s, ${f2(most(rows, (r) => Math.abs(r.slip)))} at the most; the nose goes ${f1(((rows.at(-1).heading - rows[0].heading + 540) % 360) - 180)} degrees to the right`);
  }
  const tell = (t) => `the tail comes up at ${f1(t.tailUp?.kt)} kt, ${t.off ? `off at ${f1(t.off.kt)} kt after ${f0(t.off.rollFt)} ft with the nose ${f1(t.off.pitch)} degrees up and the wing at ${f1(t.off.alpha)} of ${f1(t.angle)} degrees` : `and it does not fly off in ${t.seconds} s (${f0(t.fastest)} kt then)`}; the lowest the nose went on the roll ${f1(t.lowestNose)}; the heading within ${f2(t.offHeading)} degrees; touched besides the wheels: ${t.touched.join(', ') || 'nothing'}${t.off ? `; 3 s after liftoff ${f0(t.after(3)?.kt)} kt, the nose ${f0(t.after(3)?.pitch)} up, the wing at ${f1(t.after(3)?.alpha)}` : ''}`;
  say('the takeoff, 1/2 flaps, full throttle, a pilot\'s feet on the rudder slider holding the heading (the copilot\'s are pull request 4\'s, and its lines):');
  say(`  the phone level: ${tell(takeoff(m, () => 0))}`);
  say(`  full back tilt held: ${tell(takeoff(m, () => 1))}`);
  say(`  a third back from 90 kt: ${tell(takeoff(m, (r) => (r.kt > 90 ? 1 / 3 : 0)))}`);
  say(`  full forward tilt held: ${tell(takeoff(m, () => -1))}`);
});

/** Two minutes from the brakes' release, using every control it has: a takeoff, a climb to 3,000 ft, a turn, and a slow-down with the gear and the flaps coming down. */
function twoMinutes(m) {
  const flight = Flight.start(m, A, { record: true }), level = P.levelPilot(3000), heading = P.seen(flight).heading, feet = feetHold(flight, heading), seen = { controls: new Set(), highest: 0, off: null, touched: new Set() };
  let cleaned = false, levelling = false;
  P.fly(flight, 120, (r, t) => {
    let c;
    if (!cleaned) {   // the phone level until it flies off, then the nose 10 degrees up; gear and flaps up at 200 ft
      cleaned = r.agl > 200;
      c = { throttle: 1, brake: false, gear: true, flaps: 0.5, pitch: r.onWheels ? 0 : P.clamp(0.08 * (10 - r.pitch) - 0.03 * r.pitchRate, -1, 1), roll: r.onWheels ? 0 : P.wingsLevel(r), rudder: r.onWheels ? feet(r) : 0 };
    } else {
      levelling ||= r.ft > 2400;
      const turning = t > 60 && t < 85, slowing = t > 95;
      c = { throttle: slowing ? 0 : levelling ? 0.5 : 1, brake: false, gear: t > 105, flaps: t > 105 ? 1 : 0, rudder: turning ? 0.2 : 0,
        pitch: levelling ? level(r) : P.clamp(0.08 * (10 - r.pitch) - 0.03 * r.pitchRate, -1, 1), roll: P.bankTo(r, turning ? 45 : 0) };
    }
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

test('p51d: a two-minute tape replays in native JSBSim by milestone 1\'s lines, from its nose-up start', async () => {
  const flown = {};
  for (const variant of VARIANTS) flown[variant] = twoMinutes(await module(variant));
  const { tape, end, controls, highest, off, touched } = flown.weh;
  assert.equal(tape.steps, Math.round((SETTLE_SECONDS + 120) / DT));
  assert.equal(tape.own, true, 'the tape says the aircraft is FSG\'s own');
  assert.deepEqual(tape.stepping, A.stepping, 'and carries its stepping');
  assert.deepEqual(tape.sets.find(([name]) => name === 'ic/theta-deg'), ['ic/theta-deg', A.standingPitchDeg], 'and its nose-up start');
  assert.deepEqual([...controls].sort(), ['brake', 'flaps', 'gear', 'pitch', 'roll', 'rudder', 'throttle'], 'every control it has was moved');
  assert.ok(off > 90 && highest > 2500 && touched.size === 0, `it took off and climbed, and nothing but wheels touched (off at ${off} kt, up to ${highest} ft, touched ${[...touched].join(', ')})`);
  report.line(`p51d: a ${tape.steps}-step tape (${SETTLE_SECONDS} s settling, then two minutes: takeoff at ${f0(off)} kt, up to ${f0(highest)} ft, a 45 degree banked turn with some rudder, gear and full flaps down at idle; it ends at ${f0(end.kt)} kt and ${f0(end.ft)} ft), ${tape.ins.length} inputs a step, ${tape.sets.length} values in the start`);
  assert.ok(bitEqual(flown.weh.tape.states, flown.jseh.tape.states).equal, 'both builds recorded the same two minutes');

  // Matching native, by milestone 1's lines, as the F-4C's tape is judged (tests/f4c.test.js).
  const { native, ensemble } = flyNative(tape, 'simple-p51d-two-minutes');
  const last = native.rows - 1, numberAt = (name) => native.data[last * native.columns.length + native.columns.indexOf(name)];
  assert.ok(Math.abs(numberAt('velocities/vc-kts') - end.kt) < 1, `native JSBSim flew the same flight: it ends at ${numberAt('velocities/vc-kts')} kt`);
  for (const variant of VARIANTS) {
    const wasm = flyWasm(await module(variant), tape, `simple-p51d-${variant}-judged`, JUDGED, { stepByStep: true });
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

test('p51d: every book number names its source and where in it', () => {
  const entries = Object.entries(BOOK);
  assert.equal(entries.length, 37);
  for (const [name, ref] of entries) {
    assert.deepEqual(Object.keys(ref).sort(), ['source', 'unit', 'value', 'where'], `${name} is a value, a unit, a source and where`);
    assert.ok([ref.value].flat().every((x) => typeof x === 'number' && Number.isFinite(x)), `${name}: a number`);
    assert.ok(typeof ref.unit === 'string' && ref.unit.trim().length > 0, `${name}: its unit`);
    for (const key of ['source', 'where']) assert.ok(typeof ref[key] === 'string' && ref[key].trim().length > 5, `${name}: its ${key}`);
    assert.match(ref.source, /^(T\.O\. 1F-51D-1 \(20 January 1954\)|NASA SP-468 \(Loftin, 1985\)|NACA Report 868 \(1947\)|NACA RM L6J25 \(1946\)|Wikipedia, "North American P-51 Mustang" \(read 10 December 2026\)|docs\/milestones\/5\.md|JSBSim v1\.3\.3, aircraft\/p51d\/p51d\.xml)$/, `${name}: a source we have read`);
  }
  console.log(`  ${entries.length} book numbers, each with its source and where`);
});
