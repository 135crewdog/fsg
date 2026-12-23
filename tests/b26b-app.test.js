// The B-26B in the app, headless: through the Worker, as the page gets it. New in FSG, milestone 7, pull request 5
// (docs/milestones/7.md), after tests/p51d-app.test.js and tests/kc135r-app.test.js: the Worker's own list, the files as
// the page fetches them, and what goes beside the state (its propellers' speed and its engines' gauge; no engines'
// numbers, so no plumes).
//
// The plan's lines here: "The picker lists F-4C, P-51D, KC-135R and B-26B, then Random"; "It starts on 8R with the flaps
// at 30°, with Gear, the flap rocker (Up, 10°, 20°, 30°, 40°), Brakes and the rudder slider; no Boards, no caution
// stripes on the throttle, no plumes. Both propellers turn. The HUD reads IDLE settled at idle, then "RPM nn%", and
// "RPM 100%" at full power." On the numbers of 8R, the page's own buttons, the pause menu's height, the two propellers
// as drawn and offline are the browser run's (tests/browser/app.chromium.mjs, part 11).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BUILDS, homeOf as pageHomeOf } from '../src/fdm.js';
import { B26B } from '../src/sim/aircraft/b26b.js';
import { LIST, RANDOM } from '../src/sim/aircraft/list.js';
import { parkedFor } from '../src/sim/game.js';
import { buildPack } from '../src/sim/files.js';
import { flightRun } from '../src/sim/flight-run.js';
import { WorkerClient, createHandler } from '../src/sim/worker-handler.js';
import { buttonsFor, flapLever, flapSettings } from '../src/input/pilot.js';
import { powerText } from '../src/hud.js';
import { VARIANTS } from '../jsbsim/tests/lib/node.js';
import { madeUpTimer } from './made-up-timer.js';

test('b26b in the app: fourth in the picker (and to 0.0.68 last before Random); its buttons are Gear, the flap rocker and Brakes, no Boards, with the rudder slider; the rocker steps Up, 10°, 20°, 30°, 40° and starts at 30°; no MIL, no detent, no plumes; the HUD reads IDLE and its RPM', () => {
  assert.deepEqual([...LIST, RANDOM].map(({ name }) => name), ['F-4C', 'P-51D', 'KC-135R', 'B-26B', 'F-35A', 'Random']);
  assert.deepEqual(buttonsFor(B26B).map(([, name]) => name), ['Gear', 'Flaps', 'Brakes'], 'Flaps is drawn as the rocker; no Boards');
  const stops = flapSettings(B26B);
  assert.deepEqual(stops.map(({ reads }) => reads), ['Up', '10°', '20°', '30°', '40°']);
  assert.equal(parkedFor(B26B).flaps, 0.75, 'every flight starts at 30');
  assert.equal(flapLever(stops, parkedFor(B26B).flaps).reads, '30°');
  // Down a setting at a time to 40, where Dn does nothing, then up to Up, where Up does nothing.
  const read = [];
  let at = 0;
  for (const way of ['down', 'down', 'down', 'down', 'down', 'up', 'up', 'up', 'up', 'up']) {
    const next = flapLever(stops, at)[way];
    if (next === null) { read.push(`${way}: nothing`); continue; }
    at = next;
    read.push(flapLever(stops, at).reads);
  }
  assert.deepEqual(read, ['10°', '20°', '30°', '40°', 'down: nothing', '30°', '20°', '10°', 'Up', 'up: nothing']);
  assert.ok(B26B.controls.rudder.to.length > 0 && B26B.assists.copilotTrim, 'the rudder slider, and Advanced Trim with its Trim button');
  assert.ok(B26B.mil === undefined && B26B.detent === undefined && B26B.jet !== true && !B26B.plumes && !B26B.engines, 'no MIL, no stripes, no detent, no plumes');
  assert.deepEqual([30, 30.3, 65, 100].map((percent) => powerText(1, B26B.jet === true, { ...B26B.gauge, percent })), ['IDLE', 'RPM 30%', 'RPM 65%', 'RPM 100%'], 'IDLE at idle, never MIL or AB');
});

