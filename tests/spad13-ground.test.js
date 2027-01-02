// The SPAD XIII on its wheels and skid (aircraft/spad13/spad13.xml, src/sim/aircraft/spad13.js): how it stands, its
// takeoff with the tail up, its landing and its stop on the skid, its taxi, its steering and the points of its
// airframe that reach the ground first. Milestone 10, pull request 5 (docs/milestones/10.md, "PR 5: on its wheels
// and skid, headless"). The "done" lines were written in the plan before any of this was built; each test that
// holds one is named for it, in the plan's words, and asserts what the line says. After the P-51D's
// (tests/p51d-ground.test.js) and the B-26B's (tests/b26b-ground.test.js). "The Brakes control changes nothing, to
// the last digit" is in tests/brakes.test.js, and its takeoff and landing at every runway in tests/runways.test.js.
//
// How each line is read, where the plan's words leave a choice. Written before this file's first run, after the
// throwaway flights the plan asks for first (their results are in docs/milestones/10.md, "As built"):
//   "Parked at idle for 30 s it moves under 1 ft"   from the numbers as the game parks it, the throttle closed,
//                     nothing touched: how far the centre of gravity is from where it started.
//   "standing within 0.5° of the model's angle"   the model's angle is the line from its skid's foot to the foot
//                     of its tyres (models/measure.mjs): the nose's angle after the 30 s, against it.
//   "the model's tyres and skid within an inch of the runway"   the model's three feet, stood at JSBSim's height
//                     and angle after the 30 s: each within an inch of the ground, above or below.
//   "Full throttle, tail raised and eased off"   from the numbers, full throttle, the roll stick and the slider
//                     never touched on the wheels (the wings held level in the air). Full forward tilt until the
//                     skid is off the runway; then the stick holds the nose 3 degrees up, the tail up; from 45
//                     knots it goes after 8 degrees of nose and eases as it comes (simple-pilot.js, easedFrom's
//                     hand), until a second after it flies.
//   "flying by 65 knots"   the airspeed at the liftoff: the first moment nothing touches, nothing touching again
//                     for a second.
//   "straight within 1° with the slider untouched"   the furthest the nose is from the heading it started on, at
//                     any step from the start to the liftoff.
//   "nothing but wheels touching"   no point of the airplane's but its two wheels and its skid touches at any step.
//   "Phone never touched, and full back tilt held: reported"   the same roll with the stick never moved, and with
//                     full back tilt held from the start. No pass or fail.
//   "The whole-knot speed it lifts off at with a little back tilt is its card's takeoff speed"   as the P-51D's
//                     card has it (docs/speeds.md: "off with a third of back tilt from 90 knots", its stall speed
//                     there): the phone level to 50 knots, its stall speed, then a third of back tilt, held. The
//                     liftoff's airspeed, to the nearest knot. Printed; pull request 6 writes the card.
//   "Off a 65 knot final, wheels first"   the landing of tests/checkride/landing.js (the KC-135R's pilot): started
//                     level at 65 knots 600 ft above flat ground, crash override off; the nose held 3 degrees
//                     below where level flight had it and the speed with the throttle; with the wheels 50 ft up,
//                     idle, and the nose held 2 degrees above where level flight had it until a wheel touches;
//                     from the step after, idle, the phone level, the slider untouched. It has no brakes. The
//                     final's own speed is checked, and that the two wheels touch before the skid.
//   "it stops on its skid"   the first moment the ground speed is under half a knot, the skid on the runway then.
//   "straight within 2°"   the furthest the nose is from its heading at the touch, from then until it has stood
//                     still for 3 s.
//   "never on its nose"   nothing but its wheels and skid touches, the propeller included, and the nose is never
//                     below level.
//   "within 1,900 ft"   from where it first touched to where it stopped.
//   "Landed tail high: no nose-over"   the same final; from 15 ft up the nose is held 4 degrees below where level
//                     flight had it, so it arrives fast and nearly level; from the step after the touch, idle
//                     and full forward tilt held until it has stopped. Nothing but its wheels and skid touches,
//                     and the nose is never more than 10 degrees down (the propeller is on the runway at 19).
//   "A taxi at 10 knots takes less than half throttle with forward tilt held"   from the numbers, full forward
//                     tilt held, the throttle worked to hold 10 knots over the ground, for two minutes: the
//                     most throttle over the last minute.
//   "the slider full over turns it with every wheel down and no wingtip touching"   the same taxi with the slider
//                     full over from 20 s on, each way: both wheels and the skid on the runway at every step,
//                     nothing else touching, and it goes round the way the slider says. The circle is printed.
//   "Slider full for 2 s at 40 knots"   on the takeoff roll with the phone level, full throttle: the slider full
//                     over from the moment the airspeed passes 40 knots, for 2 s, then let go. Each way. The tail
//                     is up by itself there.
//   "the nose comes round 3° to 15°"   the heading's change over those 2 s, toward the slider.
//   "Banked on its wheels a wingtip touches first; the angle is reported"   the takeoff roll, phone level in
//                     pitch; from 50 knots full roll tilt, held (the tilt is the ailerons on the ground), crash
//                     override off, until something besides a wheel is on the runway and 2 s more. What touched
//                     and the bank at its first touch are printed; that bank is within 1.5 degrees of the angle
//                     the file's point gives about that side's tyre at the nose's angle then; no touch is a hard
//                     impact, and the flight goes on.
//   "Full forward tilt on the roll: a propeller strike is a scrape, reported"   full forward tilt held from the
//                     start at full throttle for 30 s, crash override off: what touches, the lowest the nose
//                     goes, and the angle that would put the propeller on the runway. No pass or fail but this:
//                     no touch is a hard impact and the flight goes on.
//
// Found by the throwaway flights and held here, with no line of the plan's:
//   The skid's steering.   With the P-51D's number (the skid down to half of the pedals at 20 knots) the slider
//                     held full over for 2 s from 10 or 15 knots on the takeoff roll rolled it onto a wingtip.
//                     With its own 12 it does not, and the test can tell: the same push with 20.
//   The slider on the roll, reported.   The same push from 20, 25, 30 and 35 knots, full and half over, with the
//                     phone level and with full back tilt held. No pass or fail: from 20 to 30 knots, with the
//                     phone level, the full push swings it round onto a wingtip (docs/milestones/10.md, "As
//                     built": the skid is light there, and the rudder has no air yet). It is the owner's to
//                     judge.
//
// Every measured number is printed and kept in jsbsim/build/results/checkride-spad13-ground.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { P51D } from '../src/sim/aircraft/p51d.js';
import { SPAD13 } from '../src/sim/aircraft/spad13.js';
import { DT, Flight } from '../src/sim/game.js';
import { FT } from '../src/sim/world.js';
import { Report } from '../jsbsim/tests/lib/harness.js';
import { contactPoints, depth } from '../models/measure.mjs';
import { readGlb, worldMatrices, verticesUnder, poseOf } from '../models/glb.mjs';
import { bytesOf, moduleWith } from './checkride/files.js';
import { landing as flyLanding, watch } from './checkride/landing.js';
import * as P from './checkride/simple-pilot.js';

