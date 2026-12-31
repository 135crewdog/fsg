// The KC-135R in the app, headless: through the Worker, as the page gets it. New in FSG, milestone 6, pull request 6
// (docs/milestones/6.md), after tests/p51d-app.test.js: the Worker's own list, the files as the page fetches them, and
// what goes beside the state. The KC-135R is the app's first airplane whose power is shown as its fan's speed: its N1
// goes beside the state (the HUD writes it, src/hud.js), and no propeller's speed or engines' numbers do (no plumes). It
// parks level on its three legs at flaps 20. Its throttle has a detent at 60% N1 (src/ui/throttle.js). The browser run
// (tests/browser/app.chromium.mjs, part 11) holds its model's tyres to the runway, its buttons to its settings, the
// detent on the page to the HUD, and the whole airplane, wingtips and all, to the picture.
//
// The plan's lines here (pull request 6): "it starts on the numbers of 8R on its wheels, at flaps 20, with its own
// buttons; the rocker steps Up, 20, 30, 40, 50; a thumb anywhere in the detent's band gives exactly the detent's power,
// the HUD reads 60% N1 there within 1%". Milestone 6.5, pull request 1: the rocker reads Up, 20°, 30°, 40°, 50° (#138), and the
// HUD writes its engine's own gauge, "N1 60%" (#137). On the numbers of 8R, a thumb in the band, nothing on the throttle showing it
// and the picture are the browser run's; the band itself is tests/tilt.test.js's.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BUILDS, homeOf as pageHomeOf } from '../src/fdm.js';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { KC135R } from '../src/sim/aircraft/kc135r.js';
import { LIST } from '../src/sim/aircraft/list.js';
import { P51D } from '../src/sim/aircraft/p51d.js';
import { parkedFor } from '../src/sim/game.js';
import { buildPack } from '../src/sim/files.js';
import { flightRun } from '../src/sim/flight-run.js';
import { WorkerClient, createHandler } from '../src/sim/worker-handler.js';
import { buttonsFor, flapLever, flapSettings } from '../src/input/pilot.js';
import { powerText } from '../src/hud.js';
import { VARIANTS } from '../jsbsim/tests/lib/node.js';
import { madeUpTimer } from './made-up-timer.js';

test('kc135r in the app: fourth in the picker; its buttons are Gear, the flap rocker, Boards and Brakes, with the rudder slider; the rocker steps Up, 20°, 30°, 40°, 50° and starts at 20° (#138); no MIL, no plumes, a detent at 60% N1 and the HUD reads N1, per cent (#137)', () => {
  assert.equal(LIST[3].aircraft, KC135R, 'fourth, oldest to youngest (third to 0.0.80)');
  assert.deepEqual(buttonsFor(KC135R).map(([, name]) => name), ['Gear', 'Flaps', 'Boards', 'Brakes'], 'Flaps is drawn as the rocker');
  const stops = flapSettings(KC135R);
  assert.deepEqual(stops.map(({ reads }) => reads), ['Up', '20°', '30°', '40°', '50°'], 'the rocker\'s settings, as angles (milestone 6.5, pull request 1)');
  assert.equal(parkedFor(KC135R).flaps, 0.4, 'every flight starts at 20');
  assert.equal(flapLever(stops, parkedFor(KC135R).flaps).reads, '20°');
  // Down a setting at a time to 50, where Dn does nothing, then up to Up, where Up does nothing.
  const read = [];
  let at = 0;
  for (const way of ['down', 'down', 'down', 'down', 'up', 'up', 'up', 'up', 'up']) {
    const next = flapLever(stops, at)[way];
    if (next === null) { read.push(`${way}: nothing`); continue; }
    at = next;
    read.push(flapLever(stops, at).reads);
  }
  assert.deepEqual(read, ['20°', '30°', '40°', '50°', '40°', '30°', '20°', 'Up', 'up: nothing']);
  assert.equal(flapLever(stops, 1).down, null, 'at 50, Dn does nothing');
  assert.ok(KC135R.controls.rudder.to.length > 0 && KC135R.assists.copilotTrim, 'the rudder slider, and Advanced Trim with its Trim button');
  assert.ok(KC135R.mil === undefined && KC135R.jet !== true && !KC135R.plumes && !KC135R.engines && !KC135R.propellerRpm, 'no MIL, no afterburner, no plumes, no propeller');
  assert.ok(KC135R.detent > 0 && KC135R.detent < 1, 'a detent on the throttle');
  assert.ok(F4C.detent === undefined && P51D.detent === undefined && F4C.gauge.label === 'RPM' && P51D.gauge.label === 'RPM', 'the F-4C\'s throttle keeps its MIL detent and the P-51D\'s stays plain; both show RPM');
  assert.deepEqual(KC135R.gauge, { label: 'N1', from: 'fcs/n1-percent', idle: 27 }, 'its idle reading, and no MIL reading: it has no MIL setting');
  // Milestone 6's "the HUD writes 'N1 60'" is now "N1 60%" (milestone 6.5, pull request 1, at the owner's word).
  assert.equal(powerText(KC135R.detent, KC135R.jet === true, { ...KC135R.gauge, percent: 60 }), 'N1 60%', 'the HUD writes the power as N1, per cent');
});

