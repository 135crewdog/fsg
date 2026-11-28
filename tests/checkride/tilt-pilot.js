// A test pilot who flies through a tilting phone: the roll task as a player meets it, with the tilt's dead zone,
// a reaction time and a hand that is not perfectly steady. New in FSG, feel round 1 of milestone 3 re-planned
// (docs/milestones/3-feel-round-1.md), where it was first flown as a throwaway on 0.0.24, on Wings' own code and
// on the data-built F-4C, to find why holding the wings level was "a constant balancing act". It is kept here,
// unchanged, as the measure a roll change must move (tests/simple-f4c-feel.test.js).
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
import { DT } from '../../src/sim/game.js';
import { MAPPING, shape } from '../../src/input/tilt.js';
import { clamp, fly, inTheAir, levelPilot, seen } from './simple-pilot.js';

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