const A = SPAD13;
const DEG = 180 / Math.PI, M_PER_FT = 0.3048, SKID = 'tail skid wheel';
const show = (digits) => (x) => (x === null || x === undefined ? 'never' : x.toFixed(digits));
const f0 = show(0), f1 = show(1), f2 = show(2);
const least = (rows, f) => Math.min(...rows.map(f)), most = (rows, f) => Math.max(...rows.map(f)), mean = (rows, f) => rows.reduce((sum, r) => sum + f(r), 0) / rows.length;
const file = bytesOf(A, A.files[0]).toString();
const declared = (name) => Number(file.match(new RegExp(`<property value="([^"]+)"> ${name} </property>`))[1]);
/** The file's contact points, in its order: feet forward, right and down from the centre of gravity. */
const POINTS = [...file.matchAll(/<contact type="(BOGEY|STRUCTURE)" name="([A-Z_]+)">\s*<location unit="IN">\s*<x> (\S+) <\/x>\s*<y> (\S+) <\/y>\s*<z> (\S+) <\/z>([^]*?)<\/contact>/g)]
  .map(([, type, name, x, y, z, rest], k) => ({ type, name, reads: A.contacts[k], at: [-Number(x) / 12, Number(y) / 12, -Number(z) / 12], rolling: Number(rest.match(/<rolling_friction> (\S+) </)?.[1]), steer: Number(rest.match(/<max_steer unit="DEG"> (\S+) </)?.[1] ?? 0) }));
const point = (reads) => POINTS.find((p) => p.reads === reads);
/** The model, as models/measure.mjs reads it: its skid's foot and its tyres' feet, its propeller, and the points of it that reach the ground first. */
const glb = readGlb(new URL('../models/spad13.glb', import.meta.url).pathname), MODEL = contactPoints(glb);
/** The model's own standing angle, degrees: the line from its skid's foot to the foot of its tyres. */
const MODEL_DEG = Math.atan2(MODEL.wheels.left[2] - MODEL.wheels.tail[2], MODEL.wheels.left[0] - MODEL.wheels.tail[0]) * DEG;
/** The stall in the fuselage's angle of attack, degrees, which the state has. */
const STALL_DEG = A.buffet.fullDeg - A.buffet.setDeg;

const report = new Report('checkride-spad13-ground');
test.after(() => report.save());
const say = (line) => report.line(`  ${line}`);

let loaded = null;
const module = () => (loaded ??= moduleWith(A, 'weh'));

/**
 * A flight from the numbers, full throttle: before every step `pilot(r)` sees it and gives the controls it moves
 * (the rest are left neutral), or false to stop. Each row is what the pilot saw before the step, with whether the
 * skid is down, and the skid's steering angle and the rudder's after it; the touches reported come with them.
 */
