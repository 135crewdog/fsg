// The Trim button on screen (milestone 4.5, pull request 12; docs/milestones/4.5.md). Its "done" lines, written in the
// plan before it was built, that run headless here:
//   - the button down sends `trim` held, and up sends it let go;
//   - a release the flight took makes the phone's pitch angle the neutral and sends a neutral stick in that same
//     message, the roll's neutral as it was;
//   - a release the flight did not take changes nothing.
// The rest (inside the safe area, no overlaps, 44-point targets, held with one thumb while the other works the rudder
// or the throttle, a drag that starts on it presses nothing else, the switch) are the Chromium run's,
// tests/browser/app.chromium.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTrimButton } from '../src/ui/trim.js';
import { createTilt } from '../src/input/tilt.js';
import { controlsFrom } from '../src/input/pilot.js';
import { C172P } from '../src/sim/aircraft/c172p.js';
import { F4C } from '../src/sim/aircraft/f4c.js';

const D = Math.PI / 180;

// What the phone's sensor reads (beta, gamma in degrees) when "up" lies along (x, y, z) in the phone's own directions
// (tests/tilt.test.js's, from the sensor's definition, W3C DeviceOrientation).
function sensor([x, y, z]) {
  for (const beta of [Math.asin(y), Math.PI - Math.asin(y)]) {
    const c = Math.cos(beta);
    if (Math.abs(c) < 1e-9) return { beta: beta / D, gamma: 0 };
    if (z / c >= -1e-12) return { beta: beta / D, gamma: Math.atan2(-x / c, z / c) / D };
  }
  throw new Error('no reading');
}

/** A stand-in for the button's element: it keeps its listeners, and a finger is driven through them. */
function button() {
  const listeners = {}, options = {}, attributes = {}, captured = [];
  const root = {
    dataset: {},
    addEventListener: (type, listener, how) => { (listeners[type] ??= []).push(listener); (options[type] ??= []).push(how); },
    setAttribute: (name, value) => { attributes[name] = value; },
    setPointerCapture: (id) => captured.push(id),
  };
  const fire = (type, pointerId) => { for (const listener of listeners[type] ?? []) listener({ pointerId, preventDefault() {} }); };
  return { root, listeners, options, attributes, captured, fire };
}

/**
 * The app's wiring, as src/main.js has it, with a made-up phone: a window that takes the sensor's events and a screen
 * turned to landscape. `phone(back, clockwise)` holds it tipped `back` degrees (top edge toward the pilot) from a lean
 * of 15 and turned `clockwise`, and sends twenty readings. Every message to the game is kept in `sent`; `flight` is what
 * the flight last said beside its state.
 */
function app(run, { answered = true } = {}) {
  const had = { window: globalThis.window, screen: globalThis.screen };
  globalThis.window = new EventTarget();
  globalThis.screen = { orientation: { angle: 90 } };
  try {
    const sent = [], pilot = { throttle: 0.8, gear: false, flaps: 0, speedbrake: false, brake: false, rudder: 0, trim: false };
    const flight = { said: null };
    const send = () => sent.push(controlsFrom(pilot, tilt.stick, F4C));
    const tilt = createTilt({ onStick: send });
    let t = 0;
    const phone = (back, clockwise) => {
      for (let k = 0; k < 20; k++) {
        const u = [-Math.sin(clockwise * D) * Math.cos((back - 15) * D), Math.cos(clockwise * D) * Math.cos((back - 15) * D), -Math.sin((back - 15) * D)];
        const a = -90 * D, c = Math.cos(a), s = Math.sin(a);
        const { beta, gamma } = sensor([c * u[0] - s * u[1], s * u[0] + c * u[1], u[2]]);
        const event = new Event('deviceorientation');
        Object.defineProperties(event, { beta: { value: beta }, gamma: { value: gamma }, timeStamp: { value: (t += 16) } });
        globalThis.window.dispatchEvent(event);
      }
    };
    const b = button();
    // As src/fdm.js's controls request: a promise that settles once the flight has the message. With `answered` false
    // the test settles it (`arrive()`); otherwise nothing is returned, as when no flight is waited on.
    const waiting = [];
    const arrive = () => { for (const settle of waiting.splice(0)) settle(); return Promise.resolve(); };
    const trim = createTrimButton(b.root, {
      tilt, said: () => flight.said,
      onChange(held) { pilot.trim = held; send(); return answered ? undefined : new Promise((settle) => waiting.push(settle)); },
    });
    phone(0, 0);   // the neutral, taken at the first reading as at Fly
    return run({ sent, pilot, flight, tilt, phone, b, trim, arrive });
  } finally {
    globalThis.window = had.window;
    globalThis.screen = had.screen;
  }
}

