// The F-35A on its wheels (aircraft/f35a/f35a.xml, src/sim/aircraft/f35a.js): its takeoff, its landing, a bounce,
// a touch-and-go, its steering, the points of its airframe that reach the ground first, and the handover between
// the tilt moving its surfaces (on its wheels) and its FCS (in the air). Milestone 8, pull request 5
// (docs/milestones/8.md, "PR 5. On its wheels: takeoff, landing, the handover"). The "done" lines were written in
// the plan before any of this was built; each test that holds one is named for it, in the plan's words, and
// asserts what the line says. After the B-26B's (tests/b26b-ground.test.js). Its brakes beside the other
// airplanes' are in tests/brakes.test.js, and its takeoff and landing at every runway in tests/runways.test.js.
//
// It is flown as the game flies it, with its FCS: the tilt goes to the FCS, which on its wheels passes it straight
// to the surfaces. Nothing here switches the FCS off.
//
// How each line is read, where the plan's words leave a choice. Written before this file's first run, after the
// throwaway flights the plan asks for first (their results are in docs/milestones/8.md, pull request 5, "As built"):
//   "Full afterburner, full back tilt from 100 knots"   from the numbers as the game parks it: the brakes let go,
//                     full throttle, the roll tilt and the slider never touched. The phone level to 100 knots;
//                     from there full back tilt, held. One flight holds this line and the next: the tilt is
//                     held on for 10 s after the liftoff.
//   "the nosewheel lifts at 150 knots within 8"   the airspeed at the first moment, faster than 30 knots, that
//                     the nosewheel is off the runway.
//   "it flies off, the speed reported"   the liftoff: the first moment no wheel touches, none touching again for
//                     a second. Its airspeed is printed.
//   "the heading stays within 1° with the slider untouched"   the furthest the nose is from the heading it
//                     started on, at any step from the brakes' release to the liftoff.
//   "nothing but wheels touches"   no contact point of the airplane's but its wheels touches at any step of the
//                     flight, the 10 s after the liftoff included.
//   "The g changes by no more than 0.3 from the step before as the FCS takes over"   the g the state has
//                     (JSBSim's accelerations/Nz) at every step from half a second before the liftoff to 2 s
//                     after it, against the step before's. The takeover itself is inside that: the control
//                     run's share for the ground (simple/on-the-ground) reads 1 half a second before the liftoff
//                     and nothing half a second after it, and the FCS's integral is nothing while it is more
//                     than nothing.
//   "Full back tilt held on after liftoff for 10 s: the wing never passes its stall angle and the tail's
//   underside does not touch"   the angle of attack at every step from the liftoff, against the file's stall
//                     angle read back from JSBSim; and neither of the tail's two points (the booms under the
//                     tails) is on the runway at any step. How near they come is printed, by the file's points.
//   "The same takeoff at MIL ... reported"   the same flight with the throttle at the MIL detent (80%). Printed
//                     with it: full afterburner with the phone never touched; and full back tilt to the liftoff,
//                     then a hand that holds the nose 10 degrees up (the runways' pilot). No pass or fail.
//                     ("and from all 54 runway ends" is tests/runways.test.js's.)
//   "A landing off a 3° final at 150 knots, flared by the tests' pilot, the brakes on at the touch"   the landing
//                     of tests/checkride/landing.js (every airplane's pilot): started level at 150 knots 600 ft
//                     above flat ground, gear down (its flaps are where its gear is), crash override off; the
//                     nose held 3 degrees below where level flight had it and the speed with the throttle. Its
//                     flare is this airplane's: with the wheels 30 ft up, idle, and the nose held 5 degrees above
//                     where level flight had it until a wheel touches (the other airplanes': 50 ft and 2
//                     degrees). On the back side of its drag curve, idle from 50 ft up sinks it faster than its
//                     nose can come up: flown with the others' flare it arrives at about 750 ft/min, which is
//                     printed. From the step after the touch: idle, the Brakes button on, the phone level, the
//                     slider untouched. The final's own speed and path are checked.
//   "sinking less than 600 ft/min at the touch"   the sink rate the game's own rules report for the first
//                     touchdown (src/sim/rules.js).
//   "straight within 2°"   the furthest the nose is from its heading at the touch, at every step from then until
//                     it has stood still for 3 s.
//   "no bounce over 2 ft"   at every step after the first touch with no wheel on the runway, the main wheels are
//                     2 ft above it or less: the height of the file's main wheel point (the leg unpressed),
//                     worked out from the centre of gravity's height and the nose's angle.
//   "The stop is reported, and which runways it fits"   from where it first touched to the first moment the
//                     ground speed is under half a knot. The runways are tests/runways.test.js's.
//   "A bounce (an arrival at 900 ft/min, the tilt then moved back and forward as a startled hand would for 3 s)"
//                     the same final with its nose 3.15 degrees below level flight's and no flare, which
//                     arrives at 900 ft/min within 50 (checked). From the step after the touch: idle, the Brakes
//                     off, the slider untouched, and the tilt full one way and full the other by turns for 3 s,
//                     then the phone level. Sixteen hands: a turn every quarter of a second, every half second,
//                     every second and every second and a half; full tilt and half tilt; back first and
//                     forward first.
//   "the nose stays within 8° of where it touched"   AS WRITTEN THIS LINE CANNOT BE MET, and was wrong: it
//                     arrives about 10 degrees nose up, and standing on its nosewheel is level, so the landing
//                     itself moves the nose 10 degrees. The throwaway flights showed it before this file was
//                     written: with the phone level, and under every hand, the nose goes from 9.7 degrees at the
//                     touch to 1 degree below level on its nosewheel. It is on record in the plan as not met,
//                     its numbers are printed here, and nothing here asserts it either way. In its place, written
//                     before this file's first run, what the line was for (the Eglin accident's corner: a hand
//                     and a control law out of step after a hard arrival, the nose swinging further each time):
//                       under every one of the sixteen hands the nose is never more than 1 degree higher than
//                       where it touched, and never lower than 3 degrees below level; the main wheels are never
//                       more than 2 ft above the runway again (the landing's "no bounce over 2 ft"); no touch is
//                       a hard one, and nothing but wheels touches.
//   "with the phone level again it is steady within 2 s"   from 2 s after the hand lets go, for 10 s: all three
//                     wheels on the runway and the nose moving slower than 1 degree a second, at every step.
//                     Printed with them, no pass or fail: full back tilt held for the 3 s (a pull, not a
//                     startled hand: it flies again), and full forward held.
//   "A touch-and-go: full afterburner at the touch, and it flies off again with full back tilt at 150 knots"
//                     the landing above to its touch; from the step after: full throttle, the Brakes off, the
//                     phone level until the airspeed is 150 knots, then full back tilt, held until 5 s after it
//                     has flown off. It flies off (no wheel touching for a second); nothing but wheels touches
//                     at any step, the wing never past its stall angle, the heading on the runway within 2
//                     degrees of the touch's.
//   "With the wheels down, forward tilt lowers the nose and back tilt holds it off, down to [100] knots"   the
//                     landing above to its touch; from the step after: idle, the Brakes off. Back tilt: a hand
//                     that holds the nose where it touched (the stick goes after that angle and is steadied by
//                     the pitch rate) keeps the nosewheel off the runway until the airspeed is under 110 knots,
//                     with nothing but wheels touching; and while it is faster than 110 knots, from 2 s after
//                     the touch, the nose is within 3 degrees of where it touched. (This file's first run
//                     failed that last check as it was first written, "within 3 degrees until a second before
//                     the nosewheel is down": over its last 3 s, slower than 110 knots, the nose sinks with the
//                     stick full back. That was a check of the tests' own hand, written wrongly, not a line of
//                     the plan; it is on record there. "It stays on the runway" is the landing's measure, the
//                     main wheels never more than 2 ft up again: with the Brakes off they skip a fiftieth of a
//                     foot for an eighth of a second at the touch.) The plan's 100 was a hand estimate in brackets, for the
//                     throwaway flights to settle: they gave 105, the most its tail can do at the nosewheel's
//                     150 knots (the two pull opposite ways), so the line is held at 110. Forward tilt: full
//                     forward from the touch has the nosewheel on the runway, to stay, within 2 s, sooner than
//                     the phone level does, and the nose never below -3 degrees. Printed, no pass or fail: half
//                     and full back tilt held, which can put the tail's underside on the runway (a scrape).
//   "A taxi stop from 20 knots, and parked at MIL and in afterburner with the brakes on: reported"
//                     tests/checkride/landing.js, taxiStop and against, as the F-4C's and the KC-135R's. Parked
//                     as every flight starts, the Brakes button never touched, for 10 s and for 30 s.
//   "The slider full for 3 s at 100 knots"   on the takeoff roll in full afterburner, the phone level: the slider
//                     full over from the moment the airspeed passes 100 knots, for 3 s, then let go. Each way.
//   "the nose comes round 3° to 18°, every wheel down"   the heading's change over those 3 s, toward the slider;
//                     all three wheels on the runway at every step of them. (In full afterburner it is flying
//                     6 s later whatever the slider does; the 5 s after are printed.) The same at 60 and 140
//                     knots, and at MIL, printed.
//   "Banked on the runway: what touches first, and at what angle, by the model's points"   the takeoff roll in
//                     full afterburner, phone level in pitch; from 60 knots full roll tilt, held (the tilt is the
//                     ailerons on the ground), crash override off, until something besides a wheel is on the
//                     runway and 2 s more. What touched and the bank at its first touch are printed; that bank is
//                     within 1 degree of the angle the file's point gives about that side's main wheel standing;
//                     no touch is a hard impact, and the flight goes on.
//   "Every other airplane's ground and brake lines pass untouched"   their own tests, which GitHub runs
//                     (tests/f4c-ground.test.js, tests/p51d-ground.test.js, tests/kc135r-ground.test.js,
//                     tests/b26b-ground.test.js, tests/brakes.test.js); tests/f35a-fcs.test.js holds the shared
//                     files and the four analog airplanes' files to what they were, byte for byte.
//
// One line of this pull request's own, written before this file's first run, for what the throwaway flights
// found (the plan, pull request 5, "As built"): on its narrow wheels and tall legs the F-35A tips before its
// tyres slide, and with the F-4C's nosewheel fade (28 knots) a slider held full over rolled it onto a wingtip.
// Its own number (simple/steer-fade-kt, 12) is held here:
//   "The slider held full over never lifts a wheel"   the slider full over and held: for 4 s from 20, 40 and 60
//                     knots on a takeoff roll at MIL; from 100 knots through a stop on the brakes at idle; and
//                     for 15 s in a taxi held at 10, 20 and 30 knots. In each, all three wheels are on the
//                     runway at every step and it is never banked more than 5 degrees. And the test can tell:
//                     the same 4 s from 40 knots flown with the F-4C's 28 knots lifts a wheel.
//
// Since milestone 9's pull request 6 (0.0.86; docs/milestones/9.md, "Pull request 6") the airplane stands on the
// owner's own model's wheels, the real jet's: the main wheels 3.44 ft behind the centre of gravity (the stand-in's:
// 4.12) and 7.12 ft out (6.47), and it stands 1.05 degrees nose up. Four of the lines above could not stand as
// written. Each was flown first on the new wheels and is on record in that plan's results, with the line in its place:
//   1 "on its wheels, full back tilt is the stick full back"   with all of the stick the nosewheel lifts at 136.2
//                     knots, outside the owner's 150 within 8. The file gives the tilt 0.44 of the stick on its
//                     wheels (fbw/ground-pull): 147.5. In its place: on its wheels full back tilt is that share.
//   2 the touch-and-go's "full back tilt from 150 knots"   the nose now stays up after the touch (it arrives 16.8
//                     degrees nose up, and in full afterburner the nosewheel never comes down), and it flies off
//                     at 151.5 knots, 3.5 s after the touch. In its place: full back tilt from 150 knots is the
//                     file's share of the stick; or it has flown off before 150, and then there is no pull to check.
//   3 "with the F-4C's 28 knots it lifts a wheel: the test can tell"   on the wider wheels it does not (banked 3.9
//                     degrees at the most, on a roll, through a stop or in a taxi). In its place: with 28 it keeps
//                     its three wheels too; and the test can still tell, as with a fade of 50 knots the slider held
//                     through the stop on the brakes from 100 knots rolls it onto a wingtip (fades of 40, 60, 80
//                     and 120 flown beside it: only 60 lifts a wheel, for 1.4 s).
//   4 "it stands level"   1.05 degrees nose up, as the model is drawn (within milestone 8's "level within 2 degrees").
// And one the patch changed besides: the nozzle's underside is no longer a point that reaches the ground first on
// this model (the tails' undersides are on the runway at 20.7 degrees nose up, the nozzle not before 22.5), so it
// is held to the model's skin within an inch, as the tops are, not to models/measure.mjs's list.
//
// Every measured number is printed and kept in jsbsim/build/results/checkride-f35a-ground.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { F35A } from '../src/sim/aircraft/f35a.js';
import { DT, Flight } from '../src/sim/game.js';
import { Report } from '../jsbsim/tests/lib/harness.js';
import { contactPoints } from '../models/measure.mjs';
import { readGlb, worldMatrices, verticesUnder, poseOf } from '../models/glb.mjs';
import { MIL_AT, ROTATION } from './checkride/f35a-book.js';
import { bytesOf, moduleWith } from './checkride/files.js';
import { against, landing as flyLanding, taxiStop, watch } from './checkride/landing.js';
import * as P from './checkride/simple-pilot.js';

