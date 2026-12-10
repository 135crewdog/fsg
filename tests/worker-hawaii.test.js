// The Worker flies Hawaii, headless. Milestone 4, pull request 4 (docs/milestones/4.md): "fly" takes a start
// and waits for the ground there, the flight keeps the tiles round the airplane, and the tiles come from a
// store handed in (src/sim/flight-run.js, src/sim/game.js, src/sim/hawaii.js). The "done" lines were written
// in the plan before any of this was built; each test that holds one is named for it and asserts what the
// line says. Through the Worker's handler on a made-up clock, as tests/worker-flight.test.js is: the real
// Worker and the real store are the browser's and the phone's (pull requests 5 and 6).
//
// How each line is read, where the plan's words leave a choice (written before these tests were first run,
// after two throwaway flights of the second line):
//   "asked to start where the ground has not loaded"   "fly" with a start on Bradshaw's 09, the tiles there
//                     held back: no reply, no flight and no clock for as long as they are.
//   "handed over one second of flight time after it is first asked for"   the read of a tile's bytes is
//                     answered when the flight's own time has gone on that long; the tile is decoded there
//                     and then, before the next step. The tiles round the start are there before the flight
//                     is, as every flight's are.
//   "the flight never waits"   after no step of the flight is `waiting` true, and no step is run outside its patch.
//   "down the length of the Big Island"   from off Upolu Point to off South Point, 158 km on a heading of
//                     173, the throttle at the top of the afterburner all the way, from 500 knots.
//   "at Mach 2 at 40,000 ft across Maui for 2 minutes"   eastbound from over Lanai along the island's
//                     middle, the throttle holding Mach 2 or a little over.
//   "the longest delay at which each still never waits"   in whole seconds, up to 10.
//   "a made-up fetch and Cache"   a fetch that answers from the disk and a Cache that holds what is put in
//                     it under the very text of its key, and finds nothing under any other.
//   "states carry on across tiles"   the owner's takeoff from Kahului's 02 and 45 s of it, sent as control
//                     messages 60 times a second.
//   "the crash override, a hold and a second fly sent while a fly waits"   the second "fly" asks for the sea
//                     beside 8R, crash override off and held; then the override is switched on and the hold
//                     let go, all before the ground is there. The flight that is made stands on the sea
//                     (the override), its clock running (the hold), where the second "fly" asked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BUILDS } from '../src/fdm.js';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { buildPack } from '../src/sim/files.js';
import { flightRun } from '../src/sim/flight-run.js';
import { DT, Flight } from '../src/sim/game.js';
import { APP_BASE, hawaiiSource, sheetKey, storeReader } from '../src/sim/hawaii.js';
import { WorkerClient, createHandler } from '../src/sim/worker-handler.js';
import { FT, earthHeadingDeg, runwayStart, toWorld } from '../src/sim/world.js';
import { bytesOf, moduleWith } from './checkride/files.js';
import { bankTo, clamp, levelPilot, seen } from './checkride/simple-pilot.js';
import { madeUpTimer } from './made-up-timer.js';
import { dir, hawaii, index, read } from './tiles.js';

const DEG = 180 / Math.PI, KT = 1.6878, SIDE = index.tile * index.post;
const feet = (x) => Math.round(x).toLocaleString('en-US');
/** One turn of Node's own loop: what a tile needs to be read and decoded. */
const tick = () => new Promise((resolve) => setImmediate(resolve));
const ticks = async (n) => { for (let k = 0; k < n; k++) await tick(); };
const end = (airport, ident) => {
  const way = index.runways.find((w) => w.airport === airport && w.ends.some((e) => e.ident === ident));
  return runwayStart(way, way.ends.findIndex((e) => e.ident === ident));
};
/** A start as the page sends it. */
const startOf = ({ north, east, headingDeg }) => ({ north, east, headingDeg });
const tileOf = ({ north, east }) => `${Math.floor(north / SIDE)}/${Math.floor(east / SIDE)}`;

// ---- the store ----

/** The app's folder as the phone has it: any address will do, as long as the download and the reader are given the same. */
const BASE = 'https://example.org/fsg/';

