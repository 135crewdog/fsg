// One Worker flies every airplane of the list in turn, given all their files as the page gives them (src/fdm.js,
// filesFor), so the app changes airplanes without a reload. New in FSG, milestone 7.1, pull request 3
// (docs/milestones/7.1.md). Through the Worker's handler on a made-up clock, over Hawaii from the disk, as
// tests/worker-hawaii.test.js is. The plan's lines, written before it was built, in both builds: "one Worker, given the
// four airplanes' files as the page gives them, flies the four in turn five times over; each airplane then flies 5 s at
// full throttle the same bit for bit as in a Worker given it alone; the heap in use after the twentieth flight is no more
// than 1% above that after the fourth."
// Since 0.0.69 (milestone 8, pull request 6) there are five, the F-35A the fifth: the same line, the heap after the last of the
// twenty-five flights against that after the fifth.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BUILDS, filesFor } from '../src/fdm.js';
import { LIST } from '../src/sim/aircraft/list.js';
import { buildPack } from '../src/sim/files.js';
import { flightRun } from '../src/sim/flight-run.js';
import { WorkerClient, createHandler } from '../src/sim/worker-handler.js';
import { homeEnd, runwayStart } from '../src/sim/world.js';
import { madeUpTimer } from './made-up-timer.js';
import { hawaii, index } from './tiles.js';

const inSrc = (path) => new URL(path, new URL('../src/', import.meta.url));
const home = homeEnd(index), { north, east, headingDeg } = runwayStart(home.way, home.from);

/** A Worker's handler with these files and no others. `heap()` is the bytes in use in its JSBSim's memory. */
async function workerWith(build, files) {
  const timer = madeUpTimer(), states = [], run = flightRun({ ...timer, terrain: () => hawaii() });
  let handle;
  const client = new WorkerClient((message) => void handle(message));
  handle = createHandler((message) => {
    if (message.type === 'state') states.push(message);
    else queueMicrotask(() => client.receive(message));
  }, (req, held) => (req.type === 'heap' ? { bytes: held.module().heapInUse() } : run(req, held)));
  const pack = buildPack(new Map([...files].map(([path, from]) => [path, readFileSync(fileURLToPath(inSrc(from)))])));
  const request = (body) => client.request(body);
  await request({ type: 'init', moduleUrl: inSrc(BUILDS[build].module).href, packs: [['/data', pack]] });
  return {
    fly: (aircraft) => request({ type: 'fly', aircraft: aircraft.model, start: { north, east, headingDeg }, held: true }),
    heap: () => request({ type: 'heap' }).then(({ bytes }) => bytes),
    /** The flight there is, let go for 5 s at full throttle, brakes off: every state it posts. */
    async fiveSeconds() {
      states.length = 0;
      await request({ type: 'controls', controls: { throttle: 1, brake: false } });
      await request({ type: 'hold', on: false });
      timer.fire();   // the first firing starts the loop's clock
      timer.run(5000);
      await request({ type: 'hold', on: true });
      return states.slice();
    },
  };
}

test('the page gives the Worker every listed airplane\'s files, each once', () => {
  const files = filesFor();
  for (const { aircraft } of LIST) for (const path of aircraft.files) assert.ok(files.has(path), `${aircraft.model}: ${path}`);
  assert.deepEqual([...files.keys()].sort(), [...new Set(LIST.flatMap(({ aircraft }) => aircraft.files))].sort());
});

for (const build of Object.keys(BUILDS)) {
  test(`${BUILDS[build].name}: one Worker flies the five in turn five times over, its memory flat, and each then flies the same bit for bit as in a Worker given it alone`, async () => {
    const all = await workerWith(build, filesFor()), heaps = [];
    for (let k = 0; k < 5; k++) for (const { aircraft } of LIST) {
      const reply = await all.fly(aircraft);
      assert.equal(reply.aircraft, aircraft.model);
      heaps.push(await all.heap());
    }
    assert.equal(heaps.length, 25);
    assert.ok(heaps[24] <= heaps[4] * 1.01, `the heap in use: ${heaps[4]} bytes after the fifth flight, ${heaps[24]} after the twenty-fifth`);
    console.log(`  ${BUILDS[build].name}: the heap in use, ${heaps[4].toLocaleString('en-US')} bytes after the fifth flight and ${heaps[24].toLocaleString('en-US')} after the twenty-fifth`);
    for (const { aircraft, name } of LIST) {
      const alone = await workerWith(build, filesFor([aircraft]));
      const parked = [await all.fly(aircraft), await alone.fly(aircraft)];
      assert.deepEqual(parked[0].state, parked[1].state, `${name}: parked`);
      const flown = [await all.fiveSeconds(), await alone.fiveSeconds()];
      assert.equal(flown[0].at(-1).totalSteps, 600, `${name}: 5 s`);
      assert.equal(flown[0].length, flown[1].length);
      const at = parked[0].stateNames.indexOf('velocities/vg-fps');
      assert.ok(flown[0].at(-1).state[at] > 20, `${name}: rolling`);
      const bits = ({ state }) => Buffer.from(state.buffer).toString('hex');
      flown[0].forEach((message, k) => {
        assert.equal(bits(message), bits(flown[1][k]), `${name}: state ${k + 1}`);
        for (const beside of ['propellerRpm', 'engines', 'gauge', 'parts']) assert.deepEqual(message[beside], flown[1][k][beside], `${name}: ${beside}`);
      });
    }
  });
}
