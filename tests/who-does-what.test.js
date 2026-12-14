// The table of who does what (docs/who-does-what.md): the fleet's guide, one table with a column for each
// airplane in the app, and the F-4C's numbers held to its files. New in FSG, milestone 4.5, pull request 2
// (docs/milestones/4.5.md; issue #79); one table since the owner's guide of 9 December 2026. Since version 0.0.52
// (milestone 5, docs/milestones/5.md, pull request 7) the P-51D's column too, held to its files the same way.
// The page is read as text: a number in it that no longer matches the file it names fails here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LIST } from '../src/sim/aircraft/list.js';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { P51D } from '../src/sim/aircraft/p51d.js';
import { MAPPING } from '../src/input/tilt.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (file) => readFileSync(join(root, file), 'utf8');
const page = read('docs/who-does-what.md');
const GUIDE = ['Job', 'Pilot', 'Copilot (analog airplanes only)', 'FCS (fly-by-wire airplanes only)', 'Simplified', 'The airplane\'s own file'];

/** The table: the first header row that starts with the guide's columns, and its rows, as lists of cells. */
const cells = (line) => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
const lines = page.split('\n');
const at = lines.findIndex((l) => l.startsWith('| Job |'));
const header = cells(lines[at]);
const rows = [];
for (let i = at + 2; i < lines.length && lines[i].startsWith('|'); i++) rows.push(cells(lines[i]));
/** An airplane's column, as one text: its heading starts with the name the app's list gives it. */
const columnFor = (name) => {
  const c = header.findIndex((h, i) => i >= GUIDE.length && (h === name || h.startsWith(`${name} `)));
  return c < 0 ? null : rows.map((r) => r[c]).join('\n');
};

test('the table has the guide\'s columns, and every airplane in the app\'s list has a column', () => {
  assert.ok(at >= 0, 'docs/who-does-what.md has the table');
  assert.deepEqual(header.slice(0, GUIDE.length), GUIDE);
  for (const r of rows) assert.equal(r.length, header.length, `row "${r[0]}" has a cell for every column`);
  assert.ok(LIST.length > 0);
  for (const { name } of LIST) assert.ok(columnFor(name), `the table has a column for ${name}`);
});

