// The pilot's controls, headless: device tilt to stick, the throttle, the buttons, and what is sent.
// After 135crewdog/wings, tests/controls.test.js, commit 6d689b7: Wings' two tilt tests are kept as they are.
// (Its look-around test is tests/look.test.js; its throttle test was of a throttle with a MIL detent, and the
// throttle's tests here are FSG's own.) New for FSG: a reading that is not a number, what is sent, the buttons.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAPPING, createTilt, smooth, stickFrom, tiltOf, upInScreen } from '../src/input/tilt.js';
import { BUTTONS, GENTLE, buttonsFor, controlsFrom, gentle } from '../src/input/pilot.js';
import { DT, Flight } from '../src/sim/game.js';
import { VARIANTS, loadVariant } from '../jsbsim/tests/lib/node.js';
import { positionFromThrottle, throttleFromPosition } from '../src/ui/throttle.js';
import { C172P } from '../src/sim/aircraft/c172p.js';
import { F16 } from '../src/sim/aircraft/f16.js';
import { KC135R } from '../src/sim/aircraft/kc135r.js';

const D = Math.PI / 180;
const near = (a, b, tolerance, what) => assert.ok(Math.abs(a - b) <= tolerance, `${what}: ${a} vs ${b}`);

// What the phone's sensor reads (beta, gamma in degrees) when "up" lies along
// (x, y, z) in the phone's own directions: x to its right edge, y to its top
// edge, z out of the screen. From the sensor's definition (W3C DeviceOrientation).
function sensor([x, y, z]) {
  for (const beta of [Math.asin(y), Math.PI - Math.asin(y)]) {
    const c = Math.cos(beta);
    if (Math.abs(c) < 1e-9) return { beta: beta / D, gamma: 0 };
    if (z / c >= -1e-12) return { beta: beta / D, gamma: Math.atan2(-x / c, z / c) / D };
  }
  throw new Error('no reading');
}

// A phone held in landscape like a steering wheel, the screen turned
// `screenAngle` from portrait, tipped `back` degrees (top edge toward the
// pilot) and turned `clockwise` degrees as the pilot sees it. Returns the tilt.
function held(screenAngle, back, clockwise) {
  // "Up" as seen on the screen: turning the wheel clockwise swings it anticlockwise;
  // tipping the top edge toward the pilot points it into the screen.
  const onScreen = [-Math.sin(clockwise * D) * Math.cos(back * D), Math.cos(clockwise * D) * Math.cos(back * D), -Math.sin(back * D)];
  // The same direction in the phone's own axes: undo the screen's turn.
  const t = -screenAngle * D, c = Math.cos(t), s = Math.sin(t);
  const { beta, gamma } = sensor([c * onScreen[0] - s * onScreen[1], s * onScreen[0] + c * onScreen[1], onScreen[2]]);
  return tiltOf(upInScreen(beta, gamma, screenAngle));
}

test('tilt: top edge toward you is back stick, clockwise is right stick, in both landscapes', () => {
  for (const angle of [90, 270]) {
    const neutral = held(angle, -15, 0);   // held with the screen leaning back 15 degrees, as on a lap
    const at = (back, clockwise) => stickFrom(held(angle, -15 + back, clockwise), neutral);
    for (const axis of ['pitch', 'roll']) {
      assert.ok(at(0, 0)[axis] === 0, 'at neutral the stick is centred');
      assert.ok(at(1.5, -1)[axis] === 0, 'a small wobble does nothing');
    }
    assert.ok(at(10, 0).pitch > 0 && at(-10, 0).pitch < 0, 'top edge toward you pulls; away pushes');
    assert.ok(at(0, 10).roll > 0 && at(0, -10).roll < 0, 'clockwise is right; anticlockwise is left');
    near(at(MAPPING.pitchFull, 0).pitch, 1, 1e-9, `full back stick at ${MAPPING.pitchFull} degrees`);
    near(at(60, 0).pitch, 1, 1e-9, 'and no more beyond it');
    near(at(0, MAPPING.rollFull).roll, 1, 1e-9, `full right stick at ${MAPPING.rollFull} degrees`);
    near(at(13.5, 0).pitch, 0.5, 1e-9, 'half back stick half way between the dead spot and full');
    near(at(8, 0).roll, 0, 1e-9, 'tipping the phone does not roll');
    near(at(0, 12).pitch, 0, 1e-9, 'turning the phone does not pitch');
  }
  console.log(`  full stick at ${MAPPING.pitchFull} deg of pitch and ${MAPPING.rollFull} deg of roll; dead spot ${MAPPING.pitchDeadband} and ${MAPPING.rollDeadband} deg`);
});

