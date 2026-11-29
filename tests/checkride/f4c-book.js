// The real F-4C's book figures, and Wings' F-4C's, that the F-4C's tests (tests/f4c*.test.js) check it against or
// print beside it: its weight and wheels, its engines' ratings, the flight manual's limits, stall, rotation and
// approach speeds, and what Wings' F-4C did. New in version 0.0.28: until then the F-4C's tests read them from the
// NASA F-4C's reference sheet, where they were first written (milestone 3, docs/milestones/3.md). They are copied
// here line for line, so that the F-4C's tests need nothing from the archive. That sheet, whole, is
// archive/f4c-nasa/tests/checkride/f4c-reference.js.
//
// Every number is { value, unit, source, where }: the report or manual it is from, and the table, figure, section
// or file in it. A test fails if one of them does not say (tests/f4c.test.js). None of these is ours.

/** NASA CR-2144: Heffley and Jewell, "Aircraft Handling Qualities Data", 1972, section IV, the F-4C. https://ntrs.nasa.gov/citations/19730003312 */
const CR_2144 = 'NASA CR-2144';
/** The F-4C flight manual. */
const FLIGHT_MANUAL = 'T.O. 1F-4C-1 (1 October 1970)';
/** The owner's model as Wings measured it: the model's origin is the centre of gravity. */
const WINGS = '135crewdog/wings, commit 6d689b7';
const CARD = 'src/sim/cards/f4c.js';

/** The one weight the F-4C flies at: clean, about 60% internal fuel. */
export const WEIGHT = { value: 38924, unit: 'lb', source: CR_2144, where: 'table IV-2' };

/** Each engine, sea level, standing still. "The J79-15 engine is rated at 10,900 pounds thrust at Mil power, while Max power is rated at 17,000." */
export const MIL_THRUST = { value: 10900, unit: 'lb', source: FLIGHT_MANUAL, where: 'section I, the engines' };
export const MAX_THRUST = { value: 17000, unit: 'lb', source: FLIGHT_MANUAL, where: 'section I, the engines' };

/** Where the tyres meet the runway with the airplane standing: feet forward, right and down from the centre of gravity. */
const WHEEL_UNIT = 'ft forward, right and down from the centre of gravity';
export const NOSE_WHEEL = { value: [19.75, 0, 6.4], unit: WHEEL_UNIT, source: WINGS, where: `${CARD}, wheels_ft.nose` };
export const LEFT_MAIN_WHEEL = { value: [-3.52, -8.96, 6.4], unit: WHEEL_UNIT, source: WINGS, where: `${CARD}, wheels_ft.left` };
export const RIGHT_MAIN_WHEEL = { value: [-3.52, 8.96, 6.4], unit: WHEEL_UNIT, source: WINGS, where: `${CARD}, wheels_ft.right` };

/** Wings' F-4C: the speed it holds with the phone at neutral, which FSG's neutral trim is set for (src/sim/aircraft/f4c.js). */
export const WINGS_NEUTRAL_SPEED = { value: 350, unit: 'kt', source: WINGS, where: `${CARD}, neutral_speed_kt` };
/** Wings' F-4C, full right stick from level flight at sea level: the roll rate averaged from 1.5 to 3 s in. */
export const WINGS_ROLL_RATE_250 = { value: 102, unit: 'deg/s', source: WINGS, where: 'tests/checkride.test.js, "GRADED: roll rate": the row "at 250 kt true, sea level" of a run at that commit' };
export const WINGS_ROLL_RATE_400 = { value: 180, unit: 'deg/s', source: WINGS, where: `${CARD}, roll_rate_dps at roll_rate_at_kt (400 kt, sea level); its checkride flies 180` };
/** The flight manual's g limit at this weight, up to Mach 0.72: what full back tilt is sized to (docs/milestones/3.md, pull request 6). */
export const G_LIMIT = { value: 8.5, unit: 'g (clean, at 37,500 lb, up to Mach 0.72)', source: FLIGHT_MANUAL, where: 'section V, "Operating limitations", figure 5-1 (instrument markings, the accelerometer), p.5-2: "POSITIVE LOAD FACTOR (G) LIMITS MAXIMUM CLEAN SUBSONIC (M= 0.72 OR LESS) AT COMBAT DESIGN GROSS WEIGHT - 37,500 POUNDS 8.5G" (lines 29679 to 29687)' };
/** Wings' F-4C, full back tilt at sea level, and full right tilt at 600 knots: as docs/milestones/3.md quotes them. */
export const WINGS_G_AT_FULL_TILT = { value: [3.0, 5.7, 8.3], unit: 'g at 250, 350 and 450 kt', source: WINGS, where: 'its checkride, as docs/milestones/3.md, pull request 6, quotes it' };
export const WINGS_ROLL_RATE_600 = { value: 183, unit: 'deg/s', source: WINGS, where: 'its checkride, as docs/milestones/3.md, pull request 6, quotes it' };
export const FULL_FLAP_STALL = { value: [122, 126], unit: 'KCAS at 38,000 lb, full flaps, gear down, the nose slice ("26 to 30 units")', source: FLIGHT_MANUAL, where: 'section VI, figure 6-1, "Stall characteristics, F-4C": its chart is headed "POWER-ON STALL SPEEDS"' };
/** The owner's own figure, kept from Wings (CLAUDE.md, "Flying": "rotation at 150 knots"). */
export const ROTATION_SPEED = { value: 150, unit: 'kt: the nosewheel lifts, takeoff flaps, full afterburner, stick full back', source: WINGS, where: `${CARD}, rotate_kt: the owner's figure, which CLAUDE.md keeps ("rotation at 150 knots")` };
export const F4E_APPROACH = { value: [138, 32000, 2], unit: 'kt at lb, and kt more for each 1,000 lb', source: FLIGHT_MANUAL, where: 'its F-4E appendix (T.O. 1F-4C-1-1), figure B8-1, the sample problem; section II, "Heavy gross weight landing": "approximately 2 knots for each 1000-pound increase"' };
/** Wings' F-4C, as docs/milestones/3.md, pull request 7, quotes its checkride. */
const WINGS_PR7 = 'its checkride, as docs/milestones/3.md, pull request 7, quotes it';
export const WINGS_TAKEOFF = { value: [174, 1700], unit: 'kt and ft: liftoff speed and ground roll, full flaps', source: WINGS, where: WINGS_PR7 };
export const WINGS_IDLE_SLOWDOWN = { value: [76, 22, 5], unit: 's from 400 to 250 kt at idle, boards in and out; degrees the nose drops as they open', source: WINGS, where: WINGS_PR7 };
/** Wings' F-4C at its stall, as docs/milestones/3.md, pull request 10, quotes its checkride. */
export const WINGS_STALL = { value: [135, 21, 17, 1357], unit: 'kt; the nose from 21 to 17 degrees up; ft/min sinking', source: WINGS, where: 'its checkride, as docs/milestones/3.md, pull request 10, quotes it' };

const LIMITS = 'section V, "Operating limitations"';
export const AIRSPEED_LIMIT = { value: [750, 30000, 710], unit: 'kt from sea level to ft; kt above it', source: FLIGHT_MANUAL, where: `${LIMITS}, figure 5-5 (engine airspeed limits), p.5-5: "SEA LEVEL TO 30,000 FEET ... POINT AT WHICH DUCT TEMP HI LIGHT ILLUMINATES (121°C), OR 750 KNOTS WHICHEVER OCCURS FIRST"; "30,000 FEET AND UP ... OR 710 KNOTS WHICHEVER OCCURS FIRST" (lines 30192 to 30213)` };
