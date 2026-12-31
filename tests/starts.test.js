// Starts in the air: in cruise and on final, headless. New in FSG, milestone 8.5, pull request 5
// (docs/milestones/8.5.md, "PR 5: starts in the air, headless"; issue #160). The rule is src/sim/starts.js; the
// Worker's "fly" takes the kind of start and makes the flight (src/sim/flight-run.js). Every flight here is asked
// of the Worker's handler, as the page will ask it in pull request 6, over Hawaii's own tiles.
//
// The plan's "done" lines, written before anything was built, and how each is judged here:
//   "Every airplane, cruise and final, at each of the 54 ends, on Simple Trim and (the four analog) Advanced trim: the
//    flight starts, with no failed trim. Both builds at 8R; one build for the rest."
//                     "fly" replies (a trim that fails refuses it); and the flight is what its start says: within half
//                     a knot of its speed, a foot of its height, a tenth of a degree of its path and of its heading,
//                     wings level, the gear and flaps where the start has them, on the trim asked for.
//   "At 8R, phone level for 20 s: cruise within 3 knots and 100 ft; final within 3 knots and 0.5 degrees of its path. On
//    both trims."     nothing is sent after the "fly": the stick is the reply's, let go. Both builds.
//   "At the seven raised ends: within 5 knots and 0.75 degrees after 20 s."   every airplane, both trims.
//   "In the first 5 s of any start the g stays between 0.8 and 1.2."   every start above is flown for 5 s.
//   "Every final starts 300 ft or more above the ground under it; exactly the seven above are raised."
//                     by the reply (its height less the ground's under it, from the tiles) and by JSBSim's own height
//                     above the ground, of the centre of gravity, at the start.
//   "The reply's throttle and controls are what the flight has."
//                     the reply's controls are the start's, the phone level and its throttle; the throttle is the one
//                     JSBSim's trim found for the same start made directly (Flight.start), and the state shows the gear
//                     and flaps there. That the throttle is the flight's is what the 20 s lines fly.
//   "A runway start is the same bit for bit: the F-4C's circuit and each airplane's recorded minute."
//                     here: through the Worker, with no kind and with "takeoff", each airplane's start and its state
//                     after a minute of takeoff are bit for bit the flight Flight.start makes directly, in both
//                     builds. Flight.start itself, the aircraft files and the control run are not changed by this pull
//                     request, and the F-4C's circuit is held bit for bit to native JSBSim by tests/tape.test.js as
//                     before; against main's own code, a throwaway comparison (the plan, pull request 5's results).
// Milestone 8.5's feel round (30 December 2026, the owner; docs/milestones/8.5.md, "Feel round 1"): a final starts 2 nm out,
// where it was 3. Feel round 2, the same day (0.0.79): "48 feet per NM for the whole glideslope in from 2NM", aimed 1,000 ft
// down the runway as a real one is. That rule takes the place of "300 ft or more above the ground under it" (304 in 0.0.78),
// of the seven raised ends (two now), of "steepest 4.8" (3.9), and of the reported ground above the line: none does, a line
// of its own below. The two lines 0.0.78 did not meet as written stand again for every start: "within 5 knots" (the KC-135R
// at Bradshaw 27 was 5.07 fast) and "never lower than 50 ft in the first 20 s" (47 ft over Wheeler 06's ridge).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BUILDS, filesFor } from '../src/fdm.js';
import { LIST } from '../src/sim/aircraft/list.js';
import { buildPack } from '../src/sim/files.js';
import { flightRun } from '../src/sim/flight-run.js';
import { DT, Flight } from '../src/sim/game.js';
import { flatSource, heightAt } from '../src/sim/ground.js';
import { CRUISE_FT, FINAL, KINDS, NM, airStart, inTheAir, placeOf, underFinal } from '../src/sim/starts.js';
import { WorkerClient, createHandler } from '../src/sim/worker-handler.js';
import { FIELD, FT, earthHeadingDeg, homeEnd, mapHeadingDeg, runwayEnds, runwayStart } from '../src/sim/world.js';
import { moduleWith } from './checkride/files.js';
import { madeUpTimer } from './made-up-timer.js';
import { hawaii, index } from './tiles.js';

