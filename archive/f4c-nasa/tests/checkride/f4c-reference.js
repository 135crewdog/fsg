// The F-4C's reference numbers: what the aircraft file (aircraft/f4c/) is built from and its checkride
// (tests/f4c.test.js, tests/f4c-aero.test.js, tests/model.test.js) is checked against. New in FSG, milestone 3 (docs/milestones/3.md, pull request 3);
// each later pull request adds the numbers it uses.
//
// Every number is { value, unit, source, where }: the report or manual it is from, and the table, figure,
// section or file in it. A test fails if one of them does not say. None of these is ours: a number we chose
// ourselves lives in the aircraft file, with its reason, and is not a reference.

/** NASA CR-2144: Heffley and Jewell, "Aircraft Handling Qualities Data", 1972, section IV, the F-4C. https://ntrs.nasa.gov/citations/19730003312 */
const CR_2144 = 'NASA CR-2144';
/**
 * AFWAL-TR-80-3141 Part III (Mitchell, Myers, Teper and Johnston, Systems Technology, Inc., December 1980; DTIC
 * ADA101648), appendix I, "F-4J Extended Angle-of-Attack Simulation Model". Its tables and equations are in
 * aircraft/f4c/data/afwal-f4j.json, which is where the aerodynamics' own numbers live; only the few numbers a
 * test names are here. Pages are the PDF's; the printed page is 16 less.
 */
const AFWAL = 'AFWAL-TR-80-3141 Part III';
/** The F-4C flight manual. */
const FLIGHT_MANUAL = 'T.O. 1F-4C-1 (1 October 1970)';
/** The owner's model as Wings measured it: the model's origin is the centre of gravity. */
const WINGS = '135crewdog/wings, commit 6d689b7';
const CARD = 'src/sim/cards/f4c.js';

export const WING_AREA = { value: 530, unit: 'sq ft', source: CR_2144, where: 'table IV-2' };
export const WING_SPAN = { value: 38.67, unit: 'ft', source: CR_2144, where: 'table IV-2 and figure IV-2' };
export const WING_CHORD = { value: 16.04, unit: 'ft', source: CR_2144, where: 'table IV-2' };

/** The one weight the F-4C flies at: clean, about 60% internal fuel. */
export const WEIGHT = { value: 38924, unit: 'lb', source: CR_2144, where: 'table IV-2' };
export const ROLL_INERTIA = { value: 25002, unit: 'slug-ft2', source: CR_2144, where: 'table IV-2 (Ixx, body axes)' };
export const PITCH_INERTIA = { value: 122193, unit: 'slug-ft2', source: CR_2144, where: 'table IV-2 (Iyy, body axes)' };
export const YAW_INERTIA = { value: 139767, unit: 'slug-ft2', source: CR_2144, where: 'table IV-2 (Izz, body axes)' };
/** Positive in the usual sense: the airplane's long axis of mass points nose down. */
export const CROSS_INERTIA = { value: 2177, unit: 'slug-ft2', source: CR_2144, where: 'table IV-2 (Ixz, body axes)' };

/** The centre of gravity at that weight, as a share of the mean chord ("C.G. (MGC) .289" at each of the nine clean conditions). */
export const CG_PERCENT_CHORD = { value: 28.9, unit: '% of the chord', source: CR_2144, where: 'table IV-2 (C.G., the nine clean flight conditions)' };

// The aerodynamics at low speed (pull request 5a): AFWAL's model.
/** The point AFWAL's moment tables are taken about ("Xref, reference center of gravity"). */
export const AFWAL_REFERENCE_CENTRE = { value: 31, unit: '% of the chord', source: AFWAL, where: 'Table 5, PDF p.35' };
/** The one height AFWAL's model was made for. */
export const AFWAL_REFERENCE_HEIGHT = { value: 15000, unit: 'ft', source: AFWAL, where: 'Table 5, PDF p.35' };
/** The stabilator's travel, trailing edge down positive: "21 up, 9 down". */
export const STABILATOR_TRAVEL = { value: [-21, 9], unit: 'degrees, trailing edge down positive', source: AFWAL, where: 'Table 6, PDF p.36' };
/** Each aileron goes down only ("0 up, 30 down"); on the F-4J the other wing's spoiler goes up 1.433 times as far ("delta sp = 1.433 delta a"; "43 up"). */
export const AILERON_TRAVEL = { value: 30, unit: 'degrees down', source: AFWAL, where: 'Table 6, PDF p.36' };
export const AFWAL_SPOILER_PER_AILERON = { value: 1.433, unit: 'degrees of spoiler for each degree of aileron', source: AFWAL, where: 'section D, PDF p.34, and Table 6, PDF p.36' };
/** The F-4C's own: the ailerons 30 degrees down and the spoilers 45 up (pull request 6; AFWAL's F-4J has 1.433, above). */
export const SPOILER_PER_AILERON = { value: 1.5, unit: 'degrees of spoiler for each degree of aileron', source: FLIGHT_MANUAL, where: 'section I, "Lateral control system": the ailerons "travel downward 30 degrees", "The spoilers travel 45 degrees upward": 45/30' };
export const RUDDER_TRAVEL = { value: 30, unit: 'degrees each way', source: AFWAL, where: 'Table 6, PDF p.36' };
/** The clean F-4's wing rock, and the nose slice that follows it, as AFWAL quotes the F-4E's stall tests (its reference 8), in true angle of attack. */
export const WING_ROCK_ALPHA = { value: [19, 22], unit: 'degrees of angle of attack', source: AFWAL, where: 'section G, PDF p.59' };
export const NOSE_SLICE_ALPHA = { value: [22, 25.5], unit: 'degrees of angle of attack', source: AFWAL, where: 'section G, PDF p.59' };

