// The KC-135R on its wheels (aircraft/kc135r/kc135r.xml, src/sim/aircraft/kc135r.js): its takeoff, its landing,
// its steering and the points of its airframe that reach the ground first. Milestone 6, pull request 5
// (docs/milestones/6.md, "PR 5. On its wheels, headless"). The "done" lines were written in the plan before any of
// this was built; each test that holds one is named for it, in the plan's words, and asserts what the line says.
// After the P-51D's (tests/p51d-ground.test.js) and the F-4C's (tests/f4c-ground.test.js). Its brakes beside the
// other airplanes' are in tests/brakes.test.js, and its takeoff from every runway end in tests/runways.test.js.
//
// How each line is read, where the plan's words leave a choice. Written before this file's first run, after the
// throwaway flights the plan asks for first (their results are in docs/milestones/6.md, "As built"):
//   "Takeoff at flaps 20, full power, the slider untouched"   from the numbers as the game parks it: the brakes
//                     let go, full throttle, the flaps at 20, the roll stick and the slider never touched on
//                     the wheels (the wings held level in the air).
//   "full back tilt lifts the nosewheel at 137 knots within 10"   the phone level to 80 knots, then full back
//                     tilt, held (the checkride's takeoff: the owner's own way); the airspeed at the first
//                     moment, faster than 30 knots, that the nosewheel is off the runway.
//   "once it flies, phone level, the speed it settles at in the climb is reported beside his 170"   full back
//                     tilt until no wheel has touched for a second, then the phone level, full power, for
//                     three minutes. The tanker has a long slow swing in pitch (42 s: CLAUDE.md), and letting
//                     go at liftoff starts it, so the speed is the mean over two swings (84 s), read twice:
//                     from 20 s after liftoff, and over the 84 s after that. No pass or fail.
//   "airborne in under 3,500 ft"   over the ground, from the brakes' release to the liftoff: the first moment
//                     no wheel touches, none touching again for a second.
//   "the heading within 1°"   the furthest the nose is from the heading it started on, at any step from the
//                     brakes' release to the liftoff.
//   "nothing but wheels touches, the tail included"   no contact point of the airplane's but its wheels touches
//                     at any step of the whole flight; the nose's angle with a wheel still down is printed
//                     beside the angle that puts the tail's underside on the runway.
//   "A landing from a 149 knot final, gear and flaps 50"   started in the air level at 149 knots, 600 ft above
//                     flat ground, gear down, flaps 50, crash override off. The pilot holds the nose 3 degrees
//                     below where level flight had it and 149 knots with the throttle (an airplane this slow in
//                     pitch makes the checkride's own final pilot hunt: CLAUDE.md), which settles on a 3 degree
//                     path; with the wheels 50 ft up, idle, and the nose held 2 degrees above where level
//                     flight had it until a wheel touches. The final's own speed and descent rate are checked.
//   "brakes on at touchdown"   from the step after any wheel first touches: the Brakes button on, the throttle
//                     closed, the phone level, the slider untouched.
//   "stopped in under 4,000 ft"   REPLACED at the owner's word after he flew 0.0.56 (feel round 1, part C; 15
//                     December 2026): the 1,502 ft it took on the F-4C's brake was "Too short", and a stop from
//                     a touchdown near 138 knots should take "4,000-5,000". The line since, written in the plan
//                     before anything was flown for it: "stopped in 4,000 to 5,000 ft". Read as before:
//                     over the ground, from where it first touched to the first moment the ground
//                     speed is under half a knot.
//                     Part D (#120, brakes that build as the airplane slows; his answer of 15 December: the
//                     landing stop "stays 4,000 to 5,000 ft") keeps the line as written and adds, written in
//                     the plan before anything was built: "Gentle at first and firm at the end: JSBSim's brake
//                     at the touch is less than half of what it is at the stop, and it slows fewer knots a
//                     second over the first 2 s on the brakes than over the last 2 s."
//                     Part D's second build (the owner's own rule, the same day: the brakes start at the
//                     airplane's share at the speed they went on at and are all on at a stop) REPLACES both
//                     at his word: "What if I stop caring about 'realistic' ground roll distances? What if
//                     we start at 0.5?" The distance is reported; the first build's 4,549 ft is on record.
//                     The line since, E4, written in the plan before it was built: "JSBSim's brake at the
//                     first step on the brakes is the starting share of the hold (within a hundredth) and at
//                     the stop 0.99 of the hold or more; it slows fewer knots a second over the first 2 s on
//                     the brakes than over the last 2 s; and the stop is longer than the same landing with
//                     the same brakes at every speed, flown beside it" (a start's `sets`: the share as 1).
//   "straight within 2°"   the furthest the nose is from its heading at the touch, at every step from then
//                     until it has stood still for 3 s.
//   "The slider full for 3 s at 100 knots"   on the takeoff roll, the phone level, full throttle: the slider
//                     full over from the moment the airspeed passes 100 knots, for 3 s, then let go. Each way.
//   "the nose comes round 3° to 12°"   the heading's change over those 3 s, toward the slider. THE LINE IS NOT
//                     MET: in the throwaway flights it came round 15.4 degrees. It is the rudder, not the
//                     nosewheel (which is 1.5 degrees over at that speed; with no steering at all, 13.4): the
//                     tunnel's rudder (NASA TM 73,250) over 25 degrees of travel is three times the F-4C's for
//                     its size, and the line was written round the F-4C's 11.8. The file's rudder is a public
//                     figure and is not cut to meet a line; the line stays on record in the plan as failed, and
//                     is flown and printed here. In its place, written before this file's first run: the nose
//                     comes round 3° to 18°, with every wheel on the runway, banked under 3° and nothing but
//                     wheels touching. The owner's decision, asked after Codex's review of this pull request
//                     (#134; 14 December 2026): leave the rudder as it is, the limit 18, and judge it on his
//                     phone from the flight card.
//   "let go, held within 1°"   as the F-4C's and the P-51D's: 5 s after letting go the heading is within 1
//                     degree of where the swing stopped (the first moment after letting go that the nose is
//                     turning slower than half a degree a second), and at every step between.
//   "A taxi turn at 10 knots: reported"   from the numbers, the throttle worked to hold 10 knots over the
//                     ground, the slider full over from 30 s on, for three minutes; the circle is the box
//                     round where the centre of gravity went in the last minute and a half. No pass or fail.
//   "Banked on the runway until something touches"   the takeoff roll, phone level in pitch; from 100 knots
//                     full roll tilt, held (the tilt is the ailerons on the ground), crash override off, until
//                     an outboard pod is on the runway and a second more.
//   "an outboard pod before the wingtip"   the wingtip has not touched by then. Printed with it, as flown in
//                     the throwaway flights: the INBOARD pod of that side is on the runway first, at a
//                     shallower angle (the model's inboard pods hang 1.37 ft above the tyres' ground).
//   "at the angle the model gives"   the bank at each pod's first touch is within 1 degree of the angle the
//                     file's points give about that side's main wheels standing (the legs give under the
//                     weight, and by then the wing carries most of it); and the file's points are the model's
//                     (models/measure.mjs) within an inch.
//   "a scrape, not a crash"   no touch of those is a hard impact, and the flight goes on.
//
// Every measured number is printed and kept in jsbsim/build/results/checkride-kc135r-ground.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { KC135R } from '../src/sim/aircraft/kc135r.js';
import { DT, Flight } from '../src/sim/game.js';
import { FT } from '../src/sim/world.js';
import { Report } from '../jsbsim/tests/lib/harness.js';
import { contactPoints } from '../models/measure.mjs';
import { readGlb } from '../models/glb.mjs';
import { CLIMBOUT, ROTATION } from './checkride/kc135r-book.js';
import { bytesOf, moduleWith } from './checkride/files.js';
import { landing as flyLanding, watch } from './checkride/landing.js';
import * as P from './checkride/simple-pilot.js';