const DEG = 180 / Math.PI;
const inSrc = (path) => new URL(path, new URL('../src/', import.meta.url));
const turn = (a) => ((a + 540) % 360) - 180;
const feet = (x, to = 1) => (Math.round(x / to) * to).toLocaleString('en-US');

const SHORT = { PHNL: 'Honolulu', PHKO: 'Kona', PHNG: 'Kaneohe Bay', PHDH: 'Kawaihapai (Dillingham)' };
const fieldName = (way) => SHORT[way.airport] ?? way.name.replace(/ (International )?Airport$| Army Airfield$/, '');
const ends = runwayEnds(index.runways).map((end) => { const at = runwayStart(end.way, end.from); return { ...end, at, name: `${fieldName(end.way)} ${at.runway.ident}` }; });
const home = (() => { const h = homeEnd(index); return ends.find((e) => e.way === h.way && e.from === h.from); })();
/** What the page sends as a start: the place and the heading, and nothing else (src/fdm.js). */
const sent = ({ north, east, headingDeg }) => ({ north, east, headingDeg });
/** The ends the clearance rule raises, and two plain 3 degree finals over high ground, asked the same (feel round 2). */
const RAISED = ['Wheeler 06', 'Bradshaw 27'], LOW = ['Princeville 05', 'Hana 08'];
/** What airStart is given for a final over ground that is `ft` everywhere under it. */
const level = (ft) => [2, 1, 0.05].map((nm) => ({ nm, ft }));
/** Each airplane on each trim it has: Simple Trim, and Advanced trim for one whose copilot can trim. */
const FLOWN = LIST.flatMap(({ aircraft, name }) => [false, ...(aircraft.assists?.copilotTrim ? [true] : [])].map((advanced) => ({ aircraft, name, advanced, on: advanced ? 'Advanced trim' : aircraft.assists ? 'Simple Trim' : 'its FCS' })));
const AIR = KINDS.filter(inTheAir);

/** What a state says, by name. `pathDeg` is how steeply it descends. */
const reader = (stateNames) => {
  const at = (name) => stateNames.indexOf(name), v = (state, name) => state[at(name)];
  return (state) => ({
    t: v(state, 'simulation/sim-time-sec'), knots: v(state, 'velocities/vc-kts'), ft: v(state, 'position/h-sl-ft'), agl: v(state, 'position/h-agl-ft'), g: v(state, 'accelerations/Nz'),
    pathDeg: Math.atan2(v(state, 'velocities/v-down-fps'), v(state, 'velocities/vg-fps')) * DEG, bank: v(state, 'attitude/phi-rad') * DEG, heading: v(state, 'attitude/psi-rad') * DEG,
    gear: v(state, 'gear/gear-pos-norm'), flaps: v(state, 'fcs/flap-pos-norm'), wheels: stateNames.some((name, i) => name.endsWith('/WOW') && state[i] === 1),
  });
};