const A = F35A;
const DEG = 180 / Math.PI, KT = 1.6878, M_PER_FT = 0.3048, MIL = MIL_AT.value, FADE = 'simple/steer-fade-kt';
const show = (digits) => (x) => (x === null || x === undefined ? 'never' : x.toFixed(digits));
const f0 = show(0), f1 = show(1), f2 = show(2);
const least = (rows, f) => Math.min(...rows.map(f)), most = (rows, f) => Math.max(...rows.map(f)), mean = (rows, f) => rows.reduce((sum, r) => sum + f(r), 0) / rows.length;
const file = bytesOf(A, A.files[0]).toString();
const declared = (name) => Number(file.match(new RegExp(`<property value="([^"]+)"> ${name} </property>`))[1]);
/** The file's contact points, in its order: feet forward, right and down from the centre of gravity. */
const POINTS = [...file.matchAll(/<contact type="(BOGEY|STRUCTURE)" name="([A-Z_]+)">\s*<location unit="IN">\s*<x> (\S+) <\/x>\s*<y> (\S+) <\/y>\s*<z> (\S+) <\/z>\s*<\/location>\s*<static_friction> (\S+) <\/static_friction>\s*<dynamic_friction> (\S+) <\/dynamic_friction>(?:\s*<rolling_friction> \S+ <\/rolling_friction>)?\s*<spring_coeff unit="LBS\/FT"> (\S+) <\/spring_coeff>\s*<damping_coeff unit="LBS\/FT\/SEC"> (\S+) <\/damping_coeff>/g)]
  .map(([, type, name, x, y, z, grip, slide, spring, damping], k) => ({ type, name, reads: A.contacts[k], at: [-Number(x) / 12, Number(y) / 12, -Number(z) / 12], numbers: [Number(grip), Number(slide), Number(spring), Number(damping)] }));
const point = (reads) => POINTS.find((p) => p.reads === reads);

const report = new Report('checkride-f35a-ground');
test.after(() => report.save());
const say = (line) => report.line(`  ${line}`);

let loaded = null;
const module = () => (loaded ??= moduleWith(A, 'weh'));

/** What a row has of the handover, read after its step: the control run's share for the ground, the stick the FCS sent it, and the FCS's integral. */
const handover = (flight) => ({ ground: flight.get('simple/on-the-ground'), stick: flight.get('fcs/elevator-cmd-norm'), integral: flight.get('fbw/pitch-integral') });

/**
 * A flight from the numbers, brakes off, full afterburner: before every step `pilot(r)` sees it and gives the
 * controls it moves (the rest are left neutral), or false to stop. Each row is what the pilot saw before the step,
 * with the steered wheel's angle, the rudders' and the handover's numbers after it; the touches reported come with
 * them, and the file's stall angle as JSBSim has it.
 */
