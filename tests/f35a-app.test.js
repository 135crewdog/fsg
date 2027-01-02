// The F-35A in the app, headless: through the Worker, as the page gets it. New in FSG, milestone 8, pull request 6
// (docs/milestones/8.md), after tests/f4c-app.test.js and tests/b26b-app.test.js: the Worker's own list, the files as the
// page fetches them, what goes beside the state (its engine's thrust, its afterburner and its gauge), what the page sends
// for an airplane with no Flaps control, and its plume at the model's exit.
//
// The plan's lines here: "It starts on 8R with the gear and flaps down and the brakes on, with Gear, Boards and Brakes, the
// rudder slider, and the throttle's stripes above MIL. No flap rocker, no Trim button, and no Advanced trim row in Settings
// while it is the airplane." (that row is always there since 0.0.88, milestone 10's pull request 2, docs/milestones/10.md:
// "the F-35A flies the same bit for bit with it on or off"); "One plume, lit by the afterburner, at the model's exit within an inch. The HUD reads IDLE,
// "RPM nn%", MIL and "AB nn%"." On the numbers of 8R, the page's own buttons and rows, the plume as drawn and offline are the
// browser run's (tests/browser/app.chromium.mjs, parts 11 and 20).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BUILDS, homeOf as pageHomeOf } from '../src/fdm.js';
import { powerText } from '../src/hud.js';
import { buttonsFor, controlsFrom, flapSettings } from '../src/input/pilot.js';
import { F35A } from '../src/sim/aircraft/f35a.js';
import { LIST, RANDOM } from '../src/sim/aircraft/list.js';
import { buildPack } from '../src/sim/files.js';
import { flightRun } from '../src/sim/flight-run.js';
import { parkedFor } from '../src/sim/game.js';
import { WorkerClient, createHandler } from '../src/sim/worker-handler.js';
import { VARIANTS } from '../jsbsim/tests/lib/node.js';
import { readGlb } from '../models/glb.mjs';
import { engineExits } from '../models/measure.mjs';
import { madeUpTimer } from './made-up-timer.js';
import { three } from './three.js';

const THREE = await three();
const { createAircraft } = await import('../src/render/aircraft.js');
const FT = 0.3048, IN = 1 / 12, LENGTH_M = 15.73;   // its model's length (docs/models.md)

test('f35a in the app: last in the picker before Random; its buttons are Gear, Boards and Brakes, with no Flaps button or rocker, and the rudder slider; no Trim button; MIL at 80%; what the page sends it', () => {
  assert.deepEqual([...LIST, RANDOM].map(({ name }) => name), ['B-26B', 'P-51D', 'F-4C', 'KC-135R', 'F-35A', 'Random']);
  assert.deepEqual(buttonsFor(F35A).map(([, name]) => name), ['Gear', 'Boards', 'Brakes']);
  assert.equal(flapSettings(F35A), null, 'no rocker');
  assert.ok(F35A.controls.rudder && !F35A.controls.trim && !F35A.assists, 'the rudder slider; no Trim button, and no copilot, so the Advanced trim switch does nothing in it');
  assert.ok(F35A.mil === 0.8 && F35A.detent === undefined, 'the detent and the stripes at MIL');
  // Parked, and flown as the page flies it: the controls sent have every number a flight takes, half the slider a quarter, the pitch straight and the roll softer.
  const parked = parkedFor(F35A);
  assert.deepEqual([parked.gear, parked.speedbrake, parked.brake, parked.throttle, parked.rudder], [true, false, true, 0, 0]);
  const sent = controlsFrom({ ...parked, throttle: 1, rudder: 0.5 }, { pitch: 0.5, roll: 0.5 }, F35A);
  assert.deepEqual([sent.pitch, sent.roll, sent.rudder, sent.throttle, sent.gear, 'trim' in sent], [0.5, 0.25, 0.25, 1, true, false]);
  assert.deepEqual([[0, 60], [0, 60.3], [0.8, 82], [1, 100], [1.5, 100], [2, 100]].map(([lever, percent]) => powerText(lever, true, { ...F35A.gauge, percent })), ['IDLE', 'RPM 60%', 'RPM 82%', 'MIL', 'AB 50%', 'AB 100%']);
});

