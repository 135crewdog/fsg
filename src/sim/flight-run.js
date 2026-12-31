// The game in the Worker: what the Worker's handler does with the game's own messages. It starts a flight
// (src/sim/game.js), runs it on the Worker's own clock (src/sim/clock.js), takes the controls in and posts
// the state out. New in FSG, milestone 1 (pull request 11); it replaces the clock measurement of pull request 3.
//
// After "init" (FDM's, which loads JSBSim and the aircraft's files):
//   request   { type: "fly", aircraft, start?, kind?, crashOverride?, copilotTrim?, held? }   a new flight, parked; a
//                                                            flight already going is ended first, so this is
//                                                            also the restart.
//                                                            held: it starts held, and runs no step until let go.
//                                                            copilotTrim: it starts on Advanced Trim (milestone
//                                                            4.5, pull request 11; off unless told; an aircraft
//                                                            whose copilot cannot trim flies as it always did)
//                                                            start: { north, east, headingDeg }, a place in Hawaii
//                                                            (src/sim/world.js, runwayStart); with none it is
//                                                            parked on the flat test field's runway
//                                                            kind: "takeoff" (or none), parked on the numbers, as
//                                                            every flight was to 0.0.74; "cruise" or "final", a
//                                                            start in the air off that runway end (milestone 8.5,
//                                                            pull request 5; src/sim/starts.js; below)
//   reply     { aircraft, flight, dt, stateNames, inputNames, state, propellerRpm, engines, gauge, parts, copilotTrim, trim, start, kind, controls, throttle }
//             start: { north, east, headingDeg, groundFt }: where the flight was parked, and the height of the
//             ground there, feet above sea level (the runway's height), as the terrain has it
//             kind: the kind of start it was; controls: the controls the flight has as it is handed over (the
//             gear, the flaps, the brakes, the throttle and the rest: src/sim/game.js, `controls`), for the page to
//             set its slider and buttons by; throttle: the throttle among them, 0 to 1
//             A start in the air: `start` is where the flight starts, with the ground under that place, and has
//             besides { heightFt, knots, pathDeg, raised, numbers }: its height above sea level, its calibrated
//             speed, how steeply it descends (degrees; nothing in cruise), whether the clearance rule raised a final,
//             and the runway's own numbers, { north, east, headingDeg, groundFt }
//             copilotTrim: whether the flight flies Advanced Trim; trim: as beside every state, below
//   request   { type: "copilot-trim", on }                   the Advanced trim switch, changed in flight (milestone
//                                                            5, feel round 1: docs/milestones/5.md): it takes
//                                                            hold at the flight's next step, held or running
//   reply     { copilotTrim, trim }                          whether the flight now flies Advanced Trim (never, on
//                                                            an aircraft whose copilot cannot trim), and what the
//                                                            copilot says of his trim, as beside every state; or
//                                                            {} while the flight still waits for its ground: its
//                                                            "fly" is answered with both
//
// A start in the air (docs/milestones/8.5.md, pull request 5; issue #160): the place, height, speed, path and
// controls are src/sim/starts.js's, from the runway end asked for, the airplane's settings and the ground's height at
// the numbers and under the start, read from the tiles; the flight is Flight.start's `airborne`, trimmed on its path
// by JSBSim's own trim, as the checkride's flights always were. Then, before it is handed over:
//   - with `copilotTrim`, the flight is started on Simple Trim and switched at once (`switchTrim`), so the copilot
//     takes the trim where the configuration has it. Started with Advanced Trim on, an airborne flight starts at the
//     clean trim whatever its flaps (Flight.start's own meaning, not changed here), and a final dives: the F-4C
//     to 54 ft, the P-51D into the ground (Supported, throwaway flights, the plan).
//   - the stick is let go: the phone level, as the owner has it. JSBSim's trim leaves a little stick (the KC-135R's
//     final: 2% back), since the file's trim speed is not quite the speed flown; the throttle stays where the
//     trim found it.
// A flight that waits for its ground waits for the ground at the numbers and under the start both. A trim that fails
// refuses the "fly", as any start that throws does.
//
// A flight with a start waits for its ground (milestone 4, pull request 4; docs/milestones/4.md): the tiles
// round the start are read first and the flight is made only then, as FlightGear holds its flight model
// until the scenery at the start is there (fdm_shell.cxx). "fly" replies only when the flight is made.
// What arrives while it waits is kept for that flight: "controls", "hold", "override" and "copilot-trim" take effect on
// it; a second "fly" takes its place, and both are answered with the flight that is made; "end" gives it
// up, and its "fly" is refused.
//   request   { type: "controls", controls }                 any of the seven controls, and `rudder` (the pilot's,
//                                                            -1 to 1, right positive) and `trim` (the Trim
//                                                            button, held or not) for an airplane whose
//                                                            settings give them (milestone 4.5, pull requests 6
//                                                            and 11); they hold until changed
//   request   { type: "hold", on }                           on: the flight stands still (the pause screen), and
//                                                            the Worker rests: its timer is stopped, so a paused
//                                                            game costs the battery nothing;
//                                                            off: it carries on from now, and catches nothing up
//   request   { type: "override", on }                       the crash override switch
//   request   { type: "end" }                                ends the flight; replies with what the clock did
//   reply     { steps, seconds, droppedSeconds, fires, states }
//   request   { type: "ground", north, east }                the height of Hawaii's ground at a place, as this
//                                                            Worker reads it from its terrain (pull request 5:
//                                                            the debug overlay's proof of the reader on the device)
//   reply     { groundFt }                                   feet above sea level
//   request   { type: "game-bench", aircraft, steps?, batches? }   times whole batches of game steps of a parked airplane
//   reply     { usPerStep, steps }
//   unasked   { type: "state", flight, n, steps, totalSteps, seconds, state, propellerRpm, engines, gauge, parts, trim, events, waiting, waitedSeconds, groundError, ended, droppedSeconds }
//             after every firing of the clock that ran a step: n counts these messages from 1, `seconds` is
//             the Worker's clock since its first firing, `state` is the flight's state (game.js, STATE),
//             `events` what the rules reported in those steps, `ended` why the flight is over, or null.
//             `flight` counts the flights this Worker has started, so the page can tell a state of the flight
//             before a restart from one of the flight after it. `propellerRpm` is the propeller's speed, for the
//             picture, or null for an aircraft without one: it goes beside the state, not in it, because the
//             state's list is the same for every aircraft (milestone 2). `engines` goes beside it the same way
//             (milestone 3, pull request 8): { thrust, afterburner }, one number for each engine, for an
//             aircraft whose settings name them (src/sim/aircraft/f4c.js), or null. `gauge` too (milestone 6.5, pull
//             request 1; the KC-135R's N1 since milestone 6): the reading of the engine's own gauge the HUD shows,
//             per cent, for an aircraft whose settings name one (its `gauge.from`, src/sim/aircraft/f4c.js), or null. And `parts`: the numbers that drive the model's
//             moving parts and are not in the state, by name (the KC-135R's spoilers), or null for an aircraft
//             with none (partsBeside, below; src/render/surfaces.js reads them). `trim` goes the same way
//             (milestone 4.5, pull request 11), while the flight flies Advanced Trim: { has, trimming, knots, can }:
//             whether the copilot has the elevator (the Trim button, held, where he could take it), which way
//             he is trimming by himself (1 nose up, -1 nose down, 0 not) and the speed the phone level would
//             hold, knots (null where no speed is), and whether the Trim button would work now (in the air).
//             Null while it does not.
//             `waiting` is true while the flight stands still for ground that has not loaded; `waitedSeconds`
//             is how long it has done so in all, in steps it was due and did not run (0 on a phone that
//             keeps up); `groundError` is null, or why the ground could not be read.
//
// ("pause" and "resume" are FDM's own messages, for its own loop; the game's is "hold".)
import { BY_MODEL } from "./aircraft/list.js";
import { CLOCK_PERIOD_MS, startClock } from "./clock.js";
import { StepResult } from "./codes.js";
import { DT, Flight } from "./game.js";
import { flatSource, heightAt } from "./ground.js";
import { storedHawaii } from "./hawaii.js";
import { FixedStepLoop } from "./loop.js";
import { airStart, inTheAir, placeOf, underFinal } from "./starts.js";
import { FIELD } from "./world.js";

