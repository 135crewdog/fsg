// The F-4C in the app, headless: both engines' thrust and their afterburners, and since milestone 6.5's pull request 1 its
// engine's gauge, go out beside the state, through the
// Worker, as the page gets them. New here in version 0.0.28: the test is the NASA F-4C's from milestone 3, pull request 8
// (docs/milestones/3.md, PR 8; it stays with that airplane in archive/f4c-nasa/tests/f4c-app.test.js), flown here on the
// F-4C, word for word, since it is about the app: the Worker's list, the page's files and what goes beside the state.
// That airplane's other two tests there are its own: its six motions' travel (its ailerons only go down; the F-4C's
// are an ordinary pair) and its parts following JSBSim's as each control is moved (parked at its copilot's trim, and
// its ailerons moved by the tilt on the ground; on the F-4C the stabilator stands where the flaps' trim puts it and,
// until 0.0.41, on the ground the tilt was the pedals; since then the rudder slider is). The browser test (tests/browser/app.chromium.mjs) holds the F-4C's model to
// JSBSim's parts in flight.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BUILDS, homeOf as pageHomeOf } from '../src/fdm.js';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { buildPack } from '../src/sim/files.js';
import { flightRun } from '../src/sim/flight-run.js';
import { WorkerClient, createHandler } from '../src/sim/worker-handler.js';
import { VARIANTS } from '../jsbsim/tests/lib/node.js';
import { madeUpTimer } from './made-up-timer.js';
import { powerText } from '../src/hud.js';

