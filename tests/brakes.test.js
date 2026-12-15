// Brakes for any airplane (the shared control run, aircraft/simple/controls.xml, "Brakes"; each airplane's own
// four numbers in its file), and the Brakes button with no weight on the wheels (src/sim/game.js,
// DEAD_IN_THE_AIR; issue #111). Milestone 5, pull request 5 (docs/milestones/5.md, "PR 5. Brakes for any
// airplane, and #111"; the owner, 9 December 2026: "Each airplane's brakes are set so it stops without skidding,
// ground looping or nosing over onto its prop", and "the brakes button should be faded clear and not work when
// there is no weight on wheels"). The "done" lines were written in the plan before any of this was built; each
// test that holds one is named for it, in the plan's words, and asserts what the line says. The button on the
// screen is tests/brakes-button.test.js and the Chromium run.
//
// How each line is read, where the plan's words leave a choice. Written before this file's first run, after the
// throwaway flights the plan asks for first (their results are in docs/milestones/5.md, "As built"):
//   "P-51D, idle, brakes on at the speed"   from the numbers as the game parks it (flaps 1/2): the brakes let
//                     go, full throttle, the phone level, the roll stick and the slider never touched, until
//                     the airspeed passes the speed; from that step the throttle closed and the Brakes button
//                     on, held until it stands still and 3 s more. The F-4C the same, in full afterburner.
//   "tail up"         at that moment the tailwheel is off the runway and both main wheels are on it (by
//                     itself, with the phone level: asserted). "three-point": all three wheels on it.
//   "stopped in under N ft"   over the ground, from where the brakes went on to the first moment the ground
//                     speed is under half a knot.
//   "heading within N°"   the furthest the nose is from its heading at the moment the brakes went on, at every
//                     step from then to the end of the 3 s.
//   "the nose never below N°"   the pitch angle at every one of those steps.
//   "nothing but wheels touching", "the propeller never touches", "no wingtip touch"   no contact point of the
//                     airplane's but its wheels touches the runway at any of those steps.
//   "The same with full forward tilt held", "with full back tilt", "with full forward and full back tilt"
//                     the same roll with the phone level; the tilt held from the moment the brakes go on.
//   "Slider half for 2 s while braking from 100 knots"   the first run, the slider at half of its travel, which
//                     through its softer middle is a quarter of the pedals (pull request 4's reading), for
//                     the first 2 s of the braking, then let go. Each way. "Never more than 15° off": the
//                     heading, as above.
//   "Brakes on, full throttle from a standstill for 12 s"   parked as the game parks it, the Brakes button
//                     never touched, the throttle opened all the way and held 12 s, the phone level.
//   "With JSBSim's full brake and no easing"   the same flights started with the airplane's two numbers set
//                     otherwise (a start's `sets`): all of JSBSim's brake, and nothing to ease. "The propeller
//                     touches": the contact point named for it is on the runway at some step.
//   "Its circuit tapes the same to the last digit as after PR 4"   the F-4C's circuit (tests/checkride/
//                     circuit.js) flown on the files as they are, and on scratch copies of them as they were
//                     after pull request 4: the control run without its Brakes channel and command, the F-4C's
//                     file without its four brake numbers, and the Brakes button driving JSBSim's two
//                     commands itself. The same number of steps, every state the same bit for bit, the same
//                     start and the same inputs at every step but for the brake's (one command where there
//                     were two, with the same value as each of them at every step).
//   "in the air the brake command reads 0 whatever the button"   a hop: a takeoff, a few seconds in the air and
//                     a landing straight ahead, the Brakes control on from the liftoff (as a flight may send
//                     it; the screen's button cannot). At every step that begins with no wheel on the ground:
//                     the control run's command and JSBSim's two read 0.
//   "on touchdown the brakes are as they were left"   on that hop the flight's own Brakes control is still on
//                     at every step, and from the step after a wheel touches JSBSim's two commands are what
//                     the control run makes of the button on; on the same hop with it left off, they stay 0.
//   ("the button is faded and a tap changes nothing" is the screen's: tests/brakes-button.test.js.)
//
//
// Brakes that build as the airplane slows (milestone 6, feel round 1, part D, docs/milestones/6.md; the owner's
// idea, #120, and his answers of 15 December 2026: "This is how real pilots in the real world apply brakes").
// One more rule in the Brakes channel, by the wheels' speed over the ground, with two more numbers of the
// airplane's own. Its "done" lines, D1 to D10, were written in the plan before anything was built or flown;
// each test that holds one is named for it. His word replaces the F-4C's older stop lines ("From 150 knots:
// stopped in under 2,500 ft", "From 100 knots: under 1,200 ft": 2,015 and 947 ft on all of JSBSim's brake, on
// record) and the KC-135R's one strength at every speed. How those lines are read, written before this file's
// first run with them, after the throwaway flights that set the numbers (docs/milestones/6.md, "As built"):
//   "the landing off its 150 knot final", "off the 149 knot final"   tests/checkride/landing.js: the KC-135R's
//                     landing of pull request 5, the same pilot for both airplanes. "Stopped in N ft": over the
//                     ground, from where a wheel first touched to the first moment under half a knot.
//   "JSBSim's brake at the touch is less than half of what it is at the stop"   JSBSim's own brake command
//                     after the first step with the Brakes on, and after the step it is first under half a knot.
//   "it slows fewer knots a second over the first 2 s on the brakes than over the last 2 s"   the ground
//                     speed lost over each 2 s, halved.
//   "from a taxi held at 20 knots by the throttle for 10 s"   tests/checkride/landing.js, taxiStop: with the
//                     brakes off these airplanes speed up at idle, so no throttle holds 20 knots; an unhurried
//                     throttle (never more than 15%) holds it between 17 and 20 knots for 10 s and lets it
//                     come up to 20, and the brakes go on there, with idle. "3 to 4 s": to under half a knot.
//   "parked on its brakes as every flight starts, the throttle full for 30 s"   the Brakes button never touched.
//   "tapes the same bit for bit ... as on scratch copies of the control run and its file as they were at
//   0.0.58"   recorded flights on this build's files, in both builds, against the same flights on scratch
//                     copies: the control run without the rule (its function gone, and its share out of the
//                     product) and the airplane's file without the two numbers. For D3 the flight on this
//                     build's files is given the two numbers as nothing in a scratch copy of the airplane's
//                     file (and the KC-135R its hold of 0.0.58, 0.27), so the rule is there and does nothing.
//
// Every measured number is printed and kept in jsbsim/build/results/checkride-brakes.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { KC135R } from '../src/sim/aircraft/kc135r.js';
import { P51D } from '../src/sim/aircraft/p51d.js';
import { DEAD_IN_THE_AIR, DT, Flight, PARKED } from '../src/sim/game.js';
import { sourceFrom } from '../src/sim/ground.js';
import { FT } from '../src/sim/world.js';
import { bitEqual } from '../jsbsim/tests/lib/compare.js';
import { Report } from '../jsbsim/tests/lib/harness.js';
import { VARIANTS, loadVariant } from '../jsbsim/tests/lib/node.js';
import { CIRCUIT, flyCircuit } from './checkride/circuit.js';
import { bytesOf, moduleWith, mount } from './checkride/files.js';
import { against, landing, taxiStop } from './checkride/landing.js';
import { sameFlight } from './checkride/same-flight.js';
import * as P from './checkride/simple-pilot.js';