/** A made-up fetch: a sheet's address answered from the disk. */
const madeUpFetch = async (address) => {
  const url = new URL(address), folder = `${BASE}terrain/hawaii/`, name = decodeURIComponent(`${url.origin}${url.pathname}`.slice(folder.length));
  if (!url.href.startsWith(folder) || !index.sheets[name]) return new Response(null, { status: 404 });
  return new Response(readFileSync(dir + name));
};
/**
 * A made-up Cache: what is put in it is found under the very text of its key and under no other. `hold()`
 * holds every answer back until the function it returns is called. `asked` counts what it was asked for.
 */
function madeUpCache() {
  const kept = new Map();
  let gate = null;
  return {
    asked: 0,
    async put(key, response) { kept.set(String(key), await response.blob()); },
    async match(key) {
      this.asked++;
      if (gate) await gate;
      const blob = kept.get(String(key));
      return blob ? new Response(blob) : undefined;
    },
    delete: (key) => kept.delete(String(key)),
    hold() { let open; gate = new Promise((resolve) => { open = resolve; }); return () => { gate = null; open(); }; },
    get size() { return kept.size; },
  };
}
/** The download, made up: every sheet fetched from its key and put in the store under it. */
async function downloaded(base = BASE) {
  const store = madeUpCache();
  for (const name of Object.keys(index.sheets)) {
    const key = sheetKey(index, name, base), response = await madeUpFetch(key);
    assert.ok(response.ok, `${key} is fetched`);
    await store.put(key, response);
  }
  return store;
}
const store = await downloaded();

test('"the store is found": a store filled by the download\'s own key is read by the Worker\'s reader: every sheet found, by the one key', async () => {
  assert.equal(store.size, 157, 'every sheet is in the store, each under a key of its own');
  const reader = storeReader(store, index, { base: BASE }), first = new Map();
  for (const [, , , name, offset, length] of index.tiles) if (!first.has(name)) first.set(name, [offset, length]);
  assert.equal(first.size, 157, 'every sheet holds a tile');
  let bytes = 0;
  for (const [name, [offset, length]] of first) {
    const got = await reader(name, offset, length);
    assert.ok(Buffer.from(got.buffer, got.byteOffset, got.byteLength).equals(Buffer.from(read(name, offset, length))), `${name}: the bytes on the disk`);
    bytes += got.length;
  }
  // The key: the app's folder, the sheet's place under it, and the start of its SHA-256.
  const [name, sheet] = Object.entries(index.sheets)[0];
  assert.equal(sheetKey(index, name, BASE), `${BASE}terrain/hawaii/${name}?v=${sheet.sha256}`);
  assert.equal(sheetKey(index, name), new URL(`../terrain/hawaii/${name}?v=${sheet.sha256}`, import.meta.url).href, 'with no folder given, the app\'s own, worked out from the reader\'s file');
  assert.equal(APP_BASE, new URL('../', import.meta.url).href);
  assert.throws(() => sheetKey(index, 'no-such-sheet', BASE), /no sheet no-such-sheet/);
  // A store filled under another folder's keys, or one a sheet has gone from, is not found: the error names the sheet.
  await assert.rejects(storeReader(store, index, { base: 'https://example.org/wings/' })(name, 0, 10), new RegExp(`sheet ${name} is not in the store`));
  const short = await downloaded();
  short.delete(sheetKey(index, name, BASE));
  await assert.rejects(storeReader(short, index, { base: BASE })(name, 0, 10), new RegExp(`sheet ${name} is not in the store`));
  // A sheet is asked for once, however many of its tiles are read.
  const once = madeUpCache();
  await once.put(sheetKey(index, name, BASE), await madeUpFetch(sheetKey(index, name, BASE)));
  const again = storeReader(once, index, { base: BASE });
  for (const [, , , sheetName, offset, length] of index.tiles) if (sheetName === name) await again(name, offset, length);
  assert.equal(once.asked, 1, 'one look in the store for a sheet\'s tiles');
  console.log(`  ${first.size} sheets put in a made-up store by the one key and found by it: a tile read from each, ${feet(bytes)} bytes, the same as the disk's`);
});

// ---- the Worker's handler ----

/**
 * A Worker's handler with the game in it, in this thread, on a made-up clock, the F-4C's files given to it and
 * Hawaii handed in: `source`, a terrain source, or none. `states` collects what it posts unasked.
 */