function roll(m, pilot, { seconds = 60, start = {} } = {}) {
  const flight = Flight.start(m, A, start), from = flight.where(), heading0 = P.seen(flight).heading, stall = P.stallAngle(flight), rows = [], touches = [];
  for (let k = 0; k < Math.round(seconds / DT); k++) {
    const r = watch(flight, from, heading0), c = pilot(r);
    if (c === false) break;
    flight.fly({ throttle: 1, brake: false, pitch: 0, roll: 0, rudder: 0, ...c });
    assert.equal(flight.step(1), 0, 'JSBSim stepped');
    touches.push(...flight.rules.takeEvents().filter((e) => e.type === 'touch'));
    assert.equal(flight.ended, null, 'the flight goes on');
    Object.assign(r, { wheel: flight.value('fcs/steer-pos-deg'), rudder: flight.value('fcs/rudder-pos-rad') * DEG }, handover(flight));
    rows.push(r);
  }
  flight.dispose();
  return { rows, touches, stall };
}
const touched = (rows) => [...new Set(rows.flatMap((r) => r.touching.filter((name) => !/wheel/.test(name))))];
/**
 * The angle, degrees, that puts a point of the file on the ground with the airplane standing on its main wheels:
 * banked toward it, or nose up about the main wheels. The ground is where it stands, `standingFt` below the centre
 * of gravity (the file's legs are longer by what they give under the weight).
 */
const mains = point('right main wheel').at;
const bankFor = (p) => Math.atan2(A.standingFt - p.at[2], Math.abs(p.at[1]) - mains[1]) * DEG;
const noseUpFor = (p) => Math.atan2(A.standingFt - p.at[2], mains[0] - p.at[0]) * DEG;
/** How high a point of the file is above the ground, feet, from the centre of gravity's height and the nose's angle (the wings taken as level). */
const heightOf = (p, r) => r.agl + p.at[0] * Math.sin(r.pitch / DEG) - p.at[2] * Math.cos(r.pitch / DEG);
/** A landing's bounce: the most the main wheels (the file's point, the leg unpressed) are above the runway at a step after the first touch with no wheel on it, and for how long no wheel is. */
const bounce = (rows) => { const off = rows.filter((r) => r.landed && r.wheels === 0); return { ft: Math.max(0, ...off.map((r) => heightOf(point('right main wheel'), r))), seconds: off.length * DT }; };

// ---- the file's points ----

test('f35a ground: the file\'s wheels and airframe points are the model\'s; the nosewheel steers and the main wheels brake; its brakes are every airplane\'s, and its nosewheel fades sooner than the F-4C\'s', async () => {
  assert.deepEqual(POINTS.map((p) => p.name), ['NOSE_WHEEL', 'LEFT_MAIN_WHEEL', 'RIGHT_MAIN_WHEEL', 'NOSE', 'LEFT_FORWARD_BELLY', 'RIGHT_FORWARD_BELLY', 'BELLY', 'AFT_BELLY', 'NOZZLE',
    'LEFT_WINGTIP', 'RIGHT_WINGTIP', 'LEFT_TAIL_UNDERSIDE', 'RIGHT_TAIL_UNDERSIDE', 'LEFT_TAIL_TIP', 'RIGHT_TAIL_TIP', 'LEFT_FIN_TOP', 'RIGHT_FIN_TOP', 'CANOPY_TOP'], 'the file\'s contact points, in order');
  assert.deepEqual(A.contacts, ['nose wheel', 'left main wheel', 'right main wheel', 'nose', 'left belly (forward)', 'right belly (forward)', 'belly', 'belly (aft)', 'nozzle',
    'left wingtip', 'right wingtip', 'left tail underside', 'right tail underside', 'left tail tip', 'right tail tip', 'top of the left fin', 'top of the right fin', 'top of the canopy'], 'and the settings\' names for them');
  assert.equal(file.split('<contact ').length - 1, POINTS.length, 'every contact point of the file is read here');
  // Every point that an arrival on its wheels or its belly can reach first is one models/measure.mjs prints as
  // first to touch (a pair a few inches either side of the centreline is one point on it).
  const glb = readGlb(new URL('../models/f35a.glb', import.meta.url).pathname), measured = contactPoints(glb).airframe;
  const inches = (a, b) => 12 * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), onCentreline = (q) => (Math.abs(q[1]) < 0.6 ? [q[0], 0, q[2]] : q);
  // (The nozzle's underside is with the tops since milestone 9's pull request 6: on the owner's model the tails shield it.)
  const tops = ['nozzle', 'top of the left fin', 'top of the right fin', 'top of the canopy'];
  for (const p of POINTS.filter((q) => q.type === 'STRUCTURE' && !tops.includes(q.reads))) {
    const off = Math.min(...measured.map((q) => inches(p.at, onCentreline(q))));
    assert.ok(off <= 1, `${p.reads} is ${off} in from a point of the model that reaches the ground first`);
  }
  // The tops and the nozzle's underside, which no such arrival reaches first, are points of the model's own skin, gear up.
  const up = worldMatrices(glb.json, poseOf(glb, { gear: 0 })), skin = glb.json.scenes[glb.json.scene ?? 0].nodes.flatMap((root) => verticesUnder(glb, root, up)).map(([x, y, z]) => [-z / M_PER_FT, x / M_PER_FT, -y / M_PER_FT]);
  for (const reads of tops) {
    const p = point(reads), off = Math.min(...skin.map((q) => inches(p.at, q)));
    assert.ok(off <= 1, `${reads} is ${off} in from a point of the model's skin`);
  }
  assert.ok(Math.abs(point('top of the left fin').at[2] - Math.min(...skin.map((q) => q[2]))) < 0.01, 'the tops of the fins are the highest thing on it');
  // Either side alike, and on the centreline what is on it.
  for (const name of ['main wheel', 'belly (forward)', 'wingtip', 'tail underside', 'tail tip']) {
    const l = point(`left ${name}`), r = point(`right ${name}`);
    assert.deepEqual([[l.at[0], -l.at[1], l.at[2]], l.numbers], [r.at, r.numbers], `${name}: the same either side`);
  }
  assert.deepEqual([point('top of the left fin').at[0], -point('top of the left fin').at[1], point('top of the left fin').at[2]], point('top of the right fin').at, 'the fins: the same either side');
  for (const reads of ['nose wheel', 'nose', 'belly', 'belly (aft)', 'nozzle', 'top of the canopy']) assert.equal(point(reads).at[1], 0, `${reads} is on the centreline`);
  // The airframe's points: the F-4C's springs and friction, stiffer under the body than at the tips.
  for (const p of POINTS.filter((q) => q.type === 'STRUCTURE')) assert.deepEqual(p.numbers, /tip|top of the (left|right) fin/.test(p.reads) ? [0.4, 0.4, 20000, 1500] : [0.4, 0.4, 60000, 4000], `${p.reads}: the F-4C's airframe points' numbers`);
  // The wheels: the first steers, the mains brake.
  const wheels = [...file.matchAll(/<contact type="BOGEY" name="([A-Z_]+)">[^]*?<max_steer unit="DEG"> (\S+) <\/max_steer>\s*<brake_group> (\S+) <\/brake_group>\s*<retractable> (\S+) <\/retractable>/g)].map(([, name, steer, brake, retracts]) => [name, Number(steer), brake, Number(retracts)]);
  assert.deepEqual(wheels, [['NOSE_WHEEL', 70, 'NONE', 1], ['LEFT_MAIN_WHEEL', 0, 'LEFT', 1], ['RIGHT_MAIN_WHEEL', 0, 'RIGHT', 1]], 'the nosewheel steers 70 degrees either way and has no brake; each main wheel has its own');
  assert.deepEqual([FADE, 'simple/brakes-hold', 'simple/brakes-start', 'simple/brakes-ease-tail-ft', 'simple/brakes-ease-none-deg', 'simple/brakes-ease-all-deg'].map(declared), [12, 1, 0.45, 0, 0, 0], 'its nosewheel is down to half of the pedals at 12 knots; every airplane\'s brakes (all of JSBSim\'s brake at a standstill, 0.45 of it at the speed they went on at); nothing to ease');
  assert.equal(A.assists, undefined, 'a fly-by-wire airplane: no copilot, so nobody\'s feet but the pilot\'s slider on the ground');
  const tip = bankFor(point('right wingtip')), tail = noseUpFor(point('right tail underside')), nozzle = noseUpFor(point('nozzle')), tailTip = bankFor(point('right tail tip'));
  assert.ok(tail < nozzle && tail < noseUpFor(point('belly (aft)')) && tail < noseUpFor(point('right tail tip')), 'nose up on its wheels: the tail\'s underside before the nozzle, the belly or the tails\' tips');
  assert.ok(tip < tailTip, 'banked on its wheels: a wingtip before a tail\'s tip');
  const flight = Flight.start(await module(), A), stall = P.stallAngle(flight);
  flight.dispose();
  report.line(`f35a ground: ${POINTS.length} contact points, three wheels and ${POINTS.length - 3} points of the airframe, the model's. Standing on its main wheels the file's points give: a wingtip on the runway at ${f1(tip)} degrees of bank (a tail's tip not before ${f1(tailTip)}); the tail's underside at ${f1(tail)} degrees nose up (the nozzle's at ${f1(nozzle)}), where the stall angle is ${f1(stall)} and the FCS holds the wing to 30 in the air`);
});

