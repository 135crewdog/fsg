// The real P-51D's book figures, and the plan's, that the P-51D's tests (tests/p51d.test.js) check it against or
// print beside it. New in FSG, milestone 5 (docs/milestones/5.md, pull request 3: "The book figures read from
// sources that open, each recorded").
//
// Every number is { value, unit, source, where }: the document it is from, and the table, figure, section or page
// in it. A test fails if one of them does not say. The book's were read on 10 December 2026 from copies that
// opened from a cloud chat:
//   the flight handbooks   scans at https://archive.org/details/01-60-jf-1-foi-p-51-h (tables and figures read off
//                          the page images; the words from the scans' text)
//   Loftin, NASA SP-468    https://ntrs.nasa.gov/citations/19850023776
//   NACA Report 868        https://ntrs.nasa.gov/citations/19930090943
//   NACA RM L6J25          https://ntrs.nasa.gov/citations/20050019329
//   Wikipedia              https://en.wikipedia.org/wiki/North_American_P-51_Mustang
// What did not open, or was not found, stays Reasoned in the plan and is not here as a book figure: a top speed
// at sea level (wwiiaircraftperformance.org's flight tests are behind a captcha), the P-51D's elevator and
// aileron travels, its gear and flap times, and its three-point angle. The lines the plan wrote for those are
// here as the plan's.

/** T.O. 1F-51D-1, "Flight Handbook, USAF Series F-51D", 20 January 1954. */
const HANDBOOK = 'T.O. 1F-51D-1 (20 January 1954)';
/** L. K. Loftin, "Quest for Performance: The Evolution of Modern Aircraft", NASA SP-468, 1985. */
const LOFTIN = 'NASA SP-468 (Loftin, 1985)';
/** T. A. Toll, "Summary of Lateral-Control Research", NACA Report 868, 1947. */
const NACA_868 = 'NACA Report 868 (1947)';
/** "Flight Measurements of the Directional Stability and Control of a P-51D Airplane ...", NACA RM L6J25, 1946. */
const NACA_RM = 'NACA RM L6J25 (1946)';
const WIKIPEDIA = 'Wikipedia, "North American P-51 Mustang" (read 10 December 2026)';
/** The approved plan: its lines, and the numbers the owner gave it. */
const PLAN = 'docs/milestones/5.md';
/** JSBSim's own P-51D, whose wheels and inertias are borrowed until the model's are measured. */
const JSBSIM = 'JSBSim v1.3.3, aircraft/p51d/p51d.xml';

const SPECS = 'the section "Specifications (P-51D Mustang)"';

// ---- what the airplane is ----

/** The one weight it flies at. The handbook: "The normal gross weight of the airplane with no external load is approximately 9000 pounds." */
export const WEIGHT = { value: 9200, unit: 'lb', source: WIKIPEDIA, where: `${SPECS}: "Gross weight: 9,200 lb"` };
export const HANDBOOK_WEIGHT = { value: 9000, unit: 'lb, about, with no external load', source: HANDBOOK, where: 'section I, "Airplane Gross Weight", p. 1' };
export const WING_SPAN = { value: 37.0, unit: 'ft', source: HANDBOOK, where: 'section I, p. 1: "Wing span ... 37 feet"' };
export const WING_AREA = { value: 235, unit: 'sq ft', source: WIKIPEDIA, where: `${SPECS}: "Wing area: 235 sq ft" (Loftin's table III has 233, NACA RM L6J25 240)` };
/** War emergency power: all the game's throttle has. The handbook's Military Power is 1,490 hp. */
export const POWER = { value: 1720, unit: 'hp, at war emergency power', source: WIKIPEDIA, where: `${SPECS}: "1,490 hp at 3,000 rpm; 1,720 hp at WEP"` };
/** The height the supercharger holds war emergency power to. */
export const CRITICAL_HEIGHT = { value: 19300, unit: 'ft', source: LOFTIN, where: 'chapter 5, p. 129: "1505 horsepower under war emergency conditions at the critical altitude of 19 300 feet"' };
/** The most the propeller gives, standing still: set by the takeoff in the planning flights. */
export const STATIC_THRUST = { value: 4500, unit: 'lb', source: PLAN, where: 'section 3, "Power": 4,500 lb static thrust, set by the takeoff' };
/** The engine's speed, and the propeller's share of it. */
export const ENGINE_RPM = { value: 3000, unit: 'rpm, at takeoff, military and war emergency power', source: HANDBOOK, where: 'section V, figure 5-1, sheet 1, p. 66' };
export const IDLE_RPM = { value: [650, 700], unit: 'rpm, the throttle against its idle stop', source: HANDBOOK, where: 'section II, p. 31: "idle engine at 650 to 700 rpm"' };
export const REDUCTION_GEAR = { value: 2.09, unit: 'engine turns to one of the propeller', source: NACA_RM, where: 'p. 3, "General Specifications and Dimensions": "Gear ratio ... 2.09:1"' };