/** A Worker's handler with the game in it, in this thread, on a made-up clock, every listed airplane's files given to it, over Hawaii from the disk. */
async function workerWith(build, source = hawaii()) {
  const timer = madeUpTimer(), states = [], run = flightRun({ now: timer.now, every: timer.every, cancel: timer.cancel, terrain: () => source });
  let handle;
  const client = new WorkerClient((message) => void handle(message));
  handle = createHandler((message) => {
    if (message.type === 'state') states.push(message);
    else queueMicrotask(() => client.receive(message));
  }, run);
  const pack = buildPack(new Map([...filesFor()].map(([path, from]) => [path, readFileSync(fileURLToPath(inSrc(from)))])));
  const request = (body) => client.request(body);
  await request({ type: 'init', moduleUrl: inSrc(BUILDS[build].module).href, packs: [['/data', pack]] });
  return {
    source, request, timer, states,
    /** A new flight, held: the reply, and what its first state says. */
    async fly(aircraft, end, kind, advanced = false, more = null) {
      const reply = await request({ type: 'fly', aircraft: aircraft.model, ...(end ? { start: sent(end.at) } : null), ...(kind ? { kind } : null), copilotTrim: advanced, held: true, ...more });
      return { reply, read: reader(reply.stateNames), first: reader(reply.stateNames)(reply.state) };
    },
    /**
     * The flight there is, let go for `seconds` of its own time with nothing sent: what every state says. It is run a
     * tenth of a second at a time, so the tiles it asks for as it moves are decoded between: it must never wait for ground.
     */
    async run(read, seconds) {
      states.length = 0;
      await request({ type: 'hold', on: false });
      timer.fire();   // the first firing starts the loop's clock
      const rows = [];
      for (let k = 0; k < seconds * 10; k++) { timer.run(100); await new Promise((resolve) => setImmediate(resolve)); }
      await request({ type: 'hold', on: true });
      for (const s of states) {
        assert.ok(!s.waiting && s.groundError === null, 'the flight never waits for ground');
        assert.equal(s.ended, null, `the flight goes on: ${JSON.stringify(s.ended)}`);
        rows.push(read(s.state));
      }
      return rows;
    },
  };
}
const workers = new Map();
const worker = (build) => workers.get(build) ?? workers.set(build, workerWith(build)).get(build);

/** The start a "fly" should have made: the rule's, from the tiles' own heights. */
async function expected(source, end, kind, aircraft) {
  const place = placeOf(kind, end.at);
  await Promise.all([source.near(end.at.north, end.at.east), source.near(place.north, place.east)]);
  const numbersFt = heightAt(source, end.at.north, end.at.east), groundFt = heightAt(source, place.north, place.east);
  const under = kind === 'final' ? underFinal(sent(end.at), (north, east) => heightAt(source, north, east)) : null;
  return { ...airStart(kind, sent(end.at), aircraft, { numbersFt, groundFt, under }), numbersFt, groundFt };
}

/** The flight a "fly" made is what its start says. `why` names it. */
function assertStarted({ reply, first }, want, { aircraft, advanced }, kind, why) {
  const s = reply.start;
  assert.equal(reply.kind, kind, why);
  assert.ok(Math.abs(s.north - want.at.north) < 1e-6 && Math.abs(s.east - want.at.east) < 1e-6 && s.headingDeg === want.at.headingDeg, `${why}: where the rule has it`);
  assert.deepEqual({ heightFt: s.heightFt, knots: s.knots, pathDeg: s.pathDeg, raised: s.raised, groundFt: s.groundFt }, { heightFt: want.airborne.heightFt, knots: want.airborne.knots, pathDeg: want.pathDeg, raised: want.raised, groundFt: want.groundFt }, `${why}: the reply's start is the rule's`);
  assert.ok(Math.abs(s.numbers.groundFt - want.numbersFt) < 1e-9, `${why}: the reply gives the runway's height`);
  assert.ok(Math.abs(first.knots - s.knots) < 0.5, `${why}: ${first.knots} knots against ${s.knots}`);
  assert.ok(Math.abs(first.ft - s.heightFt) < 1, `${why}: ${first.ft} ft against ${s.heightFt}`);
  assert.ok(Math.abs(first.pathDeg - s.pathDeg) < 0.1, `${why}: descending ${first.pathDeg} degrees against ${s.pathDeg}`);
  assert.ok(Math.abs(turn(first.heading - s.headingDeg)) < 0.1 && Math.abs(first.bank) < 0.5, `${why}: on the runway's heading, wings level (${first.heading} against ${s.headingDeg}, banked ${first.bank})`);
  assert.ok(!first.wheels, `${why}: in the air`);
  // The controls: the start's, the phone level, the throttle JSBSim's trim found.
  const { controls, throttle } = reply;
  assert.deepEqual({ gear: controls.gear, flaps: controls.flaps, speedbrake: controls.speedbrake, brake: controls.brake }, want.controls, `${why}: the gear, flaps, speedbrakes and brakes of the start`);
  assert.ok(controls.pitch === 0 && controls.roll === 0, `${why}: the phone level`);
  assert.ok(controls.throttle === throttle && throttle > 0.05 && throttle < 1, `${why}: the throttle ${throttle}`);
  if (aircraft.controls.rudder) assert.equal(controls.rudder, 0, why);
  // And the airplane has them: the gear and flaps are there, not travelling.
  const down = kind === 'final';
  assert.equal(first.gear, down ? 1 : 0, `${why}: the gear`);
  assert.ok(Math.abs(first.flaps - (down ? 1 : 0)) < 1e-9, `${why}: the flaps at ${first.flaps}`);
  assert.equal(reply.copilotTrim, advanced, `${why}: on the trim asked for`);
}

