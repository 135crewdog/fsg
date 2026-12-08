// A test pilot who flies through a tilting phone: the roll task as a player meets it, with the tilt's dead zone,
// a reaction time and a hand that is not perfectly steady. New in FSG, feel round 1 of milestone 3 re-planned
// (docs/milestones/3-feel-round-1.md), where it was first flown as a throwaway on 0.0.24, on Wings' own code and
// on the NASA F-4C, to find why holding the wings level was "a constant balancing act". It is kept here,
// unchanged, as the measure a roll change must move (tests/f4c-feel.test.js).
//
// Like the pitch pilot of docs/milestones/3-feel-findings.md ("A pilot model (0.3 s reaction)"), it is a model:
// its rules are written down so that the same pilot flies every airplane, not because a person flies like this.
//   He sees the bank and the roll rate 0.3 s late.
//   He flies by roll rate: he wants the bank's error gone in a second, less what the roll rate is already doing
//   (0.3 s of it), and never more than 30 degrees a second. A standing error is taken out slowly on top.
//   He has learned the airplane: how fast it rolls at each tilt (`learnedRoll`, flown first), and where the dead
//   zone ends, so the tilt he means is the one that gives the roll rate he wants.
//   His hand follows what he means with a 0.15 s lag, and wanders: 1 degree rms of tilt, slowly (0.4 s), the same
//   wander for every airplane (a seeded sequence; three hands are flown and their results averaged).
//   The tilt becomes the stick as the app makes it: the dead zone and straight line of src/input/tilt.js, then
//   `sent`, the stick as the app sends it for that airplane (src/input/pilot.js, controlsFrom).
// The pitch stick and the throttle are flown by steady hands (tests/checkride/simple-pilot.js): the task is the roll.
//
// On final the same pilot flies the pitch task instead (`finalPilot`, `flyFinal`): the 3 degree path with the tilt,
// the power left where steady hands had it, the wings held level by steady hands. He sees the path's angle, how
// far he is off the line and the nose's rate 0.3 s late; he tilts a degree for each degree the path is off (and
// steepens or shallows the path he wants by 2 degrees for each 100 ft off the line, 2 degrees at most), less a
// tenth of a degree for each degree a second the nose is moving, on top of the tilt he is holding, which he
// corrects slowly. The same hand: the lag and the wander above.
//
// Hands through the tilt (milestone 4.5, docs/milestones/4.5.md, section 6, "How the lines are flown"; pull request
// 11): the checkride's steady pilots, with their stick sent as a thumb sends it. The stick he wants becomes a lean
// of the phone (25 degrees is all of it), and the tilt's 2 degree dead zone is taken out before it is sent
// (`throughTheTilt`). A pilot model that sends the stick straight cannot see the copilot stop at the dead zone.
// `nosePilot` is the checkride's pilot who holds a pitch angle (the loops of simple-pilot.js, slowDown and onFinal).
import { DT } from '../../src/sim/game.js';
import { MAPPING, shape } from '../../src/input/tilt.js';
import { clamp, fly, inTheAir, levelPilot, seen, wingsLevel } from './simple-pilot.js';

const DEG = 180 / Math.PI;

/** The pilot's own numbers. */
export const PILOT = { reactionSeconds: 0.3, handLagSeconds: 0.15, errorGoneInSeconds: 1, leadSeconds: 0.3, mostRateDps: 30, handRmsDeg: 1, handSlowSeconds: 0.4, hands: [1007, 2007, 3007] };

/** The roll stick held at a tilt (degrees, right positive): the phone's own mapping. */
export const rollStickHeld = (tiltDeg) => shape(tiltDeg, MAPPING.rollDeadband, MAPPING.rollFull);

/** A seeded source of normal numbers (mulberry32, Box-Muller): the same hand every time. */
function normals(seed) {
  let s = seed >>> 0;
  const u = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return () => Math.sqrt(-2 * Math.log(u() + 1e-12)) * Math.cos(2 * Math.PI * u());
}
/** A hand's wander, degrees of tilt: `rms` in size, changing over about `slow` seconds. One call a physics step. */
export function wander(rms, slow, seed) {
  const g = normals(seed);
  let n = 0;
  return () => { n += -n * DT / slow + rms * Math.sqrt(2 * DT / slow) * g(); return n; };
}

/** A throttle that holds a speed: steady hands. */
function speedHold(knots, throttle) {
  let power = throttle;
  return (r) => { power = clamp(power + 0.02 * DT * (knots - r.kt), 0, 1); return clamp(power + 0.05 * (knots - r.kt), 0, 1); };
}

