// What the one menu screen says and which of its buttons are live, worked out from what the app knows. New in FSG
// (milestone 7.1, pull request 2: docs/milestones/7.1.md, section 4, the owner's idea #122): the same screen opens at
// launch, on a pause and after a crash, and its status line is the only thing that says how the player got there. No page
// code, so tests/menu.test.js reaches all of it; src/main.js writes the answer on the screen.

const mb = (bytes) => Math.round(bytes / 1e6);
const HOLD = 'Hold the device like a steering wheel.';

// A crash (a hard arrival or water, with the crash override off), in a few words.
const CRASHES = {
  'hard impact': ({ closingFpm }) => `Hard impact: ${(Math.round(closingFpm) || 0).toLocaleString('en-US')}\u00a0ft/min`,
  water: () => 'Water',
};

/** Why the flight ended, in the player's words, or null: it was no crash, but JSBSim or its Worker failing. */
export const crashSays = (ended) => (Object.hasOwn(CRASHES, ended.reason) ? CRASHES[ended.reason](ended) : null);

/** The status line, a bold title over plain words. `long` ones are in smaller type. */
function statusFor({ hawaii, mode, airplane, ended, denied }) {
  if (denied) return { long: true, title: 'Motion access denied.', text: 'Reopen FSG, tap New flight and allow motion. If it doesn’t ask, allow motion in your browser’s settings.' };
  if (mode === 'crashed') {
    const crash = crashSays(ended);
    return crash ? { long: false, title: 'Crashed', text: crash } : { long: true, title: 'Something went wrong.', text: 'Tap New flight. If it happens again, reopen FSG.' };
  }
  if (mode === 'paused') return { long: false, title: 'Paused', text: airplane };
  if (mode === 'flying') return { long: false, title: '', text: '' };   // no screen in flight
  if (hawaii.stopped) return { long: true, title: '', text: 'Hawaii’s download stopped. It carries on when the device is back online.' };
  if (hawaii.total !== null && hawaii.have < hawaii.total) return { long: false, title: '', text: `Hawaii: ${mb(hawaii.have)} of ${mb(hawaii.total)} MB` };
  return { long: false, title: '', text: HOLD };
}

/**
 * The screen, from what is known:
 *   hawaii    { have, total, ready, stopped }: the bytes on the device and of them all (null while it looks), whether
 *             they are all there, and whether the download has stopped
 *   jsbsim    JSBSim is running, with a flight parked, paused or crashed in it
 *   model     the airplane's 3D model has loaded
 *   mode      start (no flight yet on this visit), flying, paused or crashed
 *   airplane  the name of the flight's airplane
 *   ended     crashed: why ({ reason, closingFpm }), a crash's reason or the error's own words
 *   denied    motion access was refused at the last tap on New flight
 *   making    a new flight has been asked for and is not there yet: nothing can be tapped until it is
 *   update    a new version is waiting
 * It gives the status line ({ title, text, long }), whether Resume (and Recenter with it) and New flight are live, which
 * of the two is bright, and whether the Settings tab has its dot.
 */
export function menuFor({ hawaii, jsbsim, model, mode, airplane, ended = null, denied = false, making = false, update = false }) {
  const paused = mode === 'paused';
  const failed = mode === 'crashed' && crashSays(ended) === null;   // New flight then opens a fresh Worker
  return {
    status: statusFor({ hawaii, mode, airplane, ended, denied }),
    resume: paused && !making,
    newFlight: mode !== 'flying' && !making && (failed || Boolean(hawaii.ready && jsbsim && model)),
    bright: paused ? 'resume' : 'new-flight',
    dot: update,
  };
}
