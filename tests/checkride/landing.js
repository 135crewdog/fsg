// A landing off a steady final to a stop, and a taxi stop, for any airplane: what the brakes' lines are flown
// with. New in FSG, milestone 6, feel round 1, part D (docs/milestones/6.md; idea #120, brakes that build as the
// airplane slows). The landing is the KC-135R's of pull request 5 (tests/kc135r-ground.test.js, where it was
// written: the same pilot, step for step), moved here when the F-4C's stop became a landing's too and the
// runways' report needed it at every runway's height.
import assert from 'node:assert/strict';
import { DT, Flight } from '../../src/sim/game.js';
import { flatSource } from '../../src/sim/ground.js';
import { FT } from '../../src/sim/world.js';
import * as P from './simple-pilot.js';

const DEG = 180 / Math.PI, KT = 1.6878;
const turn = (to, from) => ((to - from + 540) % 360) - 180;
const most = (rows, f) => Math.max(...rows.map(f));
/** JSBSim's own brake (both wheels' are the same); the Brakes button's command; how much of its hold the airplane's brakes have for the speed; and the speed they went on at, ft/s. */
const BRAKE = 'fcs/left-brake-cmd-norm', BUTTON = 'fcs/brakes-cmd-norm', BUILT = 'simple/brakes-built', FROM = 'simple/brakes-from-fps';
/** What the brakes did at a step, read after it. */
const braked = (flight) => ({ jsbsimsBrake: flight.get(BRAKE), command: flight.get(BUTTON), built: flight.get(BUILT), fromFps: flight.get(FROM) });

/** What a step's row adds to what the pilot sees: the heading off the start's, the swing, the ground speed, where it is from the start (feet), and what touches. */
export function watch(flight, from, heading0) {
  const r = P.seen(flight), at = flight.where();
  return Object.assign(r, { off: turn(r.heading, heading0), swing: flight.value('velocities/r-rad_sec') * DEG, groundKt: flight.value('velocities/vg-fps') / KT, north: (at.north - from.north) / FT, east: (at.east - from.east) / FT,
    noseDown: r.touching.includes('nose wheel'), wheels: r.touching.filter((name) => /wheel/.test(name)).length });
}

/**
 * A landing off a final at `knots` with the gear down and full flaps, crash override off, over flat ground
 * `fieldFt` above the sea. Started level `aboveFt` above it; the pilot holds the nose 3 degrees below where level
 * flight had it and the speed with the throttle, which settles on a 3 degree path; with the wheels `flareFt` up,
 * idle, and the nose held `flareDeg` above where level flight had it until a wheel touches; from the step after:
 * idle, the Brakes button as `brake` says, the phone level, the slider untouched, until it has stood still 3 s.
 * Returns every row, the final's steady part, the touchdown, the stop, the rows on the runway (each with JSBSim's
 * brake, the button's command, the brakes' share for the speed and the speed they went on at, after its step)
 * and the touches reported.
 * Since milestone 8, pull request 5 (the F-35A's bounce and touch-and-go, tests/f35a-ground.test.js), three more
 * things a flight may say, each leaving every other flight as it was: `belowDeg`, how far below level flight's
 * the final's nose is held (3; a little more sinks faster); `after(r, seconds since the touch)`, the controls
 * from the step after the touch in place of "idle, the Brakes, the phone level" (what it leaves out is idle,
 * the Brakes off and the phone level; false ends the flight); and `also(flight)`, more for each row, read after
 * its step. A `flareFt` of nothing is an arrival with no flare.
 */
export function landing(m, aircraft, { knots, aboveFt = 600, flareFt = 50, flareDeg = 2, brake = true, sets = [], fieldFt = 0, seconds = 240, belowDeg = 3, after = null, also = null } = {}) {
  const options = { controls: { gear: true, flaps: 1 }, crashOverride: false, sets, ...(fieldFt ? { terrain: flatSource(fieldFt) } : null) };
  const flight = P.inTheAir(m, aircraft, fieldFt + aboveFt, knots, options), from = flight.where(), heading0 = P.seen(flight).heading;
  const level = P.seen(flight).pitch, rows = [], touches = [], touchdowns = [];
  let trim = flight.trimmed.pitch, power = flight.trimmed.throttle, down = null, stopped = null, still = 0;
  for (let k = 0; k < Math.round(seconds / DT); k++) {
    const r = watch(flight, from, heading0), wheelsUp = r.agl - aircraft.standingFt;
    if (down === null && r.onWheels) down = r;
    if (down && stopped === null && r.groundKt < 0.5) stopped = r;
    if (stopped && (still += 1) > 3 / DT) break;
    const hold = (deg) => P.clamp(trim + 0.08 * (deg - r.pitch) - 0.03 * r.pitchRate, -1, 1);
    let c;
    if (down && after) {
      const asked = after(r, r.t - down.t);
      if (asked === false) break;
      c = { throttle: 0, brake: false, pitch: 0, roll: 0, ...asked };
    } else if (down) c = { throttle: 0, brake, pitch: 0, roll: 0 };
    else if (wheelsUp > flareFt) {
      power = P.clamp(power + 0.006 * DT * (knots - r.kt), 0, 1);
      trim = P.clamp(trim + 0.03 * DT * (level - belowDeg - r.pitch), -1, 1);
      c = { throttle: P.clamp(power + 0.03 * (knots - r.kt), 0, 1), brake: false, pitch: hold(level - belowDeg), roll: P.wingsLevel(r) };
    } else c = { throttle: 0, brake: false, pitch: hold(level + flareDeg), roll: P.wingsLevel(r) };
    Object.assign(r, { final: !down && wheelsUp > flareFt, landed: Boolean(down) });
    flight.fly({ gear: true, flaps: 1, rudder: 0, ...c });
    assert.equal(flight.step(1), 0, 'JSBSim stepped');
    const events = flight.rules.takeEvents();
    touches.push(...events.filter((e) => e.type === 'touch')); touchdowns.push(...events.filter((e) => e.type === 'touchdown'));
    if (flight.ended) break;
    Object.assign(r, braked(flight), also ? also(flight) : null);
    rows.push(r);
  }
  const ended = flight.ended;
  flight.dispose();
  const final = rows.filter((r) => r.final && r.t > rows[0].t + 10), onRunway = rows.filter((r) => r.landed);
  const braking = stopped ? onRunway.filter((r) => r.t <= stopped.t) : onRunway;
  return { rows, final, down, stopped, onRunway, braking, touches, touchdowns, ended, ft: stopped ? Math.hypot(stopped.north - down.north, stopped.east - down.east) : null, seconds: stopped ? stopped.t - down.t : null,
    heading: down ? most(onRunway, (r) => Math.abs(r.off - down.off)) : null, ...(stopped ? gentleThenFirm(braking) : null) };
}