async function workerWith(build, source) {
  const timer = madeUpTimer(), states = [];
  let handle;
  const client = new WorkerClient((message) => void handle(message));
  const env = { now: timer.now, every: timer.every, cancel: timer.cancel, ...(source ? { terrain: () => source } : null) };
  handle = createHandler((message) => {
    if (message.type === 'state') states.push(message);
    else queueMicrotask(() => client.receive(message));
  }, flightRun(env, { f4c: F4C }));
  await client.request({ type: 'init', moduleUrl: new URL(BUILDS[build].module, new URL('../src/', import.meta.url)).href, packs: [['/data', buildPack(new Map(F4C.files.map((file) => [file, bytesOf(F4C, file)])))]] });
  return { timer, states, request: (body) => client.request(body) };
}
/** Hawaii read from a made-up store that has it all, and the store. */
const fromStore = async () => { const kept = store; return { kept, source: hawaiiSource(index, storeReader(kept, index, { base: BASE })) }; };
/** Whether a request has been answered yet, either way. */
const watch = (promise) => { const seenIt = { settled: false }; promise.then(() => { seenIt.settled = true; }, () => { seenIt.settled = true; }); return seenIt; };

/** What a state says, by name. */
const reader = (stateNames) => {
  const at = (name) => stateNames.indexOf(name);
  const wheels = stateNames.map((name, i) => (/^gear\/unit\[\d+\]\/WOW$/.test(name) ? i : -1)).filter((i) => i >= 0);
  const points = stateNames.map((name, i) => (/\/WOW$/.test(name) ? i : -1)).filter((i) => i >= 0);
  return (state) => {
    const { north, east } = toWorld(state[at('position/lat-geod-rad')], state[at('position/long-gc-rad')]);
    return {
      north, east, knots: state[at('velocities/vc-kts')], groundKt: state[at('velocities/vg-fps')] / KT, heightFt: state[at('position/h-sl-ft')], aboveGround: state[at('position/h-agl-ft')],
      pitch: state[at('attitude/theta-rad')] * DEG, pitchRate: state[at('velocities/q-rad_sec')] * DEG, heading: state[at('attitude/psi-rad')] * DEG,
      wheels: wheels.filter((i) => state[i] === 1).length, touching: points.filter((i) => state[i] === 1).length, time: state[at('simulation/sim-time-sec')],
    };
  };
};
/** Parked at a start: on its three wheels and nothing else, standing still, where and how it was asked, on that ground. */
function assertParked(r, at, groundFt, name) {
  assert.ok(r.wheels === 3 && r.touching === 3, `${name}: on its three wheels and nothing else`);
  assert.ok(r.groundKt < 0.1, `${name}: ${r.groundKt} knots`);
  assert.ok(Math.hypot(r.north - at.north, r.east - at.east) < FT, `${name}: within a foot of the start`);
  assert.ok(Math.abs(((r.heading - at.headingDeg + 540) % 360) - 180) <= 0.01, `${name}: heading ${r.heading} against ${at.headingDeg}`);
  assert.ok(Math.abs(r.aboveGround - F4C.standingFt) <= 0.05 && Math.abs(r.heightFt - groundFt - F4C.standingFt) <= 0.05, `${name}: its centre of gravity ${r.heightFt - groundFt} ft above the ground there (it stands at ${F4C.standingFt})`);
}

test('"a flight starts only on ground that has loaded": asked to start where the ground has not loaded, it starts only when it has', async () => {
  const { kept, source } = await fromStore(), { timer, states, request } = await workerWith('weh', source);
  const at = end('PHSF', '09'), open = kept.hold();
  const asked = request({ type: 'fly', aircraft: 'f4c', start: startOf(at) }), reply = watch(asked);
  await ticks(200);
  assert.ok(!reply.settled, 'no reply while the ground is held back');
  assert.ok(source.held === 0 && source.loading > 0, 'the tiles round the start are asked for, and none is there');
  assert.equal(timer.running, false, 'no clock');
  for (let k = 0; k < 250; k++) timer.fire();
  assert.equal(states.length, 0, 'no state: there is no flight');
  await assert.rejects(request({ type: 'end' }).then(() => request({ type: 'controls', controls: {} })), /send fly first/, 'no flight was made');
  await assert.rejects(asked, /ended before its ground had loaded/, 'and a "fly" given up is refused');

  const second = request({ type: 'fly', aircraft: 'f4c', start: startOf(at) }), again = watch(second);
  await ticks(200);
  assert.ok(!again.settled && source.held === 0);
  open();   // the ground arrives
  const started = await second, r = reader(started.stateNames)(started.state);
  assert.ok(source.held > 0 && source.loading === 0, 'every tile round the start was decoded first');
  assertParked(r, at, at.heightFt, 'Bradshaw 09');
  assert.deepEqual(started.start, { ...startOf(at), groundFt: started.start.groundFt });
  assert.ok(Math.abs(started.start.groundFt - at.heightFt) < 0.01, `the reply gives the runway's height: ${started.start.groundFt} ft against ${at.heightFt}`);
  assert.equal(timer.running, true, 'and its clock runs');
  console.log(`  Bradshaw 09: no reply, no flight and no clock while its ${source.held} tiles were held back; then parked there, the runway ${feet(started.start.groundFt)} ft up`);
  await request({ type: 'end' });
});

