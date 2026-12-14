// The flap lever: milestone 3, PR F (docs/milestones/3.md). An airplane with more than one flap setting has
// two buttons, Flaps Up and Flaps Down, and an indicator between them that reads the setting; every flight
// starts at the airplane's takeoff setting. The "done" lines were written in the plan before any of this was
// built:
//   - from each setting, Down gives the next and Up the one before; at the ends nothing changes;
//   - whatever is pressed, the control sent is one of the airplane's settings;
//   - JSBSim's flaps arrive at each of the Cessna's four settings within 1 degree and stay;
//   - the start is at the takeoff setting, read back;
//   - milestone 1's tests, which send flaps on or off, pass unchanged (they are tests/controls.test.js,
//     flight.test.js, checkride.test.js and the rest, untouched; on or off is also flown here on the Cessna).
//
// A trim speed for each flap setting: milestone 6, pull request 3 (docs/milestones/6.md), at the end of this
// file. To 0.0.55 the shared physics read three trim speeds, flaps up, half and full; the KC-135R has five
// settings, and two of them hold the same speed. Now each airplane's own file says which trim speed belongs to
// which of its settings, for as many as it has (aircraft/simple/aero.xml, "The flap settings"), and the copilot's
// takeoff trim and slowest trim speeds are read the same way (src/sim/assists.js). The two "done" lines were
// written in the plan before anything was built, and are not changed after a result; each test is named for its
// line, in the line's words. How each is read, where its words leave a choice:
//   "A scratch airplane with five settings"   Two are flown: scratch copies of the F-4C's file and of the P-51D's
//                     (whose flaps pitch its nose), each with five settings where the KC-135R's will be, at 0, 0.4,
//                     0.6, 0.8 and 1 of the flaps' travel, the second and third holding the same speed.
//   "holds each setting's trim speed with the phone level, within 5 knots"   As milestone 5's "phone level holds"
//                     (tests/f4c-flaps-pitch.test.js): from level flight at the setting's trim speed by JSBSim's
//                     own trim at 10,000 ft (the gear down with any flaps), the stick let go and the throttle
//                     left, the wings held level, 3 minutes: the mean speed over the last 30 s. A trim speed is
//                     the speed held gliding at idle; with power on, a few knots less.
//   "between two settings that share a speed the trim does not move"   The trim speed: level at the second
//                     setting, the third selected with the phone level, and the trim speed the physics reads is
//                     the same number at every step of the flaps' travel. (The elevator does move: the flaps
//                     lift more, and it takes less of the wing's angle to hold the same speed. That is reported.)
//   "The F-4C's and the P-51D's circuits and trim tests tape the same to the last digit, on Simple Trim and
//   Advanced Trim"   Recorded flights on the files as they are, in both builds, against the same flights on
//                     scratch copies of aero.xml and of the airplane's file as they were at 0.0.55 (this pull
//                     request's lines taken out, character for character): the same inputs and the same state at
//                     every step, bit for bit. The flights: the F-4C's circuit (tests/checkride/circuit.js) on each trim; and, for
//                     each airplane on each trim, a flight that works the trim every way: a takeoff at full
//                     throttle, then 150 s of the flaps to every setting and back, the throttle in and out (the
//                     F-4C's afterburner lit with the flaps up, down and travelling), the Trim button pressed
//                     now and then, and the Advanced trim switch changed in flight. The P-51D has no circuit of
//                     its own (the checkride's circuit pilot flies the F-4C), so that flight is its circuit
//                     here. The trim tests themselves (tests/f4c-trim.test.js, f4c-copilot-trim.test.js,
//                     trim-switch.test.js, f4c-flaps-pitch.test.js and the P-51D's trim lines) are untouched but
//                     for the name of the takeoff trim's number, and pass. Flown as a throwaway too against
//                     main's own files and code at 5fb238a (0.0.55): 17 flights, both airplanes, both trims, from
//                     the runway and in the air, the same hash each.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { C172P } from '../src/sim/aircraft/c172p.js';
import { C172X } from '../src/sim/aircraft/c172x.js';
import { F16 } from '../src/sim/aircraft/f16.js';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { P51D } from '../src/sim/aircraft/p51d.js';
import { buttonsFor, controlsFrom, flapLever, flapSetting, flapSettings } from '../src/input/pilot.js';
import { DT, Flight, PARKED, commandsFor, parkedFor } from '../src/sim/game.js';
import { bitEqual } from '../jsbsim/tests/lib/compare.js';
import { Report } from '../jsbsim/tests/lib/harness.js';
import { VARIANTS, loadVariant } from '../jsbsim/tests/lib/node.js';
import { flyCircuit } from './checkride/circuit.js';
import { bytesOf, flapSettingsOf, moduleWith, mount } from './checkride/files.js';
import * as P from './checkride/simple-pilot.js';

/** A made-up airplane with the flight manual's F-4C flap switch (Up, 1/2, Full), taking off on half flaps. It is not in the app yet. */
const LIKE_F4C = {
  controls: { flaps: { to: ['fcs/flap-cmd-norm'] } },
  flaps: { settings: [{ at: 0, reads: 'Up' }, { at: 0.5, reads: '1/2' }, { at: 1, reads: 'Full' }], takeoff: 1 },
};
/** A made-up airplane whose flaps are only up or down. */
const UP_OR_DOWN = { controls: { flaps: { to: ['fcs/flap-cmd-norm'] } }, flaps: { settings: [{ at: 0, reads: 'Up' }, { at: 1, reads: 'Down' }], takeoff: 1 } };
const LEVERS = [['the Cessna', C172P, ['0°', '10°', '20°', '30°']], ['an airplane like the F-4C', LIKE_F4C, ['Up', '1/2', 'Full']]];