/** The thrust line: tilted so the exhaust goes down and aft, and passing above the centre of gravity, so power pushes the nose down. */
export const THRUST_TILT = { value: 5.25, unit: 'degrees', source: CR_2144, where: 'table IV-2 (the thrust line\'s inclination)' };
export const THRUST_LINE_ABOVE_CG = { value: 0.37, unit: 'ft', source: CR_2144, where: 'table IV-2 (the thrust line\'s offset, given as -0.37 ft)' };

/** Each engine, sea level, standing still. "The J79-15 engine is rated at 10,900 pounds thrust at Mil power, while Max power is rated at 17,000." */
export const MIL_THRUST = { value: 10900, unit: 'lb', source: FLIGHT_MANUAL, where: 'section I, the engines' };
export const MAX_THRUST = { value: 17000, unit: 'lb', source: FLIGHT_MANUAL, where: 'section I, the engines' };

/** Where the tyres meet the runway with the airplane standing: feet forward, right and down from the centre of gravity. */
const WHEEL_UNIT = 'ft forward, right and down from the centre of gravity';
export const NOSE_WHEEL = { value: [19.75, 0, 6.4], unit: WHEEL_UNIT, source: WINGS, where: `${CARD}, wheels_ft.nose` };
export const LEFT_MAIN_WHEEL = { value: [-3.52, -8.96, 6.4], unit: WHEEL_UNIT, source: WINGS, where: `${CARD}, wheels_ft.left` };
export const RIGHT_MAIN_WHEEL = { value: [-3.52, 8.96, 6.4], unit: WHEEL_UNIT, source: WINGS, where: `${CARD}, wheels_ft.right` };
/** The middle of each engine's exit. Fore and aft and sideways the file's thrust points are here; in height they are CR-2144's thrust line. */
export const LEFT_ENGINE_EXIT = { value: [-16.16, -2.17, 0.61], unit: WHEEL_UNIT, source: WINGS, where: `${CARD}, nozzles_ft[0]` };
export const RIGHT_ENGINE_EXIT = { value: [-16.16, 2.17, 0.61], unit: WHEEL_UNIT, source: WINGS, where: `${CARD}, nozzles_ft[1]` };
/**
 * The middle of the two speedbrake panels, fully open, on the centreline: where their drag acts. Measured from the
 * owner's model (models/f4c.glb, to 0.0.83 the same file as Wings') by models/measure.mjs; Wings' card has the same figure.
 * tests/model.test.js holds this number to the model, and the aircraft file's speedbrake point to it (pull request 7).
 */
export const SPEEDBRAKE_PANELS = { value: [-5.99, 0, 2.49], unit: WHEEL_UNIT, source: WINGS, where: `models/f4c.glb, measured by models/measure.mjs (speedbrakeAt); ${CARD}, speedbrake_ft` };
/** Gear up or down. Wings' figure: the flight manual gives none. */
export const GEAR_SECONDS = { value: 4, unit: 's', source: WINGS, where: 'src/sim/sim.js, GEAR_SECONDS' };

