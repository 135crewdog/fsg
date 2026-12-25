// The table of who does what (docs/who-does-what.md): the fleet's guide, one table with a column for each
// airplane in the app, and the F-4C's numbers held to its files. New in FSG, milestone 4.5, pull request 2
// (docs/milestones/4.5.md; issue #79); one table since the owner's guide of 9 December 2026. Since version 0.0.52
// (milestone 5, docs/milestones/5.md, pull request 7) the P-51D's column too, held to its files the same way; and
// since 0.0.56 (milestone 6, docs/milestones/6.md, pull request 6) the KC-135R's; and since 0.0.65 (milestone 7,
// docs/milestones/7.md, pull request 5) the B-26B's; and since 0.0.69 (milestone 8, docs/milestones/8.md, pull request 6) the
// F-35A's, the fleet's one fly-by-wire airplane.
// The page is read as text: a number in it that no longer matches the file it names fails here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LIST } from '../src/sim/aircraft/list.js';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { P51D } from '../src/sim/aircraft/p51d.js';
import { KC135R } from '../src/sim/aircraft/kc135r.js';
import { B26B } from '../src/sim/aircraft/b26b.js';
import { F35A } from '../src/sim/aircraft/f35a.js';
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
  // The HUD's power: the engines' own gauge, their speed (milestone 6.5, pull request 1); IDLE and MIL at the gauge's idle and MIL readings, the engine file's own (pull request 6).
  const j79 = read('aircraft/f4c/Engines/J79.xml'), spool = (xml, name) => Number(xml.match(new RegExp(`<${name}>\\s*([\\d.]+)\\s*</${name}>`))[1]);
  const idleN2 = spool(j79, 'idlen2');
  assert.deepEqual(F4C.gauge, { label: 'RPM', from: 'propulsion/engine[0]/n2', idle: idleN2, mil: spool(j79, 'maxn2') });
  has(`from "RPM ${idleN2}%" to "RPM ${F4C.gauge.mil}%": IDLE once they are settled at idle, MIL once settled at MIL`, 'J79.xml, idlen2 and maxn2; f4c.js, the gauge');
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
  // Since 0.0.59 (milestone 6, feel round 1, part D; #120) they build as it slows, by the owner's rule: the share of the hold they have at the speed they went on at.
  has(`The whole (${declared('simple/brakes-hold')}) of JSBSim's brake on both main wheels standing still, ${declared('simple/brakes-start')} of it at the speed the Brakes went on at`, 'simple/brakes-hold and the share that builds');
  has('and nothing to ease (f4c.xml, controls.xml)', 'the three that ease it');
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
  has('no MIL or afterburner, and the HUD reads the power as its engine\'s own gauge, the tachometer, per cent, from "RPM 22%" to "RPM 100%": IDLE once it is settled at idle, and "RPM 100%" at full power, as it has no MIL', 'p51d.js: not a jet; its gauge (milestone 6.5, pull requests 1 and 6)');
  assert.equal(P51D.gauge.label, 'RPM');
  assert.ok(P51D.gauge.idle === Number(read('aircraft/p51d/Engines/Merlin.xml').match(/<idlen2>\s*([\d.]+)\s*<\/idlen2>/)[1]) && P51D.gauge.mil === undefined, 'its idle reading is the engine file\'s; no MIL reading');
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
  assert.equal(declared('simple/brakes-start'), 1, 'the same at every speed');
  has(`The same at every speed, all of that from the press (a starting share of ${declared('simple/brakes-start')}): its brakes build already, as its tail comes down`, 'simple/brakes-start');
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