test('the button down sends trim held, and up sends it let go', () => {
  app(({ sent, b, trim }) => {
    const before = sent.length;
    b.fire('pointerdown', 3);
    assert.equal(sent.length, before + 1, 'a press sends one message');
    assert.equal(sent.at(-1).trim, true, 'held');
    assert.deepEqual(b.captured, [3], 'the finger is captured, so a drag that starts on it is the button\'s alone');
    assert.equal(trim.held, true);
    b.fire('pointerdown', 4);
    assert.equal(sent.length, before + 1, 'a second finger on it changes nothing');
    b.fire('pointerup', 4);
    assert.equal(sent.length, before + 1, 'nor does that finger lifting');
    b.fire('pointerup', 3);
    assert.equal(sent.length, before + 2, 'lifting sends one message');
    assert.equal(sent.at(-1).trim, false, 'let go');
    b.fire('pointerdown', 5);
    b.fire('pointercancel', 5);
    assert.equal(sent.at(-1).trim, false, 'iOS taking the touch lets it go');
    b.fire('pointerdown', 6);
    trim.letGo();
    assert.equal(sent.at(-1).trim, false, 'and so does the app (pause, a crash, a new flight)');
    const after = sent.length;
    b.fire('pointerup', 6);
    assert.equal(sent.length, after, 'that finger lifting later sends nothing more');
  });
});

test('a release the flight took: the phone\'s pitch angle is the new neutral, and the stick sent with the let-go is neutral; the roll\'s neutral as it was', () => {
  app(({ sent, flight, tilt, phone, b }) => {
    const roll0 = tilt.raw.neutral.roll;
    phone(-9, 12);   // 9 degrees forward, and a little right: level at 600 knots on Simple Trim's clean setting
    assert.ok(sent.at(-1).pitch < -0.25 && sent.at(-1).roll > 0.05, `forward and right stick held (${sent.at(-1).pitch.toFixed(3)}, ${sent.at(-1).roll.toFixed(3)})`);
    b.fire('pointerdown', 1);
    flight.said = { has: true, trimming: 0, knots: 600 };   // the copilot has the stabilator
    phone(-2, 12);   // the pilot brings the phone to where he wants level to be: 2 degrees forward of the old neutral
    const pitchHeld = tilt.raw.pitch, rollStick = tilt.stick.roll, count = sent.length;
    b.fire('pointerup', 1);
    assert.equal(sent.length, count + 1, 'one message');
    const message = sent.at(-1);
    assert.equal(message.trim, false, 'that lets the button go');
    assert.equal(message.pitch, 0, 'with the stick neutral in pitch');
    assert.equal(message.roll, controlsFrom({}, { pitch: 0, roll: rollStick }, F4C).roll, 'and the roll as it was held');
    assert.equal(tilt.raw.neutral.pitch, pitchHeld, 'the phone\'s pitch angle at that moment is the neutral');
    assert.equal(tilt.raw.neutral.roll, roll0, 'the roll\'s neutral is not touched');
    phone(-2, 12);
    assert.ok(Math.abs(sent.at(-1).pitch) < 1e-9, `held there, the stick stays neutral in pitch (${sent.at(-1).pitch})`);
    assert.ok(sent.at(-1).roll > 0.05, 'and the roll is still the roll held');
    phone(4, 12);
    assert.ok(sent.at(-1).pitch > 0.1, 'tipped back from there: back stick, from the new level');
  });
});

test('a release the flight did not take changes nothing', () => {
  app(({ sent, flight, tilt, phone, b }) => {
    phone(-9, 12);
    const neutral = { ...tilt.raw.neutral }, held = sent.at(-1);
    b.fire('pointerdown', 1);
    flight.said = { has: false, trimming: 0, knots: 600 };   // he could not take it (in a turn, say): the button does nothing
    phone(-2, 12);
    const moved = sent.at(-1);
    assert.ok(moved.pitch > held.pitch, 'the tilt still flies while the button is held');
    b.fire('pointerup', 1);
    assert.deepEqual({ ...tilt.raw.neutral }, neutral, 'the neutral is as it was');
    assert.deepEqual(sent.at(-1), { ...moved, trim: false }, 'and the message only lets the button go: the stick as held');
    flight.said = null;   // and a flight that says nothing at all (Simple Trim)
    b.fire('pointerdown', 2);
    b.fire('pointerup', 2);
    assert.deepEqual({ ...tilt.raw.neutral }, neutral, 'the same with a flight that says nothing');
  });
});

