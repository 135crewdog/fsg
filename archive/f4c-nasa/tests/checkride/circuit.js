// The NASA F-4C's numbers for the checkride's circuit pilot, added to the shared circuit (tests/checkride/circuit.js).
// Its entry stood in that file's list from milestone 3, pull request 7, until version 0.0.28, when the airplane was
// set aside here; it is the same entry, word for word. The archive's tests import the circuit from this file.
import { F4C } from '../../src/sim/aircraft/f4c.js';
import { CIRCUIT, flyCircuit } from '../../../../tests/checkride/circuit.js';

// The F-4C's pattern (milestone 3, pull request 7: docs/milestones/3.md, "The circuit"). The plan's: takeoff on
// 1/2 flaps (the flight manual's) in full afterburner, a 1,500 ft pattern, downwind at 250 knots, the gear and
// full flaps abeam the landing end, final at the approach speed: 147 knots, 11.7 degrees of angle of attack
// at this weight (tests/f4c-low.test.js). The flight manual's: fly it off at 10 degrees nose up ("pitch
// attitude must be controlled to maintain a 10 to 12 nose high attitude for aircraft fly-off"). The rest is
// the pilot's: the climb and the pattern at MIL (the stick's 0.8: no afterburner after the takeoff), a base
// leg at 150 knots, the aim point 1,000 ft down the runway, and a flare from 40 ft that takes the sink from
// about 800 ft/min to 200 to 400 at the wheels, which are about 7 ft below the centre of gravity at the
// landing attitude. Stopped on the brakes alone. The stick is a pull in pounds through the feel system;
// the pilot's loops close on the attitude as they do for the F-16, with the same numbers (found by trying).
CIRCUIT.set(F4C, {
  patternFt: 1500, downwindKt: 250, baseKt: 150, finalKt: 147,
  rotateKt: 145, climbPitch: 10, climbPower: 0.8, takeoffFlaps: 0.5, turnAfterFt: 20000, turnBank: 45, baseBank: 30, baseFt: 30000, aimFt: 1000, lineUp: 0.08,
  flareFt: 40, wheelsFt: 7, flare: { fpmPerFt: 15, leastFpm: 200, mostFpm: 800, gain: 0.006, mostChange: 2, leastPitch: 4, mostPitch: 12, idleFt: 10 },
  pitch: { p: 0.06, i: 0.03, d: 0.025 }, power: { p: 0.02, i: 0.004 }, roll: { p: 0.03, i: 0.01, d: 0.012 }, steer: { heading: 0.1, across: 0.005, most: 0.3, slowKt: 0 }, cruisePower: 0.5, mostPower: 0.8,
});

export { CIRCUIT, flyCircuit };