test('tilt: roll fades out as the screen comes to face straight up, and smoothing settles', () => {
  const neutral = held(90, -15, 0);
  const upright = stickFrom(held(90, -15, 20), neutral).roll, flat = stickFrom(held(90, -85, 20), neutral).roll;
  assert.ok(upright > 0.6 && Math.abs(flat) < upright / 2, 'less roll when the phone is nearly flat');
  let x = 0;
  for (let i = 0; i < 10; i++) x = smooth(x, 1, 1 / 60);
  assert.ok(x > 0.99 && x <= 1, 'a sixth of a second after a move the stick is there');
  assert.equal(smooth(0.3, 1, 0), 1, 'with no time between readings, the new one is used');
});

// ---- FSG's own ----
test('tilt: whatever the sensor gives, the stick stays a number, and works again at the next good reading', () => {
  // The browser's two things the listener touches, made up: a window that takes events, and a screen turned to landscape.
  const had = { window: globalThis.window, screen: globalThis.screen };
  globalThis.window = new EventTarget();
  globalThis.screen = { orientation: { angle: 90 } };
  try {
    const sent = [];
    const tilt = createTilt({ onStick: (stick) => sent.push({ ...stick }) });
    let t = 0;
    const reading = (beta, gamma, timeStamp = (t += 16)) => {
      const event = new Event('deviceorientation');
      Object.defineProperties(event, { beta: { value: beta }, gamma: { value: gamma }, timeStamp: { value: timeStamp } });
      globalThis.window.dispatchEvent(event);
    };
    const good = (back, clockwise) => {   // held in landscape, leaning back 15 degrees, then tipped and turned
      const u = [-Math.sin(clockwise * D) * Math.cos((back - 15) * D), Math.cos(clockwise * D) * Math.cos((back - 15) * D), -Math.sin((back - 15) * D)];
      const a = -90 * D, c = Math.cos(a), s = Math.sin(a);
      const { beta, gamma } = sensor([c * u[0] - s * u[1], s * u[0] + c * u[1], u[2]]);
      reading(beta, gamma);
    };
    const ok = () => [tilt.stick.pitch, tilt.stick.roll].every((x) => Number.isFinite(x) && x >= -1 && x <= 1);
    good(0, 0);   // the neutral
    for (let k = 0; k < 20; k++) good(12, 10);
    assert.ok(tilt.stick.pitch > 0.3 && tilt.stick.roll > 0.2 && ok(), 'tipped back and turned clockwise: back and right stick');
    const before = { ...tilt.stick };
    for (const [beta, gamma] of [[null, null], [NaN, 10], [10, NaN], [Infinity, 5], [5, -Infinity], [undefined, undefined]]) {
      reading(beta, gamma);
      assert.ok(ok(), `after a reading of ${beta}, ${gamma} the stick is still a number`);
      assert.deepEqual({ ...tilt.stick }, before, 'and it has not moved');
    }
    reading(NaN, NaN, NaN);
    for (let k = 0; k < 20; k++) good(-12, -10);
    assert.ok(tilt.stick.pitch < -0.3 && tilt.stick.roll < -0.2 && ok(), 'the next good readings move it again: forward and left');
    // A clock that is not a number does not break it either.
    reading(0, 0, NaN);
    good(12, 10);
    assert.ok(ok(), 'nor does a time that is not a number');
    assert.ok(sent.length > 40 && sent.every((s) => Number.isFinite(s.pitch) && Number.isFinite(s.roll)), 'every stick position handed on is a number');
    tilt.recenter();
    assert.deepEqual({ ...tilt.stick }, { pitch: 0, roll: 0 }, 'Recenter centres the stick until the next reading');
    good(12, 10);
    assert.ok(Math.abs(tilt.stick.pitch) < 0.02 && Math.abs(tilt.stick.roll) < 0.02, 'and that reading is the new neutral: the stick within 0.02 of zero');
  } finally {
    globalThis.window = had.window;
    globalThis.screen = had.screen;
  }
});