for (const build of Object.keys(BUILDS)) {
  const name = BUILDS[build].name;

  test(`${name}, "through the Worker's handler": "fly" with a start on Kahului's 02 replies only once the ground is there, parked there; states carry on across tiles; ending disposes of it`, async () => {
    const { kept, source } = await fromStore(), worker = await workerWith(build, source), { timer, states, request } = worker;
    const at = end('PHOG', '02'), open = kept.hold();
    const asked = request({ type: 'fly', aircraft: 'f4c', start: startOf(at) }), reply = watch(asked);
    await ticks(200);
    assert.ok(!reply.settled && source.held === 0 && !timer.running, 'no reply, no ground and no clock yet');
    open();
    const started = await asked, see = reader(started.stateNames);
    assertParked(see(started.state), at, at.heightFt, 'Kahului 02');
    assert.ok(Math.abs(started.start.groundFt - at.heightFt) < 0.01 && started.flight === 1);

    // The owner's takeoff, sent as control messages 60 times a second, and on for 45 s.
    timer.fire();   // the first firing starts the loop's clock
    const t0 = timer.ms, tiles = new Set([tileOf(at)]);
    let sent = 0, last = see(started.state), liftoff = null;
    while (timer.ms - t0 < 45000) {
      if (timer.ms - t0 >= (sent * 1000) / 60) {
        sent++;
        if (states.length) last = see(states.at(-1).state);
        await request({ type: 'controls', controls: { throttle: 1, brake: false, pitch: last.wheels ? (last.knots > 80 ? 1 : 0) : clamp(0.08 * (10 - last.pitch) - 0.03 * last.pitchRate, -1, 1) } });
      }
      while (source.loading) await tick();   // the disk answers at once
      const before = states.length;
      timer.fire();
      if (states.length > before) {
        const now = see(states.at(-1).state);
        tiles.add(tileOf(now));
        if (liftoff === null && now.wheels === 0) liftoff = now;
      }
    }
    const final = see(states.at(-1).state), whole = Math.floor((120 * (timer.ms - t0)) / 1000 + 1e-9);
    let total = 0;
    states.forEach((state, i) => {
      total += state.steps;
      assert.equal(state.n, i + 1);
      assert.equal(state.totalSteps, total);
      assert.equal(state.flight, 1);
      assert.ok(state.state.every(Number.isFinite) && state.ended === null && state.droppedSeconds === 0);
      assert.ok(state.waiting === false && state.waitedSeconds === 0 && state.groundError === null, 'it never waits for ground');
    });
    assert.equal(total, whole, 'the whole steps in the time');
    assert.ok(liftoff && liftoff.knots > 150 && liftoff.knots < 190, `off at ${liftoff?.knots} knots`);
    assert.ok(final.aboveGround > 1000 && final.knots > 250, 'flying, well up');
    assert.ok(tiles.size >= 3, `across ${tiles.size} tiles`);
    assert.ok(source.mostHeld <= 64);
    console.log(`  ${name}: parked on Kahului 02 once its ground was there; off at ${liftoff.knots.toFixed(0)} kt, and 45 s on ${feet(final.aboveGround)} ft up at ${final.knots.toFixed(0)} kt, ${(Math.hypot(final.north - at.north, final.east - at.east) / 1000).toFixed(1)} km away: ${states.length} states, ${total} steps, across ${tiles.size} tiles (${source.decodes} decoded), 0 s waited`);

    const ended = await request({ type: 'end' });
    assert.equal(ended.steps, total);
    assert.equal(ended.states, states.length);
    assert.equal(timer.running, false, 'ending the flight stops the clock');
    await assert.rejects(request({ type: 'controls', controls: { throttle: 1 } }), /send fly first/);
    await assert.rejects(request({ type: 'hold', on: true }), /send fly first/);
    await assert.rejects(request({ type: 'override', on: true }), /send fly first/);
    const n = states.length;
    for (let k = 0; k < 250; k++) timer.fire();
    assert.equal(states.length, n, 'and nothing more is posted');
  });

  test(`${name}, "through the Worker's handler": the crash override, a hold and a second "fly" sent while a "fly" waits all take effect on the flight that is made`, async () => {
    const { kept, source } = await fromStore(), { timer, states, request } = await workerWith(build, source);
    const kahului = end('PHOG', '02'), sea = { north: -500, east: 1500, headingDeg: 90 }, open = kept.hold();
    const first = request({ type: 'fly', aircraft: 'f4c', start: startOf(kahului) }), one = watch(first);
    await ticks(100);
    const second = request({ type: 'fly', aircraft: 'f4c', start: sea, crashOverride: false, held: true }), two = watch(second);
    await ticks(100);
    await request({ type: 'override', on: true });
    await request({ type: 'hold', on: false });
    await request({ type: 'controls', controls: { speedbrake: true } });
    await ticks(100);
    assert.ok(!one.settled && !two.settled && !timer.running && states.length === 0, 'both wait, and nothing has started');
    open();
    const [a, b] = [await first, await second], see = reader(b.stateNames);
    assert.ok(a.flight === 1 && b.flight === 1, 'one flight is made, and both are answered with it');
    assert.deepEqual(a.start, b.start);
    assert.deepEqual(b.start, { ...sea, groundFt: 0 }, 'where the second "fly" asked: on the sea beside 8R');
    assertParked(see(b.state), sea, 0, 'the sea beside 8R');
    assert.equal(timer.running, true, 'the hold let go while it waited: its clock runs');
    timer.fire();
    timer.run(2000);
    assert.equal(states.at(-1).totalSteps, 240);
    assert.equal(states.at(-1).ended, null, 'the override switched on while it waited: the sea holds it');
    assert.ok(states.at(-1).state[b.stateNames.indexOf('fcs/speedbrake-pos-norm')] > 0.9, 'the controls sent while it waited: the speedbrakes are out');
    assertParked(see(states.at(-1).state), sea, 0, 'two seconds on');
    // That place is water: with the override off the flight ends there at once.
    await request({ type: 'override', on: false });
    timer.run(100);
    assert.equal(states.at(-1).ended?.reason, 'water');
    assert.equal(timer.running, false);

    // The other way: a hold sent while a "fly" waits makes a held flight.
    const shut = kept.hold(), hilo = end('PHTO', '08');
    const third = request({ type: 'fly', aircraft: 'f4c', start: startOf(hilo) }), three = watch(third);
    await ticks(100);
    await request({ type: 'hold', on: true });
    assert.ok(!three.settled);
    shut();
    const c = await third, n = states.length;
    assert.equal(c.flight, 2);
    assertParked(reader(c.stateNames)(c.state), hilo, hilo.heightFt, 'Hilo 08');
    assert.equal(timer.running, false, 'held: no clock');
    for (let k = 0; k < 250; k++) timer.fire();
    assert.equal(states.length, n);
    await request({ type: 'hold', on: false });
    timer.fire();
    timer.run(1000);
    assert.ok(states.at(-1).flight === 2 && states.at(-1).totalSteps === 120 && states.at(-1).ended === null, 'let go, it runs: the crash override is on again, as a new flight\'s is');
    await request({ type: 'end' });
    console.log(`  ${name}: of two "fly"s waiting the second was made, on the sea beside 8R, held up by the override and running; then Hilo 08, held`);
  });

  // Milestone 5, feel round 1 (docs/milestones/5.md, line 11): the Advanced trim switch is one more thing kept for a flight that waits.
  test(`${name}, "through the Worker": the Advanced trim switch "sent while a flight waits for its ground, the flight is made with it"`, async () => {
    const { kept, source } = await fromStore(), { timer, states, request } = await workerWith(build, source);
    const kahului = end('PHOG', '02'), open = kept.hold();
    const first = request({ type: 'fly', aircraft: 'f4c', start: startOf(kahului) }), one = watch(first);
    await ticks(100);
    const told = await request({ type: 'copilot-trim', on: true });
    assert.ok(!one.settled && !('copilotTrim' in told) && !('trim' in told), 'while it waits the switch is answered with nothing: the flight\'s own start will say');
    open();
    const made = await first;
    assert.ok(made.copilotTrim === true && made.trim && made.trim.has === false && Math.abs(made.trim.knots - 200) <= 5, `the flight is made on Advanced Trim, in takeoff trim: ${JSON.stringify(made.trim)}`);
    timer.fire();
    timer.run(500);
    assert.ok(states.at(-1).trim && states.at(-1).ended === null, 'and its states say what the copilot says');
    // Asked for it, and switched off while it waits: made without.
    const shut = kept.hold(), hilo = end('PHTO', '08');
    const second = request({ type: 'fly', aircraft: 'f4c', start: startOf(hilo), copilotTrim: true });
    await ticks(100);
    await request({ type: 'copilot-trim', on: false });
    shut();
    const next = await second;
    assert.ok(next.flight === 2 && next.copilotTrim === false && next.trim === null, 'switched off while it waited: made on Simple Trim');
    await request({ type: 'end' });
    console.log(`  ${name}: the Advanced trim switch sent while a "fly" waited for Kahului's ground: the flight was made with it, the phone level holding ${made.trim.knots.toFixed(1)} kt; and switched off while one asked for it waited for Hilo's, made without`);
  });
}