const A = KC135R;
const DEG = 180 / Math.PI, KT = 1.6878, FLAPS_20 = 0.4;
/** The stall in the fuselage's angle of attack, degrees, which the state has: the wing's stall angle less how far the wing is set nose-up on the fuselage. */
const STALL_DEG = A.buffet.fullDeg - A.buffet.setDeg;
const show = (digits) => (x) => (x === null || x === undefined ? 'never' : x.toFixed(digits));
const f0 = show(0), f1 = show(1), f2 = show(2);
const least = (rows, f) => Math.min(...rows.map(f)), most = (rows, f) => Math.max(...rows.map(f)), mean = (rows, f) => rows.reduce((sum, r) => sum + f(r), 0) / rows.length;
const turn = (to, from) => ((to - from + 540) % 360) - 180;
const file = bytesOf(A, A.files[0]).toString();
const declared = (name) => Number(file.match(new RegExp(`<property value="([^"]+)"> ${name} </property>`))[1]);
/** The file's contact points, in its order: feet forward, right and down from the centre of gravity. */
const POINTS = [...file.matchAll(/<contact type="(BOGEY|STRUCTURE)" name="([A-Z_]+)">\s*<location unit="IN">\s*<x> (\S+) <\/x>\s*<y> (\S+) <\/y>\s*<z> (\S+) <\/z>/g)]
  .map(([, type, name, x, y, z], k) => ({ type, name, reads: A.contacts[k], at: [-Number(x) / 12, Number(y) / 12, -Number(z) / 12] }));
