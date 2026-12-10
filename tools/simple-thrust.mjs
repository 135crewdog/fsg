// How a simple airplane's engine's thrust changes with speed and height: the tables of its engine file
// between the two "THRUST TABLES" marks (three for a jet with an afterburner, two for a propeller), worked out
// here and nowhere by hand. New in FSG, milestone 3
// re-planned (docs/milestones/3-replan.md, pull request 3), after the NASA F-4C's tools/f4c-thrust.mjs (in
// archive/f4c-nasa/ since version 0.0.28), which does the same for that airplane from NASA's drag.
//
//   node tools/simple-thrust.mjs            print the tables
//   node tools/simple-thrust.mjs --write    write them into the engine files
// tests/f4c.test.js and tests/p51d.test.js work them out again and hold each engine file to them, character for
// character.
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
 * Every simple airplane's engine: its file, its rule, and what its tables are fractions of. A jet's are the
 * three (`says.afterburner`); a propeller's the two, on its own rows (`machs`), written to two decimals.
 */
export const ENGINES = {
  'aircraft/f4c/Engines/J79.xml': { rule: wingsJet, says: { mil: '10,900 lb', afterburner: '17,000 lb' } },
  'aircraft/p51d/Engines/Merlin.xml': { rule: propeller(MERLIN), machs: PROPELLER_MACHS, says: { full: '4,500 lb', idle: '3%' } },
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
    IdleThrust: `idle thrust, a fraction of the static thrust (${says.full}): ${says.idle} of the rule's thrust at full power`,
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