test('what the handler refuses, and the flat test field as before', async () => {
  // No Hawaii handed in: a start is refused, and a "fly" with none is parked on the test field.
  const bare = await workerWith('weh', null);
  await assert.rejects(bare.request({ type: 'fly', aircraft: 'f4c', start: startOf(end('PHNL', '08R')) }), /no ground but the test field/);
  const flat = await bare.request({ type: 'fly', aircraft: 'f4c', held: true });
  assert.deepEqual(flat.start, { north: 0, east: 0, headingDeg: 90, groundFt: 0 });
  assertParked(reader(flat.stateNames)(flat.state), flat.start, 0, 'the test field');
  await bare.request({ type: 'end' });
  // A store a sheet has gone from: "fly" is refused, and says which sheet.
  const short = await downloaded(), at = end('PHNL', '08R');
  const [, , , gone] = index.tiles.find(([level, i, j]) => level === 0 && `${i}/${j}` === tileOf(at));
  short.delete(sheetKey(index, gone, BASE));
  const { request, timer } = await workerWith('weh', hawaiiSource(index, storeReader(short, index, { base: BASE })));
  await assert.rejects(request({ type: 'fly', aircraft: 'f4c', start: startOf(at) }), new RegExp(`sheet ${gone} is not in the store`));
  await assert.rejects(request({ type: 'fly', aircraft: 'f16', start: startOf(at) }), /unknown aircraft: f16/);
  // Hawaii itself still being opened (the store, the index): "end" is answered at once and the "fly" refused, not left
  // unanswered; a second "fly" in that time takes the first's place; and when Hawaii opens the flight is made.
  let opened;
  const slow = await workerWith('weh', new Promise((resolve) => { opened = resolve; }));
  const early = slow.request({ type: 'fly', aircraft: 'f4c', start: startOf(at) });
  await ticks(20);
  await slow.request({ type: 'end' });
  await assert.rejects(early, /ended before its ground had loaded/);
  const one = slow.request({ type: 'fly', aircraft: 'f4c', start: startOf(end('PHOG', '02')) }), two = slow.request({ type: 'fly', aircraft: 'f4c', start: startOf(at), held: true });
  await ticks(20);
  opened(hawaii());
  const [a, b] = [await one, await two];
  assert.ok(a.flight === 1 && b.flight === 1 && slow.timer.running === false, 'one flight, the second\'s, held');
  assertParked(reader(b.stateNames)(b.state), at, at.heightFt, '8R');
  await slow.request({ type: 'end' });
  await assert.rejects(request({ type: 'controls', controls: {} }), /send fly first/);
  assert.equal(timer.running, false);
});