// ---- the rule ----

test('the rule: three kinds, takeoff the first; a cruise is over the numbers at 10,000 ft, clean, at the airplane\'s cruise speed; a final is 2 nm back, 679 ft above the numbers on 3 degrees, gear and flaps down, at its approach speed', () => {
  assert.deepEqual(KINDS, ['takeoff', 'cruise', 'final']);
  assert.ok(!inTheAir('takeoff') && inTheAir('cruise') && inTheAir('final'));
  assert.throws(() => inTheAir('hover'), /unknown start: hover/);
  assert.deepEqual([CRUISE_FT, FINAL.backNm, FINAL.slopeDeg, FINAL.aimFt, FINAL.clearFtPerNm, NM], [10000, 2, 3, 800, 48, 1852]);
  const at = sent(home.at);
  assert.deepEqual(placeOf('takeoff', at), at);
  assert.deepEqual(placeOf('cruise', at), at);
  for (const { aircraft, name } of LIST) {
    assert.throws(() => airStart('takeoff', at, aircraft, { numbersFt: 0, groundFt: 0 }), /no start in the air/);
    const cruise = airStart('cruise', at, aircraft, { numbersFt: 13, groundFt: 13 }), flaps = (down) => (aircraft.flaps ? (down ? 1 : 0) : down);
    assert.deepEqual(cruise, { kind: 'cruise', at, airborne: { heightFt: 10000, knots: aircraft.starts.cruiseKt }, pathDeg: 0, raised: false, aboveGroundFt: 9987,
      controls: { gear: false, flaps: flaps(false), speedbrake: false, brake: false }, sets: [] }, name);
    const final = airStart('final', at, aircraft, { numbersFt: 13, groundFt: 0, under: level(0) });
    assert.ok(Math.abs(final.airborne.heightFt - 13 - 678.8) < 0.1, `${name}: 679 ft above the numbers (${final.airborne.heightFt - 13})`);
    assert.deepEqual({ ...final, airborne: null }, { kind: 'final', at: placeOf('final', at), airborne: null, pathDeg: 3, raised: false, aboveGroundFt: final.airborne.heightFt,
      controls: { gear: true, flaps: flaps(true), speedbrake: false, brake: false }, sets: [['ic/gamma-deg', -3]] }, name);
    assert.equal(final.airborne.knots, aircraft.tab.approach, `${name}: its approach speed`);
    // The clearance rule. Ground 700 ft above the numbers under the start raises it to 796 ft above them: 48 ft for each of its 2 miles.
    const high = airStart('final', at, aircraft, { numbersFt: 13, groundFt: 713, under: [{ nm: 2, ft: 713 }, { nm: 1, ft: 13 }] });
    assert.ok(high.raised && Math.abs(high.airborne.heightFt - 809) < 1e-9 && Math.abs(high.aboveGroundFt - 96) < 1e-9, name);
    assert.ok(Math.abs(Math.tan(high.pathDeg / DEG) * (2 * NM / FT + 800) - 796) < 1e-9 && high.sets[0][1] === -high.pathDeg && high.pathDeg > 3, `${name}: aimed 800 ft past the numbers, ${high.pathDeg} degrees`);
    // A ridge a mile out, 400 ft above the numbers, is crossed 48 ft up, whatever the ground is under the start.
    const ridge = airStart('final', at, aircraft, { numbersFt: 13, groundFt: 13, under: [{ nm: 2, ft: 13 }, { nm: 1, ft: 413 }] });
    assert.ok(ridge.raised && Math.abs(Math.tan(ridge.pathDeg / DEG) * (NM / FT + 800) - 448) < 1e-9, name);
    // Ground that leaves 3 degrees its clearance is no raise.
    assert.ok(!airStart('final', at, aircraft, { numbersFt: 13, groundFt: 590, under: [{ nm: 2, ft: 590 }, { nm: 1, ft: 320 }] }).raised, name);
  }
  // The cruise speeds are the owner's (25 December 2026).
  assert.deepEqual(LIST.map(({ aircraft }) => aircraft.starts.cruiseKt), [350, 220, 275, 174, 350]);
});