const point = (reads) => POINTS.find((p) => p.reads === reads);

const report = new Report('checkride-kc135r-ground');
test.after(() => report.save());
const say = (line) => report.line(`  ${line}`);

let loaded = null;
const module = () => (loaded ??= moduleWith(A, 'weh'));

/**
 * A flight from the numbers, brakes off, flaps 20, full throttle: before every step `pilot(r)` sees it and gives
 * the controls it moves (the rest are left neutral), or false to stop. Each row is what the pilot saw before the
 * step, with the steered wheel's angle and the touches reported after it.
 */
function roll(m, pilot, { seconds = 60, start = {} } = {}) {
  const flight = Flight.start(m, A, start), from = flight.where(), heading0 = P.seen(flight).heading, rows = [], touches = [];
  for (let k = 0; k < Math.round(seconds / DT); k++) {
    const r = watch(flight, from, heading0), c = pilot(r);
    if (c === false) break;
    flight.fly({ throttle: 1, brake: false, flaps: FLAPS_20, pitch: 0, roll: 0, rudder: 0, ...c });
    assert.equal(flight.step(1), 0, 'JSBSim stepped');
    touches.push(...flight.rules.takeEvents().filter((e) => e.type === 'touch'));
    assert.equal(flight.ended, null, 'the flight goes on');
    Object.assign(r, { wheel: flight.value('fcs/steer-pos-deg'), rudder: flight.value('fcs/rudder-pos-rad') * DEG });
    rows.push(r);
  }
  flight.dispose();
  return { rows, touches };
}
const touched = (rows) => [...new Set(rows.flatMap((r) => r.touching.filter((name) => !/wheel/.test(name))))];
/**
 * The angle, degrees, that puts a point of the file on the ground with the airplane standing on its main wheels:
 * banked toward it, or nose up. The ground is where it stands, `standingFt` below the centre of gravity (the
 * file's legs are longer by what they give under the weight).
 */
const mains = point('right main wheels').at;
const bankFor = (p) => Math.atan2(A.standingFt - p.at[2], Math.abs(p.at[1]) - mains[1]) * DEG;
const noseUpFor = (p) => Math.atan2(A.standingFt - p.at[2], mains[0] - p.at[0]) * DEG;

// ---- the file's points ----