// ---- the takeoff, and the handover at the liftoff ----

/** A takeoff: `tilt(r, flying)` the pitch tilt, the throttle as given, until `seconds` after the liftoff. */
function takeoff(m, throttle, tilt, seconds = 10) {
  let off = null, clear = 0;
  const { rows, stall } = roll(m, (r) => {
    if (off === null) { clear = r.onWheels ? 0 : clear + 1; if (clear > 1 / DT) off = r.t - 1; }
    if (off !== null && r.t > off + seconds) return false;
    return { throttle, pitch: tilt(r, off !== null) };
  }, { seconds: 120 });
  assert.ok(off !== null, 'it flies off');
  const k = rows.findIndex((r) => r.t >= off - 1e-9), nose = rows.find((r) => r.kt > 30 && !r.noseDown), liftoff = rows[k], onRoll = rows.slice(0, k), flying = rows.slice(k);
  const around = rows.slice(k - Math.round(0.5 / DT), k + Math.round(2 / DT)), step = Math.max(...around.slice(1).map((r, i) => Math.abs(r.g - around[i].g)));
  return { rows, stall, nose, liftoff, onRoll, flying, around, step, rollFt: Math.hypot(liftoff.north, liftoff.east), heading: most(onRoll, (r) => Math.abs(r.off)), seconds: liftoff.t - rows[0].t,
    tailFt: Math.min(...rows.map((r) => heightOf(point('right tail underside'), r))) };
}
const tells = (t) => `the nosewheel lifts at ${f1(t.nose.kt)} kt, it flies off at ${f1(t.liftoff.kt)} kt after ${f0(t.rollFt)} ft and ${f1(t.seconds)} s with the nose ${f1(t.liftoff.pitch)} degrees up (${f1(most(t.onRoll, (r) => r.pitch))} at the most on its wheels; the tail's underside is on the runway at ${f1(noseUpFor(point('right tail underside')))}); the heading within ${f2(t.heading)} degrees on the roll; the g moves ${f2(t.step)} at the most from one step to the next around the liftoff; in the air the wing reaches ${f1(most(t.flying, (r) => r.alpha))} of ${f1(t.stall)} degrees and the nose ${f1(most(t.flying, (r) => r.pitch))}, the tail's underside never nearer the runway than ${f1(t.tailFt)} ft; ${f0(t.flying.length * DT)} s after the liftoff: ${f0(t.flying.at(-1).agl)} ft up, ${f0(t.flying.at(-1).kt)} kt; touched besides the wheels: ${touched(t.rows).join(', ') || 'nothing'}`;

test('f35a ground: "Full afterburner, full back tilt from 100 knots: the nosewheel lifts at 150 knots within 8; it flies off, the speed reported; the heading stays within 1° with the slider untouched; nothing but wheels touches. The g changes by no more than 0.3 from the step before as the FCS takes over." "Full back tilt held on after liftoff for 10 s: the wing never passes its stall angle and the tail\'s underside does not touch."', async () => {
  const m = await module(), t = takeoff(m, 1, (r) => (r.kt >= 100 ? 1 : 0));
  report.line(`f35a ground: the takeoff, full afterburner, full back tilt from 100 kt and held, the slider never touched: ${tells(t)}`);
  assert.ok(Math.abs(t.nose.kt - ROTATION.value[0]) <= ROTATION.value[1], `the nosewheel lifts at ${t.nose.kt} kt`);
  assert.ok(t.liftoff.kt > t.nose.kt, 'it flies off');
  assert.ok(t.heading <= 1, `the heading within 1 degree (${t.heading})`);
  assert.deepEqual(touched(t.rows), [], 'nothing but wheels touches, the tail\'s underside included');
  // The handover: the tilt moved the tails directly on the roll, and the FCS has them half a second after the liftoff.
  const before = t.around[0], after = t.around.find((r) => r.t >= t.liftoff.t + 0.5 - 1e-9), back = t.onRoll.filter((r) => r.kt >= 100.5);
  assert.ok(Math.abs(before.ground - 1) < 1e-9 && Math.abs(after.ground) < 1e-9, 'the control run\'s share for the ground: all of it half a second before the liftoff, none half a second after');
  assert.ok(back.length > 1 / DT && back.every((r) => Math.abs(r.stick + declared('fbw/ground-pull')) < 1e-9), 'on its wheels, full back tilt is the back stick the file gives it there: the tilt moves the tails directly');
  assert.ok(t.rows.every((r) => r.ground === 0 || r.integral === 0), 'and the FCS\'s integral is nothing while any of the ground\'s share is left');
  assert.ok(t.step <= 0.3, `the g changes by no more than 0.3 from the step before (${t.step})`);
  // Held on for 10 s.
  assert.ok(Math.abs(t.flying.length * DT - 10) < 0.05, 'held on for 10 s after the liftoff');
  assert.ok(most(t.flying, (r) => r.alpha) < t.stall, `the wing never passes its stall angle (${most(t.flying, (r) => r.alpha)} of ${t.stall})`);
  assert.ok(t.rows.every((r) => !r.touching.some((name) => /tail underside/.test(name))) && t.tailFt > 0, 'the tail\'s underside does not touch');
});

test('f35a ground, reported, no pass or fail: "The same takeoff at MIL"; and in full afterburner with the phone never touched, and eased to hold 10 degrees nose up once it flies', async () => {
  const m = await module();
  const mil = takeoff(m, MIL, (r) => (r.kt >= 100 ? 1 : 0)), never = takeoff(m, 1, () => 0), eased = takeoff(m, 1, (r, flying) => (!flying ? (r.kt >= 100 ? 1 : 0) : P.clamp(0.08 * (10 - r.pitch) - 0.03 * r.pitchRate, -1, 1)));
  report.line(`f35a ground, reported: the same takeoff at MIL (${f0(100 * MIL)}% throttle), full back tilt from 100 kt and held: ${tells(mil)}`);
  report.line(`f35a ground, reported: full afterburner, the phone never touched: ${tells(never)}`);
  report.line(`f35a ground, reported: full afterburner, full back tilt from 100 kt to the liftoff, then a hand that holds the nose 10 degrees up: ${tells(eased)}`);
  for (const t of [mil, never, eased]) assert.ok(t.liftoff && t.flying.length > 5 / DT, 'it flies off');
});

// ---- the landing ----

/** This airplane's flare for the tests' landing pilot: idle and the nose 5 degrees above level flight's from 30 ft up. */
const FLARE = { flareFt: 30, flareDeg: 5 };
const landing = (m, options) => flyLanding(m, A, { knots: 150, ...FLARE, also: handover, ...options });
const final = (l) => { const fpm = mean(l.final, (r) => r.fpm), kt = mean(l.final, (r) => r.kt); return { fpm, kt, slope: Math.atan2(-fpm / 60, kt * KT) * DEG }; };

