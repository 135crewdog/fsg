// The rudder slider on screen (milestone 4.5, pull request 7; docs/milestones/4.5.md). Its "done" lines, written in
// the plan before it was built, that run headless here:
//   - 50 points right from the first touch sends 1, 25 sends a quarter, lifting sends 0;
//   - a finger that leaves the track keeps the rudder;
//   - the Cessna (a headless test airplane) shows no slider.
// The rest (inside the safe area, no overlaps, 44-point targets, a drag that wanders over the buttons presses none)
// are the Chromium run's, tests/browser/app.chromium.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FULL_POINTS, createRudder, rudderFromSlide } from '../src/ui/rudder.js';
import { controlsFrom } from '../src/input/pilot.js';
import { C172P } from '../src/sim/aircraft/c172p.js';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { LIST } from '../src/sim/aircraft/list.js';

/** A stand-in for the slider's element: it keeps its listeners, and a finger is driven through them. */
function slider() {
  const listeners = {}, thumb = { style: {} }, attributes = {}, captured = [];
  const root = {
    querySelector: () => thumb,
    addEventListener: (type, listener) => { (listeners[type] ??= []).push(listener); },
    setAttribute: (name, value) => { attributes[name] = value; },
    setPointerCapture: (id) => captured.push(id),
  };
  const fire = (type, pointerId, clientX) => { for (const listener of listeners[type] ?? []) listener({ pointerId, clientX, preventDefault() {} }); };
  return { root, thumb, attributes, captured, fire };
}

/** What goes to the game from the slider as held: the F-4C's eighth control, with the softer middle. */
const sent = (held) => controlsFrom({ throttle: 0, rudder: held }, { pitch: 0, roll: 0 }, F4C).rudder;

test('full rudder is 50 points either way from where the finger lands; the slide is measured from there, not from the middle', () => {
  assert.equal(FULL_POINTS, 50);
  assert.equal(rudderFromSlide(50), 1);
  assert.equal(rudderFromSlide(-50), -1);
  assert.equal(rudderFromSlide(25), 0.5);
  assert.equal(rudderFromSlide(200), 1, 'past full is full');
  assert.equal(rudderFromSlide(Number.NaN), 0);
});

test('a finger: 50 points right from its first touch sends 1, 25 sends a quarter, lifting sends 0', () => {
  const s = slider(), seen = [];
  createRudder(s.root, (value) => seen.push(value));
  s.fire('pointerdown', 7, 600);   // lands right of the groove's middle: asks for nothing yet
  assert.deepEqual(seen, [], 'landing asks for nothing');
  assert.deepEqual(s.captured, [7], 'the finger is captured, so every move of it comes to the slider');
  s.fire('pointermove', 7, 650);
  assert.equal(seen.at(-1), 1);
  assert.equal(sent(seen.at(-1)), 1, 'full right sends full right');
  s.fire('pointermove', 7, 625);
  assert.equal(seen.at(-1), 0.5);
  assert.ok(Math.abs(sent(seen.at(-1)) - 0.25) < 1e-12, `25 points sends a quarter (${sent(seen.at(-1))}), the roll's softer middle`);
  s.fire('pointermove', 7, 550);
  assert.equal(sent(seen.at(-1)), -1, '50 points left of the first touch is full left');
  assert.equal(s.thumb.style.transform, 'translateX(-50.0px)', 'the knob shows it, at the groove\'s left end');
  s.fire('pointerup', 7, 550);
  assert.equal(seen.at(-1), 0, 'lifting centres it at once');
  assert.equal(s.thumb.style.transform, '', 'and the knob springs back to the middle');
  assert.equal(s.attributes['aria-valuenow'], '0');
});

test('a finger that leaves the track keeps the rudder until it lifts; only left and right count; a second finger is not taken', () => {
  const s = slider(), seen = [];
  createRudder(s.root, (value) => seen.push(value));
  s.fire('pointerdown', 1, 700);
  s.fire('pointermove', 1, 730);
  s.fire('pointermove', 1, 830);   // past the slider's end, off over the screen's edge (clientY plays no part)
  assert.equal(seen.at(-1), 1, 'full, and still held');
  s.fire('pointerdown', 2, 650);
  s.fire('pointermove', 2, 600);
  assert.equal(seen.at(-1), 1, 'a second finger does nothing');
  s.fire('pointerup', 2, 600);
  assert.equal(seen.at(-1), 1, 'nor does its lifting');
  s.fire('pointercancel', 1, 830);
  assert.equal(seen.at(-1), 0, 'iOS taking the touch is lifting');
  s.fire('pointerdown', 2, 400);
  s.fire('pointermove', 2, 412.5);
  assert.equal(seen.at(-1), 0.25, 'and a new finger is measured from where it lands');
});

test('centre(): paused, hidden, crashed or a new flight, the rudder is centred and a finger still down is let go', () => {
  const s = slider(), seen = [];
  const rudder = createRudder(s.root, (value) => seen.push(value));
  s.fire('pointerdown', 3, 500);
  s.fire('pointermove', 3, 470);
  assert.equal(rudder.value, -0.6);
  rudder.centre();
  assert.equal(rudder.value, 0);
  assert.equal(seen.at(-1), 0);
  s.fire('pointermove', 3, 450);
  assert.equal(rudder.value, 0, 'the finger that was down asks for nothing more');
  s.fire('pointerup', 3, 450);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  for (const where of [/const pause = \(\) => \{[\s\S]*?rudder\?\.centre\(\);[\s\S]*?\n\};/, /function crashed\(why\) \{[\s\S]*?rudder\?\.centre\(\);[\s\S]*?\n\}/, /const setControls = \([^)]*\) => \{[\s\S]*?rudder\?\.centre\(\);[\s\S]*?\n\};/]) {
    assert.match(main, where);
  }
});

test('the slider is only for an airplane whose settings give the pilot a rudder: the F-4C, the P-51D, the KC-135R and the B-26B, not the Cessna', () => {
  assert.ok(F4C.controls.rudder, 'the F-4C has it');
  assert.ok(!C172P.controls.rudder, 'the Cessna has none');
  assert.equal(controlsFrom({ throttle: 0, rudder: 1 }, { pitch: 0, roll: 0 }, C172P).rudder, undefined, 'and sends none');
  // To 0.0.51 the list was the F-4C alone: ['f4c']. Since 0.0.52 (milestone 5, pull request 7) the P-51D has it too,
  // and since 0.0.56 (milestone 6, pull request 6) the KC-135R, and since 0.0.65 (milestone 7, pull request 5) the B-26B.
  assert.deepEqual(LIST.filter(({ aircraft }) => aircraft.controls.rudder).map(({ aircraft }) => aircraft.model), ['f4c', 'p51d', 'kc135r', 'b26b', 'f35a'], 'of the app\'s airplanes, all five');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /rudder = aircraft\.controls\.rudder \? createRudder\(\$\('rudder'\)/);
  assert.match(main, /\$\('rudder'\)\.hidden = !rudder;/);
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(page, /<div id="rudder" role="slider" aria-label="Rudder"[^>]* hidden>/, 'hidden until the app shows it');
});
