// The P-51D on its wheels, and the copilot's feet on the ground (src/sim/assists.js, `GroundFeet`; the shared
// control run, aircraft/simple/controls.xml, simple/ground-pedals). Milestone 5, pull request 4
// (docs/milestones/5.md, "PR 4. The copilot's feet on the ground"; the owner, 9 December 2026: "the copilot's
// feet keeping every analog airplane straight on its wheels, the rudder slider still steering"). The "done"
// lines were written in the plan before any of this was built; each test that holds one is named for it, in the
// plan's words, and asserts what the line says. The F-4C's lines of the same pull request are in
// tests/f4c-ground.test.js. Not here: the brakes (pull request 5).
//
// How each line is read, where the plan's words leave a choice. Written before this file's first run, after the
// throwaway flights the plan asks for first (their results are in docs/milestones/5.md, "As built"):
//   "P-51D, flaps 1/2, full throttle"   every line but the coast and the taxi is flown from the numbers as the
//                     game parks it: the brakes let go, full throttle, the flaps at 1/2, the roll stick and
//                     the slider never touched unless the line moves them.
//   "the tail comes up"   the first moment, faster than 30 knots, that the tailwheel is off the runway.
//   "it flies off", "off"   the first moment no wheel touches, none touching again for a second.
//   "heading within 1° throughout"   the furthest the nose is from the heading it started on, at any step from
//                     the brakes' release to flying off.
//   "off three-point"   the main wheels leave with the tailwheel still on the runway: the tail never comes up
//                     first, and on the roll the nose is never more than a degree below its standing angle.
//   "not stalled"     the wing's angle as it flies off is below the file's stall angle.
//   "A third of back tilt from 90 knots"   the phone level to 90 knots, then a third of the pitch stick, held.
//   "Full forward tilt held all the way"   from the brakes' release for 40 s (it never flies off: by then it is
//                     faster than 180 knots, on its main wheels). "The propeller never touches": nothing but
//                     wheels touches. "The nose never below -10°": the pitch angle at every step.
//                     Pull request 6 replaced "the propeller never touches" (the owner, 10 December 2026: a
//                     propeller strike "as in real life"): on the model's wheels, with the propeller where it really
//                     is, it touches with the nose 4.5° down. Now "nothing but wheels and the propeller touches", and
//                     where the propeller first touches is reported.
//   "Coasting from 100 knots, tail up, no slider"   full throttle with the phone level until 100 knots, where
//                     the tail is up; then idle, the pilot holding the tail up with forward tilt (the nose a
//                     degree above level) for as long as the elevator can. With the phone left level instead
//                     the tail comes down within a few knots, and on three wheels it runs straight with or
//                     without feet (reported). "Within 1° down to 40 knots": of the heading at the moment the
//                     throttle closed, at every step until the airspeed is below 40 knots.
//   "With the copilot's feet switched off the same run swings more than 90°"   the same flight, started with the
//                     airplane's copilot settings less `groundFeet`: the furthest the nose is from that heading
//                     before 40 knots. Nothing pushes it: the test adds no disturbance.
//   "Slider full for 2 s at 100 knots tail up, and at 60 three-point"   on that takeoff roll, the phone level,
//                     full throttle: the slider full over from the moment the airspeed passes 100 knots (the
//                     tail is up then by itself: asserted), and on another roll from 60 knots (all three wheels
//                     down: asserted), for 2 s, then let go. Each way.
//   "the nose comes round 2° to 10°"   the heading's change over those 2 s, toward the slider.
//   "where the swing stopped"   the heading at the first moment after letting go that the nose is turning
//                     slower than half a degree a second.
//   "5 s after letting go the heading is within 1° of where the swing stopped"   the heading 5 s after the
//                     slider is let go, and at every step between the two moments.
//   "Taxi at 8 knots, slider full over"   from the numbers, the throttle worked to hold 8 knots over the ground,
//                     the slider full over from 20 s on, for two minutes; the circle is the box round where the
//                     centre of gravity went in the last minute (the F-4C's taxi line's measure).
//
// Every measured number is printed and kept in jsbsim/build/results/checkride-p51d-ground.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { P51D } from '../src/sim/aircraft/p51d.js';
import { FEET, GROUND_FEET, assistWrites } from '../src/sim/assists.js';
import { DT, Flight } from '../src/sim/game.js';
import { FT } from '../src/sim/world.js';
import { Report } from '../jsbsim/tests/lib/harness.js';
import { bytesOf, moduleWith } from './checkride/files.js';
import * as P from './checkride/simple-pilot.js';