test('the Cessna\'s settings file: four settings from up (0) to fully down (1), in order, read in degrees; it takes off on the second, 10 degrees', () => {
  const { settings, takeoff } = C172P.flaps;
  assert.deepEqual(settings.map((s) => s.reads), ['0°', '10°', '20°', '30°']);
  assert.equal(settings[0].at, 0);
  assert.equal(settings.at(-1).at, 1);
  for (let k = 1; k < settings.length; k++) assert.ok(settings[k].at > settings[k - 1].at, 'each setting is further down than the one before');
  assert.equal(settings[takeoff].reads, '10°');
});

test('which airplane has the lever: more than one flap setting, the two buttons; flaps only up or down, the one button; none, nothing', () => {
  assert.equal(flapSettings(C172P), C172P.flaps.settings, 'the Cessna: the lever');
  assert.equal(flapSettings(LIKE_F4C), LIKE_F4C.flaps.settings, 'an airplane like the F-4C: the lever');
  assert.equal(flapSettings(UP_OR_DOWN), null, 'flaps only up or down: no lever');
  assert.equal(flapSettings(C172X), null, 'c172x, flown with its flaps up or down: no lever');
  assert.ok(buttonsFor(C172X).some(([control]) => control === 'flaps'), 'it keeps the one Flaps button');
  assert.equal(flapSettings(F16), null, 'the F-16, whose flaps are its flight computer\'s: no lever');
  assert.ok(!buttonsFor(F16).some(([control]) => control === 'flaps'), 'and no Flaps button either');
  assert.equal(flapSettings({ ...LIKE_F4C, controls: { flaps: { to: [] } } }), null, 'settings that drive nothing: no lever');
  // FSG's own F-4C had no flaps in its aircraft file until pull request 7: now it has the lever, Up, 1/2 and Full,
  // and parks at 1/2, its takeoff setting (tests/f4c-app.test.js reads the flaps back in JSBSim; since version 0.0.28
  // the F-4C is the one that took the name, with the same flaps: the NASA F-4C's are in archive/f4c-nasa/).
  assert.equal(flapSettings(F4C), F4C.flaps.settings, 'the F-4C: the lever');
  assert.deepEqual(F4C.flaps.settings.map((s) => s.reads), ['Up', '1/2', 'Full']);
  assert.deepEqual(parkedFor(F4C), { ...PARKED, flaps: 0.5, rudder: 0, trim: false }, 'it parks at 1/2 flaps, the pilot\'s rudder centred (milestone 4.5, pull request 6) and the Trim button let go (pull request 11)');
});

for (const [name, aircraft, reads] of LEVERS) {
  const settings = flapSettings(aircraft), ats = settings.map((s) => s.at), last = settings.length - 1;

  test(`${name}: from each setting Flaps Down gives the next and Flaps Up the one before; at the ends nothing changes and that button is dim`, () => {
    settings.forEach(({ at }, k) => {
      const lever = flapLever(settings, at);
      assert.equal(lever.at, at);
      assert.equal(lever.down, k < last ? ats[k + 1] : null, `Flaps Down from "${reads[k]}"`);
      assert.equal(lever.up, k > 0 ? ats[k - 1] : null, `Flaps Up from "${reads[k]}"`);
    });
    // Pressed as the app presses them (src/main.js): a button that has nowhere to go changes nothing.
    const press = (flaps, way) => flapLever(settings, flaps)[way] ?? flaps;
    let flaps = ats[0];
    const read = [];
    for (let k = 0; k < settings.length; k++) { flaps = press(flaps, 'down'); read.push(flapLever(settings, flaps).reads); }
    assert.deepEqual(read, [...reads.slice(1), reads.at(-1)], 'Flaps Down, once more than there are settings below up');
    assert.equal(flapLever(settings, flaps).down, null, 'at the last setting Flaps Down is dim');
    read.length = 0;
    for (let k = 0; k < settings.length; k++) { flaps = press(flaps, 'up'); read.push(flapLever(settings, flaps).reads); }
    assert.deepEqual(read, [...reads.slice(0, -1).reverse(), reads[0]], 'Flaps Up, the same');
    assert.equal(flapLever(settings, flaps).up, null, 'at up Flaps Up is dim');
  });

  test(`${name}: the indicator reads ${reads.map((r) => `"${r}"`).join(', ')}`, () => {
    assert.deepEqual(ats.map((at) => flapLever(settings, at).reads), reads);
  });

  test(`${name}: whatever is pressed, and whatever comes in, the flaps control sent is one of its settings`, () => {
    const stick = { pitch: 0, roll: 0 }, pilot = { throttle: 0, gear: true, flaps: parkedFor(aircraft).flaps, speedbrake: false, brake: true };
    const sent = () => controlsFrom(pilot, stick, aircraft).flaps;
    assert.equal(sent(), ats[aircraft.flaps.takeoff], 'parked: the takeoff setting');
    // A thousand presses, by a made-up hand with no plan (a fixed sequence, so every run is the same).
    let seed = 12345;
    const next = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    const seen = new Set();
    for (let k = 0; k < 1000; k++) {
      const to = flapLever(settings, pilot.flaps)[next() < 0.5 ? 'up' : 'down'];
      if (to !== null) pilot.flaps = to;
      assert.ok(ats.includes(sent()), `press ${k}: ${sent()} is one of ${ats.join(', ')}`);
      seen.add(sent());
    }
    assert.equal(seen.size, settings.length, 'every setting was reached');
    // Anything else that could be handed in: the nearest setting; on is fully down, off is up, and what is not a number is up.
    for (const odd of [true, false, NaN, undefined, null, Infinity, -Infinity, 'x', -3, 7, 0.01, 0.49, 0.26, 0.99, 1 / 3 + 1e-9]) {
      const flaps = controlsFrom({ ...pilot, flaps: odd }, stick, aircraft).flaps;
      assert.ok(typeof flaps === 'number' && ats.includes(flaps), `${odd} is sent as ${flaps}`);
    }
    const as = (flaps) => controlsFrom({ ...pilot, flaps }, stick, aircraft).flaps;
    assert.deepEqual([as(true), as(false), as(NaN), as(7), as(-3)], [1, 0, 0, 1, 0]);
    assert.equal(flapSetting(settings, ats[last] - 0.01), last, 'a little short of fully down is fully down');
  });
}