const DEG = 180 / Math.PI, KT = 1.6878;
/** The Brakes button's command, the control run's own; and JSBSim's two, which the control run works from it. */
const BUTTON = 'fcs/brakes-cmd-norm', JSBSIMS = ['fcs/left-brake-cmd-norm', 'fcs/right-brake-cmd-norm'];
const HOLD = 'simple/brakes-hold', TAIL = 'simple/brakes-ease-tail-ft', NONE = 'simple/brakes-ease-none-deg', ALL = 'simple/brakes-ease-all-deg', EASED = 'simple/brakes-eased';
/** The brakes build as the airplane slows: the share of the hold they have when fast, the ground speed at and above which they are that gentle (nothing: the same at every speed), and the share they have now. */
const FAST = 'simple/brakes-fast', FAST_KT = 'simple/brakes-fast-kt', BUILT = 'simple/brakes-built';
const NUMBERS = [HOLD, FAST, FAST_KT, TAIL, NONE, ALL];
/** The same brakes at every speed: what the two numbers are on an airplane the rule does nothing for. */
const NOT_BUILT = [[FAST, 1], [FAST_KT, 0]];
/** JSBSim's full brake and no easing: what the P-51D's two numbers keep it from. */
const FULL_AND_NO_EASING = [[HOLD, 1], [TAIL, 0]];
const show = (digits) => (x) => (x === null || x === undefined ? 'never' : x.toFixed(digits));
const f0 = show(0), f1 = show(1), f2 = show(2);
const least = (rows, f) => Math.min(...rows.map(f)), most = (rows, f) => Math.max(...rows.map(f));
const turn = (to, from) => ((to - from + 540) % 360) - 180;
const fileOf = (aircraft) => bytesOf(aircraft, aircraft.files[0]).toString();
const declared = (aircraft, name) => Number(fileOf(aircraft).match(new RegExp(`<property value="([^"]+)"> ${name} </property>`))[1]);
/** The rule, worked here: the share of its hold an airplane's brakes have at a ground speed, knots. */
/** How much of their hold the brakes have at this speed, read from a flight; on scratch files as they were before the rule, where nothing has that name, all of it. */
const ruleIn = (flight) => { try { flight.get(BUILT); return true; } catch { return false; } };
const builtAt = (aircraft, groundKt) => { const fast = declared(aircraft, FAST), kt = declared(aircraft, FAST_KT); return kt > 0 ? 1 - (1 - fast) * Math.min(1, groundKt / kt) : 1; };

const report = new Report('checkride-brakes');
test.after(() => report.save());
const say = (line) => report.line(`  ${line}`);

const loaded = new Map();
const module = (aircraft) => { if (!loaded.has(aircraft)) loaded.set(aircraft, moduleWith(aircraft, 'weh')); return loaded.get(aircraft); };

/**
 * A flight from the numbers: before every step `pilot(r)` sees it and gives the controls it moves (the rest are
 * left as a roll with the brakes off has them), or false to stop. Each row is what the pilot saw before the step
 * (as the checkride's `seen`), with the heading off the start's (`off`, degrees), the ground speed, where it is
 * from the start (feet), which wheels are down, and after the step: JSBSim's brake command and how much of their
 * hold the brakes had, for where the tail is (`eased`) and for the speed (`built`). A start that says `record`
 * gives the rows their tape.
 */
function roll(m, aircraft, pilot, { seconds = 150, start = {} } = {}) {
  const flight = Flight.start(m, aircraft, start);
  const from = flight.where(), heading0 = P.seen(flight).heading, steered = aircraft.contacts[0], rows = [], rule = ruleIn(flight);
  for (let k = 0; k < Math.round(seconds / DT); k++) {
    const r = P.seen(flight), at = flight.where();
    Object.assign(r, { off: turn(r.heading, heading0), groundKt: flight.value('velocities/vg-fps') / KT, north: (at.north - from.north) / FT, east: (at.east - from.east) / FT,
      steeredDown: r.touching.includes(steered), wheels: r.touching.filter((name) => /wheel/.test(name)).length });
    const c = pilot(r);
    if (c === false) break;
    flight.fly({ throttle: 1, brake: false, pitch: 0, roll: 0, rudder: 0, ...c });
    assert.equal(flight.step(1), 0, 'JSBSim stepped');
    assert.equal(flight.ended, null, 'the flight goes on');
    Object.assign(r, { brake: flight.get(JSBSIMS[0]), eased: flight.get(EASED), built: rule ? flight.get(BUILT) : 1 });
    rows.push(r);
  }
  if (start.record) rows.tape = flight.tape();
  flight.dispose();
  return rows;
}
const touched = (rows) => [...new Set(rows.flatMap((r) => r.touching.filter((name) => !/wheel/.test(name))))];

/**
 * A stop: full throttle with the phone level to `kt`, then idle and the Brakes button on, `stick(r)` the pitch
 * stick and `slider(seconds since the brakes went on)` the rudder slider, until it has stood still for 3 s.
 */
function stop(m, aircraft, kt, { stick = () => 0, slider = () => 0, start, seconds } = {}) {
  let on = null, still = 0;
  const rows = roll(m, aircraft, (r) => {
    if (on === null && r.kt >= kt) on = r.t;
    if (on === null) return {};
    still = r.groundKt < 0.5 ? still + 1 : 0;
    return still > 3 / DT ? false : { throttle: 0, brake: true, pitch: stick(r), rudder: slider(r.t - on) };
  }, { start, seconds });
  const braking = rows.slice(rows.findIndex((r) => r.t >= on)), from = braking[0], stopped = braking.find((r) => r.groundKt < 0.5) ?? null, floating = braking.filter((r) => !r.steeredDown && r.onWheels);
  return { tape: rows.tape, from, braking, stopped, ft: stopped ? Math.hypot(stopped.north - from.north, stopped.east - from.east) : null, seconds: stopped ? stopped.t - from.t : null,
    heading: most(braking, (r) => Math.abs(r.off - from.off)), lowestNose: least(braking, (r) => r.pitch), touched: touched(braking), sideways: most(braking, (r) => Math.abs(r.north - from.north)),
    floatedFor: floating.length * DT, downAgainAt: floating.length ? braking.slice(braking.indexOf(floating[0])).find((r) => r.steeredDown)?.kt ?? null : null, mostBrake: most(braking, (r) => r.brake), leastWheels: least(braking.filter((r) => r.groundKt > 1), (r) => r.wheels) };
}
const tell = (s, tail = true) => `from ${f1(s.from.kt)} kt${tail ? (s.from.steeredDown ? ', three-point' : ', tail up') : ''} (the nose ${f1(s.from.pitch)} degrees up): ${s.stopped ? `stopped in ${f0(s.ft)} ft and ${f1(s.seconds)} s` : `NOT stopped (${f1(s.braking.at(-1).groundKt)} kt after ${f0(s.braking.length * DT)} s)`}; the heading within ${f2(s.heading)} degrees, ${f1(s.sideways)} ft from its line at the most; the nose never below ${f1(s.lowestNose)} degrees; ${tail ? `the tailwheel off the runway for ${f1(s.floatedFor)} s${s.floatedFor ? ` (down again at ${f1(s.downAgainAt)} kt)` : ''}; ` : ''}JSBSim's brake up to ${f2(s.mostBrake)}; touched besides the wheels: ${s.touched.join(', ') || 'nothing'}`;

// ---- the rule and the numbers ----