/**
 * A tilt held, then let go: from level flight at a speed (3,000 ft), the phone turned `tiltDeg` for `hold`
 * seconds with the pitch stick where it was, then level again for 4 s. Returns the roll stick sent, the steady
 * roll rate (the mean over the last half second of the hold), the time to 63% of it, the time the roll takes to
 * die to a tenth after letting go, and the coast: how much further the bank goes in the 3 s after.
 */
export function rollForTilt(module, aircraft, { knots, tiltDeg, sent, heightFt = 3000, hold = 2.5 }) {
  const flight = inTheAir(module, aircraft, heightFt, knots), stick = sent(rollStickHeld(tiltDeg)), power = flight.trimmed.throttle;
  const level = levelPilot(heightFt, flight.trimmed.pitch);
  fly(flight, 2, (r) => ({ throttle: power, pitch: level(r), roll: 0 }));
  const pitch = flight.controls.pitch, t0 = seen(flight).t;
  const on = fly(flight, hold, () => ({ throttle: power, pitch, roll: stick }));
  const last = on.filter((r) => r.t - t0 > hold - 0.5), steady = last.reduce((sum, r) => sum + r.rollRate, 0) / last.length, let_go = on.at(-1);
  const off = fly(flight, 4, () => ({ throttle: power, pitch, roll: 0 }));
  flight.dispose();
  const after = (s) => off.find((r) => r.t >= let_go.t + s - 1e-9) ?? off.at(-1);
  return {
    stick, steady, rateAtLettingGo: let_go.rollRate,
    to63: (on.find((r) => r.rollRate >= 0.63 * steady)?.t ?? NaN) - t0,
    stopped: (off.find((r) => Math.abs(r.rollRate) <= 0.1 * Math.abs(let_go.rollRate))?.t ?? NaN) - let_go.t,
    coast: ((after(3).bank - let_go.bank + 540) % 360) - 180,
  };
}

/**
 * What the pilot has learned of an airplane at a speed: the roll rate each tilt gives, flown. `past(rate)` is the
 * tilt beyond the dead zone that gives a roll rate (straight lines between the tilts flown; full tilt beyond them).
 */
export function learnedRoll(module, aircraft, knots, sent) {
  const deadband = MAPPING.rollDeadband;
  const curve = [[deadband, 0], ...[2, 2.5, 3.5, 5, 7.5, 10, 15, 20, 30].map((tiltDeg) => [tiltDeg, rollForTilt(module, aircraft, { knots, tiltDeg, sent, hold: tiltDeg >= 15 ? 1.5 : 2.5 }).steady])];
  const past = (rate) => {
    const a = Math.abs(rate);
    for (let i = 1; i < curve.length; i++) if (a <= curve[i][1]) return Math.sign(rate) * (curve[i - 1][0] + (curve[i][0] - curve[i - 1][0]) * (a - curve[i - 1][1]) / (curve[i][1] - curve[i - 1][1]) - deadband);
    return Math.sign(rate) * (MAPPING.rollFull - deadband);
  };
  return { curve, past, deadband };
}

/** The roll pilot: returns pilot(r) giving the roll stick to send; `pilot.tilt` is the phone's tilt, degrees. */
export function rollPilot({ learned, bank, sent, seed, handRmsDeg = PILOT.handRmsDeg }) {
  const history = [], noise = wander(handRmsDeg, PILOT.handSlowSeconds, seed), late = Math.round(PILOT.reactionSeconds / DT);
  let tilt = 0, slow = 0;
  const pilot = (r) => {
    history.push({ bank: r.bank, rollRate: r.rollRate });
    const saw = history[Math.max(0, history.length - 1 - late)];
    const error = ((bank - saw.bank + 540) % 360) - 180;
    const rate = clamp((error - PILOT.leadSeconds * saw.rollRate) / PILOT.errorGoneInSeconds, -PILOT.mostRateDps, PILOT.mostRateDps);
    slow = clamp(slow + (error / (4 * PILOT.errorGoneInSeconds)) * DT, -10, 10);
    let meant = learned.past(rate + slow);
    if (Math.abs(rate + slow) > 0.3) meant += Math.sign(meant) * learned.deadband;
    tilt += (clamp(meant, -MAPPING.rollFull, MAPPING.rollFull) - tilt) * Math.min(1, DT / PILOT.handLagSeconds);
    pilot.tilt = tilt + noise();
    return sent(rollStickHeld(pilot.tilt));
  };
  pilot.tilt = 0;
  return pilot;
}

/**
 * The task: hold a bank for 30 s. From level flight at a speed (3,000 ft). For wings level (`bank` 0) steady
 * hands first upset it to 8 degrees of bank over 4 s; for a banked turn the pilot rolls into it himself from
 * level. Then the pilot has it for 38 s, and the last 30 are scored: the first 8 are the capture. Steady hands
 * hold the height with the pitch stick and the speed with the throttle throughout. Returns the bank's rms error
 * over those 30 s, its range, how many times it swung (a reversal of more than a degree), and the most it
 * overshot on the way in.
 */