test('f35a ground: "A landing off a 3° final at 150 knots, flared by the tests\' pilot, the brakes on at the touch: sinking less than 600 ft/min at the touch, straight within 2°, nothing but wheels touching, no bounce over 2 ft. The stop is reported, and which runways it fits."', async () => {
  const m = await module(), l = landing(m), same = landing(m, { sets: [['simple/brakes-start', 1]] });
  assert.equal(l.ended, null, 'the flight goes on: crash override off, and no hard impact');
  const { fpm, kt, slope } = final(l), hop = bounce(l.rows), noseOn = l.onRunway.find((r) => r.noseDown);
  report.line(`f35a ground: the landing: on final ${f1(kt)} kt (${f1(least(l.final, (r) => r.kt))} to ${f1(most(l.final, (r) => r.kt))}), ${f0(-fpm)} ft/min down, ${f1(slope)} degrees, the nose ${f1(mean(l.final, (r) => r.pitch))} degrees up and the wing at ${f1(mean(l.final, (r) => r.alpha))}, for ${f0(l.final.length * DT)} s; idle and the nose 5 degrees higher from 30 ft up: it touches at ${f1(l.down.kt)} kt, ${l.down.touching.join(' and ')} first, sinking ${f0(l.touchdowns[0]?.sinkFpm)} ft/min (${f1(l.touchdowns[0]?.g)} g; the line: under 600), the nose ${f1(l.down.pitch)} degrees up (the tail's underside ${f1(Math.min(...l.rows.map((r) => heightOf(point('right tail underside'), r))))} ft clear at the least), banked ${f2(Math.abs(l.down.bank))}; no wheel on the runway for ${f2(hop.seconds)} s after it, the main wheels ${f2(hop.ft)} ft up at the most (2); the nosewheel is down ${f1(noseOn.t - l.down.t)} s after the touch at ${f0(noseOn.kt)} kt; brakes on at the touch: stopped in ${f0(l.ft)} ft and ${f1(l.stopped.t - l.down.t)} s (reported; ${f0(same.ft)} ft with all of JSBSim's brake from the touch, flown beside it), JSBSim's brake ${f2(l.brakeAtFirst)} at the touch and ${f2(l.brakeAtLast)} at the stop, slowing ${f1(l.slowsAtFirst)} kt a second over the first 2 s and ${f1(l.slowsAtLast)} over the last 2 s, the heading within ${f2(l.heading)} degrees (2), the nose never below ${f1(least(l.onRunway, (r) => r.pitch))}; touched besides the wheels: ${touched(l.rows).join(', ') || 'nothing'}`);
  assert.ok(Math.abs(kt - 150) < 2 && least(l.final, (r) => r.kt) > 147 && most(l.final, (r) => r.kt) < 153, `a 150 knot final (${kt})`);
  assert.ok(slope > 2.5 && slope < 3.5, `down about 3 degrees (${slope})`);
  assert.ok(l.down.touching.every((name) => /main wheel/.test(name)), 'it touches on its main wheels');
  assert.ok(l.touchdowns.length >= 1 && l.touchdowns[0].sinkFpm < 600, `sinking less than 600 ft/min at the touch (${l.touchdowns[0]?.sinkFpm})`);
  assert.ok(l.stopped && same.stopped, 'it stops');
  assert.ok(l.heading <= 2, `straight within 2 degrees (${l.heading})`);
  assert.deepEqual(touched(l.rows), [], 'nothing but wheels touching');
  assert.ok(l.touches.every((e) => !e.hard && /wheel/.test(e.point)), 'and no touch is a hard one');
  assert.ok(hop.ft <= 2, `no bounce over 2 ft (${hop.ft})`);
  // Reported: what the flare is for, and what the brakes do.
  const others = landing(m, { flareFt: 50, flareDeg: 2 }), none = landing(m, { flareFt: 0 }), free = landing(m, { brake: false });
  say(`reported, the same final with the other airplanes' flare (idle and the nose 2 degrees higher from 50 ft up): it touches at ${f1(others.down.kt)} kt sinking ${f0(others.touchdowns[0]?.sinkFpm)} ft/min (${f1(others.touchdowns[0]?.g)} g), the nose ${f1(others.down.pitch)} degrees up; with no flare at all: at ${f1(none.down.kt)} kt, ${f0(none.touchdowns[0]?.sinkFpm)} ft/min (${f1(none.touchdowns[0]?.g)} g), the nose ${f1(none.down.pitch)} degrees up, the main wheels ${f2(bounce(none.rows).ft)} ft up again at the most; neither ends the flight (${others.ended === null && none.ended === null ? 'true' : 'FALSE'})`);
  say(`reported, the same landing with the Brakes button never pressed: ${free.stopped ? `stopped in ${f0(free.ft)} ft` : `still at ${f0(free.onRunway.at(-1).groundKt)} kt over the ground ${f0(Math.hypot(free.onRunway.at(-1).north - free.down.north, free.onRunway.at(-1).east - free.down.east))} ft and ${f0(free.onRunway.at(-1).t - free.down.t)} s on`}; the nosewheel down ${f1(free.onRunway.find((r) => r.noseDown).t - free.down.t)} s after the touch; no wheel on the runway for ${f2(bounce(free.rows).seconds)} s after it, the main wheels ${f2(bounce(free.rows).ft)} ft up at the most; the heading within ${f2(free.heading)} degrees`);
});

// ---- a bounce ----

/** A hard arrival: the final with its nose 3.15 degrees below level flight's, no flare; from the step after the touch `hand(seconds since it)` is the tilt, idle, the Brakes off, for 18 s. */
const arrival = (m, hand) => landing(m, { flareFt: 0, belowDeg: 3.15, after: (r, s) => (s > 18 ? false : { pitch: hand(s) }) });
/** A startled hand: `tilt` one way and the other by turns, a turn every `turn` seconds, `first` first (1 back, -1 forward), for 3 s; then the phone level. */
const startled = (turn, tilt, first) => (s) => (s < 3 - 1e-9 ? first * tilt * (Math.floor(s / turn + 1e-9) % 2 === 0 ? 1 : -1) : 0);

