// Hawaii's runways as starts, and a takeoff from every one of the 54 ends. Milestone 4, pull request 3
// (docs/milestones/4.md, "Hawaii as JSBSim's ground, headless"). After Wings' tests/runways.test.js
// (135crewdog/wings, commit 6d689b7), flown through FSG's `Flight` on JSBSim, the test handing it the tiles.
// The "done" lines were written in the plan before any of this was built; each test that holds one is named
// for it and asserts what the line says.
//
// The plan's words, as these tests read them (written before they were first run):
//   "the owner's takeoff"   half flaps, full afterburner and brakes off together, full back tilt from 80
//                     knots, eased to hold the nose 10 degrees up once it flies (tests/checkride/simple-pilot.js,
//                     wingsTakeoffPilot), the roll never touched.
//   "liftoff"         the first step with no wheel on the ground, none touching again for a second.
//   "within 5 ft of the centreline at liftoff"   the centre of gravity, measured on the game's map across
//                     the line between the runway's two ends.
//   "lifted off before the runway's end"   runway left at liftoff, to the far end in the index.
//   "nothing but wheels touches"   from the start to 20 s after liftoff.
//   "flying, climbing and not stalled"   20 s after liftoff: nothing touching, going up, and the angle of
//                     attack below the file's stall angle.
//   "parked"          as every flight starts: on the numbers 200 ft in, settled for 10 s on its brakes.
//   "a little right tilt from 30 to 45 knots"   Wings' slip of the hand: 15% of the roll stick as held (on the
//                     ground the tilt is the pedals), in place of steering. "Steered back": Wings' centreline
//                     pilot from then on, on the ground. "Its main wheels never leave the runway": the centre
//                     of gravity never further from the centreline than half the runway's width less the
//                     main wheels' 2.7 m.
//                     Since milestone 4.5, pull request 8 (docs/milestones/4.5.md; the owner, 7 December 2026:
//                     the slider steers, the tilt is the ailerons, always) the line is flown by the rudder
//                     slider in the tilt's place, at the same figures: the slip is 15% of the slider, and the
//                     centreline pilot steers with it. The line as milestone 4 wrote it, with the tilt, was met
//                     from 0.0.31 to 0.0.41 and is replaced by that decision.
//
// Milestone 6, feel round 1, part D (docs/milestones/6.md; idea #120, brakes that build as the airplane slows; the
// owner, 15 December 2026: the F-4C's landing stop "about 3,000 ft", and "report which runways the F-4C's longer
// stop no longer fits"). Its line, D9, written in the plan before anything was built or flown:
//   "Reported, the runways the F-4C's longer stop no longer fits. The landing of D7 flown at each of the 27
//   runways' own heights (every runway is level; higher, it touches faster over the ground), with the brakes of
//   0.0.58 and with these: the stop beside the runway's length. A stop "fits" if a touchdown 1,000 ft in from the
//   end leaves it stopped on the runway. The runways that fitted with 0.0.58's brakes and no longer do are
//   listed, and those that did not fit before."
//                     Read as: the landing of tests/checkride/landing.js (the F-4C's 150 knot final with gear and
//                     full flaps, the Brakes on at the touch) over flat ground at the runway's height, which is
//                     what a level runway is. "The brakes of 0.0.58": the same flight started with part D's
//                     starting share as 1 (a start's `sets`), all of JSBSim's brake at every speed.
// Part D's second build (the owner's own rule, the same day, and his "What if I stop caring about 'realistic'
// ground roll distances? What if we start at 0.5?") keeps the report as line E9: the first build's stop of about
// 3,000 ft no longer fitted six runways (on record in the plan); this one is of about 2,100 ft.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { B26B } from '../src/sim/aircraft/b26b.js';
import { F35A } from '../src/sim/aircraft/f35a.js';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { KC135R } from '../src/sim/aircraft/kc135r.js';
import { SPAD13 } from '../src/sim/aircraft/spad13.js';
import { DT, Flight } from '../src/sim/game.js';
import { heightAt } from '../src/sim/ground.js';
import { FT, earthHeadingDeg, randomEnd, runwayEnds, runwayStart } from '../src/sim/world.js';
import { moduleWith } from './checkride/files.js';
import { landing } from './checkride/landing.js';
import { clamp, easedFrom, seen, stallAngle } from './checkride/simple-pilot.js';
import { flyOver, hawaii, index } from './tiles.js';

const KT = 1.6878, DEG = 180 / Math.PI;
const module = await moduleWith(F4C, 'weh');
/** Each airplane's JSBSim, loaded when first asked for: the F-4C's is the one above. */
const modules = new Map([[F4C, module]]);
const moduleOf = async (aircraft) => { if (!modules.has(aircraft)) modules.set(aircraft, await moduleWith(aircraft, 'weh')); return modules.get(aircraft); };
const source = hawaii();
const feet = (x, to = 10) => (Math.round(x / to) * to).toLocaleString('en-US');
const turn = (a) => ((a + 540) % 360) - 180;   // an angle as -180..180

/** Every runway end: 27 runways, both ends of each, each with its start and a name a pilot uses. */
const SHORT = { PHNL: 'Honolulu', PHKO: 'Kona', PHNG: 'Kaneohe Bay', PHDH: 'Kawaihapai (Dillingham)' };
const fieldName = (way) => SHORT[way.airport] ?? way.name.replace(/ (International )?Airport$| Army Airfield$/, '');
const ends = runwayEnds(index.runways).map((end) => { const at = runwayStart(end.way, end.from); return { ...end, at, name: `${fieldName(end.way)} ${at.runway.ident}` }; });
const find = (airport, ident) => ends.find((e) => e.way.airport === airport && e.at.runway.ident === ident);

/** Where a place is against a start's runway, feet: along it from the end behind, and right of its centreline. */
const against = (at, place) => {
  const { along, startBackFt } = at.runway, n = (place.north - at.north) / FT, e = (place.east - at.east) / FT;
  return { along: n * along.north + e * along.east + startBackFt, across: e * along.north - n * along.east };
};
/** A flight parked on a runway end, as the game starts one, its ground decoded first. */
async function parkedOn(end, options, aircraft = F4C) {
  await source.near(end.at.north, end.at.east);
  return Flight.start(await moduleOf(aircraft), aircraft, { at: end.at, terrain: source, ...options });
}