test('what is sent: numbers from -1 to 1 for the stick, 0 to 1 for the throttle, whatever comes in', () => {
  const pilot = { throttle: 0.4, gear: true, flaps: true, speedbrake: false, brake: false };
  assert.deepEqual(controlsFrom(pilot, { pitch: 0.25, roll: -0.5 }), { pitch: gentle(0.25), roll: gentle(-0.5), throttle: 0.4, gear: true, flaps: true, speedbrake: false, brake: false });
  for (const bad of [NaN, undefined, null, Infinity, -Infinity, 'x']) {
    const sent = controlsFrom({ ...pilot, throttle: bad }, { pitch: bad, roll: bad });
    for (const control of ['pitch', 'roll', 'throttle']) assert.ok(Number.isFinite(sent[control]) && sent[control] >= -1 && sent[control] <= 1, `${control} from ${bad}: ${sent[control]}`);
  }
  assert.deepEqual(controlsFrom(pilot, { pitch: 3, roll: -3 }), { ...pilot, pitch: 1, roll: -1 });
  assert.equal(controlsFrom({ ...pilot, throttle: 7 }, null).throttle, 1);
  assert.deepEqual(controlsFrom(pilot, undefined).pitch, 0, 'no stick at all is a centred one');
});

test('a gentler middle: half stick sends a quarter, full stick sends all of it, and nothing steps', () => {
  assert.equal(GENTLE, 2 / 3);
  assert.equal(gentle(1), 1);
  assert.equal(gentle(-1), -1);
  assert.equal(gentle(0), 0);
  near(gentle(0.5), 0.25, 1e-12, 'half stick');
  near(gentle(-0.5), -0.25, 1e-12, 'half stick the other way');
  let last = -1.0001;
  for (let k = -1000; k <= 1000; k++) {
    const x = k / 1000, y = gentle(x);
    assert.ok(y > last && Math.abs(y) <= Math.abs(x) + 1e-12 && Math.abs(y + gentle(-x)) < 1e-12, `at ${x}: it rises all the way, never sends more than is held, and is the same both ways`);
    assert.ok(y - last < 0.0031, 'no step anywhere, the dead spot included');
    last = y;
  }
  assert.deepEqual([controlsFrom({}, { pitch: 1, roll: -1 }).pitch, controlsFrom({}, { pitch: 1, roll: -1 }).roll, controlsFrom({}, { pitch: 0, roll: 0 }).pitch], [1, -1, 0]);
});

