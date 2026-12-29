// The throttle's finger (milestone 8.5, pull request 2; docs/milestones/8.5.md; issue #184). Its "done" lines, written
// in the plan before it was built, that run headless here:
//   - the throttle takes the next touch after each way the last one can end: pointerup, pointercancel,
//     lostpointercapture, and no event at all;
//   - a second finger landing while the first is still down takes it, and the first one's moves and lift then change nothing;
//   - Pause and Resume leave the throttle where it was set, and the next touch moves it.
// The detent and the MIL band are tests/tilt.test.js's, unchanged. Whether a brushing hand is a bother is the owner's phone's.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createThrottle } from '../src/ui/throttle.js';

/** A stand-in for the throttle's element, its groove 100 points tall from 0 at the top: a finger is driven through its listeners. */
function groove() {
  const listeners = {}, captured = [], seen = [];
  const parts = { '.rail': { getBoundingClientRect: () => ({ top: 0, height: 100 }) }, '.thumb': { style: {} }, '.ab': { style: {} } };
  const root = {
    querySelector: (name) => parts[name],
    addEventListener: (type, listener) => { (listeners[type] ??= []).push(listener); },
    setAttribute() {},
    setPointerCapture: (id) => captured.push(id),
    classList: { toggle() {} },
  };
  /** `up`: how far up the groove the finger is, 0 to 1. */
  const fire = (type, pointerId, up) => { for (const listener of listeners[type] ?? []) listener({ pointerId, clientY: (1 - up) * 100, preventDefault() {} }); };
  const throttle = createThrottle(root, (value) => seen.push(value));   // a plain one: the throttle is the finger's place
  return { throttle, fire, captured, seen, now: () => Math.round(seen.at(-1) * 1000) / 1000 };
}

for (const end of ['pointerup', 'pointercancel', 'lostpointercapture', null]) {
  test(`the next touch is taken after one that ended with ${end ?? 'no event at all'}`, () => {
    const t = groove();
    t.fire('pointerdown', 1, 0.3);
    t.fire('pointermove', 1, 0.5);
    assert.equal(t.now(), 0.5);
    if (end) {
      t.fire(end, 1, 0.5);
      t.fire('pointermove', 1, 0.9);
      assert.equal(t.now(), 0.5, 'let go, that finger moves it no more, and it stays where it was left');
    }
    t.fire('pointerdown', 2, 0.7);
    assert.equal(t.now(), 0.7, 'the next touch takes it');
    t.fire('pointermove', 2, 0.8);
    assert.equal(t.now(), 0.8, 'and moves it');
    assert.deepEqual(t.captured, [1, 2], 'each finger is captured, so every move of it comes to the throttle');
  });
}

test('a second finger landing while the first is down takes it; the first one moving or lifting then changes nothing', () => {
  const t = groove();
  t.fire('pointerdown', 1, 0.2);
  t.fire('pointerdown', 2, 0.6);
  assert.equal(t.now(), 0.6);
  const calls = t.seen.length;
  t.fire('pointermove', 1, 0.1);
  t.fire('pointerup', 1, 0.1);
  t.fire('lostpointercapture', 1, 0.1);
  assert.equal(t.seen.length, calls, 'the first finger sends nothing');
  t.fire('pointermove', 2, 0.65);
  assert.equal(t.now(), 0.65, 'and the second still has it');
});

test('letGo(): paused, crashed or a new flight, a finger still down has it no more, the throttle stays where it was set, and the next touch moves it', () => {
  const t = groove();
  t.fire('pointerdown', 3, 0.75);
  const calls = t.seen.length;
  t.throttle.letGo();
  t.fire('pointermove', 3, 0.2);
  t.fire('pointerup', 3, 0.2);
  assert.equal(t.seen.length, calls, 'nothing is sent by letting go, nor by the finger that was down');
  assert.equal(t.now(), 0.75);
  t.fire('pointerdown', 4, 0.4);
  assert.equal(t.now(), 0.4);
  // The app lets go in the three places it centres the rudder slider; only a new flight sets the throttle.
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const body = (from, to) => { const start = main.indexOf(from); assert.ok(start >= 0, from); return main.slice(start, main.indexOf(to, start)); };
  const pause = body('const pause = () => {', '\n};'), crash = body('function crashed(why) {', '\n}'), start = body('const setControls = (', '\n};');
  for (const place of [pause, crash, start]) assert.match(place, /throttle\.letGo\(\);/);
  for (const place of [pause, crash]) assert.doesNotMatch(place, /throttle\.set\(/);
  assert.match(start, /throttle: power \}\) => \{[\s\S]*throttle\.set\(power\);/, 'to the one the flight starts with (milestone 8.5, pull request 6)');
});
