// The debug overlay (src/ui/overlay.js; milestone 8.5, pull request 4, #181: docs/milestones/8.5.md): the four lines the
// owner chose, word for word, and each fault's line there only while it is wrong. New in FSG.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LATE, LINGERS, WIDEST, createOverlay } from '../src/ui/overlay.js';

const MB = 1e6;
const FLIGHT = { flight: 1, time: 60, tilesWaiting: 0, fps: 59.9, leastFps: 56.2, stepsPerSecond: 120.02, behindMs: 17.4, droppedSeconds: 0, waitedSeconds: 0 };
const GOOD = { now: 100, version: '0.0.74', installed: true, airplane: 'F-4C', mode: 'flying', offline: 'yes', hawaii: { have: 173 * MB, total: 173 * MB, ready: true }, jsbsim: { why: '' }, stopped: null,
  flight: FLIGHT, tilt: { pitch: 3.24, roll: -1 }, rudder: 0, throttle: 0.55, level: null, touchdown: null };
const at = (change, flight = {}) => ({ ...GOOD, ...change, flight: { ...FLIGHT, ...flight } });
const FOUR = ['FSG 0.0.74  home-screen app  F-4C  flying', '60 frames/s (least 56)  120.0 steps/s  17 ms behind', 'tilt 3.2/-1.0  rudder 0.00  throttle 0.55', 'last touchdown: none yet'];
/** The fault lines alone: what stands over the four. */
const faults = (lines) => { assert.match(lines.at(-4), /^FSG /, 'the four lines are the last four'); return lines.slice(0, -4); };

test('with nothing wrong the overlay is the four lines', () => {
  const says = createOverlay();
  assert.deepEqual(says(GOOD), FOUR);
  assert.deepEqual(says(at({ mode: 'paused' }))[0], 'FSG 0.0.74  home-screen app  F-4C  paused');
  assert.deepEqual(says(at({ mode: 'start', installed: false }))[0], 'FSG 0.0.74  browser tab  F-4C  parked');
  assert.equal(says(at({ touchdown: { sinkFpm: 1234.4, knots: 138.2, g: 1.44 } })).at(-1), 'last touchdown: 1,234 ft/min, 138 kt, 1.4 g');
});

test('on Advanced Trim the third line says what the phone level holds; an airplane with no slider has no rudder there', () => {
  const says = createOverlay();
  assert.equal(says(at({ level: 349.6 }))[2], 'tilt 3.2/-1.0  rudder 0.00  throttle 0.55  level 350 kt');
  assert.equal(says(at({ level: NaN }))[2], 'tilt 3.2/-1.0  rudder 0.00  throttle 0.55  level - kt', 'the copilot has not said yet');
  assert.equal(says(at({ rudder: null }))[2], 'tilt 3.2/-1.0  throttle 0.55');
});

test('its widest line of readings is 59 characters or less', () => {
  const lines = createOverlay()(at({ version: '0.10.100', airplane: 'KC-135R', mode: 'crashed', tilt: { pitch: -12.3, roll: -45.6 }, rudder: -1, throttle: 1, level: 450, touchdown: { sinkFpm: 12345, knots: 300, g: 12.3 } },
    { fps: 120, leastFps: 100, behindMs: 250, droppedSeconds: 123.45, waitedSeconds: 1234.5 }));
  assert.equal(lines.length, 6);
  assert.equal(WIDEST, 59);
  for (const line of lines) assert.ok(line.length <= WIDEST, `${line.length}: ${line}`);
});

test('JSBSim not started: a line while it waits, while it starts and if it cannot, and none once it runs', () => {
  const says = createOverlay(), before = { ...GOOD, mode: 'start', flight: { flight: 0, tilesWaiting: 0 } };
  const first = 'FSG 0.0.74  home-screen app  F-4C  parked';
  assert.deepEqual(says({ ...before, jsbsim: null, hawaii: { have: null, total: null, ready: false } }), ['JSBSim: waits for Hawaii', first]);
  assert.deepEqual(says({ ...before, jsbsim: null, hawaii: { have: 12 * MB, total: 173 * MB, ready: false } }), ['JSBSim: waits for Hawaii, 12 of 173 MB', first]);
  assert.deepEqual(says({ ...before, jsbsim: null }), ['JSBSim: starting', first]);
  assert.deepEqual(says({ ...before, jsbsim: { error: 'no memory' }, stopped: 'JSBSim did not start' }), ['JSBSim did not start: no memory', first], 'said once');
  assert.deepEqual(says(GOOD), FOUR);
  assert.deepEqual(faults(says(at({ jsbsim: { why: 'the fast build did not start' } }))), ['JSBSim fallback build: the fast build did not start']);
});

test('not ready offline, and a flight stopped: a line each while they are so', () => {
  const says = createOverlay();
  assert.deepEqual(faults(says(at({ offline: 'not yet' }))), ['not ready offline yet']);
  assert.deepEqual(faults(says(at({ offline: 'no' }))), ['not ready offline']);
  assert.deepEqual(faults(says(at({ stopped: 'the Worker failed' }))), ['stopped: the Worker failed']);
  assert.deepEqual(says(GOOD), FOUR);
});

for (const [what, key, line] of [
  ['steps lost', 'droppedSeconds', (s) => `steps lost: ${s.toFixed(2)} s of this flight`],
  ['ground waited for', 'waitedSeconds', (s) => `waited for ground: ${s.toFixed(1)} s of this flight`],
]) test(`${what}: a line from when it happens until ${LINGERS} seconds of flight have gone by without more`, () => {
  const says = createOverlay(), look = (time, total, flight = 1) => faults(says(at({}, { time, flight, [key]: total })));
  assert.deepEqual(look(60, 0), []);
  assert.deepEqual(look(61, 0.4), [line(0.4)]);
  assert.deepEqual(look(61, 0.4), [line(0.4)], 'paused, the flight\'s clock stands still and the line stays for a screenshot');
  assert.deepEqual(look(64, 0.7), [line(0.7)], 'more of it');
  assert.deepEqual(look(64 + LINGERS - 0.1, 0.7), [line(0.7)]);
  assert.deepEqual(look(64 + LINGERS, 0.7), []);
  assert.deepEqual(look(80, 0.8), [line(0.8)], 'and again');
  assert.deepEqual(look(10, 0, 2), [], 'a new flight begins with none');
  assert.deepEqual(look(11, 0.1, 2), [line(0.1)], 'and counts its own');
  assert.deepEqual(look(600, 0.9, 2), [line(0.9)]);
  assert.deepEqual(look(10, 0, 2), [], 'and so does the first flight of a fresh Worker, which may have the same number');
  assert.deepEqual(look(11, 0.2, 2), [line(0.2)]);
});

test(`tiles still arriving: a line once some have been on their way for ${LATE} second, and none when they are in`, () => {
  const says = createOverlay(), look = (now, tilesWaiting) => faults(says(at({ now }, { tilesWaiting })));
  assert.deepEqual(look(100, 4), [], 'new ground in flight is in within half a second: no fault');
  assert.deepEqual(look(100.5, 2), []);
  assert.deepEqual(look(100.75, 0), []);
  assert.deepEqual(look(106, 4), [], 'the next ones are counted afresh');
  assert.deepEqual(look(107, 3), ['tiles still arriving: 3']);
  assert.deepEqual(look(107.25, 0), []);
});