test('the F-4C\'s numbers in the table are its files\'', () => {
  const xml = read('aircraft/f4c/f4c.xml');
  const declared = (name) => {
    const m = xml.match(new RegExp(`<property value="([^"]+)"> ${name} </property>`));
    assert.ok(m, `f4c.xml declares ${name}`);
    return Number(m[1]);
  };
  const f4c = columnFor(LIST.find(({ aircraft }) => aircraft === F4C).name);
  const has = (phrase, why) => assert.ok(f4c.includes(phrase), `the F-4C's column says "${phrase}" (${why})`);

  // Trim speeds, clean and with the flaps (the table rounds 203.3 and 153.7 to the knot).
  has(`${declared('simple/trim-speed-kt')} knots clean`, 'simple/trim-speed-kt');
  has(`${Number(xml.match(/<property value="([^"]+)"> fcs\/afterburner-trim-speed-kt <\/property>/)[1])} with any afterburner`, 'fcs/afterburner-trim-speed-kt');
  has(`${Math.round(declared('simple/trim-speed-half-flaps-kt'))} knots at 1/2 and ${Math.round(declared('simple/trim-speed-landing-kt'))} at Full`, 'the flap trim speeds');
  // Advanced Trim's slowest trim speeds (milestone 4.5, pull request 12).
  has(`${declared('copilot/slowest-trim-kt')} knots clean, ${declared('copilot/slowest-trim-half-flaps-kt')} at 1/2 flaps or ${declared('copilot/slowest-trim-landing-kt')} at Full`, 'the copilot\'s slowest trim speeds');
  // The g limit, and the stabilator's travel either way.
  has(`holds ${declared('simple/g-limit')} g`, 'simple/g-limit');
  has(`-${declared('simple/g-limit-push')} g`, 'simple/g-limit-push');
  has(`all ${declared('simple/elevator-up-deg')}° of stabilator`, 'simple/elevator-up-deg');
  has(`full forward ${declared('simple/elevator-down-deg')}°`, 'simple/elevator-down-deg');
  // The roll rate and its speed; the ailerons' and the rudder's travel.
  has(`${declared('simple/roll-rate-dps')}° a second at ${declared('simple/roll-rate-at-kt')} knots`, 'simple/roll-rate-dps and -at-kt');
  has(`Ailerons ${declared('simple/aileron-deg')}° each way`, 'simple/aileron-deg');
  has(`rudder goes where it is asked, ${declared('simple/rudder-deg')}° each way`, 'simple/rudder-deg');
  // MIL: the aircraft file's throttle system, and the game's settings, which tests/f4c.test.js holds together.
  const mil = Number(xml.match(/<property value="([^"]+)"> fcs\/mil-throttle-norm <\/property>/)[1]);
  assert.equal(mil, F4C.mil);
  has(`MIL at ${Math.round(mil * 100)}%`, 'fcs/mil-throttle-norm');
  // The two stall speeds.
  has(`stall ${declared('simple/stall-clean-kt')} knots clean, ${declared('simple/stall-landing-kt')} with gear and full flaps`, 'the stall speeds');
  // Corner speed: the clean stall speed times the square root of the g limit.
  has(`corner speed (${Math.round(declared('simple/stall-clean-kt') * Math.sqrt(declared('simple/g-limit')))} knots)`, 'simple/corner-speed-kt');
  // The tilt: dead zones and full tilt (src/input/tilt.js).
  has(`a ${MAPPING.pitchDeadband}° dead zone, full at ${MAPPING.pitchFull}°`, 'the pitch tilt');
  has(`a ${MAPPING.rollDeadband}° dead zone, full at ${MAPPING.rollFull}°`, 'the roll tilt');
  // The stall angle: where the lift curve's straight part meets the most lift (aircraft/simple/aero.xml).
  const weight = Number(xml.match(/<emptywt unit="LBS"> (\d+) </)[1]) + Number(xml.match(/<contents unit="LBS"> (\d+) </)[1]);
  const wing = Number(xml.match(/<wingarea unit="FT2"> ([\d.]+) </)[1]);
  const stallDeg = (weight / (0.0033855 * declared('simple/stall-clean-kt') ** 2 * wing) / declared('simple/lift-slope')) * (180 / Math.PI);
  has(`Lift straight to ${stallDeg.toFixed(1)}°`, 'the stall angle');
  // Full rudder's slip: its power over the fin's stiffness.
  has(`full rudder holds ${Math.round((declared('simple/rudder-power') / declared('simple/yaw-stiffness')) * (180 / Math.PI))}° of slip`, 'simple/rudder-power over simple/yaw-stiffness');
  // The brakes: how much of JSBSim's brake they hold with, and nothing to ease (milestone 5, pull request 5).
  assert.deepEqual(['simple/brakes-ease-tail-ft', 'simple/brakes-ease-none-deg', 'simple/brakes-ease-all-deg'].map(declared), [0, 0, 0]);
  has(`The whole (${declared('simple/brakes-hold')}) of JSBSim's brake on both main wheels, and nothing to ease`, 'simple/brakes-hold and the three that ease it');
  // The limits the game reports.
  has(`${F4C.limits.g} g, ${F4C.limits.knots} knots (f4c.js)`, 'F4C.limits');
});