/**
 * The aircraft the app flies, by their model names: the airplane picker's list (src/sim/aircraft/list.js), the
 * same one the page flies from, since milestone 3 re-planned, pull request 2 (the F-4C alone from milestone 3's
 * pull request 8). The test aircraft that are not in it (c172x, f16) are not in the app: their files are not in
 * its download, and the tests that fly them through the Worker hand flightRun() a list that has them.
 */
export const AIRCRAFT = BY_MODEL;

/**
 * The Worker's own time and timer. Tests hand in made-up ones.
 *
 * `terrain` is how Hawaii is handed in: a function that gives the terrain source a flight with a start is
 * flown over (src/sim/hawaii.js, hawaiiSource), or a promise of it. It is asked once, at the first such
 * "fly" (or "ground"). Tests hand in the tiles on disk; the app's Worker reads the device's store, which the
 * page fills with the download before it starts the Worker (pull request 5; src/hawaii.js).
 */
const workerEnv = () => ({
  now: () => performance.now() / 1000,
  every: (fn, ms) => setInterval(fn, ms),
  cancel: (handle) => clearInterval(handle),
  terrain: () => storedHawaii(),
});

/** Returns the function createHandler() hands the requests it does not know. */
/** The numbers an aircraft's moving parts are driven by (its settings' `surfaces`) that are not in the state: these go beside it as `parts`. */
export function partsBeside(surfaces, stateNames) {
  const names = Object.values(surfaces ?? {}).flatMap(({ from, minus }) => (minus === undefined ? [from] : [from, minus]));
  return [...new Set(names)].filter((name) => !stateNames.includes(name));
}