// CR-2144's nine clean flight conditions (pull request 5, second half): its conditions 2 to 10, in that order,
// 38,925 lb, centre of gravity at 28.9% of the chord, level flight. Pages are the PDF's; the printed page is 6
// less. The transfer functions the checkride lays the airplane's responses beside (Tables IV-4, IV-14 and
// IV-15) are too many numbers to repeat here: they are read from the record, aircraft/f4c/data/cr2144-f4c.json,
// and tests/f4c-conditions.test.js holds every list below to that record.
const NINE = 'conditions 2 to 10';
export const CONDITION_MACH = { value: [0.8, 1.1, 0.9, 0.6, 0.9, 1.2, 1.5, 2.15, 1.8], unit: 'Mach', source: CR_2144, where: `table IV-2 (M), PDF p.88; ${NINE}` };
export const CONDITION_HEIGHT = { value: [0, 0, 15000, 35000, 35000, 35000, 45000, 45000, 55000], unit: 'ft', source: CR_2144, where: `table IV-2 (H), PDF p.88; ${NINE}` };
/** Trim angle of attack, from the fuselage reference line. */
export const CONDITION_TRIM_ALPHA = { value: [0.3, -0.3, 0.5, 9.4, 2.6, 1.6, 2.6, 1.4, 3.3], unit: 'degrees', source: CR_2144, where: `table IV-2 (ALPHA), PDF p.88; ${NINE}` };
/** Trim stabilator, trailing edge down positive: read from the plot at each condition's Mach number on its height's curve (the plot reads to about 0.1 degree, 0.4 where it is steep). */
export const CONDITION_TRIM_STABILATOR = { value: [0.43, -0.5, -0.23, -4.36, -1.99, -3.79, -6.89, -7.34, -9.58], unit: 'degrees, trailing edge down positive', source: CR_2144, where: `the trim plot (figure IV-8), PDF p.77; ${NINE}` };
/** The trimmed drag coefficient, read from the plot the same way (the plot reads to about 3%). */
export const CONDITION_DRAG = { value: [0.0175, 0.0414, 0.0226, 0.0921, 0.0336, 0.0487, 0.0477, 0.0381, 0.0476], unit: 'drag coefficient', source: CR_2144, where: `the CL and CD plot (figure IV-9), PDF p.78; ${NINE}` };
/** Stabilator for each g in a steady pull at constant speed, augmentation off, its size (the stabilator goes trailing edge up). */
export const CONDITION_STABILATOR_PER_G = { value: [0.867, 0.827, 1.29, 4.54, 2.99, 3.64, 5.65, 6.08, 8.44], unit: 'degrees per g', source: CR_2144, where: `table IV-12 (DE/G), PDF p.104; ${NINE}` };
/** The quick pitch swing (the short period), augmentation off: its damping ratio and its frequency. */
export const CONDITION_PITCH_DAMPING = { value: [0.393, 0.324, 0.308, 0.259, 0.224, 0.162, 0.102, 0.0645, 0.065], unit: 'damping ratio', source: CR_2144, where: `table IV-4 (Z(DET)2), PDF p.90; ${NINE}` };
export const CONDITION_PITCH_FREQUENCY = { value: [4.44, 7.99, 4.24, 1.41, 2.85, 5.43, 5.39, 6.54, 4.84], unit: 'rad/s', source: CR_2144, where: `table IV-4 (W(DET)2), PDF p.90; ${NINE}` };
/** The Dutch roll, augmentation off: its damping ratio and its frequency. */
export const CONDITION_DUTCH_ROLL_DAMPING = { value: [0.125, 0.134, 0.0972, 0.0881, 0.0491, 0.0727, 0.067, 0.0731, 0.0535], unit: 'damping ratio', source: CR_2144, where: `table IV-14 (Z(DET)1), PDF p.106; ${NINE}` };
export const CONDITION_DUTCH_ROLL_FREQUENCY = { value: [4.01, 6.21, 3.45, 1.83, 2.43, 3.57, 3.23, 2.93, 2.58], unit: 'rad/s', source: CR_2144, where: `table IV-14 (W(DET)1), PDF p.106; ${NINE}` };
/** The spiral: its root, 1/s (positive dies away; condition 8's is the one that grows, doubling in 3,868 s). */
export const CONDITION_SPIRAL_ROOT = { value: [0.00469, 0.00568, 0.00848, 0.0173, 0.00969, 0.00187, -0.000179, 0.000558, 0.000226], unit: '1/s', source: CR_2144, where: `table IV-14 (1/T(DET)1), PDF p.106; ${NINE}` };
/** The "tuck": at conditions 2, 4 and 6 the slow speed-and-height swing is replaced by a slow divergence. Seconds for a speed error to double, stick fixed. */
export const TUCK_SECONDS_TO_DOUBLE = { value: [18.4, 11.3, 15.2], unit: 's, at conditions 2, 4 and 6', source: CR_2144, where: 'table IV-12 (TUCK(2)), PDF p.104' };

