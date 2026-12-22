// The real B-26B's book figures, the owner's settings and the plan's, that the B-26B's tests (tests/b26b.test.js)
// check it against or print beside it. New in FSG, milestone 7 (docs/milestones/7.md, pull request 3).
//
// Every number is { value, unit, source, where }: the document it is from, and the table, section or page in it.
// A test fails if one of them does not say. The sources:
//   the flight manual   AN 01-35EB-1, "Pilot's Flight Operating Instructions for Army Models B-26B-1 and -C
//                       Airplanes" (1945), read from its scans by the planning chat (docs/milestones/7.md, section 1)
//   the owner's sheet   docs/milestones/7-data.md: his research sheet of 22 December 2026, each figure with the
//                       source it names (Martin's documents, the AAF's flight tests, NACA's reports) and a label
//   the plan            docs/milestones/7.md: its lines, and the numbers the owner gave it
// What no source gives stays an estimate, and says so in its unit: the g limit, the inertias, the static thrust.

const MANUAL = 'AN 01-35EB-1 (1945)';
const SHEET = 'docs/milestones/7-data.md';
const PLAN = 'docs/milestones/7.md';

// ---- what the airplane is ----

export const WEIGHT = { value: 32100, unit: 'lb', source: PLAN, where: 'the owner\'s answers, 22 December 2026: "32,100 lb"; the sheet\'s recommended weight, 24,000 empty and 8,100 of load' };
export const WING_SPAN = { value: 71.0, unit: 'ft', source: SHEET, where: 'the summary table, "Span": 71 ft 0 in (the Martin Museum\'s spec sheet)' };
export const WING_AREA = { value: 658, unit: 'sq ft', source: SHEET, where: 'the summary table, "Wing area"' };
export const WING_SET = { value: 4.5, unit: 'degrees nose-up on the fuselage', source: SHEET, where: 'the summary table, "Wing incidence": 4.5 degrees to the fuselage\'s centreline (Martin\'s drawings, by the blueprint study)' };
export const INERTIAS = { value: [78600, 99300, 163500], unit: 'slug ft2 about the roll, pitch and yaw axes at 32,100 lb, estimates', source: SHEET, where: 'section 5, "Moments of inertia"' };
export const LIFT_SLOPE = { value: 4.85, unit: 'a radian', source: SHEET, where: 'section 10, "Aerodynamics": Helmbold\'s rule at aspect ratio 7.66' };
export const HORSEPOWER = { value: 2000, unit: 'hp an engine, at takeoff', source: SHEET, where: 'the summary table, "Engines": R-2800-43, 2,000 hp at 2,700 rpm' };
export const FULL_POWER_TO = { value: 2700, unit: 'ft, the height the low blower holds all of the power to', source: SHEET, where: 'section 11, "Engines and propellers" (This Day in Aviation)' };
export const STATIC_THRUST = { value: 7000, unit: 'lb an engine standing still, an estimate', source: SHEET, where: 'the summary table, "Static thrust": an actuator disc at a figure of merit of 0.7' };
export const EFFICIENCY = { value: 0.82, unit: 'of the power, as thrust; set by the top speed', source: PLAN, where: 'section 4, "Thrust": "[0.82] of it thrust"' };
export const IDLE_THRUST = { value: 0.03, unit: 'of the full thrust at idle, the Merlin\'s share', source: PLAN, where: 'section 3: the fleet\'s propeller rule, as the P-51D\'s' };
export const IDLE_RPM = { value: [800, 2700], unit: 'rpm at idle, of the engine\'s most', source: MANUAL, where: 'p. 51 (the plan, section 4, "Gauge")' };
export const PROPELLER = { value: [13.5, 2], unit: 'ft across, and the engine\'s turns for each of the propeller\'s', source: SHEET, where: 'the summary table, "Propeller": Curtiss Electric, 13 ft 6 in, 2:1 reduction' };

// ---- the speeds a pilot flies by ----