test('"parked on each of the 54 runway ends": every wheel on the ground, the centre of gravity within 0.05 ft of its standing height above that runway, under 0.1 knot, and JSBSim\'s heading within 0.01 degrees of the runway\'s own on the Earth', async () => {
  assert.equal(ends.length, 54, 'both ends of all 27 runways');
  const wheels = F4C.contacts.filter((name) => /wheel/.test(name)).toSorted();
  let low = Infinity, high = -Infinity, fastest = 0, heading = 0, mapOff = 0;
  for (const end of ends) {
    const { at, name } = end, flight = await parkedOn(end), here = flight.where(), r = seen(flight), standing = here.heightFt - at.heightFt, where = against(at, here);
    const knots = flight.value('velocities/vg-fps') / KT, off = Math.abs(turn(here.headingDeg - at.headingDeg));
    low = Math.min(low, standing); high = Math.max(high, standing); fastest = Math.max(fastest, knots); heading = Math.max(heading, off);
    mapOff = Math.max(mapOff, Math.abs(turn(at.runway.mapHeadingDeg - at.headingDeg)));
    assert.deepEqual(r.touching.toSorted(), wheels, `${name}: every wheel on the ground, and nothing else`);
    assert.ok(Math.abs(standing - F4C.standingFt) <= 0.05, `${name}: the centre of gravity ${standing.toFixed(3)} ft above the runway (it stands at ${F4C.standingFt})`);
    assert.ok(knots < 0.1, `${name}: ${knots} knots`);
    assert.ok(off <= 0.01, `${name}: JSBSim's heading ${here.headingDeg} against the runway's ${at.headingDeg}`);
    // It is where a start is: on the numbers 200 ft in, on the centreline, on the runway's own ground.
    assert.ok(Math.abs(where.along - 200) < 1 && Math.abs(where.across) < 0.5, `${name}: on the numbers`);
    assert.ok(Math.abs(heightAt(source, here.north, here.east) - at.heightFt) < 0.01, `${name}: the ground under it is the runway's height`);
    flight.dispose();
  }
  console.log(`  parked on all ${ends.length}: the centre of gravity ${low.toFixed(3)} to ${high.toFixed(3)} ft above the runway (it stands at ${F4C.standingFt}), ${fastest.toFixed(3)} kt at most, JSBSim's heading within ${heading.toFixed(4)} degrees of the runway's on the Earth (which is up to ${mapOff.toFixed(2)} degrees from its heading on the map)`);
});

/** Wings' centreline pilot on the ground: the pedals that steer toward the line (across in metres, off in degrees). Since milestone 4.5, pull request 8, on the rudder slider. */
const centreline = (kt, acrossM, offDeg) => clamp(-(0.05 * acrossM + 0.1 * offDeg) * (1 + (kt / 30) ** 2), -0.3, 0.3);

/**
 * The owner's takeoff from a runway end, crash override off, flown until 20 s after liftoff. `noseUp` is the
 * pitch held once it flies. With `fumble`, the rudder slider slips right from 30 to 45 knots and steers back after.
 * Another `aircraft` flies it from the numbers as the game parks that airplane; with `phoneLevel`, once it flies
 * the phone is level instead (the KC-135R's takeoff line, tests/kc135r-ground.test.js). With `stick`, a pilot of
 * its own in pitch, on the wheels and in the air (the B-26B's eased takeoff, tests/b26b-ground.test.js).
 */
async function takeoff(end, { noseUp = 10, fumble = false, aircraft = F4C, phoneLevel = false, stick = null } = {}) {
  const { at, name } = end, flight = await parkedOn(end, { crashOverride: false }, aircraft), angle = stallAngle(flight), from = against(at, flight.where());
  const out = { name, at, off: null, at50: null, after: null, touched: new Set(), widest: 0, nose: null };
  let clear = 0, candidate = null, where = from;
  await flyOver(flight, source, 120, (r) => {
    if (out.off && r.t >= out.off.t + 20) return false;
    const pitch = stick ? stick(r) : r.onWheels ? (r.kt > 80 ? 1 : 0) : phoneLevel ? 0 : clamp(0.08 * (noseUp - r.pitch) - 0.03 * r.pitchRate, -1, 1);
    const groundKt = flight.value('velocities/vg-fps') / KT;
    const rudder = !fumble || !r.onWheels ? 0 : groundKt > 30 && groundKt < 45 ? 0.15 : groundKt >= 45 ? centreline(groundKt, where.across * FT, turn(r.heading - at.headingDeg)) : 0;
    return { throttle: 1, brake: false, pitch, roll: 0, rudder };
  }, (r) => {
    where = against(at, flight.where());
    for (const point of r.touching) if (!/wheel/.test(point)) out.touched.add(point);
    if (r.onWheels) out.widest = Math.max(out.widest, Math.abs(where.across));
    if (!out.nose && r.kt > 30 && !r.touching.includes('nose wheel')) out.nose = r.kt;
    if (!out.off) {
      if (r.onWheels) { clear = 0; candidate = null; } else {
        if (clear === 0) candidate = { t: r.t, kt: r.kt, rollFt: where.along - from.along, leftFt: at.runway.lengthFt - where.along, across: where.across };
        if (++clear >= 1 / DT) out.off = candidate;
      }
    }
    if (out.off && !out.at50 && r.ft - at.heightFt - aircraft.standingFt >= 50) out.at50 = { kt: r.kt, leftFt: at.runway.lengthFt - where.along };
    if (out.off && r.t >= out.off.t + 20) out.after = { ...r, stalled: r.alpha > angle };
  });
  out.ended = flight.ended;
  out.touched = [...out.touched];
  out.stepsOutside = flight.stepsOutside;
  flight.dispose();
  return out;
}