test('the KC-135R\'s numbers in the table are its files\'', () => {
  const xml = read('aircraft/kc135r/kc135r.xml');
  const declared = (name) => {
    const m = xml.match(new RegExp(`<property value="([^"]+)"> ${name} </property>`));
    assert.ok(m, `kc135r.xml declares ${name}`);
    return Number(m[1]);
  };
  const kc = columnFor(LIST.find(({ aircraft }) => aircraft === KC135R).name);
  assert.ok(kc, 'the KC-135R has a column');
  const has = (phrase, why) => assert.ok(kc.includes(phrase), `the KC-135R's column says "${phrase}" (${why})`);

  // Simple Trim: the file's five numbers, as written; the owner's speeds they hold are tests/kc135r.test.js's. No afterburner.
  has(`the file's numbers are ${['simple/trim-speed-kt', 'simple/trim-speed-flaps-20-kt', 'simple/trim-speed-flaps-30-kt', 'simple/trim-speed-flaps-40-kt'].map(declared).join(', ')} and ${declared('simple/trim-speed-flaps-50-kt')}`, 'the five trim speeds');
  assert.ok(!/fcs\/afterburner/.test(xml) && KC135R.mil === undefined && KC135R.jet === undefined, 'no afterburner, no MIL: not a jet');
  has('No afterburner, so no afterburner trim', 'no afterburner');
  // Advanced Trim: takeoff trim at flaps 20, and the slowest trim speeds (flaps 20, 30 and 40 share theirs).
  assert.deepEqual(KC135R.assists.copilotTrim.takeoff, { knots: 'simple/trim-speed-flaps-20-kt', flaps: 0.4 }, 'takeoff trim is Simple Trim\'s at flaps 20');
  has('takeoff trim is Simple Trim\'s at flaps 20', 'kc135r.js, copilotTrim.takeoff');
  const slowest = ['20', '30', '40'].map((f) => declared(`copilot/slowest-trim-flaps-${f}-kt`));
  assert.ok(slowest.every((kt) => kt === slowest[0]), 'flaps 20, 30 and 40 share their slowest trim speed');
  has(`${declared('copilot/slowest-trim-kt')} knots clean, ${slowest[0]} at flaps 20, 30 or 40, or ${declared('copilot/slowest-trim-flaps-50-kt')} at 50`, 'the copilot\'s slowest trim speeds');
  // The g limits and the elevator's travel either way.
  has(`holds ${declared('simple/g-limit')} g`, 'simple/g-limit');
  has(`-${declared('simple/g-limit-push')} g`, 'simple/g-limit-push');
  has(`all ${declared('simple/elevator-up-deg')}° of elevator`, 'simple/elevator-up-deg');
  has(`full forward ${declared('simple/elevator-down-deg')}°`, 'simple/elevator-down-deg');
  // The roll number and its speed; the ailerons' and the rudder's travel; full rudder's slip.
  has(`${declared('simple/roll-rate-dps')}° a second at ${declared('simple/roll-rate-at-kt')} knots`, 'simple/roll-rate-dps and -at-kt');
  has(`Ailerons ${declared('simple/aileron-deg')}° each way`, 'simple/aileron-deg');
  has(`rudder goes where it is asked, ${declared('simple/rudder-deg')}° each way`, 'simple/rudder-deg');
  has(`full rudder holds ${Math.round((declared('simple/rudder-power') / declared('simple/yaw-stiffness')) * (180 / Math.PI))}° of slip`, 'simple/rudder-power over simple/yaw-stiffness');
  // The flaps: the settings, their time and their pitch.
  assert.deepEqual(KC135R.flaps.settings.map(({ reads }) => reads), ['Up', '20°', '30°', '40°', '50°']);
  assert.equal(KC135R.flaps.settings[KC135R.flaps.takeoff].reads, '20°');
  has('A rocker: Up, 20°, 30°, 40°, 50°; every flight starts at 20°', 'kc135r.js, flaps');
  assert.equal(Number(xml.match(/<channel name="Flaps">[^]*?<rate_limit> ([\d.]+) <\/rate_limit>/)[1]), 1 / 10, 'the flaps travel in 10 s');
  has('10 s from Up to 50, either way', 'the flaps\' rate');
  has(`its flap pitch is ${declared('simple/flaps-pitch')}`, 'simple/flaps-pitch');
  // The gear's and the boards' times.
  assert.match(xml, /<position> 1 <\/position>\s*<time> 6 <\/time>/, 'the gear travels in 6 s');
  has('Gear 6 s', 'the gear\'s time');
  assert.equal(Number(xml.match(/<channel name="Speedbrakes">[^]*?<rate_limit> ([\d.]+) <\/rate_limit>/)[1]), 1, 'the boards travel in 1 s');
  has('out or in in 1 s', 'the boards\' rate');
  assert.equal(declared('simple/boards-pitch'), 0);
  has('and no pitch', 'simple/boards-pitch');
  // On the ground: the nosewheel's travel and fade; the copilot steadies nothing.
  assert.equal(Number(xml.match(/<max_steer unit="DEG"> (-?[\d.]+) <\/max_steer>/)[1]), 70, 'the first wheel, the nosewheel, steers 70 degrees');
  has('the nosewheel, up to 70°', 'max_steer');
  has(`half at ${declared('simple/steer-fade-kt')} knots`, 'simple/steer-fade-kt');
  assert.equal(KC135R.assists.groundFeet.steadies, 0);
  has('While the pilot steers he steadies nothing (kc135r.js)', 'KC135R.assists.groundFeet.steadies');
  // The brakes: all of JSBSim's brake standing still, and nothing to ease. (To 0.0.57 all of it at every speed; in 0.0.58, milestone
  // 6's feel round 1, 0.27 of it at every speed, the owner's 4,000 to 5,000 ft stop from a landing, which he let go with his own rule.)
  assert.deepEqual(['simple/brakes-ease-tail-ft', 'simple/brakes-ease-none-deg', 'simple/brakes-ease-all-deg'].map(declared), [0, 0, 0]);
  // Since 0.0.59 (part D; #120) they build as it slows, by the owner's rule and his number.
  has(`The whole (${declared('simple/brakes-hold')}) of JSBSim's brake on both main legs standing still, ${declared('simple/brakes-start')} of it at the speed the Brakes went on at`, 'simple/brakes-hold and the share that builds');
  has('and nothing to ease (kc135r.xml, controls.xml)', 'the three that ease it');
  // The engines: four, their static thrust and their spool; the detent and the HUD's N1.
  const f108 = read('aircraft/kc135r/Engines/F108.xml');
  assert.equal(KC135R.controls.throttle.to.length, 4, 'one throttle, four engines');
  has(`Four F108s: ${Number(f108.match(/<milthrust>\s*([\d.]+)\s*<\/milthrust>/)[1]).toLocaleString('en-US')} lb each standing still at sea level`, 'F108.xml, milthrust');
  const spool = Number(f108.match(/<function name="N2SpoolUp">\s*<value> ([\d.]+) <\/value>/)[1]), idleN2 = Number(f108.match(/<idlen2>\s*([\d.]+)\s*<\/idlen2>/)[1]);
  // From flight idle to 95% of the thrust: thrust goes by the square of the spool from idle to full, so the spool must reach sqrt(0.95) of the way.
  has(`Idle to 95% of full power in ${((Math.sqrt(0.95) * (100 - idleN2)) / spool).toFixed(2)} s`, 'N2SpoolUp and idlen2');
  has('a detent at 60% N1, felt and not seen', 'kc135r.js, detent');
  assert.ok(Math.abs(102 * Math.sqrt(0.07 + 0.93 * KC135R.detent ** 2) - 60) < 1e-9, 'the detent is 60% N1 by the file\'s rule');
  assert.equal(KC135R.gauge.label, 'N1');
  has('the fan\'s speed, per cent: "N1 60%", IDLE once they are settled at idle, and "N1 102%" at full power, as it has no MIL', 'kc135r.js, the gauge; hud.js, the power as N1, per cent');
  // Its idle reading is the engine file's fan idle, and the file's N1 rule at the spool's idle gives it within a twentieth of a per cent, where the HUD writes IDLE (pull request 6).
  const fan = (name) => Number(f108.match(new RegExp(`<${name}>\\s*([\\d.]+)\\s*</${name}>`))[1]);
  assert.ok(KC135R.gauge.idle === fan('idlen1') && Math.abs(fan('maxn1') * Math.sqrt(0.07) - KC135R.gauge.idle) < 0.05 && KC135R.gauge.mil === undefined, 'its idle reading: F108.xml\'s idlen1, the N1 rule\'s idle within a twentieth; no MIL reading');
  // The stall: its angle, its speeds, corner speed and full back tilt's share of the stall angle; the limits.
  const weight = Number(xml.match(/<emptywt unit="LBS"> (\d+) </)[1]) + Number(xml.match(/<contents unit="LBS"> (\d+) </)[1]);
  const wing = Number(xml.match(/<wingarea unit="FT2"> ([\d.]+) </)[1]);
  const stallDeg = (weight / (0.0033855 * declared('simple/stall-clean-kt') ** 2 * wing) / declared('simple/lift-slope')) * (180 / Math.PI);
  has(`Lift straight to ${stallDeg.toFixed(1)}°, then a fall over ${declared('simple/stall-width-deg')}°`, 'the stall angle and simple/stall-width-deg');
  has(`stall ${declared('simple/stall-clean-kt')} knots clean, ${declared('simple/stall-landing-kt')} with gear and flaps 50`, 'the stall speeds');
  has(`corner speed (${Math.round(declared('simple/stall-clean-kt') * Math.sqrt(declared('simple/g-limit')))} knots)`, 'corner speed');
  has(`full back holds ${declared('simple/full-back-over-stall')} times the stall angle`, 'simple/full-back-over-stall');
  assert.deepEqual(KC135R.limits, { g: 2.5 });
  has(`Limits reported: ${KC135R.limits.g} g; no speed limit is reported (kc135r.js)`, 'KC135R.limits');
  // How it stands: the nosewheel first.
  assert.equal(KC135R.contacts[0], 'nose wheel');
  // The tilt, the same for every airplane (src/input/tilt.js).
  has(`a ${MAPPING.pitchDeadband}° dead zone, full at ${MAPPING.pitchFull}°`, 'the pitch tilt');
  has(`a ${MAPPING.rollDeadband}° dead zone, full at ${MAPPING.rollFull}°`, 'the roll tilt');
});

