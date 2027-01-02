// The real SPAD XIII's figures, the owner's settings and the plan's, that the SPAD's tests (tests/spad13.test.js)
// check it against or print beside it. New in FSG, milestone 10 (docs/milestones/10.md, pull request 4).
//
// Every number is { value, unit, source, where }: the document it is from, and the table or section in it. A test
// fails if one of them does not say. The sources:
//   the owner's sheet   docs/milestones/10-data.md: his research sheet of 2 January 2027, each figure with the
//                       source it names (McCook Field's 1918 flight test, Loftin's NASA SP-468, the Phoenix
//                       airplane's restorers) and a tag
//   the plan            docs/milestones/10.md: its lines, and the numbers the owner gave it
// What no source gives stays an estimate, and says so in its unit: the g limit, the roll rate, the inertias, the
// static thrust, the wing's setting.

const SHEET = 'docs/milestones/10-data.md';
const PLAN = 'docs/milestones/10.md';

// ---- what the airplane is ----

export const WEIGHT = { value: 1852, unit: 'lb', source: PLAN, where: '"The SPAD\'s numbers": "1,852 lb, one weight"; the sheet\'s 1,669 lb and 183 lb of fuel' };
export const WING_SPAN = { value: 26.3, unit: 'ft', source: SHEET, where: 'section 5, "Sizes": span 8.020 m (McCook Field)' };
export const WING_AREA = { value: 227, unit: 'sq ft', source: SHEET, where: 'section 5, "Sizes": wing area 21.09 sq m (McCook Field, Loftin)' };
export const WING_SET = { value: 3.5, unit: 'degrees nose-up on the fuselage, an estimate', source: PLAN, where: '"The SPAD\'s numbers": "about 1.25 degrees (McCook: 1.5 upper, 1 lower), plus what its thin cambered section needs, an estimate": 1.25 and 2.25' };
export const INERTIAS = { value: [620, 860, 1190], unit: 'slug ft2 about the roll, pitch and yaw axes, estimates', source: SHEET, where: 'section 8, "Proposed inputs"' };
export const LIFT_SLOPE = { value: 3.6, unit: 'a radian', source: SHEET, where: 'section 8, "Proposed inputs": a low aspect ratio biplane' };
export const HORSEPOWER = { value: 220, unit: 'hp', source: PLAN, where: '"The SPAD\'s numbers": "Hispano-Suiza 8Be, 220 hp, not supercharged"' };
export const EFFICIENCY = { value: 0.69, unit: 'of the power, as thrust', source: PLAN, where: '"The SPAD\'s numbers": "about 69% efficiency"' };
export const STATIC_THRUST = { value: 900, unit: 'lb standing still, an estimate', source: PLAN, where: '"The SPAD\'s numbers": "900 lb standing"' };
export const IDLE_THRUST = { value: 0.05, unit: 'of the full thrust at idle', source: PLAN, where: '"The SPAD\'s numbers": "idle 5%"' };
export const PROPELLER = { value: [0.75, 1725], unit: 'of the engine\'s speed, and rpm at full power', source: PLAN, where: '"The SPAD\'s numbers": "Propeller drawn at 0.75 of engine speed, 1,725 rpm at full power"' };
export const CONTROL_TRAVELS = { value: [25, 20, 25], unit: 'degrees: the elevator up and down, the rudder either way; estimates the model was built to', source: SHEET, where: 'section 7, "Control travels and hinges"' };

// ---- the speeds a pilot flies by, and the plan's lines ----

export const STALL = { value: [47, 57], unit: 'kt at idle, slowing a knot a second', source: PLAN, where: 'PR 4, "Done": "Stall at idle, a knot a second: 47 to 57 knots" (Loftin\'s 49 knots at 1,807 lb, McCook\'s 56 at 2,036)' };
export const STALL_PLANNED = { value: 52, unit: 'kt, the plan\'s starting number, which failed the plan\'s own g line', source: PLAN, where: '"The SPAD\'s numbers": "Stall 52 knots"' };
export const STALL_FILE = { value: 50, unit: 'kt, the file\'s, Loftin\'s 56 mph at this weight', source: PLAN, where: 'PR 4, "As built": the stall speed' };
export const FLYING_AGAIN = { value: 2, unit: 's after letting go', source: PLAN, where: 'PR 4, "Done": "Let go, it is flying again within 2 s"' };
export const TOP_SPEED = { value: [104, 128], unit: 'kt at 500 ft', source: PLAN, where: 'PR 4, "Done": "Top speed at 500 ft: 104 to 128 knots" (116 knots at sea level, within 10%)' };
export const CLIMB = { value: 6.5, unit: 'minutes to 6,500 ft', source: SHEET, where: 'section 8, "Flights to check it against" (McCook Field, at 2,036 lb)' };
export const CEILING = { value: 18400, unit: 'ft, the service ceiling', source: SHEET, where: 'section 8, "Flights to check it against" (McCook Field, at 2,036 lb)' };
export const NEVER_EXCEED = { value: 165, unit: 'kt, reported and never enforced', source: SHEET, where: 'section 8, "Proposed inputs"' };
export const PHONE_LEVEL = { value: 90, unit: 'kt, the one speed the phone level holds', source: PLAN, where: 'the owner\'s answers, 2 January 2027: the phone level holds 90 knots, always' };
export const PHONE_LEVEL_WITHIN = { value: 2, unit: 'kt', source: PLAN, where: 'PR 4, "Done": "Phone level holds 90 knots within 2 knots, as a mean over its swings, in level flight"' };
export const APPROACH = { value: 65, unit: 'kt, flown with back tilt held', source: PLAN, where: 'the owner\'s answers, 2 January 2027: the approach is 65 knots, "Hold back tilt"' };
export const APPROACH_WITHIN = { value: 3, unit: 'kt', source: PLAN, where: 'PR 4, "Done": "Held by a steady hand it stays within 3 knots"' };
export const G_LIMIT = { value: 5, unit: 'g, an estimate, reported and never enforced', source: PLAN, where: '"The SPAD\'s numbers": "G limit 5"' };
export const G_AT_110 = { value: [4.5, 5.5], unit: 'g with full back tilt at 110 knots', source: PLAN, where: 'PR 4, "Done": "Full back tilt at 110 knots gives 4.5 to 5.5 g; held at 80 it stalls"' };
export const ROLL_RATE = { value: 45, unit: 'degrees a second at 90 knots, an estimate', source: PLAN, where: '"The SPAD\'s numbers": "Roll about 40 to 50 degrees a second at 90 knots"' };
export const ROLL_WITHIN = { value: 0.15, unit: 'of the file\'s roll rate', source: PLAN, where: 'PR 4, "Done": "Full roll tilt at 90 knots: within 15% of its file\'s roll rate"' };
export const LOOP_ENTRY = { value: 115, unit: 'kt', source: PLAN, where: 'PR 4, "Done": "A loop entered at 115 knots goes over the top"' };