test('"ground": the height of 8R\'s threshold as the Worker reads it from the store, the debug overlay\'s proof (pull request 5)', async () => {
  const { source } = await fromStore();
  const { request, timer } = await workerWith('weh', source);
  const { groundFt } = await request({ type: 'ground', north: 0, east: 0 });
  assert.ok(Math.abs(groundFt - index.start.height / FT) < 1e-9, `${groundFt} ft against the index's ${index.start.height / FT}`);
  assert.ok(Math.abs(groundFt - 10.7) <= 0.1, 'within 0.1 ft of 10.7');
  assert.equal(timer.running, false, 'and no flight, no clock');
  const bare = await workerWith('weh', null);
  await assert.rejects(bare.request({ type: 'ground', north: 0, east: 0 }), /no ground but the test field/);
  console.log(`  8R's threshold: ${groundFt.toFixed(3)} ft, read from the store`);
});

// ---- the ground keeps up ----

const module = await moduleWith(F4C, 'weh');

/**
 * A flight from `from` to `to` (metres north and east) at a height, started level and steady at `knots`, its
 * throttle `power(r, trimmed)` (trimmed: the throttle that held the start), over a Hawaii whose every tile is handed over `delay` seconds of the flight's own
 * time after it is first asked for. Nothing here tells the source where the airplane is: the flight does
 * (src/sim/game.js), as it does in the Worker.
 */