test('brakes: the Brakes button is one command of the shared control run\'s, which works both of JSBSim\'s wheel brakes from it by the airplane\'s own numbers. D1: "One rule in the shared control run\'s Brakes channel, by the wheels\' speed over the ground, with two more numbers of the airplane\'s own, declared by all three ... All of the hold standing still, a straight line between"', async () => {
  const controls = bytesOf(F4C, 'aircraft/simple/controls.xml').toString(), live = controls.replace(/<!--[^]*?-->/g, '');
  assert.equal(live.split(`<property value="0"> ${BUTTON} </property>`).length, 2, 'the control run declares the command once, as nothing');
  assert.match(live, /<fcs_function name="simple\/brakes-asked">\s*<function>\s*<product> <property> fcs\/brakes-cmd-norm <\/property> <property> simple\/brakes-hold <\/property> <property> simple\/brakes-eased <\/property> <property> simple\/brakes-built <\/property> <\/product>\s*<\/function>\s*<output> fcs\/left-brake-cmd-norm <\/output>\s*<output> fcs\/right-brake-cmd-norm <\/output>/, 'both wheel brakes: the button, by the hold, by how much of it they have with the tail where it is, by how much of it they have at this speed');
  assert.equal(live.split('<fcs_function name="simple/brakes-built">').length, 2, 'one rule');
  assert.equal(live.split('velocities/vg-fps').length - 1, 2, 'the wheels\' speed over the ground is read by the steering and by the brakes, and by nothing else');
  assert.equal(DEAD_IN_THE_AIR, 'brake');
  assert.equal(PARKED.brake, true, 'on at the start');
  for (const aircraft of [P51D, F4C, KC135R]) {
    assert.deepEqual(aircraft.controls.brake, { to: [BUTTON] }, `${aircraft.model}: the button drives the control run's command, not JSBSim's two`);
    for (const name of NUMBERS) assert.equal(fileOf(aircraft).replace(/<!--[^]*?-->/g, '').split(`> ${name} </property>`).length, 2, `${aircraft.model} declares ${name} once`);
    const flight = Flight.start(await module(aircraft), aircraft), hold = declared(aircraft, HOLD);
    assert.deepEqual(NUMBERS.map((name) => flight.get(name)), NUMBERS.map((name) => declared(aircraft, name)), 'read back in JSBSim: the file\'s numbers');
    // Parked as the game parks it: the brakes on, all of their hold.
    assert.ok(flight.onWheels && flight.controls.brake === true && flight.get(BUTTON) === 1);
    assert.equal(flight.get(EASED), 1, `${aircraft.model}: parked, nothing eased`);
    // Standing still, all of the hold (a parked airplane is never quite still on its legs: within a thousandth).
    assert.ok(flight.get(BUILT) > 0.999 && JSBSIMS.every((name) => flight.get(name) === hold * flight.get(BUILT)), `${aircraft.model}: parked, both of JSBSim's brakes at the airplane's hold, ${hold} (${flight.get(JSBSIMS[0])})`);
    flight.fly({ brake: false });
    flight.step(1);
    assert.deepEqual(JSBSIMS.map((name) => flight.get(name)), [0, 0], 'the button off: off');
    flight.dispose();
  }
  assert.deepEqual(NUMBERS.map((name) => declared(F4C, name)), [1, 0.25, 120, 0, 0, 0], 'the F-4C: all of JSBSim\'s brake standing still, a quarter of it at 120 knots and faster, and nothing to ease');
  assert.deepEqual(NUMBERS.map((name) => declared(P51D, name)), [0.45, 1, 0, 0.1, 2, 8], 'the P-51D: under half of it, the same at every speed, easing as the tail comes up');
  assert.deepEqual(NUMBERS.map((name) => declared(KC135R, name)), [0.85, 0.3, 20, 0, 0, 0], 'the KC-135R: its own hold, 0.3 of it at 20 knots and faster, and nothing to ease (0.27 of JSBSim\'s brake at every speed in 0.0.58; all of it to 0.0.57)');
  // The P-51D's rule is given nothing: all of its hold at any speed. The other two: a straight line from all of it standing still.
  assert.deepEqual([0, 60, 200].map((kt) => builtAt(P51D, kt)), [1, 1, 1]);
  assert.deepEqual([0, 60, 120, 200].map((kt) => builtAt(F4C, kt)), [1, 0.625, 0.25, 0.25]);
  assert.deepEqual([0, 10, 20, 150].map((kt) => Math.round(builtAt(KC135R, kt) * 1e9) / 1e9), [1, 0.65, 0.3, 0.3]);
  // The P-51D's easing, read off JSBSim with the airplane standing: the tailwheel's leg is pressed in further than the number, so all of the hold.
  const standing = Flight.start(await module(P51D), P51D);
  assert.ok(standing.get('gear/unit[0]/compression-ft') > declared(P51D, TAIL) && standing.get('attitude/theta-deg') > declared(P51D, ALL));
  report.line(`brakes: the Brakes button drives ${BUTTON}; the shared control run works ${JSBSIMS.join(' and ')} from it. The F-4C: ${declared(F4C, HOLD)} of JSBSim's brake standing still, ${declared(F4C, FAST)} of that at ${declared(F4C, FAST_KT)} kt over the ground and faster, nothing to ease. The KC-135R: ${declared(KC135R, HOLD)} of it standing still, ${declared(KC135R, FAST)} of that at ${declared(KC135R, FAST_KT)} kt and faster, nothing to ease. The P-51D: ${declared(P51D, HOLD)} of it, the same at every speed; all of that with the tailwheel's leg pressed in ${declared(P51D, TAIL)} ft or more (standing: ${f2(standing.get('gear/unit[0]/compression-ft'))} ft) or the nose ${declared(P51D, ALL)} degrees up or more (standing: ${f1(standing.get('attitude/theta-deg'))}); none with the tailwheel off and the nose at ${declared(P51D, NONE)} or lower`);
  standing.dispose();
});

/** At every step of a stop the brakes had the share of their hold the rule gives for the ground speed the step began with, and JSBSim's brake was the hold by that share (nothing eased). */
function followsTheRule(aircraft, s) {
  const hold = declared(aircraft, HOLD);
  for (const r of s.braking) {
    assert.ok(Math.abs(r.built - builtAt(aircraft, r.groundKt)) < 1e-9, `${aircraft.model} at ${r.groundKt} kt: the brakes have ${r.built} of their hold (the rule: ${builtAt(aircraft, r.groundKt)})`);
    assert.ok(r.eased === 1 && Math.abs(r.brake - hold * r.built) < 1e-12, 'and JSBSim\'s brake is the hold by that share');
  }
}
/** A landing's or a taxi stop's words. */
const gentleFirm = (l) => `JSBSim's brake ${f2(l.brakeAtFirst)} at first and ${f2(l.brakeAtLast)} at the stop; it slows ${f1(l.slowsAtFirst)} kt a second over the first 2 s and ${f1(l.slowsAtLast)} over the last 2 s`;

// ---- the P-51D ----

test('brakes, P-51D: "From 100 knots tail up, phone level: stopped in under 2,500 ft, heading within 2°, the nose never below 0°, nothing but wheels touching." "The same with full forward tilt held: the propeller never touches, the nose never below -10°."', async () => {
  const m = await module(P51D), level = stop(m, P51D, 100), forward = stop(m, P51D, 100, { stick: () => -1 });
  report.line(`brakes, P-51D, the phone level: ${tell(level)} (the lines: under 2,500 ft, within 2 degrees, the nose never below 0, nothing but wheels)`);
  say(`full forward tilt held: ${tell(forward)} (the lines: the propeller never touches, the nose never below -10)`);
  for (const s of [level, forward]) assert.ok(Math.abs(s.from.kt - 100) < 1 && !s.from.steeredDown && s.from.wheels === 2, 'from 100 knots, tail up');
  assert.ok(level.stopped && level.ft < 2500, `stopped in ${level.ft} ft`);
  assert.ok(level.heading <= 2, `heading within 2 degrees (${level.heading})`);
  assert.ok(level.lowestNose >= 0, `the nose never below 0 degrees (${level.lowestNose})`);
  assert.deepEqual(level.touched, [], 'nothing but wheels touching');
  assert.deepEqual(forward.touched, [], 'full forward tilt held: the propeller never touches, nor anything but wheels');
  assert.ok(forward.lowestNose >= -10, `and the nose never below -10 degrees (${forward.lowestNose})`);
  assert.ok(forward.stopped, 'and it does stop');
});

