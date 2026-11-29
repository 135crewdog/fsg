// The afterburner's light and its going out (issue #63), headless, for either F-4C: from MIL the throttle slammed to
// full afterburner, then from full afterburner back to MIL. Each step, as the Worker and the page do it
// (src/sim/flight-run.js, src/flight.js), each engine's afterburner is read from JSBSim and handed to the plumes
// the app builds (src/render/aircraft.js); its plume's length (`shown()`) and its afterburner's thrust (the
// engine's thrust less what it gave at MIL) are kept. Beside them, Wings' own engine (135crewdog/wings,
// src/sim/engine.js, commit 6d689b7: `powerStep`, LIGHT = 0.6 s), stepped at the same 120 a second, for the report.
// New in FSG. Used by tests/plume.test.js (the F-4C) and archive/f4c-nasa/tests/f4c-afterburner.test.js (the NASA F-4C).
//
// The issue's "done", word for word: "from MIL, throttle slammed to full afterburner. The plume's length (its
// `shown()`) and the afterburner's thrust both rise over about 0.6 s, with no single step bigger than a tenth of
// the rise. Coming out, both fall the same way. On both F-4C files." Measured, as written before the run:
//   "over about 0.6 s"   Wings' 0.6 s is a time constant (`LIGHT`, how fast the afterburner comes in and out): the
//                        time to 63% of the rise, or of the fall, is 0.6 s within 10% (0.54 to 0.66 s)
//   "no single step..."  between one step of 1/120 s and the next, no change bigger than 10% of the whole rise, or fall
// Both builds, both engines, the plume and the thrust each.
//
// That line failed for the plume, on both F-4Cs and both builds (the first run, 29 November 2026): by the letter,
// 63% in 0.367 s and one step of 33%. The plume is Wings' (src/render/plume.js), and it lights at its shortest
// flame, 1.5 m, the moment the afterburner gives anything, then grows to its longest, 4.5 m, with the afterburner;
// so `shown()` goes from 0 to 1.5 m in one step, in Wings too. The line was wrong there, not the engine. The new
// line for the plume, after that run: it lights at its shortest the step the afterburner lights, and from its
// shortest grows to its longest over about 0.6 s (63% in 0.54 to 0.66 s) with no single step bigger than a tenth of
// that growth; coming out, it shrinks the same way and goes out from its shortest. Its length is measured with the
// flame's shortest standing for "out". The thrust keeps the line as written. Both results are printed each run.
import { DT, Flight } from '../../src/sim/game.js';
import { moduleWith } from './files.js';
import { three } from '../three.js';

await three();
const { createAircraft } = await import('../../src/render/aircraft.js');

/** Wings' afterburner, 0 to 1, at 120 steps a second: 135crewdog/wings, src/sim/engine.js, commit 6d689b7, powerStep, its afterburner part. */
function wingsStep(power, wanted) {
  const LIGHT = 0.6, SPOOL = 1.5, LIGHT_AT = 0.95;
  const rising = wanted > power;
  const burner = rising ? power >= LIGHT_AT : power > 1;
  const target = rising && !burner ? Math.min(wanted, 1) : wanted;
  const next = power + (target - power) * Math.min(1, DT / (burner ? LIGHT : SPOOL));
  return Math.abs(next - target) < 1e-4 ? target : next;
}

/**
 * Fly it, parked and held down at sea level: 15 s at MIL, then full afterburner for 6 s, then MIL for 6 s.
 * Returns { rise, fall }, each { wings, engines }: `wings` Wings' afterburner at each step; `engines` for each
 * engine { length, thrust }, from the step before the throttle moved to the last.
 */
export async function lightAndOut(settings, variant) {
  const flight = Flight.start(await moduleWith(settings, variant), settings, { sets: [['forces/hold-down', 1]] });
  const shown = createAircraft(settings);
  shown.ready.catch(() => {});   // the model cannot load in Node; the plumes do not wait for it
  const names = settings.engines;
  const now = () => {
    const afterburner = names.afterburner.map((name) => flight.get(name));
    shown.burner(afterburner, DT);
    return shown.plumes.map((plume, k) => ({ length: plume.shown().lengthM, thrust: flight.get(names.thrust[k]) }));
  };
  const fly = (seconds) => { for (let k = 0; k < Math.round(seconds / DT); k++) if (flight.step(1) !== 0) throw new Error('JSBSim did not step'); };
  flight.fly({ throttle: settings.mil });
  fly(15);
  const mil = now().map((engine) => engine.thrust);
  const leg = (throttle, wanted, power) => {
    const engines = names.thrust.map(() => ({ length: [], thrust: [] })), wings = [];
    const keep = () => now().forEach((engine, k) => { engines[k].length.push(engine.length); engines[k].thrust.push(engine.thrust - mil[k]); });
    keep(); wings.push(power - 1);
    flight.fly({ throttle });
    for (let k = 0; k < Math.round(6 / DT); k++) {
      fly(DT);
      keep();
      power = wingsStep(power, wanted);
      wings.push(power - 1);
    }
    return { engines, wings };
  };
  const rise = leg(1, 2, 1), fall = leg(settings.mil, 1, 2);
  // Chopped from full afterburner below MIL (Codex's finding on pull request #76): to idle, and to half the dry throttle.
  const chop = (throttle, wanted) => {
    flight.fly({ throttle: 1 });
    fly(15);
    const full = now().map((engine, k) => engine.thrust - mil[k]);
    const engines = names.thrust.map(() => ({ afterburner: [], thrust: [] })), wings = [];
    let power = 2;
    flight.fly({ throttle });
    for (let k = 0; k < Math.round(2 / DT); k++) {
      fly(DT);
      const seen = now();
      names.afterburner.forEach((name, j) => { engines[j].afterburner.push(flight.get(name)); engines[j].thrust.push(seen[j].thrust - mil[j]); });
      power = wingsStep(power, wanted);
      wings.push(Math.max(0, power - 1));
    }
    return { throttle, full, engines, wings };
  };
  const chops = [chop(0, 0), chop(settings.mil / 2, 0.5)];
  flight.dispose();
  return { rise, fall, chops };
}

