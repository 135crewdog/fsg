// The made-up feed of states and frames, timed as on the owner's phone: for the tests of the picture's clock
// (tests/picture.test.js, where it was written in milestone 2, pull request 3) and of what the HUD reads with it
// (tests/hud-moment.test.js, issue #68). Moved here unchanged but for `state` and `newestState`, so both use the one feed.
import { createBetween } from '../src/render/between.js';

const DT = 1 / 120;

/**
 * The made-up feed. The Worker's timer fires about every 10 ms (9.5 to 11), and one firing in a hundred is
 * late, up to 16 ms after the one before: what the owner's phone showed (docs/milestones/1.md). Each firing
 * runs the whole steps due, 8 at most, and drops what is more than a quarter second behind (loop.js). Its
 * state reaches the page 0.3 to 1.3 ms later. The page draws a frame every 1/60 or 1/30 s, one in 50 of them
 * 12 ms late. `workerStall` and `pageStall` are [at, for] in seconds; `hold` is [from, to]: the page holds its
 * clock and the Worker stops posting 5 ms later, then both let go; `restart` is a time at which a new flight
 * starts, its own time beginning again at 10 s.
 * `state(seconds, flight)` makes what each state holds: by default only its flight and its time.
 * Calls each(frame) for every frame drawn: { real, dt, time, newest, newestState, sample, flight, behind }. `behind` is how
 * far the picture's time is behind the flight's own time at that moment, as the Worker's clock has it: the
 * time of its last firing, and what has passed since. (My first measure took real time from the feed's zero;
 * the Worker's clock starts at its first firing, about 10 ms later, so every frame read 10 ms too far behind.
 * After a stall the Worker drops time too, on purpose. This measures what the line means.)
 */
export function feed({ fps, seconds = 120, workerStall = null, pageStall = null, hold = null, restart = null, seed = 1, state = (time, flight) => ({ flight, seconds: time }) }, each) {
  let s = seed;
  const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // The Worker's side, worked out first: when each state arrives, and what it holds.
  const arrivals = [], firings = [];
  let t = 0.0005, lastT = null, sim = 0, owed = 0, flight = 1;
  while (t < seconds) {
    let gap = 0.0095 + random() * 0.0015;
    if (random() < 0.01) gap = 0.011 + random() * 0.005;
    if (workerStall && t < workerStall[0] && t + gap >= workerStall[0]) gap += workerStall[1];
    t += gap;
    if (restart !== null && flight === 1 && t >= restart) { flight = 2; sim = 10; owed = 0; lastT = null; arrivals.push({ at: t, restart: true }); }
    const stopped = hold && t >= hold[0] + 0.005 && t < hold[1];
    if (stopped) { lastT = null; firings.push({ t, now: sim + owed, running: false }); continue; }   // held: no step, and letting go catches nothing up
    // As loop.js has it: at most a quarter second of a late firing counts; of the steps then due, eight are
    // run and the rest are dropped for good.
    if (lastT !== null) owed += Math.min(t - lastT, 0.25);
    lastT = t;
    const due = Math.floor(owed / DT + 1e-9), steps = Math.min(8, due);
    owed = Math.max(0, owed - due * DT);
    if (steps > 0) {
      sim += steps * DT;
      arrivals.push({ at: t + 0.0003 + random() * 0.001, seconds: sim, flight });
    }
    firings.push({ t, now: sim + owed, running: true });
  }
  let fired = 0;
  const flightTime = (real) => {
    while (fired < firings.length - 1 && firings[fired + 1].t <= real) fired++;
    const f = firings[fired];
    return f.now + (f.running ? Math.min(real - f.t, 0.25) : 0);
  };
  // The page's side.
  const between = createBetween(), period = 1 / fps;
  let i = 0, last = null, shownFlight = 1, held = false;
  for (let n = 0; ; n++) {
    let real = 0.2 + n * period;
    if (real >= seconds) break;
    if (n % 50 === 49) real += 0.012;
    if (pageStall && real >= pageStall[0] && real < pageStall[0] + pageStall[1]) continue;   // the page was busy: these frames never happened
    if (hold && !held && real >= hold[0] && real < hold[1]) { held = true; between.hold(true); }
    if (hold && held && real >= hold[1]) { held = false; between.hold(false); }
    for (; i < arrivals.length && arrivals[i].at <= real; i++) {
      if (arrivals[i].restart) { between.reset(); shownFlight = 2; } else between.push(arrivals[i].seconds, state(arrivals[i].seconds, arrivals[i].flight));
    }
    const dt = last === null ? period : real - last;
    last = real;
    const time = between.advance(dt);
    if (time !== null) each({ real, dt, time, newest: between.newest.seconds, newestState: between.newest.state, sample: between.sample(), flight: shownFlight, held, behind: flightTime(real) - time });
  }
}