test('brakes, P-51D: "From 60 knots three-point: under 800 ft. From 80 with full back tilt: under 1,500."', async () => {
  const m = await module(P51D), sixty = stop(m, P51D, 60), eighty = stop(m, P51D, 80, { stick: () => 1 });
  report.line(`brakes, P-51D: ${tell(sixty)} (the line: under 800 ft)`);
  say(`full back tilt held: ${tell(eighty)} (the line: under 1,500 ft)`);
  assert.ok(Math.abs(sixty.from.kt - 60) < 1 && sixty.from.wheels === 3, 'from 60 knots, three-point');
  assert.ok(sixty.stopped && sixty.ft < 800, `stopped in ${sixty.ft} ft`);
  assert.ok(Math.abs(eighty.from.kt - 80) < 1 && eighty.stopped && eighty.ft < 1500, `from 80 knots with full back tilt: stopped in ${eighty.ft} ft`);
  assert.deepEqual([...sixty.touched, ...eighty.touched], [], 'nothing but wheels touching');
  // How hard they hold is set so that this stop keeps the tailwheel on the runway, where it steers (aircraft/p51d/p51d.xml).
  assert.equal(sixty.floatedFor, 0, 'from a three-point roll the tailwheel stays on the runway');
  say(`reported, from 80 kt three-point with the phone level: ${tell(stop(m, P51D, 80))}`);
  say(`reported, a taxi stop: ${tell(stop(m, P51D, 20))}`);
});

test('brakes, P-51D: "Slider half for 2 s while braking from 100 knots: never more than 15° off, no wingtip touch."', async () => {
  const m = await module(P51D);
  for (const [name, slider] of [['right', 0.25], ['left', -0.25]]) {
    const s = stop(m, P51D, 100, { slider: (t) => (t < 2 - 1e-9 ? slider : 0) });
    report.line(`brakes, P-51D, the slider half ${name} (a quarter of the pedals) for the first 2 s of the braking: ${tell(s)}; on ${s.leastWheels} wheels at the least (the lines: never more than 15 degrees off, no wingtip touch)`);
    assert.ok(Math.abs(s.from.kt - 100) < 1 && s.stopped, 'braking from 100 knots, to a stop');
    assert.ok(s.heading > 0.5 && s.heading <= 15, `never more than 15 degrees off, and it does steer (${s.heading})`);
    assert.ok(Math.sign(s.braking.find((r) => r.t >= s.from.t + 2).off - s.from.off) === Math.sign(slider), 'the way the slider says');
    assert.deepEqual(s.touched, [], 'no wingtip touch, nor anything but wheels');
  }
  // Reported: more slider, and the slider when it is slow, where the tailwheel is what steers.
  say(`reported, half of the pedals for the 2 s: ${tell(stop(m, P51D, 100, { slider: (t) => (t < 2 - 1e-9 ? 0.5 : 0) }))}`);
  let at = null;
  const slow = stop(m, P51D, 60, { slider: (t) => { if (at === null && t > 6) at = t; return at !== null && t < at + 2 ? 0.25 : 0; } });
  say(`reported, braking from 60 kt three-point, the slider half over for 2 s from 6 s on (${f0(slow.braking.find((r) => r.t >= slow.from.t + 6).kt)} kt): ${tell(slow)}`);
});

test('brakes, P-51D: "Brakes on, full throttle from a standstill for 12 s: the propeller never touches (it may roll)."', async () => {
  const m = await module(P51D);
  for (const [name, stick, line] of [['the phone level', 0, true], ['full forward tilt held', -1, false], ['full back tilt held', 1, false]]) {
    let t0 = null;
    const rows = roll(m, P51D, (r) => { t0 ??= r.t; return r.t >= t0 + 12 - 1e-9 ? false : { brake: true, pitch: stick }; }), end = rows.at(-1);
    (line ? report.line.bind(report) : say)(`${line ? 'brakes, P-51D, ' : 'reported, '}the brakes on and full throttle from a standstill for ${f0(rows.length * DT)} s, ${name}: it rolls ${f0(Math.hypot(end.north, end.east))} ft, to ${f1(end.kt)} kt; the nose ${f1(least(rows, (r) => r.pitch))} to ${f1(most(rows, (r) => r.pitch))} degrees up; the tailwheel ${rows.every((r) => r.steeredDown) ? 'on the runway throughout' : 'off the runway at some time'}; JSBSim's brake ${f2(least(rows, (r) => r.brake))} to ${f2(most(rows, (r) => r.brake))}; touched besides the wheels: ${touched(rows).join(', ') || 'nothing'}${line ? ' (the line: the propeller never touches)' : ''}`);
    assert.ok(rows.length === Math.round(12 / DT) && rows[0].groundKt < 0.1 && rows.every((r) => r.onWheels), 'from a standstill, on its wheels, for 12 s');
    assert.deepEqual(touched(rows), [], 'the propeller never touches, nor anything but wheels');
  }
});

test('brakes, P-51D: "With JSBSim\'s full brake and no easing the propeller touches from 100 and 60 knots: the test can tell."', async () => {
  const m = await module(P51D);
  for (const kt of [100, 60]) {
    const s = stop(m, P51D, kt, { start: { sets: FULL_AND_NO_EASING } });
    report.line(`brakes, P-51D, started with JSBSim's full brake and no easing: ${tell(s)} (the line: the propeller touches)`);
    assert.ok(Math.abs(s.from.kt - kt) < 1 && s.mostBrake === 1 && least(s.braking, (r) => r.eased) === 1, 'all of JSBSim\'s brake, never eased');
    assert.ok(s.touched.includes('propeller'), `from ${kt} knots the propeller touches (${s.touched.join(', ') || 'nothing touched'})`);
  }
  // Reported: its own hold with no easing, and all of JSBSim's brake with its easing.
  for (const [name, sets] of [['its own hold and no easing', [[TAIL, 0]]], ['all of JSBSim\'s brake and its own easing', [[HOLD, 1]]]]) for (const kt of [100, 60]) say(`reported, ${name}: ${tell(stop(m, P51D, kt, { start: { sets } }))}`);
});

// ---- the F-4C ----

test('brakes, F-4C, D7: "The F-4C\'s landing off its 150 knot final with gear and full flaps, the Brakes on at the touch: stopped in 2,700 to 3,300 ft, straight within 1°, the nose never below -3°, nothing but wheels touching. Gentle at first and firm at the end"', async () => {
  const l = landing(await module(F4C), F4C, { knots: 150 });
  assert.equal(l.ended, null, 'the flight goes on: crash override off, and no hard impact');
  const mean = (rows, f) => rows.reduce((sum, r) => sum + f(r), 0) / rows.length, kt = mean(l.final, (r) => r.kt), fpm = mean(l.final, (r) => r.fpm), slope = Math.atan2(-fpm / 60, kt * KT) * DEG;
  // "The nose never below": from the nosewheel's first touch (it lands with its nose high, and lowers it).
  const noseDown = l.onRunway.filter((r) => r.t >= l.onRunway.find((x) => x.noseDown).t);
  report.line(`brakes, F-4C, the landing: on final ${f1(kt)} kt, ${f0(-fpm)} ft/min down, about ${f1(slope)} degrees; it touches at ${f1(l.down.kt)} kt, ${l.down.touching.join(' and ')} first, sinking ${f0(l.touchdowns[0]?.sinkFpm)} ft/min, the nose ${f1(l.down.pitch)} degrees up; brakes on at the touch: stopped in ${f0(l.ft)} ft and ${f1(l.seconds)} s (the line: 2,700 to 3,300 ft; ${f0(F4C_BEFORE.landingFt)} ft on all of JSBSim's brake, to 0.0.58), the heading within ${f2(l.heading)} degrees (1), the nose never below ${f1(least(noseDown, (r) => r.pitch))} (-3); ${gentleFirm(l)}; touched besides the wheels: ${touched(l.onRunway).join(', ') || 'nothing'}`);
  assert.ok(Math.abs(kt - 150) < 2, `a 150 knot final (${kt})`);
  assert.ok(slope > 2.5 && slope < 3.5, `down about 3 degrees (${slope})`);
  assert.ok(l.down.touching.every((name) => /main wheel/.test(name)), 'it touches on its main wheels');
  assert.ok(l.stopped && l.ft >= 2700 && l.ft <= 3300, `stopped in ${l.ft} ft (2,700 to 3,300)`);
  assert.ok(l.heading <= 1, `straight within 1 degree (${l.heading})`);
  assert.ok(least(noseDown, (r) => r.pitch) >= -3, 'the nose never below -3 degrees');
  assert.deepEqual(touched(l.onRunway), [], 'nothing but wheels touching');
  assert.ok(l.touches.every((e) => !e.hard && /wheel/.test(e.point)), 'and no touch is a hard one');
  assert.ok(l.brakeAtFirst < l.brakeAtLast / 2, `gentle at first: JSBSim's brake at the touch (${l.brakeAtFirst}) is less than half of what it is at the stop (${l.brakeAtLast})`);
  assert.ok(l.slowsAtFirst < l.slowsAtLast, `and firm at the end: it slows fewer knots a second over the first 2 s (${l.slowsAtFirst}) than over the last 2 s (${l.slowsAtLast})`);
  // Reported: the same landing on the brakes of 0.0.58, all of JSBSim's brake at every speed.
  const was = landing(await module(F4C), F4C, { knots: 150, sets: NOT_BUILT });
  say(`reported, the same landing with the same brakes at every speed, as to 0.0.58: stopped in ${f0(was.ft)} ft and ${f1(was.seconds)} s; ${gentleFirm(was)}`);
});

