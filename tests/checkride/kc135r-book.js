// The KC-135R's public figures, and the plan's, that its tests (tests/kc135r.test.js) check it against or print
// beside it. New in FSG, milestone 6 (docs/milestones/6.md, pull request 4: "each public figure with its page").
//
// The data rule (CLAUDE.md, "The KC-135's data rule"). The owner is a serving KC-135 pilot. No official KC-135
// document is used: not quoted, not remembered. Every figure here is from a public source, or is the plan's (the
// owner's settings for the game, and the lines written before anything was flown).
//
// Every number is { value, unit, source, where }: the document it is from, and the table, figure, section or page
// in it. A test fails if one of them does not say. Read on 14 December 2026:
//   Wikipedia   https://en.wikipedia.org/wiki/Boeing_KC-135_Stratotanker (the page's own text, as written)
//   EASA        Type-certificate data sheet E.066, issue 02: https://www.easa.europa.eu/fr/downloads/7691/en
//   OpenAP      Sun, Hoekstra and Ellerbroek, Aerospace 2020, 7, 104: https://www.mdpi.com/2226-4310/7/8/104
//   14 CFR      https://www.ecfr.gov: 25.337 and 33.73
//   War Wagon   135crewdog/warwagon, docs/kc135-data.md at commit bb46391: the owner's own KC-135 data, where each
//               number already carries its public source and how it was read. Re-keyed from it, as the data rule
//               says; the report behind each figure is named in `where`.
// What did not open from a cloud chat, and is not here: the USAF fact sheet (af.mil answers 403; Wikipedia's
// specifications cite it) and the FAA's type certificate for the 707 (so no airspeed limit is reported). Not
// found in any public source, and so set by feel or from the owner's model and Reasoned in the aircraft file: a
// clean stall speed, the times of the flaps and the gear, the spoilers' drag and travel in a roll, the travels of
// the elevator and the ailerons.

const WIKIPEDIA = 'Wikipedia, "Boeing KC-135 Stratotanker" (read 14 December 2026)';
const EASA = 'EASA TCDS E.066, issue 02 (17 March 2023)';
const OPENAP = 'OpenAP (Sun, Hoekstra and Ellerbroek, 2020)';
const CFR = '14 CFR (read 14 December 2026)';
const WAR_WAGON = 'War Wagon, docs/kc135-data.md (bb46391)';
/** The approved plan: its lines, and the numbers the owner gave it. */
const PLAN = 'docs/milestones/6.md';

const SPECS = 'the section "Specifications (KC-135R)"';

// ---- what the airplane is ----

/** The one weight it flies at: "about 125,000 basic weight and 60,000 fuel weight". */
export const WEIGHT = { value: 185000, unit: 'lb', source: PLAN, where: '"The owner\'s answers", answer 1' };
export const OPERATING_EMPTY_WEIGHT = { value: 124000, unit: 'lb', source: WIKIPEDIA, where: `${SPECS}: "Operating empty weight: 124,000 lb"` };
export const WING_SPAN = { value: 130.83, unit: 'ft', source: WAR_WAGON, where: 'section 10.1: AFFDL-TR-77-23, table 1, p. 17 (Wikipedia: "Wingspan: 130 ft 10 in")' };
export const WING_AREA = { value: 2433, unit: 'sq ft', source: WAR_WAGON, where: 'section 10.1: AFFDL-TR-77-23, table 1, p. 17 (Wikipedia: "Wing area: 2,433 sq ft")' };
export const WING_CHORD = { value: 241.88, unit: 'in, the mean', source: WAR_WAGON, where: 'section 10.1: AFFDL-TR-77-23, table 1, p. 17' };
/** At 240,000 lb, estimates labelled so there: Crenshaw's flight-test figures for the KC-135A scaled by weight, the R's engines added. The file scales them by weight again. */
export const INERTIAS_AT_240000 = { value: [2.76, 4.11, 6.74], unit: 'million slug-ft2: roll, pitch, yaw', source: WAR_WAGON, where: 'section 10.3 (from Crenshaw, AFIT GAE/MC/76D-5, tables 3 and 5)' };

// ---- the engine ----