test('a quick tap, let go before the flight has answered it: the release waits for the answer, and then sets the new level in the same message as letting go (Codex, pull request 12)', async () => {
  await app(async ({ sent, pilot, flight, tilt, phone, b, trim, arrive }) => {
    phone(-9, 12);
    flight.said = { has: false, trimming: 0, knots: 600 };
    b.fire('pointerdown', 1);
    phone(-2, 12);
    const pitchHeld = tilt.raw.pitch, count = sent.length;
    b.fire('pointerup', 1);
    assert.equal(sent.length, count, 'nothing is sent yet');
    assert.equal(pilot.trim, true, 'the button is still held, as far as the flight knows');
    assert.equal(trim.held, false, 'though the finger is off it');
    trim.show(flight.said);   // a state already on its way when the press got there: it does not answer it
    assert.equal(sent.length, count, 'a state from before the flight had the press does not decide it');
    await arrive();
    flight.said = { has: true, trimming: 0, knots: 600 };   // the next state: he took it
    trim.show(flight.said);
    assert.equal(sent.length, count + 1, 'the answer lets it go: one message');
    assert.equal(sent.at(-1).trim, false);
    assert.equal(sent.at(-1).pitch, 0, 'with the stick neutral in pitch, not added to his new trim');
    assert.equal(tilt.raw.neutral.pitch, pitchHeld, 'and the phone\'s pitch angle then is the new level');
  }, { answered: false });
});

test('a quick tap the flight did not take, and one cut short by a pause, change nothing', async () => {
  await app(async ({ sent, flight, tilt, phone, b, trim, arrive }) => {
    phone(-9, 12);
    const neutral = { ...tilt.raw.neutral };
    b.fire('pointerdown', 1);
    b.fire('pointerup', 1);
    await arrive();
    flight.said = { has: false, trimming: 0, knots: 600 };
    trim.show(flight.said);
    assert.equal(sent.at(-1).trim, false, 'let go once the answer came');
    assert.deepEqual({ ...tilt.raw.neutral }, neutral, 'he did not take it: the neutral is as it was');
    const count = sent.length;
    b.fire('pointerdown', 2);
    b.fire('pointerup', 2);
    trim.letGo();   // the app pauses before the answer comes
    assert.equal(sent.length, count + 2, 'the pause lets it go at once');
    assert.equal(sent.at(-1).trim, false);
    assert.deepEqual({ ...tilt.raw.neutral }, neutral, 'decided from what the flight last said: he did not have it');
    await arrive();
    trim.show({ has: true, trimming: 0, knots: 600 });
    assert.equal(sent.length, count + 2, 'and nothing more is sent when the late answer comes');
  }, { answered: false });
});

test('held, it brings up no iPhone magnifier: the touch\'s own action is cancelled on the button, and that alone (the owner\'s phone, 0.0.44)', () => {
  app(({ sent, b }) => {
    assert.equal(b.listeners.touchstart?.length, 1, 'one touchstart listener');
    assert.equal(b.options.touchstart[0]?.passive, false, 'not passive, or iOS ignores its cancel');
    let cancelled = false;
    const count = sent.length;
    b.listeners.touchstart[0]({ preventDefault() { cancelled = true; } });
    assert.ok(cancelled, 'it cancels the touch');
    assert.equal(sent.length, count, 'and sends nothing: the pointer events work the button');
  });
});

test('the button shows what the flight says: white while the copilot has the stabilator, a chevron up or down while he trims by himself', () => {
  app(({ b, trim }) => {
    trim.show(null);
    assert.equal(b.attributes['aria-pressed'], 'false');
    assert.equal(b.root.dataset.trimming, undefined);
    trim.show({ has: true, trimming: 0, knots: 600 });
    assert.equal(b.attributes['aria-pressed'], 'true', 'white');
    trim.show({ has: false, trimming: 1, knots: 300 });
    assert.equal(b.attributes['aria-pressed'], 'false');
    assert.equal(b.root.dataset.trimming, 'down', 'nose up is a slower trim speed: the chevron down (the owner, 9 December 2026)');
    trim.show({ has: false, trimming: -1, knots: 400 });
    assert.equal(b.root.dataset.trimming, 'up', 'nose down is a faster trim speed: the chevron up');
    trim.show({ has: false, trimming: 0, knots: 400 });
    assert.equal(b.root.dataset.trimming, undefined, 'and nothing while he does not');
    // Faded where it does nothing (on the ground), and not in the air (the owner, 9 December 2026).
    trim.show({ has: false, trimming: 0, knots: 200, can: false });
    assert.equal(b.attributes['aria-disabled'], 'true', 'on the ground: faded');
    trim.show({ has: false, trimming: 0, knots: 200, can: true });
    assert.equal(b.attributes['aria-disabled'], 'false', 'in the air: not');
  });
});

test('the F-4C sends the Trim button as its ninth control; the Cessna, a headless test airplane, has none and sends none', () => {
  const pilot = { throttle: 0, trim: true };
  assert.equal(controlsFrom(pilot, { pitch: 0, roll: 0 }, F4C).trim, true);
  assert.equal(controlsFrom({ ...pilot, trim: 'yes' }, { pitch: 0, roll: 0 }, F4C).trim, true, 'true or false, whatever comes in');
  assert.equal(controlsFrom({ throttle: 0 }, { pitch: 0, roll: 0 }, F4C).trim, false);
  assert.equal(controlsFrom(pilot, { pitch: 0, roll: 0 }, C172P).trim, undefined);
});
