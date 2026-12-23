// The real F-35A's public figures, the owner's settings and the plan's lines, that the F-35A's tests
// (tests/f35a.test.js, and since pull request 5 tests/f35a-ground.test.js) check it against or print beside it.
// New in FSG, milestone 8 (docs/milestones/8.md, pull request 3).
//
// Every number is { value, unit, source, where }: the document it is from, and the place or the words in it.
// A test fails if one of them does not say. The sources:
//   the plan          docs/milestones/8.md: its lines, the owner's answers of 23 December 2026, and the figures its
//                     planning chat read from Lockheed Martin's Fast Facts (2020), Pratt & Whitney's F135 Fast
//                     Facts (2022) and ACC's F-35 maneuvers package. Those three did not open to the chat that
//                     built pull request 3 (two answered 403; the engine sheet now says only "40K+ lbs"), so
//                     their figures are the plan's reading, not read again.
//   Flightglobal      "In focus: Lockheed claims F-35 kinematics 'better than or equal to' Typhoon or Super
//                     Hornet", 7 February 2013, read again for pull request 3
//   The Aviationist   "Enjoy this new walkaround tour of the U.S. Air Force F-35A Lightning II", 28 July 2020,
//                     read again for pull request 3
//   Code One          "F-35 Lightning II flight testing at Edwards AFB", 17 May 2013, read again for pull request 3
// What no source gives is an estimate, and says so in its unit.

const PLAN = 'docs/milestones/8.md';
const FLIGHTGLOBAL = 'Flightglobal, 7 February 2013';
const AVIATIONIST = 'The Aviationist, 28 July 2020';
const CODE_ONE = 'Code One, 17 May 2013';

// ---- what the airplane is ----

export const WEIGHT = { value: 40000, unit: 'lb', source: PLAN, where: 'the owner\'s answer 8, "40,000 lb"; The Aviationist: the demo jet is "about 40,000 gross weight or less"' };
export const WING_SPAN = { value: 35, unit: 'ft', source: PLAN, where: 'section 4, "Span, length, wing area": Lockheed Martin\'s Fast Facts, 2020, as the planning chat read it' };
export const WING_AREA = { value: 460, unit: 'sq ft', source: PLAN, where: 'section 4, "Span, length, wing area": Lockheed Martin\'s Fast Facts, 2020, as the planning chat read it' };
export const MIL_THRUST = { value: 28000, unit: 'lb, standing still at sea level', source: PLAN, where: 'section 4, "Thrust": Pratt & Whitney\'s F135 Fast Facts, 2022, as the planning chat read it' };
export const FULL_THRUST = { value: 43000, unit: 'lb in full afterburner, standing still at sea level', source: PLAN, where: 'section 4, "Thrust": Pratt & Whitney\'s F135 Fast Facts, 2022, as the planning chat read it' };
export const IDLE_THRUST = { value: 0.05, unit: 'of MIL thrust at idle', source: PLAN, where: 'section 4, "Thrust": "idle 5% of MIL", the jet rule' };
export const MIL_AT = { value: 0.8, unit: 'of the game\'s throttle', source: PLAN, where: 'section 3, "A low-bypass engine with an afterburner": the jet rule the F-4C\'s J79 flies on, its detent too' };
export const INERTIAS = { value: [21000, 98000, 114000], unit: 'slug ft2 about the roll, pitch and yaw axes at 40,000 lb, estimates', source: PLAN, where: 'pull request 3, "As built": the F-4C\'s, scaled by weight and by the square of the span and of the length' };

// ---- the lines of pull request 3 ----