const A = P51D;
const DEG = 180 / Math.PI, KT = 1.6878;
/** The command the copilot's pedals are written to, and the airplane's copilot without his feet on the ground. */
const PEDALS = A.assists.groundFeet.to;
const NO_FEET = (({ groundFeet, ...rest }) => rest)(A.assists);
const show = (digits) => (x) => (x === null || x === undefined ? 'never' : x.toFixed(digits));
const f0 = show(0), f1 = show(1), f2 = show(2), f3 = show(3);
const least = (rows, f) => Math.min(...rows.map(f)), most = (rows, f) => Math.max(...rows.map(f));
const turn = (to, from) => ((to - from + 540) % 360) - 180;
const file = bytesOf(A, A.files[0]).toString();
const declared = (name) => Number(file.match(new RegExp(`<property value="([^"]+)"> ${name} </property>`))[1]);

const report = new Report('checkride-p51d-ground');
test.after(() => report.save());
const say = (line) => report.line(`  ${line}`);

let loaded = null;
const module = () => (loaded ??= moduleWith(A, 'weh'));

/**
 * A flight from the numbers, brakes off, flaps 1/2: before every step `pilot(r)` sees it and gives the controls
 * it moves (the rest are left neutral), or false to stop. Each row is what the pilot saw before the step (as the
 * checkride's `seen`), with the heading off the start's (`off`, degrees, right positive), the nose's swing
 * (degrees a second), the ground speed, where it is from the start (feet), and after the step: the slider as
 * flown and the copilot's pedals as written for it (-1 to 1, right positive), the rudder and the tailwheel.
 */
function roll(m, pilot, { seconds = 60, assists } = {}) {
  const flight = Flight.start(m, A, assists === undefined ? {} : { assists });
  const from = flight.where(), heading0 = P.seen(flight).heading, pedalsAt = flight.inputNames.indexOf(PEDALS), rows = [];
  for (let k = 0; k < Math.round(seconds / DT); k++) {
    const r = P.seen(flight), at = flight.where();
    Object.assign(r, { off: turn(r.heading, heading0), swing: flight.value('velocities/r-rad_sec') * DEG, groundKt: flight.value('velocities/vg-fps') / KT, north: (at.north - from.north) / FT, east: (at.east - from.east) / FT,
      tailDown: r.touching.includes('tail wheel'), wheels: r.touching.filter((name) => /wheel/.test(name)).length, angle: P.stallAngle(flight) });
    const c = pilot(r);
    if (c === false) break;
    flight.fly({ throttle: 1, brake: false, flaps: 0.5, pitch: 0, roll: 0, rudder: 0, ...c });
    assert.equal(flight.step(1), 0, 'JSBSim stepped');
    assert.equal(flight.ended, null, 'the flight goes on');
    Object.assign(r, { slider: flight.controls.rudder, pedals: pedalsAt < 0 ? 0 : A.assists.groundFeet.sign * flight.inputs[pedalsAt], rudder: flight.value('fcs/rudder-pos-rad') * DEG, wheel: flight.value('fcs/steer-pos-deg') });
    rows.push(r);
  }
  flight.dispose();
  return rows;
}
/** The copilot's rule, read off a row: what his pedals should be with the slider moved (he only resists the swing), by his share at that airspeed. */
const share = (kt) => P.clamp((kt - FEET.fromKt) / (FEET.fullKt - FEET.fromKt), 0, 1);
const steadies = (r) => share(r.kt) * P.clamp(-A.assists.groundFeet.steadies * r.swing, -1, 1);
const touched = (rows) => [...new Set(rows.flatMap((r) => r.touching.filter((name) => !/wheel/.test(name))))];

/**
 * A takeoff: `stick(r)` the pitch stick, held until a second after the last wheel leaves (or to `seconds`).
 * Returns where the tail came up, where it flew off, the roll's rows, and what the line asks of them.
 */
