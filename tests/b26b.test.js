// The B-26B Marauder, "Flak-Bait" (aircraft/b26b/, src/sim/aircraft/b26b.js) on the shared simple physics and
// control run (aircraft/simple/): its checkride in the air, headless. Milestone 7, pull request 3
// (docs/milestones/7.md, "PR 3. The file, in the air, headless"). The "done" lines were written in the plan before
// any of this was built; each test that holds one is named for it, in the plan's words, and asserts what the line
// says. The test pilots are the fleet's (tests/checkride/simple-pilot.js, tilt-pilot.js); the book's figures and
// the owner's are tests/checkride/b26b-book.js. Not here: on its wheels (the takeoff, the landing, the brakes, the
// steering, the points of its airframe: pull request 4) and the app (5).
//
// How each line is read, where the plan's words leave a choice. Written before this file's first run, after the
// throwaway flights the plan asks for first (their results are in docs/milestones/7.md, pull request 3, "As built"):
//   "It stands level within 2° on its three wheels and moves under 1 ft in 10 s at idle with the brakes on"   as
//                     the game parks it: idling, brakes on, flaps at 30 degrees, after the start has settled; over
//                     the ground, in the 10 s after that.
//   "the file's tyres and hubs are within an inch of the model's"   the tyres are the model test's
//                     (tests/model.test.js, the B-26B's row, which this pull request joins to the file: each tyre
//                     as JSBSim stands it against the model's). The hubs here: each engine's thrust point against
//                     the model's hub (models/measure.mjs), fore and aft and sideways. In height the thrust acts at
//                     the centre of gravity's, the fleet's rule (the file says), and the model's hubs, 0.45 ft
//                     above it, are printed.
//   "Stall, idle, a knot a second: 107 knots clean and 90 with gear and flaps at 40°"   slowing a knot a second
//                     with the nose, descending as it must (the F-4C's finding, #58), from level flight at 8,000 ft
//                     (it cannot be started level and slow much higher: its power). The speed at the moment the
//                     angle of attack first passes the file's stall angle. "At 10°, 20° and 30°: reported": the
//                     same with the gear down, printed; and the copilot's slowest trim speeds there, which are 1.2
//                     times these to a tenth of a knot (#161), are held to them.
//   "Full back tilt held stalls it; let go, it is flying again within 3 s"   the power-off stall, clean and with
//                     gear and flaps at 40 degrees: slowed so to full back tilt, held 5 s, stalled at the end of
//                     them; the stick let go: back below the stall angle to stay for 2 s within 3 s, upright then.
//   "Top speed at 5,000 ft: 241 knots true"   level, full throttle; the Mach number there times the standard
//                     atmosphere's speed of sound. "Reported": the same at 16,000 ft and at 500 ft; the steady
//                     climb at full throttle from 1,000 ft, a speed held with the nose (the mean of the last 30 s of
//                     2 minutes) at three speeds; and the ceiling: one long climb at full throttle from 22,000 ft
//                     at 122 knots, to the height where its climb, a mean over 30 s, is first under 100 ft/min.
//                     (As first written, climbs started at five heights up to 27,000 ft with a straight line
//                     between the two either side of 100 ft/min. This file's first run showed the top two cannot
//                     be started: JSBSim's trim finds no level flight above where the airplane can fly level.)
//   "Full back tilt at 220 knots: 3.0 g within 0.3, never over 3.3"   from level flight at 2,000 ft, full throttle,
//                     wings level, full back tilt for 4 s: the most g and the g held from 1 to 2 s in are each
//                     within 0.3 of 3.0, and the most is not over 3.3. "Full back tilt at 150 knots stalls it": the
//                     same pull from 150 knots stalls within its 4 s, and never reaches 3.0 g.
//   "A full-back level turn through 180° from 200 knots at full power ends at least 15 knots slower"   from 5,000
//                     ft, level within 500 ft all the way round, the speed as the heading has changed 180 degrees.
//   "A 45° banked level turn at 174 knots holds its speed with power to spare"   at 5,000 ft, the bank held at 45
//                     degrees and the height held, a hand on the throttle holding the speed, 90 s: the speed is
//                     within 2 knots of 174 over the last 20 s, with the throttle short of 90% (the KC-135R's
//                     reading).
//   "A loop from 250 knots is reported: over the top, or not"   it cannot be started level at 250 knots: in the
//                     throwaway flights its top speed low down is 239. So it is entered as a pilot would: from
//                     level flight at 220 knots and 6,000 ft, full throttle, the nose held 12 degrees down until
//                     250 knots, then full back tilt held. Over the top is the F-4C's reading (simple-pilot.js,
//                     `loop`): the nose passes straight up and comes on down to the horizon inverted, never stalled,
//                     never slower than the clean stall speed. Printed, with 0.8 of the back tilt too. No pass or
//                     fail.
//   "Roll, full tilt at 130 knots: 27° a second within 10%"   the steady roll rate from level flight at 2,000 ft
//                     (the mean from 1.5 to 3 s). "At 195 knots: reported beside NACA's 31."
//   "Simple Trim, phone level, a mean over two swings of its long motion: 174, 145, 135, 130 and 122 knots, each
//    within 5"        started level and steady at that speed in that configuration by JSBSim's own trim at 2,000
//                     ft, the stick let go to neutral and the throttle left where level flight had it, three
//                     minutes and a half: the mean speed over the last 100 s (its long swing takes 33 to 46 s) is
//                     within 5 knots, and so is every speed of them. (As first written, three minutes and the last
//                     90 s; this file's own check that the mean covers two swings failed on the first run, clean,
//                     where two swings take 91 s.) The gear is up but at 40 degrees, as the owner gave
//                     them; 30 degrees with the gear down is flown too, and held. And 30 and 40 degrees down the
//                     final they are flown on: the same with the power a 3 degree final takes, from 6,000 ft, the
//                     same mean, held to the same 5 knots.
//   "Advanced Trim: level at 220 knots from the clean setting, the forward tilt is under 4° within 15 s"   at 2,000
//                     ft, by the level pilot's hands through the tilt: the tilt held is under 4 degrees at some
//                     moment within 15 s, and at 15 s. The same by each of the model pilot's wandering hands is
//                     printed.
//   "slowed at idle at each flap setting, his trim is never nose-up to slower than the approach speed there"
//                     judged as the F-4C's is (tests/f4c-copilot-trim.test.js, "the slowest trim speed"), at every
//                     step of every flight this file flies on Advanced Trim: where his trim moved nose-up by
//                     itself, the wing was asked for no more lift than level flight at the approach speed takes,
//                     and the speed the phone level would then hold is not below it. Five slow-downs are flown for
//                     it, at idle with the height held, to the stall: clean, and with the gear down at each flap
//                     setting. The airspeed at his last nose-up step is printed and not held (the KC-135R's
//                     finding: under 1 g the wing has level flight's angle at a slower speed).
//   "Full back tilt still stalls it with the flaps at 40°, whatever its flap pitch"   the power-off stall with
//                     gear and flaps at 40 degrees, full back tilt held 5 s and held 10 s: stalled at the end of
//                     each, and past the stall angle for all of the 10 s but its first swing (95% of it and more).
//                     "Whatever its flap pitch": with the number the file has; a scratch copy with flaps that do
//                     not pitch is flown beside it, and must stall too.
//   "Reported for the flight card"   printed, no pass or fail: the nose against the flight path level at 174 knots
//                     clean; on a 3 degree final at 130 knots with gear and 30 degrees and at 122 with gear and 40,
//                     the nose, the throttle (and the RPM gauge's reading) and the sink; the stall as flown at each
//                     setting and 1.2 times it.
//   "The F-4C's circuit and a recorded takeoff of the P-51D and of the KC-135R tape the same as on main"   this
//                     pull request changes no file another airplane reads: nothing in aircraft/simple/, nothing in
//                     src/, no other airplane's folder. tools/simple-thrust.mjs, which gains an engine, is read by
//                     no flight. So there is nothing for their tapes to differ by: `git diff` against main is empty
//                     for every file they read, and their own tests, which hold the F-4C's circuit bit for bit,
//                     run unchanged in GitHub. Held here: its own files are in its own folder, and the three
//                     other airplanes list none of them.
//   "`J79.xml`, `Merlin.xml` and `F108.xml` are unchanged, and `R2800.xml` is the tool's own output"   the three
//                     older files' bytes are those of the commit before (1c0a8d4 and earlier), by their SHA-256,
//                     and the tool would write all four again as they are.
//
// Every measured number is printed beside its reference and kept in jsbsim/build/results/checkride-b26b.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { B26B } from '../src/sim/aircraft/b26b.js';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { KC135R } from '../src/sim/aircraft/kc135r.js';
import { LIST } from '../src/sim/aircraft/list.js';
import { P51D } from '../src/sim/aircraft/p51d.js';
import { assistWrites } from '../src/sim/assists.js';
import { buffetOf } from '../src/sim/buffet.js';
import { DT, Flight, SETTLE_SECONDS } from '../src/sim/game.js';
import { FT } from '../src/sim/world.js';
import { bitEqual, classA, classB, classN, describeN, fmt } from '../jsbsim/tests/lib/compare.js';
import { Report } from '../jsbsim/tests/lib/harness.js';
import { VARIANTS, loadVariant } from '../jsbsim/tests/lib/node.js';
import { headTrace, runNative } from '../jsbsim/tests/lib/scenario.js';
import { readGlb } from '../models/glb.mjs';
import { propellersOf } from '../models/measure.mjs';
import * as THRUST from '../tools/simple-thrust.mjs';
import { REPO, bytesOf, flapSettingsOf, moduleWith, mount, rootWith } from './checkride/files.js';
import * as BOOK from './checkride/b26b-book.js';
import * as P from './checkride/simple-pilot.js';
import { JUDGED, flyNative, flyWasm } from './checkride/tape.js';
import { PILOT, leanFor, pitchStickHeld, throughTheTilt, tiltForPitchStick, wander, wantedFor } from './checkride/tilt-pilot.js';

const A = B26B;
const { WEIGHT, STATIC_THRUST, IDLE_THRUST, STALL_CLEAN, STALL_LANDING, TOP_SPEED, TOP_SPEED_HIGH, CLIMB, CEILING, NEVER_EXCEED, G_LIMIT, G_WITHIN, G_MOST, G_LIMIT_PUSH, TURN_LOSES,
  ROLL_RATE, ROLL_RATE_FAST, TRIM_SPEEDS, TRIM_WITHIN, APPROACH_FACTOR, ROTATION, LIFTOFF, STANDING_LEVEL_WITHIN, WITHIN, WING_SET } = BOOK;
