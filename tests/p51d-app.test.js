// The P-51D in the app, headless: through the Worker, as the page gets it. New in FSG, milestone 5, pull request 7
// (docs/milestones/5.md), after tests/f4c-app.test.js: the Worker's own list, the files as the page fetches them, and
// what goes beside the state. The P-51D is the app's first propeller airplane: its propeller's shown speed goes
// beside the state (the picture turns it), and no engines' numbers do (no plumes). It parks standing on its three
// wheels at its own standing angle, nose up, with the flaps at 1/2, and its HUD's power is the throttle's own 0 to 1
// (the HUD writes it in percent, src/hud.js: not a jet). The browser run (tests/browser/app.chromium.mjs, part 11)
// holds its model's tyres to the runway and its buttons to its settings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BUILDS, homeOf as pageHomeOf } from '../src/fdm.js';
import { P51D } from '../src/sim/aircraft/p51d.js';
import { buildPack } from '../src/sim/files.js';
import { flightRun } from '../src/sim/flight-run.js';
import { WorkerClient, createHandler } from '../src/sim/worker-handler.js';
import { buttonsFor, flapSettings } from '../src/input/pilot.js';
import { powerText } from '../src/hud.js';
import { VARIANTS } from '../jsbsim/tests/lib/node.js';
import { madeUpTimer } from './made-up-timer.js';

test('p51d in the app: its buttons are Gear, the flap rocker and Brakes, with the rudder slider and no Boards; its HUD has no MIL or AB', () => {
  assert.deepEqual(buttonsFor(P51D).map(([, name]) => name), ['Gear', 'Flaps', 'Brakes'], 'Flaps is drawn as the rocker');
  assert.deepEqual(flapSettings(P51D).map(({ reads }) => reads), ['Up', '1/2', 'Full'], 'the rocker\'s settings');
  assert.ok(P51D.controls.rudder.to.length > 0 && P51D.assists.copilotTrim, 'the rudder slider, and Advanced Trim with its Trim button');
  assert.equal(P51D.mil, undefined, 'no MIL on the throttle');
  assert.ok(P51D.jet !== true && !P51D.plumes && !P51D.engines, 'not a jet: no plumes and no engines\' numbers');
  // Milestone 6.5, pull request 1 (#137): its engine's own gauge, the tachometer, per cent; milestone 5's "the HUD reads IDLE and 100%" was "RPM 22%" and "RPM 100%".
  // Pull request 6 (#166): IDLE at idle again, and "RPM 100%" at full power, as it has no MIL setting (the owner, 20 December 2026). Never MIL or AB.
  assert.deepEqual(P51D.gauge, { label: 'RPM', from: 'propulsion/engine[0]/n2', idle: 22 }, 'the HUD reads the engine\'s RPM');
  assert.deepEqual([[0, 22], [0, 22.3], [1, 100], [1, 99.6]].map(([power, percent]) => powerText(power, P51D.jet === true, { ...P51D.gauge, percent })), ['IDLE', 'RPM 22%', 'RPM 100%', 'RPM 100%'], 'IDLE at idle, never MIL or AB');
});