export function flightRun(env = workerEnv(), aircraftByName = AIRCRAFT) {
  let flight = null, loop = null, clock = null, first = null, last = null, states = 0, steps = 0;
  let flights = 0, fires = 0, start = null, propellerRpm = null, engines = null, gauge = null, parts = null, waited = 0;
  /** Hawaii, once a flight has asked for it; and the "fly" that waits for its ground now, if one does. */
  let hawaii = null, wanted = null;
  /** The Worker rests: its timer is stopped. The firings it made are kept for the count. */
  const rest = () => {
    if (!clock) return;
    fires += clock.fires;
    clock.stop();
    clock = null;
  };
  const named = (name) => {
    const aircraft = aircraftByName[name];
    if (!aircraft) throw new Error(`unknown aircraft: ${name}`);
    return aircraft;
  };
  const flying = () => {
    if (!flight) throw new Error("no flight: send fly first");
    return flight;
  };
  /** Hawaii, opened at the first ask; a failed opening is asked for again the next time. */
  const opened = () => {
    if (!hawaii) {
      const opening = hawaii = Promise.resolve(env.terrain());
      opening.catch(() => { if (hawaii === opening) hawaii = null; });
    }
    return hawaii;
  };
  const end = () => {
    rest();
    const did = { steps, seconds: first === null ? 0 : last - first, droppedSeconds: loop ? loop.droppedSeconds : 0, fires, states };
    if (flight) flight.dispose();
    const givenUp = wanted;   // a "fly" still waiting is given up, and told so
    flight = loop = first = last = start = propellerRpm = engines = gauge = parts = wanted = null;
    givenUp?.changed?.();
    states = steps = fires = waited = 0;
    return did;
  };

  /** Makes the flight asked for, its ground being there, and starts its clock unless it is held. Returns the reply to "fly". */
  const make = (ask, held, terrain) => {
    let air = null;
    if (inTheAir(ask.kind)) {
      // A start in the air: over the flat test field, with no start asked for, the ground is the field's.
      const ground = terrain ?? flatSource(FIELD.heightFt), numbers = ask.at ?? FIELD.start, place = placeOf(ask.kind, numbers);
      const heightOf = (north, east) => heightAt(ground, north, east), numbersFt = heightOf(numbers.north, numbers.east), groundFt = heightOf(place.north, place.east);
      if (numbersFt === null || groundFt === null) throw new Error("the ground at the start did not load");
      air = { ...airStart(ask.kind, numbers, ask.aircraft, { numbersFt, groundFt, under: ask.kind === "final" ? underFinal(numbers, heightOf) : null }), ground, groundFt, numbers: { north: numbers.north, east: numbers.east, headingDeg: numbers.headingDeg, groundFt: numbersFt } };
    }
    const now = flight = air
      ? Flight.start(held.module(), ask.aircraft, { crashOverride: ask.crashOverride, at: air.at, terrain: air.ground, airborne: air.airborne, controls: air.controls, sets: air.sets })
      : Flight.start(held.module(), ask.aircraft, { crashOverride: ask.crashOverride, copilotTrim: ask.copilotTrim, ...(terrain ? { at: ask.at, terrain } : null) });
    if (!now) throw new Error("the ground at the start did not load");
    if (air) {
      if (ask.copilotTrim) now.switchTrim(true);   // started on Simple Trim and switched at once (above)
      now.fly({ pitch: 0, roll: 0 });              // the phone level
    }
    if (ask.controls) now.fly(ask.controls);
    // The loop drives the flight as it would drive JSBSim itself. A flight that has ended, or that waits
    // for ground, runs fewer steps than asked: the steps counted are the ones it ran, and the ones a
    // waiting flight did not run are the time it has waited.
    loop = new FixedStepLoop({ dt: DT, step: (n) => {
      const result = now.step(n);
      steps += now.stepsRun;
      if (now.waiting) waited += n - now.stepsRun;
      return now.ended ? StepResult.TERMINATE : result;
    } });
    const id = ++flights, rpm = now.aircraft.propellerRpm;
    const readRpm = () => { if (rpm && !now.ended) propellerRpm = now.get(rpm); return propellerRpm; };   // an ended flight keeps its last
    const gaugeName = now.aircraft.gauge?.from;
    const readGauge = () => { if (gaugeName && !now.ended) gauge = now.get(gaugeName); return gauge; };   // the same
    const partNames = partsBeside(now.aircraft.surfaces, now.stateNames);
    const readParts = () => { if (partNames.length && !now.ended) parts = Object.fromEntries(partNames.map((name) => [name, now.get(name)])); return parts; };   // the same
    const engineNames = now.aircraft.engines ?? null;
    const readEngines = () => {   // the same: an ended flight keeps its last
      if (engineNames && !now.ended) engines = { thrust: engineNames.thrust.map((name) => now.get(name)), afterburner: engineNames.afterburner.map((name) => now.get(name)) };
      return engines;
    };
    start = () => {
      clock = startClock({
        loop, now: env.now, every: env.every, cancel: env.cancel, periodMs: ask.periodMs ?? CLOCK_PERIOD_MS,
        onFire: (asked, t) => {
          if (first === null) first = t;   // the loop's clock starts at the first firing
          last = t;
          if (asked === 0) return;
          // A copy: the view points into WebAssembly memory, which never leaves the Worker.
          const state = Float64Array.from(now.state);
          held.post({ type: "state", flight: id, n: ++states, steps: now.stepsRun, totalSteps: steps, seconds: t - first, state, propellerRpm: readRpm(), engines: readEngines(), gauge: readGauge(), parts: readParts(), trim: now.trim, events: now.rules.takeEvents(),
            waiting: now.waiting, waitedSeconds: waited * DT, groundError: now.groundError, ended: now.ended, droppedSeconds: loop.droppedSeconds }, [state.buffer]);
          if (now.ended) rest();   // the flight is over: nothing more to run until the next "fly"
        },
      });
    };
    if (ask.held) loop.pause();
    else start();
    const at = air ? air.at : ask.at ? { north: ask.at.north, east: ask.at.east, headingDeg: ask.at.headingDeg } : FIELD.start;
    const more = air ? { heightFt: air.airborne.heightFt, knots: air.airborne.knots, pathDeg: air.pathDeg, raised: air.raised, numbers: air.numbers } : null;
    return { aircraft: ask.name, flight: id, dt: DT, stateNames: now.stateNames, inputNames: now.inputNames, state: Float64Array.from(now.state), propellerRpm: readRpm(), engines: readEngines(), gauge: readGauge(), parts: readParts(), copilotTrim: now.copilotTrim, trim: now.trim,
      start: { ...at, groundFt: heightAt(now.terrain, at.north, at.east), ...more }, kind: ask.kind, controls: { ...now.controls }, throttle: now.controls.throttle };
  };

  return (req, held) => {
    switch (req.type) {
      case "fly": {
        const ask = { name: req.aircraft, aircraft: named(req.aircraft), at: req.start ?? null, kind: req.kind ?? "takeoff", crashOverride: req.crashOverride ?? true, copilotTrim: Boolean(req.copilotTrim), held: Boolean(req.held), controls: null, periodMs: req.periodMs };
        inTheAir(ask.kind);   // a kind that is none of the three is refused here, before anything is ended
        if (ask.at && !env.terrain) throw new Error("this Worker has no ground but the test field: fly with no start");
        // A "fly" that is waiting for its ground already: this one takes its place, and both get the flight that is made.
        if (ask.at && wanted) { wanted.ask = ask; wanted.changed?.(); return wanted.made; }
        end();
        if (!ask.at) return make(ask, held, null);   // the flat test field is always there
        const mine = wanted = { ask, made: null, changed: null };
        mine.made = (async () => {
          try {
            // Everything it waits for is raced against word that it is no longer wanted as it was: an "end",
            // or a later "fly" in its place. So an "end" is answered at once, whatever is still being read.
            const or = (waitedFor) => Promise.race([waitedFor, new Promise((resolve) => { mine.changed = resolve; })]);
            const gone = () => { if (wanted !== mine) throw new Error("the flight was ended before its ground had loaded"); };
            const opening = opened();
            let got = null;
            while (!got) { got = await or(opening.then((terrain) => ({ terrain }))); gone(); }   // a later "fly" meanwhile: go on waiting, for its sake
            const { terrain } = got;
            for (;;) {
              gone();
              const now = mine.ask;
              // A start in the air: the ground at the numbers and under the start, both, and with them all of it between (each has 4 km round it).
              if (inTheAir(now.kind)) { const place = placeOf(now.kind, now.at); await or(Promise.all([terrain.near(now.at.north, now.at.east), terrain.near(place.north, place.east)])); }
              else await or(terrain.near(now.at.north, now.at.east));
              gone();
              if (mine.ask !== now) continue;   // a later "fly" took its place: its ground, then
              wanted = null;
              return make(now, held, terrain);
            }
          } finally {
            if (wanted === mine) wanted = null;
          }
        })();
        return mine.made;
      }
      case "controls":
        if (wanted) wanted.ask.controls = { ...wanted.ask.controls, ...req.controls };
        else flying().fly(req.controls);
        return {};
      case "hold":
        if (wanted) { wanted.ask.held = Boolean(req.on); return {}; }
        flying();
        if (req.on) {
          loop.pause();
          rest();
        } else if (!clock && !flight.ended) {
          loop.resume();
          start();
        }
        return {};
      case "override":
        if (wanted) wanted.ask.crashOverride = Boolean(req.on);
        else flying().rules.crashOverride = Boolean(req.on);
        return {};
      case "copilot-trim": {
        if (wanted) { wanted.ask.copilotTrim = Boolean(req.on); return {}; }
        const now = flying();
        return { copilotTrim: now.switchTrim(Boolean(req.on)), trim: now.trim };
      }
      case "end":
        return end();
      case "ground": {
        if (!env.terrain) throw new Error("this Worker has no ground but the test field");
        return (async () => {
          const terrain = await opened();
          await terrain.near(req.north, req.east);
          return { groundFt: heightAt(terrain, req.north, req.east) };
        })();
      }
      case "game-bench": {
        // Whole batches are timed, never single steps: on the phone the clock ticks in whole milliseconds.
        const parked = Flight.start(held.module(), named(req.aircraft));
        try {
          const batch = req.steps ?? 3000, times = [];
          for (let k = 0; k < (req.batches ?? 5); k++) {
            const before = env.now();
            parked.step(batch);
            times.push(env.now() - before);
            if (parked.stepsRun !== batch) throw new Error(`the parked airplane ran ${parked.stepsRun} of ${batch} steps`);
          }
          times.sort((a, b) => a - b);
          return { usPerStep: (times[Math.floor(times.length / 2)] / batch) * 1e6, steps: batch };
        } finally {
          parked.dispose();
        }
      }
      default:
        throw new Error(`unknown request: ${req.type}`);
    }
  };
}
