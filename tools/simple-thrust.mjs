// How a simple airplane's engine's thrust changes with speed and height: the tables of its engine file
// between the two "THRUST TABLES" marks (three for a jet with an afterburner, two for a propeller or a fan), worked
// out here and nowhere by hand. New in FSG, milestone 3
// re-planned (docs/milestones/3-replan.md, pull request 3), after the NASA F-4C's tools/f4c-thrust.mjs (in
// archive/f4c-nasa/ since version 0.0.28), which does the same for that airplane from NASA's drag.
//
//   node tools/simple-thrust.mjs            print the tables
//   node tools/simple-thrust.mjs --write    write them into the engine files
// tests/f4c.test.js, tests/p51d.test.js, tests/kc135r.test.js, tests/b26b.test.js, tests/f35a.test.js and
// tests/spad13.test.js work them out again and hold each engine file to them, character for character.
//
// The plan (docs/milestones/3-replan.md, section 1): "Thrust is JSBSim's turbine and `direct` thruster for
// every airplane, jet or propeller: a table shaped like that engine's thrust, times the throttle." And for the
// F-4C: "Thrust falls off with speed and height by a plain rule, borrowing the data-built table where
// the top speeds need it." The plain rule alone meets both top speeds (tests/f4c.test.js flies them), so
// nothing is borrowed.
//
// The rule for a jet is Wings' (135crewdog/wings, src/sim/engine.js, thrust, commit 6d689b7), which the owner
// flew: "Thrust thins with the air. With speed, a turbojet's MIL thrust sags a little and then recovers as ram
// air packs the intake; afterburner thrust climbs steeply with it."
//   with height   the air's density over its sea-level density, to the power 0.7
//   MIL           times 1 - 0.2 M + 0.25 M squared
//   afterburner   times 1 + 0.35 M squared
//   idle          5% of MIL
//   the Mach number counts up to 2.5, and no further
//
// The rule for a propeller (milestone 5, docs/milestones/5.md, section 2, "A propeller on the simple physics", and
// pull request 3) is the textbook one: a propeller turns the engine's power into thrust, so its thrust is the
// power it delivers over the airspeed, and standing still it is what the disc can hold.
//   moving        thrust = efficiency x power / true airspeed (Anderson, "Aircraft Performance and Design",
//                 chapter 3: the power available from a propeller is the shaft power times its efficiency, and
//                 power is thrust times speed; Reasoned, from memory, as the plan has it)
//   standing      never more than the static thrust, the airplane's own number, set by its takeoff
//   with height   a supercharged piston engine holds its power up to a critical height and loses it above with
//                 the air's density (Anderson, the same chapter: Reasoned, from memory): all of it up to
//                 `fullToFt`, then the density over the density there. The static thrust goes as the power to
//                 the 2/3 and the density to the 1/3: the actuator disc's (momentum theory, Rankine and Froude:
//                 thrust cubed = 2 x density x disc area x power squared).
//   idle          a small share of the full thrust everywhere. A windmilling propeller's drag is not modelled.
// It goes into the same turbine, with no afterburner: the game's whole throttle runs from idle to full power.
// The tables need the true airspeed of a Mach number: the standard atmosphere's speed of sound at that height.
// A propeller's thrust changes fastest at low speed, so its rows are closer there than a jet's.
//
// The rule for a fan (milestone 6, docs/milestones/6.md, section 2, "A fan engine's thrust", and pull request 4): a
// high-bypass fan loses thrust steadily with speed, where Wings' turbojet sags a little and recovers. It is Bartel
// and Young's ("Simplified Thrust and Fuel Consumption Models for Modern Two-Shaft Turbofan Engines", Journal of
// Aircraft, 2008), as printed in the OpenAP paper (Sun, Hoekstra and Ellerbroek, "OpenAP: An Open-Source Aircraft
// Performance Model for Air Transportation Studies and Simulations", Aerospace 2020, 7, 104, CC BY 4.0:
// https://www.mdpi.com/2226-4310/7/8/104, section 5.2, equations 17 to 23 and 29; Verified: read from its PDF on 14
// December 2026), and put together as War Wagon flies it (135crewdog/warwagon, src/sim/engine.js, maxThrust and
// idleThrust, commit bb46391, the owner's own tanker; its docs/flight-model.md, section 6, says why):
//   take-off      the share of the static thrust by Mach number, the air's pressure and the bypass ratio (the
//                 paper's 17 to 21), up to 10,000 ft
//   en route      a share of the thrust in the cruise, by the pressure over the cruise's and the Mach number over
//                 the cruise's (22 and 23), from 30,000 ft up; never a Mach number under 0.2, which the equation
//                 was not made for (War Wagon's floor)
//   between       a straight line in the air's pressure from the one at 10,000 ft to the other at 30,000 ft. The
//                 paper's own two climb segments (24 to 28) take a climb rate and a ratio of calibrated airspeeds,
//                 which a trajectory tool has and an engine table has not
//   in the cruise a fifth of the static thrust and 890 N (29): no rated cruise thrust is public for this engine
//   idle          a small share of the static thrust at that height, less the drag of the air the idling engine
//                 swallows (its flow, slug/s at sea level, thinner with the air's density, times the true airspeed):
//                 so at speed an idling fan holds the airplane back a little, as a big fan does. War Wagon's rule,
//                 and its two numbers, each an estimate labelled there; the owner flew it without the drag first
//                 and found it "far too slippery". JSBSim's turbine adds up a negative idle thrust as it is
//                 (FGTurbine.cpp, Run, v1.3.3: read)
// The table's density height is the height the pressure is taken at: a standard day, always.
//
// How it goes into JSBSim's turbine (src/models/propulsion/FGTurbine.cpp, Run, v1.3.3): its three tables are
// fractions, by Mach number and density height. Idle thrust is the MIL rating times the idle table. Thrust at
// MIL is that plus (the rating less the idle thrust) times the MIL table; so the MIL table here is written as
// (m - i) / (1 - i), where m is the rule's MIL fraction and i its idle fraction, and the thrust at MIL comes
// out as the rule's. Full afterburner is the afterburner rating times its table. Between the tables' heights
// (every 10,000 ft, as JSBSim's own engines have them) JSBSim reads straight lines.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const inRepo = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));

