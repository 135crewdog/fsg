// Two recorded flights that must be the same flight, and a flight that works every control: for a change to the
// shared files that must leave an airplane flying as it did, to the last digit. New in FSG, milestone 6, pull
// request 3 (tests/flaps.test.js, where these were written); moved here in feel round 1, when a second test
// needed them (tests/wing-set.test.js).
import assert from 'node:assert/strict';
import { DT, Flight } from '../../src/sim/game.js';
import { bitEqual } from '../../jsbsim/tests/lib/compare.js';
import * as P from './simple-pilot.js';

const inputsOf = (tape) => ({ columns: tape.ins, rows: tape.steps, data: tape.inputs });
/** Two tapes are the same flight: the same start, the same inputs and the same state at every step, bit for bit. */
export function sameFlight(was, now, what) {
  assert.deepEqual(was.ins, now.ins, `${what}: the same inputs' names`);
  assert.deepEqual(was.sets, now.sets, `${what}: the same start`);
  assert.equal(was.steps, now.steps, `${what}: the same length`);
  assert.ok(bitEqual(inputsOf(was), inputsOf(now)).equal, `${what}: the same inputs at every step, bit for bit`);
  assert.ok(bitEqual(was.states, now.states).equal, `${what}: the same flight, bit for bit (${bitEqual(was.states, now.states).reason})`);
}
/**
 * A recorded flight that works the trim every way: a takeoff at full throttle from the takeoff setting, the gear
 * up at 22 s; then the flaps to every setting and back, 5 s at each; the throttle in and out every 3.5 s (full,
 * and a dry setting); the nose held 8 degrees up, then 2 down, 20 s each; the Trim button held 2 s in every 17,
 * the speedbrakes 5 s in every 50, the gear down again at 100 s, and the Advanced trim switch changed at 100 s.
 * With `rudder`, the rudder slider too: over and back for 6 s in every 25, on the runway and in the air (every
 * control there is, then). Returns the tape and what was seen: steps with the flaps between two settings, and
 * with the F-4C's afterburner trim risen while they were.
 */
export function worksTheTrim(module, aircraft, copilotTrim, { rudder = false } = {}) {
  const flight = Flight.start(module, aircraft, { record: true, copilotTrim });
  const ats = aircraft.flaps.settings.map((s) => s.at), order = [1, 1, 0, 0, 2, 2, 1, 0, 1, 2, 0, 0], dry = (aircraft.mil ?? 0.6) * 0.9;
  const seen = { between: 0, risen: 0, speeds: new Set(), switched: null };
  for (let k = 0; k < Math.round(150 / DT); k++) {
    const t = k * DT, r = P.seen(flight);
    if (k === Math.round(100 / DT)) seen.switched = flight.switchTrim(!copilotTrim);
    flight.fly({
      brake: false, throttle: t < 30 || Math.floor(t / 3.5) % 3 !== 1 ? 1 : dry, gear: t < 22 || t > 100, flaps: ats[t < 22 ? aircraft.flaps.takeoff : order[Math.floor(t / 5) % order.length]],
      roll: r.onWheels ? 0 : P.wingsLevel(r), pitch: r.onWheels ? (r.kt > 80 ? 1 : 0) : P.clamp(0.08 * ((t % 40 < 20 ? 8 : -2) - r.pitch) - 0.03 * r.pitchRate, -1, 1),
      trim: t % 17 > 15, speedbrake: t % 50 > 45, ...(rudder ? { rudder: t % 25 < 6 ? Math.sin(Math.PI * (t % 25) / 3) : 0 } : {}),
    });
    assert.equal(flight.step(1), 0, `JSBSim stopped: ${flight.fdm.lastError()}`);
    const flaps = flight.get('fcs/flap-pos-norm'), between = !ats.includes(flaps);
    seen.speeds.add(flight.get('simple/trim-speed-now-kt'));
    if (between) seen.between++;
    if (between && aircraft.mil && flaps < 0.5 && flight.get('fcs/afterburner-trim-rise-kt') > 0) seen.risen++;
  }
  const tape = flight.tape();
  flight.dispose();
  return { tape, seen };
}