function takeoff(m, stick, { seconds = 45 } = {}) {
  let clear = 0;
  const rows = roll(m, (r) => { clear = r.onWheels ? 0 : clear + 1; return clear > 1 / DT ? false : { pitch: stick(r) }; }, { seconds });
  const offAt = clear > 1 / DT ? rows.length - clear : -1, onRoll = offAt < 0 ? rows : rows.slice(0, offAt), fast = onRoll.filter((r) => r.kt > 30);
  return { rows, off: offAt < 0 ? null : rows[offAt], tailUp: fast.find((r) => !r.tailDown) ?? null, heading: most(onRoll, (r) => Math.abs(r.off)), lowestNose: least(fast, (r) => r.pitch), mostBank: most(onRoll, (r) => Math.abs(r.bank)),
    sideways: most(onRoll, (r) => Math.abs(r.north)), pedals: most(onRoll, (r) => Math.abs(r.pedals)), touched: touched(rows), fastest: most(rows, (r) => r.kt), seconds };
}
const tell = (t) => `the tail comes up at ${f1(t.tailUp?.kt)} kt, ${t.off ? `it flies off at ${f1(t.off.kt)} kt with the nose ${f1(t.off.pitch)} degrees up and the wing at ${f1(t.off.alpha)} of ${f1(t.off.angle)} degrees` : `it does not fly off in ${t.seconds} s (${f0(t.fastest)} kt then)`}; the heading within ${f2(t.heading)} degrees throughout, ${f1(t.sideways)} ft from the centreline at the most; the lowest the nose went on the roll ${f1(t.lowestNose)} degrees; the copilot's pedals up to ${f0(t.pedals * 100)}% of their travel; banked ${f2(t.mostBank)} degrees at the most; touched besides the wheels: ${t.touched.join(', ') || 'nothing'}`;

// ---- the settings ----

test('p51d ground: every analog airplane has the copilot\'s feet on the ground, written to one command the shared control run adds to the pilot\'s pedals; the rule\'s numbers', async () => {
  // How hard he steadies the swing while the pilot steers is the airplane's own number: a taildragger's, which
  // swings away with its tail up; a nosewheel airplane runs straight by itself, and the F-4C's is nothing.
  for (const [aircraft, steadies] of [[A, 0.35], [F4C, 0]]) {
    assert.deepEqual(aircraft.assists.groundFeet, { to: 'fcs/copilot-pedals-cmd-norm', sign: -1, steadies }, `${aircraft.model}: his pedals, right positive, into JSBSim's sense (positive nose left)`);
    // (And, since milestone 5's feel round 1, the Advanced trim switch and his trim, nothing while the switch is off: tests/trim-switch.test.js.)
    assert.deepEqual(assistWrites(aircraft.assists), ['fcs/pitch-trim-cmd-norm', aircraft.assists.copilotTrim.on, aircraft.assists.copilotTrim.to, 'fcs/rudder-cmd-norm', PEDALS], `${aircraft.model}: the copilot writes the trim he holds, the rudder in the air and the pedals on the ground`);
  }
  assert.ok(!assistWrites(NO_FEET).includes(PEDALS), 'and a flight started without them does not write it');
  const controls = bytesOf(A, 'aircraft/simple/controls.xml').toString(), live = controls.replace(/<!--[^]*?-->/g, '');
  assert.equal(live.split(`<property value="0"> ${PEDALS} </property>`).length, 2, 'the control run declares the command once, as nothing');
  assert.match(live, /<fcs_function name="simple\/ground-pedals">\s*<function>\s*<product>\s*<value> -1 <\/value>\s*<sum>\s*<property> fcs\/pilot-rudder-cmd-norm <\/property>\s*<property> fcs\/copilot-pedals-cmd-norm <\/property>\s*<\/sum>/, 'and the pedals on the ground are the pilot\'s and the copilot\'s, added');
  assert.deepEqual(GROUND_FEET, { perDeg: 0.4, perDegASecond: 0.2, keepsSeconds: 1 / 3 });
  assert.deepEqual([FEET.fromKt, FEET.fullKt], [20, 40], 'he comes in with the speed as his feet in the air do');
  // Read back from a flight: the command is an input, and with the airplane standing he asks for nothing.
  const flight = Flight.start(await module(), A), bare = Flight.start(await module(), A, { assists: NO_FEET });
  assert.ok(flight.inputNames.includes(PEDALS) && !bare.inputNames.includes(PEDALS));
  assert.ok(flight.get(PEDALS) === 0, 'standing, he asks for nothing');
  flight.dispose(); bare.dispose();
  report.line(`p51d ground: the copilot's feet on the ground: ${GROUND_FEET.perDeg} of the pedals for each degree off the heading he holds, ${GROUND_FEET.perDegASecond} against each degree a second of swing, in from ${FEET.fromKt} to ${FEET.fullKt} kt; written to ${PEDALS} on the P-51D and the F-4C alike. While the pilot steers he steadies the swing by the airplane's own number: the P-51D's ${A.assists.groundFeet.steadies} for each degree a second, the F-4C's ${F4C.assists.groundFeet.steadies}. The P-51D's rudder goes ${declared('simple/rudder-deg')} degrees each way and its tailwheel steers ${Math.abs(Number(file.match(/<max_steer unit="DEG"> (\S+) <\/max_steer>/)[1]))}, a half of it at ${declared('simple/steer-fade-kt')} kt`);
});