/**
 * "Gentle at first and firm at the end", of a stop's rows from the brakes going on to standing still: JSBSim's
 * brake at the first of them and at the last, and the knots a second it slows over the first 2 s and the last 2 s.
 */
export function gentleThenFirm(braking) {
  const first = braking[0], last = braking.at(-1), at = (t) => braking.find((r) => r.t >= t - 1e-9) ?? last;
  return { brakeAtFirst: first.jsbsimsBrake, brakeAtLast: last.jsbsimsBrake, slowsAtFirst: (first.groundKt - at(first.t + 2).groundKt) / 2, slowsAtLast: (at(last.t - 2).groundKt - last.groundKt) / 2 };
}

/**
 * A taxi stop: from the numbers, an unhurried throttle brings it to a taxi two or three knots under `knots` and holds
 * it there `holdSeconds` (the engines settled, as on a taxi), then lets it come up to `knots`; there, idle and the
 * Brakes button on together, the phone level and the slider untouched, until it has stood still 3 s. Returns every
 * row, the row the brakes went on at, the taxi's rows before it, the rows of the stop and the stop. The throttle is
 * never more than `mostThrottle`, and goes after the speed by `gain` of it for each knot: 15% and a hundredth are
 * plenty for a jet, whose idle rolls it; a propeller airplane that stands still at idle says more of both (the
 * B-26B, milestone 7, pull request 4).
 */
export function taxiStop(m, aircraft, { knots = 20, holdSeconds = 10, sets = [], mostThrottle = 0.15, gain = 0.01 } = {}) {
  const flight = Flight.start(m, aircraft, { sets }), from = flight.where(), heading0 = P.seen(flight).heading, rows = [];
  let power = 0, reached = null, on = null, stopped = null, still = 0;
  for (let k = 0; k < Math.round(300 / DT); k++) {
    const r = watch(flight, from, heading0);
    if (reached === null && r.groundKt >= knots - 3) reached = r.t;
    const held = reached !== null && r.t >= reached + holdSeconds - 1e-9, aim = held ? knots + 0.5 : knots - 2;
    if (on === null && held && r.groundKt >= knots) on = r;
    if (on && stopped === null && r.groundKt < 0.5) stopped = r;
    if (stopped && (still += 1) > 3 / DT) break;
    // A little power to get rolling, less as the speed comes, and a slow lean on top once it is near.
    if (Math.abs(aim - r.groundKt) < 3) power = P.clamp(power + 0.005 * DT * (aim - r.groundKt), 0, mostThrottle);
    const throttle = on ? 0 : P.clamp(power + gain * (aim - r.groundKt), 0, mostThrottle);
    flight.fly({ throttle, brake: Boolean(on), pitch: 0, roll: 0, rudder: 0 });
    assert.equal(flight.step(1), 0, 'JSBSim stepped');
    assert.equal(flight.ended, null, 'the flight goes on');
    Object.assign(r, { throttle, ...braked(flight), braked: Boolean(on) });
    rows.push(r);
  }
  flight.dispose();
  const taxi = rows.filter((r) => !r.braked && reached !== null && r.t >= reached), braking = rows.filter((r) => r.braked && (!stopped || r.t <= stopped.t)), after = rows.filter((r) => r.braked);
  return { rows, on, stopped, taxi, braking, ft: stopped ? Math.hypot(stopped.north - on.north, stopped.east - on.east) : null, seconds: stopped ? stopped.t - on.t : null,
    heading: on ? most(after, (r) => Math.abs(r.off - on.off)) : null, lowestNose: on ? Math.min(...after.map((r) => r.pitch)) : null,
    touched: [...new Set(after.flatMap((r) => r.touching.filter((name) => !/wheel/.test(name))))], ...(stopped ? gentleThenFirm(braking) : null) };
}

/**
 * Parked on the brakes as every flight starts, the throttle held at `throttle` for `seconds`: how far it moves
 * (feet) and how fast it is at the end (knots over the ground).
 */
export function against(m, aircraft, throttle, { seconds = 30, sets = [] } = {}) {
  const flight = Flight.start(m, aircraft, { sets }), from = flight.where();
  flight.fly({ throttle, brake: true });
  for (let k = 0; k < Math.round(seconds / DT); k++) assert.equal(flight.step(1), 0, 'JSBSim stepped');
  const at = flight.where(), out = { ft: Math.hypot(at.north - from.north, at.east - from.east) / FT, kt: flight.value('velocities/vg-fps') / KT, brake: flight.get(BRAKE) };
  flight.dispose();
  return out;
}