/** Where JSBSim's own P-51D has its centre of gravity and its tyres, in of its own frame (x aft, y right, z up), the legs at full length. */
export const JSBSIM_CG = { value: [96.5, 0, -9], unit: 'in, JSBSim\'s structural frame', source: JSBSIM, where: 'mass_balance, location "CG"' };
export const JSBSIM_MAIN_WHEEL = { value: [78, 71, -89.5], unit: 'in, JSBSim\'s structural frame (the right wheel; the left at y -71)', source: JSBSIM, where: 'ground_reactions, RIGHT_MLG' };
export const JSBSIM_TAIL_WHEEL = { value: [282, 0, -47], unit: 'in, JSBSim\'s structural frame', source: JSBSIM, where: 'ground_reactions, TAIL_LG' };
/** The real tailwheel's steering, which the game's is five times. */
export const TAILWHEEL_STEERING = { value: 6, unit: 'degrees right or left, with the stick aft of neutral', source: HANDBOOK, where: 'section I, p. 21: "steering through connecting cables is possible up to 6 degrees right or left by use of the rudder pedals"' };

// ---- the speeds a pilot flies by ----

/** The plan's stall speeds, and the handbook's, power off at 9,000 lb: 101 mph is 87.8 knots and 94 mph 81.7. */
export const STALL_CLEAN = { value: 88, unit: 'kt', source: PLAN, where: 'section 3, "Stall", and pull request 3\'s line' };
export const STALL_LANDING = { value: 82, unit: 'kt, gear and full flaps', source: PLAN, where: 'section 3, "Stall", and pull request 3\'s line' };
export const HANDBOOK_STALL_CLEAN = { value: 101, unit: 'mph indicated, power off, gear and flaps up, 9,000 lb', source: HANDBOOK, where: 'section VI, figure 6-1, "Stall Speeds", p. 72' };
export const HANDBOOK_STALL_LANDING = { value: 94, unit: 'mph indicated, power off, gear down and flaps 45 degrees, 9,000 lb', source: HANDBOOK, where: 'section VI, figure 6-1, "Stall Speeds", p. 72' };
/** The plan's top speeds. Low down is Reasoned: no source that opened gives one. High up is Loftin's 437 mph, 380 knots. */
export const TOP_SPEED_LOW = { value: 325, unit: 'kt at sea level', source: PLAN, where: 'section 3, "Top speed", and pull request 3\'s line (Reasoned: about 375 mph low down, from memory)' };
export const TOP_SPEED_HIGH = { value: 380, unit: 'kt true at 25,000 ft', source: PLAN, where: 'section 3, "Top speed", and pull request 3\'s line' };
export const LOFTIN_TOP_SPEED = { value: 437, unit: 'mph at 25,000 ft', source: LOFTIN, where: 'appendix A, table III, p. 484, and chapter 5, p. 130: "A typical maximum speed was 437 miles per hour at 25 000 feet"' };
/** The climb, reported: Wikipedia's, with no weight or power given, and the handbook's at Military Power. */
export const CLIMB = { value: 3200, unit: 'ft/min', source: WIKIPEDIA, where: `${SPECS}: "Rate of climb: 3,200 ft/min"` };
export const HANDBOOK_CLIMB = { value: 2400, unit: 'ft/min at sea level, Military Power (61 in. Hg, 3,000 rpm), 175 mph, 10,200 lb or less', source: HANDBOOK, where: 'appendix, figure A-6, sheet 2, p. 107' };
export const HANDBOOK_CLIMB_SPEED = { value: 170, unit: 'mph indicated', source: HANDBOOK, where: 'section II, p. 34: "Allow airspeed to build up to 170 mph for normal climb"' };