test('the B-26B\'s numbers in the table are its files\'', () => {
  const xml = read('aircraft/b26b/b26b.xml');
  const text = (name) => {
    const m = xml.match(new RegExp(`<property value="([^"]+)"> ${name} </property>`));
    assert.ok(m, `b26b.xml declares ${name}`);
    return m[1];
  };
  const declared = (name) => Number(text(name));
  const b26 = columnFor(LIST.find(({ aircraft }) => aircraft === B26B).name);
  assert.ok(b26, 'the B-26B has a column');
  const has = (phrase, why) => assert.ok(b26.includes(phrase), `the B-26B's column says "${phrase}" (${why})`);

  // Simple Trim: five trim speeds. No afterburner.
  const trim = (f) => declared(`simple/trim-speed-flaps-${f}-kt`), slowest = (f) => text(`copilot/slowest-trim-flaps-${f}-kt`);
  has(`${declared('simple/trim-speed-kt')} knots clean; the trim follows the flaps as they travel, taking out their nose-down pitch, ${trim(10)} knots at 10°, ${trim(20)} at 20°, ${trim(30)} at 30° and ${trim(40)} at 40°`, 'the five trim speeds');
  assert.ok(!/fcs\/afterburner/.test(xml) && B26B.mil === undefined && B26B.jet === undefined && B26B.detent === undefined, 'no afterburner, no MIL, no detent: not a jet');
  has('No afterburner, so no afterburner trim', 'no afterburner');
  // Advanced Trim: takeoff trim at 30, and the slowest trim speeds.
  assert.deepEqual(B26B.assists.copilotTrim.takeoff, { knots: 'simple/trim-speed-flaps-30-kt', flaps: 0.75 }, 'takeoff trim is Simple Trim\'s at 30');
  has('takeoff trim is Simple Trim\'s at 30°', 'b26b.js, copilotTrim.takeoff');
  has(`${text('copilot/slowest-trim-kt')} knots clean, ${slowest(10)} at 10°, ${slowest(20)} at 20°, ${slowest(30)} at 30° or ${slowest(40)} at 40°`, 'the copilot\'s slowest trim speeds');
  // The g limits, the elevator's travel either way, and the wing's setting.
  has(`holds ${declared('simple/g-limit')} g`, 'simple/g-limit');
  has(`-${declared('simple/g-limit-push')} g`, 'simple/g-limit-push');
  has(`all ${declared('simple/elevator-up-deg')}° of elevator`, 'simple/elevator-up-deg');
  has(`full forward ${declared('simple/elevator-down-deg')}°`, 'simple/elevator-down-deg');
  const set = Number(xml.match(/<wing_incidence unit="DEG"> ([\d.]+) </)[1]);
  has(`Its wing is set ${set}° nose-up on its fuselage`, 'wing_incidence');
  // The roll number and its speed; the ailerons' and the rudder's travel; full rudder's slip.
  has(`${declared('simple/roll-rate-dps')}° a second at ${declared('simple/roll-rate-at-kt')} knots`, 'simple/roll-rate-dps and -at-kt');
  has(`Ailerons ${declared('simple/aileron-deg')}° each way`, 'simple/aileron-deg');
  has(`rudder goes where it is asked, ${declared('simple/rudder-deg')}° each way`, 'simple/rudder-deg');
  has(`full rudder holds ${Math.round((declared('simple/rudder-power') / declared('simple/yaw-stiffness')) * (180 / Math.PI))}° of slip`, 'simple/rudder-power over simple/yaw-stiffness');
  // The flaps: the settings, their time and their pitch. The gear's time. No speedbrakes.
  assert.deepEqual(B26B.flaps.settings.map(({ reads }) => reads), ['Up', '10°', '20°', '30°', '40°']);
  assert.equal(B26B.flaps.settings[B26B.flaps.takeoff].reads, '30°');
  has('A rocker: Up, 10°, 20°, 30°, 40°; every flight starts at 30°', 'b26b.js, flaps');
  assert.ok(Math.abs(Number(xml.match(/<channel name="Flaps">[^]*?<rate_limit> ([\d.]+) <\/rate_limit>/)[1]) - 1 / 12) < 1e-6, 'the flaps travel in 12 s');
  has('12 s from Up to 40, either way', 'the flaps\' rate');
  has(`its flap pitch is ${declared('simple/flaps-pitch')}`, 'simple/flaps-pitch');
  has(`Gear ${Number(xml.match(/<position> 1 <\/position>\s*<time> ([\d.]+) <\/time>/)[1])} s`, 'the gear\'s time');
  assert.deepEqual(B26B.controls.speedbrake.to, [], 'no speedbrakes');
  has('No speedbrakes, so no Boards button', 'b26b.js, controls');
  // On the ground: the nosewheel's travel and fade; the copilot steadies nothing; the brakes.
  has(`the nosewheel, up to ${Number(xml.match(/<max_steer unit="DEG"> (-?[\d.]+) <\/max_steer>/)[1])}°, fading with speed: half at ${declared('simple/steer-fade-kt')} knots`, 'max_steer and simple/steer-fade-kt');
  assert.equal(B26B.assists.groundFeet.steadies, 0);
  has('While the pilot steers he steadies nothing (b26b.js)', 'B26B.assists.groundFeet.steadies');
  assert.deepEqual(['simple/brakes-ease-tail-ft', 'simple/brakes-ease-none-deg', 'simple/brakes-ease-all-deg'].map(declared), [0, 0, 0]);
  has(`The whole (${declared('simple/brakes-hold')}) of JSBSim's brake on both main wheels standing still, ${declared('simple/brakes-start')} of it at the speed the Brakes went on at, a straight line between, and nothing to ease`, 'the brakes');
  // The engines: two, their static thrust, the gauge, and the propellers' shown speed.
  const r2800 = read('aircraft/b26b/Engines/R2800.xml'), engine = (name) => Number(r2800.match(new RegExp(`<${name}>\\s*([\\d.]+)\\s*</${name}>`))[1]);
  assert.equal(B26B.controls.throttle.to.length, 2, 'one throttle, two engines');
  has(`Two R-2800s and their propellers: ${engine('milthrust').toLocaleString('en-US')} lb each standing still at sea level`, 'R2800.xml, milthrust');
  assert.deepEqual(B26B.gauge, { label: 'RPM', from: 'propulsion/engine[0]/n2', idle: engine('idlen2') }, 'its idle reading is the engine file\'s; no MIL reading');
  has(`from "RPM ${engine('idlen2')}%" to "RPM ${engine('maxn2')}%": IDLE once they are settled at idle, and "RPM 100%" at full power, as it has no MIL`, 'b26b.js, the gauge');
  assert.match(xml, /<property> propulsion\/engine\[0\]\/n2 <\/property>\s*<value> 27 <\/value>\s*<value> 0\.5 <\/value>/, 'the propellers\' shown speed: the spool times 27 times a half');
  const rpm = (n2) => Math.round(n2 * 27 * 0.5).toLocaleString('en-US');
  has(`${rpm(engine('idlen2'))} rpm at idle to ${rpm(engine('maxn2'))} at full power`, 'the propellers\' shown speed');
  // The stall: the wing's angle and the nose's, its speeds, corner speed and full back tilt's share of the stall angle; the limits.
  const weight = Number(xml.match(/<emptywt unit="LBS"> (\d+) </)[1]) + Number(xml.match(/<contents unit="LBS"> (\d+) </)[1]);
  const wing = Number(xml.match(/<wingarea unit="FT2"> ([\d.]+) </)[1]);
  const stallDeg = (weight / (0.0033855 * declared('simple/stall-clean-kt') ** 2 * wing) / declared('simple/lift-slope')) * (180 / Math.PI);
  has(`Lift straight to ${stallDeg.toFixed(1)}° of the wing's angle, the nose ${(stallDeg - set).toFixed(1)}° above the flight path, then a fall over ${declared('simple/stall-width-deg')}°`, 'the stall angle and simple/stall-width-deg');
  has(`stall ${declared('simple/stall-clean-kt')} knots clean, ${declared('simple/stall-landing-kt')} with gear and flaps 40`, 'the stall speeds');
  has(`corner speed (${Math.round(declared('simple/stall-clean-kt') * Math.sqrt(declared('simple/g-limit')))} knots)`, 'corner speed');
  has(`full back holds ${declared('simple/full-back-over-stall')} times the stall angle`, 'simple/full-back-over-stall');
  assert.deepEqual(Object.keys(B26B.limits), ['g', 'knots']);
  has(`Limits reported: ${B26B.limits.g} g, an estimate, as the manual gives none, and ${B26B.limits.knots} knots (b26b.js)`, 'B26B.limits');
  // How it stands: the nosewheel first.
  assert.equal(B26B.contacts[0], 'nose wheel');
  // The tilt, the same for every airplane (src/input/tilt.js).
  has(`a ${MAPPING.pitchDeadband}° dead zone, full at ${MAPPING.pitchFull}°`, 'the pitch tilt');
  has(`a ${MAPPING.rollDeadband}° dead zone, full at ${MAPPING.rollFull}°`, 'the roll tilt');
});