// ---- the takeoff ----

test('p51d ground: "Phone level: the tail comes up between 75 and 95 knots, it flies off between 130 and 150, heading within 1° throughout."', async () => {
  const t = takeoff(await module(), () => 0);
  report.line(`p51d ground: the takeoff, 1/2 flaps, full throttle, the phone level, the slider never touched: ${tell(t)} (the lines: tail up 75 to 95, off 130 to 150, within 1 degree)`);
  assert.ok(t.tailUp && t.tailUp.kt >= 75 && t.tailUp.kt <= 95, `the tail comes up at ${t.tailUp?.kt} kt`);
  assert.ok(t.off && t.off.kt >= 130 && t.off.kt <= 150, `it flies off at ${t.off?.kt} kt`);
  assert.ok(t.heading <= 1, `heading within 1 degree throughout (${t.heading})`);
  assert.deepEqual(t.touched, [], 'nothing but wheels touches');
});

test('p51d ground: "Full back tilt held: off three-point between 90 and 105 knots, not stalled, within 1°. A third of back tilt from 90 knots: off between 95 and 115."', async () => {
  const m = await module(), back = takeoff(m, () => 1), third = takeoff(m, (r) => (r.kt > 90 ? 1 / 3 : 0));
  const mainsLeft = back.rows.find((r) => r.kt > 30 && !r.touching.some((name) => /main wheel/.test(name)));
  report.line(`p51d ground: the takeoff with full back tilt held: ${tell(back)}; the main wheels leave at ${f1(mainsLeft?.kt)} kt with the tailwheel ${mainsLeft?.tailDown ? 'still on the runway' : 'ALREADY UP'} (the lines: off three-point 90 to 105, not stalled, within 1 degree)`);
  say(`a third of back tilt from 90 kt: ${tell(third)} (the line: off 95 to 115)`);
  assert.ok(back.off && back.off.kt >= 90 && back.off.kt <= 105, `full back tilt: off at ${back.off?.kt} kt`);
  assert.ok(mainsLeft && mainsLeft.tailDown && (back.tailUp === null || back.tailUp.t >= mainsLeft.t), 'three-point: the main wheels leave with the tailwheel still on the runway');
  assert.ok(back.lowestNose >= A.standingPitchDeg - 1, `and the tail never came up on the roll (the nose never below ${back.lowestNose} degrees)`);
  assert.ok(back.off.alpha < back.off.angle, `not stalled: the wing at ${back.off.alpha} of ${back.off.angle} degrees`);
  assert.ok(back.heading <= 1, `within 1 degree (${back.heading})`);
  assert.ok(third.off && third.off.kt >= 95 && third.off.kt <= 115, `a third of back tilt from 90 kt: off at ${third.off?.kt} kt`);
  assert.ok(third.heading <= 1, `and within 1 degree too (${third.heading})`);
  assert.deepEqual([...back.touched, ...third.touched], [], 'nothing but wheels touches');
});

test('p51d ground: "Full forward tilt held all the way: within 1°, the nose never below -10°; nothing but wheels and the propeller touches (the owner, 10 December 2026: a propeller strike, as in real life)."', async () => {
  const t = takeoff(await module(), () => -1, { seconds: 40 }), end = t.rows.at(-1), strike = t.rows.find((r) => r.touching.includes('propeller'));
  report.line(`p51d ground: full forward tilt held from the brakes' release for ${t.seconds} s: ${tell(t)}; it ends at ${f0(end.kt)} kt on ${end.wheels} wheels; the propeller first touches ${strike ? `at ${f0(strike.kt)} kt with the nose ${f1(strike.pitch)} degrees` : 'never'} (the lines: within 1 degree, the nose never below -10, nothing but wheels and the propeller touches)`);
  assert.equal(t.off, null, 'it stays on its wheels all the way');
  assert.ok(end.kt > 150 && t.rows.length === Math.round(t.seconds / DT), 'held all the way');
  assert.ok(t.heading <= 1, `within 1 degree (${t.heading})`);
  assert.deepEqual(t.touched.filter((name) => name !== 'propeller'), [], 'nothing but wheels and the propeller touches');
  assert.ok(least(t.rows, (r) => r.pitch) >= -10, `the nose never below -10 degrees (${least(t.rows, (r) => r.pitch)})`);
});