test('f35a plume: "One plume, lit by the afterburner, at the model\'s exit within an inch", the exit\'s size, straight aft, a quarter to a third of the jet\'s length at full afterburner', () => {
  const exits = engineExits(readGlb('models/f35a.glb'));
  const shown = createAircraft(F35A);
  shown.ready.catch(() => {});   // in Node there is no page to fetch the model from; the plume does not wait for it
  assert.deepEqual([exits.length, shown.plumes.length, F35A.engines.afterburner.length], [1, 1, 1], 'one exit, one plume, one afterburner');
  const [plume] = shown.plumes, [exit] = exits;
  shown.burner([0], 0);
  assert.equal(plume.shown().lit, false, 'none with no afterburner');
  shown.burner([1], 0);
  shown.updateMatrixWorld(true);
  const [x, y, z] = plume.shown().at, off = Math.hypot(-z / FT - exit.at[0], x / FT - exit.at[1], -y / FT - exit.at[2]);
  const [sheath] = plume.mesh.children, radius = sheath.geometry.parameters.radiusBottom / FT;
  assert.ok(off < IN, `the plume starts ${(off * 12).toFixed(2)} in from the exit's middle`);
  assert.ok(Math.abs(radius - exit.radius) < IN, `${radius.toFixed(3)} ft in radius against the exit's ${exit.radius.toFixed(3)}`);
  const box = new THREE.Box3().setFromObject(sheath), length = box.max.z - box.min.z;
  assert.ok(Math.abs(box.min.z - z) < 0.01 && Math.abs(box.min.x + box.max.x) < 0.02, 'from the exit straight aft');
  assert.ok(length > LENGTH_M / 4 && length < LENGTH_M / 3, `${length.toFixed(2)} m long, ${(length / LENGTH_M).toFixed(2)} of the jet's length`);
  console.log(`  the plume: ${(off * 12).toFixed(2)} in from the model's exit, ${length.toFixed(2)} m long at full afterburner, ${(length / LENGTH_M).toFixed(2)} of the airplane`);
});