test('kc135r ground: the file\'s wheels and airframe points are the owner\'s model\'s; the nosewheel steers and the main wheels brake; its steering is the F-4C\'s number, and its brakes hold by its own', async () => {
  assert.deepEqual(POINTS.map((p) => p.name), ['NOSE_WHEEL', 'LEFT_MAIN_WHEELS', 'RIGHT_MAIN_WHEELS', 'NOSE', 'FORWARD_BELLY', 'AFT_BELLY', 'LEFT_INBOARD_POD', 'RIGHT_INBOARD_POD', 'LEFT_OUTBOARD_POD', 'RIGHT_OUTBOARD_POD',
    'LEFT_WINGTIP', 'RIGHT_WINGTIP', 'TAIL_UNDERSIDE', 'BOOM', 'LEFT_STABILIZER_TIP', 'RIGHT_STABILIZER_TIP', 'FIN_TOP', 'FUSELAGE_TOP'], 'the file\'s contact points, in order');
  assert.deepEqual(A.contacts, ['nose wheel', 'left main wheels', 'right main wheels', 'nose', 'belly (forward)', 'belly (aft)', 'left inboard pod', 'right inboard pod', 'left outboard pod', 'right outboard pod',
    'left wingtip', 'right wingtip', 'tail underside', 'boom', 'left stabilizer tip', 'right stabilizer tip', 'top of the fin', 'top of the fuselage'], 'and the settings\' names for them');
  // Every airframe point is a point of the model's skin: one models/measure.mjs prints as first to touch in some
  // arrival, or (the belly, the fin and the fuselage's top, which no arrival on its wheels reaches first) within an inch of the model's own points.
  const glb = readGlb(new URL(`../${'models/kc135r.glb'}`, import.meta.url).pathname), measured = contactPoints(glb).airframe;
  const inches = (a, b) => 12 * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const first = ['nose', 'left inboard pod', 'right inboard pod', 'left outboard pod', 'right outboard pod', 'left wingtip', 'right wingtip', 'tail underside', 'boom', 'left stabilizer tip', 'right stabilizer tip'];
  for (const reads of first) {
    const p = point(reads), off = Math.min(...measured.map((q) => inches(p.at, Math.abs(q[1]) < 0.5 ? [q[0], 0, q[2]] : q)));
    assert.ok(off <= 1, `${reads} is ${off} in from a point of the model that reaches the ground first`);
  }
  // Either side alike, and on the centreline what is on it.
  for (const name of ['inboard pod', 'outboard pod', 'wingtip', 'stabilizer tip']) {
    const l = point(`left ${name}`).at, r = point(`right ${name}`).at;
    assert.deepEqual([l[0], -l[1], l[2]], r, `${name}: the same either side`);
  }
  for (const reads of ['nose', 'belly (forward)', 'belly (aft)', 'tail underside', 'boom', 'top of the fin', 'top of the fuselage']) assert.equal(point(reads).at[1], 0, `${reads} is on the centreline`);
  const pods = bankFor(point('right inboard pod')), outer = bankFor(point('right outboard pod')), tip = bankFor(point('right wingtip')), tail = Math.min(noseUpFor(point('tail underside')), noseUpFor(point('boom')));
  assert.ok(pods < outer && outer < tip, 'banked on its wheels: an inboard pod, then an outboard pod, then the wingtip');
  assert.deepEqual(['simple/steer-fade-kt', 'simple/brakes-hold', 'simple/brakes-start', 'simple/brakes-ease-tail-ft', 'simple/brakes-ease-none-deg', 'simple/brakes-ease-all-deg'].map(declared), [28, 1, 0.45, 0, 0, 0], 'the F-4C\'s steering fade; the owner\'s brakes (all of JSBSim\'s brake at a standstill, which keeps it still at full power, and 0.45 of it at the speed they went on at); nothing to ease');
  assert.equal(A.assists.groundFeet.steadies, F4C.assists.groundFeet.steadies, 'a nosewheel airplane: the copilot steadies nothing while the pilot steers');
  report.line(`kc135r ground: ${POINTS.length} contact points, three legs and ${POINTS.length - 3} points of the airframe, the model's. Standing on its main wheels the file's points give: an inboard pod on the runway at ${f1(pods)} degrees of bank, an outboard pod at ${f1(outer)}, a wingtip at ${f1(tip)}; the tail's underside at ${f1(tail)} degrees nose up`);
});

// ---- the takeoff ----