// For the numbers that are only reported, with no pass or fail.
/** Wings' F-4C: the speed it holds with the phone at neutral, which FSG's neutral trim is set for (src/sim/aircraft/f4c.js). */
export const WINGS_NEUTRAL_SPEED = { value: 350, unit: 'kt', source: WINGS, where: `${CARD}, neutral_speed_kt` };
/** Wings' F-4C, full right stick from level flight at sea level: the roll rate averaged from 1.5 to 3 s in. */
export const WINGS_ROLL_RATE_250 = { value: 102, unit: 'deg/s', source: WINGS, where: 'tests/checkride.test.js, "GRADED: roll rate": the row "at 250 kt true, sea level" of a run at that commit' };
export const WINGS_ROLL_RATE_400 = { value: 180, unit: 'deg/s', source: WINGS, where: `${CARD}, roll_rate_dps at roll_rate_at_kt (400 kt, sea level); its checkride flies 180` };
/** Wings' engine, from a slam at idle: to MIL thrust, and to full afterburner. */
export const WINGS_SECONDS_TO_MIL = { value: 4.5, unit: 's', source: WINGS, where: 'its checkride (tests/checkride.test.js); the figure is as docs/milestones/3.md, pull request 3, has it' };
export const WINGS_SECONDS_TO_FULL_AFTERBURNER = { value: 6.3, unit: 's', source: WINGS, where: 'its checkride (tests/checkride.test.js); the figure is as docs/milestones/3.md, pull request 3, has it' };
/** The engine speed of the run-up before takeoff: above it the brakes may not hold. Not re-read from the manual for this file. */
export const RUN_UP_RPM = { value: 85, unit: '% rpm', source: FLIGHT_MANUAL, where: 'the run-up before takeoff; the figure is as docs/milestones/3.md, pull request 3, has it, and its page is still to be read into this file' };

