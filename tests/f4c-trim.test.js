// The F-4C's afterburner trim: milestone 4.5, pull request 5 (docs/milestones/4.5.md; issue #75). The owner's
// answer (7 December 2026): phone level holds 350 knots clean and 450 in full afterburner; only the clean trim
// speed moves, the flaps' two keep theirs; and it moves with the afterburner itself as it lights and goes out
// (about 0.6 s), with no easing of its own. It is the airplane's rigging, FSG's own: no real F-4 has it. The
// number is in aircraft/f4c/f4c.xml, the rule in aircraft/simple/ (controls.xml, "Trim"; aero.xml).
//
// This file holds the pull request's "done" lines. Each was written in the plan before anything was built and is
// not changed after a result; each test is named for its line, in the line's words. ("Every line of the three
// test files is still met, unchanged" is those files themselves: tests/f4c.test.js, f4c-feel.test.js and
// f4c-ground.test.js.)
//
// How each line is read, where its words leave a choice (the plain reading, as the planning flights flew it):
//   "at MIL and at any dry power"   the throttle at 30%, 50%, 70% and MIL (80%), held 8 s, and at idle.
//   "the afterburner given"   the mean of the two engines' fcs/afterburner-norm, read after the same step.
//   "at every step from MIL to full throttle"   2 s at MIL, the throttle slammed to full, 6 s more; and back, 7 s.
//   "the takeoff"     Wings' test pilot, as tests/f4c.test.js and f4c-feel.test.js fly it (simple-pilot.js, takeoff).
//   "go-around ... hands still for 5 s"   from steady hands on a 3 degree final at 150 knots with gear and full
//                     flaps (tilt-pilot.js, settledOnPath): the throttle slammed to full, the stick held where it
//                     was, the gear and flaps left down, the wings held level; the least and the most g in 5 s.
//   "a level run from 350 knots in full afterburner"   from level flight at 350 knots at 500 ft the throttle is
//                     slammed to full and the height held by the checkride's level pilot (simple-pilot.js); "the
//                     stick that holds level flight at 450 knots" is his stick at the step the speed passes 450.
//   "lean for level flight at 740 knots"   the same run, at the step the speed passes 740: 740 knots is flown
//                     only in afterburner. The lean is the phone's: 2 degrees of dead zone and 23 more for all
//                     of the stick (tilt-pilot.js, tiltForPitchStick). "At 450 and 600 knots, dry": level and
//                     steady by JSBSim's own trim, as tests/f4c-reported.test.js has always measured it.
//   "full back tilt at 600 knots in full afterburner"   the level run again, from 500 knots at 2,000 ft; at 600
//                     knots, both afterburners all the way in, the stick goes full back for 3 s: the most g.
//   "a simple airplane with no afterburner needs no new number"   the F-4C's file with its afterburner trim
//                     speed and the system that reads it taken out: the same takeoff, and a minute hands off.
//
// One result is kept on record. Built first with the forward trim as a fixed share of the forward stick, the lean
// at 740 knots read 9.69 degrees against the line's 9.5: not met. As built, the forward trim is a fixed
// stabilator angle, as a real trim is, so it is a larger share of the stick the faster the airplane goes
// (aircraft/simple/controls.xml, simple/stick-neutral), and the lean reads 8.5. The planning flights' own figures
// say that is how they were flown: with it the reported figures at the foot come out as section 1 has them (0.51 g
// and 100 ft lost against 0.50 and 102; 1.82 g and 225 ft gained against 1.81 and 229).
//
// Every measured number is printed and kept in jsbsim/build/results/checkride-f4c-trim.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { DT, Flight } from '../src/sim/game.js';
import { bitEqual, classB, fmt } from '../jsbsim/tests/lib/compare.js';
import { Report } from '../jsbsim/tests/lib/harness.js';
import { VARIANTS, loadVariant } from '../jsbsim/tests/lib/node.js';
import { bytesOf, moduleWith, mount } from './checkride/files.js';
import * as P from './checkride/simple-pilot.js';
import { JUDGED, flyNative, flyWasm } from './checkride/tape.js';
import { settledOnPath, tiltForPitchStick } from './checkride/tilt-pilot.js';