test('a final is laid 2 nm back along the runway\'s own line on the map, at every one of the 54 ends, from the heading on the Earth alone', () => {
  assert.equal(ends.length, 54);
  let worst = 0, off = 0;
  for (const { at, name } of ends) {
    const { along, mapHeadingDeg: map } = at.runway, place = placeOf('final', sent(at));
    assert.ok(Math.abs(turn(mapHeadingDeg(at.headingDeg, at.north, at.east) - map)) < 1e-9, `${name}: the map's heading back from the Earth's`);
    const n = place.north - at.north, e = place.east - at.east, back = -(n * along.north + e * along.east), across = e * along.north - n * along.east;
    worst = Math.max(worst, Math.abs(back - 2 * NM), Math.abs(across));
    off = Math.max(off, Math.abs(turn(place.headingDeg - earthHeadingDeg(map, place.north, place.east))));
    assert.ok(Math.abs(back - 2 * NM) < 1e-6 && Math.abs(across) < 1e-6, `${name}: ${back} m back, ${across} m to the side`);
  }
  assert.ok(off < 1e-9, 'pointed down the runway\'s line, as the Earth has it there');
  console.log(`  all 54 finals: 2 nm (${feet(2 * NM / FT)} ft) back on the centreline, within ${worst.toExponential(1)} m`);
});

// ---- 8R, both builds ----

