// The B-26B on its wheels (aircraft/b26b/b26b.xml, src/sim/aircraft/b26b.js): its takeoff, its landing, its
// steering and the points of its airframe that reach the ground first. Milestone 7, pull request 4
// (docs/milestones/7.md, "PR 4. On its wheels, headless"). The "done" lines were written in the plan before any of
// this was built; each test that holds one is named for it, in the plan's words, and asserts what the line says.
// After the KC-135R's (tests/kc135r-ground.test.js). Its brakes beside the other airplanes' are in
// tests/brakes.test.js, and its takeoff and landing at every runway in tests/runways.test.js.
//
// How each line is read, where the plan's words leave a choice. Written before this file's first run, after the
// throwaway flights the plan asks for first (their results are in docs/milestones/7.md, "As built"):
//   "A takeoff at 30° of flap and full power, full back tilt from 60 knots, eased to hold 8° nose up"   from the
//                     numbers as the game parks it: the brakes let go, full throttle, the flaps at 30 degrees,
//                     the roll stick and the slider never touched on the wheels (the wings held level in the
//                     air). The phone level to 60 knots; from there the stick goes after 8 degrees of nose, which
//                     is full back tilt until the nose is within 4 degrees of it, and eases as it comes
//                     (tests/checkride/simple-pilot.js, easedFrom); in the air it holds the 8 degrees, for 20 s.
//   "the nosewheel lifts at 78 knots within 8"   the airspeed at the first moment, faster than 30 knots, that
//                     the nosewheel is off the runway.
//   "it flies off at 103 knots within 10%"   the airspeed at the liftoff: the first moment no wheel touches, none
//                     touching again for a second.
//   "the heading stays within 1° with the slider untouched"   the furthest the nose is from the heading it
//                     started on, at any step from the brakes' release to the liftoff.
//   "nothing but wheels touches"   no contact point of the airplane's but its wheels touches at any step of the
//                     flight, a propeller and the tail's underside included.
//   "The roll is reported beside the book's"   over the ground, from the brakes' release to the liftoff, and to
//                     where its wheels are 50 ft up. The one public figure is over 50 ft, at another weight and
//                     flap setting (tests/checkride/b26b-book.js, TAKEOFF_OVER_50). No pass or fail.
//                     Reported with it, as flown in pull request 3's throwaway flights: the same roll with full
//                     back tilt held to the liftoff, and with the phone never touched.
//   "A landing off a 3° final at 122 knots with gear and flaps at 40°, the brakes on at the touch"   the landing
//                     of tests/checkride/landing.js (the KC-135R's pilot): started level at 122 knots 600 ft
//                     above flat ground, crash override off; the nose held 3 degrees below where level flight had
//                     it and the speed with the throttle; with the wheels 50 ft up, idle, and the nose held 2
//                     degrees above where level flight had it until a wheel touches; from the step after, idle,
//                     the Brakes button on, the phone level, the slider untouched. The final's own speed and
//                     path are checked.
//   "straight within 2°"   the furthest the nose is from its heading at the touch, at every step from then until
//                     it has stood still for 3 s.
//   "The distance is reported, and which runways it fits"   from where it first touched to the first moment the
//                     ground speed is under half a knot. The runways are tests/runways.test.js's.
//   "A taxi stop from 20 knots is reported"   tests/checkride/landing.js, taxiStop, with a throttle of up to 35%
//                     and ten times the jets' lean on it: it stands still at idle with its brakes off, where
//                     the jets roll.
//   "parked at full power with the brakes on, how far it moves in 30 s is reported"   parked as every flight
//                     starts, the Brakes button never touched. At idle and at half throttle with it.
//   "The slider full for 3 s at 80 knots"   on the takeoff roll, the phone level, full throttle: the slider full
//                     over from the moment the airspeed passes 80 knots, for 3 s, then let go. Each way.
//   "the nose comes round 3° to 18°, every wheel down"   the heading's change over those 3 s, toward the slider;
//                     all three wheels on the runway at every step of them and of the 5 s after.
//   "let go, the copilot holds the heading the swing stops at within 1° after 5 s"   as the other airplanes': 5 s
//                     after letting go the heading is within 1 degree of where the swing stopped (the first
//                     moment after letting go that the nose is turning slower than half a degree a second), and
//                     at every step between. The same push at 60 and at 100 knots is reported, no pass or fail.
//   "Banked on the runway: what touches first and at what angle, by the model's own points; each a scrape"   the
//                     takeoff roll, phone level in pitch; from 60 knots full roll tilt, held (the tilt is the
//                     ailerons on the ground), crash override off, until something besides a wheel is on the
//                     runway and 2 s more. What touched and the bank at its first touch are printed; that bank is
//                     within 1 degree of the angle the file's point gives about that side's main wheel standing;
//                     no touch is a hard impact, and the flight goes on.
//   "A propeller's tips are among them"   among the file's points, which are the model's (models/measure.mjs)
//                     within an inch: the foot of the circle each propeller's tips turn in, and a point of that
//                     circle 30 degrees round it outboard. The angle that puts each on the runway is printed.
//
// Every measured number is printed and kept in jsbsim/build/results/checkride-b26b-ground.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { B26B } from '../src/sim/aircraft/b26b.js';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { DT, Flight } from '../src/sim/game.js';
import { Report } from '../jsbsim/tests/lib/harness.js';
import { contactPoints } from '../models/measure.mjs';
import { readGlb, worldMatrices, verticesUnder, poseOf } from '../models/glb.mjs';
import { LIFTOFF, ROTATION, TAKEOFF_OVER_50 } from './checkride/b26b-book.js';
import { bytesOf, moduleWith } from './checkride/files.js';
import { against, landing as flyLanding, taxiStop, watch } from './checkride/landing.js';
import * as P from './checkride/simple-pilot.js';