const A = F4C, MIL = A.mil;
const f0 = (x) => x.toFixed(0), f1 = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2);
/** A pitch stick (back positive) as the lean of the phone that holds it, degrees, forward positive. */
const leanOf = (stick) => -tiltForPitchStick(stick);
const lean = (stick) => `${f2(Math.abs(leanOf(stick)))} degrees ${stick > 0 ? 'back' : 'forward'} (${f1(Math.abs(stick) * 100)}% of the stick)`;
const file = bytesOf(A, A.files[0]).toString();
const declared = (name) => Number(file.match(new RegExp(`<property value="([^"]+)"> ${name} </property>`))[1]);
const CLEAN = declared('simple/trim-speed-kt'), BURNER = Number(file.match(/<property value="([^"]+)"> fcs\/afterburner-trim-speed-kt <\/property>/)[1]), HALF = declared('simple/trim-speed-half-flaps-kt'), LANDING = declared('simple/trim-speed-landing-kt');

const report = new Report('checkride-f4c-trim');
test.after(() => report.save());
const say = (line) => report.line(`  ${line}`);
const loaded = {};
const module = (variant = 'weh') => (loaded[variant] ??= moduleWith(A, variant));
/** The afterburner the engines give, their mean, and the trim speed now. */
const given = (flight) => (flight.get('fcs/afterburner-norm') + flight.get('fcs/afterburner-norm[1]')) / 2;
const trimSpeed = (flight) => flight.get('simple/trim-speed-now-kt');

test('f4c trim: "Read back, flaps up: the trim speed is 350 knots at MIL and at any dry power, and 450 with both afterburners fully lit. At 1/2 and Full it is 203.3 and 153.7 whatever the afterburner."', async () => {
  const m = await module();
  assert.deepEqual([CLEAN, BURNER, HALF, LANDING], [350, 450, 203.3, 153.7], 'the file\'s four trim speeds');
  for (const [name, flaps, gear, dry, lit] of [['up', 0, false, 350, 450], ['1/2', 0.5, true, 203.3, 203.3], ['Full', 1, true, 153.7, 153.7]]) {
    const read = [];
    for (const throttle of [0, 0.3, 0.5, 0.7, MIL, 0.9, 1]) {
      const flight = P.inTheAir(m, A, 3000, 250, { controls: { gear, flaps } }), stick = flight.trimmed.pitch;
      P.fly(flight, 8, (r) => ({ throttle, pitch: stick, roll: P.wingsLevel(r) }));
      read.push({ throttle, afterburner: given(flight), speed: trimSpeed(flight), copilot: flight.get('fcs/pitch-trim-cmd-norm') });
      flight.dispose();
    }
    say(`flaps ${name}: ${read.map((r) => `throttle ${f0(r.throttle * 100)}% (afterburner ${f2(r.afterburner)}): ${r.speed} kt`).join('; ')}`);
    for (const r of read) {
      if (r.throttle <= MIL) { assert.equal(r.afterburner, 0, 'no afterburner at MIL or below'); assert.equal(r.speed, dry, `flaps ${name}, throttle ${r.throttle}: ${r.speed} kt`); }
      if (r.throttle === 1) { assert.equal(r.afterburner, 1, 'both afterburners all the way in'); assert.equal(r.speed, lit, `flaps ${name}, full afterburner: ${r.speed} kt`); }
      if (flaps > 0) assert.equal(r.speed, dry, `flaps ${name}: the flaps' own, whatever the afterburner (${r.afterburner})`);
      assert.equal(r.copilot, 0, 'the copilot writes no trim');
    }
    const part = read.find((r) => r.throttle === 0.9);
    assert.ok(part.afterburner > 0.4 && part.afterburner < 0.6, 'half afterburner at 90% throttle');
    if (flaps === 0) assert.equal(part.speed, CLEAN + (BURNER - CLEAN) * part.afterburner, 'and part of the way with part of the afterburner');
  }
  assert.deepEqual(A.assists.trim.sets, [['fcs/pitch-trim-cmd-norm', 0]], 'the copilot still holds the pitch trim at zero, and nothing else');
});