test('f35a ground: "A bounce (an arrival at 900 ft/min, the tilt then moved back and forward as a startled hand would for 3 s) ... with the phone level again it is steady within 2 s"; "the nose stays within 8° of where it touched" is on record as not met, and in its place: the nose never more than 1° above where it touched nor lower than 3° below level, no bounce over 2 ft, no hard touch, nothing but wheels', async () => {
  const m = await module(), worst = { up: -Infinity, low: Infinity, from: 0, ft: 0, settled: 0 };
  for (const turn of [0.25, 0.5, 1, 1.5]) for (const tilt of [1, 0.5]) for (const first of [1, -1]) {
    const name = `${tilt === 1 ? 'full' : 'half'} tilt, ${first === 1 ? 'back' : 'forward'} first, a turn every ${turn} s`, l = arrival(m, startled(turn, tilt, first));
    const after = l.onRunway, td = l.touchdowns[0], up = most(after, (r) => r.pitch) - l.down.pitch, low = least(after, (r) => r.pitch), hop = bounce(l.rows), furthest = most(after, (r) => Math.abs(r.pitch - l.down.pitch));
    const level = after.filter((r) => r.t >= l.down.t + 3 - 1e-9), moving = level.findLast((r) => r.wheels !== 3 || Math.abs(r.pitchRate) >= 1), settled = moving ? moving.t - l.down.t - 3 + DT : 0, steady = level.filter((r) => r.t >= l.down.t + 5 - 1e-9);
    say(`${name}: it arrives at ${f1(l.down.kt)} kt sinking ${f0(td?.sinkFpm)} ft/min (${f1(td?.g)} g) with the nose ${f1(l.down.pitch)} degrees up; under the hand and after, the nose is ${f1(up)} degrees above where it touched at the most and ${f1(low)} at the lowest (so ${f1(furthest)} degrees from where it touched: the line as written, 8); the g ${f2(least(after, (r) => r.g))} to ${f2(most(after, (r) => r.g))}; no wheel on the runway for ${f2(hop.seconds)} s, the main wheels ${f2(hop.ft)} ft up at the most; with the phone level again it is on three wheels and still ${f2(settled)} s later; ${f0(steady.at(-1).kt)} kt at the end; touched besides the wheels: ${touched(l.rows).join(', ') || 'nothing'}`);
    assert.equal(l.ended, null, `${name}: the flight goes on`);
    assert.ok(Math.abs(td.sinkFpm - 900) <= 50, `${name}: an arrival at 900 ft/min (${td.sinkFpm})`);
    assert.ok(level.length > 14 / DT, `${name}: the hand for 3 s, then the phone level for 15 more`);
    assert.ok(up <= 1, `${name}: the nose never more than 1 degree higher than where it touched (${up})`);
    assert.ok(low >= -3, `${name}: nor lower than 3 degrees below level (${low})`);
    assert.ok(hop.ft <= 2, `${name}: the main wheels never more than 2 ft above the runway again (${hop.ft})`);
    assert.ok(l.touches.every((e) => !e.hard), `${name}: no touch is a hard one`);
    assert.deepEqual(touched(l.rows), [], `${name}: nothing but wheels touches`);
    assert.ok(steady.length > 9.9 / DT && steady.every((r) => r.wheels === 3 && Math.abs(r.pitchRate) < 1), `${name}: with the phone level again it is steady within 2 s (still moving ${settled} s after)`);
    Object.assign(worst, { up: Math.max(worst.up, up), low: Math.min(worst.low, low), from: Math.max(worst.from, furthest), ft: Math.max(worst.ft, hop.ft), settled: Math.max(worst.settled, settled) });
  }
  report.line(`f35a ground: a bounce, an arrival at 900 ft/min and sixteen startled hands for 3 s: the nose never more than ${f1(worst.up)} degrees above where it touched (1) and never lower than ${f1(worst.low)} (-3); the main wheels never more than ${f2(worst.ft)} ft up again (2); steady ${f2(worst.settled)} s after the hand lets go at the latest (2). The line as written, "within 8° of where it touched": NOT MET, ${f1(worst.from)} degrees, which is the nose coming down onto its wheel (on record in the plan)`);
  // Reported: the phone level, and two hands that are not a startled one.
  const level = arrival(m, () => 0), pull = arrival(m, (s) => (s < 3 - 1e-9 ? 1 : 0)), push = arrival(m, (s) => (s < 3 - 1e-9 ? -1 : 0));
  for (const [name, l] of [['the phone level from the touch', level], ['full back tilt held for the 3 s, then the phone level (a pull, at idle)', pull], ['full forward tilt held for the 3 s', push]]) {
    const hop = bounce(l.rows), again = l.touchdowns.slice(1);
    say(`reported, ${name}: the nose ${f1(least(l.onRunway, (r) => r.pitch))} to ${f1(most(l.onRunway, (r) => r.pitch))} degrees (${f1(l.down.pitch)} at the touch), the wing at ${f1(most(l.onRunway, (r) => r.alpha))} at the most; no wheel on the runway for ${f2(hop.seconds)} s, the main wheels ${f2(hop.ft)} ft up at the most${again.length ? `, down again at ${again.map((e) => `${f0(e.sinkFpm)} ft/min`).join(', ')}` : ''}; at the end ${f0(l.rows.at(-1).kt)} kt on ${l.rows.at(-1).wheels} wheels; touched besides the wheels: ${touched(l.rows).join(', ') || 'nothing'}; the flight ${l.ended ? `ENDS: ${l.ended.reason}` : 'goes on'}`);
  }
});

// ---- a touch-and-go ----

test('f35a ground: "A touch-and-go: full afterburner at the touch, and it flies off again with full back tilt at 150 knots."', async () => {
  const m = await module();
  let off = null, clear = 0;
  const l = landing(m, { after: (r) => {
    if (off === null) { clear = r.onWheels ? 0 : clear + 1; if (clear > 1 / DT) off = r.t - 1; }
    if (off !== null && r.t > off + 5) return false;
    return { throttle: 1, pitch: r.kt >= 150 ? 1 : 0, roll: r.onWheels ? 0 : P.wingsLevel(r) };
  } });
  const k = l.onRunway.findIndex((r) => off !== null && r.t >= off - 1e-9), again = l.onRunway[k], onRunway = l.onRunway.slice(0, k), flying = l.onRunway.slice(k), noseOn = onRunway.find((r) => r.noseDown), at150 = onRunway.find((r) => r.kt >= 150), noseUp = onRunway.find((r) => noseOn && r.t > noseOn.t && !r.noseDown);
  const flight = Flight.start(m, A), stall = P.stallAngle(flight);
  flight.dispose();
  report.line(`f35a ground: a touch-and-go: it touches at ${f1(l.down.kt)} kt sinking ${f0(l.touchdowns[0]?.sinkFpm)} ft/min; full afterburner from the touch, the phone level: the nosewheel is down ${f1(noseOn ? noseOn.t - l.down.t : null)} s later at ${f1(noseOn?.kt)} kt, the slowest it gets is ${f1(least(onRunway, (r) => r.kt))} kt; full back tilt from ${f1(at150?.kt)} kt, ${f1(at150 ? at150.t - l.down.t : null)} s after the touch: the nosewheel lifts at ${f1(noseUp?.kt)} kt and it flies off again at ${f1(again?.kt)} kt, ${f1(again ? again.t - l.down.t : null)} s and ${f0(again ? Math.hypot(again.north - l.down.north, again.east - l.down.east) : null)} ft after the touch, the nose ${f1(again?.pitch)} degrees up; the heading on the runway within ${f2(most(onRunway, (r) => Math.abs(r.off - l.down.off)))} degrees of the touch's; held on 5 s: the wing reaches ${f1(most(flying, (r) => r.alpha))} of ${f1(stall)} degrees, ${f0(flying.at(-1).agl)} ft up at ${f0(flying.at(-1).kt)} kt; the tail's underside never nearer the runway than ${f1(Math.min(...l.rows.map((r) => heightOf(point('right tail underside'), r))))} ft; touched besides the wheels: ${touched(l.rows).join(', ') || 'nothing'}`);
  assert.equal(l.ended, null, 'the flight goes on');
  assert.ok(off !== null && again && flying.length > 4.9 / DT && flying.every((r) => r.wheels === 0), 'it flies off again');
  // On the real jet's wheels (3.44 ft behind the centre of gravity) the nose stays up after the touch, and full afterburner flies it off before 150 knots: then there is no pull to check.
  assert.ok(at150 ? onRunway.filter((r) => r.t > at150.t).every((r) => Math.abs(r.stick + declared('fbw/ground-pull')) < 1e-9 || r.ground < 1) : again.kt < 150, 'with full back tilt from 150 knots, which on its wheels is the back stick the file gives it there; or it has flown off before 150');
  assert.ok(l.down.kt < 150 && (!at150 || at150.t > l.down.t), 'it touches slower than 150 knots');
  assert.deepEqual(touched(l.rows), [], 'nothing but wheels touches');
  assert.ok(most(flying, (r) => r.alpha) < stall, 'the wing never past its stall angle');
  assert.ok(most(onRunway, (r) => Math.abs(r.off - l.down.off)) <= 2, 'straight on the runway within 2 degrees');
});

// ---- the nose, on its wheels ----