test('kc135r ground: "Takeoff at flaps 20, full power, the slider untouched: full back tilt lifts the nosewheel at 137 knots within 10 (the owner\'s rotation speed); once it flies, phone level, the speed it settles at in the climb is reported beside his 170; airborne in under 3,500 ft; the heading within 1°; nothing but wheels touches, the tail included."', async () => {
  let off = null, clear = 0;
  const { rows } = roll(await module(), (r) => {
    if (off === null) { clear = r.onWheels ? 0 : clear + 1; if (clear > 1 / DT) off = r.t - 1; }
    return { pitch: off === null && r.kt > 80 ? 1 : 0, roll: r.onWheels ? 0 : P.wingsLevel(r) };
  }, { seconds: 220 });
  assert.ok(off !== null, 'it flies off');
  const nose = rows.find((r) => r.kt > 30 && !r.noseDown), liftoff = rows.find((r) => r.t >= off - 1e-9), onRoll = rows.filter((r) => r.t < liftoff.t), flying = rows.filter((r) => r.t >= liftoff.t);
  const rollFt = Math.hypot(liftoff.north, liftoff.east), heading = most(onRoll, (r) => Math.abs(r.off)), tail = Math.min(noseUpFor(point('tail underside')), noseUpFor(point('boom')));
  const climb = (from, to) => { const w = flying.filter((r) => r.t >= liftoff.t + from && r.t < liftoff.t + to); return `${f1(mean(w, (r) => r.kt))} kt (${f0(least(w, (r) => r.kt))} to ${f0(most(w, (r) => r.kt))})`; };
  assert.ok(flying.at(-1).t >= liftoff.t + 188, 'flown three minutes on');
  report.line(`kc135r ground: the takeoff, flaps 20, full power, full back tilt from 80 kt, the slider never touched: the nosewheel lifts at ${f1(nose.kt)} kt (${ROTATION.value} within 10), it flies off at ${f1(liftoff.kt)} kt after ${f0(rollFt)} ft and ${f1(liftoff.t - rows[0].t)} s with the nose ${f1(liftoff.pitch)} degrees up and the wing at ${f1(liftoff.alpha)} of ${f1(STALL_DEG)} degrees (under 3,500 ft); the heading within ${f2(heading)} degrees on the roll (1); touched besides the wheels: ${touched(rows).join(', ') || 'nothing'}`);
  say(`the nose with a wheel still on the runway: ${f1(most(rows.filter((r) => r.onWheels), (r) => r.pitch))} degrees up at the most; the tail's underside is on the runway at ${f1(tail)}`);
  say(`reported, once it flies the phone level, full power: the mean speed over the 84 s from 20 s after liftoff ${climb(20, 104)}, and over the next 84 s ${climb(104, 188)}, beside the owner's ${CLIMBOUT.value} (${CLIMBOUT.where}); the nose ${f0(most(flying, (r) => r.pitch))} degrees up at the most, the wing never past ${f1(most(flying, (r) => r.alpha))} degrees; ${f0(flying.at(-1).ft)} ft up three minutes after liftoff`);
  assert.ok(Math.abs(nose.kt - ROTATION.value) <= 10, `the nosewheel lifts at ${nose.kt} kt`);
  assert.ok(rollFt < 3500, `airborne in ${rollFt} ft`);
  assert.ok(heading <= 1, `the heading within 1 degree (${heading})`);
  assert.deepEqual(touched(rows), [], 'nothing but wheels touches, the tail included');
  assert.ok(most(flying, (r) => r.alpha) < STALL_DEG, 'and it does not stall in the climb');
});

// ---- the landing ----

// The landing's pilot is this file's header's, and since feel round 1's part D it is in tests/checkride/landing.js,
// step for step as it was written here, where the F-4C's landing and the runways' report fly it too.
const landing = (m, options) => flyLanding(m, A, { knots: 149, ...options });