const DEG = 180 / Math.PI;
/** The stall in the fuselage's angle of attack, degrees, which the state and the HUD have: the wing's stall angle less how far the wing is set nose-up on the fuselage. */
const STALL_DEG = A.buffet.fullDeg - A.buffet.setDeg;
const cite = (ref) => `${Array.isArray(ref.value) ? `[${ref.value.join(', ')}]` : ref.value} ${ref.unit} (${ref.source}, ${ref.where})`;
const within = (x, ref, share = WITHIN.value) => Math.abs(x / ref - 1) <= share;
const band = (ref, share = WITHIN.value) => `${(ref * (1 - share)).toFixed(ref < 10 ? 2 : 1)} to ${(ref * (1 + share)).toFixed(ref < 10 ? 2 : 1)}`;
const show = (digits) => (x) => (x === null || x === undefined ? 'never' : x.toFixed(digits));
const f0 = show(0), f1 = show(1), f2 = show(2), f3 = show(3), f4 = show(4);
const least = (rows, f) => Math.min(...rows.map(f)), most = (rows, f) => Math.max(...rows.map(f)), mean = (rows, f) => rows.reduce((sum, r) => sum + f(r), 0) / rows.length;
const span = (rows, f, as = f1) => `${as(least(rows, f))} to ${as(most(rows, f))}`;
const back = (deg) => `${f2(Math.abs(deg))} degrees ${deg < 0 ? 'forward' : 'back'}`;
const feet = (ft) => ft.toLocaleString('en-US');
const file = bytesOf(A, A.files[0]).toString();
const declared = (name) => Number(file.match(new RegExp(`<property value="([^"]+)"> ${name} </property>`))[1]);
/** The flap settings by their degrees (0 for Up), and each as the rocker reads it. */
const FLAPS = Object.fromEntries(A.flaps.settings.map((s) => [s.reads === 'Up' ? 0 : Number(s.reads.replace('°', '')), s.at]));
const DEGREES = BOOK.FLAP_SETTINGS.value;
/** What the RPM gauge reads with the engine settled at a throttle: JSBSim's spool, from its idle to 100. */
const rpmAt = (throttle) => A.gauge.idle + (100 - A.gauge.idle) * throttle;

const report = new Report('checkride-b26b');
test.after(() => report.save());
const say = (line) => report.line(`  ${line}`);

const loaded = {};
const module = (variant = 'weh') => (loaded[variant] ??= moduleWith(A, variant));
/** A scratch copy of the airplane with numbers of its file swapped. */
async function scratch(numbers) {
  const m = mount(await loadVariant('weh'), A);
  let text = file;
  for (const [name, value] of Object.entries(numbers)) {
    const was = new RegExp(`<property value="[^"]+"> ${name} </property>`);
    assert.match(text, was);
    text = text.replace(was, `<property value="${value}"> ${name} </property>`);
  }
  m.writeFile(`/data/${A.files[0]}`, text);
  return m;
}

/** Runs a flight for some seconds, calling `each(t)` before every step. */
function run(flight, seconds, each) {
  for (let k = 0; k < Math.round(seconds / DT); k++) {
    if (each) each(k * DT);
    assert.equal(flight.step(1), 0, 'JSBSim stepped');
  }
}

// ---- 1. It is what its files say ----

const THRUST_POINTS = [...file.matchAll(/<thruster file="direct">\s*<location unit="IN">\s*<x> ([-\d.]+) <\/x>\s*<y> ([-\d.]+) <\/y>\s*<z> ([-\d.]+) <\/z>/g)].map((found) => found.slice(1, 4).map(Number));

test('b26b: "`J79.xml`, `Merlin.xml` and `F108.xml` are unchanged, and `R2800.xml` is the tool\'s own output"; the propeller\'s rule where a pilot can check it; standing still at sea level each engine gives 7,000 lb at full throttle within 2% and 3% of it at idle; the two pitch the nose not at all and turn it neither way; the propellers\' shown speed; "the file\'s ... hubs are within an inch of the model\'s"', async () => {
  for (const [path, { rule, machs, says }] of Object.entries(THRUST.ENGINES)) assert.equal(THRUST.inFile(path).tables, THRUST.asXml(THRUST.thrustTables(rule, machs), says), `node tools/simple-thrust.mjs --write would change nothing in ${path}`);
  assert.deepEqual(Object.keys(THRUST.ENGINES).slice(0, 4), [F4C.files[1], P51D.files[1], KC135R.files[1], A.files[1]], 'the tool writes the J79, the Merlin, the F108 and the R-2800, as it did (the F-35A\'s F135 since milestone 8: tests/f35a.test.js holds the whole list)');
  // The three older engines' files are the ones of the commit before this pull request. A pull request that changes one on purpose changes its line.
  const sha = (path) => createHash('sha256').update(readFileSync(join(REPO, path))).digest('hex');
  assert.equal(sha(F4C.files[1]), 'b70b413c6ef516043a6f70d83d99aab9bb592134fc7677e8133299935c56b7b9', 'J79.xml is unchanged');
  assert.equal(sha(P51D.files[1]), '21b3b8ce819bd19067ae26651bf40a13af8db0271acd2440f85dd189414031b0', 'Merlin.xml is unchanged');
  assert.equal(sha(KC135R.files[1]), '02da276a863027c6c67ad590dbbdd70546807c34bb44de44e7807650d926c0eb', 'F108.xml is unchanged');
  // The propeller's rule at places a pilot can check by hand: standing still all of its static thrust; moving, its power's worth.
  const rule = THRUST.propeller(THRUST.R2800), { horsepower, efficiency, staticLb, fullToFt, idle } = THRUST.R2800;
  assert.deepEqual([rule(0, 0).mil, rule(0, 0).idle], [1, idle], 'standing still at sea level: 1, and the idle share');
  const fast = 0.35, powerAt = (ft) => rule(fast, ft).mil * staticLb * fast * THRUST.speedOfSoundFps(ft) / (efficiency * horsepower * 550);
  assert.ok(Math.abs(powerAt(0) - 1) < 1e-12 && Math.abs(powerAt(fullToFt) - 1) < 1e-12, `at Mach ${fast} the thrust is the power's worth, at sea level and at the height the blower holds it to`);
  assert.ok(Math.abs(powerAt(13500) - THRUST.densityRatio(13500) / THRUST.densityRatio(fullToFt)) < 1e-12, 'and above it the power falls with the air\'s density');
  assert.deepEqual([horsepower, efficiency, staticLb, fullToFt, idle], [BOOK.HORSEPOWER.value, BOOK.EFFICIENCY.value, STATIC_THRUST.value, BOOK.FULL_POWER_TO.value, IDLE_THRUST.value], 'the tool\'s R-2800 is the book\'s');

  const flight = Flight.start(await module(), A, { sets: [['forces/hold-down', 1]] });
  const thrust = (n) => flight.get(`propulsion/engine[${n}]/thrust-lbs`), rpm = () => flight.get(A.propellerRpm), seen = [];
  const [idleRpm, mostRpm] = BOOK.IDLE_RPM.value, gearing = BOOK.PROPELLER.value[1];
  for (const [what, throttle, lb] of [['idle', 0, idle * staticLb], ['full throttle', 1, staticLb]]) {
    flight.fly({ throttle });
    run(flight, 15);
    assert.ok(flight.value('velocities/vg-fps') < 0.001, 'held down: standing still');
    for (const n of [0, 1]) assert.ok(Math.abs(thrust(n) / lb - 1) <= 0.02, `engine ${n + 1} at ${what}: ${thrust(n)} lb`);
    assert.equal(thrust(0), thrust(1), 'both alike');
    // Along the body's axis at the centre of gravity's height, one each side: no pitching, no turning, no rolling.
    for (const moment of ['m', 'n', 'l']) assert.ok(Math.abs(flight.get(`moments/${moment}-prop-lbsft`)) < 1, `at ${what} the thrust's ${moment} moment is nothing`);
    assert.ok(Math.abs(flight.get('forces/fbz-prop-lbs')) < 1e-6, 'and it is along the body\'s axis');
    // The picture's propellers: the engine's speed through its 2:1 gearing; and the gauge.
    const engine = rpm() * gearing, gauge = flight.get(A.gauge.from);
    assert.ok(Math.abs(engine / (throttle ? mostRpm : idleRpm) - 1) < 0.02, `the engine at ${engine} rpm at ${what}`);
    assert.ok(Math.abs(gauge - rpmAt(throttle)) < 0.01, `the gauge reads ${gauge}% at ${what}`);
    seen.push(`${what} ${f0(thrust(0))} lb an engine, the gauge at RPM ${f0(gauge)}%, the propellers shown at ${f0(rpm())} rpm`);
  }
  flight.dispose();
  // The thrust points against the model's hubs.
  const hubs = propellersOf(readGlb(join(REPO, 'models/b26b.glb')));
  assert.deepEqual(hubs.map((hub) => hub.name), ['propeller_left', 'propeller_right']);
  assert.equal(THRUST_POINTS.length, 2, 'two thrust points');
  const apart = hubs.map((hub, k) => [hub.at[0] * 12 + THRUST_POINTS[k][0], hub.at[1] * 12 - THRUST_POINTS[k][1]]);
  apart.forEach(([ahead, right], k) => assert.ok(Math.abs(ahead) <= 1 && Math.abs(right) <= 1, `${hubs[k].name}: the thrust point is ${ahead} in behind the model's hub and ${right} in left of it`));
  assert.deepEqual(THRUST_POINTS.map((point) => point[2]), [0, 0], 'in height the thrust acts at the centre of gravity\'s: the fleet\'s rule');
  report.line(`b26b: the R-2800's tables are the tool's (the propeller's rule: ${horsepower} hp at ${efficiency * 100}% over the true airspeed, never more than ${staticLb} lb, held to ${feet(fullToFt)} ft); J79.xml, Merlin.xml and F108.xml are unchanged (SHA-256 ${[F4C, P51D, KC135R].map((other) => `${sha(other.files[1]).slice(0, 12)}...`).join(', ')})`);
  say(`standing still at sea level: ${seen.join('; ')} (${cite(STATIC_THRUST)}; ${cite(BOOK.IDLE_RPM)}; ${cite(BOOK.PROPELLER)}); the thrust pitches and turns the nose with 0 lb-ft`);
  say(`the thrust points against the model's hubs, fore and aft and sideways: ${apart.map(([ahead, right]) => `${f2(ahead)} and ${f2(right)} in`).join('; ')} (the line: within an inch); in height the thrust is at the centre of gravity's and the model's hubs ${f2(-hubs[0].at[2])} ft above it, their axis ${f2(hubs[0].noseUpDeg)} degrees nose-up (issue #173)`);
});