const line = (o) => [
  o.name.padEnd(28), feet(o.at.runway.lengthFt).padStart(7), feet(o.at.heightFt).padStart(7), (o.nose ? Math.round(o.nose) : '-').toString().padStart(5),
  (o.off ? o.off.kt.toFixed(1) : '-').padStart(6), (o.off ? feet(o.off.rollFt) : 'never').padStart(7), (o.off ? feet(o.off.leftFt) : '-').padStart(7),
  (o.at50 ? feet(o.at50.leftFt) : 'never').padStart(8), (o.off ? Math.abs(o.off.across).toFixed(1) : '-').padStart(6),
  (o.after ? `${feet(o.after.agl)} ft, ${feet(o.after.fpm)} ft/min, ${o.after.kt.toFixed(0)} kt` : o.ended ? `ended: ${o.ended.reason} (${o.ended.point})` : '-').padStart(32),
  o.touched.length ? `  touched: ${o.touched.join(', ')}` : '',
].join(' ');
const HEAD = `${'runway end'.padEnd(28)} ${'length'.padStart(7)} ${'height'.padStart(7)} ${'nose'.padStart(5)} ${'off'.padStart(6)} ${'roll'.padStart(7)} ${'left'.padStart(7)} ${'left@50'.padStart(8)} ${'off cl'.padStart(6)} ${'20 s after liftoff'.padStart(32)}`;
const KEY = `  feet and knots. nose: the nosewheel lifts; off: liftoff; roll: ground roll from brakes off to liftoff; left: runway left at liftoff;
  left@50: runway left when the wheels are 50 ft above the runway (negative: past its end); off cl: feet from the centreline at liftoff.`;

test('"the owner\'s takeoff from each of the 54 ends, crash override off": within 5 ft of the centreline at liftoff and lifted off before the runway\'s end; from every end but Bradshaw\'s 09 nothing but wheels touches and 20 s after liftoff it is flying, climbing and not stalled; Bradshaw\'s 09 the same with the nose held 15 degrees up', async () => {
  const bradshaw = find('PHSF', '09'), all = [];
  for (const end of ends) all.push(await takeoff(end));
  const at15 = await takeoff(bradshaw, { noseUp: 15 });
  console.log(`\n  ${HEAD}\n${all.map((o) => `  ${line(o)}`).join('\n')}\n  ${line({ ...at15, name: `${at15.name}, nose 15 up` })}\n${KEY}`);
  const least = (f) => all.reduce((a, b) => (f(a) <= f(b) ? a : b));
  const short = least((o) => o.off.leftFt), tight = all.filter((o) => !o.at50 || o.at50.leftFt < 1000), good = all.filter((o) => o.after);
  console.log(`  ${all.length} runway ends. Liftoff at ${Math.min(...all.map((o) => o.off.kt)).toFixed(0)} to ${Math.max(...all.map((o) => o.off.kt)).toFixed(0)} kt after ${feet(Math.min(...all.map((o) => o.off.rollFt)))} to ${feet(Math.max(...all.map((o) => o.off.rollFt)))} ft; the least runway left at liftoff: ${feet(short.off.leftFt)} ft, ${short.name}; furthest from the centreline at liftoff: ${Math.max(...all.map((o) => Math.abs(o.off.across))).toFixed(2)} ft`);
  console.log(`  under 1,000 ft of runway left at 50 ft up on ${tight.length}: ${tight.map((o) => `${o.name} (${o.at50 ? feet(o.at50.leftFt) : 'never'})`).join(', ')}`);
  console.log(`  20 s after liftoff, at the least: ${feet(Math.min(...good.map((o) => o.after.agl)))} ft above the ground, ${feet(Math.min(...good.map((o) => o.after.fpm)))} ft/min, ${Math.min(...good.map((o) => o.after.kt)).toFixed(0)} kt`);
  const hnl = all.find((o) => o.name === 'Honolulu 08R');
  console.log(`  Honolulu 08R: the nosewheel lifts at ${hnl.nose.toFixed(0)} kt, off at ${hnl.off.kt.toFixed(1)} kt after ${feet(hnl.off.rollFt, 1)} ft`);
  assert.equal(all.length, 54);
  for (const o of all) {
    assert.ok(o.off, `${o.name}: it lifts off`);
    assert.ok(Math.abs(o.off.across) <= 5, `${o.name}: ${o.off.across} ft from the centreline at liftoff`);
    assert.ok(o.off.leftFt > 0, `${o.name}: lifted off before the runway's end (${o.off.leftFt} ft left)`);
    assert.equal(o.stepsOutside, 0, `${o.name}: no step outside its patch`);
  }
  const flew = (o, name = o.name) => {
    assert.deepEqual(o.touched, [], `${name}: nothing but wheels touches`);
    assert.equal(o.ended, null, `${name}: the flight goes on`);
    assert.ok(o.after && o.after.touching.length === 0 && o.after.fpm > 0 && !o.after.stalled, `${name}: 20 s after liftoff it is flying, climbing and not stalled`);
  };
  for (const o of all) if (o.name !== bradshaw.name) flew(o);
  flew(at15, 'Bradshaw 09, the nose held 15 degrees up');
  // Known before the line was written (docs/milestones/4.md, "One pilot finding"): at 10 degrees Bradshaw's 09 meets the ground that rises past its far end.
  const at10 = all.find((o) => o.name === bradshaw.name);
  console.log(`  Bradshaw 09 at 10 degrees: ${at10.ended ? `the flight ends ${(at10.ended.time - at10.off.t).toFixed(1)} s after liftoff: ${at10.ended.reason}, ${at10.ended.point}` : `it clears the rise${at10.touched.length ? `, touching ${at10.touched.join(', ')}` : ''}`}`);
  assert.ok(source.mostHeld <= 64, `never more than 64 tiles decoded (${source.mostHeld})`);
});