// The jet's own flight controls (pull request 6): CR-2144's figures IV-3 to IV-7, PDF p.71 to 75 (printed 65
// to 69), as aircraft/f4c/data/cr2144-f4c.json has them ("control_system", "feel_system_schematic",
// "figures.feel_system_parameters", "stability_augmentation"); and the flight manual where it says more.
const FIG_3 = 'figure IV-3 (the control system), PDF p.71';
const FIG_4 = 'figure IV-4 (the feel system), PDF p.72';
const FIG_7 = 'figure IV-7 (the stability augmentation), PDF p.75';
export const STICK_INERTIA = { value: 0.0369, unit: 'lb s2/in', source: CR_2144, where: `${FIG_3} and ${FIG_4}` };
export const STICK_DAMPING = { value: 0.208, unit: 'lb s/in', source: CR_2144, where: `${FIG_3} and ${FIG_4}` };
export const BELLOWS_SPRING = { value: 0.0157, unit: 'lb/in for each lb of qB PBF', source: CR_2144, where: `${FIG_3} and ${FIG_4}` };
export const BELLOWS_PRESSURE_SPRING = { value: 0.0569, unit: 'lb/in for each lb of qB PBF', source: CR_2144, where: `${FIG_3} and ${FIG_4}` };
export const VISCOUS_DAMPER = { value: 3.03, unit: 'lb s/in, off its stop', source: CR_2144, where: FIG_4 };
export const BOBWEIGHT = { value: 5.35, unit: 'lb/g', source: CR_2144, where: `${FIG_3} and ${FIG_4}` };
export const BOBWEIGHT_STATION = { value: 39.3, unit: 'ft ahead of the centre of gravity', source: CR_2144, where: `${FIG_3} and ${FIG_4}` };
export const PITCH_GEARING = { value: -3.36, unit: 'degrees of stabilator for each inch of stick, aft positive', source: CR_2144, where: FIG_3 };
export const ACTUATOR_LAG = { value: 0.05, unit: 's', source: CR_2144, where: `${FIG_3} (the stabilator); ${AFWAL}, Figure 4, PDF p.37, has the same on every lateral surface` };
export const LATERAL_FEEL = { value: 2.96, unit: 'lb/in', source: CR_2144, where: FIG_3 };
export const LATERAL_GEARING = { value: 6.25, unit: 'degrees of aileron for each inch of stick', source: CR_2144, where: FIG_3 };
export const PITCH_DAMPER = { value: [0.15, 1], unit: 'rad of stabilator for each rad/s, through K s / (s + a): [K, a]', source: CR_2144, where: FIG_7 };
export const ROLL_DAMPER = { value: -0.265, unit: 'rad of aileron for each rad/s of roll rate', source: CR_2144, where: FIG_7 };
export const ROLL_DAMPER_OUT_ABOVE = { value: 1.5, unit: 'lb of sideways stick force', source: FLIGHT_MANUAL, where: 'section IV, "Force transducer": "A lateral stick force of approximately 1.5 pounds closes a force switch ... the roll rate gyro signal in stab aug ... [is] cut out"' };
export const YAW_DAMPER = { value: [3, 0.5, 0.0168], unit: 'rad of rudder: K s / (s + a) on the yaw-rate gyro [K, a], and per ft/s2 of the lateral accelerometer', source: CR_2144, where: `${FIG_7}; the record notes that the 3 could read .3 on the scan` };
export const YAW_GYRO_TILT = { value: -1.5, unit: 'degrees', source: CR_2144, where: `${FIG_7}: rG = r cos(-1.5 deg) + p sin(-1.5 deg)` };
export const LATERAL_ACCELEROMETER = { value: [9.9, -0.39], unit: 'a\'y = ay + 9.9 r-dot - 0.39 p-dot (ft)', source: CR_2144, where: `${FIG_7}: "lateral accelerometer at F.S. 198.0 and W.L. 23.0"` };
export const YAW_DAMPER_AUTHORITY = { value: 5, unit: 'degrees of rudder', source: FLIGHT_MANUAL, where: 'section I, "Aileron rudder interconnect (ARI)": "the yaw stab aug (5°) rudder authority"' };
export const INTERCONNECT_GAIN = { value: [-0.69, -0.46], unit: 'rad of rudder for each rad of aileron, augmentation on and off', source: CR_2144, where: FIG_3 };
export const INTERCONNECT_LIMIT = { value: [15, 10], unit: 'degrees of rudder, augmentation on and off', source: FLIGHT_MANUAL, where: 'section I, "Aileron rudder interconnect (ARI)": "The limits of the system are 15° of rudder displacement when ... in the stability augmentation ... mode, and 10° ... when the stab aug switch is disengaged"' };
export const INTERCONNECT_BELOW_KNOTS = { value: 230, unit: 'kt', source: FLIGHT_MANUAL, where: 'section IV, the aileron-rudder interconnect: "When the flap control switch is down, and airspeed is below approximately 230 knots"' };
export const SPOILER_TRAVEL = { value: 45, unit: 'degrees up', source: FLIGHT_MANUAL, where: 'section I, "Lateral control system": "The spoilers travel 45 degrees upward from a flush contour position"' };
export const SPOILER_PER_AILERON_CR = { value: 1.87, unit: 'degrees of spoiler for each degree of aileron', source: CR_2144, where: FIG_3 };
/** NASA CR-2144's pull per g, bobweight loop closed, augmentation off: sea level Mach 0.8 and 35,000 ft Mach 0.9 (conditions 2 and 6). */
export const PULL_PER_G = { value: [12.5, 12.2], unit: 'lb/g', source: CR_2144, where: 'table IV-12 (FST/G), PDF p.104, conditions 2 and 6' };
/** The flight manual's g limit at this weight, up to Mach 0.72: what full back tilt is sized to (docs/milestones/3.md, pull request 6). */
export const G_LIMIT = { value: 8.5, unit: 'g (clean, at 37,500 lb, up to Mach 0.72)', source: FLIGHT_MANUAL, where: 'section V, "Operating limitations", figure 5-1 (instrument markings, the accelerometer), p.5-2: "POSITIVE LOAD FACTOR (G) LIMITS MAXIMUM CLEAN SUBSONIC (M= 0.72 OR LESS) AT COMBAT DESIGN GROSS WEIGHT - 37,500 POUNDS 8.5G" (lines 29679 to 29687)' };
/** CR-2144's most lift at 450 knots at sea level, as docs/milestones/3.md works it out. */
export const MOST_G_AT_450 = { value: 7.9, unit: 'g', source: CR_2144, where: 'its maximum lift, as docs/milestones/3.md, pull request 6, gives it' };
/** Wings' F-4C, full back tilt at sea level, and full right tilt at 600 knots: as docs/milestones/3.md quotes them. */
export const WINGS_G_AT_FULL_TILT = { value: [3.0, 5.7, 8.3], unit: 'g at 250, 350 and 450 kt', source: WINGS, where: 'its checkride, as docs/milestones/3.md, pull request 6, quotes it' };
export const WINGS_NEGATIVE_G = { value: -3, unit: 'g', source: WINGS, where: 'as docs/milestones/3.md, pull request 6, quotes it' };
export const WINGS_ROLL_RATE_600 = { value: 183, unit: 'deg/s', source: WINGS, where: 'its checkride, as docs/milestones/3.md, pull request 6, quotes it' };