/** The F-4C's stops on all of JSBSim's brake at every speed, as they were flown to 0.0.58 (on record: milestone 5's lines, replaced at the owner's word). */
const F4C_BEFORE = { from150Ft: 2015, from100Ft: 947, landingFt: 1447 };

test('brakes, F-4C, D7: "From 150 and from 100 knots on the runway, with the phone level and with full forward and full back tilt held: the distances are reported, and the rest of those lines stands as written (heading within 1°, the nose never below -3°, nothing but wheels)"; D8: its taxi stop and parked at full afterburner, reported', async () => {
  const m = await module(F4C);
  for (const [name, stick] of [['the phone level', 0], ['full forward tilt held', -1], ['full back tilt held', 1]]) {
    const s = stop(m, F4C, 150, { stick: () => stick });
    report.line(`brakes, F-4C, ${name}: ${tell(s, false)} (reported: ${F4C_BEFORE.from150Ft} ft with the phone level on all of JSBSim's brake, to 0.0.58, where the line was under 2,500; the lines that stand: within 1 degree, the nose never below -3, nothing but wheels)`);
    assert.ok(Math.abs(s.from.kt - 150) < 1 && s.from.wheels === 3, 'from 150 knots, on its wheels');
    assert.ok(s.stopped, 'it stops');
    assert.ok(s.heading <= 1, `heading within 1 degree (${s.heading})`);
    assert.ok(s.lowestNose >= -3, `the nose never below -3 degrees (${s.lowestNose})`);
    assert.deepEqual(s.touched, [], 'nothing but wheels');
    followsTheRule(F4C, s);
    assert.ok(s.braking[0].brake === declared(F4C, FAST) && s.braking.at(-1).brake > 0.99, 'a quarter of JSBSim\'s brake at 150 knots, all of it by the stop');
  }
  const hundred = stop(m, F4C, 100);
  say(`${tell(hundred, false)} (reported: ${F4C_BEFORE.from100Ft} ft to 0.0.58, where the line was under 1,200)`);
  assert.ok(Math.abs(hundred.from.kt - 100) < 1 && hundred.stopped, 'from 100 knots: it stops');
  assert.deepEqual(hundred.touched, [], 'nothing but wheels');
  followsTheRule(F4C, hundred);
  // D8, reported: a taxi stop, and parked on the brakes at MIL and at full afterburner.
  const taxi = taxiStop(m, F4C);
  say(`reported, a taxi stop from ${f1(taxi.on.groundKt)} kt: stopped in ${f2(taxi.seconds)} s and ${f0(taxi.ft)} ft, the heading within ${f2(taxi.heading)} degrees, the nose never below ${f1(taxi.lowestNose)}; ${gentleFirm(taxi)}`);
  assert.ok(taxi.stopped && taxi.touched.length === 0);
  const [idle, mil, burner] = [0, F4C.mil, 1].map((throttle) => against(m, F4C, throttle));
  const moved = (p) => (p.ft < 1 && p.kt < 0.1 ? `${f1(p.ft)} ft: they hold` : `${f0(p.ft)} ft, and it is at ${f0(p.kt)} kt: the brakes do NOT hold it`);
  say(`reported, parked on the brakes for 30 s: at idle it moves ${moved(idle)}; at MIL ${moved(mil)}; in full afterburner ${moved(burner)}`);
  assert.ok(idle.ft < 1, 'the brakes hold it at idle');
});

const FAST_LINE = /<property value="[^"]+"> simple\/brakes-fast <\/property>/, FAST_KT_LINE = /<property value="[^"]+"> simple\/brakes-fast-kt <\/property>/, HOLD_LINE = /<property value="[^"]+"> simple\/brakes-hold <\/property>/;
const bare = (xml) => xml.replace(/<!--[^]*?-->/g, '');
/**
 * An airplane's own file with the same brakes at every speed (and, if given, another hold): the rule is in the
 * control run and does nothing. For an airplane whose file already says so, it is the file.
 */
function notBuilt(aircraft, hold = null) {
  const own = fileOf(aircraft);
  for (const line of [FAST_LINE, FAST_KT_LINE, HOLD_LINE]) assert.equal(own.split(line).length, 2, `once: ${line}`);
  const out = own.replace(FAST_LINE, '<property value="1"> simple/brakes-fast </property>').replace(FAST_KT_LINE, '<property value="0"> simple/brakes-fast-kt </property>');
  return hold === null ? out : out.replace(HOLD_LINE, `<property value="${hold}"> simple/brakes-hold </property>`);
}
/**
 * The shared control run and an airplane's own file as they were at 0.0.58, before the brakes built as the
 * airplane slows: the rule's function gone and its share out of the product, the two numbers not declared (and,
 * if given, the hold it had then).
 */
function at058(aircraft, hold = null) {
  const controls = bytesOf(aircraft, 'aircraft/simple/controls.xml').toString();
  const rule = /\n  <!--(?:(?!-->)[^])*?-->\n  <fcs_function name="simple\/brakes-built">[^]*?\n  <\/fcs_function>/, share = ' <property> simple/brakes-built </property>';
  const numbers = /\n  <property value="[^"]+"> simple\/brakes-fast <\/property>\n  <property value="[^"]+"> simple\/brakes-fast-kt <\/property>/;
  assert.ok(controls.split(rule).length === 2 && controls.split(share).length === 2 && fileOf(aircraft).split(numbers).length === 2, 'the rule, its share in the product and the two numbers, once each');
  const before = { controls: controls.replace(rule, '').replace(share, ''), own: notBuilt(aircraft, hold).replace(numbers, '') };
  for (const text of Object.values(before)) assert.ok(!/brakes-built|brakes-fast/.test(bare(text)), 'the scratch copies have nothing of the rule');
  assert.match(bare(before.controls), /<product> <property> fcs\/brakes-cmd-norm <\/property> <property> simple\/brakes-hold <\/property> <property> simple\/brakes-eased <\/property> <\/product>/, 'the product as it was');
  return before;
}
/** A JSBSim with scratch copies of an airplane's files in the place of its own: `texts` by path. */
async function scratch(aircraft, variant, texts) {
  const m = mount(await loadVariant(variant), aircraft);
  for (const [path, text] of Object.entries(texts)) m.writeFile(`/data/${path}`, text);
  return m;
}
const CONTROLS = 'aircraft/simple/controls.xml';