for (const build of Object.keys(BUILDS)) {
  const built = BUILDS[build].name;

  test(`${built}, at 8R, every airplane on each trim: a cruise and a final start, with no failed trim; phone level for 20 s the cruise is within 3 knots and 100 ft and the final within 3 knots and 0.5 degrees of its path; the g between 0.8 and 1.2 in the first 5 s; the reply's throttle is the one JSBSim's trim found`, async () => {
    const w = await worker(build);
    for (const one of FLOWN) {
      const module = await moduleWith(one.aircraft, build);
      for (const kind of AIR) {
        const why = `${one.name}, ${kind}, ${one.on}`, want = await expected(w.source, home, kind, one.aircraft);
        const made = await w.fly(one.aircraft, home, kind, one.advanced);
        assertStarted(made, want, one, kind, why);
        assert.ok(!want.raised && (kind === 'cruise' ? want.airborne.heightFt === 10000 : want.pathDeg === 3), `${why}: 8R is not raised`);
        // The same start made directly: the throttle JSBSim's trim found is the reply's.
        const direct = Flight.start(module, one.aircraft, { at: want.at, terrain: w.source, airborne: want.airborne, controls: want.controls, sets: want.sets });
        assert.equal(made.reply.throttle, direct.trimmed.throttle, `${why}: the reply's throttle is the trim's`);
        assert.ok(Math.abs(direct.trimmed.pitch) < 0.05 && Math.abs(direct.trimmed.roll) < 0.01, `${why}: and little stick is let go (${direct.trimmed.pitch}, ${direct.trimmed.roll})`);
        direct.dispose();
        const rows = await w.run(made.read, 20), last = rows.at(-1), early = rows.filter((r) => r.t <= 5);
        assert.ok(last.t >= 19.9 && early.length > 500, why);
        const [least, most] = [Math.min(...early.map((r) => r.g)), Math.max(...early.map((r) => r.g))];
        assert.ok(least >= 0.8 && most <= 1.2, `${why}: ${least} to ${most} g in the first 5 s`);
        assert.ok(Math.abs(last.knots - want.airborne.knots) <= 3, `${why}: ${last.knots} knots after 20 s, started at ${want.airborne.knots}`);
        if (kind === 'cruise') assert.ok(Math.abs(last.ft - 10000) <= 100, `${why}: at ${last.ft} ft after 20 s`);
        else assert.ok(Math.abs(last.pathDeg - 3) <= 0.5, `${why}: descending ${last.pathDeg} degrees after 20 s`);
        assert.ok(Math.abs(last.bank) < 3, `${why}: banked ${last.bank}`);
        console.log(`  ${why.padEnd(34)} throttle ${(100 * made.reply.throttle).toFixed(0).padStart(2)}%; after 20 s ${last.knots.toFixed(1).padStart(5)} kt, ${kind === 'cruise' ? `${feet(last.ft)} ft` : `${last.pathDeg.toFixed(2)} deg down, ${feet(last.agl)} ft up`}; ${least.toFixed(2)} to ${most.toFixed(2)} g`);
      }
    }
  });

  test(`${built}, "a runway start is the same bit for bit": through the Worker, with no kind and with "takeoff", every airplane's start and its state after a minute of takeoff are the flight Flight.start makes`, async () => {
    const w = await worker(build);
    for (const { aircraft, name } of LIST) {
      const module = await moduleWith(aircraft, build), states = [];
      for (const kind of [undefined, 'takeoff']) {
        const { reply } = await w.fly(aircraft, home, kind);
        assert.equal(reply.kind, 'takeoff', name);
        assert.deepEqual(reply.start, { ...sent(home.at), groundFt: reply.start.groundFt }, `${name}: the reply's start is as it was`);
        assert.deepEqual(reply.controls, { ...reply.controls, throttle: 0, pitch: 0, roll: 0, gear: true, brake: true }, `${name}: parked`);
        assert.equal(reply.throttle, 0, name);
        await w.request({ type: 'controls', controls: { throttle: 1, brake: false } });
        await w.run(reader(reply.stateNames), 60);   // a tenth of a second at a time: it never waits for ground
        const last = w.states.at(-1);
        states.push({ first: reply.state, last: last.state, steps: last.totalSteps });
      }
      const direct = Flight.start(module, aircraft, { at: sent(home.at), terrain: w.source });
      for (const s of states) assert.deepEqual(s.first, Float64Array.from(direct.state), `${name}: the start, bit for bit`);
      direct.fly({ throttle: 1, brake: false });
      assert.ok(states[0].steps === states[1].steps && states[0].steps >= 7000, `${name}: a minute, ${states[0].steps} steps`);
      for (let k = 0; k < states[0].steps; k++) direct.step(1);
      for (const s of states) assert.deepEqual(s.last, Float64Array.from(direct.state), `${name}: after a minute of takeoff, bit for bit`);
      direct.dispose();
    }
  });
}

// ---- every end ----

