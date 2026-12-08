// What the F-4C (aircraft/f4c/, src/sim/aircraft/f4c.js) took from the NASA F-4C, checked against the NASA F-4C's
// own files and settings. New here in version 0.0.28, when the NASA F-4C was set aside: these lines stood in the
// F-4C's own tests until then (tests/f4c.test.js and tests/f4c-ground.test.js, as the simple F-4C's, and
// tests/model.test.js), and need this airplane's files, so they came with it. Each is as it was, but for two:
//   - "the settings name its contact points" was `assert.equal(A.contacts, F4C.contacts)`: the same list, since the
//     F-4C's settings borrowed it. Since 0.0.28 the F-4C's settings hold their own copy, so the lists are compared
//     name for name (deepEqual).
//   - the book figures the F-4C's tests read (tests/checkride/f4c-book.js) are copied from this airplane's
//     reference sheet: each is checked to be the sheet's, value for value.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { F4C as NASA } from '../src/sim/aircraft/f4c.js';
import { F4C } from '../../../src/sim/aircraft/f4c.js';
import { C172P } from '../../../src/sim/aircraft/c172p.js';
import { controlsFrom, gentle } from '../../../src/input/pilot.js';
import { MAPPING, shape } from '../../../src/input/tilt.js';
import { bytesOf } from '../../../tests/checkride/files.js';
import * as BOOK from '../../../tests/checkride/f4c-book.js';
import * as REFERENCE from './checkride/f4c-reference.js';

const A = F4C;
const file = bytesOf(A, A.files[0]).toString(), dataBuilt = bytesOf(NASA, NASA.files[0]).toString();

// From tests/f4c.test.js (the simple F-4C's, until 0.0.28): "what is borrowed from the data-built F-4C is the same there".
test('f4c beside the NASA F-4C: what is borrowed from the NASA F-4C is the same there: the wheels and contact points, the throttles and afterburners, the flaps, speedbrakes and gear, element for element; the settings name its contact points', () => {
  const strip = (xml) => xml.replace(/<!--[^]*?-->/g, '').replace(/\s+/g, ' ').trim();
  const block = (xml, open, close) => { const from = xml.indexOf(open); assert.ok(from >= 0, `${open} is there`); return strip(xml.slice(from, xml.indexOf(close, from) + close.length)); };
  assert.equal(block(file, '<ground_reactions>', '</ground_reactions>'), block(dataBuilt, '<ground_reactions>', '</ground_reactions>'), 'the wheels and contact points');
  for (const name of ['Left throttle', 'Right throttle', 'Flaps', 'Speedbrakes', 'Landing gear']) assert.equal(block(file, `<channel name="${name}">`, '</channel>'), block(dataBuilt, `<channel name="${name}">`, '</channel>'), `the channel "${name}"`);
  for (const what of ['ixx', 'iyy', 'izz', 'ixz', 'emptywt']) assert.equal(strip(file).match(new RegExp(`<${what} [^>]*>[^<]*</${what}>`))[0], strip(dataBuilt).match(new RegExp(`<${what} [^>]*>[^<]*</${what}>`))[0], `${what}`);
  assert.deepEqual(A.contacts, NASA.contacts);
});

// New in 0.0.28: what the F-4C's settings held by reference to the NASA F-4C's until then, and now hold themselves.
test('f4c beside the NASA F-4C: the settings the F-4C borrowed are still the NASA F-4C\'s, value for value', () => {
  for (const key of ['stepping', 'flaps', 'mil', 'glb', 'crash', 'limits', 'engines', 'plumes', 'contacts']) assert.deepEqual(A[key], NASA[key], key);
  // But for the pilot's rudder, the F-4C's own since milestone 4.5, pull request 6 (docs/milestones/4.5.md; issue #42): an
  // eighth control, and the copilot's feet holding the slip it asks for. The NASA F-4C, set aside, has neither.
  // And for the Trim button and Copilot's Trim, the F-4C's own since pull request 11 (issue #103).
  const { rudder, trim, ...seven } = A.controls, { slip, ...feet } = A.assists.feet;
  assert.ok(rudder && slip && !('rudder' in NASA.controls) && !('slip' in NASA.assists.feet), 'the pilot\'s rudder is the F-4C\'s alone');
  assert.ok(trim && A.assists.copilotTrim && !('trim' in NASA.controls) && !('copilotTrim' in NASA.assists), 'and so are the Trim button and Copilot\'s Trim');
  assert.deepEqual(seven, NASA.controls, 'the seven controls');
  assert.deepEqual(feet, NASA.assists.feet, 'the copilot\'s feet');
  const { aileron, ...rest } = A.surfaces, { aileron: theirs, ...others } = NASA.surfaces;
  assert.deepEqual(rest, others, 'the model\'s moving parts, but for the ailerons (an ordinary pair on the F-4C)');
  assert.deepEqual([aileron.from, aileron.minus], [theirs.from, theirs.minus]);
});

// From tests/f4c-ground.test.js (the simple F-4C's, until 0.0.28): the steering curve its shared control run follows
// was read from this airplane's copilot, and the NASA F-4C's part of "how the stick is sent".
test('f4c beside the NASA F-4C: the nosewheel\'s curve in the control run is the NASA F-4C copilot\'s (and JSBSim\'s C172\'s): a half at 28 knots, power 3', () => {
  assert.deepEqual([NASA.assists.steer.wheel.halfAtKt, NASA.assists.steer.wheel.power], [28, 3]);
  assert.deepEqual([NASA.assists.steer.wheel.halfAtKt, NASA.assists.steer.wheel.power], [C172P.assists.steer.wheel.halfAtKt, C172P.assists.steer.wheel.power]);
});

test('f4c beside the NASA F-4C: how the stick is sent: the NASA F-4C keeps the softer middle on both, and says nothing', () => {
  const pilot = { throttle: 0.4, gear: true, flaps: 0.5, speedbrake: false, brake: false };
  const TEN_HELD = shape(10, MAPPING.rollDeadband, MAPPING.rollFull);
  for (const held of [-1, -0.75, -TEN_HELD, -0.1, 0, 0.1, TEN_HELD, 0.5, 0.75, 1]) {
    const sent = controlsFrom(pilot, { pitch: held, roll: -held }, NASA);
    assert.deepEqual([sent.pitch, sent.roll], [gentle(held), gentle(-held)], `${NASA.model} at ${held}: the softer middle`);
  }
  assert.equal(NASA.stick, undefined);
  assert.equal(NASA.straightStick, undefined, 'the bare flag of 0.0.24 is gone');
  console.log(`  a 10 degree tilt holds ${TEN_HELD.toFixed(3)} of the roll stick and sends ${controlsFrom(pilot, { pitch: 0, roll: TEN_HELD }, NASA).roll.toFixed(3)} on the NASA F-4C`);
});

test('f4c beside the NASA F-4C: every book figure the F-4C\'s tests read is this airplane\'s reference sheet\'s, value for value', () => {
  const entries = Object.entries(BOOK);
  assert.ok(entries.length > 0);
  for (const [name, ref] of entries) assert.deepEqual(ref, REFERENCE[name], name);
  console.log(`  ${entries.length} book figures, each the reference sheet's`);
});