/** The F-4C's files and settings as they were after pull request 4: no Brakes channel, no brake numbers, the button on JSBSim's two commands. */
function f4cBefore() {
  const paths = { controls: CONTROLS, own: F4C.files[0] }, now = { controls: bytesOf(F4C, paths.controls).toString(), own: fileOf(F4C) };
  const command = /\n <!--(?:(?!-->)[^])*?-->\n <property value="0"> fcs\/brakes-cmd-norm <\/property>\n/, channel = /\n <channel name="Brakes">[^]*?\n <\/channel>\n/;
  const numbers = /\n  <!--(?:(?!-->)[^])*?-->\n  <property value="1"> simple\/brakes-hold <\/property>\n  <property value="[^"]+"> simple\/brakes-fast <\/property>\n  <property value="[^"]+"> simple\/brakes-fast-kt <\/property>\n  <property value="0"> simple\/brakes-ease-tail-ft <\/property>\n  <property value="0"> simple\/brakes-ease-none-deg <\/property>\n  <property value="0"> simple\/brakes-ease-all-deg <\/property>/;
  for (const [text, part] of [[now.controls, command], [now.controls, channel], [now.own, numbers]]) assert.equal(text.split(part).length, 2, `once: ${part}`);
  const before = { controls: now.controls.replace(command, '').replace(channel, ''), own: now.own.replace(numbers, '') };
  // Nothing of the brakes is left but in the comments.
  for (const text of Object.values(before)) assert.ok(!/brakes-|-brake-cmd/.test(bare(text)), 'the scratch copies have nothing of the wheel brakes');
  const aircraft = { ...F4C, controls: { ...F4C.controls, brake: { to: JSBSIMS } } };
  CIRCUIT.set(aircraft, CIRCUIT.get(F4C));
  return { paths, before, aircraft };
}

// Milestone 5's line, flown since milestone 6's part D (line D3) with the F-4C's two new numbers as nothing, in a
// scratch copy of its file: "with its own new numbers its stop is longer, at his word."
test('brakes, F-4C: "Its circuit tapes the same to the last digit as after PR 4", with the same brakes at every speed (D3)', async () => {
  const now = flyCircuit(await scratch(F4C, 'weh', { [F4C.files[0]]: notBuilt(F4C) }), F4C, { record: true });
  assert.ok(now.marks.stopped && now.ended === null && now.touchdowns.length > 0 && now.brakeOn, 'the circuit was flown to a stop, on the brakes');
  const { paths, before, aircraft } = f4cBefore(), old = mount(await loadVariant('weh'), F4C);
  for (const [key, path] of Object.entries(paths)) old.writeFile(`/data/${path}`, before[key]);
  const was = flyCircuit(old, aircraft, { record: true });
  CIRCUIT.delete(aircraft);
  assert.equal(was.tape.steps, now.tape.steps, 'the same length');
  assert.ok(bitEqual(was.tape.states, now.tape.states).equal, `the same flight, bit for bit (${bitEqual(was.tape.states, now.tape.states).reason})`);
  // The inputs: the same names in the same order, but for the brake's one command where there were two.
  assert.deepEqual(was.tape.ins.filter((name) => !JSBSIMS.includes(name)), now.tape.ins.filter((name) => name !== BUTTON), 'the same inputs, the brake\'s aside');
  assert.ok(now.tape.ins.includes(BUTTON) && !now.tape.ins.some((name) => JSBSIMS.includes(name)) && JSBSIMS.every((name) => was.tape.ins.includes(name)) && !was.tape.ins.includes(BUTTON));
  const column = (tape, name) => { const at = tape.ins.indexOf(name), width = tape.ins.length; return Float64Array.from({ length: tape.steps }, (_, k) => tape.inputs[k * width + at]); };
  for (const name of now.tape.ins) for (const old of name === BUTTON ? JSBSIMS : [name]) {
    const a = column(now.tape, name), b = column(was.tape, old);
    assert.ok(a.every((x, k) => Object.is(x, b[k])), `${name}: the same at every step as ${old} was`);
  }
  const sets = (tape) => tape.sets.filter(([name]) => name !== BUTTON && !JSBSIMS.includes(name));
  assert.deepEqual(sets(now.tape), sets(was.tape), 'the same start, the brake\'s aside');
  assert.deepEqual([now.tape.sets.filter(([name]) => name === BUTTON), was.tape.sets.filter(([name]) => JSBSIMS.includes(name))], [[[BUTTON, 1]], JSBSIMS.map((name) => [name, 1])], 'and both start on the brakes');
  const braked = column(now.tape, BUTTON).reduce((sum, x) => sum + x, 0);
  report.line(`brakes, F-4C: with the same brakes at every speed (its two numbers of part D as nothing, in a scratch copy of f4c.xml), the circuit's ${now.tape.steps}-step tape (the brakes on for ${braked} of them) is the same flight, bit for bit, as on scratch copies of controls.xml and f4c.xml without milestone 5's lines and with the Brakes button on JSBSim's own two commands; every input is the same at every step, the one brake command as each of the two was`);
  // With its own numbers the circuit's stop is longer, at the owner's word: reported.
  const own = flyCircuit(await module(F4C), F4C);
  const along = (c) => c.end.along - c.marks.touchdown.along;
  say(`reported, the circuit with the F-4C's own numbers: a landing roll of ${f0(along(own))} ft from ${f0(own.marks.touchdown.knots)} kt (${f0(along(now))} ft with the same brakes at every speed), ${f0(own.seconds)} s from parked to stopped (${f0(now.seconds)})`);
});

// ---- in the air ----

/**
 * A hop: a takeoff from the numbers, 5 s in the air, the throttle closed and a landing straight ahead, to a stop
 * or for a minute. `button` is the Brakes control from the liftoff on. Every step: whether it began with a wheel
 * on the ground, the flight's Brakes control, the command given to the step and JSBSim's two after it, and how
 * much of their hold the brakes had (for where the tail is, and for the speed). With `record`, its tape too.
 */
function hop(m, aircraft, button, { record = false } = {}) {
  const flight = Flight.start(m, aircraft, { record }), rule = ruleIn(flight), at = flight.inputNames.indexOf(BUTTON), rows = [], nose = aircraft === P51D ? 9 : aircraft === KC135R ? 6 : 8;   // the KC-135R's tail is on the runway at 9.6 degrees
  let off = null, touched = null;
  const hold = (r, deg) => P.clamp(0.08 * (deg - r.pitch) - 0.03 * r.pitchRate, -1, 1);
  for (let k = 0; k < Math.round(150 / DT); k++) {
    const r = P.seen(flight), down = flight.onWheels, overGround = flight.value('velocities/vg-fps') / KT;
    assert.equal(down, r.onWheels, 'a wheel on the ground, as the flight has it and as the pilot sees it');
    if (off === null && !down && r.agl > aircraft.standingFt + 20) off = r.t;
    if (off !== null && touched === null && down) touched = r.t;
    if (touched !== null && (r.t > touched + 60 || (flight.value('velocities/vg-fps') < 1 && r.t > touched + 3))) break;
    const takeoff = aircraft === P51D ? (r.onWheels ? (r.kt > 90 ? 1 / 3 : 0) : hold(r, 8)) : P.wingsTakeoffPilot(r);
    if (off === null) flight.fly({ throttle: 1, brake: false, pitch: takeoff, roll: r.onWheels ? 0 : P.wingsLevel(r) });
    else flight.fly({ throttle: r.t < off + 5 ? 0.6 : 0, brake: button, pitch: touched === null ? hold(r, nose) : 0, roll: r.onWheels ? 0 : P.wingsLevel(r) });
    assert.equal(flight.step(1), 0, 'JSBSim stepped');
    assert.equal(flight.ended, null, 'the flight goes on');
    rows.push({ ...r, down, groundKt: overGround, inTheAir: off !== null && touched === null, landed: touched !== null, control: flight.controls.brake, given: flight.inputs[at], command: flight.get(BUTTON), jsbsims: JSBSIMS.map((name) => flight.get(name)), eased: flight.get(EASED), built: rule ? flight.get(BUILT) : 1 });
  }
  const groundKt = flight.value('velocities/vg-fps') / KT, tape = record ? flight.tape() : null;
  flight.dispose();
  return { tape, rows, air: rows.filter((r) => r.inTheAir), after: rows.filter((r) => r.landed), touchdown: rows.find((r) => r.landed), groundKt };
}