for (const variant of VARIANTS) {
  test(`${variant}, p51d in the app: parked on its three wheels nose up, its propeller's speed beside the state and no engines' numbers, through the Worker, as the page gets them`, async () => {
    const inSrc = (path) => new URL(path, new URL('../src/', import.meta.url));
    const timer = madeUpTimer(), states = [];
    let handle;
    const client = new WorkerClient((message) => void handle(message));
    handle = createHandler((message) => {
      if (message.type === 'state') states.push(message);
      else queueMicrotask(() => client.receive(message));
    }, flightRun(timer));
    const pack = buildPack(new Map(P51D.files.map((path) => [path, readFileSync(fileURLToPath(inSrc(pageHomeOf(P51D) + path)))])));
    await client.request({ type: 'init', moduleUrl: inSrc(BUILDS[variant].module).href, packs: [['/data', pack]] });
    const started = await client.request({ type: 'fly', aircraft: 'p51d' });
    const at = (name) => started.stateNames.indexOf(name);
    assert.equal(started.stateNames.length, 34 + P51D.contacts.length, 'the state is milestone 1\'s 34 numbers and the contact points: nothing added to it');
    assert.equal(started.engines, null, 'no engines\' numbers: no plumes');
    const wheels = [0, 1, 2].map((k) => started.state[at(`gear/unit[${k}]/WOW`)]);
    const pitchDeg = started.state[at('attitude/theta-rad')] * 180 / Math.PI;
    assert.deepEqual(wheels, [1, 1, 1], 'parked on its three wheels');
    assert.ok(Math.abs(pitchDeg - P51D.standingPitchDeg) < 0.1, `standing at its own angle, nose up: ${pitchDeg.toFixed(2)} degrees (its settings: ${P51D.standingPitchDeg})`);
    assert.ok(Math.abs(started.state[at('position/h-agl-ft')] - P51D.standingFt) < 0.05, `its centre of gravity ${started.state[at('position/h-agl-ft')].toFixed(3)} ft up (its settings: ${P51D.standingFt})`);
    assert.equal(started.state[at('fcs/flap-pos-norm')], 0.5, 'the flaps at 1/2');
    assert.ok(started.propellerRpm > 250 && started.propellerRpm < 400, `parked, idle: the propeller at ${started.propellerRpm.toFixed(0)} rpm`);
    const after = async (throttle, ms) => { await client.request({ type: 'controls', controls: { throttle, brake: true, flaps: 0.5 } }); timer.fire(); timer.run(ms); return states.at(-1); };
    // Its engine's gauge beside the state (milestone 6.5, pull request 1), as the HUD writes it (pull request 6, #166): IDLE at idle, on its way half a second
    // into full throttle "RPM nn%", "RPM 100%" settled. Pull request 1's "RPM 22%" at idle, restated at the owner's word.
    const hud = (s) => powerText(s.state[at('fcs/throttle-pos-norm')], P51D.jet === true, { ...P51D.gauge, percent: s.gauge });
    assert.ok(started.gauge === P51D.gauge.idle && hud(started) === 'IDLE', `parked, idle: RPM ${started.gauge}, ${hud(started)}`);
    const soon = await after(1, 500);
    assert.ok(soon.gauge > 23 && soon.gauge < 99, `half a second after full throttle: RPM ${soon.gauge.toFixed(1)}, on its way`);
    const full = await after(1, 9500);
    assert.equal(hud(full), 'RPM 100%', `full power, settled: ${full.gauge}`);
    assert.ok(full.ended === null && full.engines === null, 'still no engines\' numbers');
    assert.ok(full.propellerRpm > 1400 && full.propellerRpm < 1450, `full power: the propeller at ${full.propellerRpm.toFixed(0)} rpm`);
    assert.ok(Math.abs(full.state[at('fcs/throttle-pos-norm')] - 1) < 1e-9, 'the HUD\'s power, the throttle\'s own: 1, 100%');
    // Pull request 6 (#166): spooling down from full power and up again, the HUD at every state the Worker sends. Down: the per cent, falling, until the engine
    // is settled at idle, then IDLE and nothing else. Up: the per cent, rising, and "RPM 100%" settled; never IDLE on the way, never MIL or AB.
    const spool = async (throttle, ms) => { const from = states.length; await after(throttle, ms); return states.slice(from).map((s) => ({ percent: s.gauge, says: hud(s) })); };
    const reads = (run) => run.map(({ says }) => says).filter((says, k, all) => k === 0 || says !== all[k - 1]);
    const brief = (all) => `${all.slice(0, 2).join(', ')} ... ${all.slice(-3).join(', ')} (${all.length} readings)`;
    const down = await spool(0, 20000), up = await spool(1, 20000);
    const downAt = down.findIndex(({ percent }) => percent === P51D.gauge.idle), upAt = up.findIndex(({ percent }) => percent === 100);
    assert.ok(downAt > 10 && down.slice(downAt).every(({ says }) => says === 'IDLE'), `settled at idle (${downAt} states down), it reads IDLE from there`);
    assert.ok(down.slice(0, downAt).every(({ percent, says }) => percent > P51D.gauge.idle && (says === 'IDLE' ? percent - P51D.gauge.idle < 0.05 : says === `RPM ${Math.round(percent)}%`)), 'spooling down: the per cent, IDLE only in the last twentieth of a per cent');
    assert.ok(down.slice(1, downAt).every(({ percent }, k) => percent < down[k].percent), 'falling all the way');
    assert.ok(upAt > 10 && up.slice(upAt).every(({ says }) => says === 'RPM 100%') && up.every(({ percent, says }) => says === `RPM ${Math.round(percent)}%`), `spooling up: the per cent all the way, "RPM 100%" settled (${upAt} states up)`);
    const downReads = reads(down), upReads = reads(up);
    assert.ok(downReads.at(-1) === 'IDLE' && downReads.at(-2) === 'RPM 22%' && upReads[0] === 'RPM 22%' && upReads.at(-1) === 'RPM 100%' && ![...downReads, ...upReads].some((says) => /^(MIL|AB)/.test(says)), `down: ${brief(downReads)}; up: ${brief(upReads)}`);
    console.log(`  ${variant}: parked ${pitchDeg.toFixed(2)} degrees nose up on three wheels; the propeller ${started.propellerRpm.toFixed(0)} rpm at idle, ${full.propellerRpm.toFixed(0)} at full power; the HUD ${hud(started)} at idle, RPM ${soon.gauge.toFixed(1)}% half a second into full throttle, ${hud(full)} settled; full power to idle ${brief(downReads)}; idle to full ${brief(upReads)}`);
    await client.request({ type: 'end' });
  });
}
