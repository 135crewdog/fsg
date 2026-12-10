// The Brakes button on screen with no weight on the wheels (milestone 5, pull request 5; docs/milestones/5.md; issue
// #111). Its "done" line, written in the plan before it was built, that runs headless here: "in the air ... the
// button is faded and a tap changes nothing; on touchdown the brakes are as they were left". What the flight does
// with the button is tests/brakes.test.js; the button in the app, faded on the phone's screen, is the Chromium
// run's (tests/browser/app.chromium.mjs).
//
// How it is read, written before this file's first run: the button is src/ui/brakes.js's, wired as src/main.js
// wires it (a tap that counts turns the pilot's brake over and sends the controls). "Faded": the button says it is
// disabled (aria-disabled, which style.css fades to 0.4, as it does the Trim button on the ground). "A tap changes
// nothing": the pilot's brake is as it was, and nothing is sent. "As they were left": after taps in the air, with
// a wheel on the ground again the pilot's brake is what it was at liftoff, and the next tap turns it over.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createBrakesButton } from '../src/ui/brakes.js';
import { controlsFrom } from '../src/input/pilot.js';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { P51D } from '../src/sim/aircraft/p51d.js';

/** A stand-in for the button's element: it keeps its listeners and attributes, and counts every time it is written. */
function button() {
  const listeners = {}, attributes = {};
  let writes = 0;
  const root = { addEventListener: (type, listener) => { (listeners[type] ??= []).push(listener); }, setAttribute: (name, value) => { attributes[name] = value; writes++; } };
  return { root, attributes, tap: () => { for (const listener of listeners.click ?? []) listener({}); }, get writes() { return writes; } };
}

for (const aircraft of [F4C, P51D]) {
  test(`brakes button, ${aircraft.model}: "in the air ... the button is faded and a tap changes nothing; on touchdown the brakes are as they were left"`, () => {
    for (const left of [true, false]) {
      const b = button(), sent = [], pilot = { throttle: 1, gear: true, flaps: 0.5, speedbrake: false, brake: left, rudder: 0, trim: false };
      const brakes = createBrakesButton(b.root, () => { pilot.brake = !pilot.brake; sent.push(controlsFrom(pilot, { pitch: 0, roll: 0 }, aircraft)); });
      // On its wheels it is the button it always was.
      brakes.show(true);
      assert.ok(!brakes.dead && b.attributes['aria-disabled'] !== 'true', 'on its wheels: not faded');
      b.tap();
      assert.deepEqual([pilot.brake, sent.length, sent.at(-1).brake], [!left, 1, !left], 'on its wheels a tap turns the brakes over, and sends it');
      b.tap();
      assert.deepEqual([pilot.brake, sent.length, sent.at(-1).brake], [left, 2, left], 'and back');
      // Off the ground: faded, and a tap changes nothing.
      brakes.show(false);
      assert.ok(brakes.dead && b.attributes['aria-disabled'] === 'true', 'with no wheel on the ground: faded');
      for (let k = 0; k < 3; k++) b.tap();
      assert.deepEqual([pilot.brake, sent.length], [left, 2], 'a tap changes nothing, and nothing is sent');
      // A state comes every 10 ms: the page is written only when it changes.
      const writes = b.writes;
      for (let k = 0; k < 100; k++) brakes.show(false);
      assert.equal(b.writes, writes, 'the page is touched only when it changes');
      // Down again: as they were left.
      brakes.show(true);
      assert.ok(!brakes.dead && b.attributes['aria-disabled'] === 'false', 'on touchdown it is back');
      assert.equal(pilot.brake, left, 'and the brakes are as they were left');
      b.tap();
      assert.deepEqual([pilot.brake, sent.length, sent.at(-1).brake], [!left, 3, !left], 'and a tap counts again');
    }
  });
}

test('brakes button: the app wires it to the Brakes button, shows it at a new flight and with every state, and fades it as it does the Trim button', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(main, /createBrakesButton\(\$\('brake'\), \(\) => tap\('brake'\)\)/, 'the Brakes button\'s taps go through it');
  assert.match(main, /if \(control !== 'brake'\) \$\(control\)\.addEventListener\('click'/, 'and through nothing else');
  assert.equal(main.split('brakesButton?.show(flight.onWheels)').length, 3, 'shown at a new flight, and with every state');
  const fade = (selector) => css.match(new RegExp(`${selector.replace(/[[\]"]/g, '\\$&')}[^{]*\\{ opacity: ([\\d.]+); \\}`))?.[1];
  assert.equal(fade('#toggles button[aria-disabled="true"]'), '0.4');
  assert.equal(fade('#toggles button[aria-disabled="true"]'), fade('#trim[aria-disabled="true"]'), 'faded as the Trim button is on the ground');
});