for (const variant of VARIANTS) {
  test(`${variant}, kc135r in the app: parked level on its three legs at flaps 20; its N1 (its engine's gauge) and its spoilers beside the state and no propeller's or engines' numbers, through the Worker, as the page gets them; on the detent the N1 reads 60 within 1%`, async () => {
    const inSrc = (path) => new URL(path, new URL('../src/', import.meta.url));
    const timer = madeUpTimer(), states = [];
    let handle;
    const client = new WorkerClient((message) => void handle(message));
    handle = createHandler((message) => {
      if (message.type === 'state') states.push(message);
      else queueMicrotask(() => client.receive(message));
    }, flightRun(timer));
    const pack = buildPack(new Map(KC135R.files.map((path) => [path, readFileSync(fileURLToPath(inSrc(pageHomeOf(KC135R) + path)))])));
    await client.request({ type: 'init', moduleUrl: inSrc(BUILDS[variant].module).href, packs: [['/data', pack]] });
    const started = await client.request({ type: 'fly', aircraft: 'kc135r' });
    const at = (name) => started.stateNames.indexOf(name);
    assert.equal(started.stateNames.length, 34 + KC135R.contacts.length, 'the state is milestone 1\'s 34 numbers and the contact points: nothing added to it');
    assert.ok(started.propellerRpm === null && started.engines === null, 'no propeller\'s speed and no engines\' numbers: no plumes');
    const wheels = started.stateNames.slice(34).map((name) => started.state[at(name)]);   // every wheel's and contact point's, gear/unit[k] or contact/unit[k]
    const pitchDeg = started.state[at('attitude/theta-rad')] * 180 / Math.PI;
    assert.deepEqual(wheels, [1, 1, 1, ...KC135R.contacts.slice(3).map(() => 0)], 'parked on its three legs and nothing else');
    assert.ok(Math.abs(pitchDeg - KC135R.standingPitchDeg) < 0.1, `standing level: ${pitchDeg.toFixed(2)} degrees`);
    assert.ok(Math.abs(started.state[at('position/h-agl-ft')] - KC135R.standingFt) < 0.05, `its centre of gravity ${started.state[at('position/h-agl-ft')].toFixed(3)} ft up (its settings: ${KC135R.standingFt})`);
    assert.equal(started.state[at('fcs/flap-pos-norm')], 0.4, 'the flaps at 20');
    // As the HUD writes it (milestone 6.5, pull request 6, #166): IDLE at idle, where pull request 1 had "N1 27%", restated at the owner's word.
    const hud = (s) => powerText(s.state[at('fcs/throttle-pos-norm')], KC135R.jet === true, { ...KC135R.gauge, percent: s.gauge });
    assert.deepEqual(KC135R.gauge, { label: 'N1', from: 'fcs/n1-percent', idle: 27 });
    const idleN1 = 102 * Math.sqrt(0.07);   // the file's N1 rule at the spool's idle, 60%
    assert.ok(Math.abs(started.gauge - idleN1) < 1e-9 && hud(started) === 'IDLE', `parked, idle: N1 ${started.gauge.toFixed(3)} beside the state, ${hud(started)}`);
    // Its spoilers are worked out by its own systems and are not in the state: they go beside it too, so the picture can move them.
    assert.deepEqual(started.parts, { 'fcs/spoiler-left-pos-deg': 0, 'fcs/spoiler-right-pos-deg': 0 }, 'the spoilers beside the state, flush');
    const after = async (throttle, ms) => { await client.request({ type: 'controls', controls: { throttle, brake: true, flaps: 0.4 } }); timer.fire(); timer.run(ms); return states.at(-1); };
    await client.request({ type: 'controls', controls: { speedbrake: true } });
    timer.fire(); timer.run(2000);
    assert.deepEqual(states.at(-1).parts, { 'fcs/spoiler-left-pos-deg': 60, 'fcs/spoiler-right-pos-deg': 60 }, 'Boards out: both wings\' spoilers 60 degrees up, beside the state');
    await client.request({ type: 'controls', controls: { speedbrake: false } });
    const detent = await after(KC135R.detent, 15000);
    assert.ok(detent.ended === null && detent.engines === null && detent.propellerRpm === null, 'still no engines\' or propeller\'s numbers');
    assert.ok(Math.abs(detent.gauge - 60) < 0.6, `on the detent, the spool settled: N1 ${detent.gauge.toFixed(2)}, 60 within 1%`);
    assert.equal(hud(detent), 'N1 60%', 'the HUD writes "N1 60%"');
    // The spool's lag shows: a moment after full throttle the N1 is still on its way up.
    const soon = await after(1, 500);
    const full = await after(1, 15000);
    assert.ok(soon.gauge > 60 && soon.gauge < full.gauge - 5, `half a second after full throttle: N1 ${soon.gauge.toFixed(1)}, on its way`);
    assert.ok(Math.abs(full.gauge - 102) < 0.5 && hud(full) === 'N1 102%', `full throttle, settled: N1 ${full.gauge.toFixed(1)}, ${hud(full)}`);
    assert.ok(full.state[at('gear/unit[0]/WOW')] === 1 && full.state[at('gear/unit[1]/WOW')] === 1, 'still on its wheels');
    // Milestone 6.5, pull request 1: from idle, settled, to full throttle, half a second on it reads between its idle and its full figure.
    const idle = await after(0, 30000), fromIdle = await after(1, 500);
    assert.ok(Math.abs(idle.gauge - started.gauge) < 0.1 && fromIdle.gauge > idle.gauge + 1 && fromIdle.gauge < 101, `idle again (N1 ${idle.gauge.toFixed(1)}), then half a second into full throttle: ${hud(fromIdle)}`);
    assert.ok(hud(idle) === 'IDLE' && /^N1 \d+%$/.test(hud(fromIdle)), `the HUD: ${hud(idle)} at idle, ${hud(fromIdle)} half a second into full throttle`);
    // Pull request 6 (#166): spooling down from full power and up again, the HUD at every state the Worker sends. Down: the per cent, falling, until the engine
    // is settled at idle, then IDLE and nothing else. Up: the per cent, rising, "N1 60%" on the way through the detent's N1, and "N1 102%" settled, as it has no
    // MIL setting (the owner, 20 December 2026); never IDLE on the way, never MIL, AB or RPM.
    await after(1, 15000);
    const spool = async (throttle, ms) => { const from = states.length; await after(throttle, ms); return states.slice(from).map((s) => ({ percent: s.gauge, says: hud(s) })); };
    const reads = (run) => run.map(({ says }) => says).filter((says, k, all) => k === 0 || says !== all[k - 1]);
    const brief = (all) => `${all.slice(0, 2).join(', ')} ... ${all.slice(-3).join(', ')} (${all.length} readings)`;
    const down = await spool(0, 30000), up = await spool(1, 30000);
    const downAt = down.findIndex(({ percent }) => Math.abs(percent - idleN1) < 1e-9), upAt = up.findIndex(({ percent }) => percent === up.at(-1).percent);
    assert.ok(downAt > 10 && down.slice(downAt).every(({ says }) => says === 'IDLE'), `settled at idle (${downAt} states down), it reads IDLE from there`);
    assert.ok(down.slice(0, downAt).every(({ percent, says }) => percent > idleN1 && (says === 'IDLE' ? percent - KC135R.gauge.idle < 0.05 : says === `N1 ${Math.round(percent)}%`)), 'spooling down: the per cent, IDLE only in its last twentieth of a per cent');
    assert.ok(down.slice(1, downAt).every(({ percent }, k) => percent < down[k].percent), 'falling all the way');
    assert.ok(upAt > 10 && Math.abs(up.at(-1).percent - 102) < 0.5 && up.slice(upAt).every(({ says }) => says === 'N1 102%') && up.every(({ percent, says }) => says === (percent < KC135R.gauge.idle + 0.05 ? 'IDLE' : `N1 ${Math.round(percent)}%`)), `spooling up: IDLE only while still within a twentieth of a per cent of idle, then the per cent all the way, "N1 102%" settled (${upAt} states up)`);
    const downReads = reads(down), upReads = reads(up);
    assert.ok(downReads.at(-1) === 'IDLE' && downReads.at(-2) === 'N1 27%' && upReads.includes('N1 60%') && upReads.at(-1) === 'N1 102%' && ![...downReads, ...upReads].some((says) => /^(MIL|AB|RPM)/.test(says)), `down: ${brief(downReads)}; up: ${brief(upReads)}`);
    console.log(`  ${variant}: the HUD ${hud(started)} at idle (N1 ${started.gauge.toFixed(3)}); full power to idle ${brief(downReads)}; idle to full ${brief(upReads)}`);
    console.log(`  ${variant}: parked ${pitchDeg.toFixed(2)} degrees on three legs at flaps 20; N1 ${started.gauge.toFixed(1)} at idle, ${detent.gauge.toFixed(2)} on the detent (the throttle at ${(KC135R.detent * 100).toFixed(1)}%), ${soon.gauge.toFixed(1)} half a second into full throttle, ${full.gauge.toFixed(1)} settled; from idle, ${fromIdle.gauge.toFixed(1)} half a second into full throttle`);
    await client.request({ type: 'end' });
  });
}