/** The standard atmosphere's density over its sea-level density at a height, ft (the troposphere, then the even-temperature layer above 36,089 ft). */
export function densityRatio(heightFt) {
  const h = heightFt * 0.3048, T0 = 288.15;
  if (h <= 11000) { const T = T0 - 0.0065 * h; return (T / T0) ** (5.25588 - 1); }
  return (216.65 / T0) ** (5.25588 - 1) * Math.exp((-9.80665 * (h - 11000)) / (287.053 * 216.65));
}

/** The standard atmosphere's pressure over its sea-level pressure at a height, ft (the same two layers). */
export function pressureRatio(heightFt) {
  const h = heightFt * 0.3048, T0 = 288.15;
  if (h <= 11000) return ((T0 - 0.0065 * h) / T0) ** 5.25588;
  return (216.65 / T0) ** 5.25588 * Math.exp((-9.80665 * (h - 11000)) / (287.053 * 216.65));
}

/** The standard atmosphere's speed of sound at a height, ft/s (1,116.45 at sea level; even above 36,089 ft). */
export function speedOfSoundFps(heightFt) {
  const h = heightFt * 0.3048, T = h <= 11000 ? 288.15 - 0.0065 * h : 216.65;
  return Math.sqrt(1.4 * 287.053 * T) / 0.3048;
}

/**
 * The propeller's rule: the fraction of the static thrust at a Mach number and a height, at full power and at
 * idle. `horsepower` at the shaft and `efficiency` of the propeller, moving; `staticLb` the most it gives, standing
 * still at sea level; `fullToFt` the height the engine holds all of its power to; `idle` the share of it at idle.
 */