const A = B26B;
const DEG = 180 / Math.PI, KT = 1.6878, FLAPS_30 = 0.75, M_PER_FT = 0.3048;
/** The stall in the fuselage's angle of attack, degrees, which the state has: the wing's stall angle less how far the wing is set nose-up on the fuselage. */
const STALL_DEG = A.buffet.fullDeg - A.buffet.setDeg;
const show = (digits) => (x) => (x === null || x === undefined ? 'never' : x.toFixed(digits));
const f0 = show(0), f1 = show(1), f2 = show(2);
const least = (rows, f) => Math.min(...rows.map(f)), most = (rows, f) => Math.max(...rows.map(f)), mean = (rows, f) => rows.reduce((sum, r) => sum + f(r), 0) / rows.length;
const file = bytesOf(A, A.files[0]).toString();
const declared = (name) => Number(file.match(new RegExp(`<property value="([^"]+)"> ${name} </property>`))[1]);
/** The file's contact points, in its order: feet forward, right and down from the centre of gravity. */
const POINTS = [...file.matchAll(/<contact type="(BOGEY|STRUCTURE)" name="([A-Z_]+)">\s*<location unit="IN">\s*<x> (\S+) <\/x>\s*<y> (\S+) <\/y>\s*<z> (\S+) <\/z>/g)]
  .map(([, type, name, x, y, z], k) => ({ type, name, reads: A.contacts[k], at: [-Number(x) / 12, Number(y) / 12, -Number(z) / 12] }));
const point = (reads) => POINTS.find((p) => p.reads === reads);

const report = new Report('checkride-b26b-ground');
test.after(() => report.save());
const say = (line) => report.line(`  ${line}`);

let loaded = null;
const module = () => (loaded ??= moduleWith(A, 'weh'));

/**
 * A flight from the numbers, brakes off, the flaps at 30 degrees, full throttle: before every step `pilot(r)` sees
 * it and gives the controls it moves (the rest are left neutral), or false to stop. Each row is what the pilot saw
 * before the step, with the steered wheel's angle and the rudder's after it; the touches reported come with them.
 */