// ---- the coast ----

/** The pilot holding the tail up: the pitch stick that keeps the nose a degree above level, for as long as the elevator can. */
const tailHeldUp = (r) => P.clamp(0.08 * (1 - r.pitch) - 0.03 * r.pitchRate, -1, 1);
/** Full throttle with the phone level to 100 knots, then idle and `stick(r)`, to 5 knots over the ground. Returns the coast's rows, from the throttle's closing. */
function coast(m, stick, assists) {
  let idle = false;
  const rows = roll(m, (r) => { idle ||= r.kt >= 100; return idle && r.groundKt < 5 ? false : { throttle: idle ? 0 : 1, pitch: idle ? stick(r) : 0 }; }, { seconds: 150, assists });
  const from = rows.findIndex((r) => r.kt >= 100), all = rows.slice(from), slow = all.findIndex((r) => r.kt < 40), to40 = slow < 0 ? all : all.slice(0, slow);
  let swung = 0;
  for (let i = 1; i < all.length; i++) swung += Math.abs(turn(all[i].heading, all[i - 1].heading));
  return { from: all[0], all, to40, reached40: slow >= 0, heading: most(to40, (r) => Math.abs(r.off - all[0].off)), tailDown: all.find((r) => r.tailDown) ?? null, swung, touched: touched(all), pedals: most(to40, (r) => Math.abs(r.pedals)), sideways: most(all, (r) => Math.abs(r.north - all[0].north)) };
}
const tellCoast = (c) => `the heading within ${f2(c.heading)} degrees down to 40 kt (${f1(c.to40.length * DT)} s), the tail down at ${f1(c.tailDown?.kt)} kt; to a stop the nose swung ${f0(c.swung)} degrees in all and it went ${f0(c.sideways)} ft sideways; the copilot's pedals up to ${f0(c.pedals * 100)}%; touched besides the wheels: ${c.touched.join(', ') || 'nothing'}`;

test('p51d ground: "Coasting from 100 knots, tail up, no slider: within 1° down to 40 knots. With the copilot\'s feet switched off the same run swings more than 90°: the test can tell."', async () => {
  const m = await module(), held = coast(m, tailHeldUp), without = coast(m, tailHeldUp, NO_FEET);
  report.line(`p51d ground: coasting from 100 kt at idle, the pilot holding the tail up, the slider never touched: ${tellCoast(held)} (the line: within 1 degree)`);
  say(`the same with the copilot's feet switched off: ${tellCoast(without)} (the line: more than 90 degrees)`);
  for (const c of [held, without]) assert.ok(Math.abs(c.from.kt - 100) < 1 && !c.from.tailDown && c.from.onWheels && c.reached40, 'from 100 knots, tail up, down to 40');
  assert.ok(held.tailDown.kt < 85, `the tail was held up for a while (down at ${held.tailDown.kt} kt)`);
  assert.ok(held.heading <= 1, `within 1 degree down to 40 knots (${held.heading})`);
  assert.deepEqual(held.touched, [], 'nothing but wheels touches');
  assert.ok(without.heading > 90, `with his feet switched off it swings more than 90 degrees (${without.heading})`);
  // Reported: the phone left level instead, where the tail comes down by itself, and full forward tilt.
  for (const [name, stick] of [['the phone level', () => 0], ['full forward tilt held', () => -1]]) say(`reported, ${name}: with his feet: ${tellCoast(coast(m, stick))}. Without: ${tellCoast(coast(m, stick, NO_FEET))}`);
});

// ---- the slider ----