export const STALL_CLEAN = { value: 107, unit: 'kt, power off', source: MANUAL, where: 'p. 50: 119 mph at 30,000 lb and 127 at 34,000, so 123 mph at 32,100 lb (the plan, section 4)' };
export const STALL_LANDING = { value: 90, unit: 'kt, gear down and flaps at 40 degrees, power off', source: MANUAL, where: 'p. 50: 100 mph at 30,000 lb and 106 at 34,000, so 103 mph at 32,100 lb (the plan, section 4)' };
export const TOP_SPEED = { value: 241, unit: 'kt true at 5,000 ft', source: SHEET, where: 'the summary table, "Max level speed": 277.5 mph true at 5,000 ft, 31,000 lb, military power, low blower (AAF Eng-47-1675-A)' };
export const TOP_SPEED_HIGH = { value: 261, unit: 'kt true at 16,000 ft, in high blower', source: SHEET, where: 'the summary table, "Max level speed": about 300 mph true at 16,000 ft (AAF FS-M-19-1500-A)' };
export const CLIMB = { value: 1500, unit: 'ft/min at sea level, about', source: SHEET, where: 'the summary table, "Climb, sea level" (the Martin Museum)' };
export const CEILING = { value: 23500, unit: 'ft, the service ceiling', source: SHEET, where: 'the summary table, "Service ceiling" (the Martin Museum)' };
export const NEVER_EXCEED = { value: 307, unit: 'kt', source: MANUAL, where: 'p. 54 (the plan, section 4, "Limits reported"): 353 mph' };
export const FLAP_LIMIT = { value: 161, unit: 'kt with the wing flaps extended, not reported by the game', source: MANUAL, where: 'p. 54, "Airspeed limitations": "185 mph IAS with wing flaps extended"' };
export const GEAR_LIMIT = { value: 143, unit: 'kt while the landing gear is lowered, not reported by the game', source: MANUAL, where: 'p. 54, "Airspeed limitations": "165 mph IAS while lowering landing gear"' };
export const ROTATION = { value: 78, unit: 'kt: full back tilt lifts the nosewheel', source: PLAN, where: 'the owner\'s answers, 22 December 2026; pull request 4 holds it' };
export const LIFTOFF = { value: 103, unit: 'kt at 32,000 lb with the flaps at 30 degrees', source: MANUAL, where: 'p. 53 (the plan, section 1)' };
export const TAKEOFF_OVER_50 = { value: 2310, unit: 'ft to clear 50 ft, at 35,100 lb with 1/2 flap (a B-26F)', source: SHEET, where: 'the summary table, "Takeoff over 50 ft" (AAF Eng-47-1754); no ground roll alone was found' };

// ---- g, energy and roll ----

export const G_LIMIT = { value: 3.0, unit: 'g, an estimate: the manual gives none', source: PLAN, where: 'section 4, "G limit, corner speed"; pull request 3\'s line: "3.0 g within 0.3"' };
export const G_WITHIN = { value: 0.3, unit: 'g either side', source: PLAN, where: 'pull request 3: "Full back tilt at 220 knots: 3.0 g within 0.3"' };
export const G_MOST = { value: 3.3, unit: 'g, never over', source: PLAN, where: 'pull request 3: "never over 3.3"' };
export const G_LIMIT_PUSH = { value: 1, unit: 'g the other way, an estimate', source: PLAN, where: 'section 4: "3.0 up, 1 down"' };
export const TURN_LOSES = { value: 15, unit: 'kt, at least, in a full-back level turn through 180 degrees from 200 kt at full power', source: PLAN, where: 'pull request 3, the energy line' };
export const ROLL_RATE = { value: 27, unit: 'degrees a second, full tilt at 130 kt', source: PLAN, where: 'section 4, "Roll": NACA ARR 5E22, a B-26B-21, read off its plot' };
export const ROLL_RATE_FAST = { value: 31, unit: 'degrees a second at 195 kt', source: PLAN, where: 'pull request 3: "At 195 knots: reported beside NACA\'s 31"' };

// ---- the flaps and the trims ----

export const FLAP_SETTINGS = { value: [0, 10, 20, 30, 40], unit: 'degrees: Up, then the four settings; a flight starts at 30', source: MANUAL, where: 'p. 47, "Set wing flaps 30 degrees for take-off", and p. 81, "flaps deflected 40 degrees (full down)" (the plan, section 1)' };
export const FLAP_SECONDS = { value: 12, unit: 's from closed to full down, give or take 2', source: MANUAL, where: 'p. 14: "in 12 (±2) seconds at a speed of 160 mph"' };
export const GEAR_SECONDS = { value: [12, 18], unit: 's for the gear to come down', source: SHEET, where: 'the summary table, "Gear/flap times" (Martin\'s procedure)' };
export const TRIM_SPEEDS = { value: [174, 145, 135, 130, 122], unit: 'kt the phone level holds: clean, at 10, 20 and 30 degrees, and with the gear down at 40', source: PLAN, where: 'the owner\'s answers, 22 December 2026, and section 1: "174, 145, 135, 130, 122"' };
export const TRIM_WITHIN = { value: 5, unit: 'kt', source: PLAN, where: 'pull request 3: "each within 5"' };
export const APPROACH_FACTOR = { value: 1.2, unit: 'times the stall: the slowest the copilot trims nose-up to', source: PLAN, where: 'section 4, "Approach speeds (Advanced Trim)": the fleet\'s rule (#161)' };
export const CONTROL_TRAVELS = { value: [20, 15, 20, 12, 25], unit: 'degrees: ailerons up and down, elevators up and down, rudder either way', source: PLAN, where: 'section 4, "Control travels": the sheet (the E&M manual by Johnsen) and NACA ARR L4K07' };

// ---- the plan's lines ----

export const STANDING_LEVEL_WITHIN = { value: 2, unit: 'degrees', source: PLAN, where: 'pull request 3: "It stands level within 2°"' };
export const WITHIN = { value: 0.10, unit: 'of the reference', source: PLAN, where: 'pull request 3: "each within 10%"' };