async function lateTiles({ from, to, heightFt, knots, seconds, power }, delay) {
  let time = 0, late = false, given = 0;
  const queue = [];
  const source = hawaii(undefined, (...args) => (late ? new Promise((resolve) => { queue.push({ due: time + delay, hand: () => resolve(read(...args)) }); }) : read(...args)));
  const length = Math.hypot(to.north - from.north, to.east - from.east), along = { north: (to.north - from.north) / length, east: (to.east - from.east) / length };
  const mapHeading = (Math.atan2(along.east, along.north) * DEG + 360) % 360, at = { ...from, headingDeg: earthHeadingDeg(mapHeading, from.north, from.east) };
  await source.near(at.north, at.east);   // a flight starts only on ground that has loaded
  const flight = Flight.start(module, F4C, { airborne: { heightFt, knots }, at, terrain: source }), level = levelPilot(heightFt, flight.trimmed.pitch);
  late = true;
  const decoded = source.decodes, out = { delay, waited: 0, slow: Infinity, fast: 0, low: Infinity, high: 0, land: 0, top: 0, longest: 0 };
  for (let k = 0; k < Math.round(seconds / DT); k++) {
    time = k * DT;
    const due = queue.filter((asked) => asked.due <= time + 1e-9);
    if (due.length) {
      for (const asked of due) { queue.splice(queue.indexOf(asked), 1); out.longest = Math.max(out.longest, time - (asked.due - delay)); asked.hand(); given++; }
      while (source.decodes - decoded < given) await tick();
    }
    const r = seen(flight), here = flight.where(), n = here.north - from.north, e = here.east - from.east, s = n * along.north + e * along.east, across = e * along.north - n * along.east;
    if (s >= length) break;
    const track = Math.atan2(flight.value('velocities/v-east-fps'), flight.value('velocities/v-north-fps')) * DEG, off = ((track - mapHeading + 540) % 360) - 180;
    flight.fly({ throttle: power(r, flight.trimmed.throttle), pitch: level(r), roll: bankTo(r, clamp(-(0.02 * across + 3 * off), -20, 20)) });
    assert.equal(flight.step(1), 0);
    if (flight.waiting) out.waited++;
    out.slow = Math.min(out.slow, r.mach); out.fast = Math.max(out.fast, r.mach); out.low = Math.min(out.low, r.ft); out.high = Math.max(out.high, r.ft);
    if (r.ft - r.agl > 1) out.land += DT;
    out.top = Math.max(out.top, r.ft - r.agl);
  }
  const here = flight.where();
  Object.assign(out, { seconds: time, km: Math.hypot(here.north - from.north, here.east - from.east) / 1000, tiles: source.decodes - decoded, mostHeld: source.mostHeld, outside: flight.stepsOutside, swaps: flight.swaps, error: flight.groundError });
  flight.dispose();
  return out;
}
/** Flies it with tiles 1 s late, then later by a second at a time (to 10) until it waits. Returns the 1 s flight and the longest delay it never waited at. */
async function keepsUp(flown) {
  const first = await lateTiles(flown, 1);
  let longest = first.waited === 0 ? 1 : 0;
  for (let delay = 2; longest === delay - 1 && delay <= 10; delay++) if ((await lateTiles(flown, delay)).waited === 0) longest = delay;
  return { first, longest };
}