test('KC-135R, reported, no pass or fail (milestone 6, pull request 5): "The same takeoff from all 54 runway ends: the ground roll and runway left are reported, and the ends it cannot leave are listed."', async () => {
  // "The same takeoff": flaps 20, full power, full back tilt from 80 knots, the slider untouched; once it flies, the phone level. Crash override off.
  const all = [];
  for (const end of ends) all.push(await takeoff(end, { aircraft: KC135R, phoneLevel: true }));
  console.log(`\n  the KC-135R, 185,000 lb, flaps 20:\n  ${HEAD}\n${all.map((o) => `  ${line(o)}`).join('\n')}\n${KEY}`);
  assert.equal(all.length, 54);
  // An end it cannot leave: it is not off the ground before the runway's end, or the flight ends, or 20 s after liftoff it is not flying and climbing.
  const why = (o) => (!o.off ? 'never lifts off' : o.off.leftFt <= 0 ? `lifts off ${feet(-o.off.leftFt)} ft past the runway's end` : o.ended ? `the flight ends: ${o.ended.reason} (${o.ended.point})` : !o.after || o.after.touching.length || o.after.fpm <= 0 ? 'not flying and climbing 20 s after liftoff' : null);
  const cannot = all.filter(why), can = all.filter((o) => !why(o)), tight = can.filter((o) => !o.at50 || o.at50.leftFt < 0), scraped = all.filter((o) => o.touched.length);
  console.log(`  it leaves ${can.length} of the ${all.length} ends: liftoff at ${Math.min(...can.map((o) => o.off.kt)).toFixed(0)} to ${Math.max(...can.map((o) => o.off.kt)).toFixed(0)} kt after ${feet(Math.min(...can.map((o) => o.off.rollFt)))} to ${feet(Math.max(...can.map((o) => o.off.rollFt)))} ft, with ${feet(Math.min(...can.map((o) => o.off.leftFt)))} ft of runway left at the least`);
  console.log(`  the ends it cannot leave (${cannot.length}): ${cannot.map((o) => `${o.name} (${feet(o.at.runway.lengthFt)} ft: ${why(o)})`).join('; ') || 'none'}`);
  console.log(`  of those it leaves, past the runway's end before its wheels are 50 ft up (${tight.length}): ${tight.map((o) => `${o.name} (${o.at50 ? feet(o.at50.leftFt) : 'never'})`).join(', ') || 'none'}`);
  console.log(`  something besides its wheels touches at ${scraped.length}: ${scraped.map((o) => `${o.name} (${o.touched.join(', ')})`).join('; ') || 'none'}`);
  for (const o of all) assert.equal(o.stepsOutside, 0, `${o.name}: no step outside its patch`);
});

test('F-4C, reported, no pass or fail (milestone 6, feel round 1, D9 and E9): "the runways the F-4C\'s longer stop no longer fits": its landing at each of the 27 runways\' own heights, with the brakes of 0.0.58 and with these, the stop beside the runway\'s length', () => {
  const IN = 1000, ways = [...new Map(ends.map((end) => [end.way, end])).values()].toSorted((a, b) => a.at.runway.lengthFt - b.at.runway.lengthFt);
  assert.equal(ways.length, 27, 'each runway once');
  const rows = ways.map((end) => {
    const { lengthFt, ident, farIdent } = end.at.runway, heightFt = end.at.heightFt;
    const now = landing(module, F4C, { knots: 150, fieldFt: heightFt }), was = landing(module, F4C, { knots: 150, fieldFt: heightFt, sets: [['simple/brakes-start', 1]] });
    for (const l of [now, was]) assert.ok(l.ended === null && l.stopped && l.down.touching.every((name) => /main wheel/.test(name)), `${end.name}: it lands on its main wheels and stops`);
    return { name: `${fieldName(end.way)} ${ident}/${farIdent}`, lengthFt, heightFt, touchKt: now.down.groundKt, nowFt: now.ft, wasFt: was.ft, fits: IN + now.ft <= lengthFt, fitted: IN + was.ft <= lengthFt };
  });
  const cell = (x, width) => x.toString().padStart(width), left = (r, ft) => feet(r.lengthFt - IN - ft);
  console.log(`\n  the F-4C's landing off its 150 knot final, gear and full flaps, the Brakes on at the touch, at each runway's height:\n  ${'runway'.padEnd(34)} ${cell('length', 7)} ${cell('height', 7)} ${cell('touch', 6)} ${cell('0.0.58', 7)} ${cell('left', 7)} ${cell('now', 7)} ${cell('left', 7)}\n${rows.map((r) => `  ${r.name.padEnd(34)} ${cell(feet(r.lengthFt), 7)} ${cell(feet(r.heightFt), 7)} ${cell(r.touchKt.toFixed(0), 6)} ${cell(feet(r.wasFt), 7)} ${cell(left(r, r.wasFt), 7)} ${cell(feet(r.nowFt), 7)} ${cell(left(r, r.nowFt), 7)}${r.fits ? '' : r.fitted ? '  no longer fits' : '  did not fit before'}`).join('\n')}\n  feet and knots. touch: its speed over the ground at the touch; 0.0.58 and now: the stop from the touch, on all of JSBSim's brake at every speed and on brakes that build as it slows; left: the runway left beyond the stop after a touchdown ${feet(IN)} ft in (negative: off the end).`);
  const list = (some) => some.map((r) => `${r.name} (${feet(r.lengthFt)} ft${r.heightFt > 1000 ? `, ${feet(r.heightFt)} ft up` : ''}: a ${feet(r.nowFt)} ft stop)`).join('; ') || 'none';
  console.log(`  the stop: ${feet(Math.min(...rows.map((r) => r.nowFt)))} to ${feet(Math.max(...rows.map((r) => r.nowFt)))} ft (0.0.58: ${feet(Math.min(...rows.map((r) => r.wasFt)))} to ${feet(Math.max(...rows.map((r) => r.wasFt)))})`);
  console.log(`  it fitted with the brakes of 0.0.58 and no longer fits (${rows.filter((r) => r.fitted && !r.fits).length}): ${list(rows.filter((r) => r.fitted && !r.fits))}`);
  console.log(`  of those, the stop is longer than the whole runway at: ${rows.filter((r) => r.nowFt > r.lengthFt).map((r) => `${r.name} (by ${feet(r.nowFt - r.lengthFt)} ft)`).join(', ') || 'none'}`);
  console.log(`  it did not fit before (${rows.filter((r) => !r.fitted).length}): ${list(rows.filter((r) => !r.fitted))}`);
  console.log(`  it fits (${rows.filter((r) => r.fits).length}), the tightest: ${rows.filter((r) => r.fits).slice(0, 3).map((r) => `${r.name} (${left(r, r.nowFt)} ft left)`).join(', ')}`);
});