export const propeller = ({ horsepower, efficiency, staticLb, fullToFt, idle }) => (mach, heightFt) => {
  const sigma = densityRatio(heightFt), power = Math.min(1, sigma / densityRatio(fullToFt));
  const standing = power ** (2 / 3) * sigma ** (1 / 3), speed = Math.max(mach, 0) * speedOfSoundFps(heightFt);
  const mil = speed > 0 ? Math.min(standing, (efficiency * horsepower * 550 * power) / (speed * staticLb)) : standing;
  return { idle: idle * mil, mil };
};

/**
 * The fan's rule: the fraction of the static thrust at a Mach number and a height, at full power and at idle.
 * `staticLb` each engine's thrust standing still at sea level and `bypass` its bypass ratio; `cruise` where the
 * en-route equation's reference is (its thrust, lb, Mach number and height); `takeoffToFt` and `enRouteFromFt` the
 * heights the two equations are used to and from; `idle` the share of the static thrust at idle and `idleFlow` the
 * idling engine's air, slug/s at sea level.
 */
export const fan = ({ staticLb, bypass, cruise, takeoffToFt, enRouteFromFt, idle, idleFlow }) => {
  // OpenAP's equations 17 to 21: the take-off thrust over the static thrust, by the pressure ratio and the Mach number.
  const takeoff = (delta, mach) => {
    const g0 = 0.0606 * bypass + 0.6337;
    const a = -0.4327 * delta ** 2 + 1.3855 * delta + 0.0472;
    const z = 0.9106 * delta ** 3 - 1.7736 * delta ** 2 + 1.8697 * delta;
    const x = 0.1377 * delta ** 3 - 0.4374 * delta ** 2 + 1.3003 * delta;
    return a - (0.377 * (1 + bypass)) / Math.sqrt((1 + 0.82 * bypass) * g0) * z * mach + (0.23 + 0.19 * Math.sqrt(bypass)) * x * mach ** 2;
  };
  // Equations 22 and 23: the en-route thrust over the cruise thrust, by the pressure over the cruise's and the Mach number over the cruise's.
  const enRoute = (delta, mach) => {
    const m = Math.max(mach, 0.2) / cruise.mach;
    return (cruise.lb / staticLb) * ((-0.4204 * m + 1.0824) * Math.log(delta / pressureRatio(cruise.ft)) + m ** -0.11);
  };
  const low = pressureRatio(takeoffToFt), high = pressureRatio(enRouteFromFt);
  const full = (mach, heightFt) => {
    const delta = pressureRatio(heightFt), m = Math.max(mach, 0);
    if (heightFt <= takeoffToFt) return takeoff(delta, m);
    if (heightFt >= enRouteFromFt) return enRoute(delta, m);
    return takeoff(low, m) + (enRoute(high, m) - takeoff(low, m)) * (low - delta) / (low - high);
  };
  return (mach, heightFt) => ({
    idle: idle * full(0, heightFt) - (idleFlow * densityRatio(heightFt) * Math.max(mach, 0) * speedOfSoundFps(heightFt)) / staticLb,
    mil: full(mach, heightFt),
  });
};

/** Wings' rule: the fractions of the two ratings at a Mach number and a height. */
export function wingsJet(mach, heightFt) {
  const m = Math.min(Math.max(mach, 0), 2.5), lapse = densityRatio(heightFt) ** 0.7;
  const mil = lapse * (1 - 0.2 * m + 0.25 * m * m);
  return { idle: 0.05 * mil, mil, afterburner: lapse * (1 + 0.35 * m * m) };
}

/** The tables' Mach numbers (the last is where Wings' rule stops counting: JSBSim holds a table's last row) and density heights, ft. */
export const MACHS = [0, 0.2, 0.4, 0.6, 0.8, 1.0, 1.2, 1.4, 1.6, 1.8, 2.0, 2.2, 2.4, 2.5];
export const HEIGHTS = [-10000, 0, 10000, 20000, 30000, 40000, 50000, 60000];