test('"the ground keeps up": with every tile handed over one second of flight time after it is first asked for, the flight never waits: in full afterburner at 15,000 ft down the length of the Big Island, and at Mach 2 at 40,000 ft across Maui for 2 minutes; "the source never holds more than 64 tiles decoded"', async () => {
  const big = await keepsUp({ from: { north: -75000, east: 171000 }, to: { north: -232000, east: 190000 }, heightFt: 15000, knots: 500, seconds: 600, power: () => 1 });
  const maui = await keepsUp({ from: { north: -40000, east: 108000 }, to: { north: -40000, east: 185000 }, heightFt: 40000, knots: 662, seconds: 120, power: (r, trimmed) => clamp(trimmed + 5 * (2.02 - r.mach), 0, 1) });
  for (const [name, { first: o, longest }] of [['the Big Island', big], ['Maui', maui]]) {
    console.log(`  ${name}: ${o.km.toFixed(0)} km in ${o.seconds.toFixed(0)} s at Mach ${o.slow.toFixed(2)} to ${o.fast.toFixed(2)} and ${feet(o.low)} to ${feet(o.high)} ft, ${o.land.toFixed(0)} s of it over land as high as ${feet(o.top)} ft`);
    console.log(`    tiles 1 s late: waited ${o.waited} steps; ${o.tiles} tiles decoded, ${o.mostHeld} held at most, ${o.swaps} changes of patch, ${o.outside} steps outside one. The longest delay at which it still never waits: ${longest === 10 ? '10 s or more' : `${longest} s`}`);
    assert.equal(o.waited, 0, `${name}: it never waits`);
    assert.equal(o.outside, 0, `${name}: no step outside its patch`);
    assert.equal(o.error, null);
    assert.ok(Math.abs(o.longest - 1) < 2 * DT, `${name}: every tile was handed over one second after it was asked for (${o.longest} s)`);
    assert.ok(o.mostHeld <= 64, `${name}: never more than 64 tiles decoded (${o.mostHeld})`);
    assert.ok(Math.abs(o.low - (name === 'Maui' ? 40000 : 15000)) < 100 && Math.abs(o.high - (name === 'Maui' ? 40000 : 15000)) < 100, `${name}: it held its height`);
  }
  assert.ok(big.first.km > 150 && big.first.land > 300 && big.first.fast > 1.2, 'the length of the Big Island, over it, supersonic in afterburner');
  assert.ok(maui.first.seconds > 119.9 && maui.first.slow >= 2 && maui.first.fast < 2.1 && maui.first.land > 60, 'two minutes at Mach 2, across Maui');
});

test('ground that cannot be read: the flight waits at the edge of what it has and says why; read again, it goes on', async () => {
  let broken = false;
  const source = hawaii({ reach: 700 }, (...args) => { if (broken) throw new Error('the store is gone'); return read(...args); });
  const at = end('PHNL', '08R');
  await source.near(at.north, at.east);
  const flight = Flight.start(module, F4C, { at, terrain: source });
  assert.equal(flight.groundError, null);
  broken = true;
  flight.fly({ brake: false, throttle: 1 });
  for (let k = 0; k < 120 / DT && !flight.waiting; k++) { assert.equal(flight.step(1), 0); if (k % 12 === 0) await tick(); }
  await ticks(5);
  assert.ok(flight.waiting, 'it waits');
  assert.match(flight.groundError, /the store is gone/);
  assert.equal(flight.stepsOutside, 0);
  const here = flight.where();
  broken = false;
  for (let k = 0; k < 100 && flight.waiting; k++) { flight.step(1); await ticks(20); }   // asked again as it waits
  assert.ok(!flight.waiting, 'the ground was read and it goes on');
  assert.equal(flight.step(240), 0);
  await ticks(5);
  assert.ok(flight.stepsRun === 240 && flight.where().east > here.east && flight.stepsOutside === 0);
  assert.equal(flight.groundError, null, 'and at its next look at the ground, a tenth of a second on, nothing is wrong');
  console.log(`  rolled ${feet(here.east / FT)} ft down 8R and waited, saying "${'the store is gone'}"; went on when the ground could be read`);
  flight.dispose();
});