// ---- limits, and how it handles ----

export const G_LIMIT = { value: 8, unit: 'g, clean, at 8,000 lb', source: HANDBOOK, where: 'section V, p. 68: "a maximum positive load factor of 8 G and a maximum negative load factor of 4 G"' };
export const G_LIMIT_PUSH = { value: 4, unit: 'g, negative, clean, at 8,000 lb', source: HANDBOOK, where: 'section V, p. 68, the same sentence' };
/** The plan's 440 knots is this 505 mph, 439 knots. */
export const AIRSPEED_LIMIT = { value: 505, unit: 'mph indicated, up to 9,000 ft', source: HANDBOOK, where: 'section V, p. 65: "the maximum permissible airspeed (505 mph) up to 9000 feet"' };
/** The plan's roll, and NACA's: the P-51B's curve (the D's wing and sealed ailerons), its best, read off the chart to about 2 degrees a second. */
export const ROLL_RATE = { value: 95, unit: 'deg/s at 260 kt, full tilt', source: PLAN, where: 'section 3, "Roll", and pull request 3\'s line' };
export const NACA_ROLL_RATE = { value: 94, unit: 'deg/s at its best, 300 to 330 mph indicated (261 to 287 kt), 50 lb on the stick, 10,000 ft, the P-51B', source: NACA_868, where: 'figure 47, p. 40 (about 90 deg/s at 260 mph and 87 at 390)' };
export const DRAG_CLEAN = { value: 0.0163, unit: 'zero-lift drag coefficient', source: LOFTIN, where: 'appendix A, table III, p. 484, and chapter 5, p. 130' };
export const BEST_GLIDE = { value: 14.6, unit: 'lift over drag, at its best', source: LOFTIN, where: 'appendix A, table III, p. 484, and chapter 5, p. 130' };
/** How it stalls: the warning, mph above the stall, "by a slight elevator buffet". */
export const STALL_WARNING = { value: [3, 4], unit: 'mph above the stall, power off', source: HANDBOOK, where: 'section VI, p. 71: "some warning is given about 3 to 4 mph above the stall by a slight elevator buffet"' };

// ---- the plan's own numbers ----

/** Phone level holds these: clean, at 1/2, with gear and Full (the owner, 9 December 2026). */
export const TRIM_SPEEDS = { value: [220, 140, 105], unit: 'kt: clean, flaps 1/2, gear and flaps Full', source: PLAN, where: '"The owner\'s answers", answer 2, and section 3, "Trim speeds"' };
/** The copilot's slowest nose-up trim: the approach speeds, 1.2 times the stall. The handbook's pattern has 120 mph, 104 knots, over the edge of the field. */
export const APPROACH_SPEEDS = { value: [105, 100, 100], unit: 'kt: clean, flaps 1/2, flaps Full', source: PLAN, where: 'section 3, "Approach speeds"' };
/** Line 1: how it stands. */
export const STANDING_NOSE_UP = { value: [11, 13], unit: 'degrees', source: PLAN, where: 'pull request 3, the first line' };
export const STANDING_TAIL_SHARE = { value: [0.10, 0.20], unit: 'of the weight, on the tailwheel', source: PLAN, where: 'pull request 3, the first line' };
/** "Within 10%": the plan's allowance on the speeds, the g and the roll. */
export const WITHIN = { value: 0.10, unit: 'share', source: PLAN, where: 'pull request 3, "Done when"' };