/** A propeller's rows: closer at low speed, where its thrust changes fastest, and no further than Mach 1. */
export const PROPELLER_MACHS = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0];

/**
 * The P-51D's Merlin and propeller (aircraft/p51d/Engines/Merlin.xml has where each number came from): 1,720 hp
 * held to 19,300 ft, a propeller that turns 80% of it into thrust, 4,500 lb standing still, 3% of it at idle.
 */
export const MERLIN = { horsepower: 1720, efficiency: 0.8, staticLb: 4500, fullToFt: 19300, idle: 0.03 };

/**
 * The B-26B's R-2800-43 and its propeller, each of the two (aircraft/b26b/Engines/R2800.xml has where each number
 * came from): 2,000 hp held to 2,700 ft, a propeller that turns 82% of it into thrust, 7,000 lb standing still, 3% of
 * it at idle. Milestone 7, pull request 3: the propeller's rule as the Merlin has it, unchanged.
 */
export const R2800 = { horsepower: 2000, efficiency: 0.82, staticLb: 7000, fullToFt: 2700, idle: 0.03 };

/**
 * The SPAD XIII's Hispano-Suiza 8Be and its propeller (aircraft/spad13/Engines/HS8Be.xml has where each number came
 * from): 220 hp, with no supercharger, so less with the air's density from sea level up; a propeller that turns 69%
 * of it into thrust, 900 lb standing still, 5% of it at idle. Milestone 10, pull request 4: the propeller's rule as
 * the Merlin has it, unchanged.
 */
export const HS8BE = { horsepower: 220, efficiency: 0.69, staticLb: 900, fullToFt: 0, idle: 0.05 };

/** A fan's rows: every tenth of a Mach number to 1. A tanker goes no faster. */
export const FAN_MACHS = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0];

/**
 * The KC-135R's F108 (aircraft/kc135r/Engines/F108.xml has where each number came from): 22,000 lb standing still
 * and a bypass ratio of 6.0; the cruise thrust OpenAP's rule gives, 4,600 lb, at Mach 0.78 and 35,000 ft; the
 * take-off equation to 10,000 ft and the en-route one from 30,000; 7% of the static thrust at idle, less the drag
 * of 5.1 slug/s of air.
 */
export const F108 = { staticLb: 22000, bypass: 6.0, cruise: { lb: 4600, mach: 0.78, ft: 35000 }, takeoffToFt: 10000, enRouteFromFt: 30000, idle: 0.07, idleFlow: 5.1 };

/**
 * Every simple airplane's engine: its file, its rule, and what its tables are fractions of. A jet's are the
 * three (`says.afterburner`); a propeller's the two, on its own rows (`machs`), written to two decimals; a fan's
 * the two, on its own rows, with its own words for its idle (`says.idleIs`).
 */
export const ENGINES = {
  'aircraft/f4c/Engines/J79.xml': { rule: wingsJet, says: { mil: '10,900 lb', afterburner: '17,000 lb' } },
  'aircraft/p51d/Engines/Merlin.xml': { rule: propeller(MERLIN), machs: PROPELLER_MACHS, says: { full: '4,500 lb', idle: '3%' } },
  'aircraft/kc135r/Engines/F108.xml': { rule: fan(F108), machs: FAN_MACHS, says: { full: '22,000 lb', idleIs: '7% of the rule\'s static thrust at that height, less the drag of the air the idling engine swallows' } },
  'aircraft/b26b/Engines/R2800.xml': { rule: propeller(R2800), machs: PROPELLER_MACHS, says: { full: '7,000 lb', idle: '3%' } },
  // The F-35A's F135 (milestone 8, docs/milestones/8.md, pull request 3): the jet's rule as the J79 has it, unchanged, on its own two ratings.
  'aircraft/f35a/Engines/F135.xml': { rule: wingsJet, says: { mil: '28,000 lb', afterburner: '43,000 lb' } },
  // The SPAD XIII's Hispano-Suiza 8Be (milestone 10, docs/milestones/10.md, pull request 4): the propeller's rule, unchanged.
  'aircraft/spad13/Engines/HS8Be.xml': { rule: propeller(HS8BE), machs: PROPELLER_MACHS, says: { full: '900 lb', idle: '5%' } },
};