/** The takeoff roll, phone level, full throttle; from `kt` (or from the moment `when(r)` says) the slider at `slider` for 2 s, then let go for 6 more. */
function slide(m, kt, slider, { throttle = () => 1, stick = () => 0, when = (r) => r.kt >= kt } = {}) {
  let began = null;
  const rows = roll(m, (r) => {
    if (began === null && when(r)) began = r.t;
    if (began !== null && r.t > began + 8) return false;
    return { throttle: throttle(r), pitch: stick(r), rudder: began !== null && r.t < began + 2 - 1e-9 ? slider : 0 };
  });
  const sign = Math.sign(slider), at = (s) => rows.find((r) => r.t >= began + s - 1e-9), start = at(0), go = at(2), five = at(7);
  const sliding = rows.filter((r) => r.t >= start.t && r.t < go.t), after = rows.filter((r) => r.t >= go.t && r.t <= five.t), stopped = after.find((r) => r.swing * sign < 0.5) ?? null;
  const settling = stopped ? after.filter((r) => r.t >= stopped.t) : [];
  return { start, go, five, stopped, sliding, round: sign * (go.off - start.off), stoppedAt: stopped ? sign * (stopped.off - start.off) : null, stoppedAfter: stopped ? stopped.t - go.t : null,
    from5: stopped ? Math.abs(five.off - stopped.off) : null, between: stopped ? most(settling, (r) => Math.abs(r.off - stopped.off)) : null, mostBank: most([...sliding, ...after].filter((r) => r.onWheels), (r) => Math.abs(r.bank)),
    fewest: least(sliding, (r) => r.wheels), touched: touched([...sliding, ...after]), rule: most(sliding.filter((r) => r.onWheels), (r) => Math.abs(r.pedals - steadies(r))), pedals: [least(sliding, (r) => r.pedals * sign), most(after, (r) => Math.abs(r.pedals))] };
}
const tellSlide = (s) => `the nose comes round ${f2(s.round)} degrees in the 2 s (to ${f0(s.go.kt)} kt); let go, the swing stops ${f2(s.stoppedAfter)} s later at ${f2(s.stoppedAt)} degrees, and 5 s after letting go the heading is ${f2(s.from5)} degrees from there (${f2(s.between)} at the most between; ${f0(s.five.kt)} kt then, on ${s.five.wheels} wheel${s.five.wheels === 1 ? '' : 's'}); banked ${f2(s.mostBank)} degrees at the most on the wheels, on ${s.fewest} wheels at the least while sliding; the copilot's pedals went ${f0(-s.pedals[0] * 100)}% against the slider, and up to ${f0(s.pedals[1] * 100)}% after it was let go; touched besides the wheels: ${s.touched.join(', ') || 'nothing'}`;

test('p51d ground: "Slider full for 2 s at 100 knots tail up, and at 60 three-point: the nose comes round 2° to 10°; 5 s after letting go the heading is within 1° of where the swing stopped."', async () => {
  const m = await module();
  for (const [kt, tailUp] of [[100, true], [60, false]]) for (const [name, slider] of [['right', 1], ['left', -1]]) {
    const s = slide(m, kt, slider);
    report.line(`p51d ground: on the takeoff roll at ${f1(s.start.kt)} kt, ${s.start.tailDown ? 'three-point' : 'tail up'}, full throttle, the slider full ${name} for 2 s: ${tellSlide(s)} (the lines: 2 to 10 degrees round; within 1 degree of where the swing stopped)`);
    assert.ok(Math.abs(s.start.kt - kt) < 1 && s.start.tailDown === !tailUp && s.start.wheels === (tailUp ? 2 : 3), `at ${kt} knots, ${tailUp ? 'tail up' : 'three-point'}`);
    assert.ok(s.sliding.every((r) => r.slider === slider) && s.go.slider === 0, 'the slider full over for the 2 s, then let go');
    assert.ok(s.round >= 2 && s.round <= 10, `the nose comes round ${s.round} degrees`);
    assert.ok(s.stopped, 'the swing stopped');
    assert.ok(s.from5 <= 1 && s.between <= 1, `5 s after letting go the heading is within 1 degree of where the swing stopped (${s.from5}; ${s.between} at the most between)`);
    assert.deepEqual(s.touched, [], 'nothing but wheels touches');
    // "Slider moved, the pilot steers and the copilot only steadies the swing": while it is moved his pedals are the swing's alone, against it.
    assert.ok(s.rule < 1e-9, `while the slider is moved the copilot only resists the swing (${s.rule} from that)`);
    assert.ok(s.pedals[0] < 0, 'against the slider');
  }
  // Reported: half of the slider's travel (a quarter of the pedals, through its softer middle); and on a coast with the tail held up, where the tailwheel takes none of it.
  const half = slide(m, 100, 0.25);
  say(`reported, the slider half over (a quarter of the pedals) for 2 s at 100 kt, tail up: ${tellSlide(half)}`);
  let idle = false;
  const coasting = slide(m, 100, 1, { throttle: (r) => ((idle ||= r.kt >= 105) ? 0 : 1), stick: (r) => (idle ? tailHeldUp(r) : 0), when: (r) => idle && r.kt <= 100 });
  say(`reported, coasting at idle with the tail held up by the pilot (full throttle to 105 kt, then idle), the slider full right for 2 s as it slows through ${f0(coasting.start.kt)} kt: ${tellSlide(coasting)}`);
});