export function holdBank(module, aircraft, { knots, bank, sent, seed, learned, heightFt = 3000, handRmsDeg = PILOT.handRmsDeg }) {
  const flight = inTheAir(module, aircraft, heightFt, knots), level = levelPilot(heightFt, flight.trimmed.pitch), power = speedHold(knots, flight.trimmed.throttle);
  if (bank === 0) fly(flight, 4, (r, t) => ({ throttle: power(r), pitch: level(r), roll: clamp(0.03 * (Math.min(8, t * 8) - r.bank) - 0.008 * r.rollRate, -1, 1) }));
  else fly(flight, 2, (r) => ({ throttle: power(r), pitch: level(r), roll: 0 }));
  const t0 = seen(flight).t, pilot = rollPilot({ learned, bank, sent, seed, handRmsDeg });
  const rows = fly(flight, 38, (r) => ({ throttle: power(r), pitch: level(r), roll: pilot(r) }));
  flight.dispose();
  const off = rows.filter((r) => r.t >= t0 + 8).map((r) => ((r.bank - bank + 540) % 360) - 180);
  let swings = 0, turnedAt = off[0], way = 0;
  for (const e of off) {
    if (way >= 0 && e < turnedAt - 1) { if (way > 0) swings++; way = -1; turnedAt = e; } else if (way <= 0 && e > turnedAt + 1) { if (way < 0) swings++; way = 1; turnedAt = e; }
    if ((way > 0 && e > turnedAt) || (way < 0 && e < turnedAt)) turnedAt = e;
  }
  const height = rows.filter((r) => r.t >= t0 + 8).map((r) => r.ft - heightFt);
  return {
    rms: Math.sqrt(off.reduce((sum, e) => sum + e * e, 0) / off.length), low: Math.min(...off), high: Math.max(...off), swings,
    overshoot: bank ? Math.max(...rows.map((r) => r.bank)) - bank : -Math.min(...rows.map((r) => r.bank)),
    heightLow: Math.min(...height), heightHigh: Math.max(...height),
  };
}

/** The task flown by each of the pilot's three hands, and their mean. */
export function holdBankByHands(module, aircraft, options) {
  const learned = learnedRoll(module, aircraft, options.knots, options.sent);
  const hands = PILOT.hands.map((seed) => holdBank(module, aircraft, { ...options, seed, learned }));
  const mean = (key) => hands.reduce((sum, h) => sum + h[key], 0) / hands.length;
  return { hands, learned, rms: mean('rms'), low: mean('low'), high: mean('high'), swings: mean('swings'), overshoot: mean('overshoot') };
}

// ---- final ----

/** The pitch stick held at a tilt (degrees, back positive), and the tilt that holds a pitch stick: the phone's own mapping. */
export const pitchStickHeld = (tiltDeg) => shape(tiltDeg, MAPPING.pitchDeadband, MAPPING.pitchFull);
export const tiltForPitchStick = (stick) => Math.sign(stick) * (MAPPING.pitchDeadband + Math.abs(stick) * (MAPPING.pitchFull - MAPPING.pitchDeadband));

/** The flight path's angle, degrees, down negative. */
export const pathOf = (flight, r) => Math.atan2(r.fpm / 60, flight.value('velocities/vg-fps')) * DEG;

/**
 * Steady hands on a path (degrees: -3 a final, 0 level) at a speed, with the gear and flaps as asked: the stick
 * for the path and the throttle for the speed (the loops of simple-pilot.js, onFinal), for `seconds`. Returns the
 * flight, still flying and settled, and the stick and throttle that hold it.
 */
export function settledOnPath(module, aircraft, { knots, slopeDeg = -3, gear = true, flaps = 1, heightFt = 5000, seconds = 50 }) {
  const flight = inTheAir(module, aircraft, heightFt, knots, { controls: { gear, flaps } });
  let trim = flight.trimmed.pitch, power = flight.trimmed.throttle, nose = seen(flight).pitch + slopeDeg;
  fly(flight, seconds, (r) => {
    const high = slopeDeg - pathOf(flight, r);
    nose = clamp(nose + 0.5 * DT * high, -15, 25);
    const off = nose + high - r.pitch;
    trim = clamp(trim + 0.03 * DT * off, -1, 1);
    power = clamp(power + 0.006 * DT * (knots - r.kt), 0, 1);
    return { throttle: clamp(power + 0.03 * (knots - r.kt), 0, 1), pitch: clamp(trim + 0.06 * off - 0.025 * r.pitchRate, -1, 1), roll: wingsLevel(r) };
  });
  return { flight, stick: flight.controls.pitch, throttle: flight.controls.throttle };
}

