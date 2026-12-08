// The table of who does what (docs/who-does-what.md): one table for each airplane in the app, and the F-4C's
// numbers held to its files. New in FSG, milestone 4.5, pull request 2 (docs/milestones/4.5.md; issue #79).
// The page is read as text: a number in it that no longer matches the file it names fails here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LIST } from '../src/sim/aircraft/list.js';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { MAPPING } from '../src/input/tilt.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (file) => readFileSync(join(root, file), 'utf8');
const page = read('docs/who-does-what.md');
const HEADER = '| Job | Pilot | Copilot | FCS | Aerodynamic design | Simplified |';

/** The page's sections, by their "## " heading. */
const sections = page.split(/^## /m).slice(1).map((s) => ({ title: s.slice(0, s.indexOf('\n')).trim(), body: s }));
/** The section for an airplane the app's list names: its heading starts with that name. */
const sectionFor = (name) => sections.find(({ title }) => title === name || title.startsWith(`${name} `));

test('every airplane in the app\'s list has a table of who does what', () => {
  assert.ok(LIST.length > 0);
  for (const { name } of LIST) {
    const section = sectionFor(name);
    assert.ok(section, `docs/who-does-what.md has no "## ${name}" section`);
    assert.ok(section.body.includes(HEADER), `${name}'s section has the table, with its six columns`);
  }
});

test('the F-4C\'s numbers in the table are its files\'', () => {
  const xml = read('aircraft/f4c/f4c.xml');
  const declared = (name) => {
    const m = xml.match(new RegExp(`<property value="([^"]+)"> ${name} </property>`));
    assert.ok(m, `f4c.xml declares ${name}`);
    return Number(m[1]);
  };
  const f4c = sectionFor(LIST.find(({ aircraft }) => aircraft === F4C).name).body;
  const has = (phrase, why) => assert.ok(f4c.includes(phrase), `the F-4C's table says "${phrase}" (${why})`);

  // Trim speeds, clean and with the flaps (the table rounds 203.3 and 153.7 to the knot).
  has(`${declared('simple/trim-speed-kt')} knots clean`, 'simple/trim-speed-kt');
  has(`${Number(xml.match(/<property value="([^"]+)"> fcs\/afterburner-trim-speed-kt <\/property>/)[1])} with any afterburner`, 'fcs/afterburner-trim-speed-kt');
  has(`${Math.round(declared('simple/trim-speed-half-flaps-kt'))} knots at 1/2 and ${Math.round(declared('simple/trim-speed-landing-kt'))} at Full`, 'the flap trim speeds');
  // Copilot's Trim's slowest trim speeds (milestone 4.5, pull request 12).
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
  // The limits the game reports.
  has(`${F4C.limits.g} g, ${F4C.limits.knots} knots (f4c.js)`, 'F4C.limits');
});