for (const variant of VARIANTS) {
  test(`${variant}, b26b in the app: parked level on its three wheels at flaps 30; its propellers' speed and its engines' RPM beside the state and no engines' numbers, through the Worker, as the page gets them; the HUD from IDLE to "RPM 100%" and back`, async () => {
    const inSrc = (path) => new URL(path, new URL('../src/', import.meta.url));
    const timer = madeUpTimer(), states = [];
    let handle;
    const client = new WorkerClient((message) => void handle(message));
    handle = createHandler((message) => {
      if (message.type === 'state') states.push(message);
      else queueMicrotask(() => client.receive(message));
    }, flightRun(timer));
    const pack = buildPack(new Map(B26B.files.map((path) => [path, readFileSync(fileURLToPath(inSrc(pageHomeOf(B26B) + path)))])));
    await client.request({ type: 'init', moduleUrl: inSrc(BUILDS[variant].module).href, packs: [['/data', pack]] });
    const started = await client.request({ type: 'fly', aircraft: 'b26b' });
    const at = (name) => started.stateNames.indexOf(name);
    assert.equal(started.stateNames.length, 34 + B26B.contacts.length, 'the state is milestone 1\'s 34 numbers and the contact points: nothing added to it');
    assert.ok(started.engines === null && started.parts === null, 'no engines\' numbers, so no plumes; no moving part that is not in the state');
    const wheels = started.stateNames.slice(34).map((name) => started.state[at(name)]);   // every wheel's and contact point's
    const pitchDeg = started.state[at('attitude/theta-rad')] * 180 / Math.PI;
    assert.deepEqual(wheels, [1, 1, 1, ...B26B.contacts.slice(3).map(() => 0)], 'parked on its three wheels and nothing else');
    assert.ok(Math.abs(pitchDeg - B26B.standingPitchDeg) < 0.1, `standing level: ${pitchDeg.toFixed(2)} degrees`);
    assert.ok(Math.abs(started.state[at('position/h-agl-ft')] - B26B.standingFt) < 0.05, `its centre of gravity ${started.state[at('position/h-agl-ft')].toFixed(3)} ft up (its settings: ${B26B.standingFt})`);
    assert.equal(started.state[at('fcs/flap-pos-norm')], 0.75, 'the flaps at 30');
    const hud = (s) => powerText(s.state[at('fcs/throttle-pos-norm')], B26B.jet === true, { ...B26B.gauge, percent: s.gauge });
    assert.ok(Math.abs(started.propellerRpm - 405) < 1 && started.gauge === B26B.gauge.idle && hud(started) === 'IDLE', `parked, idle: the propellers at ${started.propellerRpm} rpm, RPM ${started.gauge}, ${hud(started)}`);
    const after = async (throttle, ms) => { await client.request({ type: 'controls', controls: { throttle, brake: true, flaps: 0.75 } }); timer.fire(); timer.run(ms); return states.at(-1); };
    const soon = await after(1, 500);
    assert.ok(soon.gauge > 31 && soon.gauge < 99 && /^RPM \d+%$/.test(hud(soon)), `half a second after full throttle: ${hud(soon)}, on its way`);
    const full = await after(1, 14500);
    assert.ok(hud(full) === 'RPM 100%' && Math.abs(full.propellerRpm - 1350) < 1, `full power, settled: ${hud(full)}, the propellers at ${full.propellerRpm} rpm`);
    assert.ok(full.ended === null && full.engines === null && [0, 1, 2].every((k) => full.state[at(`gear/unit[${k}]/WOW`)] === 1), 'still on its wheels, and no engines\' numbers');
    // Spooling down from full power and up again, the HUD at every state the Worker sends: the per cent, IDLE only once the engine is settled at idle, never MIL or AB.
    const spool = async (throttle, ms) => { const from = states.length; await after(throttle, ms); return states.slice(from).map((s) => ({ percent: s.gauge, says: hud(s) })); };
    const down = await spool(0, 20000), up = await spool(1, 20000);
    const downAt = down.findIndex(({ percent }) => percent === B26B.gauge.idle), upAt = up.findIndex(({ percent }) => percent === 100);
    assert.ok(downAt > 10 && down.slice(downAt).every(({ says }) => says === 'IDLE'), `settled at idle (${downAt} states down), it reads IDLE from there`);
    assert.ok(down.slice(0, downAt).every(({ percent, says }) => says === (percent - B26B.gauge.idle < 0.05 ? 'IDLE' : `RPM ${Math.round(percent)}%`)), 'spooling down: the per cent, IDLE only in the last twentieth of a per cent');
    assert.ok(upAt > 10 && up.slice(upAt).every(({ says }) => says === 'RPM 100%') && up.every(({ percent, says }) => says === (percent - B26B.gauge.idle < 0.05 ? 'IDLE' : `RPM ${Math.round(percent)}%`)), `spooling up: the per cent all the way, "RPM 100%" settled (${upAt} states up)`);
    console.log(`  ${variant}: parked ${pitchDeg.toFixed(2)} degrees on three wheels at flaps 30; the propellers ${started.propellerRpm.toFixed(0)} rpm at idle, ${full.propellerRpm.toFixed(0)} at full power; the HUD ${hud(started)} at idle, ${hud(soon)} half a second into full throttle, ${hud(full)} settled`);
    await client.request({ type: 'end' });
  });
}