test('flown in JSBSim at 100 knots: half stick rolls 14 to 18 deg/s and pulls 1.8 to 2.2 g; full stick, 64 to 70 and 3.9 to 4.3', async () => {
  const module = await loadVariant(VARIANTS[0]);
  for (const file of C172P.files) module.writeFile(`/data/${file}`, readFileSync(new URL(`../jsbsim/jsbsim-data/${file}`, import.meta.url)));
  const flown = (held) => {
    const sent = controlsFrom({}, { pitch: held, roll: held });
    const rolling = Flight.start(module, C172P, { airborne: { heightFt: 3000, knots: 100 } });
    rolling.fly({ roll: rolling.trimmed.roll + sent.roll });
    let rate = 0;
    for (let k = 0; k < Math.round(3 / DT); k++) { assert.equal(rolling.step(1), 0); rate = Math.max(rate, rolling.value('velocities/p-rad_sec') / D); }
    rolling.dispose();
    const pulling = Flight.start(module, C172P, { airborne: { heightFt: 3000, knots: 100 } });
    pulling.fly({ pitch: pulling.trimmed.pitch + sent.pitch });
    let g = 0;
    for (let k = 0; k < Math.round(3 / DT); k++) { assert.equal(pulling.step(1), 0); g = Math.max(g, pulling.value('accelerations/Nz')); }
    pulling.dispose();
    return { rate, g };
  };
  const half = flown(0.5), full = flown(1);
  console.log(`  half stick: ${half.rate.toFixed(1)} deg/s, ${half.g.toFixed(2)} g; full stick: ${full.rate.toFixed(1)} deg/s, ${full.g.toFixed(2)} g`);
  assert.ok(half.rate >= 14 && half.rate <= 18, `half stick rolls ${half.rate.toFixed(1)} deg/s`);
  assert.ok(half.g >= 1.8 && half.g <= 2.2, `half stick pulls ${half.g.toFixed(2)} g`);
  assert.ok(full.rate >= 64 && full.rate <= 70, `full stick rolls ${full.rate.toFixed(1)} deg/s`);
  assert.ok(full.g >= 3.9 && full.g <= 4.3, `full stick pulls ${full.g.toFixed(2)} g`);
});

test('the throttle: idle at the bottom, full at the top, a straight line between; a place and back is the same place', () => {
  assert.equal(throttleFromPosition(0), 0);
  assert.equal(throttleFromPosition(1), 1);
  assert.equal(throttleFromPosition(0.5), 0.5);
  assert.equal(throttleFromPosition(-0.2), 0, 'a finger below the groove is idle');
  assert.equal(throttleFromPosition(1.3), 1, 'and above it, full');
  for (const place of [0, 0.1, 0.37, 0.66, 0.72, 0.8, 1]) near(positionFromThrottle(throttleFromPosition(place)), place, 1e-12, `place ${place}`);
  // With a MIL detent (an airplane with an afterburner: the F-4C, milestone 3), Wings' throttle as it was.
  const mil = 0.8;
  assert.equal(throttleFromPosition(0.72, mil), mil, 'a finger on the mark is exactly MIL');
  assert.equal(throttleFromPosition(0.7, mil), mil, 'and anywhere in the band round it');
  assert.equal(throttleFromPosition(1, mil), 1);
  assert.ok(throttleFromPosition(0.6, mil) < mil);
  assert.equal(positionFromThrottle(mil, mil), 0.72, 'at MIL the knob sits on the mark');
});