test('an airplane with no lever sends its flaps down or up, as it always has; a parked one starts with them down, and the Cessna at 10 degrees', () => {
  const pilot = { throttle: 0, gear: true, flaps: true, speedbrake: false, brake: true };
  for (const aircraft of [C172X, F16, UP_OR_DOWN, undefined]) {
    assert.equal(controlsFrom(pilot, { pitch: 0, roll: 0 }, aircraft).flaps, true);
    assert.equal(controlsFrom({ ...pilot, flaps: 0 }, { pitch: 0, roll: 0 }, aircraft).flaps, false);
  }
  assert.equal(parkedFor(C172X), PARKED);
  assert.equal(parkedFor(F16), PARKED);
  assert.equal(PARKED.flaps, true);
  assert.deepEqual(parkedFor(C172P), { ...PARKED, flaps: 1 / 3 });
  assert.deepEqual(parkedFor(LIKE_F4C), { ...PARKED, flaps: 0.5 });
  // What JSBSim is given: on and off are 1 and 0, and a setting goes as it is.
  const command = (controls) => new Map(commandsFor(C172P, { ...PARKED, ...controls })).get('fcs/flap-cmd-norm');
  assert.deepEqual([command({ flaps: true }), command({ flaps: false }), command({ flaps: 2 / 3 })], [1, 0, 2 / 3]);
});

test('the page: the lever is in the buttons\' column after the Flaps button, a rocker: a chevron up, a chevron down and the indicator over their joint (the owner, 7 December 2026)', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(page, /<button id="flaps"><\/button>\s*(<!--[\s\S]*?-->\s*)?<div id="flap-lever" class="lever" hidden>\s*<button id="flaps-up" class="up" aria-label="Flaps up"><svg [^>]*><path d="M2 8\.5 8 2\.5l6 6"\/><\/svg><\/button>\s*<button id="flaps-down" class="down" aria-label="Flaps down"><svg [^>]*><path d="M2 1\.5 8 7\.5l6-6"\/><\/svg><\/button>\s*<div id="flaps-reads" class="pill"><\/div>\s*<\/div>/);
});

// ---- on JSBSim's c172p, in both builds ----
const DEGREES = [0, 10, 20, 30];
async function cessna(variant, options) {
  const module = await loadVariant(variant);
  for (const file of C172P.files) module.writeFile(`/data/${file}`, readFileSync(new URL(`../jsbsim/jsbsim-data/${file}`, import.meta.url)));
  return Flight.start(module, C172P, options);
}
const flapsDeg = (flight) => flight.get('fcs/flap-pos-deg');
/** Runs a flight for some seconds; returns after how many JSBSim's flaps were first within 1 degree of `degrees`, and the furthest from it they were after that. */
function travel(flight, seconds, degrees) {
  let arrived = null, furthest = 0;
  for (let k = 0; k < Math.round(seconds / DT); k++) {
    assert.equal(flight.step(1), 0, 'JSBSim stepped');
    const off = Math.abs(flapsDeg(flight) - degrees);
    if (arrived === null && off < 1) arrived = (k + 1) * DT;
    if (arrived !== null) furthest = Math.max(furthest, off);
  }
  return { arrived, furthest };
}