// Milestone 7, pull request 4 (docs/milestones/7.md, "PR 4. On its wheels, headless"). Two of its lines, both reports:
//   "The same takeoff from all 54 runway ends: reported, no line."   the takeoff of tests/b26b-ground.test.js: the
//                     flaps at 30 degrees as the game parks it, full power, full back tilt from 60 knots, eased to
//                     hold 8 degrees nose up (tests/checkride/simple-pilot.js, easedFrom), the slider untouched,
//                     crash override off.
//   "A landing off a 3° final at 122 knots with gear and flaps at 40° ... The distance is reported, and which
//   runways it fits."   the landing of tests/checkride/landing.js over flat ground at each runway's own height, as
//                     the F-4C's report above; "fits" as there: a touchdown 1,000 ft in leaves it stopped on the runway.
test('B-26B, reported, no pass or fail (milestone 7, pull request 4): "The same takeoff from all 54 runway ends"; and its landing off a 122 knot final at each of the 27 runways\' own heights: "which runways it fits"', async () => {
  const all = [];
  for (const end of ends) all.push(await takeoff(end, { aircraft: B26B, stick: easedFrom(60, 8) }));
  console.log(`\n  the B-26B, 32,100 lb, flaps 30, eased to 8 degrees nose up:\n  ${HEAD}\n${all.map((o) => `  ${line(o)}`).join('\n')}\n${KEY}`);
  assert.equal(all.length, 54);
  const why = (o) => (!o.off ? 'never lifts off' : o.off.leftFt <= 0 ? `lifts off ${feet(-o.off.leftFt)} ft past the runway's end` : o.ended ? `the flight ends: ${o.ended.reason} (${o.ended.point})` : !o.after || o.after.touching.length || o.after.fpm <= 0 ? 'not flying and climbing 20 s after liftoff' : null);
  const cannot = all.filter(why), can = all.filter((o) => !why(o)), tight = can.filter((o) => !o.at50 || o.at50.leftFt < 0), scraped = all.filter((o) => o.touched.length);
  console.log(`  it leaves ${can.length} of the ${all.length} ends: liftoff at ${Math.min(...can.map((o) => o.off.kt)).toFixed(0)} to ${Math.max(...can.map((o) => o.off.kt)).toFixed(0)} kt after ${feet(Math.min(...can.map((o) => o.off.rollFt)))} to ${feet(Math.max(...can.map((o) => o.off.rollFt)))} ft, with ${feet(Math.min(...can.map((o) => o.off.leftFt)))} ft of runway left at the least`);
  console.log(`  the ends it cannot leave (${cannot.length}): ${cannot.map((o) => `${o.name} (${feet(o.at.runway.lengthFt)} ft: ${why(o)})`).join('; ') || 'none'}`);
  console.log(`  of those it leaves, past the runway's end before its wheels are 50 ft up (${tight.length}): ${tight.map((o) => `${o.name} (${o.at50 ? feet(o.at50.leftFt) : 'never'})`).join(', ') || 'none'}`);
  console.log(`  something besides its wheels touches at ${scraped.length}: ${scraped.map((o) => `${o.name} (${o.touched.join(', ')})`).join('; ') || 'none'}`);
  for (const o of all) assert.equal(o.stepsOutside, 0, `${o.name}: no step outside its patch`);
  // The landing, at each runway's height.
  const IN = 1000, ways = [...new Map(ends.map((end) => [end.way, end])).values()].toSorted((a, b) => a.at.runway.lengthFt - b.at.runway.lengthFt), m = await moduleOf(B26B);
  assert.equal(ways.length, 27, 'each runway once');
  const rows = ways.map((end) => {
    const { lengthFt, ident, farIdent } = end.at.runway, heightFt = end.at.heightFt, l = landing(m, B26B, { knots: 122, fieldFt: heightFt });
    assert.ok(l.ended === null && l.stopped && l.down.touching.every((name) => /main wheel/.test(name)), `${end.name}: it lands on its main wheels and stops`);
    return { name: `${fieldName(end.way)} ${ident}/${farIdent}`, lengthFt, heightFt, touchKt: l.down.groundKt, ft: l.ft, fits: IN + l.ft <= lengthFt };
  });
  const cell = (x, width) => x.toString().padStart(width);
  console.log(`\n  the B-26B's landing off its 122 knot final, gear and flaps at 40 degrees, the Brakes on at the touch, at each runway's height:\n  ${'runway'.padEnd(34)} ${cell('length', 7)} ${cell('height', 7)} ${cell('touch', 6)} ${cell('stop', 7)} ${cell('left', 7)}\n${rows.map((r) => `  ${r.name.padEnd(34)} ${cell(feet(r.lengthFt), 7)} ${cell(feet(r.heightFt), 7)} ${cell(r.touchKt.toFixed(0), 6)} ${cell(feet(r.ft), 7)} ${cell(feet(r.lengthFt - IN - r.ft), 7)}${r.fits ? '' : '  does not fit'}`).join('\n')}\n  feet and knots. touch: its speed over the ground at the touch; stop: from the touch; left: the runway left beyond the stop after a touchdown ${feet(IN)} ft in (negative: off the end).`);
  console.log(`  the stop: ${feet(Math.min(...rows.map((r) => r.ft)))} to ${feet(Math.max(...rows.map((r) => r.ft)))} ft; it fits ${rows.filter((r) => r.fits).length} of the ${rows.length} runways; not: ${rows.filter((r) => !r.fits).map((r) => `${r.name} (${feet(r.lengthFt)} ft)`).join(', ') || 'none'}; the tightest that fit: ${rows.filter((r) => r.fits).slice(0, 3).map((r) => `${r.name} (${feet(r.lengthFt - IN - r.ft)} ft left)`).join(', ')}`);
});