// ---- the taxi ----

test('p51d ground: "Taxi at 8 knots, slider full over: a circle no wider than 100 ft."', async () => {
  const m = await module();
  for (const [name, slider] of [['right', 1], ['left', -1]]) {
    let power = 0.1, t0 = null;
    const box = { w: Infinity, e: -Infinity, s: Infinity, n: -Infinity };
    const rows = roll(m, (r) => {
      t0 ??= r.t;
      const t = r.t - t0;
      power = P.clamp(power + 0.02 * DT * (8 - r.groundKt), 0, 0.5);
      if (t > 60) { box.w = Math.min(box.w, r.east); box.e = Math.max(box.e, r.east); box.s = Math.min(box.s, r.north); box.n = Math.max(box.n, r.north); }
      return { throttle: P.clamp(power + 0.05 * (8 - r.groundKt), 0, 0.6), rudder: t > 20 ? slider : 0 };
    }, { seconds: 120 });
    const last = rows.slice(-Math.round(60 / DT)), circle = ((box.e - box.w) + (box.n - box.s)) / 2, end = rows.at(-1);
    report.line(`p51d ground: a taxi, the slider full ${name}: a circle ${f1(circle)} ft across at ${f1(least(last, (r) => r.groundKt))} to ${f1(most(last, (r) => r.groundKt))} kt over the ground (the line: at 8 knots, no wider than 100 ft); the tailwheel ${f1(end.wheel)} degrees, the rudder ${f1(end.rudder)}, on ${least(last, (r) => r.wheels)} wheels, banked ${f2(most(last, (r) => Math.abs(r.bank)))} degrees at the most; the copilot's pedals ${f3(most(rows, (r) => Math.abs(r.pedals)))} at the most: below ${FEET.fromKt} kt a taxi is the pilot's alone`);
    assert.ok(least(last, (r) => r.groundKt) > 7 && most(last, (r) => r.groundKt) < 9, 'at 8 knots');
    assert.ok(circle <= 100, `a circle ${circle} ft across`);
    assert.ok(circle > 10, 'and it does go round');
    assert.ok(Math.sign(end.swing) === slider, 'the way the slider says');
    assert.equal(most(rows, (r) => Math.abs(r.pedals)), 0, 'the copilot does nothing at a taxi');
    assert.deepEqual(touched(rows), [], 'nothing but wheels touches');
  }
});

// ---- reported ----

test('p51d ground, reported, no pass or fail: the tilt held on the takeoff roll, with the copilot\'s feet and without', async () => {
  const m = await module();
  report.line('p51d ground, reported: the takeoff with the roll stick held, the phone level in pitch (the tilt is the ailerons on the ground, and banks it on its wheels):');
  for (const [name, tilt, fromKt] of [['a quarter of right tilt from 40 kt', 0.25, 40], ['full right tilt from the start', 1, -1]]) for (const [who, assists] of [['with his feet', undefined], ['without', NO_FEET]]) {
    let clear = 0;
    const rows = roll(m, (r) => { clear = r.onWheels ? 0 : clear + 1; return clear > 0 ? false : { roll: r.kt > fromKt ? tilt : 0 }; }, { seconds: 45, assists });
    say(`${name}, ${who}: the heading ${f2(most(rows, (r) => Math.abs(r.off)))} degrees off at the most, banked ${f1(most(rows, (r) => Math.abs(r.bank)))} on the wheels, ${f0(most(rows, (r) => Math.abs(r.north)))} ft from the centreline; ${clear > 0 ? `off at ${f0(rows.at(-1).kt)} kt` : 'it did not fly off'}; touched besides the wheels: ${touched(rows).join(', ') || 'nothing'}`);
  }
});