function roll(m, pilot, { seconds = 60, start = {} } = {}) {
  const flight = Flight.start(m, A, start), from = flight.where(), heading0 = P.seen(flight).heading, rows = [], touches = [];
  for (let k = 0; k < Math.round(seconds / DT); k++) {
    const r = watch(flight, from, heading0), c = pilot(r);
    if (c === false) break;
    flight.fly({ throttle: 1, brake: false, flaps: FLAPS_30, pitch: 0, roll: 0, rudder: 0, ...c });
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
 * banked toward it, or nose up, or nose down about the main wheels. The ground is where it stands, `standingFt`
 * below the centre of gravity (the file's legs are longer by what they give under the weight).
 */
const mains = point('right main wheel').at;
const bankFor = (p) => Math.atan2(A.standingFt - p.at[2], Math.abs(p.at[1]) - mains[1]) * DEG;
const noseUpFor = (p) => Math.atan2(A.standingFt - p.at[2], mains[0] - p.at[0]) * DEG;

// ---- the file's points ----

test('b26b ground: the file\'s wheels and airframe points are the owner\'s model\'s, "a propeller\'s tips are among them"; the nosewheel steers and the main wheels brake; its brakes are every airplane\'s', async () => {
  assert.deepEqual(POINTS.map((p) => p.name), ['NOSE_WHEEL', 'LEFT_MAIN_WHEEL', 'RIGHT_MAIN_WHEEL', 'LEFT_PROPELLER', 'RIGHT_PROPELLER', 'LEFT_PROPELLER_OUTER', 'RIGHT_PROPELLER_OUTER', 'NOSE', 'BELLY', 'AFT_BELLY',
    'LEFT_WINGTIP', 'RIGHT_WINGTIP', 'TAIL_UNDERSIDE', 'TAIL_GUNS', 'LEFT_STABILIZER_TIP', 'RIGHT_STABILIZER_TIP', 'FIN_TOP', 'FUSELAGE_TOP'], 'the file\'s contact points, in order');
  assert.deepEqual(A.contacts, ['nose wheel', 'left main wheel', 'right main wheel', 'left propeller', 'right propeller', 'left propeller (outboard)', 'right propeller (outboard)', 'nose', 'belly', 'belly (aft)',
    'left wingtip', 'right wingtip', 'tail underside', 'tail guns', 'left stabilizer tip', 'right stabilizer tip', 'top of the fin', 'top of the fuselage'], 'and the settings\' names for them');
  // Every point that an arrival on its wheels or its belly can reach first is one models/measure.mjs prints as
  // first to touch (the tail guns, a pair half a foot either side of the centreline, are one point on it).
  const glb = readGlb(new URL(`../${'models/b26b.glb'}`, import.meta.url).pathname), measured = contactPoints(glb).airframe;
  const inches = (a, b) => 12 * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), onCentreline = (q) => (Math.abs(q[1]) < 0.6 ? [q[0], 0, q[2]] : q);
  const first = ['left propeller', 'right propeller', 'left propeller (outboard)', 'right propeller (outboard)', 'belly (aft)', 'left wingtip', 'right wingtip', 'tail underside', 'tail guns'];
  for (const reads of first) {
    const p = point(reads), off = Math.min(...measured.map((q) => inches(p.at, onCentreline(q))));
    assert.ok(off <= 1, `${reads} is ${off} in from a point of the model that reaches the ground first`);
  }
  // The rest (the nose, the belly, the stabilizer's tips and the tops, which no such arrival reaches first) are points of the model's own skin, gear up.
  const up = worldMatrices(glb.json, poseOf(glb, { gear: 0 })), skin = glb.json.scenes[glb.json.scene ?? 0].nodes.flatMap((root) => verticesUnder(glb, root, up)).map(([x, y, z]) => [-z / M_PER_FT, x / M_PER_FT, -y / M_PER_FT]);
  for (const p of POINTS.filter((q) => q.type === 'STRUCTURE' && !first.includes(q.reads))) {
    const off = Math.min(...skin.map((q) => inches(p.at, onCentreline(q))));
    assert.ok(off <= 1, `${p.reads} is ${off} in from a point of the model's skin`);
  }
  // Either side alike, and on the centreline what is on it.
  for (const name of ['propeller', 'propeller (outboard)', 'wingtip', 'stabilizer tip']) {
    const l = point(`left ${name}`).at, r = point(`right ${name}`).at;
    assert.deepEqual([l[0], -l[1], l[2]], r, `${name}: the same either side`);
  }
  for (const reads of ['nose', 'belly', 'belly (aft)', 'tail underside', 'tail guns', 'top of the fin', 'top of the fuselage']) assert.equal(point(reads).at[1], 0, `${reads} is on the centreline`);
  // A propeller's tips: the foot of its circle is under its hub, which is over the main wheel, and 30 degrees round it outboard is the same circle.
  const [, hub] = contactPoints(glb).propellers, foot = point('right propeller').at, outer = point('right propeller (outboard)').at, radius = hub.blades / 2;
  assert.ok(Math.abs(foot[1] - hub.at[1]) < 0.01 && Math.abs(foot[2] - hub.at[2] - radius) < 0.02, 'the foot of the circle its tips turn in');
  assert.ok(Math.abs(Math.hypot(outer[1] - hub.at[1], outer[2] - hub.at[2]) - radius) < 0.02 && Math.abs(Math.atan2(outer[1] - hub.at[1], outer[2] - hub.at[2]) * DEG - 30) < 1, 'and a point of it 30 degrees round, outboard');
  const tip = bankFor(point('right wingtip')), propeller = bankFor(point('right propeller (outboard)')), tail = Math.min(noseUpFor(point('tail underside')), noseUpFor(point('tail guns')), noseUpFor(point('belly (aft)'))), clear = A.standingFt - foot[2];
  assert.ok(tip < propeller, 'banked on its wheels: a wingtip before a propeller');
  assert.deepEqual(['simple/steer-fade-kt', 'simple/brakes-hold', 'simple/brakes-start', 'simple/brakes-ease-tail-ft', 'simple/brakes-ease-none-deg', 'simple/brakes-ease-all-deg'].map(declared), [20, 1, 0.45, 0, 0, 0], 'its nosewheel is down to half of the pedals at 20 knots; every airplane\'s brakes (all of JSBSim\'s brake at a standstill, 0.45 of it at the speed they went on at); nothing to ease');
  assert.equal(A.assists.groundFeet.steadies, F4C.assists.groundFeet.steadies, 'a nosewheel airplane: the copilot steadies nothing while the pilot steers');
  report.line(`b26b ground: ${POINTS.length} contact points, three wheels and ${POINTS.length - 3} points of the airframe, the model's. Standing on its main wheels the file's points give: a wingtip on the runway at ${f1(tip)} degrees of bank, a propeller's tips not before ${f1(propeller)}; the tail's underside at ${f1(tail)} degrees nose up (the stall is at ${f1(STALL_DEG)}); the propellers' tips ${f1(12 * clear)} in above the runway, which the nose ${f1(Math.atan2(clear, foot[0] - mains[0]) * DEG)} degrees down about the main wheels would close`);
});

// ---- the takeoff ----

test('b26b ground: "A takeoff at 30° of flap and full power, full back tilt from 60 knots, eased to hold 8° nose up: the nosewheel lifts at 78 knots within 8; it flies off at 103 knots within 10%; the heading stays within 1° with the slider untouched; nothing but wheels touches. The roll is reported beside the book\'s."', async () => {
  const m = await module();
  const takeoff = (stick) => {
    let off = null, clear = 0;
    const { rows } = roll(m, (r) => {
      if (off === null) { clear = r.onWheels ? 0 : clear + 1; if (clear > 1 / DT) off = r.t - 1; }
      if (off !== null && r.t > off + 20) return false;
      return { pitch: stick(r, off !== null), roll: r.onWheels ? 0 : P.wingsLevel(r) };
    }, { seconds: 120 });
    assert.ok(off !== null, 'it flies off');
    const nose = rows.find((r) => r.kt > 30 && !r.noseDown), liftoff = rows.find((r) => r.t >= off - 1e-9), onRoll = rows.filter((r) => r.t < liftoff.t), flying = rows.filter((r) => r.t >= liftoff.t), at50 = flying.find((r) => r.agl - A.standingFt >= 50);
    return { rows, nose, liftoff, flying, at50, rollFt: Math.hypot(liftoff.north, liftoff.east), heading: most(onRoll, (r) => Math.abs(r.off)), seconds: liftoff.t - rows[0].t };
  };
  const t = takeoff(P.easedFrom(60, 8)), tail = noseUpFor(point('tail underside')), end = t.flying.at(-1);
  report.line(`b26b ground: the takeoff, flaps 30, full power, full back tilt from 60 kt eased to hold 8 degrees, the slider never touched: the nosewheel lifts at ${f1(t.nose.kt)} kt (${ROTATION.value} within 8), it flies off at ${f1(t.liftoff.kt)} kt (${LIFTOFF.value} within 10%) after ${f0(t.rollFt)} ft and ${f1(t.seconds)} s with the nose ${f1(t.liftoff.pitch)} degrees up and the wing at ${f1(t.liftoff.alpha)} of ${f1(STALL_DEG)} degrees; the heading within ${f2(t.heading)} degrees on the roll (1); touched besides the wheels: ${touched(t.rows).join(', ') || 'nothing'}`);
  say(`reported beside the book's: ${f0(t.rollFt)} ft on the runway and ${f0(Math.hypot(t.at50.north, t.at50.east))} ft to where its wheels are 50 ft up, at 32,100 lb with the flaps at 30 degrees; the book: ${TAKEOFF_OVER_50.value.toLocaleString('en-US')} ${TAKEOFF_OVER_50.unit} (${TAKEOFF_OVER_50.where})`);
  say(`the nose with a wheel still on the runway: ${f1(most(t.rows.filter((r) => r.onWheels), (r) => r.pitch))} degrees up at the most; the tail's underside is on the runway at ${f1(tail)}. In the air the nose is ${f1(least(t.flying, (r) => r.pitch))} to ${f1(most(t.flying, (r) => r.pitch))} degrees up, the wing never past ${f1(most(t.flying, (r) => r.alpha))}; 20 s after liftoff: ${f0(end.agl)} ft up, ${f0(end.kt)} kt, climbing ${f0(end.fpm)} ft/min`);
  assert.ok(Math.abs(t.nose.kt - ROTATION.value) <= 8, `the nosewheel lifts at ${t.nose.kt} kt`);
  assert.ok(Math.abs(t.liftoff.kt - LIFTOFF.value) <= 0.10 * LIFTOFF.value, `it flies off at ${t.liftoff.kt} kt`);
  assert.ok(t.heading <= 1, `the heading within 1 degree (${t.heading})`);
  assert.deepEqual(touched(t.rows), [], 'nothing but wheels touches');
  assert.ok(most(t.flying, (r) => r.alpha) < STALL_DEG && end.fpm > 0, 'and it climbs away, not stalled');
  // Reported: the two other ways a pilot might fly it.
  const held = takeoff((r, off) => (!off && r.kt > 60 ? 1 : 0)), level = takeoff(() => 0);
  say(`reported, full back tilt held from 60 kt to the liftoff, then the phone level: the nosewheel lifts at ${f1(held.nose.kt)} kt, off at ${f1(held.liftoff.kt)} kt after ${f0(held.rollFt)} ft with the nose ${f1(held.liftoff.pitch)} degrees up (the most on its wheels ${f1(most(held.rows.filter((r) => r.onWheels), (r) => r.pitch))}; the tail's underside at ${f1(tail)}); the wing reaches ${f1(most(held.flying, (r) => r.alpha))} of ${f1(STALL_DEG)} degrees; touched besides the wheels: ${touched(held.rows).join(', ') || 'nothing'}`);
  say(`reported, the phone never touched: it flies itself off at ${f1(level.liftoff.kt)} kt after ${f0(level.rollFt)} ft and ${f1(level.seconds)} s; the wing never past ${f1(most(level.flying, (r) => r.alpha))} degrees; touched besides the wheels: ${touched(level.rows).join(', ') || 'nothing'}`);
});

// ---- the landing ----

const landing = (m, options) => flyLanding(m, A, { knots: 122, ...options });

test('b26b ground: "A landing off a 3° final at 122 knots with gear and flaps at 40°, the brakes on at the touch: straight within 2°, nothing but wheels touching. The distance is reported, and which runways it fits."', async () => {
  const l = await landing(await module()), same = await landing(await module(), { sets: [['simple/brakes-start', 1]] });
  assert.equal(l.ended, null, 'the flight goes on: crash override off, and no hard impact');
  const fpm = mean(l.final, (r) => r.fpm), kt = mean(l.final, (r) => r.kt), slope = Math.atan2(-fpm / 60, kt * KT) * DEG;
  report.line(`b26b ground: the landing: on final ${f1(kt)} kt (${f1(least(l.final, (r) => r.kt))} to ${f1(most(l.final, (r) => r.kt))}), ${f0(-fpm)} ft/min down, ${f1(slope)} degrees, the nose ${f1(mean(l.final, (r) => r.pitch))} degrees up, for ${f0(l.final.length * DT)} s; it touches at ${f1(l.down.kt)} kt, ${l.down.touching.join(' and ')} first, sinking ${f0(l.touchdowns[0]?.sinkFpm)} ft/min (${f1(l.touchdowns[0]?.g)} g), the nose ${f1(l.down.pitch)} degrees up, banked ${f2(Math.abs(l.down.bank))}; brakes on at the touch: stopped in ${f0(l.ft)} ft and ${f1(l.stopped.t - l.down.t)} s (reported; ${f0(same.ft)} ft with all of JSBSim's brake from the touch, flown beside it), JSBSim's brake ${f2(l.brakeAtFirst)} at the touch and ${f2(l.brakeAtLast)} at the stop, slowing ${f1(l.slowsAtFirst)} kt a second over the first 2 s and ${f1(l.slowsAtLast)} over the last 2 s, the heading within ${f2(l.heading)} degrees (2), the nose never below ${f1(least(l.onRunway, (r) => r.pitch))}; touched besides the wheels: ${touched(l.onRunway).join(', ') || 'nothing'}`);
  assert.ok(Math.abs(kt - 122) < 2 && least(l.final, (r) => r.kt) > 119 && most(l.final, (r) => r.kt) < 125, `a 122 knot final (${kt})`);
  assert.ok(slope > 2.5 && slope < 3.5, `down about 3 degrees (${slope})`);
  assert.ok(l.down.touching.every((name) => /main wheel/.test(name)), 'it touches on its main wheels');
  assert.ok(l.stopped && same.stopped, 'it stops');
  assert.ok(l.heading <= 2, `straight within 2 degrees (${l.heading})`);
  assert.deepEqual(touched(l.onRunway), [], 'nothing but wheels touching');
  assert.ok(l.touches.every((e) => !e.hard && /wheel/.test(e.point)), 'and no touch is a hard one');
  // Reported: the same landing with no brakes at all, to show what the brakes do.
  const free = await landing(await module(), { brake: false });
  say(`reported, the same landing with the Brakes button never pressed: ${free.stopped ? `stopped in ${f0(free.ft)} ft` : `still at ${f0(free.onRunway.at(-1).groundKt)} kt over the ground ${f0(Math.hypot(free.onRunway.at(-1).north - free.down.north, free.onRunway.at(-1).east - free.down.east))} ft and ${f0(free.onRunway.at(-1).t - free.down.t)} s on`}; the heading within ${f2(free.heading)} degrees`);
});

// ---- the taxi and the parking ----

test('b26b ground, reported, no pass or fail: "A taxi stop from 20 knots is reported; parked at full power with the brakes on, how far it moves in 30 s is reported"; a taxi turn; and what idle thrust does with the brakes off', async () => {
  const m = await module();
  const taxi = taxiStop(m, A, { mostThrottle: 0.35, gain: 0.1 }), taxied = taxi.taxi.map((r) => r.groundKt), throttles = taxi.taxi.map((r) => r.throttle);
  assert.ok(taxi.on && taxi.stopped, 'it taxies to 20 knots, and stops');
  report.line(`b26b ground, reported: the taxi stop: a taxi of ${f1(taxi.taxi.length * DT)} s at ${f1(Math.min(...taxied))} to ${f1(Math.max(...taxied))} kt, the throttle never more than ${f0(100 * Math.max(...throttles))}%; idle and the Brakes on at ${f2(taxi.on.groundKt)} kt: stopped in ${f2(taxi.seconds)} s and ${f0(taxi.ft)} ft, JSBSim's brake ${f2(taxi.brakeAtFirst)} at first and ${f2(taxi.brakeAtLast)} at the stop, the heading within ${f2(taxi.heading)} degrees, the nose never below ${f1(taxi.lowestNose)}; touched besides the wheels: ${taxi.touched.join(', ') || 'nothing'}`);
  const parked = [0, 0.5, 1].map((throttle) => against(m, A, throttle));
  report.line(`b26b ground, reported: parked on the brakes for 30 s: at idle it moves ${f2(parked[0].ft)} ft; at half throttle ${f2(parked[1].ft)} ft; at full power ${f2(parked[2].ft)} ft, ${f2(parked[2].kt)} kt at the end, JSBSim's brake ${f2(parked[2].brake)}`);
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
    report.line(`b26b ground, reported: a taxi, the slider full ${name}: a circle ${f1(circle)} ft across (where its centre of gravity goes; the airplane is 71 ft in span) at ${f1(least(last, (r) => r.groundKt))} to ${f1(most(last, (r) => r.groundKt))} kt over the ground; the nosewheel ${f1(end.wheel)} degrees, banked ${f2(most(last, (r) => Math.abs(r.bank)))} at the most, on ${least(last, (r) => r.wheels)} wheels; touched besides the wheels: ${touched(rows).join(', ') || 'nothing'}`);
    assert.ok(Number.isFinite(circle) && Math.sign(end.swing) === slider, 'it goes round, the way the slider says');
  }
  const { rows } = roll(m, () => ({ throttle: 0 }), { seconds: 120 });
  say(`reported, at idle with the brakes off, the phone level, for two minutes: ${[30, 60, 120].map((s) => `${f1(rows[Math.round(s / DT) - 1].groundKt)} kt after ${s} s`).join(', ')} (its propellers at idle push less than its tyres hold it back: it stands, where the jets roll)`);
});

// ---- the slider ----

test('b26b ground: "The slider full for 3 s at 80 knots: the nose comes round 3° to 18°, every wheel down; let go, the copilot holds the heading the swing stops at within 1° after 5 s."', async () => {
  const m = await module();
  for (const at of [80, 60, 100]) {   // the line's 80 knots; 60 and 100 are reported
    for (const [name, slider] of [['right', 1], ['left', -1]]) {
      let began = null;
      const { rows } = roll(m, (r) => {
        if (began === null && r.kt >= at) began = r.t;
        if (began !== null && r.t > began + 9) return false;
        return { rudder: began !== null && r.t < began + 3 - 1e-9 ? slider : 0 };
      });
      const when = (s) => rows.find((r) => r.t >= began + s - 1e-9), start = when(0), go = when(3), five = when(8);
      const sliding = rows.filter((r) => r.t >= start.t && r.t < go.t), after = rows.filter((r) => r.t >= go.t && r.t <= five.t), stopped = after.find((r) => r.swing * slider < 0.5);
      const round = slider * (go.off - start.off), settling = stopped ? after.filter((r) => r.t >= stopped.t) : [], from5 = stopped ? Math.abs(five.off - stopped.off) : null, between = stopped ? most(settling, (r) => Math.abs(r.off - stopped.off)) : null;
      const bank = most([...sliding, ...after], (r) => Math.abs(r.bank)), fewest = least([...sliding, ...after], (r) => r.wheels);
      report.line(`b26b ground${at === 80 ? '' : ', reported'}: on the takeoff roll at ${f1(start.kt)} kt, full throttle, the slider full ${name} for 3 s: the nose comes round ${f2(round)} degrees (to ${f0(go.kt)} kt${at === 80 ? '; the line: 3 to 18' : ''}); the rudder ${f1(most(sliding, (r) => Math.abs(r.rudder)))} degrees, the nosewheel ${f1(most(sliding, (r) => Math.abs(r.wheel)))}; let go, the swing stops ${f2(stopped ? stopped.t - go.t : null)} s later, and 5 s after letting go the heading is ${f2(from5)} degrees from there (${f2(between)} at the most between; ${f0(five.kt)} kt then); banked ${f2(bank)} degrees at the most, on ${fewest} wheels at the least; touched besides the wheels: ${touched(rows).join(', ') || 'nothing'}`);
      if (at !== 80) continue;
      assert.ok(Math.abs(start.kt - 80) < 1 && start.wheels === 3, 'at 80 knots, on its three wheels');
      assert.ok(round >= 3 && round <= 18, `the nose comes round ${round} degrees`);
      assert.equal(fewest, 3, 'every wheel down');
      assert.ok(stopped && from5 <= 1 && between <= 1, `let go, held within 1 degree of where the swing stopped (${from5}; ${between} at the most between)`);
      assert.deepEqual(touched(rows), [], 'nothing but wheels touches');
    }
  }
});

// ---- banked on the runway ----

test('b26b ground: "Banked on the runway: what touches first and at what angle, by the model\'s own points; each a scrape. A propeller\'s tips are among them."', async () => {
  const m = await module();
  for (const [name, tilt] of [['right', 1], ['left', -1]]) {
    const first = new Map();
    let done = null;
    const { rows, touches } = roll(m, (r) => {
      for (const reads of r.touching) if (!first.has(reads)) first.set(reads, r);
      if (done === null && r.touching.some((reads) => !/wheel/.test(reads))) done = r.t;
      return done !== null && r.t > done + 2 ? false : { roll: r.kt >= 60 ? tilt : 0 };
    }, { seconds: 90, start: { crashOverride: false } });
    const airframe = [...first].filter(([reads]) => !/wheel/.test(reads)), scrapes = touches.filter((e) => !/wheel/.test(e.point)), propeller = point(`${name} propeller (outboard)`);
    report.line(`b26b ground: the takeoff roll with full ${name} tilt held from 60 kt, crash override off: ${airframe.map(([reads, r]) => `the ${reads} is on the runway banked ${f2(Math.abs(r.bank))} degrees at ${f0(r.kt)} kt on ${r.wheels} wheel${r.wheels === 1 ? '' : 's'} (the file's point gives ${f1(bankFor(point(reads)))} standing)`).join('; ') || 'NOTHING touches'}; each touch closing at ${scrapes.map((e) => `${f0(e.closingFpm)} ft/min`).join(', ')}: ${scrapes.some((e) => e.hard) ? 'A HARD IMPACT' : 'a scrape'}, and the flight goes on; that side's propeller is not on the runway before ${f1(bankFor(propeller))} degrees, and never touched`);
    assert.deepEqual(airframe.map(([reads]) => reads), [`${name} wingtip`], 'what touches first: that side\'s wingtip, and nothing else');
    const [[reads, r]] = airframe;
    assert.ok(Math.abs(Math.abs(r.bank) - bankFor(point(reads))) <= 1, `at the angle the model's point gives (${Math.abs(r.bank)} against ${bankFor(point(reads))})`);
    assert.ok(Math.sign(r.bank) === tilt, 'banked the way the tilt says');
    assert.ok(scrapes.length > 0 && scrapes.every((e) => !e.hard), 'a scrape, not a crash');
    assert.deepEqual(touched(rows), [`${name} wingtip`], 'and nothing else touches: no propeller');
  }
});
