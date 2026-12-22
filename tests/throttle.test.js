// The throttle and the finger that has it (issue #184: a player's throttle went dead in flight, version 0.0.65). Its
// "done" lines, from the issue:
//   - the throttle takes the next touch however the last one ended: pointerup, pointercancel, lostpointercapture, or
//     no event at all;
//   - pausing and resuming leaves the throttle where it was set.
// And what the fix makes of two fingers: the newest has it, and the one before, moving or lifting, changes nothing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createThrottle } from '../src/ui/throttle.js';
import { LIST } from '../src/sim/aircraft/list.js';

/** A stand-in for the slider's element, its knob's travel 200 points long from the top of the screen: a finger is driven through its listeners. */
function slider() {
  const listeners = {}, thumb = { style: {} }, stripes = { style: {} }, rail = { getBoundingClientRect: () => ({ top: 0, height: 200 }) };
  const root = {
    querySelector: (name) => ({ '.rail': rail, '.thumb': thumb, '.ab': stripes })[name],
    classList: { toggle() {} },
    addEventListener: (type, listener) => { (listeners[type] ??= []).push(listener); },
    setAttribute() {},
    setPointerCapture() {},
  };
  const fire = (type, pointerId, clientY) => { for (const listener of listeners[type] ?? []) listener({ pointerId, clientY, preventDefault() {} }); };
  return { root, thumb, fire };
}
const BOTTOM = 200, TOP = 0;

for (const { aircraft } of LIST) {
  const make = () => {
    const s = slider(), seen = [];
    const throttle = createThrottle(s.root, (value) => seen.push(value), { mil: aircraft.mil ?? null, detent: aircraft.detent ?? null });
    return { ...s, seen, throttle };
  };

  test(`throttle, ${aircraft.model}: it takes the next touch however the last one ended, or if iOS never said it did`, () => {
    for (const ending of ['pointerup', 'pointercancel', 'lostpointercapture', null]) {
      const s = make();
      s.fire('pointerdown', 1, BOTTOM);
      if (ending) s.fire(ending, 1, BOTTOM);
      s.fire('pointerdown', 2, TOP);
      assert.equal(s.seen.at(-1), 1, `after ${ending ?? 'no event at all'}: the next finger has it`);
      assert.equal(s.thumb.style.top, '0%', 'and the knob is under it');
      s.fire('pointermove', 2, BOTTOM);
      assert.equal(s.seen.at(-1), 0, 'and follows it');
    }
  });

  test(`throttle, ${aircraft.model}: of two fingers the newest has it; the one before, moving or lifting, changes nothing`, () => {
    const s = make();
    s.fire('pointerdown', 1, BOTTOM);
    s.fire('pointerdown', 2, TOP);
    const count = s.seen.length;
    s.fire('pointermove', 1, BOTTOM);
    for (const ending of ['pointerup', 'lostpointercapture']) s.fire(ending, 1, BOTTOM);
    assert.equal(s.seen.length, count, 'the old finger changes nothing');
    s.fire('pointermove', 2, BOTTOM);
    assert.equal(s.seen.at(-1), 0, 'the new one still has it');
  });

  test(`throttle, ${aircraft.model}: letGo() leaves it where it was set; a finger still down is ignored until it lands again`, () => {
    const s = make();
    s.fire('pointerdown', 1, TOP);
    const count = s.seen.length;
    s.throttle.letGo();
    s.fire('pointermove', 1, BOTTOM);
    assert.equal(s.seen.length, count, 'nothing is sent, by letting go or by the finger that was down');
    assert.deepEqual([s.seen.at(-1), s.thumb.style.top], [1, '0%'], 'the throttle and the knob stay');
    s.fire('pointerdown', 1, BOTTOM);
    assert.equal(s.seen.at(-1), 0, 'landed again, it has it');
  });
}

test('the app lets go of the throttle on pausing, on a crash and at a new flight', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  for (const [where, body] of [['pause', /const pause = \(\) => \{[\s\S]*?\n\};/], ['crashed', /function crashed\(ended\) \{[\s\S]*?\n\}/], ['parkControls', /const parkControls = \(\) => \{[\s\S]*?\n\};/]]) {
    assert.match(main.match(body)?.[0] ?? '', /throttle\.letGo\(\);/, where);
  }
});