/** The pitch pilot on a path: returns pilot(r) giving the pitch stick; `pilot.tilt` is the phone's tilt and `pilot.high` how far above the line he is, ft. */
export function finalPilot({ flight, heldTiltDeg, slopeDeg = -3, seed, handRmsDeg = PILOT.handRmsDeg }) {
  const history = [], noise = wander(handRmsDeg, PILOT.handSlowSeconds, seed), late = Math.round(PILOT.reactionSeconds / DT);
  let hold = heldTiltDeg, tilt = heldTiltDeg, line = null;
  const pilot = (r) => {
    line ??= { ft: r.ft, along: 0 };
    line.along += flight.value('velocities/vg-fps') * DT;
    const high = r.ft - (line.ft + line.along * Math.tan(slopeDeg / DEG));
    history.push({ path: pathOf(flight, r), pitchRate: r.pitchRate, high });
    const saw = history[Math.max(0, history.length - 1 - late)];
    const error = slopeDeg - clamp(0.02 * saw.high, -2, 2) - saw.path;
    hold = clamp(hold + 0.3 * error * DT, -MAPPING.pitchFull, MAPPING.pitchFull);
    tilt += (clamp(hold + error - 0.1 * saw.pitchRate, -MAPPING.pitchFull, MAPPING.pitchFull) - tilt) * Math.min(1, DT / PILOT.handLagSeconds);
    pilot.tilt = tilt + noise();
    pilot.high = high;
    return pitchStickHeld(pilot.tilt);
  };
  return pilot;
}

/**
 * The task on final: gear and full flaps, a 3 degree path at a speed, set up by steady hands; then the pilot has
 * the pitch stick for 40 s with the power left where it was, and the last 35 are scored. Flown by each of three
 * hands; returns their mean: how far the path's angle is off (rms, degrees), how far off the line (rms, ft), and
 * the range of the speed and the angle of attack.
 */
export function flyFinal(module, aircraft, { knots = 150, slopeDeg = -3, handRmsDeg = PILOT.handRmsDeg }) {
  const hands = [77, 154, 231].map((seed) => {
    const { flight, stick, throttle } = settledOnPath(module, aircraft, { knots, slopeDeg }), heldTiltDeg = tiltForPitchStick(stick);
    const pilot = finalPilot({ flight, heldTiltDeg, slopeDeg, seed, handRmsDeg }), high = [], path = [], kt = [], alpha = [];
    fly(flight, 40, (r, t) => {
      const pitch = pilot(r);
      if (t > 5) { high.push(pilot.high); path.push(pathOf(flight, r) - slopeDeg); kt.push(r.kt); alpha.push(r.alpha); }
      return { throttle, pitch, roll: wingsLevel(r) };
    });
    flight.dispose();
    const rms = (list) => Math.sqrt(list.reduce((sum, x) => sum + x * x, 0) / list.length);
    return { heldTiltDeg, pathRms: rms(path), highRms: rms(high), slowest: Math.min(...kt), fastest: Math.max(...kt), alphaLow: Math.min(...alpha), alphaHigh: Math.max(...alpha) };
  });
  const mean = (key) => hands.reduce((sum, h) => sum + h[key], 0) / hands.length;
  return { hands, heldTiltDeg: mean('heldTiltDeg'), pathRms: mean('pathRms'), highRms: mean('highRms'), slowest: mean('slowest'), fastest: mean('fastest'), alphaLow: mean('alphaLow'), alphaHigh: mean('alphaHigh') };
}

// ---- hands through the tilt ----

/** The lean of the phone for the stick a model pilot wants, degrees, back positive: 25 degrees is all of the stick. */
export const leanFor = (stick) => clamp(stick, -1, 1) * MAPPING.pitchFull;
/** The pitch stick that lean sends: the phone's own mapping, its dead zone taken out. */
export const throughTheTilt = (stick) => pitchStickHeld(leanFor(stick));
/** The stick a model pilot must want for the tilt to send `stick`: the lean that holds it, over 25 degrees. */
export const wantedFor = (stick) => tiltForPitchStick(stick) / MAPPING.pitchFull;

/** The checkride's pilot who holds a pitch angle (degrees): returns pilot(r) giving the stick he wants, from the stick he starts with. */
export function nosePilot(deg, stick = 0) {
  let trim = stick;
  const pilot = (r, to = deg) => {
    const off = to - r.pitch;
    trim = clamp(trim + 0.03 * DT * off, -1, 1);
    return clamp(trim + 0.06 * off - 0.025 * r.pitchRate, -1, 1);
  };
  return pilot;
}