export const STANDING_LEVEL_WITHIN = { value: 2, unit: 'degrees', source: PLAN, where: 'pull request 3: "It stands level within 2 degrees on its three wheels"' };
export const WITHIN = { value: 0.10, unit: 'of the figure', source: PLAN, where: 'pull request 3: "within 10%"' };
export const TOP_MACH = { value: 1.6, unit: 'Mach, at its best height, full afterburner', source: FLIGHTGLOBAL, where: '"All variants of the F-35 are capable of flying at Mach 1.6"' };
export const TOP_KNOTS = { value: 700, unit: 'kt calibrated, at sea level, full afterburner', source: FLIGHTGLOBAL, where: '"The A and C models have a maximum speed of 700 knots calibrated airspeed"' };
export const ROTATION = { value: [150, 8], unit: 'kt, and within: full back tilt lifts the nosewheel', source: PLAN, where: 'the owner\'s answer 8, "rotation at 150 knots"; pull request 5: "the nosewheel lifts at 150 knots within 8"' };
export const APPROACH = { value: 150, unit: 'kt, gear and flaps down', source: PLAN, where: 'the owner\'s answer 8, "approach at 150 knots"; The Aviationist: "airspeed again between 140 and 160 KIAS"' };
export const APPROACH_ANGLE = { value: [13, 2], unit: 'degrees of angle of attack level at the approach speed, and within', source: AVIATIONIST, where: '"landing, with AOA at 13"; the plan, pull request 3: "13 degrees within 2"' };
export const LIMIT_ANGLE = { value: 30, unit: 'degrees of angle of attack, where the FCS will hold it', source: PLAN, where: 'section 4, "The file\'s stall speeds, lift slope, the FCS\'s limit": "the limit about 30 degrees"' };
export const SLOW_PASS = { value: [110, 120], unit: 'kt, level at its limit angle with the power that takes', source: PLAN, where: 'section 4, "Least speed": the demo\'s slow pass, "approximately 110-120 KCAS", ACC\'s maneuvers package as the planning chat read it' };
export const G_LIMIT = { value: 9, unit: 'g', source: FLIGHTGLOBAL, where: '"The A, B and C variant are rated at 9g, 7g and 7.5g\'s respectively"' };
export const G_LIMIT_PUSH = { value: 3, unit: 'g the other way, an estimate', source: PLAN, where: 'section 4, "G limit": "3 down, an estimate"; no public figure for the push' };
export const G_AT = { value: [450, 0.5], unit: 'kt where full back stick reaches the g limit, and within, g', source: PLAN, where: 'pull request 3: "Full back stick at 450 knots reaches 9 g within 0.5"' };
export const CORNER = { value: 405, unit: 'kt, where the wing can reach 9 g, an estimate', source: PLAN, where: 'section 4, "Corner speed": "About 405 knots", worked out; the demo\'s tightest turn holds 400 to 430' };
export const SUSTAINED = { value: [420, 500, 5, 7.5], unit: 'kt, ft, and the least and most g of a level turn that holds its speed in full afterburner', source: PLAN, where: 'pull request 3: "at 420 knots and 500 ft, a level turn that holds its speed pulls between 5 and 7.5 g"; the demo\'s minimum radius turn, 5 to 7 g at 400 to 430 knots' };
export const TURN_LOSES = { value: [450, 30], unit: 'kt into a 9 g turn through 180 degrees, and the least it loses', source: PLAN, where: 'pull request 3: "A 9 g turn through 180 degrees from 450 knots ends at least 30 knots slower"' };
export const LOOP_FROM = { value: 350, unit: 'kt, a loop in full afterburner', source: PLAN, where: 'pull request 3: "A loop from 350 knots in full afterburner goes over the top"' };
export const UP_FROM = { value: 400, unit: 'kt, straight up in full afterburner', source: PLAN, where: 'pull request 3: "Straight up from 400 knots: the height gained is reported"' };
export const ROLL = { value: [200, 300], unit: 'degrees a second, and the speed from which the ailerons alone can give it, kt (the speed an estimate)', source: CODE_ONE, where: '"a very high roll rate, which is around 200 degrees per second"; the plan, pull request 3: "at [300] knots and faster"' };
export const SLIP = { value: 8, unit: 'degrees of sideslip at full rudder', source: PLAN, where: 'section 4, "Slip at full slider": the Hill accident report\'s gear-down limit' };
export const GEAR = { value: [6, 300], unit: 's of travel (an estimate), and kt, the gear\'s limit, reported', source: AVIATIONIST, where: '"gear must be up by 300 knots"; the plan, section 4, "Gear"' };
export const BUFFET = { value: [20, 26], unit: 'degrees of angle of attack, the buffet\'s band', source: PLAN, where: 'section 4, "Buffet": "Heavy buffet" from 20 to 26 degrees (Aviation Week, by Wikipedia\'s citation)' };
export const TRAVELS = { value: [25, 15, 20, 30], unit: 'degrees: the tails up and down, each flaperon as an aileron, the rudders; estimates, the model\'s', source: PLAN, where: 'pull request 2, "As built": no public figure was found; docs/models.md, "The stand-in F-35A"' };
export const TEST_TRIM = { value: [350, 150], unit: 'kt the bare airframe holds with the stick at neutral, flaps up and down: the tests\' alone', source: PLAN, where: 'pull request 3: "a trim speed that is theirs alone"; 150 is the owner\'s approach speed' };