/** One curve, step by step: the time to 63% of its change (s), its biggest single step as a share of the change, and its change. */
export function measure(curve) {
  const from = curve[0], to = curve[curve.length - 1], change = to - from;
  const at = curve.findIndex((value) => (value - from) / change >= 0.632);
  let biggest = 0;
  for (let k = 1; k < curve.length; k++) biggest = Math.max(biggest, Math.abs(curve[k] - curve[k - 1]));
  return { seconds: at * DT, step: biggest / Math.abs(change), change };
}

/**
 * The "done" line, asserted on both legs, both engines, the plume and the thrust; returns what was seen as one line of
 * text, beside Wings' own afterburner and the plume by the letter of the issue's line.
 */
export async function holdsTheLine(settings, variant, assert) {
  const flown = await lightAndOut(settings, variant), said = [], shortest = settings.plumes.flame.minLength;
  const tell = (m, unit) => `${m.change > 0 ? '+' : ''}${m.change.toFixed(unit === 'm' ? 2 : 0)} ${unit}, 63% in ${m.seconds.toFixed(3)} s, the biggest step ${(m.step * 100).toFixed(1)}%`;
  for (const [leg, name, rising] of [[flown.rise, 'slammed from MIL to full afterburner', true], [flown.fall, 'back from full afterburner to MIL', false]]) {
    const seen = [];
    leg.engines.forEach((engine, k) => {
      // Out at MIL, lit from the step the afterburner lights (the rise) or until it goes out (the fall), and never lit shorter than the shortest flame.
      const lit = engine.length.map((length) => length > 0);
      assert.ok(rising ? !lit[0] && lit.slice(1).every(Boolean) : lit[0] && !lit.at(-1) && lit.indexOf(false) === lit.lastIndexOf(true) + 1, `${name}, engine ${k}'s plume: out at MIL, lit while the afterburner gives anything`);
      assert.ok(engine.length.every((length) => length === 0 || length >= shortest), `${name}, engine ${k}'s plume: never shorter than its shortest flame, ${shortest} m`);
      const flame = engine.length.map((length) => length || shortest);
      for (const [what, curve, unit] of [['plume', flame, 'm'], ['afterburner thrust', engine.thrust, 'lb']]) {
        const m = measure(curve), told = `${name}, engine ${k}'s ${what} (${tell(m, unit)})`;
        assert.ok(m.seconds >= 0.54 && m.seconds <= 0.66, `${told}: 63% of the way in 0.54 to 0.66 s`);
        assert.ok(m.step <= 0.1, `${told}: its biggest step 10% of the whole or less`);
        if (k === 0) seen.push(`the ${what} ${tell(m, unit)}`);
      }
      const wings = (i) => (leg.wings[i] - leg.wings[0]) / (leg.wings.at(-1) - leg.wings[0]);
      const apart = Math.max(...flame.map((length, i) => Math.abs((length - flame[0]) / (flame.at(-1) - flame[0]) - wings(i))));
      if (k === 0) seen.push(`never more than ${(apart * 100).toFixed(1)}% of the way from Wings' own; by the letter of the issue's line, the plume ${tell(measure(engine.length), 'm')}`);
    });
    said.push(`${name}: ${seen.join('; ')} (Wings' afterburner: ${tell(measure(leg.wings), 'of full')})`);
  }
  // Chopped below MIL. The line (Codex's finding on pull request #76, written before the run): each step, while the
  // afterburner is lit, its thrust above MIL is the share the plume shows (fcs/afterburner-norm) within 1% of the full
  // afterburner's; chopped to idle, it is out in 0.42 s within 10% (Wings' 0.417 s).
  for (const c of flown.chops) {
    const name = c.throttle ? `chopped from full afterburner to half the dry throttle` : 'chopped from full afterburner to idle', seen = [];
    const wingsOut = (c.wings.findIndex((x) => x === 0) + 1) * DT;
    c.engines.forEach((engine, k) => {
      let worst = 0;
      engine.afterburner.forEach((share, i) => { if (share > 0) worst = Math.max(worst, Math.abs(engine.thrust[i] - share * c.full[k]) / c.full[k]); });
      const out = (engine.afterburner.findIndex((share) => share === 0) + 1) * DT;
      assert.ok(worst <= 0.01, `${name}, engine ${k}: the afterburner's thrust is the share the plume shows within 1% of full (${(worst * 100).toFixed(2)}%)`);
      assert.ok(out > 0, `${name}, engine ${k}: the afterburner goes out`);
      if (!c.throttle) assert.ok(Math.abs(out / 0.42 - 1) <= 0.1, `${name}, engine ${k}: out in ${out.toFixed(3)} s (the line: 0.42 within 10%)`);
      if (k === 0) seen.push(`the afterburner's thrust never more than ${(worst * 100).toFixed(2)}% of full from the share the plume shows, out in ${out.toFixed(3)} s (Wings ${wingsOut.toFixed(3)} s)`);
    });
    said.push(`${name}: ${seen.join('; ')}`);
  }
  return said.join('. ');
}