for (const variant of VARIANTS) {
  test(`${variant}, c172p: every flight starts at the takeoff setting, read back: the command at 1/3, the flaps at 10 degrees, and they stay`, async () => {
    const flight = await cessna(variant);
    assert.equal(flight.controls.flaps, 1 / 3, 'the flaps control');
    assert.ok(flight.startSets.some(([name, value]) => name === 'fcs/flap-cmd-norm' && value === 1 / 3), 'it is in the start, so in the tape');
    assert.equal(flight.get('fcs/flap-cmd-norm'), 1 / 3, 'JSBSim\'s flap command, read back');
    assert.ok(Math.abs(flapsDeg(flight) - 10) < 1, `the flaps are at ${flapsDeg(flight)} degrees`);
    assert.ok(Math.abs(flight.value('fcs/flap-pos-norm') - 1 / 3) < 1 / 30, 'and the state says so, for the picture');
    const { furthest } = travel(flight, 10, 10);
    assert.ok(furthest < 1, `over the next 10 s they are never more than ${furthest} degrees from 10`);
    console.log(`  ${variant}: parked with the flaps at ${flapsDeg(flight)} degrees`);
    flight.dispose();
  });

  test(`${variant}, c172p: JSBSim's flaps arrive at each of the four settings within 1 degree and stay, going down and coming up, and the indicator reads the degrees they arrive at`, async () => {
    const flight = await cessna(variant), settings = flapSettings(C172P), times = [];
    // Down through every setting, up through every setting, then all the way down and all the way up in one go.
    let from = C172P.flaps.takeoff;
    for (const to of [0, 1, 2, 3, 2, 1, 0, 3, 0]) {
      flight.fly({ flaps: settings[to].at });
      const { arrived, furthest } = travel(flight, 15, DEGREES[to]);
      assert.equal(flight.get('fcs/flap-cmd-norm'), settings[to].at, 'JSBSim\'s flap command, read back');
      assert.ok(arrived !== null && arrived <= 5, `from ${DEGREES[from]} to ${DEGREES[to]} degrees: there within 5 s (${arrived})`);
      assert.ok(furthest < 1 && Math.abs(flapsDeg(flight) - DEGREES[to]) < 1, `and they stay: ${flapsDeg(flight)} degrees 15 s after the press, never more than ${furthest} from ${DEGREES[to]} once there`);
      assert.equal(flapLever(settings, settings[to].at).reads, `${Math.round(flapsDeg(flight))}°`, 'the indicator reads what JSBSim\'s flaps are at');
      times.push(`${DEGREES[from]} to ${DEGREES[to]} in ${arrived.toFixed(1)} s`);
      from = to;
    }
    console.log(`  ${variant}: within 1 degree of the setting: ${times.join(', ')}`);
    flight.dispose();
  });

  test(`${variant}, c172p: through the pilot's hands: each press of Flaps Down, then of Flaps Up, sent as the app sends it, puts JSBSim's flaps at what the indicator reads`, async () => {
    const flight = await cessna(variant), settings = flapSettings(C172P), stick = { pitch: 0, roll: 0 };
    const pilot = { throttle: 0, gear: true, flaps: parkedFor(C172P).flaps, speedbrake: false, brake: true };
    const read = [];
    for (const way of ['up', 'down', 'down', 'down', 'down', 'up', 'up', 'up', 'up']) {
      const to = flapLever(settings, pilot.flaps)[way];
      if (to !== null) pilot.flaps = to;
      flight.fly(controlsFrom(pilot, stick, C172P));
      travel(flight, 5, 0);
      const says = flapLever(settings, pilot.flaps).reads;
      assert.ok(Math.abs(flapsDeg(flight) - parseInt(says, 10)) < 1, `Flaps ${way}: it reads "${says}" and the flaps are at ${flapsDeg(flight)} degrees`);
      read.push(says);
    }
    assert.deepEqual(read, ['0°', '10°', '20°', '30°', '30°', '20°', '10°', '0°', '0°']);
    flight.dispose();
  });

  test(`${variant}, c172p: flaps sent on or off, as milestone 1's tests send them, still go fully down and up`, async () => {
    const flight = await cessna(variant);
    flight.fly({ flaps: true });
    travel(flight, 5, 30);
    assert.equal(flapsDeg(flight), 30, 'on: fully down');
    flight.fly({ flaps: false });
    travel(flight, 5, 0);
    assert.equal(flapsDeg(flight), 0, 'off: up');
    // And a flight can still be started with them on or off, whatever the airplane's takeoff setting.
    for (const [flaps, degrees] of [[true, 30], [false, 0]]) {
      const started = await cessna(variant, { controls: { flaps } });
      assert.equal(flapsDeg(started), degrees, `started with flaps ${flaps ? 'on' : 'off'}`);
      started.dispose();
    }
    flight.dispose();
  });
}

// ---- a trim speed for each flap setting (milestone 6, pull request 3) ----

const report = new Report('checkride-flap-settings');
test.after(() => report.save());
const say = (line) => report.line(`  ${line}`);
const f1 = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2), f4 = (x) => x.toFixed(4);
/** The fleet's airplanes on the shared simple physics, each with its own file's text. */
const SIMPLE = [F4C, P51D].map((aircraft) => ({ aircraft, file: bytesOf(aircraft, aircraft.files[0]).toString() }));
const AERO = 'aircraft/simple/aero.xml';
/** An airplane's own function, as its file has it. */
const FUNCTION = /<function name="simple\/trim-speed-flaps-kt" type="post">[^]*?<\/function>/;