test('every airplane, cruise and final, at each of the 54 ends, on Simple Trim and Advanced trim: the flight starts, with no failed trim, and the g stays between 0.8 and 1.2 in its first 5 s; every final starts 96 ft or more above the ground under it, and exactly two are raised', async () => {
  const w = await worker('weh');
  let flights = 0, gLeast = Infinity, gMost = -Infinity;
  const finals = new Map();
  for (const end of ends) {
    for (const one of FLOWN) {
      for (const kind of AIR) {
        const why = `${end.name}: ${one.name}, ${kind}, ${one.on}`, want = await expected(w.source, end, kind, one.aircraft);
        const made = await w.fly(one.aircraft, end, kind, one.advanced);   // a trim that fails refuses the "fly"
        assertStarted(made, want, one, kind, why);
        if (kind === 'final') {
          assert.ok(want.aboveGroundFt >= 96 - 1e-9 && made.first.agl >= 95, `${why}: ${want.aboveGroundFt} ft above the ground under it (JSBSim's own: ${made.first.agl})`);
          assert.ok(want.pathDeg >= 3 && want.pathDeg <= 3.9, `${why}: ${want.pathDeg} degrees`);
          finals.set(end.name, want);
        }
        const rows = await w.run(made.read, 5);
        const [least, most] = [Math.min(...rows.map((r) => r.g)), Math.max(...rows.map((r) => r.g))];
        assert.ok(least >= 0.8 && most <= 1.2, `${why}: ${least} to ${most} g in the first 5 s`);
        assert.ok(rows.every((r) => !r.wheels), `${why}: in the air`);
        gLeast = Math.min(gLeast, least); gMost = Math.max(gMost, most); flights++;
      }
    }
  }
  assert.equal(flights, 54 * FLOWN.length * 2);
  const raised = [...finals].filter(([, f]) => f.raised);
  assert.deepEqual(raised.map(([name]) => name).toSorted(), RAISED.toSorted(), 'exactly these are raised');
  const overWater = [...finals.values()].filter((f) => f.groundFt === 0).length, steepest = raised.toSorted((a, b) => b[1].pathDeg - a[1].pathDeg)[0];
  console.log(`  ${flights} starts (54 ends, ${FLOWN.length} airplanes and trims, cruise and final): every one trimmed; ${gLeast.toFixed(2)} to ${gMost.toFixed(2)} g over every first 5 s`);
  console.log(`  ${overWater} finals start over ground at sea level; raised by the clearance rule: ${raised.map(([name, f]) => `${name} (${f.pathDeg.toFixed(1)} deg, ${feet(f.airborne.heightFt - f.numbersFt)} ft above the numbers)`).join(', ')}; the steepest ${steepest[0]}`);
});

test('at the raised ends, and two more over high ground, every airplane on each trim, phone level for 20 s: within 5 knots and 0.75 degrees of its path, and never within 50 ft of the ground', async () => {
  const w = await worker('weh'), worst = { knots: 0, deg: 0, low: Infinity };
  for (const name of [...RAISED, ...LOW]) {
    const end = ends.find((e) => e.name === name);
    assert.ok(end, name);
    const told = [];
    for (const one of FLOWN) {
      const why = `${name}: ${one.name}, ${one.on}`, want = await expected(w.source, end, 'final', one.aircraft);
      assert.equal(want.raised, RAISED.includes(name), why);
      const made = await w.fly(one.aircraft, end, 'final', one.advanced);
      const rows = await w.run(made.read, 20), last = rows.at(-1), lowest = Math.min(...rows.map((r) => r.agl));
      assert.ok(last.t >= 19.9, why);
      assert.ok(Math.abs(last.knots - want.airborne.knots) <= 5, `${why}: ${last.knots} knots after 20 s, started at ${want.airborne.knots}`);
      assert.ok(Math.abs(last.pathDeg - want.pathDeg) <= 0.75, `${why}: descending ${last.pathDeg} degrees after 20 s, started on ${want.pathDeg}`);
      assert.ok(rows.every((r) => !r.wheels) && lowest > 50, `${why}: never lower than ${lowest} ft above the ground`);
      worst.knots = Math.max(worst.knots, Math.abs(last.knots - want.airborne.knots)); worst.deg = Math.max(worst.deg, Math.abs(last.pathDeg - want.pathDeg)); worst.low = Math.min(worst.low, lowest);
      told.push(`${one.name}${one.advanced ? ' (Adv)' : ''} ${last.knots.toFixed(0)} kt ${last.pathDeg.toFixed(1)}`);
    }
    const want = await expected(w.source, end, 'final', LIST[0].aircraft);
    console.log(`  ${name.padEnd(15)} ${want.pathDeg.toFixed(2)} deg from ${feet(want.airborne.heightFt)} ft; after 20 s: ${told.join(', ')}`);
  }
  console.log(`  at the worst: ${worst.knots.toFixed(1)} kt from its speed, ${worst.deg.toFixed(2)} deg from its path, ${feet(worst.low)} ft above the ground at the lowest`);
});