test('b26b: the settings name its wheels, the nosewheel first and the only one that steers; one throttle works two engines; no speedbrakes; the copilot is the F-4C\'s; its five flap settings read degrees and a flight starts at 30; in the app\'s list, fourth, since 0.0.65', async () => {
  const flight = Flight.start(await module(), A);
  assert.equal(flight.get('gear/num-units'), A.contacts.length);
  const contacts = [...file.matchAll(/<contact type="(BOGEY|STRUCTURE)" name="([A-Z_]+)">([^]*?)<\/contact>/g)].map(([, type, name, body]) => ({ type, name, steer: Number(body.match(/<max_steer unit="DEG"> (\S+) <\/max_steer>/)?.[1] ?? 0), brake: body.match(/<brake_group> (\S+) <\/brake_group>/)?.[1] ?? null }));
  // Its three wheels; the points of its airframe that reach the ground are pull request 4's (tests/b26b-ground.test.js).
  assert.deepEqual(contacts.slice(0, 3).map((c) => c.name), ['NOSE_WHEEL', 'LEFT_MAIN_WHEEL', 'RIGHT_MAIN_WHEEL'], 'the file\'s wheels, in order');
  assert.deepEqual(A.contacts.slice(0, 3), ['nose wheel', 'left main wheel', 'right main wheel'], 'and the settings\' names for them');
  assert.deepEqual(contacts.map((c) => c.steer !== 0), [true, ...contacts.slice(1).map(() => false)], 'the nosewheel is first, and the only wheel that steers');
  assert.ok(contacts[0].steer > 0, 'a nosewheel\'s way');
  assert.deepEqual(contacts.slice(0, 3).map((c) => c.brake), ['NONE', 'LEFT', 'RIGHT'], 'brakes on the main wheels only');
  assert.deepEqual(contacts.map((c) => c.type), ['BOGEY', 'BOGEY', 'BOGEY', ...contacts.slice(3).map(() => 'STRUCTURE')]);
  // The copilot, as the F-4C's.
  assert.deepEqual(assistWrites(A.assists), assistWrites(F4C.assists));
  assert.deepEqual(A.assists.trim.sets, [['fcs/pitch-trim-cmd-norm', 0]]);
  assert.equal(A.assists.groundFeet.steadies, 0, 'a nosewheel airplane: the copilot steadies nothing while the pilot steers');
  assert.deepEqual(Object.keys(A.controls), Object.keys(F4C.controls), 'the game\'s nine controls, as the F-4C has them');
  assert.deepEqual(A.controls.throttle.to, ['fcs/throttle-cmd-norm', 'fcs/throttle-cmd-norm[1]'], 'one throttle, two engines');
  assert.ok(flight.get('propulsion/engine[1]/thrust-lbs') > 0, 'and there are two');
  assert.deepEqual([A.controls.speedbrake.to, A.controls.trim.to], [[], []], 'no speedbrakes; the Trim button drives no command');
  assert.deepEqual(A.stepping, F4C.stepping, 'stepped as the F-4C is');
  // Its five flap settings are the file's, in degrees, and every flight starts at 30.
  const flaps = flapSettingsOf(file);
  assert.deepEqual(A.flaps.settings.map((s) => [s.at, s.reads]), [[0, 'Up'], [0.25, '10°'], [0.5, '20°'], [0.75, '30°'], [1, '40°']], 'the rocker reads degrees, as the real airplane sets them');
  assert.deepEqual(A.flaps.settings.map((s) => s.at * DEGREES.at(-1)), DEGREES, `each at its share of full: ${cite(BOOK.FLAP_SETTINGS)}`);
  assert.deepEqual(flaps.map((s) => s.at), A.flaps.settings.map((s) => s.at), 'at the settings the file\'s function has');
  assert.equal(A.flaps.settings[A.flaps.takeoff].reads, '30°');
  run(flight, 1);
  assert.equal(flight.get('fcs/pitch-trim-cmd-norm'), 0);
  assert.equal(flight.get('fcs/flap-pos-norm'), FLAPS[30], 'parked with the flaps at 30 degrees');
  // The flaps travel in 12 s and the gear in 12 to 18.
  const flapRate = Number(file.match(/<rate_limit> (\S+) <\/rate_limit>/)[1]);
  assert.ok(Math.abs(1 / flapRate - BOOK.FLAP_SECONDS.value) < 0.01, `the flaps travel in ${1 / flapRate} s: ${cite(BOOK.FLAP_SECONDS)}`);
  // The buffet band is this airplane's own stall, by the wing's angle; the state has the fuselage's.
  const set = flight.get('metrics/iw-rad') * DEG, wing = flight.get('simple/stall-angle-rad') * DEG, angle = wing - set, corner = flight.get('simple/corner-speed-kt');
  assert.ok(Math.abs(set - WING_SET.value) < 1e-9 && A.buffet.setDeg === WING_SET.value, `the wing is set ${set} degrees nose-up on the fuselage, and the buffet's band says so`);
  assert.ok(Math.abs(A.buffet.fullDeg - wing) < 0.05 && Math.abs(STALL_DEG - angle) < 0.05, `the buffet is full at the stall angle, the wing's ${wing}, the fuselage's ${angle}`);
  assert.ok(Math.abs(A.buffet.onsetDeg - wing / 1.07 ** 2) < 0.05, 'and begins 7% above the stall speed');
  assert.deepEqual([STALL_DEG, A.buffet.onsetDeg - set, -STALL_DEG, -(A.buffet.fullDeg + set)].map((deg) => Math.round(buffetOf(A.buffet, deg, 150) * 100) / 100), [1, 0, 0, 1], 'the shake by the wing\'s angle');
  assert.ok(Math.abs(A.trimsToDeg - angle) < 0.01, 'where JSBSim\'s own trim stops looking is the stall angle');
  assert.ok(Math.abs(corner - STALL_CLEAN.value * Math.sqrt(G_LIMIT.value)) < 0.01);
  assert.deepEqual(A.limits, { g: G_LIMIT.value, knots: NEVER_EXCEED.value }, 'the limits, reported and never enforced');
  assert.deepEqual(A.gauge, { label: 'RPM', from: 'propulsion/engine[0]/n2', idle: 30 });
  assert.equal(A.propellerRpm, 'fcs/propeller-rpm');
  assert.ok(Math.abs(A.gauge.idle / 100 - BOOK.IDLE_RPM.value[0] / BOOK.IDLE_RPM.value[1]) < 0.005, `its idle reading: ${cite(BOOK.IDLE_RPM)}`);
  // To pull request 4 "not yet in the app's list"; since 0.0.65 (pull request 5) in it, wearing the owner's model.
  assert.ok(LIST.some(({ aircraft }) => aircraft === A) && A.glb === './models/b26b.glb', 'in the app\'s list, wearing its model');
  report.line(`b26b: ${contacts.length} contact points, its three wheels first, the nosewheel first of them (it steers ${contacts[0].steer} degrees either way); the stall angle is ${f2(angle)} degrees of the fuselage's (the wing's ${f2(wing)}), the trim angle ${f2(flight.get('simple/trim-angle-rad') * DEG)}, corner speed ${f0(corner)} kt; the buffet from ${f1(A.buffet.onsetDeg - A.buffet.setDeg)} degrees; ${[...file.matchAll(/<property value="[^"]*"> simple\//g)].length} numbers in the file`);
  flight.dispose();
});