test('the files: each simple airplane\'s own function has a trim speed for each of its flap settings, where the game\'s lever has them; the copilot\'s slowest trim speeds are one for each, and his takeoff trim is the takeoff setting\'s', () => {
  for (const { aircraft: A, file } of SIMPLE) {
    const inFile = flapSettingsOf(file), lever = A.flaps.settings.map((s) => s.at), copilot = A.assists.copilotTrim;
    assert.deepEqual(inFile.map((s) => s.at), lever, `${A.model}: a pair for each setting of the lever, where the lever has it`);
    assert.equal(inFile[0].name, 'simple/trim-speed-kt', `${A.model}: the first is the clean trim speed, which the shared physics also reads`);
    assert.equal(new Set(inFile.map((s) => s.name)).size, inFile.length, `${A.model}: each setting has its own number`);
    assert.ok(inFile.every((s) => s.knots > 0), `${A.model}: each declared`);
    assert.deepEqual(copilot.slowest.map(([at]) => at), lever, `${A.model}: a slowest trim speed for each setting`);
    assert.deepEqual(copilot.takeoff, { knots: inFile[A.flaps.takeoff].name, flaps: lever[A.flaps.takeoff] }, `${A.model}: takeoff trim is the takeoff setting's own trim speed, and where the flaps are there`);
    assert.ok(!/copilot\/takeoff-trim/.test(file.replace(/<!--[^]*?-->/g, '')), `${A.model}: and has no number of its own in the file`);
    say(`${A.model}: ${inFile.map((s, i) => `${A.flaps.settings[i].reads} (flaps at ${s.at}) ${s.knots} kt`).join(', ')}; takeoff trim is the ${A.flaps.settings[A.flaps.takeoff].reads} setting's; the copilot's slowest trim speeds ${copilot.slowest.map(([, name]) => Number(file.match(new RegExp(`<property value="([^"]+)"> ${name} </property>`))[1])).join(', ')} kt`);
  }
  const aero = bytesOf(F4C, AERO).toString().replace(/<!--[^]*?-->/g, '');
  assert.ok(!/trim-speed-half-flaps-kt|trim-speed-landing-kt/.test(aero + bytesOf(F4C, 'aircraft/simple/controls.xml').toString().replace(/<!--[^]*?-->/g, '')), 'the shared files read no flap setting\'s trim speed by name');
  assert.match(aero, /<function name="simple\/trim-speed-now-kt">\s*<sum>\s*<property> simple\/trim-speed-flaps-kt <\/property>\s*<property> fcs\/trim-speed-rise-kt <\/property>\s*<\/sum>\s*<\/function>/, 'the trim speed now is the airplane\'s own function, and any rise its systems write');
});

/** The five settings flown: where the KC-135R's will be (Up, 20, 30, 40 and 50 of 50 degrees), the second and third sharing a speed. */
const FIVE = [0, 0.4, 0.6, 0.8, 1];
const SCRATCH = new Map([[F4C, [350, 250, 250, 200, 153.7]], [P51D, [220, 150, 150, 125, 105.9]]]);
const nameOf = (i) => (i === 0 ? 'simple/trim-speed-kt' : `simple/trim-speed-setting-${i}-kt`);
/** An airplane's file with its flap settings replaced: a number for each new one, and the function over them. */
function fileWith(file, settings) {
  assert.equal(file.split(FUNCTION).length, 2, 'the file has the function once');
  const numbers = settings.slice(1).map(([, knots], i) => `<property value="${knots}"> ${nameOf(i + 1)} </property>\n  `).join('');
  const pairs = settings.map(([at], i) => `    <value> ${at} </value> <property> ${nameOf(i)} </property>\n`).join('');
  return file.replace(FUNCTION, `${numbers}<function name="simple/trim-speed-flaps-kt" type="post">\n   <interpolate1d>\n    <property> fcs/flap-pos-norm </property>\n${pairs}   </interpolate1d>\n  </function>`);
}
/** A scratch airplane with five flap settings: the module holding its file, and its settings (the lever's five, takeoff on the second, the copilot's read the same way). */
async function withFive(aircraft, file) {
  const speeds = SCRATCH.get(aircraft), settings = FIVE.map((at, i) => [at, speeds[i]]);
  const module = mount(await loadVariant('weh'), aircraft);
  module.writeFile(`/data/${aircraft.files[0]}`, fileWith(file, settings));
  const [clean, half, landing] = aircraft.assists.copilotTrim.slowest.map(([, name]) => name);
  const scratch = {
    ...aircraft,
    flaps: { settings: FIVE.map((at, i) => ({ at, reads: `${i}` })), takeoff: 1 },
    assists: { ...aircraft.assists, copilotTrim: { ...aircraft.assists.copilotTrim, takeoff: { knots: nameOf(1), flaps: FIVE[1] }, slowest: [[0, clean], [0.4, half], [0.6, half], [0.8, landing], [1, landing]] } },
  };
  return { module, scratch, settings };
}

