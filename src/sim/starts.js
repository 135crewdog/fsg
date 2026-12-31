// Where a flight starts: on the runway, in cruise or on final. New in FSG, milestone 8.5, pull request 5
// (docs/milestones/8.5.md, "PR 5: starts in the air, headless"; issue #160). A pure rule, with no JSBSim, no
// DOM and no terrain of its own: the kind, the runway end's start (src/sim/world.js, runwayStart), the airplane's
// settings and two heights of the ground give the place, the height, the speed, the path and the controls, which
// the Worker hands to Flight.start (src/sim/flight-run.js; src/sim/game.js, `airborne`).
//
// How others start a flight in the air (the plan, section 1; Verified, read there): FlightGear's launcher has
// "On final approach" at 3.0 degrees with a distance and a speed, gear and flaps left to the pilot; X-Plane has 3 and
// 10 nm finals; Aerofly FS starts on final "fully configured for landing", the nearest to the owner's design; and
// Infinite Flight is the warning, one speed for every airplane ("stalls right away") and no heed of the terrain.
// JSBSim's own recipe (its Trim Envelope example) is a speed and a path angle, then its trim, which is what
// Flight.start's `airborne` does. So: Aerofly's start by JSBSim's recipe, each airplane at its own speed.
//
// The owner's answers (25 December 2026):
//   Takeoff   on the numbers, as every flight to 0.0.74: this file gives nothing for it, and the Worker starts it
//             exactly as before.
//   Cruise    10,000 ft above sea level over the numbers, on the runway's heading, clean, level, at the airplane's
//             Simple Trim clean speed (its settings' `starts.cruiseKt`; the F-35A's, which has no trim, is 350 knots).
//             The highest ground within 25 nm ahead of any runway end is 8,658 ft.
//   Final     2 nautical miles back on the centreline (3 to 0.0.77; the owner, 30 December 2026, after flying it:
//             "2 miles, every plane"), on a 3 degree glideslope; gear down, landing flaps, the
//             approach speed (the settings' `tab.approach`, the Airplane tab's), descending. His rule for hills, the same
//             day: "48ft per NM (96 feet at 2 NM) of clearance on final", the standard climbout's turned round (200 ft
//             a mile, over an obstacle surface of 152): 48 ft for each mile still to go, above the ground under the
//             whole path, in to the runway's end. The path aims 1,000 ft down the runway, as a real glideslope does
//             (his choice, the same day; to 0.0.78 it aimed at the numbers), so 3 degrees is 679 ft above the runway
//             at the start and 52 ft over its end. Where 3 degrees has less clearance, the flight starts higher, already
//             descending on the least steep straight line to that point that has it: Wheeler 06 (3.7) and Bradshaw 27
//             (3.8). (To 0.0.78 the rule was the ground under the start alone: 304 ft above it, and 300 to 0.0.77.)
//   Brakes off; the phone level; the throttle where JSBSim's trim found it.
//   No end is left out.
import { drawOne } from './draw.js';
import { FT, earthHeadingDeg, mapHeadingDeg } from './world.js';

const RAD = Math.PI / 180;
/** Metres in a nautical mile, exactly. */
export const NM = 1852;

/** The kinds of start, the first the default: on the runway, as every flight was to 0.0.74. */
export const KINDS = Object.freeze(['takeoff', 'cruise', 'final']);
/** The Start setting's last choice (milestone 8.5, pull request 6): not a kind, but one of the kinds drawn at each New flight. */
export const RANDOM_START = 'random';
/** The Start setting's choice for a saved one (fsg.start): itself if it is a kind or Random, and otherwise Takeoff. */
export const choiceFor = (saved) => (saved === RANDOM_START || KINDS.includes(saved) ? saved : KINDS[0]);
/**
 * The kind of start the next flight has: `choice`, and `last`, the kind last flown, on this visit or the one before. Random
 * draws one of the kinds, never `last` (src/sim/draw.js). The Worker is asked for the kind this gives, never for "random".
 */
export const kindOf = (choice, last, roll = Math.random) => (choice === RANDOM_START ? drawOne(KINDS, last, roll) : choiceFor(choice));

/** Cruise: this high above sea level, over the numbers. */
export const CRUISE_FT = 10000;
/**
 * Final: this far back from the numbers on the centreline, on this glideslope, aimed this far past the numbers (they are
 * RUNWAY_IN_FT in from the runway's end, so 1,000 ft down the runway), with this much clearance for each mile still to go.
 */
export const FINAL = Object.freeze({ backNm: 2, slopeDeg: 3, aimFt: 800, clearFtPerNm: 48 });
/** The numbers are this far in from the runway's end (runwayStart, src/sim/world.js): under a final the rule stops at the end. */
const RUNWAY_IN_FT = 200;
/** Metres between the places the ground under a final is read at: closer than the finest tiles' own heights. */
const EVERY = 10;