test('f35a ground: "With the wheels down, forward tilt lowers the nose and back tilt holds it off, down to [100] knots": a hand that holds the nose where it touched keeps the nosewheel off until under 110 knots; full forward tilt has it on within 2 s, sooner than the phone level', async () => {
  const m = await module();
  const after = (tilt) => { let target = null; return landing(m, { after: (r, s) => { target ??= r.pitch; return s > 40 ? false : { pitch: tilt(r, target) }; } }); };
  const nosewheel = (l) => { const last = l.onRunway.findLast((r) => !r.noseDown), k = l.onRunway.indexOf(last), on = l.onRunway[k + 1] ?? null; return { first: l.onRunway.find((r) => r.noseDown), toStay: on, hop: bounce(l.rows) }; };
  const tells = (l) => { const n = nosewheel(l); return `it touches at ${f1(l.down.kt)} kt with the nose ${f1(l.down.pitch)} degrees up; the nosewheel is on the runway to stay ${f1(n.toStay ? n.toStay.t - l.down.t : null)} s later at ${f1(n.toStay?.kt)} kt; the nose ${f1(least(l.onRunway, (r) => r.pitch))} to ${f1(most(l.onRunway, (r) => r.pitch))} degrees; no wheel on the runway for ${f2(n.hop.seconds)} s after the touch, the main wheels ${f2(n.hop.ft)} ft up at the most; touched besides the wheels: ${touched(l.rows).join(', ') || 'nothing'}`; };
  const held = after((r, target) => P.clamp(0.3 * (target - r.pitch) - 0.05 * r.pitchRate, -1, 1)), forward = after(() => -1), level = after(() => 0);
  report.line(`f35a ground: the nose on a landing roll, idle, the Brakes off. A hand that holds the nose where it touched: ${tells(held)} (the line: not before it is under 110 kt)`);
  report.line(`f35a ground: full forward tilt from the touch: ${tells(forward)} (the line: within 2 s). The phone level: ${tells(level)}`);
  const h = nosewheel(held), f = nosewheel(forward), p = nosewheel(level);
  assert.ok(h.toStay && h.first === h.toStay && h.toStay.kt < 110, `back tilt holds the nosewheel off until under 110 knots (${h.toStay?.kt})`);
  const fast = held.onRunway.filter((r) => r.kt > 110 && r.t > held.down.t + 2);
  assert.ok(fast.length > 3 / DT && fast.every((r) => Math.abs(r.pitch - held.down.pitch) < 3), 'held where it touched, within 3 degrees, from 2 s after the touch while it is faster than 110 knots');
  assert.ok(h.hop.ft <= 2 && touched(held.rows).length === 0, 'on the runway (the main wheels never 2 ft up again), nothing but wheels touching');
  assert.ok(f.toStay && f.toStay.t - forward.down.t <= 2 && f.toStay.t < p.toStay.t, `forward tilt lowers the nose: on the runway within 2 s (${f.toStay ? f.toStay.t - forward.down.t : null}), sooner than the phone level (${p.toStay.t - level.down.t})`);
  assert.ok(least(forward.onRunway, (r) => r.pitch) >= -3 && touched(forward.rows).length === 0, 'the nose never below -3 degrees, nothing but wheels touching');
  // Reported: more back tilt than that.
  for (const [name, tilt] of [['half back tilt held from the touch', 0.5], ['full back tilt held from the touch', 1]]) {
    const l = after(() => tilt);
    say(`reported, ${name}: ${tells(l)}${nosewheel(l).hop.ft > 2 ? ' (IT FLIES AGAIN)' : ''}; the wing at ${f1(most(l.onRunway, (r) => r.alpha))} degrees at the most; the flight ${l.ended ? `ENDS: ${l.ended.reason}` : 'goes on'}`);
  }
});

// ---- the taxi and the parking ----

test('f35a ground, reported, no pass or fail: "A taxi stop from 20 knots, and parked at MIL and in afterburner with the brakes on: reported"; a taxi turn; and what idle thrust does with the brakes off', async () => {
  const m = await module();
  const taxi = taxiStop(m, A), taxied = taxi.taxi.map((r) => r.groundKt), throttles = taxi.taxi.map((r) => r.throttle);
  assert.ok(taxi.on && taxi.stopped, 'it taxies to 20 knots, and stops');
  report.line(`f35a ground, reported: the taxi stop: a taxi of ${f1(taxi.taxi.length * DT)} s at ${f1(Math.min(...taxied))} to ${f1(Math.max(...taxied))} kt, the throttle never more than ${f0(100 * Math.max(...throttles))}%; idle and the Brakes on at ${f2(taxi.on.groundKt)} kt: stopped in ${f2(taxi.seconds)} s and ${f0(taxi.ft)} ft, JSBSim's brake ${f2(taxi.brakeAtFirst)} at first and ${f2(taxi.brakeAtLast)} at the stop, the heading within ${f2(taxi.heading)} degrees, the nose never below ${f1(taxi.lowestNose)}; touched besides the wheels: ${taxi.touched.join(', ') || 'nothing'}`);
  const parked = (throttle, seconds) => against(m, A, throttle, { seconds }), tell = (p) => `${f1(p.ft)} ft, ${f1(p.kt)} kt at the end, JSBSim's brake ${f2(p.brake)}`;
  report.line(`f35a ground, reported: parked on the brakes: at idle it moves ${f2(parked(0, 30).ft)} ft in 30 s. At MIL: ${tell(parked(MIL, 10))} after 10 s; ${tell(parked(MIL, 30))} after 30 s. In full afterburner: ${tell(parked(1, 10))} after 10 s; ${tell(parked(1, 30))} after 30 s (JSBSim's brake nothing: it is flying). Its brakes do not hold it at MIL: its engine pushes harder there than its tyres can hold`);
  for (const [name, slider] of [['right', 1], ['left', -1]]) {
    let power = 0.05, t0 = null;
    const box = { w: Infinity, e: -Infinity, s: Infinity, n: -Infinity };
    const { rows } = roll(m, (r) => {
      t0 ??= r.t;
      const t = r.t - t0;
      power = P.clamp(power + 0.004 * DT * (10 - r.groundKt), 0, 0.5);
      if (t > 60) { box.w = Math.min(box.w, r.east); box.e = Math.max(box.e, r.east); box.s = Math.min(box.s, r.north); box.n = Math.max(box.n, r.north); }
      return { throttle: P.clamp(power + 0.03 * (10 - r.groundKt), 0, 0.6), brake: r.groundKt > 11.5, rudder: t > 30 ? slider : 0 };
    }, { seconds: 120 });
    const last = rows.slice(-Math.round(60 / DT)), circle = ((box.e - box.w) + (box.n - box.s)) / 2, end = rows.at(-1);
    report.line(`f35a ground, reported: a taxi, the slider full ${name}: a circle ${f1(circle)} ft across (where its centre of gravity goes; the airplane is 35 ft in span) at ${f1(least(last, (r) => r.groundKt))} to ${f1(most(last, (r) => r.groundKt))} kt over the ground; the nosewheel ${f1(end.wheel)} degrees, banked ${f2(most(last, (r) => Math.abs(r.bank)))} at the most, on ${least(last, (r) => r.wheels)} wheels; touched besides the wheels: ${touched(rows).join(', ') || 'nothing'}`);
    assert.ok(Number.isFinite(circle) && Math.sign(end.swing) === slider, 'it goes round, the way the slider says');
  }
  const { rows } = roll(m, () => ({ throttle: 0 }), { seconds: 120 });
  say(`reported, at idle with the brakes off, the phone level, for two minutes: ${[30, 60, 120].map((s) => `${f1(rows[Math.round(s / DT) - 1].groundKt)} kt after ${s} s`).join(', ')} (its engine at idle pushes harder than its tyres hold it back: it rolls, as the F-4C and the KC-135R do)`);
});

// ---- the slider ----

test('f35a ground: "The slider full for 3 s at 100 knots: the nose comes round 3° to 18°, every wheel down."', async () => {
  const m = await module();
  for (const [at, throttle] of [[100, 1], [100, MIL], [60, 1], [140, 1]]) {   // the line's 100 knots in full afterburner; the rest are reported
    const line = at === 100 && throttle === 1;
    for (const [name, slider] of [['right', 1], ['left', -1]]) {
      let began = null;
      const { rows } = roll(m, (r) => {
        if (began === null && r.kt >= at) began = r.t;
        if (began !== null && r.t > began + 8) return false;
        return { throttle, rudder: began !== null && r.t < began + 3 - 1e-9 ? slider : 0 };
      });
      const when = (s) => rows.find((r) => r.t >= began + s - 1e-9), start = when(0), go = when(3), five = rows.at(-1);
      const sliding = rows.filter((r) => r.t >= start.t && r.t < go.t), after = rows.filter((r) => r.t >= go.t), round = slider * (go.off - start.off), flew = after.find((r) => r.wheels === 0);
      report.line(`f35a ground${line ? '' : ', reported'}: on the takeoff roll at ${f1(start.kt)} kt, ${throttle === 1 ? 'full afterburner' : 'MIL'}, the slider full ${name} for 3 s: the nose comes round ${f2(round)} degrees (to ${f0(go.kt)} kt${line ? '; the line: 3 to 18' : ''}); the rudders ${f1(most(sliding, (r) => Math.abs(r.rudder)))} degrees, the nosewheel ${f1(most(sliding, (r) => Math.abs(r.wheel)))}; banked ${f2(most(sliding, (r) => Math.abs(r.bank)))} degrees at the most, on ${least(sliding, (r) => r.wheels)} wheels at the least; let go, 5 s later the nose is ${f2(slider * (five.off - start.off))} degrees round at ${f0(five.kt)} kt${flew ? `, off the runway by itself ${f1(flew.t - go.t)} s after letting go` : ', still on its wheels'}; touched besides the wheels: ${touched(rows).join(', ') || 'nothing'}`);
      if (!line) continue;
      assert.ok(Math.abs(start.kt - 100) < 1 && start.wheels === 3, 'at 100 knots, on its three wheels');
      assert.ok(sliding.every((r) => Math.abs(r.rudder) > 29 || r.t < start.t + 0.5), 'the slider full over: the rudders on their stops');
      assert.ok(round >= 3 && round <= 18, `the nose comes round ${round} degrees`);
      assert.equal(least(sliding, (r) => r.wheels), 3, 'every wheel down');
      assert.deepEqual(touched(rows), [], 'nothing but wheels touches');
    }
  }
});