// Low and slow (pull request 7): CR-2144's power approach (its condition 1), the flight manual's flaps,
// stall, takeoff and landing, its F-4E appendix (a different engine and weight), and Wings' feel numbers.
const PA = 'tables IV-1 and IV-2, condition 1 (the power approach), PDF p.76 and p.88';
export const POWER_APPROACH_WEIGHT = { value: 33197, unit: 'lb', source: CR_2144, where: PA };
export const POWER_APPROACH_KNOTS = { value: 136, unit: 'kt (true and calibrated, sea level)', source: CR_2144, where: PA };
export const POWER_APPROACH_ALPHA = { value: 11.7, unit: 'degrees', source: CR_2144, where: PA };
export const POWER_APPROACH_STABILATOR = { value: -9.1, unit: 'degrees, trailing edge down positive', source: CR_2144, where: PA };
export const POWER_APPROACH_LIFT = { value: 0.915, unit: 'lift coefficient', source: CR_2144, where: 'table IV-1, PDF p.76' };
export const POWER_APPROACH_DRAG = { value: 0.242, unit: 'drag coefficient', source: CR_2144, where: 'table IV-1, PDF p.76' };
/** CR-2144's inertias at condition 1 (the file flies the clean ones at every weight). */
export const POWER_APPROACH_INERTIAS = { value: [23669, 117506, 133730, 1575], unit: 'slug-ft2 (Ixx, Iyy, Izz, Ixz)', source: CR_2144, where: 'table IV-2, condition 1, PDF p.88' };
export const FULL_FLAP_STALL = { value: [122, 126], unit: 'KCAS at 38,000 lb, full flaps, gear down, the nose slice ("26 to 30 units")', source: FLIGHT_MANUAL, where: 'section VI, figure 6-1, "Stall characteristics, F-4C": its chart is headed "POWER-ON STALL SPEEDS"' };
export const FULL_FLAP_STALL_WEIGHT = { value: 38000, unit: 'lb', source: FLIGHT_MANUAL, where: 'section VI, figure 6-1, its example' };
/** The owner's own figure, kept from Wings (CLAUDE.md, "Flying": "rotation at 150 knots"). */
export const ROTATION_SPEED = { value: 150, unit: 'kt: the nosewheel lifts, takeoff flaps, full afterburner, stick full back', source: WINGS, where: `${CARD}, rotate_kt: the owner's figure, which CLAUDE.md keeps ("rotation at 150 knots")` };
export const FLY_OFF_ATTITUDE = { value: [10, 12], unit: 'degrees nose up', source: FLIGHT_MANUAL, where: 'section II, "Normal takeoff": "pitch attitude must be controlled to maintain a 10 to 12 nose high attitude for aircraft fly-off"' };
export const F4E_NOSEWHEEL_LIFTOFF = { value: [167, 55000], unit: 'kt at lb (2,000 ft, 20 C, 27% of the chord)', source: FLIGHT_MANUAL, where: 'its F-4E appendix (T.O. 1F-4C-1-1), figure B2-8, the sample problem' };
export const ON_SPEED_UNITS = { value: 19.2, unit: 'units of angle of attack', source: FLIGHT_MANUAL, where: 'section VI, "Landing": "The optimum indicated AOA for approach is 19.2 units"; section I, the angle-of-attack system: "approach (19.2 units)"' };
export const F4E_APPROACH = { value: [138, 32000, 2], unit: 'kt at lb, and kt more for each 1,000 lb', source: FLIGHT_MANUAL, where: 'its F-4E appendix (T.O. 1F-4C-1-1), figure B8-1, the sample problem; section II, "Heavy gross weight landing": "approximately 2 knots for each 1000-pound increase"' };
export const HALF_FLAP_APPROACH_MORE = { value: 12, unit: 'kt over full flaps, on speed', source: FLIGHT_MANUAL, where: 'section II, "Half-flap landing": "an approximate 12 knot increase in final approach speed"' };
export const F4E_LANDING_ROLL = { value: [7700, 30000], unit: 'ft at lb, without the drag chute, wet (RCR 14), 2,000 ft, 15 C', source: FLIGHT_MANUAL, where: 'its F-4E appendix (T.O. 1F-4C-1-1), figure B8-2, the sample problem' };
export const FLAPS_DOWN_SECONDS = { value: 8, unit: 's', source: FLIGHT_MANUAL, where: 'section I, "Wing flaps": "Normal flap extension will be accomplished within 8 seconds"' };
export const FLAPS_UP_SECONDS = { value: 6, unit: 's', source: FLIGHT_MANUAL, where: 'section I, "Wing flaps": "retraction will be accomplished within 6 seconds"' };
export const NOSEWHEEL_STEERING_UNTIL = { value: 70, unit: 'kt', source: FLIGHT_MANUAL, where: 'section II, "Normal takeoff": "The rudder becomes effective for steering at approximately 70 knots"' };
export const NOSEWHEEL_STEERING_LIMIT = { value: 70, unit: 'degrees each way', source: FLIGHT_MANUAL, where: 'section I, "Nose gear steering": "The limit of the nose gear steering system is 70 on each side of center"' };
/** Wings' F-4C, as docs/milestones/3.md, pull request 7, quotes its checkride. */
const WINGS_PR7 = 'its checkride, as docs/milestones/3.md, pull request 7, quotes it';
export const WINGS_TAKEOFF = { value: [174, 1700], unit: 'kt and ft: liftoff speed and ground roll, full flaps', source: WINGS, where: WINGS_PR7 };
export const WINGS_LEAN = { value: [0.09, -0.16, -0.36], unit: 'tilt for level flight at 250, 450 and 600 kt (back positive)', source: WINGS, where: WINGS_PR7 };
export const WINGS_SPEEDBRAKE_SECONDS = { value: 1.5, unit: 's', source: WINGS, where: WINGS_PR7 };
export const WINGS_IDLE_SLOWDOWN = { value: [76, 22, 5], unit: 's from 400 to 250 kt at idle, boards in and out; degrees the nose drops as they open', source: WINGS, where: WINGS_PR7 };