function roll(m, pilot, { seconds = 60, start = {} } = {}) {
  const flight = Flight.start(m, A, start), from = flight.where(), heading0 = P.seen(flight).heading, rows = [], touches = [];
  for (let k = 0; k < Math.round(seconds / DT); k++) {
    const r = Object.assign(watch(flight, from, heading0), { angle: P.stallAngle(flight) });
    r.skidDown = r.touching.includes(SKID);
    const c = pilot(r);
    if (c === false) break;
    flight.fly({ throttle: 1, pitch: 0, roll: 0, rudder: 0, ...c });
    assert.equal(flight.step(1), 0, 'JSBSim stepped');
    touches.push(...flight.rules.takeEvents().filter((e) => e.type === 'touch'));
    assert.equal(flight.ended, null, 'the flight goes on');
    Object.assign(r, { skid: flight.value('fcs/steer-pos-deg'), rudder: flight.value('fcs/rudder-pos-rad') * DEG, throttle: flight.controls.throttle });
    rows.push(r);
  }
  flight.dispose();
  return { rows, touches };
}
const touched = (rows) => [...new Set(rows.flatMap((r) => r.touching.filter((name) => !/wheel/.test(name))))];
/** The hand that goes after a nose angle and eases as it comes (simple-pilot.js, easedFrom's). */
const eased = (deg, r) => P.clamp(0.25 * (deg - r.pitch) - 0.06 * r.pitchRate, -1, 1);

/**
 * The bank, degrees, that puts a point of the file on the ground with the airplane on that side's tyre and its
 * nose `pitchDeg` up: where the point is as far below the centre of gravity as the model's tyre's foot is.
 */