/** Each of the four. 9,786 daN. */
export const STATIC_THRUST = { value: 22000, unit: 'lb, take-off, standing still at sea level', source: EASA, where: 'CFM56-2B1, "Take-off (5 min.)": 9786 daN' };
export const MOST_N1 = { value: 102, unit: '% N1', source: EASA, where: 'CFM56-2B1, the fan\'s most speed: 5280 rpm, 102%' };
export const BYPASS_RATIO = { value: 6.0, unit: 'to 1', source: WAR_WAGON, where: 'section 12: the ICAO engine databank, CFM56-2B-1' };
/** OpenAP's rule for an engine's cruise thrust where none is published: a fifth of the static thrust and 890 N. */
export const CRUISE_THRUST = { value: 4600, unit: 'lb at Mach 0.78 and 35,000 ft', source: OPENAP, where: 'section 5.2, equation 29' };
export const IDLE_THRUST = { value: 0.07, unit: 'of the static thrust, standing still', source: WAR_WAGON, where: 'section 12, "Flight idle": the ICAO databank\'s idle point, 7%; an assumption, labelled there' };
/** An engine must go from flight idle to 95% of its rated take-off thrust in 5 s or less. */
export const SPOOL_UP = { value: 5, unit: 's at the most, flight idle to 95% of the take-off thrust', source: CFR, where: '33.73(b)' };

// ---- the speeds a pilot flies by ----

/** The plan's three stall speeds, Reasoned there: worked from the tunnel's most lift and the one public stall speed. */
export const STALL_CLEAN = { value: 143, unit: 'kt', source: PLAN, where: 'section 3, "Stall"' };
export const STALL_FLAPS_30 = { value: 128, unit: 'kt', source: PLAN, where: 'section 3, "Stall"' };
export const STALL_LANDING = { value: 118, unit: 'kt, gear and flaps 50', source: PLAN, where: 'section 3, "Stall"' };
/** The one public stall speed, a KC-135A's: at 185,000 lb it is 128 knots. */
export const PUBLIC_STALL_FLAPS_30 = { value: 107, unit: 'kt at flaps 30 and 130,000 lb, sea level', source: WAR_WAGON, where: 'section 8.8: quoted in Crenshaw, AFIT GAE/MC/76D-5, p. 45' };
/** The tunnel's most lift, a 0.035-scale model's: clean, and trimmed at flaps 30 and 50. */
export const TUNNEL_MOST_LIFT = { value: [1.08, 1.31, 1.40], unit: 'lift coefficient: clean, flaps 30, flaps 50', source: WAR_WAGON, where: 'sections 6.2 and 6.3: NASA TM 73,250, figure 8; AFFDL-TR-77-23, figure 79' };
export const TOP_SPEED = { value: 504, unit: 'kt', source: WIKIPEDIA, where: `${SPECS}: "Maximum speed: 504 kn", beside "Mach 0.9"; the plan's line takes it as true airspeed at 30,000 ft` };
export const CRUISE_SPEED = { value: 530, unit: 'mph at 30,000 ft', source: WIKIPEDIA, where: `${SPECS}: "Cruise speed: 530 mph ... at 30,000 ft"` };
export const CLIMB = { value: 4900, unit: 'ft/min', source: WIKIPEDIA, where: `${SPECS}: "Rate of climb: 4,900 ft/min"` };
export const CEILING = { value: 50000, unit: 'ft', source: WIKIPEDIA, where: `${SPECS}: "Service ceiling: 50,000 ft"` };

// ---- g, roll and energy ----

/** A transport's: "may not be less than 2.5". */
export const G_LIMIT = { value: 2.5, unit: 'g', source: CFR, where: '25.337(b)' };
export const G_LIMIT_PUSH = { value: 1, unit: 'g, negative', source: CFR, where: '25.337(c): "may not be less than -1.0"' };
export const G_MOST = { value: 2.8, unit: 'g, never over', source: PLAN, where: 'pull request 4, "Done when": "Full back tilt at 280 knots: 2.5 g, never over 2.8"' };
/** War Wagon's band, tuned by the owner on his phone there: 30 degrees of bank within 2 s, a steady roll of 25 to 45 degrees a second. */
export const ROLL_RATE = { value: 30, unit: 'degrees a second at 250 kt', source: PLAN, where: 'section 3, "Roll"' };
export const ZERO_G_ARC = { value: [20, 25], unit: 's of zero g, from 350 kt in and about 1.8 g in the pull', source: WAR_WAGON, where: 'section 13: NASA TM-2005-213162 (the profile itself is secondary, noted there)' };

// ---- what its numbers are from ----