test('flap settings: "A scratch airplane with five settings holds each setting\'s trim speed with the phone level, within 5 knots, and between two settings that share a speed the trim does not move."', async () => {
  for (const { aircraft, file } of SIMPLE) {
    const { module, scratch, settings } = await withFive(aircraft, file);
    assert.deepEqual(flapSettingsOf(fileWith(file, settings)).map((s) => [s.at, s.knots]), settings, 'the scratch file has the five');
    // Phone level at each setting.
    const held = [];
    for (const [at, knots] of settings) {
      const flight = P.inTheAir(module, scratch, 10000, knots, { controls: { flaps: at, gear: at > 0 } }), power = flight.trimmed.throttle;
      assert.equal(flight.get('fcs/flap-pos-norm'), at, 'the flaps are at the setting');
      assert.equal(flight.get('simple/trim-speed-now-kt'), knots, `flaps at ${at}: the trim speed the physics reads is the setting's, to the last digit`);
      const rows = P.fly(flight, 180, (r) => ({ pitch: 0, throttle: power, roll: P.wingsLevel(r) }));
      const last = rows.slice(-Math.round(30 / DT)), mean = last.reduce((sum, r) => sum + r.kt, 0) / last.length;
      held.push({ at, knots, mean, low: Math.min(...last.map((r) => r.kt)), high: Math.max(...last.map((r) => r.kt)) });
      flight.dispose();
    }
    say(`a scratch ${aircraft.model} with five flap settings, phone level for 3 minutes from level flight at each: ${held.map((h) => `flaps at ${h.at}, ${h.knots} kt: it holds ${f1(h.mean)} (${f1(h.low)} to ${f1(h.high)} over the last 30 s)`).join('; ')} (the line: each within 5 kt)`);
    for (const h of held) assert.ok(Math.abs(h.mean - h.knots) <= 5, `${aircraft.model}, flaps at ${h.at}: the phone level holds ${h.mean} kt, the setting's trim speed is ${h.knots}`);

    // Between the two that share a speed: the second setting to the third, and back, the phone level.
    assert.equal(settings[1][1], settings[2][1], 'the second and third settings share a speed');
    const shared = settings[1][1], flight = P.inTheAir(module, scratch, 10000, shared, { controls: { flaps: FIVE[1], gear: true } }), power = flight.trimmed.throttle;
    const read = () => ({ flaps: flight.get('fcs/flap-pos-norm'), speed: flight.get('simple/trim-speed-now-kt'), rigging: flight.get('simple/rigging-trim') });
    const travel = (to, seconds) => { const seen = [read()]; P.fly(flight, seconds, (r) => { seen.push(read()); return { pitch: 0, throttle: power, flaps: to, roll: P.wingsLevel(r) }; }); seen.push(read()); return seen; };
    const there = travel(FIVE[2], 6), back = travel(FIVE[1], 6);
    assert.ok(there.at(-1).flaps === FIVE[2] && back.at(-1).flaps === FIVE[1] && there.some((s) => s.flaps > FIVE[1] && s.flaps < FIVE[2]), 'the flaps travelled there and back');
    assert.ok([...there, ...back].every((s) => s.speed === shared), `${aircraft.model}: the trim speed is ${shared} kt at every step of the travel, to the last digit`);
    // And on to a setting with a speed of its own: the trim speed follows the flaps on a straight line, as it always did.
    const on = travel(FIVE[3], 6), moving = on.filter((s) => s.flaps > FIVE[2] && s.flaps < FIVE[3]);
    assert.ok(moving.length > 100 && on.at(-1).speed === settings[3][1], 'on to the fourth setting: the trim speed arrives at that setting\'s');
    for (const s of moving) {
      const line = shared + (settings[3][1] - shared) * (s.flaps - FIVE[2]) / (FIVE[3] - FIVE[2]);
      assert.ok(Math.abs(s.speed - line) < 1e-9, `at flaps ${s.flaps} the trim speed is ${s.speed} kt; the straight line between the two settings is ${line}`);
    }
    flight.dispose();
    say(`  from the second setting to the third and back, the phone level: the trim speed reads ${shared} kt at each of ${there.length + back.length} looks (the line: it does not move); the elevator's share of the back stick goes from ${f4(there[0].rigging)} to ${f4(there.at(-1).rigging)} and back to ${f4(back.at(-1).rigging)}, as the flaps lift more and less; on to the fourth, the trim speed falls on a straight line to ${settings[3][1]} kt`);

    // The copilot reads his the same way: takeoff trim is the trim Simple Trim holds at the takeoff setting, the second of five.
    const his = Flight.start(module, scratch, { copilotTrim: true }), simple = Flight.start(module, scratch);
    const trim = his.inputs[his.inputNames.indexOf(scratch.assists.copilotTrim.to)], rigging = simple.get('simple/rigging-trim');
    assert.equal(his.get('fcs/flap-pos-norm'), FIVE[1], 'parked at the takeoff setting');
    assert.ok(Math.abs(trim - rigging) < 1e-9, `${aircraft.model}: on Advanced Trim his takeoff trim is where Simple Trim has it (${trim} and ${rigging})`);
    assert.ok(Math.abs(his.trim.knots - settings[1][1]) < 0.01, `and holds that setting's trim speed (${his.trim.knots} kt)`);
    say(`  parked at the takeoff setting, the second: on Advanced Trim the copilot's takeoff trim is ${f4(trim)} of the back stick, where Simple Trim has it (${f4(rigging)}), and the flight says it holds ${f1(his.trim.knots)} kt`);
    his.dispose(); simple.dispose();
    // His settings must be the lever's: from up to fully down in order, the takeoff setting one of them.
    const wrong = (copilotTrim) => ({ ...scratch, assists: { ...scratch.assists, copilotTrim: { ...scratch.assists.copilotTrim, ...copilotTrim } } });
    assert.throws(() => Flight.start(module, wrong({ slowest: scratch.assists.copilotTrim.slowest.slice(1) })), /the flap settings read/, 'slowest trim speeds that do not start with the flaps up are refused');
    assert.throws(() => Flight.start(module, wrong({ takeoff: { knots: nameOf(1), flaps: 0.5 } })), /the takeoff setting 0\.5/, 'a takeoff trim that is at none of the settings is refused');
  }
});