test('kc135r ground: "A landing from a 149 knot final, gear and flaps 50, brakes on at touchdown: stopped in under 4,000 ft" (replaced at the owner\'s word, twice: feel round 1, "stopped in 4,000 to 5,000 ft"; part D\'s second build, the distance reported), "straight within 2°, nothing but wheels touching." E4: "gentle at first and firm at the end. JSBSim\'s brake at the first step on the brakes is the starting share of the hold (within a hundredth) and at the stop 0.99 of the hold or more; it slows fewer knots a second over the first 2 s on the brakes than over the last 2 s; and the stop is longer than the same landing with the same brakes at every speed, flown beside it"', async () => {
  const l = await landing(await module()), same = await landing(await module(), { sets: [['simple/brakes-start', 1]] });
  assert.equal(l.ended, null, 'the flight goes on: crash override off, and no hard impact');
  const fpm = mean(l.final, (r) => r.fpm), kt = mean(l.final, (r) => r.kt), slope = Math.atan2(-fpm / 60, kt * KT) * DEG;
  report.line(`kc135r ground: the landing: on final ${f1(kt)} kt (${f1(least(l.final, (r) => r.kt))} to ${f1(most(l.final, (r) => r.kt))}), ${f0(-fpm)} ft/min down, about ${f1(slope)} degrees, for ${f0(l.final.length * DT)} s; it touches at ${f1(l.down.kt)} kt, ${l.down.touching.join(' and ')} first, sinking ${f0(l.touchdowns[0]?.sinkFpm)} ft/min (${f1(l.touchdowns[0]?.g)} g), the nose ${f1(l.down.pitch)} degrees up, banked ${f2(Math.abs(l.down.bank))}; brakes on at the touch: stopped in ${f0(l.ft)} ft and ${f1(l.stopped.t - l.down.t)} s (reported; his "4,000 to 5,000 ft", let go, and the first build's 4,549 are on record; 4,417 ft on one strength at every speed, in 0.0.58; ${f0(same.ft)} ft with all of JSBSim's brake from the touch, flown beside it), JSBSim's brake ${f2(l.brakeAtFirst)} at the touch and ${f2(l.brakeAtLast)} at the stop, slowing ${f1(l.slowsAtFirst)} kt a second over the first 2 s and ${f1(l.slowsAtLast)} over the last 2 s, the heading within ${f2(l.heading)} degrees (2), the nose never below ${f1(least(l.onRunway, (r) => r.pitch))}; touched besides the wheels: ${touched(l.onRunway).join(', ') || 'nothing'}`);
  assert.ok(Math.abs(kt - 149) < 2 && least(l.final, (r) => r.kt) > 146 && most(l.final, (r) => r.kt) < 152, `a 149 knot final (${kt})`);
  assert.ok(slope > 2.5 && slope < 3.5, `down about 3 degrees (${slope})`);
  assert.ok(l.down.touching.every((name) => /main wheels/.test(name)), 'it touches on its main wheels');
  assert.ok(l.stopped && same.stopped, 'it stops');
  const hold = declared('simple/brakes-hold'), start = declared('simple/brakes-start');
  assert.ok(Math.abs(l.brakeAtFirst - start * hold) < 0.01, `gentle at first: JSBSim's brake at the first step on the brakes (${l.brakeAtFirst}) is the starting share of the hold (${start * hold})`);
  assert.ok(l.brakeAtLast >= 0.99 * hold && l.brakeAtLast <= hold, `firm at the end: at the stop (${l.brakeAtLast}) 0.99 of the hold, ${hold}, or more`);
  assert.ok(l.slowsAtFirst < l.slowsAtLast, `it slows fewer knots a second over the first 2 s (${l.slowsAtFirst}) than over the last 2 s (${l.slowsAtLast})`);
  assert.ok(l.ft > same.ft && same.brakeAtFirst === hold, `the stop (${l.ft} ft) is longer than the same landing with the same brakes at every speed (${same.ft} ft)`);
  assert.ok(l.heading <= 2, `straight within 2 degrees (${l.heading})`);
  assert.deepEqual(touched(l.onRunway), [], 'nothing but wheels touching');
  assert.ok(l.touches.every((e) => !e.hard && /wheel/.test(e.point)), 'and no touch is a hard one');
  // Reported: the same landing with no brakes at all, to show what the brakes do.
  const free = await landing(await module(), { brake: false });
  say(`reported, the same landing with the Brakes button never pressed: ${free.stopped ? `stopped in ${f0(free.ft)} ft` : `still at ${f0(free.onRunway.at(-1).groundKt)} kt over the ground ${f0(Math.hypot(free.onRunway.at(-1).north - free.down.north, free.onRunway.at(-1).east - free.down.east))} ft and ${f0(free.onRunway.at(-1).t - free.down.t)} s on (idle thrust rolls it)`}; the heading within ${f2(free.heading)} degrees`);
});