export const LIFT_SLOPE = { value: 0.082, unit: 'lift coefficient a degree', source: WAR_WAGON, where: 'section 6.2: NASA TM 73,250, flaps up (0.083 at flaps 30, 0.079 at 50); section 8.3: 0.0825 in flight, the cruise' };
/**
 * How far the wing is set nose-up on the fuselage, as the simple physics has it: the angle the fuselage is below
 * the air's path when the clean wing makes no lift (the wing's own 2 degrees of incidence, and its camber's
 * share). The tunnel's, the whole model with its tail at 0 degrees; with the tail 6 degrees trailing edge up it
 * read 1.92, and with no tail 3.1 (section 6.2). The one public trim point in flight agrees: about 240,000 lb at
 * 21,000 ft and 622 ft/s with the nose 2.5 degrees up (section 13, G5) is a lift coefficient of 0.42, 5.1 degrees
 * of this file's lift slope, so 2.6 degrees of it are the wing's setting. Milestone 6, feel round 1.
 */
export const WING_SET = { value: 2.71, unit: 'degrees', source: WAR_WAGON, where: 'section 2.1: NASA TM 73,250, figure 8(a), data page 28, the zero-lift angle of the basic configuration, tail at 0 (section 1: the wing\'s incidence, 2 degrees)' };
/** NASA's drag measured in flight on its KC-135A at Mach 0.75, at two lifts: the file's polar is the line through them. */
export const DRAG_IN_FLIGHT = { value: [[0.40, 0.0233], [0.50, 0.0279]], unit: 'lift coefficient and drag coefficient, Mach 0.75', source: WAR_WAGON, where: 'section 9.4: NASA CP-2211 (Lux, 1982), figure 6' };
export const DRAG_RISE = { value: [0.0192, 0.0701], unit: 'drag coefficient at a lift of 0.3: Mach 0.50, Mach 0.95', source: WAR_WAGON, where: 'section 9.1: AFFDL-TR-77-23, figure 43' };
export const DRAG_GEAR = { value: 0.015, unit: 'drag coefficient', source: WAR_WAGON, where: 'section 6.2: NASA TM 73,250, gear down less gear up' };
export const FLAPS_PITCH = { value: -0.14, unit: 'pitching moment coefficient, flaps 50 less clean', source: WAR_WAGON, where: 'section 6.2: NASA TM 73,250' };
/** Crenshaw's flight-test figures in the cruise: pitch damping, roll damping, yaw damping (each a radian), and a sideslip's side force, roll and yaw (each a degree). */
export const FLIGHT_TEST = { value: [-14.65, -0.345, -0.194, -0.0133, -0.0035, 0.0028], unit: 'Cmq, Clp, Cnr a radian; CYb, Clb, Cnb a degree', source: WAR_WAGON, where: 'section 8.3: Crenshaw, AFIT GAE/MC/76D-5, table 3, p. 29, "Cruise 1 F.T."' };
export const FLIGHT_TEST_ALPHA_DAMPING = { value: -6.57, unit: 'a radian', source: WAR_WAGON, where: 'section 8.3: Crenshaw, table 3, p. 29, "Cruise 1 F.T."' };
export const RUDDER = { value: 0.0015, unit: 'yawing moment coefficient a degree', source: WAR_WAGON, where: 'section 7.2: NASA TM 73,250, figure 13' };

// ---- the owner's settings, and the plan's lines ----

export const TRIM_SPEEDS = { value: [275, 180, 180, 158, 149], unit: 'kt: clean, flaps 20, 30, 40, gear and flaps 50', source: PLAN, where: '"The owner\'s answers", answer 7' };
/** The copilot's slowest nose-up trim: the owner's approach speeds, confirmed in pull request 4's chat. */
export const APPROACH_SPEEDS = { value: [187, 158, 158, 158, 149], unit: 'kt: clean, flaps 20, 30, 40, 50', source: PLAN, where: 'section 3, "Approach speeds"; confirmed by the owner, 14 December 2026' };
export const ROTATION = { value: 137, unit: 'kt', source: PLAN, where: '"The owner\'s answers", answer 9' };
export const CLIMBOUT = { value: 170, unit: 'kt', source: PLAN, where: '"The owner\'s answers", answer 9: "a normal four-engine climbout is flown around 170"' };
export const DETENT = { value: 60, unit: '% N1', source: PLAN, where: '"The owner\'s answers", answer 8' };
export const STANDING_LEVEL_WITHIN = { value: 2, unit: 'degrees', source: PLAN, where: 'pull request 4, "Done when", the first line' };
/** "Within 10%": the plan's allowance on the speeds, the g and the roll. */
export const WITHIN = { value: 0.10, unit: 'share', source: PLAN, where: 'pull request 4, "Done when"' };