// ---- the KC-135R (milestone 6, pull request 5; its own hold since feel round 1; brakes that build since part D) ----
// To 0.0.57 it stopped on the F-4C's numbers, all of JSBSim's brake: from 150 knots in 1,841 ft, shorter than the
// F-4C, and from a landing in about 1,500. The owner, after flying 0.0.56 (15 December 2026): "Too short", and how
// long a stop from a touchdown near 138 knots should take: "4,000-5,000". In 0.0.58 its hold was one strength at
// every speed, 0.27 of JSBSim's brake: from 150 knots 6,192 ft, a taxi stop 258 ft and 10 s (by this file's older
// taxi stop, the engines still spooling down from full power), and parked at full power it was at 74 knots after
// 20 s. His figures for part D: the landing stop as it is (tests/kc135r-ground.test.js holds that line, D4), "a
// taxi stop from 20 knots takes 3 to 4 seconds", and "parked at full power the brakes hold it still".

test('brakes, KC-135R: it stops straight with nothing but wheels touching and the nose never below -3°, whatever the tilt, its brakes building as the rule says; from 150 knots, reported (D8). D5: "from a taxi held at 20 knots by the throttle for 10 s, idle and the Brakes on together: stopped (under half a knot) in 3 to 4 s, straight within 1°, the nose never below -3°, nothing but wheels touching." D6: "parked on its brakes as every flight starts, the throttle full for 30 s: it moves less than 1 ft and is still at the end (under a tenth of a knot). At idle and on the detent too"', async () => {
  const hold = declared(KC135R, HOLD), fast = declared(KC135R, FAST);
  const m = await module(KC135R);
  for (const [name, stick] of [['the phone level', 0], ['full forward tilt held', -1], ['full back tilt held', 1]]) {
    const s = stop(m, KC135R, 150, { stick: () => stick });
    report.line(`brakes, KC-135R, flaps 20, ${name}: ${tell(s, false)}`);
    assert.ok(Math.abs(s.from.kt - 150) < 1 && s.from.onWheels, 'from 150 knots, on its wheels');
    assert.ok(s.stopped, 'it stops');
    assert.ok(s.heading <= 1, `heading within 1 degree (${s.heading})`);
    assert.ok(s.lowestNose >= -3, `the nose never below -3 degrees (${s.lowestNose})`);
    assert.deepEqual(s.touched, [], 'nothing but wheels');
    followsTheRule(KC135R, s);
    assert.ok(Math.abs(s.braking[0].brake - hold * fast) < 1e-12 && s.braking.at(-1).brake > 0.99 * hold, `${f2(hold * fast)} of JSBSim's brake at 150 knots, its hold, ${hold}, by the stop`);
  }
  const hundred = stop(m, KC135R, 100), f4c = stop(await module(F4C), F4C, 150), tanker = stop(m, KC135R, 150);
  say(`${tell(hundred, false)}`);
  say(`reported, from 150 kt with the phone level: the KC-135R ${f0(tanker.ft)} ft (6,192 in 0.0.58), the F-4C ${f0(f4c.ft)} ft: the tanker stops ${tanker.ft < f4c.ft ? 'SHORTER than' : 'longer than'} the fighter. No public figure for its stopping distance was found; the owner's figures set its numbers`);
  assert.ok(hundred.stopped && hundred.touched.length === 0);
  // D5: the taxi stop.
  const taxi = taxiStop(m, KC135R), taxied = taxi.taxi.map((r) => r.groundKt), throttles = taxi.taxi.map((r) => r.throttle);
  report.line(`brakes, KC-135R, the taxi stop: a taxi of ${f1(taxi.taxi.length * DT)} s at ${f1(Math.min(...taxied))} to ${f1(Math.max(...taxied))} kt, the throttle never more than ${f0(100 * Math.max(...throttles))}%; idle and the Brakes on at ${f2(taxi.on.groundKt)} kt: stopped in ${f2(taxi.seconds)} s and ${f0(taxi.ft)} ft (the line: 3 to 4 s), the heading within ${f2(taxi.heading)} degrees (1), the nose never below ${f1(taxi.lowestNose)} (-3); ${gentleFirm(taxi)}; touched besides the wheels: ${taxi.touched.join(', ') || 'nothing'}`);
  assert.ok(taxi.taxi.length >= 10 / DT && Math.abs(taxi.on.groundKt - 20) < 0.1, 'from a taxi of 10 s or more, the brakes on at 20 knots');
  assert.ok(taxi.stopped && taxi.seconds >= 3 && taxi.seconds <= 4, `stopped in ${taxi.seconds} s (3 to 4)`);
  assert.ok(taxi.heading <= 1, `straight within 1 degree (${taxi.heading})`);
  assert.ok(taxi.lowestNose >= -3, `the nose never below -3 degrees (${taxi.lowestNose})`);
  assert.deepEqual(taxi.touched, [], 'nothing but wheels touching');
  // D6: parked on the brakes, as every flight starts: at idle, on the detent's power and at full power, 30 s each.
  const parked = [0, KC135R.detent, 1].map((throttle) => against(m, KC135R, throttle));
  report.line(`brakes, KC-135R, parked on the brakes for 30 s: at idle it moves ${f1(parked[0].ft)} ft; on the detent ${f1(parked[1].ft)} ft; at full power ${f1(parked[2].ft)} ft, ${f2(parked[2].kt)} kt at the end (the line: less than 1 ft, under a tenth of a knot; in 0.0.58 it was at 74 kt after 20 s), JSBSim's brake ${f2(parked[2].brake)}`);
  for (const [k, name] of ['at idle', 'on the detent', 'at full power'].entries()) assert.ok(parked[k].ft < 1 && parked[k].kt < 0.1, `${name} the brakes hold it still (${parked[k].ft} ft, ${parked[k].kt} kt)`);
  // Reported: what its hold must be for that (a start's `sets`): the same brakes at every speed, so only the hold counts.
  const holds = [0.6, 0.7, 0.72, 0.8].map((h) => [h, against(m, KC135R, 1, { sets: [[HOLD, h], ...NOT_BUILT] })]);
  say(`reported, parked at full power for 30 s by the hold alone: ${holds.map(([h, p]) => `${h}: ${p.ft < 1 ? 'holds' : `${f0(p.ft)} ft, ${f0(p.kt)} kt`}`).join('; ')}`);
});

// ---- the rule changes nothing by itself ----

/** The recorded flights that work an airplane's brakes: stops from each speed, full throttle against the brakes for 12 s, and a hop with the Brakes left on. */
function worksTheBrakes(m, aircraft, speeds) {
  let t0 = null;
  return [
    ...speeds.map((kt) => [`a stop from ${kt} kt`, stop(m, aircraft, kt, { start: { record: true } }).tape]),
    ['full throttle against the brakes for 12 s', roll(m, aircraft, (r) => { t0 ??= r.t; return r.t >= t0 + 12 - 1e-9 ? false : { brake: true }; }, { start: { record: true } }).tape],
    ['a hop with the Brakes left on', hop(m, aircraft, true, { record: true }).tape],
  ];
}
const sameFlights = (was, now, what) => { for (const [k, [name, tape]] of now.entries()) sameFlight(was[k][1], tape, `${what}, ${name}`); return now.map(([name, tape]) => `${name} (${tape.steps} steps)`).join(', '); };