test('the F-35A\'s numbers in the table are its files\'; it is fly-by-wire: no copilot, no trim, no Flaps button; and nothing is left under "Not built yet"', () => {
  const xml = read('aircraft/f35a/f35a.xml');
  const declared = (name) => {
    const m = xml.match(new RegExp(`<property value="([^"]+)"> ${name} </property>`));
    assert.ok(m, `f35a.xml declares ${name}`);
    return Number(m[1]);
  };
  const c = header.findIndex((h) => h.startsWith('F-35A '));
  const f35 = columnFor(LIST.find(({ aircraft }) => aircraft === F35A).name);
  const cell = (job) => rows.find((r) => r[0] === job)[c];
  const has = (phrase, why) => assert.ok(f35.includes(phrase), `the F-35A's column says "${phrase}" (${why})`);

  // Fly-by-wire: what it has not.
  assert.equal(F35A.assists, undefined, 'no copilot');
  assert.deepEqual([F35A.flaps, F35A.controls.flaps, F35A.controls.trim], [undefined, undefined, undefined], 'no flap settings, no Flaps or Trim control');
  assert.equal(cell('Every control'), 'Fly-by-wire');
  assert.ok(cell('Trim').startsWith('None') && cell('Flaps').startsWith('No Flaps button'));
  assert.doesNotMatch(page, /## Not built yet/);
  // The FCS: the g it asks for, the wing's angle it holds, the roll rate and the slip it builds under.
  has(`full back asks for ${declared('fbw/g-limit')} g when fast, and slow for as much as the wing gives at ${declared('fbw/alpha-limit-deg')}°; full forward for -${declared('fbw/g-limit-push')} g, or ${declared('fbw/alpha-limit-push-deg')}° the other way`, 'the FCS\'s limits');
  has(`Full tilt asks for ${declared('fbw/roll-rate-dps')}° a second`, 'fbw/roll-rate-dps');
  const most = declared('fbw/roll-slip-most-deg');
  has(`all of its pace at ${most - declared('fbw/roll-slip-band-deg')}° of slip or less and none at ${most}°, and eases it past ${most}°`, 'the slip a roll builds under (since 0.0.71; to 0.0.70 "from 5° of slip to none at 8°", the slip that cut the roll asked for)');
  has(`asks for a slip, up to ${Math.round((declared('simple/rudder-power') / declared('simple/yaw-stiffness')) * (180 / Math.PI))}°`, 'simple/rudder-power over simple/yaw-stiffness');
  // The travels.
  has(`The tails, ${declared('simple/elevator-up-deg')}° nose-up and ${declared('simple/elevator-down-deg')}° nose-down`, 'the tails\' travel');
  has(`flaperons, ${declared('simple/aileron-deg')}° each way`, 'simple/aileron-deg');
  has(`The rudders, ${declared('simple/rudder-deg')}° each way`, 'simple/rudder-deg');
  // The gear, the flaps with it, and the Boards.
  const gear = Number(xml.match(/<position> 1 <\/position>\s*<time> ([\d.]+) <\/time>/)[1]);
  assert.match(xml, /<pure_gain name="fcs\/flaps-with-the-gear">\s*<input> gear\/gear-pos-norm <\/input>\s*<gain> 1 <\/gain>\s*<output> fcs\/flap-pos-norm <\/output>/, 'the flaps are where the gear is');
  has(`down with it and up with it, ${gear} s either way`, 'the gear\'s time');
  has(`Gear ${gear} s, and the flaps with it; boards ${(1 / Number(xml.match(/fcs\/speedbrake-cmd-norm <\/input>\s*<rate_limit> ([\d.]+) </)[1])).toFixed(1)} s; drag; no pitch change`, 'the gear\'s and the Boards\' times');
  assert.deepEqual(['simple/flaps-pitch', 'simple/boards-pitch'].map(declared), [0, 0]);
  has(`The ${F35A.limits.gear.knots}-knot gear limit is reported (f35a.js)`, 'F35A.limits.gear');
  // On the ground.
  has(`the nosewheel, up to ${Number(xml.match(/<max_steer unit="DEG"> (-?[\d.]+) <\/max_steer>/)[1])}°, fading with speed: half at ${declared('simple/steer-fade-kt')} knots`, 'max_steer and simple/steer-fade-kt');
  assert.deepEqual(['simple/brakes-ease-tail-ft', 'simple/brakes-ease-none-deg', 'simple/brakes-ease-all-deg'].map(declared), [0, 0, 0]);
  has(`The whole (${declared('simple/brakes-hold')}) of JSBSim's brake on both main wheels standing still, ${declared('simple/brakes-start')} of it at the speed the Brakes went on at, a straight line between, and nothing to ease`, 'the brakes');
  // The engine and its gauge.
  const f135 = read('aircraft/f35a/Engines/F135.xml'), engine = (name) => Number(f135.match(new RegExp(`<${name}>\\s*([\\d.]+)\\s*</${name}>`))[1]);
  has(`One F135: ${engine('milthrust').toLocaleString('en-US')} lb at MIL and ${engine('maxthrust').toLocaleString('en-US')} in full afterburner`, 'F135.xml');
  assert.equal(declared('fcs/mil-throttle-norm'), F35A.mil);
  has(`MIL at ${Math.round(F35A.mil * 100)}%`, 'fcs/mil-throttle-norm');
  assert.deepEqual(F35A.gauge, { label: 'RPM', from: 'propulsion/engine[0]/n2', idle: engine('idlen2'), mil: engine('maxn2') });
  has(`from "RPM ${engine('idlen2')}%" to "RPM ${engine('maxn2')}%": IDLE once it is settled at idle, MIL once settled at MIL`, 'F135.xml, idlen2 and maxn2; f35a.js, the gauge');
  // The stall the FCS holds it short of, its speeds, the buffet and the limits.
  const weight = Number(xml.match(/<emptywt unit="LBS"> (\d+) </)[1]) + Number(xml.match(/<contents unit="LBS"> (\d+) </)?.[1] ?? 0);
  const wing = Number(xml.match(/<wingarea unit="FT2"> ([\d.]+) </)[1]);
  const stallDeg = (weight / (0.0033855 * declared('simple/stall-clean-kt') ** 2 * wing) / declared('simple/lift-slope')) * (180 / Math.PI);
  has(`holds the wing to ${declared('fbw/alpha-limit-deg')}°, short of its stall at ${stallDeg.toFixed(1)}°, and the g to ${declared('fbw/g-limit')}`, 'the FCS\'s limits and the stall angle');
  has(`stall is ${declared('simple/stall-clean-kt')} knots clean, ${declared('simple/stall-landing-kt')} with gear and flaps down`, 'the stall speeds');
  has(`The camera shakes from ${F35A.buffet.onsetDeg}°, all of it at ${F35A.buffet.fullDeg}°`, 'F35A.buffet');
  has(`Limits reported: ${F35A.limits.g} g, ${F35A.limits.knots} knots (f35a.js)`, 'F35A.limits');
  // The tilt, the same for every airplane (src/input/tilt.js).
  has(`a ${MAPPING.pitchDeadband}° dead zone, full at ${MAPPING.pitchFull}°`, 'the pitch tilt');
  has(`a ${MAPPING.rollDeadband}° dead zone, full at ${MAPPING.rollFull}°`, 'the roll tilt');
});