test('f35a ground: "The slider held full over never lifts a wheel": for 4 s from 20, 40 and 60 knots on a roll at MIL, from 100 knots through a stop on the brakes, and for 15 s in a taxi at 10, 20 and 30 knots; with the F-4C\'s 28 knots for the nosewheel neither, on its real track; with 50 knots, through the stop, it does: the test can tell', async () => {
  const m = await module();
  /** The slider full right and held from `at` knots on a roll at MIL, 4 s. */
  const onRoll = (at, start) => {
    let began = null;
    const { rows } = roll(m, (r) => { if (began === null && r.kt >= at) began = r.t; return began !== null && r.t > began + 4 ? false : { throttle: MIL, rudder: began !== null ? 1 : 0 }; }, { start });
    return rows.filter((r) => began !== null && r.t >= began);
  };
  /** Full afterburner to 100 knots, then idle and the Brakes with the slider full right, held until it stands still (or 40 s). */
  const stopping = (start) => {
    let began = null;
    const { rows } = roll(m, (r) => { if (began === null && r.kt >= 100) began = r.t; if (began !== null && (r.groundKt < 0.5 || r.t > began + 40)) return false; return began === null ? {} : { throttle: 0, brake: true, rudder: 1 }; }, { seconds: 120, start });
    return rows.filter((r) => began !== null && r.t >= began);
  };
  /** A taxi held at `kt` by the throttle and a dab of brake, the slider full right for 15 s. */
  const taxi = (kt) => {
    let began = null, power = 0, t0 = null;
    const { rows } = roll(m, (r) => {
      t0 ??= r.t;
      power = P.clamp(power + 0.004 * DT * (kt - r.groundKt), 0, 0.5);
      if (began === null && r.groundKt >= kt - 0.5 && r.t > t0 + 8) began = r.t;
      if (began !== null && r.t > began + 15) return false;
      return { throttle: P.clamp(power + 0.03 * (kt - r.groundKt), 0, 0.6), brake: r.groundKt > kt + 1.5, rudder: began !== null ? 1 : 0 };
    }, { seconds: 200 });
    return rows.filter((r) => began !== null && r.t >= began);
  };
  const flights = [...[20, 40, 60].map((kt) => [`from ${kt} kt on a roll at MIL, 4 s`, onRoll(kt)]), ['from 100 kt through a stop on the brakes', stopping()], ...[10, 20, 30].map((kt) => [`in a taxi at ${kt} kt, 15 s`, taxi(kt)])];
  for (const [name, rows] of flights) {
    const bank = most(rows, (r) => Math.abs(r.bank)), wheels = least(rows, (r) => r.wheels), round = rows.at(-1).off - rows[0].off;
    say(`the slider full over and held, ${name}: on ${wheels} wheels at the least, banked ${f2(bank)} degrees at the most; ${f0(rows[0].groundKt)} to ${f0(rows.at(-1).groundKt)} kt over the ground, the nosewheel up to ${f1(most(rows, (r) => Math.abs(r.wheel)))} degrees; touched besides the wheels: ${touched(rows).join(', ') || 'nothing'}`);
    assert.ok(rows.length > 3.9 / DT && Number.isFinite(round), `${name}: flown`);
    assert.equal(wheels, 3, `${name}: all three wheels on the runway at every step`);
    assert.ok(bank <= 5, `${name}: never banked more than 5 degrees (${bank})`);
    assert.deepEqual(touched(rows), [], `${name}: nothing but wheels touches`);
  }
  // On the stand-in's narrower wheels (6.47 ft out, 7.16 ft below) the F-4C's number lifted a wheel, and that was how this test
  // could tell. On the real jet's (7.12 ft out, 6.76 ft below) it does not: milestone 9, pull request 6, where the line was flown
  // and put on record, and what still lifts a wheel was looked for and found. A nosewheel still at half of the pedals at 50 knots,
  // the slider held through the stop on the brakes from 100: it rolls onto a wingtip.
  const f4cs = onRoll(40, { sets: [[FADE, 28]] }), tips = stopping({ sets: [[FADE, 50]] });
  report.line(`f35a ground: the slider held full over never lifts a wheel, with its nosewheel down to half of the pedals at ${declared(FADE)} kt. With the F-4C's 28 kt, from 40 kt on a roll at MIL: on ${least(f4cs, (r) => r.wheels)} wheel${least(f4cs, (r) => r.wheels) === 1 ? '' : 's'} at the least, banked ${f1(most(f4cs, (r) => Math.abs(r.bank)))} degrees; touched besides the wheels: ${touched(f4cs).join(', ') || 'nothing'}. With 50 kt, from 100 kt through a stop on the brakes: on ${least(tips, (r) => r.wheels)} wheel${least(tips, (r) => r.wheels) === 1 ? '' : 's'} at the least, banked ${f1(most(tips, (r) => Math.abs(r.bank)))} degrees; touched besides the wheels: ${touched(tips).join(', ') || 'nothing'}`);
  assert.ok(least(f4cs, (r) => r.wheels) === 3 && most(f4cs, (r) => Math.abs(r.bank)) <= 5, 'with the F-4C\'s number it keeps its three wheels down too, on its real track');
  assert.ok(least(tips, (r) => r.wheels) < 3 && most(tips, (r) => Math.abs(r.bank)) > 5, 'with a nosewheel that fades by 50 knots it lifts a wheel through the stop: the test can tell');
});

// ---- banked on the runway ----

test('f35a ground: "Banked on the runway: what touches first, and at what angle, by the model\'s points."', async () => {
  const m = await module();
  for (const [name, tilt] of [['right', 1], ['left', -1]]) {
    const first = new Map();
    let done = null;
    const { rows, touches } = roll(m, (r) => {
      for (const reads of r.touching) if (!first.has(reads)) first.set(reads, r);
      if (done === null && r.touching.some((reads) => !/wheel/.test(reads))) done = r.t;
      return done !== null && r.t > done + 2 ? false : { roll: r.kt >= 60 ? tilt : 0 };
    }, { seconds: 90, start: { crashOverride: false } });
    const airframe = [...first].filter(([reads]) => !/wheel/.test(reads)), scrapes = touches.filter((e) => !/wheel/.test(e.point));
    report.line(`f35a ground: the takeoff roll in full afterburner with full ${name} tilt held from 60 kt, crash override off: ${airframe.map(([reads, r]) => `the ${reads} is on the runway banked ${f2(Math.abs(r.bank))} degrees at ${f0(r.kt)} kt on ${r.wheels} wheel${r.wheels === 1 ? '' : 's'}, the nose ${f1(r.pitch)} degrees (the file's point gives ${f1(bankFor(point(reads)))} standing)`).join('; ') || 'NOTHING touches'}; each touch closing at ${scrapes.map((e) => `${f0(e.closingFpm)} ft/min`).join(', ')}: ${scrapes.some((e) => e.hard) ? 'A HARD IMPACT' : 'a scrape'}, and the flight goes on`);
    assert.equal(airframe[0]?.[0], `${name} wingtip`, 'what touches first: that side\'s wingtip');
    const [[reads, r]] = airframe;
    assert.ok(Math.abs(Math.abs(r.bank) - bankFor(point(reads))) <= 1, `at the angle the model's point gives (${Math.abs(r.bank)} against ${bankFor(point(reads))})`);
    assert.ok(Math.sign(r.bank) === tilt, 'banked the way the tilt says');
    assert.ok(scrapes.length > 0 && scrapes.every((e) => !e.hard), 'a scrape, not a crash');
  }
});