test('flap settings: any count. Two settings (flaps up or down) are one straight line; an airplane with no flaps declares the function as its clean trim speed alone', async () => {
  const { aircraft, file } = SIMPLE[0], clean = 350, landing = 153.7;
  const two = fileWith(file, [[0, clean], [1, landing]]);
  const none = file.replace(FUNCTION, '<function name="simple/trim-speed-flaps-kt" type="post"> <property> simple/trim-speed-kt </property> </function>');
  const read = [];
  for (const text of [two, none]) {
    const module = mount(await loadVariant('weh'), aircraft);
    module.writeFile(`/data/${aircraft.files[0]}`, text);
    const flight = P.inTheAir(module, aircraft, 10000, 300), speeds = [];
    for (const flaps of [0, 0.5, 1]) { P.fly(flight, 9, (r) => ({ flaps, roll: P.wingsLevel(r) })); speeds.push(flight.get('simple/trim-speed-now-kt')); }
    assert.equal(flight.get('fcs/flap-pos-norm'), 1, 'the flaps went all the way down');
    read.push(speeds);
    flight.dispose();
  }
  assert.ok(read[0][0] === clean && read[0][2] === landing && Math.abs(read[0][1] - (clean + landing) / 2) < 1e-9, `two settings: ${read[0].join(', ')} kt with the flaps up, half way and down`);
  assert.deepEqual(read[1], [clean, clean, clean], 'no settings: the clean trim speed wherever the flaps are');
  say(`a scratch F-4C with two flap settings: the trim speed reads ${read[0].join(', ')} kt with the flaps up, half way and down; with the function as its clean trim speed alone: ${read[1].join(', ')}`);
});

// ---- the F-4C and the P-51D fly as they did ----

/** The physics' trim speed as it was at 0.0.55, character for character: three numbers, blended here, and the rise faded by half flaps. */
const TRIM_SPEED_BEFORE = ` <function name="simple/trim-speed-now-kt">
  <sum>
   <property> simple/trim-speed-kt </property>
   <product>
    <min> <value> 1 </value> <product> <value> 2 </value> <property> fcs/flap-pos-norm </property> </product> </min>
    <difference> <property> simple/trim-speed-half-flaps-kt </property> <property> simple/trim-speed-kt </property> </difference>
   </product>
   <product>
    <max> <value> 0 </value> <difference> <product> <value> 2 </value> <property> fcs/flap-pos-norm </property> </product> <value> 1 </value> </difference> </max>
    <difference> <property> simple/trim-speed-landing-kt </property> <property> simple/trim-speed-half-flaps-kt </property> </difference>
   </product>
   <product>
    <difference> <value> 1 </value> <min> <value> 1 </value> <product> <value> 2 </value> <property> fcs/flap-pos-norm </property> </product> </min> </difference>
    <property> fcs/trim-speed-rise-kt </property>
   </product>
  </sum>
 </function>`;
const TRIM_SPEED_NOW = /<function name="simple\/trim-speed-now-kt">[^]*?<\/function>/;
/**
 * The shared physics and an airplane's own file as they were before this pull request: the old trim speed in
 * aero.xml; the airplane's function taken out; and on the F-4C the afterburner trim's channel where it stood,
 * before the flaps', writing the whole rise.
 */
function filesBefore(file) {
  const aero = bytesOf(F4C, AERO).toString();
  assert.equal(aero.split(TRIM_SPEED_NOW).length, 2, 'aero.xml has the trim speed once');
  let own = file.replace(FUNCTION, '');
  const channel = /  <channel name="Afterburner trim">[^]*?<\/channel>\n/, fade = /   <fcs_function name="fcs\/afterburner-trim-rise-now-kt">[^]*?<\/fcs_function>\n/;
  if (channel.test(own)) {
    const rise = /(<fcs_function name="fcs\/afterburner-trim-rise-kt">[^]*?<\/function>\n)(   <\/fcs_function>)/;
    const [block] = own.match(channel);
    assert.ok(fade.test(block) && rise.test(block) && own.indexOf(block) > own.indexOf('<channel name="Flaps">'), 'the afterburner trim stands after the flaps and takes its rise off as they come down');
    const before = block.replace(fade, '').replace(rise, '$1    <output> fcs/trim-speed-rise-kt </output>\n$2');
    own = own.replace(block, '').replace('  <channel name="Flaps">', `${before}  <channel name="Flaps">`);
    assert.ok(own.indexOf('<channel name="Afterburner trim">') < own.indexOf('<channel name="Flaps">') && !own.replace(/<!--[^]*?-->/g, '').includes('rise-now'), 'the scratch copy has the afterburner trim ahead of the flaps, as it was');
  }
  assert.ok(!own.replace(/<!--[^]*?-->/g, '').includes('trim-speed-flaps-kt'), 'the scratch copy has nothing of the function');
  return { aero: aero.replace(TRIM_SPEED_NOW, TRIM_SPEED_BEFORE.trim()), own };
}
const inputsOf = (tape) => ({ columns: tape.ins, rows: tape.steps, data: tape.inputs });
/** Two tapes are the same flight: the same start, the same inputs and the same state at every step, bit for bit. */
function sameFlight(was, now, what) {
  assert.deepEqual(was.ins, now.ins, `${what}: the same inputs' names`);
  assert.deepEqual(was.sets, now.sets, `${what}: the same start`);
  assert.equal(was.steps, now.steps, `${what}: the same length`);
  assert.ok(bitEqual(inputsOf(was), inputsOf(now)).equal, `${what}: the same inputs at every step, bit for bit`);
  assert.ok(bitEqual(was.states, now.states).equal, `${what}: the same flight, bit for bit (${bitEqual(was.states, now.states).reason})`);
}
/**
 * A recorded flight that works the trim every way: a takeoff at full throttle from the takeoff setting, the gear
 * up at 22 s; then the flaps to every setting and back, 5 s at each; the throttle in and out every 3.5 s (full,
 * and a dry setting); the nose held 8 degrees up, then 2 down, 20 s each; the Trim button held 2 s in every 17,
 * the speedbrakes 5 s in every 50, the gear down again at 100 s, and the Advanced trim switch changed at 100 s.
 * Returns the tape and what was seen: steps with the flaps between two settings, and with the F-4C's afterburner
 * trim risen while they were.
 */