// Milestone 8, pull request 5 (docs/milestones/8.md, "PR 5. On its wheels: takeoff, landing, the handover"). Two of its
// lines, both reports:
//   "The same takeoff at MIL, and from all 54 runway ends: reported."   the takeoff of tests/f35a-ground.test.js: full
//                     afterburner, full back tilt from 100 knots to the liftoff; once it flies, a hand that holds the
//                     nose 10 degrees up (held full back it goes straight up, which tells nothing of a runway); the
//                     slider untouched, crash override off. With its FCS, as the game flies it.
//   "A landing off a 3° final at 150 knots ... The stop is reported, and which runways it fits."   the landing of
//                     tests/f35a-ground.test.js (its own flare: idle and the nose 5 degrees higher from 30 ft up) over
//                     flat ground at each runway's own height; "fits" as the F-4C's: a touchdown 1,000 ft in leaves it
//                     stopped on the runway.
test('F-35A, reported, no pass or fail (milestone 8, pull request 5): "The same takeoff ... from all 54 runway ends"; and its landing off a 150 knot final at each of the 27 runways\' own heights: "which runways it fits"', async () => {
  const all = [], stick = (r) => (r.onWheels ? (r.kt >= 100 ? 1 : 0) : clamp(0.08 * (10 - r.pitch) - 0.03 * r.pitchRate, -1, 1));
  for (const end of ends) all.push(await takeoff(end, { aircraft: F35A, stick }));
  console.log(`\n  the F-35A, 40,000 lb, full afterburner, full back tilt from 100 kt, then 10 degrees nose up:\n  ${HEAD}\n${all.map((o) => `  ${line(o)}`).join('\n')}\n${KEY}`);
  assert.equal(all.length, 54);
  const why = (o) => (!o.off ? 'never lifts off' : o.off.leftFt <= 0 ? `lifts off ${feet(-o.off.leftFt)} ft past the runway's end` : o.ended ? `the flight ends: ${o.ended.reason} (${o.ended.point})` : !o.after || o.after.touching.length || o.after.fpm <= 0 ? 'not flying and climbing 20 s after liftoff' : null);
  const cannot = all.filter(why), can = all.filter((o) => !why(o)), tight = can.filter((o) => !o.at50 || o.at50.leftFt < 0), scraped = all.filter((o) => o.touched.length);
  console.log(`  it leaves ${can.length} of the ${all.length} ends: the nosewheel off at ${Math.min(...can.map((o) => o.nose)).toFixed(0)} to ${Math.max(...can.map((o) => o.nose)).toFixed(0)} kt, liftoff at ${Math.min(...can.map((o) => o.off.kt)).toFixed(0)} to ${Math.max(...can.map((o) => o.off.kt)).toFixed(0)} kt after ${feet(Math.min(...can.map((o) => o.off.rollFt)))} to ${feet(Math.max(...can.map((o) => o.off.rollFt)))} ft, with ${feet(Math.min(...can.map((o) => o.off.leftFt)))} ft of runway left at the least`);
  console.log(`  the ends it cannot leave (${cannot.length}): ${cannot.map((o) => `${o.name} (${feet(o.at.runway.lengthFt)} ft: ${why(o)})`).join('; ') || 'none'}`);
  console.log(`  of those it leaves, past the runway's end before its wheels are 50 ft up (${tight.length}): ${tight.map((o) => `${o.name} (${o.at50 ? feet(o.at50.leftFt) : 'never'})`).join(', ') || 'none'}`);
  console.log(`  something besides its wheels touches at ${scraped.length}: ${scraped.map((o) => `${o.name} (${o.touched.join(', ')})`).join('; ') || 'none'}`);
  for (const o of all) assert.equal(o.stepsOutside, 0, `${o.name}: no step outside its patch`);
  // The landing, at each runway's height.
  const IN = 1000, ways = [...new Map(ends.map((end) => [end.way, end])).values()].toSorted((a, b) => a.at.runway.lengthFt - b.at.runway.lengthFt), m = await moduleOf(F35A);
  assert.equal(ways.length, 27, 'each runway once');
  const rows = ways.map((end) => {
    const { lengthFt, ident, farIdent } = end.at.runway, heightFt = end.at.heightFt, l = landing(m, F35A, { knots: 150, flareFt: 30, flareDeg: 5, fieldFt: heightFt });
    assert.ok(l.ended === null && l.stopped && l.down.touching.every((name) => /main wheel/.test(name)), `${end.name}: it lands on its main wheels and stops`);
    return { name: `${fieldName(end.way)} ${ident}/${farIdent}`, lengthFt, heightFt, touchKt: l.down.groundKt, sinkFpm: l.touchdowns[0]?.sinkFpm ?? NaN, ft: l.ft, fits: IN + l.ft <= lengthFt };
  });
  const cell = (x, width) => x.toString().padStart(width);
  console.log(`\n  the F-35A's landing off its 150 knot final, the Brakes on at the touch, at each runway's height:\n  ${'runway'.padEnd(34)} ${cell('length', 7)} ${cell('height', 7)} ${cell('touch', 6)} ${cell('sink', 6)} ${cell('stop', 7)} ${cell('left', 7)}\n${rows.map((r) => `  ${r.name.padEnd(34)} ${cell(feet(r.lengthFt), 7)} ${cell(feet(r.heightFt), 7)} ${cell(r.touchKt.toFixed(0), 6)} ${cell(r.sinkFpm.toFixed(0), 6)} ${cell(feet(r.ft), 7)} ${cell(feet(r.lengthFt - IN - r.ft), 7)}${r.fits ? '' : '  does not fit'}`).join('\n')}\n  feet, knots and ft/min. touch: its speed over the ground at the touch; sink: its sink rate there; stop: from the touch; left: the runway left beyond the stop after a touchdown ${feet(IN)} ft in (negative: off the end)`);
  console.log(`  the stop: ${feet(Math.min(...rows.map((r) => r.ft)))} to ${feet(Math.max(...rows.map((r) => r.ft)))} ft; it fits ${rows.filter((r) => r.fits).length} of the ${rows.length} runways; not: ${rows.filter((r) => !r.fits).map((r) => `${r.name} (${feet(r.lengthFt)} ft)`).join(', ') || 'none'}; the tightest that fit: ${rows.filter((r) => r.fits).slice(0, 3).map((r) => `${r.name} (${feet(r.lengthFt - IN - r.ft)} ft left)`).join(', ')}`);
});