for (const variant of VARIANTS) {
  test(`${variant}, f4c in the app: both engines' thrust and their afterburners go beside the state, through the Worker, as the page gets them`, async () => {
    // The app's own Worker list, on a made-up clock (as tests/f4c.test.js's Worker test), with the files as the page fetches them.
    const inSrc = (path) => new URL(path, new URL('../src/', import.meta.url));
    const timer = madeUpTimer(), states = [];
    let handle;
    const client = new WorkerClient((message) => void handle(message));
    handle = createHandler((message) => {
      if (message.type === 'state') states.push(message);
      else queueMicrotask(() => client.receive(message));
    }, flightRun(timer));
    const pack = buildPack(new Map(F4C.files.map((path) => [path, readFileSync(fileURLToPath(inSrc(pageHomeOf(F4C) + path)))])));
    await client.request({ type: 'init', moduleUrl: inSrc(BUILDS[variant].module).href, packs: [['/data', pack]] });
    const started = await client.request({ type: 'fly', aircraft: 'f4c' });
    const at = (name) => started.stateNames.indexOf(name);
    assert.equal(started.stateNames.length, 34 + F4C.contacts.length, 'the state is milestone 1\'s 34 numbers and the contact points: nothing added to it');
    assert.equal(started.propellerRpm, null, 'no propeller');
    assert.ok(started.engines.thrust.length === 2 && started.engines.thrust[0] === started.state[at('propulsion/engine[0]/thrust-lbs')] && started.engines.thrust[1] > 0, `parked, idle: ${started.engines.thrust.map((lb) => lb.toFixed(0)).join(' and ')} lb`);
    assert.deepEqual(started.engines.afterburner, [0, 0], 'no afterburner at idle');
    const after = async (throttle, ms) => { await client.request({ type: 'controls', controls: { throttle, brake: true } }); timer.fire(); timer.run(ms); return states.at(-1); };
    // 6 s in full afterburner: since issue #63 it comes in over about 0.6 s, as Wings' does, and is all the way in, exactly, about 5.5 s on (it was 3 s when it came in at once).
    // Its engine's gauge beside the state (milestone 6.5, pull request 1, #137), as the HUD writes it (pull request 6, #166): IDLE at idle, on its way
    // half a second into full throttle "RPM nn%" (the afterburner not lit: it waits for 97%), MIL settled at MIL, and "AB 100%" in full afterburner.
    // Pull request 1's "RPM 53%" at idle and "RPM 100%" at MIL, restated at the owner's word.
    const hud = (s) => powerText(s.state[at('fcs/throttle-pos-norm')], F4C.jet === true, { ...F4C.gauge, percent: s.gauge });
    assert.deepEqual(F4C.gauge, { label: 'RPM', from: 'propulsion/engine[0]/n2', idle: 53, mil: 100 });
    assert.ok(started.gauge === F4C.gauge.idle && hud(started) === 'IDLE', `parked, idle: RPM ${started.gauge}, ${hud(started)}`);
    const soon = await after(1, 500);
    assert.ok(soon.gauge > 54 && soon.gauge < 99 && /^RPM \d+%$/.test(hud(soon)), `half a second after full throttle: ${hud(soon)} (${soon.gauge.toFixed(1)}), on its way`);
    const mil = await after(F4C.mil, 8000), full = await after(1, 6000);
    assert.ok(mil.gauge === F4C.gauge.mil && hud(mil) === 'MIL', `at MIL, settled: RPM ${mil.gauge}, ${hud(mil)}`);
    assert.equal(hud(full), 'AB 100%', 'full afterburner');
    for (const s of [mil, full]) {
      assert.ok(s.ended === null && s.engines.thrust[0] === s.state[at('propulsion/engine[0]/thrust-lbs')], 'the first engine\'s is the state\'s own');
      assert.ok(Math.abs(s.engines.thrust[1] / s.engines.thrust[0] - 1) < 1e-9, 'the one throttle works both engines');
    }
    assert.deepEqual(mil.engines.afterburner, [0, 0], 'at MIL, none');
    assert.deepEqual(full.engines.afterburner, [1, 1], 'full afterburner: both lit, all the way');
    assert.ok(full.state[at('fcs/throttle-pos-norm')] === 2, 'the HUD\'s power, the engine\'s lever: 2, AB 100%');
    // Pull request 6 (#166): spooling down from MIL and up again, the HUD at every state the Worker sends. Down: the per cent, falling, until the engine is
    // settled at idle, then IDLE and nothing else; never MIL or AB. Up from idle to MIL: the per cent, rising, then MIL once settled, and nothing after it.
    const spool = async (throttle, ms) => { const from = states.length; await after(throttle, ms); return states.slice(from).map((s) => ({ percent: s.gauge, says: hud(s) })); };
    const reads = (run) => run.map(({ says }) => says).filter((says, k, all) => k === 0 || says !== all[k - 1]);
    const brief = (all) => `${all.slice(0, 2).join(', ')} ... ${all.slice(-3).join(', ')} (${all.length} readings)`;
    const settled = (run, at) => run.findIndex(({ percent }) => percent === at);
    const back = reads(await spool(F4C.mil, 8000));
    assert.ok(back[0].startsWith('AB ') && back.at(-1) === 'MIL' && back.slice(0, -1).every((says) => says.startsWith('AB ')), `full afterburner back to MIL: ${back.join(', ')}`);
    const down = await spool(0, 20000), up = await spool(F4C.mil, 20000);
    const downAt = settled(down, F4C.gauge.idle), upAt = settled(up, F4C.gauge.mil);
    assert.ok(downAt > 10 && down.slice(downAt).every(({ says }) => says === 'IDLE'), `settled at idle (${downAt} states down), it reads IDLE from there`);
    assert.ok(down.slice(0, downAt).every(({ percent, says }) => percent > F4C.gauge.idle && (says === 'IDLE' ? percent - F4C.gauge.idle < 0.05 : says === `RPM ${Math.round(percent)}%`)), 'spooling down: the per cent, IDLE only in the last twentieth of a per cent');
    assert.ok(down.slice(1, downAt).every(({ percent }, k) => percent < down[k].percent), 'falling all the way');
    assert.ok(upAt > 10 && up.slice(upAt).every(({ says }) => says === 'MIL') && up.slice(0, upAt).every(({ percent, says }) => says === 'MIL' ? F4C.gauge.mil - percent < 0.05 : says === `RPM ${Math.round(percent)}%`), `spooling up: the per cent, then MIL settled (${upAt} states up)`);
    const downReads = reads(down), upReads = reads(up);
    assert.ok(downReads.at(-1) === 'IDLE' && downReads.at(-2) === 'RPM 53%' && upReads.at(-1) === 'MIL' && upReads.at(-2) === 'RPM 100%', `down: ${downReads.join(', ')}; up: ${upReads.join(', ')}`);
    console.log(`  ${variant}: the HUD ${hud(started)} at idle, ${hud(soon)} half a second into full throttle, ${hud(mil)} at MIL, ${hud(full)}; back from full afterburner ${back[0]} to ${back.at(-1)}; MIL to idle ${brief(downReads)}; idle to MIL ${brief(upReads)}`);
    console.log(`  ${variant}: thrust beside the state, both engines: MIL ${mil.engines.thrust.map((lb) => lb.toFixed(0)).join(' + ')} lb, full afterburner ${full.engines.thrust.map((lb) => lb.toFixed(0)).join(' + ')} lb`);
    await client.request({ type: 'end' });
  });
}