test('f4c trim: "It moves with the afterburner and has no lag of its own: at every step from MIL to full throttle the trim speed is 350 plus 100 times the afterburner given."', async () => {
  for (const variant of VARIANTS) {
    const flight = P.inTheAir(await module(variant), A, 3000, 400), stick = flight.trimmed.pitch, seen = { steps: 0, part: 0, most: 0, to63: null, out63: null };
    const run = (seconds, throttle, mark) => {
      for (let k = 0; k < Math.round(seconds / DT); k++) {
        flight.fly({ throttle, pitch: stick });
        assert.equal(flight.step(1), 0);
        const afterburner = given(flight), speed = trimSpeed(flight);
        assert.equal(speed, 350 + 100 * afterburner, `${variant}, step ${seen.steps}: ${speed} kt with the afterburner at ${afterburner}`);
        seen.steps++; seen.most = Math.max(seen.most, afterburner);
        if (afterburner > 0 && afterburner < 1) seen.part++;
        mark(afterburner, (k + 1) * DT);
      }
    };
    let lit = null;
    run(2, MIL, (a) => assert.equal(a, 0));
    run(6, 1, (a, t) => { if (a > 0) lit ??= t; if (seen.to63 === null && a >= 0.632) seen.to63 = t - lit; });
    assert.equal(given(flight), 1, 'all the way in');
    run(7, MIL, (a, t) => { if (seen.out63 === null && a <= 0.368) seen.out63 = t; });
    assert.equal(given(flight), 0, 'all the way out');
    flight.dispose();
    say(`${variant}: from MIL to full throttle and back, ${seen.steps} steps, ${seen.part} of them with the afterburner part in: the trim speed is 350 plus 100 times the afterburner given at every one, to the last digit; 63% of the way to 450 kt ${f2(seen.to63)} s after it lights, 63% of the way back ${f2(seen.out63)} s after the throttle comes back`);
    assert.ok(seen.part > 100, 'the afterburner was seen on its way in and out');
    assert.ok(seen.to63 > 0.5 && seen.to63 < 0.7 && seen.out63 > 0.5 && seen.out63 < 0.7, 'about 0.6 s each way: the afterburner\'s own time, and no more');
  }
});

/** The F-4C's file without its afterburner trim: no number for it, and no system that reads it. */
function withoutTheTrim() {
  const number = /<property value="450"> fcs\/afterburner-trim-speed-kt <\/property>\n/, system = /<channel name="Afterburner trim">[^]*?<\/channel>\n/;
  assert.equal(file.split(number).length, 2, 'the file declares the number once');
  assert.equal(file.split(system).length, 2, 'and has the one system that reads it');
  const text = file.replace(number, '').replace(system, '');
  assert.ok(!/afterburner-trim|trim-speed-rise-kt/.test(text.replace(/<!--[^]*?-->/g, '')), 'nothing in the scratch file names the afterburner trim');
  return text;
}

test('f4c trim: "Takeoff on 1/2 flaps in full afterburner: nosewheel off and liftoff within 0.5 knot of 148.4 and 177.9." and "A simple airplane with no afterburner needs no new number: a scratch copy of the F-4C\'s file without it loads and flies."', async () => {
  const t = P.takeoff(await module(), A, P.wingsTakeoffPilot, { flaps: 0.5 });
  say(`the takeoff, 1/2 flaps, full afterburner: the nosewheel off at ${f2(t.nose.kt)} kt, airborne at ${f2(t.off.kt)} kt with the nose ${f1(t.off.pitch)} degrees up (the line: within 0.5 of 148.4 and 177.9)`);
  assert.ok(Math.abs(t.nose.kt - 148.4) <= 0.5, `the nosewheel off at ${t.nose.kt} kt`);
  assert.ok(Math.abs(t.off.kt - 177.9) <= 0.5, `airborne at ${t.off.kt} kt`);
  assert.deepEqual(t.touched, [], 'nothing but wheels touched');

  const scratch = mount(await loadVariant('weh'), A);
  scratch.writeFile(`/data/${A.files[0]}`, withoutTheTrim());
  const s = P.takeoff(scratch, A, P.wingsTakeoffPilot, { flaps: 0.5 });
  assert.ok(s.nose.kt === t.nose.kt && s.off.kt === t.off.kt && s.off.pitch === t.off.pitch, 'the scratch copy takes off the same, to the last digit: on 1/2 flaps the afterburner moves no trim');
  // A minute in full afterburner from 350 knots, hands off: it flies, and its trim speed never moves.
  const flight = P.inTheAir(scratch, A, 5000, 350), speeds = new Set();
  const rows = P.fly(flight, 60, (r) => { speeds.add(trimSpeed(flight)); return { throttle: 1, pitch: 0, roll: P.wingsLevel(r) }; });
  const rise = flight.get('fcs/trim-speed-rise-kt');
  flight.dispose();
  say(`a scratch copy of the F-4C's file without the number or its system: it loads, takes off the same to the last digit, and flies a minute in full afterburner with the phone level (${f0(rows.at(-1).kt)} kt at ${f0(rows.at(-1).ft)} ft at the end); its trim speed reads ${[...speeds].join(', ')} kt throughout`);
  assert.deepEqual([...speeds], [350], 'its trim speed is the clean one, afterburner or not');
  assert.equal(rise, 0, 'the rise the control run declares reads nothing');
  assert.ok(rows.every((r) => Number.isFinite(r.kt) && r.ft > 1000), 'it flew');
});