// Milestone 10, pull request 5 (docs/milestones/10.md, "PR 5: on its wheels and skid, headless"). One of its lines:
//   "Off a 65 knot final, wheels first: it stops on its skid ... within 1,900 ft, so it fits all 27 runways from a
//   touch 1,000 ft in."
//                     Read as: the landing of tests/spad13-ground.test.js (the fleet's, off a 65 knot final, idle from
//                     50 ft up, then the phone level; it has no brakes) over flat ground at each runway's own height;
//                     "fits" as the F-4C's: a touchdown 1,000 ft in leaves it stopped on the runway. The 1,900 ft are
//                     held at sea level there; here, that it fits all 27. Reported with it, no pass or fail: its
//                     takeoff (tests/spad13-ground.test.js: the tail raised, then eased to 8 degrees nose up from 45
//                     knots) from all 54 ends.
test('SPAD XIII (milestone 10, pull request 5): its landing off a 65 knot final at each of the 27 runways\' own heights: "it fits all 27 runways from a touch 1,000 ft in"; reported, no pass or fail: its takeoff with the tail raised from all 54 runway ends', async () => {
  const all = [], eased = (deg, r) => clamp(0.25 * (deg - r.pitch) - 0.06 * r.pitchRate, -1, 1), stick = (r) => (r.onWheels && r.touching.includes('tail skid wheel') ? -1 : eased(r.kt >= 45 ? 8 : 3, r));
  for (const end of ends) all.push(await takeoff(end, { aircraft: SPAD13, stick }));
  console.log(`\n  the SPAD XIII, 1,852 lb, full throttle, the tail raised, then eased to 8 degrees nose up from 45 kt:\n  ${HEAD}\n${all.map((o) => `  ${line(o)}`).join('\n')}\n${KEY}\n  (it has no nosewheel: "nose" says nothing here)`);
  assert.equal(all.length, 54);
  const why = (o) => (!o.off ? 'never lifts off' : o.off.leftFt <= 0 ? `lifts off ${feet(-o.off.leftFt)} ft past the runway's end` : o.ended ? `the flight ends: ${o.ended.reason} (${o.ended.point})` : !o.after || o.after.touching.length || o.after.fpm <= 0 ? 'not flying and climbing 20 s after liftoff' : null);
  const cannot = all.filter(why), can = all.filter((o) => !why(o)), scraped = all.filter((o) => o.touched.length);
  console.log(`  it leaves ${can.length} of the ${all.length} ends: liftoff at ${Math.min(...can.map((o) => o.off.kt)).toFixed(0)} to ${Math.max(...can.map((o) => o.off.kt)).toFixed(0)} kt after ${feet(Math.min(...can.map((o) => o.off.rollFt)))} to ${feet(Math.max(...can.map((o) => o.off.rollFt)))} ft, with ${feet(Math.min(...can.map((o) => o.off.leftFt)))} ft of runway left at the least`);
  console.log(`  the ends it cannot leave (${cannot.length}): ${cannot.map((o) => `${o.name} (${feet(o.at.runway.lengthFt)} ft: ${why(o)})`).join('; ') || 'none'}`);
  console.log(`  something besides its wheels and skid touches at ${scraped.length}: ${scraped.map((o) => `${o.name} (${o.touched.join(', ')})`).join('; ') || 'none'}`);
  for (const o of all) assert.equal(o.stepsOutside, 0, `${o.name}: no step outside its patch`);
  // The landing, at each runway's height.
  const IN = 1000, ways = [...new Map(ends.map((end) => [end.way, end])).values()].toSorted((a, b) => a.at.runway.lengthFt - b.at.runway.lengthFt), m = await moduleOf(SPAD13);
  assert.equal(ways.length, 27, 'each runway once');
  const rows = ways.map((end) => {
    const { lengthFt, ident, farIdent } = end.at.runway, heightFt = end.at.heightFt, l = landing(m, SPAD13, { knots: 65, brake: false, fieldFt: heightFt });
    assert.ok(l.ended === null && l.stopped && l.down.touching.every((name) => /main wheel/.test(name)), `${end.name}: it lands on its main wheels and stops`);
    return { name: `${fieldName(end.way)} ${ident}/${farIdent}`, lengthFt, heightFt, touchKt: l.down.groundKt, ft: l.ft, fits: IN + l.ft <= lengthFt };
  });
  const cell = (x, width) => x.toString().padStart(width);
  console.log(`\n  the SPAD XIII's landing off its 65 knot final, no brakes, the phone level after the touch, at each runway's height:\n  ${'runway'.padEnd(34)} ${cell('length', 7)} ${cell('height', 7)} ${cell('touch', 6)} ${cell('stop', 7)} ${cell('left', 7)}\n${rows.map((r) => `  ${r.name.padEnd(34)} ${cell(feet(r.lengthFt), 7)} ${cell(feet(r.heightFt), 7)} ${cell(r.touchKt.toFixed(0), 6)} ${cell(feet(r.ft), 7)} ${cell(feet(r.lengthFt - IN - r.ft), 7)}${r.fits ? '' : '  does not fit'}`).join('\n')}\n  feet and knots. touch: its speed over the ground at the touch; stop: from the touch; left: the runway left beyond the stop after a touchdown ${feet(IN)} ft in (negative: off the end).`);
  console.log(`  the stop: ${feet(Math.min(...rows.map((r) => r.ft)))} to ${feet(Math.max(...rows.map((r) => r.ft)))} ft; it fits ${rows.filter((r) => r.fits).length} of the ${rows.length} runways; the tightest: ${rows.slice(0, 3).map((r) => `${r.name} (${feet(r.lengthFt - IN - r.ft)} ft left)`).join(', ')}`);
  assert.deepEqual(rows.filter((r) => !r.fits).map((r) => r.name), [], 'it fits all 27 runways from a touch 1,000 ft in');
});