/** True for a start in the air. Anything that is not one of the kinds is refused. */
export function inTheAir(kind) {
  if (!KINDS.includes(kind)) throw new Error(`unknown start: ${kind}`);
  return kind !== KINDS[0];
}

/**
 * Where a start of a kind is, on the map: { north, east, headingDeg }, the heading the runway's own on JSBSim's
 * Earth at that place. `at` is the runway end's start, the numbers: { north, east, headingDeg }. A takeoff and a
 * cruise are at the numbers; a final is 2 nm back along the runway's line on the map. This is asked first, by
 * itself, because the ground under the place must be read before the rest can be worked out.
 */
export function placeOf(kind, at) {
  if (!inTheAir(kind) || kind === 'cruise') return { north: at.north, east: at.east, headingDeg: at.headingDeg };
  const map = mapHeadingDeg(at.headingDeg, at.north, at.east), back = FINAL.backNm * NM;
  const north = at.north - Math.cos(map * RAD) * back, east = at.east - Math.sin(map * RAD) * back;
  return { north, east, headingDeg: earthHeadingDeg(map, north, east) };
}

/**
 * The ground under a final, from its start in to the runway's end: [{ nm, ft }], how far from the numbers each place
 * is and its height, feet above sea level. `heightOf(north, east)` gives a height on the map, or null where no ground has
 * loaded, which is refused. Every place is within 2 nm (3.7 km) of the numbers and of the start.
 */
export function underFinal(at, heightOf) {
  const from = placeOf('final', at), back = FINAL.backNm * NM, places = [];
  for (let d = back; d >= RUNWAY_IN_FT * FT; d -= EVERY) {
    const k = d / back, ft = heightOf(at.north + (from.north - at.north) * k, at.east + (from.east - at.east) * k);
    if (ft === null) throw new Error('the ground under the final did not load');
    places.push({ nm: d / NM, ft });
  }
  return places;
}

/**
 * A start in the air, for Flight.start: `kind` is 'cruise' or 'final', `at` the numbers, `aircraft` its settings,
 * `numbersFt` the runway's height at the numbers and `groundFt` the ground's under the start's own place
 * (placeOf), both feet above sea level, and for a final `under`, the ground under its path (underFinal). Returns
 *   at         the place and heading (placeOf)
 *   airborne   { heightFt, knots }: the height above sea level and the calibrated speed
 *   pathDeg    how steeply it descends, degrees below level: nothing in cruise, 3 on final, more where the
 *              clearance rule raised the start
 *   raised     true where it did
 *   aboveGroundFt   how high above the ground under it the flight starts
 *   controls   the gear, the flaps, the speedbrakes and the brakes it starts with
 *   sets       the path, as JSBSim's initial condition: its trim then finds the flight that holds the speed on it
 */
export function airStart(kind, at, aircraft, { numbersFt, groundFt, under }) {
  if (!inTheAir(kind)) throw new Error('a takeoff is no start in the air');
  const place = placeOf(kind, at);
  // An airplane with flap settings has its flaps as a number, 0 to 1; one whose flaps are a switch, or its FCS's, as a switch.
  const flaps = (down) => (aircraft.flaps ? (down ? 1 : 0) : down);
  if (kind === 'cruise') {
    const knots = aircraft.starts?.cruiseKt;
    if (typeof knots !== 'number') throw new Error(`${aircraft.model} has no cruise speed (its settings' starts.cruiseKt)`);
    return { kind, at: place, airborne: { heightFt: CRUISE_FT, knots }, pathDeg: 0, raised: false, aboveGroundFt: CRUISE_FT - groundFt,
      controls: { gear: false, flaps: flaps(false), speedbrake: false, brake: false }, sets: [] };
  }
  const knots = aircraft.tab?.approach;
  if (typeof knots !== 'number') throw new Error(`${aircraft.model} has no approach speed (its settings' tab.approach)`);
  // Feet up for each foot back from the point it aims at: the glideslope's, or the most any place under the path asks for.
  const toAimFt = (nm) => (nm * NM) / FT + FINAL.aimFt;
  const slope = Math.tan(FINAL.slopeDeg * RAD), asked = Math.max(...under.map(({ nm, ft }) => (ft - numbersFt + FINAL.clearFtPerNm * nm) / toAimFt(nm)));
  const raised = asked > slope, heightFt = numbersFt + toAimFt(FINAL.backNm) * (raised ? asked : slope);
  const pathDeg = raised ? Math.atan(asked) / RAD : FINAL.slopeDeg;
  return { kind, at: place, airborne: { heightFt, knots }, pathDeg, raised, aboveGroundFt: heightFt - groundFt,
    controls: { gear: true, flaps: flaps(true), speedbrake: false, brake: false }, sets: [['ic/gamma-deg', -pathDeg]] };
}