for (const variant of VARIANTS) {
  test(`${variant}, f35a and the Advanced trim switch (milestone 10, pull request 2): "the F-35A flies the same bit for bit with it on or off", started with it, and switched in flight`, async () => {
    const inSrc = (path) => new URL(path, new URL('../src/', import.meta.url));
    /** Half a minute through the Worker: full afterburner, off, a climbing turn, MIL, and hands off. `on` at the start; `taps`: the switch is changed every second. */
    const flown = async ({ on, taps }) => {
      const timer = madeUpTimer(), states = [];
      let handle;
      const client = new WorkerClient((message) => void handle(message));
      handle = createHandler((message) => {
        if (message.type === 'state') states.push(message);
        else queueMicrotask(() => client.receive(message));
      }, flightRun(timer));
      const pack = buildPack(new Map(F35A.files.map((path) => [path, readFileSync(fileURLToPath(inSrc(pageHomeOf(F35A) + path)))])));
      await client.request({ type: 'init', moduleUrl: inSrc(BUILDS[variant].module).href, packs: [['/data', pack]] });
      await client.request({ type: 'fly', aircraft: 'f35a', copilotTrim: on });
      const pilot = { ...parkedFor(F35A), brake: false };
      timer.fire();
      for (let second = 0; second < 30; second++) {
        pilot.throttle = second < 20 ? 1 : 0.8;
        const tilt = second < 8 ? { pitch: 0, roll: 0 } : second < 14 ? { pitch: 0.6, roll: 0 } : second < 20 ? { pitch: 0.3, roll: 0.5 } : { pitch: 0, roll: 0 };
        await client.request({ type: 'controls', controls: controlsFrom(pilot, tilt, F35A) });
        if (taps) {
          const { copilotTrim, trim } = await client.request({ type: 'copilot-trim', on: second % 2 === 0 });
          assert.deepEqual([copilotTrim, trim], [false, null], 'it answers that it has none');
        }
        timer.run(1000);
      }
      await client.request({ type: 'end' });
      return states;
    };
    const off = await flown({ on: false }), bits = (states) => states.map(({ state }) => Buffer.from(state.buffer).toString('hex'));
    const wheels = off.at(-1).state.slice(34, 37);
    assert.ok(off.length > 1000 && off.at(-1).ended === null && wheels.every((down) => down === 0), 'it flew, and is in the air');
    for (const how of [{ on: true }, { on: false, taps: true }, { on: true, taps: true }]) assert.deepEqual(bits(await flown(how)), bits(off), `the same, ${JSON.stringify(how)}`);
  });

  test(`${variant}, f35a in the app: parked on its three wheels as its model stands (1.05 degrees nose up since 0.0.86, on the owner's model's wheels; level to 0.0.85), the gear and flaps down; its engine's thrust, afterburner and RPM beside the state, through the Worker, as the page gets them; the HUD from IDLE to "RPM nn%", MIL and "AB 100%", and back`, async () => {
    const inSrc = (path) => new URL(path, new URL('../src/', import.meta.url));
    const timer = madeUpTimer(), states = [];
    let handle;
    const client = new WorkerClient((message) => void handle(message));
    handle = createHandler((message) => {
      if (message.type === 'state') states.push(message);
      else queueMicrotask(() => client.receive(message));
    }, flightRun(timer));
    const pack = buildPack(new Map(F35A.files.map((path) => [path, readFileSync(fileURLToPath(inSrc(pageHomeOf(F35A) + path)))])));
    await client.request({ type: 'init', moduleUrl: inSrc(BUILDS[variant].module).href, packs: [['/data', pack]] });
    // As the page asks: with the Advanced trim switch on, left on from another airplane. It has no copilot, so it flies none, then or when told in flight.
    const started = await client.request({ type: 'fly', aircraft: 'f35a', copilotTrim: true });
    assert.deepEqual([started.copilotTrim, started.trim], [false, null], 'the switch on: no Advanced Trim');
    assert.equal((await client.request({ type: 'copilot-trim', on: true })).copilotTrim, false);
    const at = (name) => started.stateNames.indexOf(name), of = (s, name) => s.state[at(name)];
    assert.equal(started.stateNames.length, 34 + F35A.contacts.length, 'the state is milestone 1\'s 34 numbers and the contact points: nothing added to it');
    assert.deepEqual(started.stateNames.slice(34).map((name) => of(started, name)), [1, 1, 1, ...F35A.contacts.slice(3).map(() => 0)], 'parked on its three wheels and nothing else');
    const pitchDeg = of(started, 'attitude/theta-rad') * 180 / Math.PI;
    assert.ok(Math.abs(pitchDeg - F35A.standingPitchDeg) < 0.1 && Math.abs(of(started, 'position/h-agl-ft') - F35A.standingFt) < 0.05, `standing as its settings say: ${pitchDeg.toFixed(2)} degrees, its centre of gravity ${of(started, 'position/h-agl-ft').toFixed(3)} ft up`);
    assert.deepEqual([of(started, 'gear/gear-pos-norm'), of(started, 'fcs/flap-pos-norm'), of(started, 'fcs/speedbrake-pos-norm')], [1, 1, 0], 'gear and flaps down, the Boards in');
    assert.ok(started.propellerRpm === null && started.parts === null, 'no propeller; no moving part that is not in the state');
    assert.ok(started.engines.thrust.length === 1 && started.engines.thrust[0] === of(started, 'propulsion/engine[0]/thrust-lbs') && started.engines.afterburner[0] === 0, 'its engine beside the state, the afterburner out');

    // Every state the Worker sends over `ms`, with the page's own controls: as `pilot` has them, the Brakes on.
    const pilot = { ...parkedFor(F35A) };
    const hud = (s) => powerText(of(s, 'fcs/throttle-pos-norm'), F35A.jet === true, { ...F35A.gauge, percent: s.gauge });
    const run = async (throttle, ms) => {
      const from = states.length;
      pilot.throttle = throttle;
      await client.request({ type: 'controls', controls: controlsFrom(pilot, { pitch: 0, roll: 0 }, F35A) });
      timer.fire();
      timer.run(ms);
      return states.slice(from);
    };
    assert.ok(started.gauge === F35A.gauge.idle && hud(started) === 'IDLE', `parked, idle: RPM ${started.gauge}, ${hud(started)}`);
    const says = (s) => {   // the per cent, IDLE and MIL only within a twentieth of a per cent of the gauge's own, AB with the afterburner lit (over half a per cent, src/hud.js: below that it rounds to none)
      const { idle, mil } = F35A.gauge;
      return of(s, 'fcs/throttle-pos-norm') > 1.005 ? /^AB \d+%$/ : s.gauge - idle < 0.05 ? /^IDLE$/ : mil - s.gauge < 0.05 ? /^MIL$/ : new RegExp(`^RPM ${Math.round(s.gauge)}%$`);
    };
    const up = await run(F35A.mil, 9000), burner = await run(1, 7000), out = await run(F35A.mil, 7000), down = await run(0, 15000);
    for (const [name, all] of Object.entries({ up, burner, out, down })) for (const s of all) assert.match(hud(s), says(s), `${name}: RPM ${s.gauge}, afterburner ${s.engines.afterburner[0]}`);
    const reads = (all) => all.map(hud).filter((text, k, list) => k === 0 || text !== list[k - 1]);
    assert.ok(reads(up).some((text) => text.startsWith('RPM ')) && hud(up.at(-1)) === 'MIL' && up.every((s) => s.engines.afterburner[0] === 0), `idle to MIL: ${reads(up).slice(0, 3).join(', ')} ... ${hud(up.at(-1))}, no afterburner`);
    assert.ok(hud(burner.at(-1)) === 'AB 100%' && burner.at(-1).engines.afterburner[0] === 1, `full: ${hud(burner.at(-1))}`);
    assert.ok(hud(out.at(-1)) === 'MIL' && out.at(-1).engines.afterburner[0] === 0, `back to MIL: ${hud(out.at(-1))}`);
    assert.ok(hud(down.at(-1)) === 'IDLE' && reads(down).includes('RPM 80%'), `and to idle: ${hud(down.at(-1))}`);
    assert.ok(down.at(-1).ended === null, 'the flight goes on');
    console.log(`  ${variant}: parked ${pitchDeg.toFixed(2)} degrees on three wheels, gear and flaps down; the HUD ${hud(started)}, ${reads(up).slice(0, 2).join(', ')} ... ${hud(up.at(-1))}, ${hud(burner.at(-1))}, ${hud(out.at(-1))}, ${hud(down.at(-1))}; ${burner.at(-1).engines.thrust[0].toFixed(0)} lb in full afterburner`);
    await client.request({ type: 'end' });
  });
}