test('f4c trim: "Go-around with gear and full flaps, full afterburner, hands still for 5 s: g between 0.92 and 1.46 (today 0.97 to 1.41)."', async () => {
  const { flight, stick } = settledOnPath(await module(), A, { knots: 150 }), from = P.seen(flight);
  const rows = P.fly(flight, 5, (r) => ({ throttle: 1, pitch: stick, roll: P.wingsLevel(r) })), g = rows.map((r) => r.g), lit = given(flight), speed = trimSpeed(flight);
  flight.dispose();
  const least = Math.min(...g), most = Math.max(...g);
  say(`a go-around from a 3 degree final at ${f1(from.kt)} kt, gear and full flaps, the throttle slammed to full and the hands still for 5 s: ${f2(least)} to ${f2(most)} g (the line: 0.92 to 1.46); 5 s on ${f0(rows.at(-1).kt)} kt, the nose ${f1(rows.at(-1).pitch)} degrees up; the trim speed still ${speed} kt with the afterburner at ${f2(lit)}`);
  assert.ok(lit > 0, 'the afterburner lit');
  assert.ok(least >= 0.92 && most <= 1.46, `${least} to ${most} g`);
  assert.equal(speed, LANDING);
});

/** A level run in full afterburner: from level flight at `fromKt` the throttle slammed to full, the height held, to `toKt`. Each step's speed and stick. */
function burnerRun(m, { heightFt, fromKt, toKt }) {
  const flight = P.inTheAir(m, A, heightFt, fromKt), level = P.levelPilot(heightFt, flight.trimmed.pitch), steps = [];
  P.fly(flight, 240, (r) => {
    if (r.kt >= toKt) return false;
    const pitch = level(r);
    steps.push({ kt: r.kt, ft: r.ft, stick: pitch, afterburner: given(flight) });
    return { throttle: 1, pitch, roll: P.wingsLevel(r) };
  });
  return { flight, level, steps, at: (kt) => steps.find((s) => s.kt >= kt) };
}

test('f4c trim: "A level run from 350 knots in full afterburner: the stick that holds level flight at 450 knots is within 5% of neutral (flown 3.5%; today 16% forward)." and "Lean for level flight at 740 knots: 9.5 degrees or less (flown 8.8; today 12.2). At 450 and 600 knots, dry: 5.8 and 9.0 degrees within 0.3."', async () => {
  const m = await module(), run = burnerRun(m, { heightFt: 500, fromKt: 350, toKt: 742 });
  run.flight.dispose();
  report.line('f4c trim: a level run from 350 kt in full afterburner at 500 ft, the lean of the phone that holds it level:');
  for (const kt of [400, 450, 500, 600, 700, 740]) { const s = run.at(kt); say(`${kt} kt: ${lean(s.stick)}, at ${f0(s.ft)} ft, the afterburner ${f2(s.afterburner)}`); }
  const at450 = run.at(450), at740 = run.at(740);
  assert.ok(at450.afterburner === 1 && at740.afterburner === 1, 'both afterburners all the way in at 450 and at 740 knots');
  assert.ok(Math.abs(at450.ft - 500) < 100 && Math.abs(at740.ft - 500) < 100, 'the run is level');
  assert.ok(Math.abs(at450.stick) <= 0.05, `the stick at 450 kt: ${at450.stick}`);
  assert.ok(leanOf(at740.stick) <= 9.5, `the lean at 740 kt: ${leanOf(at740.stick)} degrees`);
  const dry = [[450, 5.8], [600, 9.0]].map(([knots, line]) => { const flight = P.inTheAir(m, A, 500, knots), stick = flight.trimmed.pitch, throttle = flight.trimmed.throttle; flight.dispose(); return { knots, line, stick, throttle }; });
  for (const d of dry) {
    say(`${d.knots} kt dry, level and steady (the throttle at ${f0(d.throttle * 100)}%): ${lean(d.stick)} (the line: ${d.line} within 0.3)`);
    assert.ok(d.throttle < MIL, 'it is dry');
    assert.ok(Math.abs(leanOf(d.stick) - d.line) <= 0.3, `${d.knots} kt dry: ${leanOf(d.stick)} degrees`);
  }
});