function bankFor(p, pitchDeg) {
  const tyre = MODEL.wheels.right, at = [p.at[0], Math.abs(p.at[1]), p.at[2]], gap = (deg) => depth(at, pitchDeg / DEG, deg / DEG) - depth(tyre, pitchDeg / DEG, deg / DEG);
  let lo = 0, hi = 89;
  for (let k = 0; k < 50; k++) { const mid = (lo + hi) / 2; if (gap(mid) < 0) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
/** The nose-down angle, degrees, that puts the foot of the propeller's disc on the ground with the airplane on its two tyres. */
const strikeDeg = () => { const foot = point('propeller').at, tyre = MODEL.wheels.right; return Math.atan2(tyre[2] - foot[2], foot[0] - tyre[0]) * DEG; };

// ---- the file's points ----

test('spad13 ground: the file\'s skid, wheels and airframe points are the owner\'s model\'s; the skid is first, steers and drags; no wheel has a brake; the copilot\'s feet are a taildragger\'s', () => {
  assert.deepEqual(POINTS.map((p) => p.name), ['TAIL_SKID', 'LEFT_MAIN_WHEEL', 'RIGHT_MAIN_WHEEL', 'PROPELLER', 'NOSE', 'BELLY', 'LEFT_WINGTIP', 'RIGHT_WINGTIP', 'LEFT_UPPER_WINGTIP', 'RIGHT_UPPER_WINGTIP', 'UPPER_WING_TOP', 'RUDDER_TOP'], 'the file\'s contact points, in order');
  assert.deepEqual(A.contacts, [SKID, 'left main wheel', 'right main wheel', 'propeller', 'nose', 'belly', 'left wingtip', 'right wingtip', 'left upper wingtip', 'right upper wingtip', 'top of the upper wing', 'top of the rudder'], 'and the settings\' names for them');
  const inches = (a, b) => 12 * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), onCentreline = (q) => (Math.abs(q[1]) < 0.2 ? [q[0], 0, q[2]] : q);
  // The skid and the wheels: fore and aft and sideways the model's; in height longer than the model's by what JSBSim presses each in standing (the model test holds the tyres to the ground standing).
  for (const [reads, name] of [[SKID, 'tail'], ['left main wheel', 'left'], ['right main wheel', 'right']]) {
    const p = point(reads), model = MODEL.wheels[name];
    assert.ok(Math.abs(p.at[0] - model[0]) * 12 <= 1 && Math.abs(p.at[1] - model[1]) * 12 <= 1, `${reads}: where the model has it, fore and aft and sideways`);
    assert.ok(p.at[2] > model[2] && (p.at[2] - model[2]) * 12 < 2, `${reads}: its leg is longer than the model draws it by what it gives under the weight, under 2 in (${(p.at[2] - model[2]) * 12})`);
  }
  // The lower wingtips are points models/measure.mjs prints as first to touch; the foot of the propeller's disc is under its hub.
  for (const reads of ['left wingtip', 'right wingtip']) {
    const off = Math.min(...MODEL.airframe.map((q) => inches(point(reads).at, q)));
    assert.ok(off <= 1, `${reads} is ${off} in from a point of the model that reaches the ground first`);
  }
  const [hub] = MODEL.propellers, foot = point('propeller').at;
  assert.ok(Math.abs(foot[0] - hub.at[0]) < 0.02 && foot[1] === 0 && Math.abs(foot[2] - hub.at[2] - hub.blades / 2) < 0.02, 'the propeller\'s point is the foot of the circle its tips turn in');
  // The rest are points of the model's own skin.
  const up = worldMatrices(glb.json, poseOf(glb, {})), skin = glb.json.scenes[glb.json.scene ?? 0].nodes.flatMap((root) => verticesUnder(glb, root, up)).map(([x, y, z]) => [-z / M_PER_FT, x / M_PER_FT, -y / M_PER_FT]);
  for (const p of POINTS.filter((q) => q.type === 'STRUCTURE' && q.reads !== 'propeller')) {
    const off = Math.min(...skin.map((q) => inches(p.at, onCentreline(q))));
    assert.ok(off <= 1, `${p.reads} is ${off} in from a point of the model's skin`);
  }
  for (const name of ['wingtip', 'upper wingtip']) {
    const l = point(`left ${name}`).at, r = point(`right ${name}`).at;
    assert.deepEqual([l[0], -l[1], l[2]], r, `${name}: the same either side`);
  }
  for (const reads of ['propeller', 'nose', 'belly', 'top of the upper wing', 'top of the rudder']) assert.equal(point(reads).at[1], 0, `${reads} is on the centreline`);
  // The skid: first, the only one that steers, a tail's way, and the only one that drags. No brakes.
  assert.deepEqual(POINTS.slice(0, 3).map((p) => [p.type, p.steer, p.rolling]), [['BOGEY', -20, 0.5], ['BOGEY', 0, 0.02], ['BOGEY', 0, 0.02]], 'the skid steers 20 degrees, a tail\'s way, and drags with half of the weight on it; the wheels roll');
  assert.equal(file.replace(/<!--[^]*?-->/g, '').match(/<brake_group> (\w+) <\/brake_group>/g).join(), Array(3).fill('<brake_group> NONE </brake_group>').join(), 'no wheel has a brake');
  assert.deepEqual(['simple/steer-fade-kt', 'simple/tail-power', 'simple/brakes-hold'].map(declared), [12, 0.6, 0], 'the skid is down to half of the pedals at 12 knots; the tail\'s power; no brakes to hold');
  assert.deepEqual(A.assists.groundFeet, P51D.assists.groundFeet, 'a taildragger: the copilot steadies the swing while the pilot steers, as the P-51D\'s does');
  assert.equal(A.startsNoseUp, true, 'and a flight starts at its standing angle');
  const tip = bankFor(point('right wingtip'), 0), standing = bankFor(point('right wingtip'), A.standingPitchDeg);
  assert.ok(strikeDeg() > 10, 'level on its wheels the propeller is well clear');
  report.line(`spad13 ground: ${POINTS.length} contact points: the skid, two wheels and ${POINTS.length - 3} points of the airframe, the model's. The model stands ${f2(MODEL_DEG)} degrees nose up (the settings: ${A.standingPitchDeg}), so its wing is at ${f1(A.standingPitchDeg + A.buffet.setDeg)} degrees there, past its ${f1(A.buffet.fullDeg)} degree stall angle. On its wheels the file's points give: a lower wingtip on the runway at ${f1(tip)} degrees of bank with the tail up and level, ${f1(standing)} three-point; the propeller ${f1(12 * (MODEL.wheels.right[2] - point('propeller').at[2]))} in above the runway level, which the nose ${f1(strikeDeg())} degrees down about the wheels would close`);
});

// ---- standing ----

test('spad13 ground: "Parked at idle for 30 s it moves under 1 ft, standing within 0.5° of the model\'s angle, the model\'s tyres and skid within an inch of the runway."', async () => {
  const flight = Flight.start(await module(), A), from = flight.where();
  flight.fly({ throttle: 0 });
  for (let k = 0; k < Math.round(30 / DT); k++) assert.equal(flight.step(1), 0, 'JSBSim stepped');
  const at = flight.where(), movedFt = Math.hypot(at.north - from.north, at.east - from.east) / FT, r = P.seen(flight), heightFt = flight.get('position/h-agl-ft'), pitch = flight.get('attitude/theta-rad');
  const above = Object.entries(MODEL.wheels).map(([name, p]) => [name, 12 * (heightFt - depth(p, pitch, 0))]);
  const given = [0, 1, 2].map((k) => flight.get(`gear/unit[${k}]/compression-ft`) * 12), thrust = flight.get('propulsion/engine[0]/thrust-lbs'), skidLb = given[0] / 12 * Number(file.match(/name="TAIL_SKID">[^]*?<spring_coeff unit="LBS\/FT"> (\S+) </)[1]);
  flight.dispose();
  report.line(`spad13 ground: parked at idle for 30 s, no brakes: it moves ${f2(movedFt)} ft (the line: under 1); it stands ${f2(pitch * DEG)} degrees nose up, the model ${f2(MODEL_DEG)} (the line: within 0.5), its centre of gravity ${f2(heightFt)} ft up; the model's feet stand ${above.map(([name, inchesUp]) => `${name} ${f2(inchesUp)} in`).join(', ')} above the runway (the line: within an inch); the legs have given ${given.map(f1).join(', ')} in; ${f0(skidLb)} lb of its 1,852 on the skid, whose drag holds ${f0(skidLb * point(SKID).rolling)} lb against the idle's ${f0(thrust)}`);
  assert.deepEqual(r.touching, A.contacts.slice(0, 3), 'on its skid and its two wheels, and nothing else');
  assert.ok(movedFt < 1, `it moves ${movedFt} ft`);
  assert.ok(Math.abs(pitch * DEG - MODEL_DEG) <= 0.5, `it stands ${pitch * DEG} degrees nose up; the model ${MODEL_DEG}`);
  assert.ok(Math.abs(pitch * DEG - A.standingPitchDeg) < 0.05 && Math.abs(heightFt - A.standingFt) < 0.01, 'where its settings say');
  for (const [name, inchesUp] of above) assert.ok(Math.abs(inchesUp) <= 1, `the model's ${name} foot is ${inchesUp} in above the runway`);
});

// ---- the takeoff ----

/** A takeoff: `stick(r)` the pitch stick, until a second after nothing touches (or to `seconds`). */
function takeoff(m, stick, { seconds = 45, start } = {}) {
  let clear = 0;
  const { rows, touches } = roll(m, (r) => { clear = r.touching.length ? 0 : clear + 1; return clear > 1 / DT ? false : { pitch: stick(r), roll: r.onWheels ? 0 : P.wingsLevel(r) }; }, { seconds, start });
  const offAt = clear > 1 / DT ? rows.length - clear : -1, onRoll = offAt < 0 ? rows : rows.slice(0, offAt), off = offAt < 0 ? null : rows[offAt], moving = onRoll.filter((r) => r.kt > 20);
  return { rows, touches, off, tailUp: onRoll.find((r) => r.kt > 10 && !r.skidDown) ?? null, rollFt: off ? Math.hypot(off.north, off.east) : null, seconds: off ? off.t - rows[0].t : null, heading: most(onRoll, (r) => Math.abs(r.off)),
    lowestNose: least(moving, (r) => r.pitch), mostBank: most(onRoll, (r) => Math.abs(r.bank)), touched: touched(rows), end: rows.at(-1), took: seconds };
}
const tell = (t) => `the skid lifts at ${f1(t.tailUp?.kt)} kt; ${t.off ? `it flies off at ${f1(t.off.kt)} kt after ${f0(t.rollFt)} ft and ${f1(t.seconds)} s, the nose ${f1(t.off.pitch)} degrees up and the wing at ${f1(t.off.alpha)} of ${f1(t.off.angle)} degrees` : `it does not fly off in ${t.took} s (${f0(t.end.kt)} kt then)`}; the heading within ${f2(t.heading)} degrees; the lowest the nose went on the roll ${f1(t.lowestNose)} degrees; banked ${f2(t.mostBank)} at the most; touched besides its wheels and skid: ${t.touched.join(', ') || 'nothing'}`;
/** The line's hand: full forward tilt until the skid is off the runway, the nose then held 3 degrees up, and from 45 knots eased to 8. */
const tailRaised = (r) => (r.onWheels && r.skidDown ? -1 : eased(r.kt >= 45 ? 8 : 3, r));

test('spad13 ground: "Full throttle, tail raised and eased off: flying by 65 knots, straight within 1° with the slider untouched, nothing but wheels touching. Phone never touched, and full back tilt held: reported. The whole-knot speed it lifts off at with a little back tilt is its card\'s takeoff speed."', async () => {
  const m = await module(), t = takeoff(m, tailRaised);
  report.line(`spad13 ground: the takeoff, full throttle, full forward tilt until the skid lifts, the nose held 3 degrees up, then eased to 8 from 45 kt: ${tell(t)} (the lines: flying by 65 kt, within 1 degree, nothing but wheels)`);
  assert.ok(t.tailUp && t.tailUp.kt < 45, `the tail is raised (the skid lifts at ${t.tailUp?.kt} kt)`);
  assert.ok(t.off && t.off.kt <= 65, `flying by 65 knots (${t.off?.kt})`);
  assert.ok(t.off.alpha < t.off.angle && t.end.alpha < t.end.angle && t.end.fpm > 0, 'not stalled, and climbing a second later');
  assert.ok(t.heading <= 1, `straight within 1 degree (${t.heading})`);
  assert.deepEqual(t.touched, [], 'nothing but wheels touching');
  // Reported.
  const never = takeoff(m, () => 0), back = takeoff(m, () => 1), card = takeoff(m, (r) => (r.kt > 50 ? 1 / 3 : 0));
  say(`reported, the phone never touched: ${tell(never)}`);
  say(`reported, full back tilt held from the start: ${tell(back)} (three-point its wing is past its stall angle: it leaves the runway mushing)`);
  say(`the card's takeoff speed: the phone level to 50 kt, then a third of back tilt: ${tell(card)}. To the nearest knot: ${f0(card.off?.kt)} kt`);
  for (const other of [never, back, card]) assert.ok(other.off && other.heading <= 1 && other.touched.length === 0, 'each flies off, straight, on nothing but its wheels and skid');
});

test('spad13 ground: "Full forward tilt on the roll: a propeller strike is a scrape, reported."', async () => {
  const t = takeoff(await module(), () => -1, { seconds: 30, start: { crashOverride: false } }), scrapes = t.touches.filter((e) => !/wheel/.test(e.point));
  report.line(`spad13 ground, reported: full forward tilt held from the start at full throttle for ${t.took} s, crash override off: ${tell(t)}; it ends at ${f0(t.end.kt)} kt on its two wheels. The propeller ${t.touched.includes('propeller') ? `touches: ${scrapes.map((e) => `closing at ${f0(e.closingFpm)} ft/min`).join(', ')}: a scrape` : `never touches: it would with the nose ${f1(strikeDeg())} degrees down, and the tail's power takes it to ${f1(-t.lowestNose)}`}`);
  assert.ok(scrapes.every((e) => !e.hard), 'no touch is a hard impact, and the flight goes on');
});

// ---- the landing ----

const landing = (m, options) => flyLanding(m, A, { knots: 65, brake: false, ...options });
const tellLanding = (l) => `it touches at ${f1(l.down.kt)} kt on its ${l.down.touching.join(' and ')}, the nose ${f1(l.down.pitch)} degrees up, sinking ${f0(l.touchdowns[0]?.sinkFpm)} ft/min; the skid comes down at ${f1(l.onRunway.find((r) => r.touching.includes(SKID))?.kt)} kt; stopped ${f0(l.ft)} ft and ${f1(l.seconds)} s on, ${l.stopped.touching.includes(SKID) ? 'on its skid' : 'THE SKID UP'}; the heading within ${f2(l.heading)} degrees; the nose ${f1(least(l.onRunway, (r) => r.pitch))} degrees at its lowest; its wheels ${f1(most(l.onRunway, (r) => r.agl - A.standingFt))} ft up again at the most; touched besides its wheels and skid: ${touched(l.rows).join(', ') || 'nothing'}`;

test('spad13 ground: "Off a 65 knot final, wheels first: it stops on its skid, straight within 2°, never on its nose, within 1,900 ft, so it fits all 27 runways from a touch 1,000 ft in. Landed tail high: no nose-over."', async () => {
  const m = await module(), l = landing(m);
  report.line(`spad13 ground: the landing off a final at ${f1(mean(l.final, (r) => r.kt))} kt sinking ${f0(-mean(l.final, (r) => r.fpm))} ft/min, idle from 50 ft up, then the phone level and no brakes: ${tellLanding(l)} (the lines: wheels first, on its skid, within 2 degrees, never on its nose, within 1,900 ft)`);
  assert.equal(l.ended, null, 'the flight goes on');
  assert.ok(Math.abs(mean(l.final, (r) => r.kt) - 65) < 1, 'off a 65 knot final');
  assert.deepEqual(l.down.touching, ['left main wheel', 'right main wheel'], 'wheels first');
  assert.ok(l.touchdowns.every((e) => !e.hard), 'no hard arrival');
  assert.ok(l.stopped && l.stopped.touching.includes(SKID), 'it stops on its skid');
  assert.ok(l.heading <= 2, `straight within 2 degrees (${l.heading})`);
  assert.deepEqual(touched(l.rows), [], 'never on its nose: nothing but its wheels and skid touches');
  assert.ok(least(l.onRunway, (r) => r.pitch) >= 0, 'and the nose is never below level');
  assert.ok(l.ft <= 1900, `within 1,900 ft (${l.ft})`);
  // Tail high.
  const high = landing(m, { flareFt: 15, flareDeg: -4, after: () => ({ pitch: -1 }) });
  report.line(`spad13 ground: landed tail high (the nose 4 degrees lower from 15 ft up), then idle and full forward tilt held to the stop: ${tellLanding(high)} (the line: no nose-over; the propeller is on the runway at ${f1(strikeDeg())} degrees down)`);
  assert.equal(high.ended, null, 'the flight goes on');
  assert.ok(high.down.pitch < 2.5 && high.down.kt > 60, 'it arrives fast and nearly level');
  assert.ok(high.stopped, 'it stops');
  assert.deepEqual(touched(high.rows), [], 'no nose-over: nothing but its wheels and skid touches');
  assert.ok(least(high.onRunway, (r) => r.pitch) >= -10, `the nose never more than 10 degrees down (${least(high.onRunway, (r) => r.pitch)})`);
  // Reported: back tilt held after the touch, which puts the skid down; and the nose held high in the flare.
  say(`reported, the same landing with full back tilt held from the touch: ${tellLanding(landing(m, { after: () => ({ pitch: 1 }) }))}`);
  say(`reported, the nose held 9 degrees above level flight's from 20 ft up (as near three-point as this hand gets: its wing stalls ${f1(A.standingPitchDeg - STALL_DEG)} degrees short of its standing angle): ${tellLanding(landing(m, { flareFt: 20, flareDeg: 9 }))}`);
});

// ---- the taxi ----

/** A taxi at 10 knots over the ground for two minutes, `stick` held in pitch, the slider at `slider` from 20 s on. */
function taxi(m, stick, slider) {
  let power = 0.1, t0 = null;
  const box = { w: Infinity, e: -Infinity, s: Infinity, n: -Infinity };
  const { rows } = roll(m, (r) => {
    t0 ??= r.t;
    const t = r.t - t0;
    power = P.clamp(power + 0.02 * DT * (10 - r.groundKt), 0, 0.8);
    if (t > 60) { box.w = Math.min(box.w, r.east); box.e = Math.max(box.e, r.east); box.s = Math.min(box.s, r.north); box.n = Math.max(box.n, r.north); }
    return { throttle: P.clamp(power + 0.05 * (10 - r.groundKt), 0, 0.9), pitch: stick, rudder: t > 20 ? slider : 0 };
  }, { seconds: 120 });
  const last = rows.slice(-Math.round(60 / DT));
  return { rows, last, circle: ((box.e - box.w) + (box.n - box.s)) / 2, end: rows.at(-1) };
}

test('spad13 ground: "A taxi at 10 knots takes less than half throttle with forward tilt held; the slider full over turns it with every wheel down and no wingtip touching."', async () => {
  const m = await module(), straight = taxi(m, -1, 0);
  report.line(`spad13 ground: a taxi with full forward tilt held: ${f1(least(straight.last, (r) => r.groundKt))} to ${f1(most(straight.last, (r) => r.groundKt))} kt over the ground on ${f0(100 * most(straight.last, (r) => r.throttle))}% of the throttle (the line: at 10 knots, less than half); the heading within ${f2(most(straight.rows, (r) => Math.abs(r.off)))} degrees; with the phone level it takes ${f0(100 * most(taxi(m, 0, 0).last, (r) => r.throttle))}%: with no slipstream the tilt lightens nothing at a taxi`);
  assert.ok(least(straight.last, (r) => r.groundKt) > 9 && most(straight.last, (r) => r.groundKt) < 11, 'at 10 knots');
  assert.ok(most(straight.last, (r) => r.throttle) < 0.5, `less than half throttle (${most(straight.last, (r) => r.throttle)})`);
  for (const [name, slider] of [['right', 1], ['left', -1]]) {
    const t = taxi(m, -1, slider);
    report.line(`spad13 ground: the same taxi, the slider full ${name}: a circle ${f0(t.circle)} ft across at ${f1(least(t.last, (r) => r.groundKt))} to ${f1(most(t.last, (r) => r.groundKt))} kt on ${f0(100 * most(t.last, (r) => r.throttle))}% of the throttle; the skid ${f1(Math.abs(t.end.skid))} degrees over, the rudder ${f1(Math.abs(t.end.rudder))}; on ${least(t.rows, (r) => r.wheels)} wheels at the least, banked ${f2(most(t.rows, (r) => Math.abs(r.bank)))} degrees at the most; touched: ${touched(t.rows).join(', ') || 'nothing'}`);
    assert.ok(least(t.last, (r) => r.groundKt) > 9 && most(t.last, (r) => r.groundKt) < 11, 'at 10 knots');
    assert.equal(least(t.rows, (r) => r.wheels), 3, 'every wheel down');
    assert.deepEqual(touched(t.rows), [], 'no wingtip touching');
    assert.ok(Math.sign(t.end.swing) === slider && t.circle > 10 && t.circle < 400, `it goes round the way the slider says (a circle ${t.circle} ft across)`);
  }
});

// ---- the slider ----

/** The takeoff roll at full throttle, `stick(r)` in pitch; from `kt` the slider at `slider` for 2 s, then let go for 6 more. */
function slide(m, kt, slider, { stick = () => 0, start } = {}) {
  let began = null;
  const { rows } = roll(m, (r) => {
    if (began === null && r.kt >= kt) began = r.t;
    if (began !== null && r.t > began + 8) return false;
    return { pitch: r.onWheels ? stick(r) : eased(8, r), roll: r.onWheels ? 0 : P.wingsLevel(r), rudder: began !== null && r.t < began + 2 - 1e-9 ? slider : 0 };
  }, { start });
  const sign = Math.sign(slider), at = (s) => rows.find((r) => r.t >= began + s - 1e-9), from = at(0), go = at(2), since = rows.filter((r) => r.t >= from.t), onWheels = since.filter((r) => r.onWheels);
  return { from, go, end: rows.at(-1), round: sign * (go.off - from.off), inAll: sign * (rows.at(-1).off - from.off), mostBank: most(onWheels, (r) => Math.abs(r.bank)), fewest: least(since.filter((r) => r.t < go.t), (r) => r.wheels), touched: touched(since) };
}
const tellSlide = (s) => `${f1(s.round)} degrees round in the 2 s (to ${f0(s.go.kt)} kt), ${f1(s.inAll)} six seconds after letting go; banked ${f1(s.mostBank)} degrees at the most on its wheels; touched: ${s.touched.join(', ') || 'nothing'}`;

test('spad13 ground: "Slider full for 2 s at 40 knots: the nose comes round 3° to 15°."', async () => {
  const m = await module();
  for (const [name, slider] of [['right', 1], ['left', -1]]) {
    const s = slide(m, 40, slider);
    report.line(`spad13 ground: on the takeoff roll at ${f1(s.from.kt)} kt, ${s.from.skidDown ? 'three-point' : 'tail up'}, the phone level, the slider full ${name} for 2 s: ${tellSlide(s)} (the line: 3 to 15 degrees)`);
    assert.ok(Math.abs(s.from.kt - 40) < 1 && s.from.onWheels, 'at 40 knots, on its wheels');
    assert.ok(s.round >= 3 && s.round <= 15, `the nose comes round ${s.round} degrees`);
    assert.deepEqual(s.touched, [], 'nothing but wheels touches');
    assert.ok(Math.abs(s.inAll - s.round) < 5, 'let go, the copilot stops the swing');
  }
});

test('spad13 ground: the skid\'s steering is its own number: the slider full over for 2 s from 10 and from 15 knots on the takeoff roll keeps every wingtip off the runway; with the P-51D\'s 20 knots it rolls onto one: the test can tell. Reported, no pass or fail: the same push from 20 to 35 knots', async () => {
  const m = await module(), P51DS = [['simple/steer-fade-kt', 20]];
  assert.equal(Number(bytesOf(P51D, P51D.files[0]).toString().match(/<property value="([^"]+)"> simple\/steer-fade-kt <\/property>/)[1]), 20, 'the P-51D\'s number');
  for (const kt of [10, 15]) {
    const s = slide(m, kt, 1), was = slide(m, kt, 1, { start: { sets: P51DS } });
    report.line(`spad13 ground: the slider full right for 2 s from ${kt} kt on the takeoff roll, the phone level: ${tellSlide(s)}. With the skid down to half of the pedals at 20 kt, the P-51D's number: ${tellSlide(was)}`);
    assert.deepEqual(s.touched, [], `from ${kt} knots: no wingtip touches`);
    assert.ok(s.mostBank < 3, `and it stays on its wheels (banked ${s.mostBank})`);
    assert.ok(was.touched.some((name) => /wingtip/.test(name)), `with 20 knots it rolls onto a wingtip from ${kt}: the test can tell`);
  }
  report.line('spad13 ground, reported, no pass or fail: the slider for 2 s on the takeoff roll at full throttle, where the skid goes light and the rudder has little air:');
  for (const [hand, stick] of [['the phone level', () => 0], ['full back tilt held', () => 1]]) for (const slider of [1, 0.25]) for (const kt of [20, 25, 30, 35]) {
    const s = slide(m, kt, slider, { stick });
    say(`${hand}, the slider ${slider === 1 ? 'full' : 'half'} over from ${kt} kt (${s.from.skidDown ? 'three-point' : 'tail up'}): ${tellSlide(s)}`);
  }
});

// ---- banked ----

test('spad13 ground: "Banked on its wheels a wingtip touches first; the angle is reported."', async () => {
  const m = await module();
  for (const [name, tilt] of [['right', 1], ['left', -1]]) {
    const first = new Map();
    let done = null;
    const { rows, touches } = roll(m, (r) => {
      for (const reads of r.touching) if (!first.has(reads)) first.set(reads, r);
      if (done === null && r.touching.some((reads) => !/wheel/.test(reads))) done = r.t;
      return done !== null && r.t > done + 2 ? false : { roll: r.kt >= 50 ? tilt : 0 };
    }, { seconds: 60, start: { crashOverride: false } });
    const airframe = [...first].filter(([reads]) => !/wheel/.test(reads)), scrapes = touches.filter((e) => !/wheel/.test(e.point));
    report.line(`spad13 ground: the takeoff roll with full ${name} tilt held from 50 kt, crash override off: ${airframe.map(([reads, r]) => `the ${reads} is on the runway banked ${f1(Math.abs(r.bank))} degrees at ${f0(r.kt)} kt, the nose ${f1(r.pitch)} degrees up, on ${r.wheels} wheel${r.wheels === 1 ? '' : 's'} (the file's point gives ${f1(bankFor(point(reads), r.pitch))} there, ${f1(bankFor(point(reads), A.standingPitchDeg))} three-point)`).join('; ') || 'NOTHING touches'}; closing at ${scrapes.map((e) => `${f0(e.closingFpm)} ft/min`).join(', ')}: ${scrapes.some((e) => e.hard) ? 'A HARD IMPACT' : 'a scrape'}, and the flight goes on`);
    assert.deepEqual(airframe.map(([reads]) => reads), [`${name} wingtip`], 'what touches first: that side\'s lower wingtip, and nothing else');
    const [[reads, r]] = airframe;
    assert.ok(Math.abs(Math.abs(r.bank) - bankFor(point(reads), r.pitch)) <= 1.5, `at the angle the model's point gives (${Math.abs(r.bank)} against ${bankFor(point(reads), r.pitch)})`);
    assert.ok(Math.sign(r.bank) === tilt, 'banked the way the tilt says');
    assert.ok(scrapes.length > 0 && scrapes.every((e) => !e.hard), 'a scrape, not a crash');
    assert.deepEqual(touched(rows), [`${name} wingtip`], 'and nothing else touches: no propeller');
  }
});