test('the P-51D\'s numbers in the table are its files\'', () => {
  const xml = read('aircraft/p51d/p51d.xml');
  const declared = (name) => {
    const m = xml.match(new RegExp(`<property value="([^"]+)"> ${name} </property>`));
    assert.ok(m, `p51d.xml declares ${name}`);
    return Number(m[1]);
  };
  const p51d = columnFor(LIST.find(({ aircraft }) => aircraft === P51D).name);
  assert.ok(p51d, 'the P-51D has a column');
  const has = (phrase, why) => assert.ok(p51d.includes(phrase), `the P-51D's column says "${phrase}" (${why})`);

  // Trim speeds, clean and with the flaps (the table rounds 141.0 and 105.9 to the knot); no afterburner.
  has(`${declared('simple/trim-speed-kt')} knots clean`, 'simple/trim-speed-kt');
  has(`${Math.round(declared('simple/trim-speed-half-flaps-kt'))} knots at 1/2 and ${Math.round(declared('simple/trim-speed-landing-kt'))} at Full`, 'the flap trim speeds');
  assert.ok(!/fcs\/afterburner/.test(xml) && P51D.mil === undefined && P51D.jet === undefined, 'no afterburner, no MIL: not a jet');
  has('No afterburner, so no afterburner trim', 'no afterburner');
  has('no MIL or afterburner, and the HUD reads the power in percent', 'p51d.js: not a jet');
  // Advanced Trim: takeoff trim at 1/2 flaps, and the slowest trim speeds.
  // (To 0.0.55 a number of its own in the file, held here to the half-flap trim speed; since milestone 6, pull request 3, the copilot reads that speed itself.)
  assert.deepEqual(P51D.assists.copilotTrim.takeoff, { knots: 'simple/trim-speed-half-flaps-kt', flaps: 0.5 }, 'takeoff trim is Simple Trim\'s at 1/2');
  has(`${declared('copilot/slowest-trim-kt')} knots clean, ${declared('copilot/slowest-trim-half-flaps-kt')} at 1/2 flaps or ${declared('copilot/slowest-trim-landing-kt')} at Full`, 'the copilot\'s slowest trim speeds');
  // The g limits and the elevator's travel either way; forward tilt's share of the power, the travel down over up.
  has(`holds ${declared('simple/g-limit')} g`, 'simple/g-limit');
  has(`-${declared('simple/g-limit-push')} g`, 'simple/g-limit-push');
  has(`all ${declared('simple/elevator-up-deg')}° of elevator`, 'simple/elevator-up-deg');
  has(`full forward ${declared('simple/elevator-down-deg')}°`, 'simple/elevator-down-deg');
  has(`${declared('simple/elevator-down-deg') / declared('simple/elevator-up-deg')} of the back tilt's power`, 'the travel down over up');
  // The roll rate and its speed; the ailerons' and the rudder's travel; full rudder's slip.
  has(`${declared('simple/roll-rate-dps')}° a second at ${declared('simple/roll-rate-at-kt')} knots`, 'simple/roll-rate-dps and -at-kt');
  has(`Ailerons ${declared('simple/aileron-deg')}° each way`, 'simple/aileron-deg');
  has(`rudder goes where it is asked, ${declared('simple/rudder-deg')}° each way`, 'simple/rudder-deg');
  has(`full rudder holds ${Math.round((declared('simple/rudder-power') / declared('simple/yaw-stiffness')) * (180 / Math.PI))}° of slip`, 'simple/rudder-power over simple/yaw-stiffness');
  // The flaps: the settings, their time and their pitch.
  assert.deepEqual(P51D.flaps.settings.map(({ reads }) => reads), ['Up', '1/2', 'Full']);
  assert.equal(P51D.flaps.settings[P51D.flaps.takeoff].reads, '1/2');
  has('A rocker: Up, 1/2, Full; every flight starts at 1/2', 'p51d.js, flaps');
  assert.equal(Number(xml.match(/<channel name="Flaps">[^]*?<rate_limit> ([\d.]+) <\/rate_limit>/)[1]), 1 / 8, 'the flaps travel in 8 s');
  has('8 s the whole way, either way', 'the flaps\' rate');
  has(`its flap pitch is ${declared('simple/flaps-pitch')}`, 'simple/flaps-pitch');
  // The gear's time.
  assert.match(xml, /<position> 1 <\/position>\s*<time> 8 <\/time>/, 'the gear travels in 8 s');
  has('Gear 8 s', 'the gear\'s time');
  // On the ground: the tailwheel's travel and fade, and how hard the copilot steadies the swing.
  assert.equal(Number(xml.match(/<max_steer unit="DEG"> (-?[\d.]+) <\/max_steer>/)[1]), -30, 'the first wheel, the tailwheel, steers 30 degrees (a tailwheel\'s is negative)');
  has('the tailwheel, up to 30°', 'max_steer');
  has(`half at ${declared('simple/steer-fade-kt')} knots`, 'simple/steer-fade-kt');
  has(`${P51D.assists.groundFeet.steadies} of the pedals for each degree a second (p51d.js)`, 'P51D.assists.groundFeet.steadies');
  // The brakes: how much of JSBSim's brake they hold with, and how they ease.
  has(`(${declared('simple/brakes-hold')}) of JSBSim's brake`, 'simple/brakes-hold');
  has(`pressed in ${declared('simple/brakes-ease-tail-ft')} ft or the nose is ${declared('simple/brakes-ease-all-deg')}° up or more, none with the tailwheel off the runway and the nose ${declared('simple/brakes-ease-none-deg')}° up or lower`, 'the three that ease them');
  // The engine: its static thrust, and the propeller's shown speed at idle and at full power.
  const merlin = read('aircraft/p51d/Engines/Merlin.xml');
  const thrust = Number(merlin.match(/<milthrust>\s*([\d.]+)\s*<\/milthrust>/)[1]);
  has(`${thrust.toLocaleString('en-US')} lb standing still at sea level`, 'Merlin.xml, milthrust');
  const idle = Number(merlin.match(/<idlen2>\s*([\d.]+)\s*<\/idlen2>/)[1]);
  const rpm = (n2) => Math.round(n2 * 30 * 0.479);
  assert.match(xml, /<property> propulsion\/engine\[0\]\/n2 <\/property>\s*<value> 30 <\/value>\s*<value> 0\.479 <\/value>/, 'the propeller\'s shown speed: the spool times 30 times 0.479');
  has(`${rpm(idle)} rpm at idle to ${rpm(100).toLocaleString('en-US')} at full power`, 'the propeller\'s shown speed');
  // No speedbrakes.
  assert.deepEqual(P51D.controls.speedbrake.to, [], 'no speedbrakes');
  has('No speedbrakes, so no Boards button', 'p51d.js, controls');
  // The stall: its angle, its speeds, corner speed and full back tilt's share of the stall angle; the limits.
  const weight = Number(xml.match(/<emptywt unit="LBS"> (\d+) </)[1]) + Number(xml.match(/<contents unit="LBS"> (\d+) </)[1]);
  const wing = Number(xml.match(/<wingarea unit="FT2"> ([\d.]+) </)[1]);
  const stallDeg = (weight / (0.0033855 * declared('simple/stall-clean-kt') ** 2 * wing) / declared('simple/lift-slope')) * (180 / Math.PI);
  has(`Lift straight to ${stallDeg.toFixed(1)}°, then a gentle fall over ${declared('simple/stall-width-deg')}°`, 'the stall angle and simple/stall-width-deg');
  has(`stall ${declared('simple/stall-clean-kt')} knots clean, ${declared('simple/stall-landing-kt')} with gear and full flaps`, 'the stall speeds');
  has(`corner speed (${Math.round(declared('simple/stall-clean-kt') * Math.sqrt(declared('simple/g-limit')))} knots)`, 'corner speed');
  has(`full back holds ${declared('simple/full-back-over-stall')} times the stall angle`, 'simple/full-back-over-stall');
  has(`${P51D.limits.g} g, ${P51D.limits.knots} knots (p51d.js)`, 'P51D.limits');
  // How it stands: the tailwheel first, at its standing angle.
  assert.equal(P51D.contacts[0], 'tail wheel');
  has(`so it stands ${P51D.standingPitchDeg.toFixed(1)}° nose up`, 'P51D.standingPitchDeg');
  // The tilt, the same for every airplane (src/input/tilt.js).
  has(`a ${MAPPING.pitchDeadband}° dead zone, full at ${MAPPING.pitchFull}°`, 'the pitch tilt');
  has(`a ${MAPPING.rollDeadband}° dead zone, full at ${MAPPING.rollFull}°`, 'the roll tilt');
});