// Milestone 6, pull request 6 (docs/milestones/6.md): a detent with no afterburner, the KC-135R's 60% N1. "A thumb anywhere
// in the detent's band gives exactly the detent's power", and the F-4C's MIL detent and a plain throttle are as they were.
test('the throttle with a detent and no afterburner (the KC-135R\'s 60% N1): the MIL detent\'s band, as wide, anywhere in it exactly the detent; either side one straight line of the same gearing; a place and back is the same place', () => {
  const detent = KC135R.detent, band = 0.8 - 0.66;   // the F-4C's band: MIL from 0.66 to 0.8 of the track
  const from = detent * (1 - band), to = from + band;
  for (const place of [from, from + 0.01, (from + to) / 2, to - 0.01, to]) assert.equal(throttleFromPosition(place, null, detent), detent, `a thumb at ${place.toFixed(3)} gives exactly the detent`);
  assert.ok(throttleFromPosition(from - 0.001, null, detent) < detent && throttleFromPosition(to + 0.001, null, detent) > detent, 'and just outside the band, less and more');
  assert.equal(throttleFromPosition(0, null, detent), 0, 'idle at the bottom');
  assert.equal(throttleFromPosition(1, null, detent), 1, 'full at the top');
  // The same gearing either side: as far along the throttle for each place along the track, below the band and above it.
  near((throttleFromPosition(from - 0.1, null, detent) - throttleFromPosition(from - 0.2, null, detent)) / 0.1, 1 / (1 - band), 1e-12, 'the gearing below the band');
  near((throttleFromPosition(to + 0.2, null, detent) - throttleFromPosition(to + 0.1, null, detent)) / 0.1, 1 / (1 - band), 1e-12, 'and above it');
  for (const place of [0, 0.1, 0.3, from - 0.001, to + 0.001, 0.8, 1]) near(positionFromThrottle(throttleFromPosition(place, null, detent), null, detent), place, 1e-12, `place ${place}`);
  near(positionFromThrottle(detent, null, detent), (from + to) / 2, 1e-12, 'at the detent the knob sits in the band\'s middle');
  // The F-4C's MIL detent is as it was, with a detent given or not, and so is a plain throttle.
  for (const place of [0, 0.3, 0.66, 0.7, 0.72, 0.8, 0.9, 1]) assert.equal(throttleFromPosition(place, 0.8, null), throttleFromPosition(place, 0.8));
  for (const place of [0, 0.3, 0.5, 0.9, 1]) assert.equal(throttleFromPosition(place, null, null), place);
  // Nothing on the throttle shows where it is: no caution stripes and no afterburner colour (src/ui/throttle.js), only for a MIL detent.
  const ui = readFileSync(new URL('../src/ui/throttle.js', import.meta.url), 'utf8');
  assert.match(ui, /stripes\.hidden = mil === null;/, 'the stripes only with MIL');
  assert.match(ui, /root\.classList\.toggle\('burner', mil !== null && value > mil\);/, 'the afterburner\'s colour only past MIL');
  assert.ok(KC135R.mil === undefined && KC135R.plumes === undefined, 'the KC-135R has no MIL and no afterburner');
  assert.match(readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), /\{ mil: AIRCRAFT\.mil \?\? null, detent: AIRCRAFT\.detent \?\? null \}/, 'the page gives the throttle the airplane\'s detent');
});

test('a button shows only if the airplane has the thing, and says only its name, in title case (its colour says whether it is down, out or on)', () => {
  assert.deepEqual(buttonsFor(C172P).map(([control]) => control), ['flaps', 'brake'], 'the Cessna: Flaps and Brakes');
  assert.deepEqual(buttonsFor(F16).map(([control]) => control), ['gear', 'flaps', 'speedbrake', 'brake'].filter((c) => F16.controls[c].to.length > 0));
  assert.deepEqual(BUTTONS.map(([, name]) => name), ['Gear', 'Flaps', 'Boards', 'Brakes'], 'the owner, 7 December 2026: "Boards In/Out becomes just Boards"');
});

// Since 0.0.66 (milestone 7.1, pull request 2) the one menu screen says both, on its status line: the words themselves
// are held in tests/menu.test.js. To 0.0.65 they were on the motion-access and start screens.
test('the menu opens with "Hold the device like a steering wheel.", and motion access is asked for first thing in the New flight tap', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(page, /<span id="status-text">Hold the device like a steering wheel\.<\/span>/);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /\$\('new-flight'\)\.addEventListener\('click', async \(\) => \{\n  if \([^\n]*\) return;\n(?:  \/\/[^\n]*\n)*  const asked = !motionAllowed, allowed = asked \? tilt\.request\(\) : Promise\.resolve\(true\);\n  keepAwake\(\);/, 'before anything that waits');
});

// Milestone 4.5, pull request 3 (docs/milestones/4.5.md): the game's name on its first screen reads "Flight Sim Game"
// (since 0.0.66 on the menu's map); everything else stays "FSG", the short name the home screen has room for.
test('only the map says "Flight Sim Game": the title, the home-screen name, the manifest and "Reopen FSG" still say FSG', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(page, /<h1 id="name">Flight Sim Game<\/h1>/);
  assert.equal(page.match(/Flight Sim Game/g).length, 1, 'once');
  assert.match(page, /<title>FSG<\/title>/);
  assert.match(page, /<meta name="apple-mobile-web-app-title" content="FSG">/);
  const manifest = JSON.parse(readFileSync(new URL('../manifest.webmanifest', import.meta.url), 'utf8'));
  assert.equal(manifest.name, 'FSG');
  assert.equal(manifest.short_name, 'FSG');
});