test('f4c trim: "Full back tilt at 600 knots in full afterburner: 8.5 g within 3%."', async () => {
  const run = burnerRun(await module(), { heightFt: 2000, fromKt: 500, toKt: 600 }), flight = run.flight, from = P.seen(flight), lit = given(flight), speed = trimSpeed(flight), neutral = flight.get('simple/stick-neutral');
  const rows = P.fly(flight, 3, (r) => ({ throttle: 1, pitch: 1, roll: P.wingsLevel(r) })), most = Math.max(...rows.map((r) => r.g)), stabilator = Math.min(...rows.map((r) => r.stabilator)), asked = flight.get('simple/pitch-asked');
  // And full forward: all of the forward stick.
  P.fly(flight, 0.5, (r) => ({ throttle: 1, pitch: -1, roll: P.wingsLevel(r) }));
  const forward = flight.get('simple/pitch-asked');
  flight.dispose();
  say(`full back tilt at ${f1(from.kt)} kt in full afterburner (the trim speed ${speed} kt, the stick's neutral ${f1(neutral * 100)}% forward): ${f2(most)} g at most (the line: 8.5 within 3%, 8.25 to 8.76), the stabilator to ${f2(-stabilator)} degrees nose up; the control run asks ${asked} of the back stick, and ${forward} of the forward stick at full forward tilt`);
  assert.ok(lit === 1 && speed === BURNER && neutral > 0.1 && neutral < 0.2, 'the afterburner trim is all in: the stick\'s neutral is forward');
  assert.ok(Math.abs(from.kt - 600) < 1);
  assert.equal(asked, -1, 'full back tilt is all of the back stick');
  assert.equal(forward, 1, 'and full forward all of the forward stick');
  assert.ok(Math.abs(most / 8.5 - 1) <= 0.03, `${most} g`);
});

test('f4c trim, reported (no pass or fail; the owner chose them, docs/milestones/4.5.md, section 1): the afterburner lit at 500 knots and cancelled at 650, hands still; the back tilt in the clean-up', async () => {
  const m = await module();
  report.line('f4c trim, reported: at 500 ft, level, then the throttle moved and the hands still for 5 s (the wings held level):');
  for (const [knots, before, after, planned, today] of [[500, null, 1, '0.50 g, the nose 2.6 degrees down in 3 s, 102 ft lost in 5 s', 'nothing'], [650, 1, MIL, '1.81 g, 229 ft up in 5 s', 'nothing']]) {
    // To the speed, level: dry by JSBSim's own trim and 3 s of steady hands, or in full afterburner by the level run.
    let flight, stick;
    if (before === null) {
      flight = P.inTheAir(m, A, 500, knots);
      const level = P.levelPilot(500, flight.trimmed.pitch), throttle = flight.trimmed.throttle;
      P.fly(flight, 3, (r) => { stick = level(r); return { throttle, pitch: stick, roll: P.wingsLevel(r) }; });
    } else {
      const run = burnerRun(m, { heightFt: 500, fromKt: 500, toKt: knots });
      flight = run.flight; stick = run.steps.at(-1).stick;
    }
    const from = P.seen(flight), rows = P.fly(flight, 5, (r) => ({ throttle: after, pitch: stick, roll: P.wingsLevel(r) })), g = rows.map((r) => r.g), at3 = rows.find((r) => r.t >= from.t + 3);
    flight.dispose();
    say(`the afterburner ${after === 1 ? 'lit' : 'cancelled'} at ${f0(from.kt)} kt, the phone held where it was (${lean(stick)}): ${f2(Math.min(...g))} to ${f2(Math.max(...g))} g, the nose ${f1(Math.abs(at3.pitch - from.pitch))} degrees ${at3.pitch < from.pitch ? 'down' : 'up'} in 3 s, ${f0(Math.abs(rows.at(-1).ft - from.ft))} ft ${rows.at(-1).ft < from.ft ? 'lost' : 'gained'} in 5 s | the planning flights: ${planned}; before this trim: ${today}`);
  }
  // The clean-up: Wings' takeoff, the gear and flaps up at 50 ft, the nose held 10 degrees up in full afterburner.
  const flight = Flight.start(m, A, { controls: { flaps: 0.5 } }), tilts = [];
  let up = false;
  P.fly(flight, 60, (r) => {
    up ||= !r.onWheels && r.agl > 50;
    const pitch = P.wingsTakeoffPilot(r);
    if (up && r.kt >= 240) tilts.push({ kt: r.kt, pitch });
    return r.kt > 331 ? false : { throttle: 1, brake: false, gear: !up, flaps: up ? 0 : 0.5, pitch, roll: r.onWheels ? 0 : P.wingsLevel(r) };
  });
  flight.dispose();
  say(`the clean-up in full afterburner, the nose held 10 degrees up, the gear and flaps coming up from 50 ft: the back tilt at ${[240, 270, 300, 330].map((kt) => `${kt} kt ${f1(tiltForPitchStick(tilts.find((x) => x.kt >= kt).pitch))} degrees`).join(', ')} | the planning flights: 6 to 7 degrees from 240 to 330 kt; before this trim: 3 to 4`);
});