// ---- the slider ----

test('kc135r ground: "The slider full for 3 s at 100 knots: the nose comes round 3° to 12°" (NOT MET: 15.4°, on record; in its place, the owner\'s choice, 14 December 2026: 3° to 18°, every wheel on the runway, banked under 3°, nothing but wheels touching); "let go, held within 1°."', async () => {
  const m = await module();
  for (const [name, slider] of [['right', 1], ['left', -1]]) {
    let began = null;
    const { rows } = roll(m, (r) => {
      if (began === null && r.kt >= 100) began = r.t;
      if (began !== null && r.t > began + 9) return false;
      return { rudder: began !== null && r.t < began + 3 - 1e-9 ? slider : 0 };
    });
    const at = (s) => rows.find((r) => r.t >= began + s - 1e-9), start = at(0), go = at(3), five = at(8);
    const sliding = rows.filter((r) => r.t >= start.t && r.t < go.t), after = rows.filter((r) => r.t >= go.t && r.t <= five.t), stopped = after.find((r) => r.swing * slider < 0.5);
    const round = slider * (go.off - start.off), settling = stopped ? after.filter((r) => r.t >= stopped.t) : [], from5 = stopped ? Math.abs(five.off - stopped.off) : null, between = stopped ? most(settling, (r) => Math.abs(r.off - stopped.off)) : null;
    const bank = most([...sliding, ...after], (r) => Math.abs(r.bank)), fewest = least([...sliding, ...after], (r) => r.wheels);
    report.line(`kc135r ground: on the takeoff roll at ${f1(start.kt)} kt, full throttle, the slider full ${name} for 3 s: the nose comes round ${f2(round)} degrees (to ${f0(go.kt)} kt; the plan's line, 3 to 12: ${round >= 3 && round <= 12 ? 'met' : 'NOT MET'}; the line in its place, 3 to 18); the rudder ${f1(most(sliding, (r) => Math.abs(r.rudder)))} degrees, the nosewheel ${f1(most(sliding, (r) => Math.abs(r.wheel)))}; let go, the swing stops ${f2(stopped ? stopped.t - go.t : null)} s later, and 5 s after letting go the heading is ${f2(from5)} degrees from there (${f2(between)} at the most between; ${f0(five.kt)} kt then); banked ${f2(bank)} degrees at the most, on ${fewest} wheels at the least; touched besides the wheels: ${touched(rows).join(', ') || 'nothing'}`);
    assert.ok(Math.abs(start.kt - 100) < 1 && start.wheels === 3, 'at 100 knots, on its three legs');
    assert.ok(round >= 3 && round <= 18, `the nose comes round ${round} degrees`);
    assert.ok(fewest === 3 && bank < 3, `every wheel on the runway, banked under 3 degrees (${fewest} wheels, ${bank})`);
    assert.ok(stopped && from5 <= 1 && between <= 1, `let go, held within 1 degree of where the swing stopped (${from5}; ${between} at the most between)`);
    assert.deepEqual(touched(rows), [], 'nothing but wheels touches');
  }
});

// ---- the taxi ----