test('"tilt holds the centreline", with the slider in the tilt\'s place: at Princeville, a little right slider from 30 to 45 knots pushes the jet more than 1 m off the centreline; steered back, its main wheels never leave the 60 ft runway', async () => {
  const end = find('HI01', '05'), slipped = await takeoff(end, { fumble: true }), half = end.at.runway.widthFt / 2 - 2.7 / FT;
  console.log(`  ${slipped.name} (${end.at.runway.widthFt.toFixed(0)} ft wide), a little right slider from 30 to 45 kt: strays ${slipped.widest.toFixed(1)} ft from the centreline (the main wheels reach the edge at ${half.toFixed(1)}), is ${Math.abs(slipped.off.across).toFixed(1)} ft from it at liftoff`);
  assert.ok(Math.abs(end.at.runway.widthFt - 60) < 1, 'Princeville is 60 ft wide');
  assert.ok(slipped.widest * FT > 1, 'the slip does push it more than 1 m off the centreline');
  assert.ok(slipped.widest < half, 'its main wheels never leave the runway');
  assert.ok(slipped.off && slipped.ended === null && slipped.touched.length === 0, 'and it takes off');
});

test('a runway end as a start: 200 ft in, pointing down the runway, its heading worked out on the Earth; a random one, never the last', () => {
  const all = runwayEnds(index.runways);
  assert.equal(all.length, 54);
  assert.equal(new Set(all.map((e) => `${e.way.airport} ${e.way.ends[e.from].ident}`)).size, 54, 'each end once');
  // Wings' lines. The dice at every value they can show: each end comes up, evenly.
  const first = Array.from({ length: 5400 }, (_, k) => randomEnd(all, null, () => (k + 0.5) / 5400));
  for (const end of all) assert.equal(first.filter((e) => e === end).length, 100, 'every end is as likely as any other');
  for (const last of all) {
    const next = new Set(Array.from({ length: 530 }, (_, k) => randomEnd(all, last, () => (k + 0.5) / 530)));
    assert.ok(!next.has(last) && next.size === 53, 'a new runway end every time');
  }
  assert.ok(all.includes(randomEnd(all, null, () => 0.999999999)), 'the dice never run off the end of the list');
  // The two ends of a runway start 200 ft in from opposite ends, facing each other.
  const way = index.runways.find((w) => w.airport === 'PHNL' && w.ends[0].ident === '08R'), a = runwayStart(way, 0), b = runwayStart(way, 1);
  assert.deepEqual([a.runway.ident, a.runway.farIdent, b.runway.ident], ['08R', '26L', '26L']);
  assert.ok(Math.abs(Math.abs(a.headingDeg - b.headingDeg) - 180) < 0.01, '08R and 26L point opposite ways');
  assert.ok(Math.abs(Math.hypot(a.north - b.north, a.east - b.east) / FT - (a.runway.lengthFt - 400)) < 0.1, 'and start a runway apart, less 200 ft at each end');
  assert.ok(Math.abs(a.north) < 0.01 && Math.abs(a.east - 200 * FT) < 0.01 && Math.abs(a.heightFt - index.start.height / FT) < 1e-9, '8R\'s start is 200 ft east of the world\'s origin, at the runway\'s height');
  // The heading on the Earth: north, east, south and west are themselves; a diagonal is up to a quarter of a degree off the map's.
  for (const heading of [0, 90, 180, 270]) assert.ok(Math.abs(turn(earthHeadingDeg(heading, 30000, -50000) - heading)) < 1e-9);
  const most = Math.max(...ends.map((e) => Math.abs(turn(e.at.headingDeg - e.at.runway.mapHeadingDeg))));
  assert.ok(most > 0.2 && most < 0.3, `the most a runway's two headings differ: ${most} degrees`);
});

// Milestone 4, pull request 8 (docs/milestones/4.md, "Random runway"). Its "done" lines, written before the run:
//   "of 1,000 picks none repeats the one before and all 54 ends come up"   the app's chain (src/main.js, nextStart):
//                     each pick from all 54 ends, never the one before, the first after 8R, where every visit's
//                     first flight is parked; the dice are a fixed sequence, so the line is the same on every run.
//   "a start is made only on ground that has loaded"   on every one of the 54 ends, Flight.start over Hawaii with
//                     nothing decoded makes no flight; once the ground round a random end is read, it parks there.
test('random runway: of 1,000 picks none repeats the one before, and all 54 ends come up', () => {
  const all = runwayEnds(index.runways), home = all.find((e) => e.way.airport === index.start.airport && e.way.ends[e.from].ident === index.start.ident);
  let seed = 20261206;
  const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;   // Park and Miller's
  let last = home, repeats = 0;
  const cameUp = new Map();
  for (let k = 0; k < 1000; k++) {
    const next = randomEnd(all, last, dice);
    if (next === last) repeats++;
    cameUp.set(next, (cameUp.get(next) ?? 0) + 1);
    last = next;
  }
  const counts = [...cameUp.values()];
  console.log(`  1,000 picks: ${repeats} repeats of the one before; ${cameUp.size} of ${all.length} ends came up, each ${Math.min(...counts)} to ${Math.max(...counts)} times`);
  assert.equal(repeats, 0, 'none repeats the one before');
  assert.equal(cameUp.size, 54, 'all 54 ends come up');
});

test('random runway: a start is made only on ground that has loaded', async () => {
  const fresh = hawaii();
  for (const end of ends) assert.equal(Flight.start(module, F4C, { at: end.at, terrain: fresh }), null, `${end.name}: no flight before its ground is read`);
  const picked = randomEnd(ends, find('PHNL', '08R'), () => 0.37);
  await fresh.near(picked.at.north, picked.at.east);
  const flight = Flight.start(module, F4C, { at: picked.at, terrain: fresh }), here = flight?.where();
  assert.ok(flight && Math.hypot(here.north - picked.at.north, here.east - picked.at.east) / FT < 1, `${picked.name}: once its ground is read, parked on its numbers`);
  console.log(`  no flight on any of the 54 ends before its ground is read; then parked on ${picked.name}`);
  flight.dispose();
});