function worksTheTrim(module, aircraft, copilotTrim) {
  const flight = Flight.start(module, aircraft, { record: true, copilotTrim });
  const ats = aircraft.flaps.settings.map((s) => s.at), order = [1, 1, 0, 0, 2, 2, 1, 0, 1, 2, 0, 0], dry = (aircraft.mil ?? 0.6) * 0.9;
  const seen = { between: 0, risen: 0, speeds: new Set(), switched: null };
  for (let k = 0; k < Math.round(150 / DT); k++) {
    const t = k * DT, r = P.seen(flight);
    if (k === Math.round(100 / DT)) seen.switched = flight.switchTrim(!copilotTrim);
    flight.fly({
      brake: false, throttle: t < 30 || Math.floor(t / 3.5) % 3 !== 1 ? 1 : dry, gear: t < 22 || t > 100, flaps: ats[t < 22 ? aircraft.flaps.takeoff : order[Math.floor(t / 5) % order.length]],
      roll: r.onWheels ? 0 : P.wingsLevel(r), pitch: r.onWheels ? (r.kt > 80 ? 1 : 0) : P.clamp(0.08 * ((t % 40 < 20 ? 8 : -2) - r.pitch) - 0.03 * r.pitchRate, -1, 1),
      trim: t % 17 > 15, speedbrake: t % 50 > 45,
    });
    assert.equal(flight.step(1), 0, `JSBSim stopped: ${flight.fdm.lastError()}`);
    const flaps = flight.get('fcs/flap-pos-norm'), between = !ats.includes(flaps);
    seen.speeds.add(flight.get('simple/trim-speed-now-kt'));
    if (between) seen.between++;
    if (between && aircraft.mil && flaps < 0.5 && flight.get('fcs/afterburner-trim-rise-kt') > 0) seen.risen++;
  }
  const tape = flight.tape();
  flight.dispose();
  return { tape, seen };
}

test('flap settings: "The F-4C\'s and the P-51D\'s circuits and trim tests tape the same to the last digit, on Simple Trim and Advanced Trim."', async () => {
  for (const variant of VARIANTS) for (const { aircraft, file } of SIMPLE) {
    const { aero, own } = filesBefore(file);
    const now = await moduleWith(aircraft, variant), before = mount(await loadVariant(variant), aircraft);
    before.writeFile(`/data/${AERO}`, aero);
    before.writeFile(`/data/${aircraft.files[0]}`, own);
    for (const copilotTrim of [false, true]) {
      const trim = copilotTrim ? 'Advanced Trim' : 'Simple Trim';
      if (aircraft === F4C) {
        const flown = flyCircuit(now, aircraft, { record: true, copilotTrim }), was = flyCircuit(before, aircraft, { record: true, copilotTrim });
        assert.ok(flown.marks.stopped && flown.ended === null && flown.touchdowns.length > 0, `${trim}: the circuit was flown to a stop`);
        sameFlight(was.tape, flown.tape, `${variant}: the F-4C's circuit on ${trim}`);
        say(`${variant}, f4c, ${trim}: the circuit's ${flown.tape.steps}-step tape is the same, bit for bit, on scratch copies of aero.xml and f4c.xml as they were at 0.0.55`);
      }
      const flown = worksTheTrim(now, aircraft, copilotTrim), was = worksTheTrim(before, aircraft, copilotTrim);
      assert.ok(flown.seen.between > 1000 && flown.seen.speeds.size > 1000 && flown.seen.switched === !copilotTrim, `${aircraft.model}, ${trim}: the flaps travelled, the trim speed with them, and the switch was changed in flight`);
      if (aircraft === F4C) assert.ok(flown.seen.risen > 100, `${trim}: the afterburner's trim was risen while the flaps travelled between Up and 1/2 (${flown.seen.risen} steps)`);
      sameFlight(was.tape, flown.tape, `${variant}: ${aircraft.model} on ${trim}, the trim worked every way`);
      say(`${variant}, ${aircraft.model}, ${trim}: a ${flown.tape.steps}-step flight that works the trim every way (the flaps between two settings for ${flown.seen.between} steps${aircraft === F4C ? `, the afterburner's trim risen for ${flown.seen.risen} of them` : ''}; ${flown.seen.speeds.size} different trim speeds read; the switch changed at 100 s) is the same, bit for bit`);
    }
  }
});