// The edge (pull request 10): the flight manual's section VI, "Flight characteristics" (its words are quoted at each
// number; "line" is the line in the text of T.O. 1F-4C-1 the checkride's references were read from), AFWAL's
// validation (section G) and Wings' F-4C at its stall.
const STALLS = 'section VI, "Stalls", "1-G Stalls"';
export const BUFFET_ONSET_ABOVE_STALL = { value: 40, unit: 'kt above the stall', source: FLIGHT_MANUAL, where: `${STALLS}: "Onset of buffet normally occurs approximately 40 knots before the stall (around 14 units AOA), and increases from light to moderate preceding the stall" (line 37792)` };
export const WING_ROCK_FROM = { value: [10, 30], unit: 'kt above the stall it starts; degrees of bank either way it can reach at the stall', source: FLIGHT_MANUAL, where: `${STALLS}: "Wing rock generally is unpredictable, but starts about 10 knots prior to the stall and can progress to as much as ± 30 degrees of bank at the stall. If aileron and rudder inputs are avoided during any stall or stall approach, wing rock onset may be delayed or may not occur at all" (lines 37800 to 37805)` };
export const STALL_UNITS = { value: [26, 30], unit: 'units of angle of attack: the nose slice', source: FLIGHT_MANUAL, where: `${STALLS}: "The angle of attack at stall will normally vary between 26 and 30 units. The stall is characterized by a yawing (nose slicing) motion in either direction" (line 37806)` };
export const STALL_RECOVERY_UNITS = { value: [5, 10], unit: 'units of angle of attack, the stick forward, ailerons and rudder neutral', source: FLIGHT_MANUAL, where: `${STALLS}: "Recovery, if initiated rapidly, is effected by positioning the stick forward (5 to 10 units angle of attack) while maintaining neutral ailerons and rudder" (line 37812)` };
export const AILERON_WRONG_WAY = { value: -1, unit: 'the way full right aileron rolls it near the stall: -1, left, opposite to that intended', source: FLIGHT_MANUAL, where: 'section VI, "Adverse Yaw": "At very high AOA\'s near stall, aileron inputs cause increased adverse yaw and a roll opposite to that intended" (line 37416); "Left aileron produces a right yaw, and right aileron produces left yaw" (section VI, "Accelerated Stalls")' };
export const RUDDER_ROLLS = { value: 1, unit: 'the way right rudder rolls it at high angle of attack: +1, right, with the rudder', source: FLIGHT_MANUAL, where: 'section VI, "Dihedral Effect": "Attempts to yaw the airplane with rudder will produce roll in the same direction as the rudder input ... The use of rudder is the best and safest means of rolling the aircraft at high AOA" (lines 37397 to 37400)' };
export const STALL_HEIGHT_LOSS = { value: 3000, unit: 'ft at least', source: FLIGHT_MANUAL, where: 'section VI, the warning after figure 6-2: "Loss of at least 3000 feet altitude should be anticipated" (line 38091)' };
export const SPIN_HEIGHT_PER_TURN = { value: [1500, 2000], unit: 'ft a turn (oscillatory spin)', source: FLIGHT_MANUAL, where: 'section VI, "Upright spins", "Recoverable Mode (Oscillatory)": "The altitude loss in an oscillatory spin will average 1500 to 2000 feet per turn" (line 38314)' };
export const SPIN_YAW_RATE = { value: [20, 100], unit: 'deg/s, the yaw rate\'s swing in an oscillatory spin', source: FLIGHT_MANUAL, where: 'section VI, "Recoverable Mode (Oscillatory)": "The oscillations in yaw rate can vary between 20 and 100 degrees per second" (line 38261)' };
export const WING_ROCK_TIME_HISTORY = { value: [21, 11, 30, 60, 2.5, 3, 21, 6.3, 21, 24, 1.4, 6], unit: 'angle of attack, then sideslip, bank (degrees), roll rate, yaw rate (deg/s) peak to peak and the period (s): flight test, then simulation; all augmentation off, controls fixed (the simulation after a pulse of aileron)', source: AFWAL, where: 'section G, PDF p.59 (its figures 30 and 31, PDF p.61 and 62)' };
export const WIND_UP_TURN_DEPARTURE = { value: [8, 1.5, 2.5], unit: 's shown, and s before its end that the attitude rolls and yaws away, read from the picture; the figure gives no speed, height, load factor, angle of attack or controls, only silhouettes 0.5 s apart', source: AFWAL, where: 'section G, PDF p.63 ("Both aircraft depart from a wind-up turn to the left") and its figure 34, PDF p.66: about 16 silhouettes each, about 8 s, the attitude going in the last 1.5 to 2.5 s' };
/** Wings' F-4C at its stall, as docs/milestones/3.md, pull request 10, quotes its checkride. */
export const WINGS_STALL = { value: [135, 21, 17, 1357], unit: 'kt; the nose from 21 to 17 degrees up; ft/min sinking', source: WINGS, where: 'its checkride, as docs/milestones/3.md, pull request 10, quotes it' };