// ---- the Worker's other answers ----

test('the Worker: a kind it does not know is refused and the flight there is goes on; over the flat test field a cruise and a final start too; controls sent with the "fly" are the flight\'s', async () => {
  const w = await worker('weh'), F4C = LIST[0].aircraft;
  const { reply: parked } = await w.fly(F4C, home);
  await assert.rejects(w.request({ type: 'fly', aircraft: 'f4c', start: sent(home.at), kind: 'hover' }), /unknown start: hover/);
  await w.request({ type: 'controls', controls: {} });   // the flight before is still there
  assert.equal(parked.kind, 'takeoff');
  // The flat test field: no start asked for, so its ground is the field's, at sea level.
  for (const kind of AIR) {
    const made = await w.fly(F4C, null, kind), want = airStart(kind, FIELD.start, F4C, { numbersFt: 0, groundFt: 0, under: level(0) });
    assert.ok(heightAt(flatSource(0), 0, 0) === 0);
    assertStarted(made, { ...want, numbersFt: 0, groundFt: 0 }, { aircraft: F4C, advanced: false }, kind, `the test field, ${kind}`);
  }
  // A step of the Worker's is a step of the flight's own.
  assert.equal(DT, 1 / 120);
  await w.request({ type: 'end' });
});

// ---- the ground under the whole path ----

test('at all 54 ends the ground under the final, every 5 m from the start to the runway\'s end, is 48 ft or more below the path for each mile to go', async () => {
  const source = hawaii({ most: 400 }), F4C = LIST[0].aircraft, close = [];
  for (const end of ends) {
    const want = await expected(source, end, 'final', F4C), { at } = want, dist = FINAL.backNm * NM;
    let least = { spare: Infinity };
    for (let d = 200 * FT; d <= dist; d += 5) {
      const k = d / dist, north = end.at.north + (at.north - end.at.north) * k, east = end.at.east + (at.east - end.at.east) * k;
      await source.near(north, east);
      const line = want.numbersFt + (d / FT + 800) * Math.tan(want.pathDeg / DEG), clear = line - heightAt(source, north, east), spare = clear - 48 * d / NM;
      if (spare < least.spare) least = { spare, clear, nm: d / NM };
    }
    // The rule reads the ground every 10 m, and this between those places too: a foot is the ground's own bumps there.
    assert.ok(least.spare > -1, `${end.name}: ${least.clear} ft above the ground ${least.nm} nm from the numbers, ${-least.spare} ft short`);
    if (least.spare < 25) close.push({ name: end.name, deg: want.pathDeg, ...least });
  }
  console.log('  the finals with the least to spare over the rule:');
  for (const c of close.sort((a, b) => a.spare - b.spare)) console.log(`    ${c.name.padEnd(16)} ${c.deg.toFixed(2)} deg, ${c.clear.toFixed(0)} ft above the ground ${c.nm.toFixed(2)} nm from the numbers, where the rule asks ${(48 * c.nm).toFixed(0)}`);
});