test('kc135r ground, reported, no pass or fail: "A taxi turn at 10 knots"; and what idle thrust does with the brakes off', async () => {
  const m = await module();
  for (const [name, slider] of [['right', 1], ['left', -1]]) {
    let power = 0.1, t0 = null;
    const box = { w: Infinity, e: -Infinity, s: Infinity, n: -Infinity };
    const { rows } = roll(m, (r) => {
      t0 ??= r.t;
      const t = r.t - t0;
      power = P.clamp(power + 0.02 * DT * (10 - r.groundKt), 0, 0.5);
      if (t > 90) { box.w = Math.min(box.w, r.east); box.e = Math.max(box.e, r.east); box.s = Math.min(box.s, r.north); box.n = Math.max(box.n, r.north); }
      return { throttle: P.clamp(power + 0.05 * (10 - r.groundKt), 0, 0.6), rudder: t > 30 ? slider : 0 };
    }, { seconds: 180 });
    const last = rows.slice(-Math.round(90 / DT)), circle = ((box.e - box.w) + (box.n - box.s)) / 2, end = rows.at(-1);
    report.line(`kc135r ground, reported: a taxi, the slider full ${name}: a circle ${f1(circle)} ft across (where its centre of gravity goes; the airplane is 131 ft in span) at ${f1(least(last, (r) => r.groundKt))} to ${f1(most(last, (r) => r.groundKt))} kt over the ground; the nosewheel ${f1(end.wheel)} degrees, banked ${f2(most(last, (r) => Math.abs(r.bank)))} at the most, on ${least(last, (r) => r.wheels)} wheels; touched besides the wheels: ${touched(rows).join(', ') || 'nothing'}`);
    assert.ok(Number.isFinite(circle) && Math.sign(end.swing) === slider, 'it goes round, the way the slider says');
  }
  const { rows } = roll(m, () => ({ throttle: 0 }), { seconds: 120 });
  say(`reported, at idle with the brakes off, the phone level, for two minutes: ${[30, 60, 120].map((s) => `${f1(rows[Math.round(s / DT) - 1].groundKt)} kt after ${s} s`).join(', ')}`);
});

// ---- banked on the runway ----

test('kc135r ground: "Banked on the runway until something touches: an outboard pod before the wingtip, at the angle the model gives; a scrape, not a crash."', async () => {
  const m = await module();
  for (const [name, tilt] of [['right', 1], ['left', -1]]) {
    const first = new Map();
    let done = null;
    const { rows, touches } = roll(m, (r) => {
      for (const reads of r.touching) if (!first.has(reads)) first.set(reads, r);
      if (done === null && first.has(`${name} outboard pod`)) done = r.t;
      return done !== null && r.t > done + 1 ? false : { roll: r.kt >= 100 ? tilt : 0 };
    }, { seconds: 90, start: { crashOverride: false } });
    const inboard = first.get(`${name} inboard pod`), outboard = first.get(`${name} outboard pod`), tip = first.get(`${name} wingtip`);
    const scrapes = touches.filter((e) => !/wheel/.test(e.point));
    report.line(`kc135r ground: the takeoff roll with full ${name} tilt held from 100 kt, crash override off: the ${name} inboard pod is on the runway first, banked ${f2(Math.abs(inboard?.bank))} degrees at ${f0(inboard?.kt)} kt on ${inboard?.wheels} wheel${inboard?.wheels === 1 ? '' : 's'} (the file's points give ${f1(bankFor(point(`${name} inboard pod`)))} standing); the ${name} outboard pod at ${f2(Math.abs(outboard?.bank))} degrees at ${f0(outboard?.kt)} kt (${f1(bankFor(point(`${name} outboard pod`)))}); the wingtip ${tip ? `at ${f2(Math.abs(tip.bank))}` : `not by then (the file's points give ${f1(bankFor(point(`${name} wingtip`)))})`}; each touch closing at ${scrapes.map((e) => `${f0(e.closingFpm)} ft/min`).join(', ')}: ${scrapes.some((e) => e.hard) ? 'A HARD IMPACT' : 'scrapes'}, and the flight goes on`);
    assert.ok(outboard, 'an outboard pod touches');
    assert.ok(!tip, 'before the wingtip');
    assert.ok(inboard && inboard.t <= outboard.t, 'the inboard pod of that side is on the runway first (the model\'s: it hangs lower for its place on the wing)');
    for (const [reads, r] of [[`${name} inboard pod`, inboard], [`${name} outboard pod`, outboard]]) assert.ok(Math.abs(Math.abs(r.bank) - bankFor(point(reads))) <= 1, `${reads}: at the angle the model gives (${Math.abs(r.bank)} against ${bankFor(point(reads))})`);
    assert.ok(Math.sign(outboard.bank) === tilt, 'banked the way the tilt says');
    assert.ok(scrapes.length > 0 && scrapes.every((e) => !e.hard), 'a scrape, not a crash');
    assert.deepEqual(touched(rows).toSorted(), [`${name} inboard pod`, `${name} outboard pod`].toSorted(), 'and nothing else touches');
  }
});