// The numbers (pull request 11). The limits are the flight manual's section V, "Operating limitations" ("line" is
// the line in the text of T.O. 1F-4C-1 the checkride's references were read from); the anchors of the engines'
// thrust are CR-2144's (tools/f4c-thrust.mjs reads them from aircraft/f4c/data/cr2144-f4c.json).
const LIMITS = 'section V, "Operating limitations"';
export const AIRSPEED_LIMIT = { value: [750, 30000, 710], unit: 'kt from sea level to ft; kt above it', source: FLIGHT_MANUAL, where: `${LIMITS}, figure 5-5 (engine airspeed limits), p.5-5: "SEA LEVEL TO 30,000 FEET ... POINT AT WHICH DUCT TEMP HI LIGHT ILLUMINATES (121°C), OR 750 KNOTS WHICHEVER OCCURS FIRST"; "30,000 FEET AND UP ... OR 710 KNOTS WHICHEVER OCCURS FIRST" (lines 30192 to 30213)` };
export const GEAR_LIMIT = { value: [250, 2], unit: 'kt, g (0 to +2.0)', source: FLIGHT_MANUAL, where: `${LIMITS}, figure 5-6 (systems operation limitations), p.5-6: "LANDING GEAR EXTENDED 250 KNOTS 0 TO +2.0 G" (lines 30334 to 30338; the text's "0 TO • 2.0 G" read as +2.0)` };
export const FLAPS_LIMIT = { value: [250, 2], unit: 'kt, g (0 to +2.0)', source: FLIGHT_MANUAL, where: `${LIMITS}, figure 5-6 (systems operation limitations), p.5-6: "WING FLAPS FULLY OR PARTIALLY EXTENDED 250 KNOTS 0 TO +2.0 G" (lines 30340 to 30344; "0 TO - 2.0 G" in the text, the same row as the gear's)` };
/** The glide, engines out: "The aircraft will glide approximately 6 nautical miles for every 5000 feet of altitude. The recommended glide airspeed is 215 knots." */
export const GLIDE = { value: [6, 5000, 215], unit: 'nm for every ft; kt', source: FLIGHT_MANUAL, where: 'section III, "Glide distance" (lines 20393 to 20398)' };
/** The fastest of CR-2144's conditions: Mach 1.1 at sea level, as true airspeed (its VTO, 1,228 ft/s), and Mach 2.15 at 45,000 ft. */
export const FASTEST_AT_SEA_LEVEL = { value: 728, unit: 'kt true (Mach 1.1)', source: CR_2144, where: 'table IV-2 (condition 3: M 1.1, VTO 1,228 ft/s = 727.6 kt), PDF p.88; the plan\'s "728 knots at sea level"' };