test('b26b: every number the shared physics asks for is declared once in the airplane\'s file, each with a comment, and nothing else is; a trim speed and a slowest trim speed for each of its five flap settings; the headline numbers are the book\'s and the owner\'s', () => {
  const aero = bytesOf(A, 'aircraft/simple/aero.xml').toString(), controls = bytesOf(A, 'aircraft/simple/controls.xml').toString();
  const listed = [...aero.slice(aero.indexOf('THE NUMBERS AN AIRPLANE\'S FILE DECLARES'), aero.indexOf('THE FLAP SETTINGS')).matchAll(/simple\/([a-z0-9-]+)/g)].map((m) => m[1]);
  const names = [...file.matchAll(/<property value="[^"]*"> simple\/([a-z0-9-]+) <\/property>/g)].map((m) => m[1]);
  const flaps = flapSettingsOf(file), ofTheFlaps = flaps.slice(1).map((s) => s.name.replace('simple/', ''));
  assert.deepEqual(flaps.map((s) => [s.at, s.name]), [[0, 'simple/trim-speed-kt'], [0.25, 'simple/trim-speed-flaps-10-kt'], [0.5, 'simple/trim-speed-flaps-20-kt'], [0.75, 'simple/trim-speed-flaps-30-kt'], [1, 'simple/trim-speed-flaps-40-kt']], 'its function has a trim speed for each of its five flap settings');
  assert.deepEqual(names.filter((name) => !ofTheFlaps.includes(name)).sort(), [...new Set(listed)].sort(), 'the file declares exactly the numbers aero.xml lists, and a trim speed for each of its other flap settings');
  assert.equal(new Set(names).size, names.length, 'each once');
  const read = new Set([...(aero + controls + file).replace(/<!--[^]*?-->/g, '').matchAll(/<(?:property|input)>\s*simple\/([a-z0-9-]+)\s*<\/(?:property|input)>/g)].map((m) => m[1]));
  for (const name of names) assert.ok(read.has(name), `simple/${name} is used`);
  // The copilot's numbers: a slowest trim speed for each setting; takeoff trim is the 30 degree trim speed.
  const copilot = [...file.matchAll(/<property value="[^"]*"> (copilot\/[a-z0-9-]+) <\/property>/g)].map((m) => m[1]);
  assert.deepEqual(copilot.sort(), A.assists.copilotTrim.slowest.map(([, name]) => name).sort());
  assert.deepEqual(A.assists.copilotTrim.slowest.map(([at]) => at), A.flaps.settings.map((s) => s.at), 'one for each setting');
  assert.equal(A.assists.copilotTrim.takeoff.knots, 'simple/trim-speed-flaps-30-kt', 'takeoff trim is the trim Simple Trim holds at 30 degrees');
  assert.equal(flaps[A.flaps.takeoff].name, A.assists.copilotTrim.takeoff.knots, 'which is the takeoff setting\'s in the file');
  assert.equal(A.assists.copilotTrim.takeoff.flaps, A.flaps.settings[A.flaps.takeoff].at, 'at the takeoff setting');
  // Clean and at 40 degrees the approach speed is 1.2 times the file's own stall, to a tenth; the three between are held to the stall as flown (the stall test).
  const tenth = (x) => Math.round(x * 10) / 10, slowest = A.assists.copilotTrim.slowest.map(([, name]) => declared(name));
  assert.deepEqual([slowest[0], slowest[4]], [tenth(APPROACH_FACTOR.value * STALL_CLEAN.value), tenth(APPROACH_FACTOR.value * STALL_LANDING.value)], `clean and at 40 degrees: ${cite(APPROACH_FACTOR)}`);
  assert.ok(slowest.every((knots, k) => k === 0 || knots < slowest[k - 1]), `slower with each setting: ${slowest.join(', ')}`);
  assert.deepEqual([declared('simple/stall-clean-kt'), declared('simple/stall-landing-kt'), declared('simple/g-limit'), declared('simple/g-limit-push'), declared('simple/lift-slope')],
    [STALL_CLEAN.value, STALL_LANDING.value, G_LIMIT.value, G_LIMIT_PUSH.value, BOOK.LIFT_SLOPE.value], 'the headline numbers are the book\'s and the plan\'s');
  // Its thrust acts at the centre of gravity's height, so the trim speeds as set are the owner's own.
  assert.deepEqual(flaps.map((s) => declared(s.name)), TRIM_SPEEDS.value, `the trim speeds are ${cite(TRIM_SPEEDS)}`);
  assert.equal(A.assists.trim.knots, TRIM_SPEEDS.value[0]);
  const [, , elevatorUp, elevatorDown, rudder] = BOOK.CONTROL_TRAVELS.value;
  assert.deepEqual([declared('simple/elevator-up-deg'), declared('simple/elevator-down-deg'), declared('simple/rudder-deg')], [elevatorUp, elevatorDown, rudder], `the travels: ${cite(BOOK.CONTROL_TRAVELS)}`);
  assert.deepEqual([declared('simple/drag-boards'), declared('simple/boards-pitch')], [0, 0], 'no speedbrakes');
  assert.deepEqual([declared('simple/brakes-hold'), declared('simple/brakes-start')], [1, 0.45], 'its brakes start at 0.45 of JSBSim\'s brake, as every airplane\'s');
  // What the airplane is: the wing, its setting, the inertias, the weight's two parts.
  const metric = (name, unit) => Number(file.match(new RegExp(`<${name} unit="${unit}"> (\\S+) </${name}>`))[1]);
  assert.deepEqual([metric('wingarea', 'FT2'), metric('wingspan', 'FT'), metric('wing_incidence', 'DEG')], [BOOK.WING_AREA.value, BOOK.WING_SPAN.value, WING_SET.value], 'the wing is the sheet\'s');
  assert.deepEqual(['ixx', 'iyy', 'izz'].map((axis) => metric(axis, 'SLUG\\*FT2')), BOOK.INERTIAS.value, 'the inertias are the sheet\'s estimates');
  // A comment stands before every number (or before the group it is the next of).
  const numbers = file.slice(file.indexOf('<system name="numbers">'), file.indexOf('</system>'));
  assert.ok([...numbers.matchAll(/<!--/g)].length >= 30, 'the numbers carry their comments');
  assert.doesNotMatch(file, /[A-Z]+_NOTE|NOSE_IN|MAIN_IN/, 'no note is left to fill in');
});

// ---- 2. It loads, and stands ----

/** Each leg's spring load, lb: how far it is pressed in times its stiffness (the file's), nosewheel first. */
const SPRINGS = [...file.matchAll(/<contact type="BOGEY"[^]*?<spring_coeff unit="LBS\/FT"> (\S+) <\/spring_coeff>/g)].map((m) => Number(m[1]));
const loads = (flight) => SPRINGS.map((spring, k) => spring * flight.get(`gear/unit[${k}]/compression-ft`));

for (const variant of VARIANTS) {
  test(`${variant}, b26b: it loads from its listed files and not without any one of them; "It stands level within 2° on its three wheels and moves under 1 ft in 10 s at idle with the brakes on"`, async () => {
    assert.ok(A.own && A.files.every((path) => path.startsWith('aircraft/b26b/') || path.startsWith('aircraft/simple/')), 'its files are FSG\'s own');
    const m = await moduleWith(A, variant), flight = Flight.start(m, A);
    for (const missing of A.files) {
      const without = await moduleWith(A, variant, A.files.filter((path) => path !== missing));
      assert.throws(() => Flight.start(without, A, { settleSeconds: 0 }), (error) => error instanceof Error && error.message.length > 0, `it loaded without ${missing}`);
    }
    const weight = flight.get('inertia/weight-lbs'), cg = ['x', 'y', 'z'].map((axis) => flight.get(`inertia/cg-${axis}-in`));
    report.line(`b26b, ${variant}: loads from ${A.files.join(', ')}; not without any one of them`);
    say(`${variant}: weight ${weight} lb (${cite(WEIGHT)}; within 5); centre of gravity as loaded ${cg.join(', ')} in from the file's origin (within 0.1)`);
    assert.ok(Math.abs(weight - WEIGHT.value) <= 5);
    assert.ok(cg.every((inches) => Math.abs(inches) <= 0.1));
    // Standing, as the game parks it.
    assert.ok(Math.abs(flight.fdm.simTime - SETTLE_SECONDS) < 1e-9, 'settled');
    const at = flight.where(), pitch = flight.get('attitude/theta-deg'), standing = P.seen(flight);
    assert.ok(Math.abs(at.aboveGroundFt - A.standingFt) < 0.01, `its centre of gravity stands ${at.aboveGroundFt} ft up; the settings say ${A.standingFt}`);
    assert.ok(Math.abs(pitch - A.standingPitchDeg) < 0.05, `it stands ${pitch} degrees nose up; the settings say ${A.standingPitchDeg}`);
    assert.deepEqual(standing.touching, A.contacts.slice(0, 3), 'on its three wheels and nothing else');
    assert.ok(Math.abs(pitch) <= STANDING_LEVEL_WITHIN.value, `level within 2 degrees (${pitch})`);
    assert.ok(!flight.startSets.some(([name]) => name === 'ic/theta-deg'), 'it stands level: its start has no angle');
    const lb = loads(flight), share = lb[0] / (lb[0] + lb[1] + lb[2]);
    assert.ok(Math.abs(lb[1] - lb[2]) < 5, 'the main legs share alike');
    assert.ok(Math.abs((lb[0] + lb[1] + lb[2]) / weight - 1) < 0.01, 'the three carry the weight');
    assert.equal(flight.get('fcs/flap-pos-norm'), FLAPS[30], 'parked with the flaps at 30 degrees');
    assert.equal(flight.controls.brake, true, 'brakes on');
    const ten = P.fly(flight, 10), then = flight.where(), movedFt = Math.hypot(then.north - at.north, then.east - at.east) / FT;
    assert.ok(movedFt < 1, `it moved ${movedFt} ft in 10 s`);
    assert.ok(ten.every((r) => r.touching.length === 3), 'still on its three wheels');
    say(`${variant}: it stands with its centre of gravity ${f4(at.aboveGroundFt)} ft up, ${f3(pitch)} degrees nose up (the line: level within ${STANDING_LEVEL_WITHIN.value}), on ${standing.touching.join(', ')} and nothing else; the springs carry ${lb.map(f0).join(', ')} lb, the nose leg ${f1(share * 100)}%; idling at ${f0(flight.get('propulsion/engine[0]/thrust-lbs'))} lb an engine with the brakes on it moved ${f3(movedFt)} ft in 10 s (the line: under 1)`);
    flight.dispose();
  });
}

test('b26b: it loads in native JSBSim from its listed files: the shared physics and the shared control run load from the folder beside the airplane\'s', () => {
  // As the other three: a folder holding only its listed files, and each one left out but the shared physics,
  // without which native JSBSim v1.3.3 ends the whole process.
  const leftOut = A.files.filter((path) => path !== 'aircraft/simple/aero.xml');
  const cases = [['all', A.files], ...leftOut.map((missing) => [`without ${missing}`, A.files.filter((path) => path !== missing)])];
  const scenarios = cases.map(([, files], i) => ({
    name: `simple-b26b-files-${i}`, root: rootWith(A, `simple-b26b-files-${i}`, files), dt: DT, model: A.model,
    sets: [['ic/h-agl-ft', A.standingFt], ['propulsion/set-running', -1], ['propulsion/fuel_freeze', 1]],
    outs: ['inertia/weight-lbs', 'inertia/cg-x-in', 'inertia/cg-z-in', 'propulsion/engine[0]/thrust-lbs', 'propulsion/engine[1]/thrust-lbs', 'simple/stall-angle-rad', 'metrics/iw-rad', 'simple/pitch-gearing', 'attitude/theta-deg', A.propellerRpm], outGear: true, steps: 120,
  }));
  const runs = runNative(scenarios, 'simple-b26b-files');
  for (const [i, { meta, trace }] of runs.entries()) {
    say(`native, ${cases[i][0]}: ${meta.stage === 'done' ? `loaded and ran ${meta.stepsDone} steps` : `stopped at "${meta.stage}": ${meta.message.split('\n').find((line) => /Could not open|No filename/.test(line))?.replace(/\S*\/roots\//, '') ?? meta.message.split('\n')[0]}`}`);
    if (i > 0) { assert.ok(!meta.loaded && meta.stage === 'load' && meta.message.length > 0, `native JSBSim loaded it ${cases[i][0]}`); continue; }
    assert.ok(meta.loaded && meta.stage === 'done' && meta.stepsDone === 120, `native JSBSim: ${meta.stage}: ${meta.message}`);
    const last = [...trace.data.subarray((trace.rows - 1) * trace.columns.length)], number = (name) => last[trace.columns.indexOf(name)];
    assert.equal(number('inertia/weight-lbs'), WEIGHT.value, 'the weight reads back');
    assert.ok(Math.abs(number('inertia/cg-x-in')) <= 0.1 && Math.abs(number('inertia/cg-z-in')) <= 0.1, 'the centre of gravity reads back');
    assert.ok(number('propulsion/engine[0]/thrust-lbs') > 100 && number('propulsion/engine[1]/thrust-lbs') > 100 && number(A.propellerRpm) > 100, 'both engines idling, the propellers turning');
    assert.deepEqual([0, 1, 2].map((k) => number(`gear/unit[${k}]/WOW`)), [1, 1, 1], 'on its wheels');
    assert.ok(Math.abs(number('attitude/theta-deg')) < 1, 'level, as it stands');
    assert.ok(Math.abs(number('simple/stall-angle-rad') * DEG - A.buffet.fullDeg) < 0.05 && Math.abs(number('metrics/iw-rad') * DEG - A.buffet.setDeg) < 1e-9 && number('simple/pitch-gearing') === 1, 'the shared physics and control run are loaded');
  }
});

// ---- 3. The speeds a pilot flies by ----

const tellStall = (s) => {
  const h = s.held, a = s.after;
  return `the stick reaches full back at ${f1(s.fullBackAt.kt)} kt; held ${f0(h.seconds ?? 5)} s: ${h.stalledAtTheEnd ? 'stalled' : 'NOT stalled'} at the end (stalled for ${f0(h.stalledShare * 100)}% of it; angle of attack ${f1(h.alpha[0])} to ${f1(h.alpha[1])} degrees, ${f0(h.kt[0])} to ${f0(h.kt[1])} kt, the nose ${f0(h.nose[0])} to ${f0(h.nose[1])} degrees up, ${f0(h.fpm[0])} to ${f0(h.fpm[1])} ft/min, banked ${f0(h.mostBank)} degrees at the most)`
    + (s.sloppy ? `; then full right tilt too: banked ${f0(s.sloppy.end.bank)} degrees after 5 s (${f0(s.sloppy.mostBank)} at most), still ${s.sloppy.stalledAtTheEnd ? 'stalled' : 'NOT stalled'}` : '')
    + `; let go: flying again after ${f2(a.flying)} s, ${a.uprightThen ? 'upright then' : `NOT upright then (flying and upright after ${f2(a.upright)} s)`}; ${f0(a.lostFt)} ft lost to 5 s after that, the nose down to ${f0(a.lowestNose)} degrees`;
};
/** The stall flights: every one from level flight at 8,000 ft; the gear down with any flap. */
const STALLS = [[0, { fromKt: 135 }], [10, { fromKt: 130, gear: true, flaps: FLAPS[10] }], [20, { fromKt: 125, gear: true, flaps: FLAPS[20] }], [30, { fromKt: 120, gear: true, flaps: FLAPS[30] }], [40, { fromKt: 115, gear: true, flaps: FLAPS[40] }]]
  .map(([degrees, how]) => [degrees, { ...how, heightFt: 8000 }]);
const nameOf = (degrees) => (degrees ? `with the gear down and the flaps at ${degrees} degrees` : 'clean');

test('b26b: "Stall, idle, a knot a second: 107 knots clean and 90 with gear and flaps at 40°, each within 10%. At 10°, 20° and 30°: reported. Full back tilt held stalls it; let go, it is flying again within 3 s."; the copilot\'s slowest trim speeds are 1.2 times the stall as flown, to a tenth of a knot', async () => {
  const m = await module(), slowest = A.assists.copilotTrim.slowest.map(([, name]) => declared(name)), flown = [];
  for (const [k, [degrees, how]] of STALLS.entries()) {
    const s = P.stallSpeed(m, A, how), ref = degrees === 0 ? STALL_CLEAN : degrees === 40 ? STALL_LANDING : null, name = nameOf(degrees);
    flown.push(s.kt);
    report.line(`b26b: the stall ${name}, idle, slowing a knot a second by the nose from level flight at ${f0(s.fromKt)} kt and 8,000 ft: the angle of attack passes ${f2(s.angle)} degrees at ${f2(s.kt)} kt (${f2(s.g)} g, the nose ${f1(s.pitch)} degrees up, descending ${f0(-s.fpm)} ft/min, slowing ${f2(s.knotsASecond)} kt a second over the last 10 s); 1.2 times it is ${f2(APPROACH_FACTOR.value * s.kt)} kt, and the copilot's slowest trim speed there is ${slowest[k]}${ref ? '' : ' (reported)'}`);
    assert.ok(s.knotsASecond > 0.7 && s.knotsASecond < 1.3, `slowing a knot a second (${s.knotsASecond})`);
    // The approach speed is 1.2 times the stall, to a tenth of a knot: the file's own stall clean and at 40 degrees, the stall as flown between.
    if (ref === null) assert.ok(Math.abs(slowest[k] - APPROACH_FACTOR.value * s.kt) <= 0.05 + 1e-9, `the slowest trim speed ${name}, ${slowest[k]} kt, is 1.2 times the stall as flown (${APPROACH_FACTOR.value * s.kt})`);
    if (ref === null) continue;
    const level = P.levelStall(m, A, how), held = P.powerOffStall(m, A, how);
    say(`reference ${cite(ref)}; within 10%: ${band(ref.value)}`);
    say(`holding its height at idle instead it slows ${f1(level.knotsASecond)} kt a second and stalls at ${f1(level.at.kt)} kt with the nose ${f1(level.at.pitch)} degrees up`);
    say(`the power-off stall ${name}, from 8,000 ft: ${tellStall(held)}`);
    assert.ok(within(s.kt, ref.value), `${s.kt} kt`);
    assert.ok(held.held.stalledAtTheEnd, 'full back tilt held stalls it');
    assert.ok(held.after.flying !== null && held.after.flying <= 3, `flying again within 3 s (${held.after.flying})`);
    assert.ok(held.after.uprightThen, 'upright as it is flying again');
  }
  say(`for the flight card, the stall as flown and 1.2 times it: ${STALLS.map(([degrees], k) => `${degrees ? `${degrees} degrees` : 'Up'} ${f1(flown[k])} and ${f1(APPROACH_FACTOR.value * flown[k])} kt`).join('; ')}; the owner's final, ${TRIM_SPEEDS.value[4]} kt at 40 degrees, is ${f2(TRIM_SPEEDS.value[4] / flown[4])} times the stall there`);
});

test('b26b: "Full back tilt still stalls it with the flaps at 40°, whatever its flap pitch."', async () => {
  const how = STALLS[4][1], pitch = declared('simple/flaps-pitch');
  report.line(`b26b: full back tilt held with the gear down and the flaps at 40 degrees (the flap pitch ${pitch}, full back tilt at ${declared('simple/full-back-over-stall')} times the stall angle):`);
  for (const [name, m] of [[`as the file is`, await module()], ['with flaps that do not pitch', await scratch({ 'simple/flaps-pitch': 0 })]]) {
    const five = P.powerOffStall(m, A, how), ten = P.powerOffStall(m, A, { ...how, hold: 10 });
    say(`${name}: held 5 s, ${five.held.stalledAtTheEnd ? 'stalled' : 'NOT stalled'} at the end (stalled for ${f0(five.held.stalledShare * 100)}% of it); held 10 s, ${ten.held.stalledAtTheEnd ? 'stalled' : 'NOT stalled'} at the end (${f0(ten.held.stalledShare * 100)}% of it; the angle of attack ${f1(ten.held.alpha[0])} to ${f1(ten.held.alpha[1])} degrees of ${f1(STALL_DEG)}, ${f0(ten.held.fpm[0])} ft/min at the most); let go, flying again after ${f2(ten.after.flying)} s`);
    assert.ok(five.held.stalledAtTheEnd && ten.held.stalledAtTheEnd, `${name}: full back tilt held stalls it`);
    assert.ok(ten.held.stalledShare >= 0.95, `${name}: and keeps it stalled (${ten.held.stalledShare} of 10 s)`);
    assert.ok(ten.after.flying !== null && ten.after.flying <= 3, `${name}: let go, flying again within 3 s`);
  }
});

/** A steady climb at full throttle, a speed held with the nose by an unhurried hand, from level flight: the climb rate over the last 30 s. */
function climbAt(m, heightFt, knots, seconds = 120, how = {}, throttle = 1) {
  const flight = P.inTheAir(m, A, heightFt, knots, how), nose = P.seen(flight).pitch;
  let trim = flight.trimmed.pitch, lean = 0;
  const rows = P.fly(flight, seconds, (r) => {
    const fast = r.kt - knots;
    lean = P.clamp(lean + 0.08 * DT * fast, -30, 30);
    const off = nose + lean + P.clamp(0.4 * fast, -6, 6) - r.pitch;
    trim = P.clamp(trim + 0.02 * DT * off, -1, 1);
    return { throttle, pitch: P.clamp(trim + 0.05 * off - 0.03 * r.pitchRate, -1, 1), roll: P.wingsLevel(r) };
  });
  flight.dispose();
  const last = rows.filter((r) => r.t >= rows.at(-1).t - 30);
  return { knots, rows, fpm: mean(last, (r) => r.fpm), kt: [least(last, (r) => r.kt), most(last, (r) => r.kt)], ft: [last[0].ft, last.at(-1).ft], nose: mean(last, (r) => r.pitch), mach: last.at(-1).mach };
}

test('b26b: "Top speed at 5,000 ft: 241 knots true within 10%. Reported: the speed at 16,000 ft beside 261, the climb at sea level beside 1,500 ft/min, the ceiling beside 23,500 ft."', async () => {
  const m = await module(), top = (heightFt, knots) => { const up = P.topSpeed(m, A, { heightFt, knots, seconds: 600 }); return { ...up, ktas: up.mach * THRUST.speedOfSoundFps(heightFt) / 1.6878 }; };
  const up = top(5000, 200);
  report.line(`b26b: top speed, full throttle, level at 5,000 ft: ${f1(up.ktas)} kt true (${f1(up.kt)} kt calibrated; still changing ${f3(up.knotsASecond)} kt a second after ${f0(up.seconds)} s; height ${f0(up.low)} to ${f0(up.high)} ft). Reference ${cite(TOP_SPEED)}; within 10%: ${band(TOP_SPEED.value)}`);
  assert.ok(up.low > 4800 && up.high < 5200, 'level');
  assert.ok(Math.abs(up.knotsASecond) < 0.1, `it has stopped speeding up (${up.knotsASecond} kt a second)`);
  assert.ok(within(up.ktas, TOP_SPEED.value), `${up.ktas} kt true`);
  const high = top(16000, 150), low = top(500, 220);
  say(`reported: level at 16,000 ft, ${f1(high.ktas)} kt true (${f1(high.kt)} calibrated), beside ${cite(TOP_SPEED_HIGH)}: ${f0((1 - high.ktas / TOP_SPEED_HIGH.value) * 100)}% low. The engine's one blower holds its power to ${feet(BOOK.FULL_POWER_TO.value)} ft and has no high blower (aircraft/b26b/Engines/R2800.xml). Level at 500 ft: ${f1(low.kt)} kt (${f1(low.ktas)} true); the limit reported: ${cite(NEVER_EXCEED)}`);
  const climbs = [130, 150, 170].map((knots) => climbAt(m, 1000, knots)), best = climbs.reduce((a, b) => (b.fpm > a.fpm ? b : a));
  say(`the climb, reported: full throttle from 1,000 ft, clean, at ${climbs.map((c) => `${c.knots} kt ${f0(c.fpm)} ft/min (through ${f0(c.ft[0])} to ${f0(c.ft[1])} ft, the nose ${f0(c.nose)} degrees up)`).join(', ')}; the best ${f0(best.fpm)} ft/min at ${best.knots} kt. Beside it: ${cite(CLIMB)}; all of the game's throttle is takeoff power`);
  assert.ok(climbs.every((c) => Number.isFinite(c.fpm) && c.fpm > 0), 'it climbs');
  // The ceiling: one long climb from 22,000 ft, to where it is down to 100 ft/min.
  const long = climbAt(m, 22000, 122, 1500).rows, t0 = long[0].t, windows = [];
  for (let t = 30; t <= 1500; t += 30) { const w = long.filter((r) => r.t - t0 > t - 30 && r.t - t0 <= t); windows.push({ t, ft: mean(w, (r) => r.ft), fpm: mean(w, (r) => r.fpm) }); }
  const ceiling = windows.find((w) => w.fpm < 100) ?? null;
  say(`the ceiling, reported: one climb at full throttle from 22,000 ft at 122 kt calibrated: ${[60, 300, 600, 900].map((t) => windows.find((w) => w.t === t)).map((w) => `${f0(w.fpm)} ft/min through ${feet(Math.round(w.ft / 100) * 100)} ft`).join(', ')}; down to 100 ft/min at ${ceiling === null ? `a height it has not reached after 25 minutes (${f0(windows.at(-1).ft)} ft)` : `about ${feet(Math.round(ceiling.ft / 100) * 100)} ft, ${f0(ceiling.t / 60)} minutes on`}. Beside it: ${cite(CEILING)}`);
  assert.ok(windows.every((w) => Number.isFinite(w.fpm)), 'the climb was flown');
});

// ---- 4. Common sense on energy ----

test('b26b: "Full back tilt at 220 knots: 3.0 g within 0.3, never over 3.3. Full back tilt at 150 knots stalls it."', async () => {
  const m = await module(), limit = G_LIMIT.value, at = (knots, stick = 1) => P.pull(m, A, { heightFt: 2000, knots, stick, throttle: 1 });
  const fast = at(220), slow = at(150);
  report.line('b26b: full back tilt from level flight at 2,000 ft, full throttle, wings level, 4 s:');
  say(`at 220 kt: ${f2(fast.mostG)} g at most, ${f2(fast.heldG)} g held from 1 to 2 s in, ${fast.stalledAfter === null ? 'never stalled' : `stalled after ${f2(fast.stalledAfter)} s as it slows below corner speed`} (angle of attack ${f1(fast.mostAlpha)} at most, ${f0(fast.ktAfter)} kt after the 4 s); reference ${cite(G_LIMIT)}; ${cite(G_WITHIN)}; ${cite(G_MOST)}`);
  say(`at 150 kt: stalled after ${f2(slow.stalledAfter)} s at ${f2(slow.stalledG)} g, the most g before then ${f2(slow.mostGBeforeStall)} and in all ${f2(slow.mostG)}`);
  for (const knots of [174, 185, 200, 230]) { const p = at(knots); say(`reported, at ${knots} kt: ${f2(p.mostG)} g at most, ${f2(p.heldG)} held, ${p.stalledAfter === null ? 'never stalled' : `stalled after ${f2(p.stalledAfter)} s at ${f2(p.stalledG)} g`}`); }
  for (const knots of [150, 220]) { const p = at(knots, -1); say(`reported, full forward tilt at ${knots} kt: ${f2(p.heldG)} g held from 1 to 2 s in (${cite(G_LIMIT_PUSH)})`); }
  for (const knots of [174, 200, 220]) { const s = P.stickStep(m, A, { heightFt: 2000, knots, more: 0.05 }); say(`reported, a step of 5% of the stick at ${knots} kt: ${f2(s.g0)} to ${f2(s.g)} g, ${f2(s.most)} at the most: ${f0(s.overshoot * 100)}% of overshoot`); }
  assert.ok(Math.abs(fast.mostG - limit) <= G_WITHIN.value, `the most g at 220 kt: ${fast.mostG}`);
  assert.ok(Math.abs(fast.heldG - limit) <= G_WITHIN.value, `the g held at 220 kt: ${fast.heldG}`);
  assert.ok(fast.mostG <= G_MOST.value, `never over 3.3 (${fast.mostG})`);
  assert.ok(slow.stalledAfter !== null, 'at 150 kt it stalls');
  assert.ok(slow.mostG < limit, `and never reaches 3.0 g (${slow.mostG})`);
});

test('b26b: "A full-back level turn through 180° from 200 knots at full power ends at least 15 knots slower. A 45° banked level turn at 174 knots holds its speed with power to spare. A loop from 250 knots is reported: over the top, or not."', async () => {
  const m = await module(), slowestKt = STALL_CLEAN.value;
  const t = P.levelTurn(m, A, { heightFt: 5000, knots: 200, throttle: 1, stick: 1 });
  report.line(`b26b: a hard turn, full back tilt from ${f1(t.from.kt)} kt at 5,000 ft at full throttle: through 180 degrees in ${f1(t.seconds)} s, out at ${f1(t.out?.kt)} kt (${f1(t.from.kt - (t.out?.kt ?? NaN))} lost; the line: at least ${TURN_LOSES.value}), ${f2(t.mostG)} g at most and ${f2(t.out?.g)} coming out, stalled for ${f1(t.stalledFor)} s of it; height ${f0(t.low)} to ${f0(t.high)} ft`);
  assert.ok(t.out, 'it got round');
  assert.ok(Math.abs(t.from.kt - 200) < 1 && Math.abs(t.from.ft - 5000) < 1, 'from 200 kt at 5,000 ft');
  assert.ok(t.low >= 4500 && t.high <= 5500, 'level: within 500 ft all the way round');
  assert.ok(t.out.kt <= t.from.kt - TURN_LOSES.value, 'at least 15 kt slower');

  // "A 45° banked level turn at 174 knots holds its speed with power to spare"
  const knots = TRIM_SPEEDS.value[0];
  for (const bank of [30, 45, 60]) {
    const flight = P.inTheAir(m, A, 5000, knots), hold = P.levelPilot(5000, flight.trimmed.pitch), cruise = flight.trimmed.throttle;
    let power = cruise;
    const rows = P.fly(flight, 90, (r) => { power = P.clamp(power + 0.006 * DT * (knots - r.kt), 0, 1); return { throttle: P.clamp(power + 0.03 * (knots - r.kt), 0, 1), pitch: hold(r), roll: P.bankTo(r, bank) }; });
    const last = rows.filter((r) => r.t >= rows.at(-1).t - 20), throttle = flight.controls.throttle;
    flight.dispose();
    say(`${bank === 45 ? 'the 45 degree banked turn' : `reported, banked ${bank} degrees`} at ${knots} kt and 5,000 ft, 90 s: ${span(last, (r) => r.kt)} kt over the last 20 s at ${f2(mean(last, (r) => r.g))} g, banked ${f1(mean(last, (r) => r.bank))} degrees, the throttle at ${f0(throttle * 100)}% (level flight takes ${f0(cruise * 100)}%); height ${span(rows, (r) => r.ft, f0)} ft`);
    if (bank !== 45) continue;
    assert.ok(least(last, (r) => r.kt) > knots - 2 && most(last, (r) => r.kt) < knots + 2, 'it holds its speed');
    assert.ok(Math.abs(mean(last, (r) => r.bank) - 45) < 1.5 && least(rows, (r) => r.ft) > 4800 && most(rows, (r) => r.ft) < 5200, 'banked 45 degrees, level');
    assert.ok(throttle < 0.9, `with power to spare (the throttle at ${throttle})`);
  }

  // "A loop from 250 knots is reported": entered from a shallow dive, since it cannot fly level that fast.
  for (const [name, stick] of [['full back tilt', 1], ['0.8 of it', 0.8]]) {
    const flight = P.inTheAir(m, A, 6000, 220), angle = P.stallAngle(flight), level = flight.trimmed.pitch;
    let entry = null, onItsBack = false, top = null, stalled = null, slowest = Infinity, mostG = 0, noseHighest = -Infinity, highest = -Infinity;
    P.fly(flight, 120, (r) => {
      if (entry === null) {
        if (r.kt < 250) return { throttle: 1, pitch: P.clamp(level + 0.08 * (-12 - r.pitch) - 0.03 * r.pitchRate, -1, 1), roll: P.wingsLevel(r) };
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
    assert.ok(entry !== null && Math.abs(entry.kt - 250) < 1, 'it was entered at 250 kt');
    const over = top !== null && Math.abs(top.bank) > 150 && stalled === null && slowest >= slowestKt;
    say(`the loop, reported, ${name} held from ${f0(entry.kt)} kt (reached in a 12 degree dive at full throttle, at ${f0(entry.ft)} ft with the nose ${f0(-entry.pitch)} degrees down): ${over ? 'over the top' : 'NOT over the top'}: ${top ? `on its back with the nose on the horizon after ${f1(top.t - entry.t)} s at ${f0(top.kt)} kt` : `the nose got ${f0(noseHighest)} degrees up and no further`}; the slowest ${f0(slowest)} kt; ${stalled ? `stalled at ${f0(stalled.kt)} kt with the nose ${f0(stalled.pitch)} degrees up` : 'never stalled'}; ${f0(highest - entry.ft)} ft gained; ${f1(mostG)} g at most (over the top: never stalled and never slower than its ${slowestKt} kt stall speed)`);
  }
});

test('b26b: "Roll, full tilt at 130 knots: 27° a second within 10%. At 195 knots: reported beside NACA\'s 31."', async () => {
  const m = await module(), roll = P.rollRate(m, A, { heightFt: 2000, knots: 130 });
  report.line(`b26b: full tilt from level flight at 130 kt and 2,000 ft: ${f1(roll.dps)} degrees a second (the mean from 1.5 to 3 s), ${f2(roll.mostSlip)} degrees of sideslip at the most. Reference ${cite(ROLL_RATE)}; within 10%: ${band(ROLL_RATE.value)}`);
  const fast = P.rollRate(m, A, { heightFt: 2000, knots: 195 });
  say(`reported, at 195 kt: ${f1(fast.dps)} degrees a second, beside ${cite(ROLL_RATE_FAST)}`);
  for (const [knots, how] of [[174, {}], [220, {}]]) say(`reported, at ${knots} kt: ${f1(P.rollRate(m, A, { heightFt: 2000, knots, ...how }).dps)} degrees a second`);
  for (const [name, knots, how] of [['174 kt clean', 174, {}], ['130 kt with the gear down and the flaps at 30 degrees', 130, { flaps: FLAPS[30], gear: true }], ['122 kt with the gear down and the flaps at 40', 122, { flaps: 1, gear: true }]]) {
    const flight = P.inTheAir(m, A, 3000, knots, { controls: how }), power = flight.trimmed.throttle, stick = flight.trimmed.pitch;
    let reached = null;
    const rows = P.fly(flight, 12, (r, t) => { if (reached === null && r.bank >= 30) reached = t; return { throttle: power, pitch: stick, roll: reached === null ? 1 : 0 }; });
    flight.dispose();
    say(`reported, full tilt to 30 degrees of bank at ${name}, then let go: there in ${f2(reached)} s; the most sideslip ${f2(most(rows, (r) => Math.abs(r.slip)))} degrees; banked ${f1(rows.at(-1).bank)} degrees 12 s on`);
  }
  assert.ok(within(roll.dps, ROLL_RATE.value), `${roll.dps} degrees a second`);
});

// ---- 5. The trims ----

/** Phone level: started level and steady at a speed in a configuration by JSBSim's own trim, the stick let go, the throttle left (or one given); the last 100 s, two swings of its long motion and more. */
function phoneLevel(m, { knots, gear = false, flaps = 0, heightFt = 2000, seconds = 210, throttle = null }) {
  const flight = P.inTheAir(m, A, heightFt, knots, { controls: { gear, flaps } }), power = throttle ?? flight.trimmed.throttle, stick = flight.trimmed.pitch, nose = P.seen(flight).pitch;
  const rows = P.fly(flight, seconds, () => ({ throttle: power, gear, flaps, pitch: 0, roll: 0 }));
  flight.dispose();
  const last = rows.filter((r) => r.t >= rows.at(-1).t - 100), kt = mean(last, (r) => r.kt);
  // Its long motion's time: between the speed's upward passes of that mean.
  const passes = rows.filter((r, i) => i > 0 && rows[i - 1].kt < kt && r.kt >= kt).map((r) => r.t), swing = passes.length > 2 ? (passes.at(-1) - passes[0]) / (passes.length - 1) : null;
  return { stick, power, nose, kt, swing, slow: least(last, (r) => r.kt), fast: most(last, (r) => r.kt), fpm: mean(last, (r) => r.fpm), ft: mean(last, (r) => r.ft), all: [least(rows, (r) => r.kt), most(rows, (r) => r.kt)] };
}

test('b26b: "Simple Trim, phone level, a mean over two swings of its long motion: 174, 145, 135, 130 and 122 knots, each within 5."', async () => {
  const m = await module(), [clean, at10, at20, at30, at40] = TRIM_SPEEDS.value, by = TRIM_WITHIN.value;
  report.line(`b26b: Simple Trim, phone level for three minutes and a half from level flight at 2,000 ft, the throttle left where level flight had it (${cite(TRIM_SPEEDS)}; the mean of the last 100 s, and every speed of them, within ${by} kt):`);
  for (const [name, knots, how] of [['clean', clean, {}], ['10 degrees', at10, { flaps: FLAPS[10] }], ['20 degrees', at20, { flaps: FLAPS[20] }], ['30 degrees', at30, { flaps: FLAPS[30] }], ['30 degrees, gear down', at30, { flaps: FLAPS[30], gear: true }], ['gear down and 40 degrees', at40, { flaps: 1, gear: true }]]) {
    const p = phoneLevel(m, { knots, ...how });
    say(`${name}, from ${knots} kt: ${f1(p.kt)} kt (${f1(p.slow)} to ${f1(p.fast)} over the last 100 s, ${f1(p.all[0])} to ${f1(p.all[1])} in all; its long swing ${f0(p.swing)} s), ${f0(p.fpm)} ft/min; level flight at ${knots} kt there takes ${f0(p.power * 100)}% throttle (RPM ${f0(rpmAt(p.power))}%), the stick at ${f4(p.stick)} and the nose ${f1(p.nose)} degrees up`);
    assert.ok(Math.abs(p.kt - knots) <= by && p.slow >= knots - by && p.fast <= knots + by, `${name}: ${p.kt} kt (${p.slow} to ${p.fast})`);
    assert.ok(p.swing === null || 2 * p.swing <= 100, 'the mean is over two swings and more');
  }
  // 30 and 40 degrees down the final they are flown on: the power a 3 degree final takes, from 6,000 ft.
  for (const [name, knots, flaps] of [['30 degrees', at30, FLAPS[30]], ['40 degrees', at40, 1]]) {
    const final = P.onFinal(m, A, { knots, flaps }), p = phoneLevel(m, { knots, flaps, gear: true, heightFt: 6000, throttle: final.throttle });
    const path = Math.asin(p.fpm / 60 / (p.kt * 1.6878 * Math.sqrt(1 / THRUST.densityRatio(p.ft)))) * DEG;
    say(`down final with the gear down and the flaps at ${name}, the phone level and the power a 3 degree final at ${knots} kt takes (${f0(final.throttle * 100)}% throttle): ${f1(p.kt)} kt (${f1(p.slow)} to ${f1(p.fast)} over the last 100 s), ${f0(p.fpm)} ft/min, a ${f1(-path)} degree path`);
    assert.ok(Math.abs(p.kt - knots) <= by, `${name} down final: ${p.kt} kt`);
    assert.ok(path < -2.5 && path > -3.5, `and it is a final: a ${-path} degree path`);
  }
});

test('b26b, reported for the flight card, no pass or fail: "the nose against the flight path at 174 knots clean and on a 3° final; the power and the sink on a 3° final at 130 knots with 30° and at 122 with 40°"', async () => {
  const m = await module(), [clean, , , at30, at40] = TRIM_SPEEDS.value;
  const level = P.inTheAir(m, A, 2000, clean), cruise = P.seen(level), power = level.trimmed.throttle;
  level.dispose();
  report.line(`b26b, for the flight card: level at ${clean} kt clean at 2,000 ft the nose is ${f1(cruise.alpha)} degrees above the flight path (its wing is set ${WING_SET.value} degrees on the fuselage), at ${f0(power * 100)}% throttle (RPM ${f0(rpmAt(power))}%)`);
  for (const [name, knots, flaps] of [['30 degrees', at30, FLAPS[30]], ['40 degrees', at40, 1]]) {
    const final = P.onFinal(m, A, { knots, flaps });
    say(`a 3 degree final at ${knots} kt with the gear down and the flaps at ${name}: the nose ${f1(Math.abs(final.alpha))} degrees ${final.alpha < 0 ? 'below' : 'above'} the flight path, ${f1(Math.abs(final.nose))} ${final.nose < 0 ? 'below' : 'above'} the horizon; ${f0(final.throttle * 100)}% throttle (RPM ${f0(rpmAt(final.throttle))}%); sinking ${f0(-final.fpm)} ft/min`);
    assert.ok(Number.isFinite(final.fpm) && Math.abs(final.kt - knots) < 3, 'the final was flown');
  }
  for (const [name, knots, how] of [['10 degrees, gear up', TRIM_SPEEDS.value[1], { flaps: FLAPS[10] }], ['20 degrees, gear up', TRIM_SPEEDS.value[2], { flaps: FLAPS[20] }], ['30 degrees, gear down', at30, { flaps: FLAPS[30], gear: true }], ['40 degrees, gear down', at40, { flaps: 1, gear: true }]]) {
    const f = P.inTheAir(m, A, 2000, knots, { controls: how }), r = P.seen(f), throttle = f.trimmed.throttle;
    f.dispose();
    say(`level at ${knots} kt at ${name}: the nose ${f1(Math.abs(r.alpha))} degrees ${r.alpha < 0 ? 'below' : 'above'} the flight path, ${f0(throttle * 100)}% throttle (RPM ${f0(rpmAt(throttle))}%)`);
  }
  say(`pull request 4 holds the takeoff: ${cite(ROTATION)}; ${cite(LIFTOFF)}`);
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
/** "His trim is never nose-up to slower than the approach speed there": what the watch saw, over every flight of this file that flies Advanced Trim. */
const WATCH = { steps: 0, noseUp: 0, noseDown: 0, slowestHeld: Object.fromEntries(SLOWEST.map(([flaps]) => [flaps, Infinity])) };

/**
 * Flies like the checkride's `fly`, and on a flight that flies Advanced Trim watches every step for the slowest
 * trim speed, as the other airplanes' tests do. Each row is what the pilot saw, and after the step: the stick
 * sent, the tilt that holds it (degrees, back positive), the copilot's trim and what the flight says of it.
 */
function fly(flight, seconds, pilot = () => null) {
  const rows = [], watched = flight.copilotTrim, slope = declared('simple/lift-slope'), stall = declared('simple/stall-clean-kt'), set = flight.get('metrics/iw-rad');
  for (let k = 0; k < Math.round(seconds / DT); k++) {
    const r = P.seen(flight), controls = pilot(r, k * DT);
    if (controls === false) break;
    if (controls) flight.fly(controls);
    const was = watched ? trimOf(flight) : 0, flaps = flight.get('fcs/flap-pos-norm'), lift = watched ? slope * (r.alpha / DEG + set) + flight.get('simple/lift-flaps') : 0;   // the wing's angle: the fuselage's and its setting
    assert.equal(flight.step(1), 0, `JSBSim stopped: ${flight.fdm.lastError()}`);
    assert.equal(flight.ended, null, 'the flight goes on');
    const trim = watched ? trimOf(flight) : null, says = flight.trim, up = watched && trim > was && !r.onWheels && !says.has;   // the Trim button's trim is the pilot's own
    if (watched) {
      WATCH.steps++;
      if (trim < was) WATCH.noseDown++;
      if (up) {
        WATCH.noseUp++;
        const slowest = slowestAt(flaps), mostLift = flight.get('simple/lift-max') * (stall / slowest) ** 2;
        assert.ok(lift <= mostLift + 1e-9, `he trimmed nose-up at ${r.kt} kt with the wing asked for ${lift} of lift: more than level flight at ${slowest} kt takes (${mostLift})`);
        if (flight.get('fcs/flap-pos-norm') === flaps) {
          assert.ok(says.knots >= slowest - 1e-6, `he trimmed nose-up to ${says.knots} kt, flaps ${flaps}: slower than ${slowest}`);
          if (flaps in WATCH.slowestHeld) WATCH.slowestHeld[flaps] = Math.min(WATCH.slowestHeld[flaps], says.knots);
        }
      }
    }
    const sent = flight.controls.pitch;
    rows.push({ ...r, sent, tilt: tiltForPitchStick(sent), trim, up, says, flaps: flight.get('fcs/flap-pos-norm') });
  }
  return rows;
}
/** The level pilot's hands through the tilt, from the stick the flight was trimmed with. */
const levelHands = (flight, heightFt) => { const level = P.levelPilot(heightFt, wantedFor(flight.trimmed.pitch)); return (r) => throughTheTilt(level(r)); };

test('b26b: "Advanced Trim: level at 220 knots from the clean setting, the forward tilt is under 4° within 15 s; slowed at idle at each flap setting, his trim is never nose-up to slower than the approach speed there."', async () => {
  const m = await module(), heightFt = 2000, knots = 220;
  const flight = P.inTheAir(m, A, heightFt, knots, { copilotTrim: true }), power = flight.trimmed.throttle, held = tiltForPitchStick(flight.trimmed.pitch), hands = levelHands(flight, heightFt);
  assert.ok(flight.copilotTrim && flight.trim !== null, 'the flight flies Advanced Trim');
  const rows = fly(flight, 25, (r) => ({ throttle: power, pitch: hands(r), roll: P.wingsLevel(r) }));
  const first = rows.findIndex((r) => r.trim !== 0) * DT, under4 = rows.findIndex((r) => Math.abs(r.tilt) < 4) * DT, inside = (rows.findLastIndex((r) => Math.abs(r.tilt) >= 2.5) + 1) * DT, at15 = rows[Math.round(15 / DT)];
  const level = fly(flight, 30, (r) => ({ throttle: power, pitch: 0, roll: P.wingsLevel(r) }));
  flight.dispose();
  report.line(`b26b: Advanced Trim, level at ${knots} kt and ${feet(heightFt)} ft from the clean setting (${declared('simple/trim-speed-kt')} kt), ${back(held)} held at first: he first trims at ${f2(first)} s; the tilt is under 4 degrees at ${f2(under4)} s (the line: within 15), ${back(at15.tilt)} at 15 s, and inside 2.5 to stay from ${f2(inside)} s of 25; the height ${span(rows, (r) => r.ft, f0)} ft, the g ${span(rows, (r) => r.g, f2)}; his trim then holds ${f1(rows.at(-1).says.knots)} kt, and the phone left level for 30 s flies ${span(level, (r) => r.kt)} kt, ${span(level, (r) => r.ft, f0)} ft`);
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
  // The slowest trim speed: a slow-down at idle with the height held, at each flap setting, the copilot trimming as the tilt comes back.
  for (const [degrees, gear, fromKt] of [[0, false, 165], [10, true, 150], [20, true, 145], [30, true, 140], [40, true, 135]]) {
    const flaps = FLAPS[degrees], name = nameOf(degrees);
    const f = P.inTheAir(m, A, 5000, fromKt, { copilotTrim: true, controls: { gear, flaps } }), angle = P.stallAngle(f), hold = levelHands(f, 5000);
    const entry = fly(f, 400, (r) => (r.alpha > angle ? false : { throttle: 0, gear, flaps, pitch: hold(r), roll: P.wingsLevel(r) }));
    const ups = entry.filter((r) => r.up && r.flaps === flaps), lastUp = ups.at(-1), at = entry.at(-1), slowest = slowestAt(flaps);
    f.dispose();
    say(`slowed level at idle from ${fromKt} kt, ${name}, to the stall: the slowest his trim would hold is ${f1(ups.length ? least(ups, (r) => r.says.knots) : null)} kt (the line: not below ${slowest}); by himself he last trims nose-up at ${f1(lastUp?.kt)} kt, at ${f2(lastUp?.g)} g (printed, not held: the rule's measure is the wing's angle); at the stall, ${f1(at.kt)} kt, the back tilt held is ${f2(at.tilt)} degrees and his trim holds ${f1(at.says.knots)} kt`);
    assert.ok(ups.length > 0, 'he trimmed nose-up on the way');
    assert.ok(least(ups, (r) => r.says.knots) >= slowest, `he never trims nose-up to slower than ${slowest} kt`);
    assert.ok(at.tilt > 4, 'the rest of the way to the stall is the pilot\'s own back tilt');
  }
});

test('b26b: "his trim is never nose-up to slower than the approach speed there": over every flight this file flew on Advanced Trim', () => {
  say(`over ${WATCH.steps} steps flown on Advanced Trim, his trim moved nose-up by itself at ${WATCH.noseUp} and nose-down at ${WATCH.noseDown}; at every nose-up step the wing was asked for no more lift than level flight at the approach speed takes, and the speed the phone level would hold was never below it: the slowest he trimmed to, ${SLOWEST.map(([flaps, knots]) => `${f1(WATCH.slowestHeld[flaps])} kt at ${A.flaps.settings.find((s) => s.at === flaps).reads} (${knots})`).join(', ')}`);
  assert.ok(WATCH.noseUp > 100 && WATCH.noseDown > 100, 'he trimmed both ways');
  for (const [flaps, knots] of SLOWEST) assert.ok(WATCH.slowestHeld[flaps] >= knots, `never below ${knots} kt at flaps ${flaps}`);
});

// ---- 6. The other airplanes are as they were ----

test('b26b: "The F-4C\'s circuit and a recorded takeoff of the P-51D and of the KC-135R tape the same as on main": no file another airplane reads is this airplane\'s, and none of theirs is its', () => {
  const others = [F4C, P51D, KC135R], shared = ['aircraft/simple/aero.xml', 'aircraft/simple/controls.xml'];
  const own = A.files.filter((path) => !shared.includes(path));
  assert.deepEqual(A.files.filter((path) => shared.includes(path)), shared, 'it flies on the shared physics and control run, as they are');
  assert.ok(own.every((path) => path.startsWith('aircraft/b26b/')), 'its other files are in its own folder');
  for (const other of others) assert.ok(!other.files.some((path) => own.includes(path)), `${other.model} reads none of them`);
  report.line(`b26b: its own files are ${own.join(', ')}; the F-4C, the P-51D and the KC-135R read none of them, and it changes none of theirs (against main, git diff is empty for every file they read: docs/milestones/7.md, pull request 3)`);
});

// ---- 7. The tape, and what else was flown ----

test('b26b, reported, no pass or fail: the flaps with the phone still; a sloppy stall, a power-on stall and full rudder; the gear\'s drag', async () => {
  const m = await module();
  report.line('b26b, reported:');
  // The flaps, on Advanced Trim with the phone still: trimmed with the Trim button, then the next setting selected.
  for (const [name, knots, from, to] of [['Up to 10 degrees at 160 kt', 160, 0, FLAPS[10]], ['20 to 30 degrees at 135 kt', 135, FLAPS[20], FLAPS[30]], ['30 to 40 degrees at 130 kt', 130, FLAPS[30], 1]]) {
    const flight = P.inTheAir(m, A, 3000, knots, { copilotTrim: true, controls: { flaps: from } }), power = flight.trimmed.throttle, stick = flight.trimmed.pitch;
    fly(flight, 0.5, (r) => ({ throttle: power, pitch: stick, roll: P.wingsLevel(r) }));
    fly(flight, 0.5, (r) => ({ throttle: power, trim: true, pitch: stick, roll: P.wingsLevel(r) }));
    fly(flight, 3, (r) => ({ throttle: power, trim: false, pitch: 0, roll: P.wingsLevel(r) }));
    const start = P.seen(flight), rows = [...fly(flight, 10, (r) => ({ throttle: power, pitch: 0, flaps: to, roll: P.wingsLevel(r) })), P.seen(flight)], at = (s) => rows[Math.round(s / DT)];
    flight.dispose();
    say(`the flaps ${name}, Advanced Trim, trimmed, the phone still (the number ${declared('simple/flaps-pitch')}): the nose is ${[2, 4, 6, 10].map((s) => f2(at(s).pitch - start.pitch)).join(', ')} degrees higher after 2, 4, 6 and 10 s, ${f0(at(10).ft - start.ft)} ft up and ${f1(at(10).kt)} kt then; the g ${span(rows, (r) => r.g, f2)}`);
  }
  const sloppy = P.powerOffStall(m, A, { fromKt: 135, heightFt: 8000, sloppy: 5 });
  say(`the sloppy stall, clean: ${tellStall(sloppy)}`);
  const on = P.powerOnStall(m, A, { knots: 150, throttle: 1, heightFt: 8000 });
  say(`the power-on stall, from level flight at ${f0(on.from.kt)} kt and 8,000 ft, full throttle, full back tilt over 2 s and held 10 s: stalled for ${f0(on.held.stalledShare * 100)}% of it, the nose ${f0(on.held.nose[0])} to ${f0(on.held.nose[1])} degrees up, ${f0(on.held.kt[0])} to ${f0(on.held.kt[1])} kt; let go: flying again after ${f2(on.after.flying)} s, ${f0(on.after.lostFt)} ft lost`);
  for (const knots of [122, 174, 220]) {
    const how = knots === 122 ? { flaps: 1, gear: true } : {};
    const flight = P.inTheAir(m, A, 3000, knots, { controls: how }), power = flight.trimmed.throttle, level = P.levelPilot(3000, flight.trimmed.pitch);
    const rows = P.fly(flight, 8, (r) => ({ throttle: power, pitch: level(r), roll: P.wingsLevel(r), rudder: 1 })), last = rows.slice(-Math.round(2 / DT));
    flight.dispose();
    say(`full right rudder held 8 s at ${knots} kt${knots === 122 ? ' with the gear down and the flaps at 40 degrees' : ''}, wings held level: ${span(last, (r) => Math.abs(r.slip), f2)} degrees of sideslip over the last 2 s, ${f2(most(rows, (r) => Math.abs(r.slip)))} at the most; the nose goes ${f1(((rows.at(-1).heading - rows[0].heading + 540) % 360) - 180)} degrees to the right`);
  }
  for (const gear of [false, true]) {
    const rows = P.flyLevel(m, A, { heightFt: 3000, knots: 200, throttle: 0, controls: { gear }, until: (r) => r.kt < 140, seconds: 200 });
    say(`level at idle and 3,000 ft with the gear ${gear ? 'down' : 'up'}: 200 to 170 kt in ${f1(P.secondsBetween(rows, 200, 170))} s and 170 to 140 in ${f1(P.secondsBetween(rows, 170, 140))} s`);
  }
});

/** Two minutes from the brakes' release, using every control it has: a takeoff, a climb to 1,500 ft, a turn with some rudder, and a slow-down with the gear and the flaps. */
function twoMinutes(m) {
  const flight = Flight.start(m, A, { record: true }), level = P.levelPilot(1500), seen = { controls: new Set(), highest: 0, off: null, touched: new Set() };
  let cleaned = false, levelling = false;
  P.fly(flight, 120, (r, t) => {
    let c;
    if (!cleaned) {   // full back tilt from 70 knots until the nose is 6 degrees up, then the nose held 8 degrees up; gear and flaps up at 200 ft
      cleaned = r.agl > 200;
      const pitch = r.kt < 70 ? 0 : r.onWheels && r.pitch < 6 ? 1 : P.clamp(0.3 + 0.08 * (8 - r.pitch) - 0.03 * r.pitchRate, -1, 1);
      c = { throttle: 1, brake: false, gear: true, flaps: FLAPS[30], pitch, roll: r.onWheels ? 0 : P.wingsLevel(r), rudder: 0 };
    } else {
      levelling ||= r.ft > 1200;
      const turning = t > 60 && t < 85, slowing = t > 95;
      c = { throttle: slowing ? 0 : levelling ? 0.6 : 1, brake: false, gear: t > 100, flaps: t > 105 ? 1 : 0, rudder: turning ? 0.2 : 0,
        pitch: levelling ? level(r) : P.clamp(0.08 * (8 - r.pitch) - 0.03 * r.pitchRate, -1, 1), roll: P.bankTo(r, turning ? 30 : 0) };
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

test('b26b: a two-minute tape replays in native JSBSim by milestone 1\'s lines: two engines, their spool, and a wing set on its fuselage', async () => {
  const flown = {};
  for (const variant of VARIANTS) flown[variant] = twoMinutes(await module(variant));
  const { tape, end, controls, highest, off, touched } = flown.weh;
  assert.equal(tape.steps, Math.round((SETTLE_SECONDS + 120) / DT));
  assert.equal(tape.own, true, 'the tape says the aircraft is FSG\'s own');
  assert.deepEqual(tape.stepping, A.stepping, 'and carries its stepping');
  assert.ok(!tape.sets.some(([name]) => name === 'ic/theta-deg' || name === 'aero/alpha-max-rad'), 'a level start from the runway: no angle, and nothing for JSBSim\'s own trim');
  assert.deepEqual([...controls].sort(), ['brake', 'flaps', 'gear', 'pitch', 'roll', 'rudder', 'throttle'], 'every control it has was moved');
  assert.ok(off > 85 && highest > 1200 && touched.size === 0, `it took off and climbed, and nothing but wheels touched (off at ${off} kt, up to ${highest} ft, touched ${[...touched].join(', ')})`);
  report.line(`b26b: a ${tape.steps}-step tape (${SETTLE_SECONDS} s settling, then two minutes: takeoff at ${f0(off)} kt (${cite(LIFTOFF)}), up to ${f0(highest)} ft, a 30 degree banked turn with some rudder, then the gear and the flaps to 40 degrees at idle; it ends at ${f0(end.kt)} kt and ${f0(end.ft)} ft), ${tape.ins.length} inputs a step, ${tape.sets.length} values in the start`);
  assert.ok(bitEqual(flown.weh.tape.states, flown.jseh.tape.states).equal, 'both builds recorded the same two minutes');

  // Matching native, by milestone 1's lines, as the other airplanes' tapes are judged.
  const { native, ensemble } = flyNative(tape, 'simple-b26b-two-minutes');
  const last = native.rows - 1, numberAt = (name) => native.data[last * native.columns.length + native.columns.indexOf(name)];
  assert.ok(Math.abs(numberAt('velocities/vc-kts') - end.kt) < 1, `native JSBSim flew the same flight: it ends at ${numberAt('velocities/vc-kts')} kt`);
  for (const variant of VARIANTS) {
    const wasm = flyWasm(await module(variant), tape, `simple-b26b-${variant}-judged`, JUDGED, { stepByStep: true });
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

test('b26b: every book number names its source and where in it', () => {
  const entries = Object.entries(BOOK);
  assert.equal(entries.length, 41);   // 38 to pull request 3; pull request 4 added the book's takeoff over 50 ft, pull request 5 the manual's gear and flap speeds
  for (const [name, ref] of entries) {
    assert.deepEqual(Object.keys(ref).sort(), ['source', 'unit', 'value', 'where'], `${name} is a value, a unit, a source and where`);
    assert.ok([ref.value].flat(2).every((x) => typeof x === 'number' && Number.isFinite(x)), `${name}: a number`);
    assert.ok(typeof ref.unit === 'string' && ref.unit.trim().length > 0, `${name}: its unit`);
    for (const key of ['source', 'where']) assert.ok(typeof ref[key] === 'string' && ref[key].trim().length > 5, `${name}: its ${key}`);
    assert.match(ref.source, /^(AN 01-35EB-1 \(1945\)|docs\/milestones\/7-data\.md|docs\/milestones\/7\.md)$/, `${name}: a source we have read`);
  }
  console.log(`  ${entries.length} book numbers, each with its source and where`);
});