/** Four decimals, as JSBSim's own tables are written. */
export const DIGITS = 4;

/**
 * The tables of an engine, as { columns, rows: [[mach, ...cells]] }, rounded as they are written: the three of a
 * jet with an afterburner on the jets' rows, or, for a rule with no afterburner, the two on the rows given.
 */
export function thrustTables(rule, machs = MACHS) {
  const table = (cell) => ({ columns: HEIGHTS, rows: machs.map((mach) => [mach, ...HEIGHTS.map((h) => Number(cell(rule(mach, h)).toFixed(DIGITS)))]) });
  return {
    IdleThrust: table((f) => f.idle),
    MilThrust: table((f) => (f.mil - f.idle) / (1 - f.idle)),
    ...(rule(0, 0).afterburner === undefined ? null : { AugThrust: table((f) => f.afterburner) }),
  };
}

export function asXml(tables, says) {
  const SAY = says.afterburner ? {
    IdleThrust: `idle thrust, a fraction of the MIL rating (${says.mil}): 5% of the rule's MIL thrust`,
    MilThrust: `MIL thrust: the rule's fraction of ${says.mil}, written as JSBSim adds it to the idle thrust (tools/simple-thrust.mjs)`,
    AugThrust: `full afterburner thrust, a fraction of ${says.afterburner}`,
  } : {
    IdleThrust: `idle thrust, a fraction of the static thrust (${says.full}): ${says.idleIs ?? `${says.idle} of the rule's thrust at full power`}`,
    MilThrust: `thrust at full power: the rule's fraction of ${says.full}, written as JSBSim adds it to the idle thrust (tools/simple-thrust.mjs)`,
  };
  // A jet's rows are written to one decimal, as they always were; rows closer than that to two.
  const lines = [];
  for (const name of Object.keys(tables)) {
    const { columns, rows } = tables[name], digits = rows.every(([mach]) => Number(mach.toFixed(1)) === mach) ? 1 : 2;
    lines.push(`  <!-- ${SAY[name]}. Rows: Mach. Columns: density height, ft. -->`);
    lines.push(`  <function name="${name}">`, '   <table>', '    <independentVar lookup="row">velocities/mach</independentVar>', '    <independentVar lookup="column">atmosphere/density-altitude</independentVar>', '    <tableData>');
    lines.push(`         ${' '.repeat(digits - 1)}${columns.map((h) => String(h).padStart(8)).join('')}`);
    for (const [mach, ...v] of rows) lines.push(`     ${mach.toFixed(digits)} ${v.map((x) => x.toFixed(DIGITS).padStart(8)).join('')}`);
    lines.push('    </tableData>', '   </table>', '  </function>', '');
  }
  return lines.join('\n');
}

export const MARKS = ['  <!-- THRUST TABLES: made by tools/simple-thrust.mjs. Not edited by hand. -->\n', '  <!-- END OF THRUST TABLES -->\n'];
/** The part of an engine file between the two marks. */
export function inFile(path) {
  const text = readFileSync(inRepo(path), 'utf8'), from = text.indexOf(MARKS[0]), to = text.indexOf(MARKS[1]);
  if (from < 0 || to < from) throw new Error(`${path} has no THRUST TABLES marks`);
  return { before: text.slice(0, from + MARKS[0].length), tables: text.slice(from + MARKS[0].length, to), after: text.slice(to) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [path, { rule, machs, says }] of Object.entries(ENGINES)) {
    const tables = thrustTables(rule, machs), xml = asXml(tables, says);
    if (process.argv.includes('--write')) {
      const { before, after } = inFile(path);
      writeFileSync(inRepo(path), before + xml + after);
      console.log(`wrote the ${Object.keys(tables).length} thrust tables into ${path}`);
    } else process.stdout.write(`${path}\n${xml}`);
  }
}