test('brakes, D2: "The P-51D, exactly as it is: its two numbers say \'the same at every speed\' ... a recorded flight that works its brakes (stops from 100 knots tail up and from 60 three-point, full throttle against the brakes, a hop with the Brakes left on) tapes the same bit for bit, in both builds, as on scratch copies of the control run and its file as they were at 0.0.58"', async () => {
  assert.deepEqual([declared(P51D, FAST), declared(P51D, FAST_KT)], [1, 0], 'its two numbers: the same at every speed');
  assert.equal(notBuilt(P51D), fileOf(P51D), 'so its file is already the one the rule does nothing for');
  const before = at058(P51D);
  for (const variant of VARIANTS) {
    const now = worksTheBrakes(await moduleWith(P51D, variant), P51D, [100, 60]), was = worksTheBrakes(await scratch(P51D, variant, { [CONTROLS]: before.controls, [P51D.files[0]]: before.own }), P51D, [100, 60]);
    report.line(`brakes, P-51D, ${variant}: the same, bit for bit, on scratch copies of controls.xml and p51d.xml as they were at 0.0.58: ${sameFlights(was, now, `p51d, ${variant}`)}`);
  }
});

test('brakes, D3: "The rule itself changes nothing: with their two new numbers set to \'the same at every speed\' and the KC-135R\'s hold as it was (0.27), the F-4C\'s circuit and a recorded takeoff, stop and hop of the KC-135R tape the same bit for bit as on scratch copies of the files as they were at 0.0.58"', async () => {
  for (const variant of VARIANTS) {
    const f4c = at058(F4C), flown = flyCircuit(await scratch(F4C, variant, { [F4C.files[0]]: notBuilt(F4C) }), F4C, { record: true }), was = flyCircuit(await scratch(F4C, variant, { [CONTROLS]: f4c.controls, [F4C.files[0]]: f4c.own }), F4C, { record: true });
    assert.ok(flown.marks.stopped && flown.ended === null && flown.brakeOn, 'the circuit was flown to a stop, on the brakes');
    sameFlight(was.tape, flown.tape, `${variant}: the F-4C's circuit`);
    report.line(`brakes, F-4C, ${variant}: with the same brakes at every speed, the circuit's ${flown.tape.steps}-step tape is the same, bit for bit, on scratch copies of controls.xml and f4c.xml as they were at 0.0.58`);
    const kc = at058(KC135R, 0.27);
    const now = worksTheBrakes(await scratch(KC135R, variant, { [KC135R.files[0]]: notBuilt(KC135R, 0.27) }), KC135R, [150]), then = worksTheBrakes(await scratch(KC135R, variant, { [CONTROLS]: kc.controls, [KC135R.files[0]]: kc.own }), KC135R, [150]);
    report.line(`brakes, KC-135R, ${variant}: with the same brakes at every speed and its hold of 0.0.58 (0.27), the same, bit for bit, on scratch copies of controls.xml and kc135r.xml as they were at 0.0.58: ${sameFlights(then, now, `kc135r, ${variant}`)}`);
  }
});

test('brakes: "Both: in the air the brake command reads 0 whatever the button ... on touchdown the brakes are as they were left."', async () => {
  for (const aircraft of [P51D, F4C, KC135R]) {   // "Both" when the line was written; the KC-135R since milestone 6
    const m = await module(aircraft), hold = declared(aircraft, HOLD), on = hop(m, aircraft, true), left = hop(m, aircraft, false);
    for (const h of [on, left]) assert.ok(h.air.length > 5 / DT && h.touchdown, `${aircraft.model}: it flew, and came down again`);
    // In the air, the button on at every step: the flight still has it on, and nothing reaches JSBSim.
    const flying = on.rows.filter((r) => r.inTheAir && !r.down);
    assert.ok(flying.length > 5 / DT && flying.every((r) => r.control === true), 'the Brakes control on, all the time it is in the air');
    assert.ok(flying.every((r) => r.given === 0 && r.command === 0 && r.jsbsims.every((x) => x === 0)), 'with no wheel on the ground the command reads 0, and both of JSBSim\'s');
    // Everywhere: the button counts at a step that begins with a wheel on the ground, and at no other.
    for (const r of on.rows) assert.equal(r.given, r.control && r.down ? 1 : 0, 'the command is the button with a wheel on the ground, and nothing with none');
    // On touchdown, as they were left: on.
    const braked = on.after.filter((r) => r.down);
    assert.ok(on.after.every((r) => r.control === true) && on.touchdown.given === 1, 'as they were left: on, from the step after a wheel touches');
    assert.ok(braked.every((r) => r.jsbsims.every((x) => x === hold * r.eased * r.built)), 'and both of JSBSim\'s brakes are what the control run makes of the button on: the hold, by what the tail leaves of it, by what the speed does');
    assert.ok(braked.every((r) => Math.abs(r.built - builtAt(aircraft, r.groundKt)) < 1e-9), 'the share for the speed is the rule\'s');
    assert.ok(most(braked, (r) => r.jsbsims[0]) >= hold * builtAt(aircraft, 1) && most(braked, (r) => r.jsbsims[0]) <= hold, `up to the airplane's hold, ${hold}, less what the rule takes at the knot the hop ends under`);
    // Left off: off.
    assert.ok(left.rows.every((r) => r.control === false && r.given === 0 && r.jsbsims.every((x) => x === 0)), 'left off, they are off in the air and after the touch');
    report.line(`brakes, ${aircraft.model}: a hop with the Brakes control on from the liftoff: ${f1(flying.length * DT)} s with no wheel on the ground, the command and both of JSBSim's 0 at every step of it; it touches at ${f0(on.touchdown.kt)} kt (${f0(-on.touchdown.fpm)} ft/min down) and the brakes are on at the next step, JSBSim's at ${f2(on.touchdown.jsbsims[0])} then and up to ${f2(most(braked, (r) => r.jsbsims[0]))}; ${on.groundKt < 1 ? `stopped ${f1(on.after.length * DT)} s after the touch` : `${f0(on.groundKt)} kt a minute after the touch`}. With it left off: ${f0(left.groundKt)} kt ${f0(left.after.length * DT)} s after the touch`);
  }
  // A flight started in the air with the button on starts with nothing reaching JSBSim.
  const airborne = P.inTheAir(await module(F4C), F4C, 5000, 300, { controls: { brake: true } });
  assert.ok(airborne.controls.brake === true && !airborne.onWheels && airborne.get(BUTTON) === 0 && JSBSIMS.every((name) => airborne.get(name) === 0), 'started in the air with the button on: 0');
  airborne.dispose();
});

// ---- reported ----

test('brakes, reported, no pass or fail: the P-51D on a hillside, where the nose\'s angle says nothing of how high the tail is', async () => {
  const m = await module(P51D), tan = (deg) => Math.tan(deg / DEG);
  // The ground rising to the east; the airplane pointing up it (heading 090) or down it (270).
  const hill = (deg) => sourceFrom((north, east) => 2000 + east * tan(deg) / FT);
  report.line('brakes, reported: the P-51D on a hillside, parked on the brakes at idle for 20 s, then stopped from 60 kt:');
  for (const [deg, headingDeg] of [[5, 270], [8, 270], [10, 270], [12, 270], [5, 90], [10, 90]]) {
    const start = { at: { north: 0, east: 0, headingDeg }, terrain: hill(deg) };
    let t0 = null;
    const parked = roll(m, P51D, (r) => { t0 ??= r.t; return r.t > t0 + 20 ? false : { throttle: 0, brake: true }; }, { start }), end = parked.at(-1), s = stop(m, P51D, 60, { start, seconds: 200 });
    say(`pointing ${headingDeg === 90 ? 'up' : 'down'} a ${deg} degree slope: parked, the nose ${f1(end.pitch)} degrees up, it moves ${f1(Math.hypot(end.north - parked[0].north, end.east - parked[0].east))} ft in the 20 s with JSBSim's brake at ${f2(end.brake)}; ${tell(s)}`);
  }
});
