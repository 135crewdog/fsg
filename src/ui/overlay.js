// What the debug overlay says, worked out from what the app knows: four lines, and over them a line for each fault, there
// only while it is wrong. New in FSG (milestone 8.5, pull request 4, #181: docs/milestones/8.5.md, the owner's answers); to
// 0.0.73 it was up to twelve lines, written in src/main.js. No page code, so tests/overlay.test.js reaches all of it.
// The faults stand over the four lines because the box is held at its foot: the four stay where they are as a fault comes
// and goes. Everything it no longer says is still in flight.status() (src/flight.js), which the browser checks read.

/** The most characters a line of readings has: what fits between the Trim button and the rudder slider on the smallest landscape iPhone. */
export const WIDEST = 59;
/** Steps lost or ground waited for is said until this many seconds of flight have gone by with no more of it. */
export const LINGERS = 5;
/** Tiles on their way are how the ground arrives, a third of a second at a time; still on their way after this many seconds, they are late. */
export const LATE = 1;

const fixed = (x, n = 1) => (Number.isFinite(x) ? x.toFixed(n) : '-');
const whole = (x) => (Math.round(x) || 0).toLocaleString('en-US');   // never "-0"
const mb = (bytes) => Math.round(bytes / 1e6);
const row = (...readings) => readings.filter(Boolean).join('  ');

const fdmSays = (jsbsim, hawaii) => {
  if (jsbsim?.error) return `JSBSim did not start: ${jsbsim.error}`;
  if (jsbsim) return jsbsim.why && `JSBSim fallback build: ${jsbsim.why}`;
  if (hawaii.ready) return 'JSBSim: starting';
  return `JSBSim: waits for Hawaii${hawaii.total === null ? '' : `, ${mb(hawaii.have)} of ${mb(hawaii.total)} MB`}`;
};

/**
 * The overlay. It gives a function of what is known now, called a few times a second, that answers with the lines:
 *   now        seconds, by any clock that never stops
 *   version, installed, airplane, mode
 *              the app's version, whether it was opened from the home screen, the airplane's name, and src/main.js's mode
 *   offline    'yes' once every file is on the device, 'not yet', or 'no': it will not be
 *   hawaii     { have, total, ready }: its download
 *   jsbsim     null while it starts; then { why }, why it is the fallback build (empty: it is not), or { error }
 *   stopped    the error's own words, when the flight model or its Worker has failed, or null
 *   flight     flight.status()
 *   tilt       { pitch, roll }, degrees from the phone level: back and right positive
 *   rudder     the slider, -1 to 1, or null on an airplane with none
 *   throttle   0 to 1
 *   level      on Advanced Trim the speed the phone level holds, knots (NaN until the copilot has said); otherwise null
 *   touchdown  the last one, { sinkFpm, knots, g }, or null
 */
export function createOverlay() {
  let flightNow, timeNow, lost, waited, waitingSince = null;
  // A total that only grows, over one flight: when it last did, by the flight's own clock, so that a pause holds it for a screenshot.
  const growing = () => {
    let most = 0, at = -Infinity;
    return (total, time) => {
      if (total > most) { most = total; at = time; }
      return time - at < LINGERS;
    };
  };
  return ({ now, version, installed, airplane, mode, offline, hawaii, jsbsim, stopped, flight, tilt, rudder, throttle, level, touchdown }) => {
    const begun = flight.time !== undefined;
    // A new flight: another number, or the flight's clock gone back, since a fresh Worker, after one has failed, numbers its flights from 1 again.
    if (flight.flight !== flightNow || flight.time < timeNow) { lost = growing(); waited = growing(); }
    flightNow = flight.flight;
    timeNow = flight.time;
    waitingSince = flight.tilesWaiting > 0 ? waitingSince ?? now : null;
    const faults = [
      offline !== 'yes' && `not ready offline${offline === 'no' ? '' : ' yet'}`,
      fdmSays(jsbsim, hawaii),
      stopped && !jsbsim?.error && `stopped: ${stopped}`,
      begun && lost(flight.droppedSeconds, flight.time) && `steps lost: ${fixed(flight.droppedSeconds, 2)} s of this flight`,
      begun && waited(flight.waitedSeconds, flight.time) && `waited for ground: ${fixed(flight.waitedSeconds)} s of this flight`,
      waitingSince !== null && now - waitingSince >= LATE && `tiles still arriving: ${flight.tilesWaiting}`,
    ];
    return [
      ...faults.filter(Boolean),
      row(`FSG ${version}`, installed ? 'home-screen app' : 'browser tab', airplane, mode === 'start' ? 'parked' : mode),
      ...(begun ? [
        row(`${fixed(flight.fps, 0)} frames/s (least ${fixed(flight.leastFps, 0)})`, `${fixed(flight.stepsPerSecond)} steps/s`, `${fixed(flight.behindMs, 0)} ms behind`),
        row(`tilt ${fixed(tilt.pitch)}/${fixed(tilt.roll)}`, rudder !== null && `rudder ${fixed(rudder, 2)}`, `throttle ${fixed(throttle, 2)}`, level !== null && `level ${fixed(level, 0)} kt`),
        touchdown ? `last touchdown: ${whole(touchdown.sinkFpm)} ft/min, ${whole(touchdown.knots)} kt, ${fixed(touchdown.g)} g` : 'last touchdown: none yet',
      ] : []),
    ];
  };
}