/** A minute and a half from the brakes' release: a takeoff in full afterburner, the clean-up, level at 1,500 ft, and the afterburner out, in, part in and out again. */
function burnerInAndOut(module) {
  const flight = Flight.start(module, A, { record: true }), level = P.levelPilot(1500), seen = { speeds: new Set(), most: 0, least: Infinity, lights: 0, off: null };
  let up = false, levelling = false, was = 0;
  P.fly(flight, 90, (r, t) => {
    up ||= !r.onWheels && r.agl > 50;
    levelling ||= r.ft > 1200;
    if (!r.onWheels && seen.off === null) seen.off = r.kt;
    const throttle = t < 40 ? 1 : t < 52 ? MIL : t < 64 ? 1 : t < 74 ? 0.9 : t < 82 ? 0.5 : 1;
    const afterburner = given(flight), speed = trimSpeed(flight);
    if (was === 0 && afterburner > 0) seen.lights++;
    was = afterburner;
    if (up && flight.get('fcs/flap-pos-norm') === 0) { seen.speeds.add(Math.round(speed)); seen.most = Math.max(seen.most, speed); seen.least = Math.min(seen.least, speed); }
    return { throttle, brake: false, gear: !up, flaps: up ? 0 : 0.5, speedbrake: false, pitch: levelling ? level(r) : P.wingsTakeoffPilot(r), roll: r.onWheels ? 0 : P.wingsLevel(r) };
  });
  const end = P.seen(flight), tape = flight.tape();
  flight.dispose();
  return { tape, end, ...seen };
}

test('f4c trim: "GitHub\'s native replay of a tape with the afterburner in and out."', async () => {
  const flown = {};
  for (const variant of VARIANTS) flown[variant] = burnerInAndOut(await module(variant));
  const { tape, end, speeds, most, least, lights, off } = flown.weh;
  report.line(`f4c trim: a ${tape.steps}-step tape: a takeoff in full afterburner (airborne at ${f0(off)} kt), the clean-up, level at 1,500 ft, the afterburner out, in, half in, out and in again (lit ${lights} times); flaps up, the trim speed went from ${least} to ${most} kt through ${speeds.size} different whole knots; it ends at ${f0(end.kt)} kt and ${f0(end.ft)} ft`);
  assert.ok(lights >= 3 && least === 350 && most === 450 && speeds.size > 50, 'the trim speed went all the way both ways, and through the middle');
  assert.equal(tape.own, true);
  assert.deepEqual(tape.stepping, A.stepping);
  assert.ok(bitEqual(flown.weh.tape.states, flown.jseh.tape.states).equal, 'both builds recorded the same flight');
  // Matching native over the whole flight, by milestone 1's lines, as tests/f4c-ground.test.js has them for the circuit.
  const { native, ensemble } = flyNative(tape, 'burner-trim-f4c');
  for (const variant of VARIANTS) {
    const whole = classB(native, flyWasm(await module(variant), tape, `burner-trim-f4c-${variant}-judged`, JUDGED, { stepByStep: true }), ensemble);
    say(`${variant} against native, whole flight: ${whole.refused ? `REFUSED: ${whole.refused}` : whole.pass ? 'pass' : 'FAIL'} (${whole.rowsJudged} rows)`);
    for (const col of whole.columns) say(`  ${col.column}: largest difference ${fmt(col.maxAbs)}; allowed ${fmt(col.allowed)} (line ${fmt(col.cap)}, native's own spread ${fmt(col.spread)})`);
    assert.ok(whole.pass, `${variant}: the whole flight against native`);
  }
});
