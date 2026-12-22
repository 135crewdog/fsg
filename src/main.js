// The app: the flight on screen, the game in its Worker, the screens, the debug overlay, and the update offer.
// After 135crewdog/wings, src/main.js, commit 6d689b7 (first copied at 557a8d0): the screens, the pause and restart logic, the wake
// lock, the update offer, the pause screen's map and the random runway switch are Wings'. The platform rules and the update logic are Rage's
// (135crewdog/rage, src/main.js), by way of Wings. FSG's flight is not on the page: it is JSBSim in a Worker
// (src/fdm.js), which this file starts when the app opens and speaks to with a few messages.
import { APP_VERSION } from './version.js';
import { startGame } from './fdm.js';
import { openHawaii } from './hawaii.js';
import { startFlight } from './flight.js';
import { createHud } from './hud.js';
import { createMap } from './map.js';
import { buttonsFor, controlsFrom, flapLever, flapSettings } from './input/pilot.js';
import { createTilt } from './input/tilt.js';
import { createBrakesButton } from './ui/brakes.js';
import { createRudder } from './ui/rudder.js';
import { createThrottle } from './ui/throttle.js';
import { createTrimButton } from './ui/trim.js';
import { parkedFor } from './sim/game.js';
import { FT, homeEnd, randomEnd, runwayEnds, runwayStart } from './sim/world.js';
import { readouts } from './readouts.js';
import { LIST, RANDOM, aircraftOf } from './sim/aircraft/list.js';

const $ = (id) => document.getElementById(id);
for (const el of document.querySelectorAll('.version')) el.textContent = APP_VERSION;

// ---- screens: one at a time, or none in flight ----
const screens = [...document.querySelectorAll('.screen')];
const show = (name) => {
  for (const el of screens) el.hidden = el.id !== `screen-${name}`;
  $('controls').hidden = name !== null;
};

// ---- the flight on screen, and the game in its Worker ----
// The airplane is the pilot's choice on the pause screen's Airplane picker, kept between visits as its model
// name (milestone 3 re-planned, pull request 2): one of the picker's list (src/sim/aircraft/list.js), and the
// first in it if nothing is saved or the saved one is no longer there. It is chosen once, as the page opens:
// another pick reloads the page. (The F-4C alone from milestone 3's pull request 8; the Cessna, c172p, before it. Since
// 0.0.52 the F-4C or the P-51D; since 0.0.56 the KC-135R too, and since 0.0.65 the B-26B.) Since 0.0.61 the choice may be Random (milestone 6.5,
// pull request 2; #139): each fresh start draws an airplane from the list, never the one the visit before flew, which
// is kept as fsg.aircraftFlown. Resume, Restart and Recenter keep the airplane drawn: only a fresh start draws again.
const AIRCRAFT_KEY = 'fsg.aircraft';
const FLOWN_KEY = 'fsg.aircraftFlown';
let savedAircraft = null, flownBefore = null;
try { savedAircraft = localStorage.getItem(AIRCRAFT_KEY); flownBefore = localStorage.getItem(FLOWN_KEY); } catch { /* storage may be blocked: the first in the list */ }
const AIRCRAFT = aircraftOf(savedAircraft, flownBefore);
const CHOICE = savedAircraft === RANDOM.model ? RANDOM.model : AIRCRAFT.model;   // what the picker reads: Random, or the airplane
try { localStorage.setItem(FLOWN_KEY, AIRCRAFT.model); } catch { /* storage may be blocked: the first in the list, every visit */ }
let mode = 'start';   // start, flying, paused or crashed
// The HUD (Wings', Rage's before it), or with it off just its airspeed and altitude. Altitude reads at the
// wheels, and below 2,000 ft above the ground it is the radar altitude, with an R.
const hud = createHud($('hud'), () => $('safe').getBoundingClientRect());
let hudOn = true;
const flight = startFlight($('view'), AIRCRAFT, {
  onReadout(reading, project, view) {
    if (mode !== 'flying') return;   // the HUD is in flight only: its canvas is hidden with the controls
    const text = readouts(reading.knots, reading.feet, reading.aboveGround);
    hud.draw({ ...reading, airspeed: text.airspeed, altitude: text.radar || text.altitude }, project, view, hudOn);
  },
});
// The game: JSBSim in its Worker, with the airplane parked on the numbers and held. It is started as soon as
// Hawaii is on the device, so that Fly has nothing more to wait for; held, the Worker rests. `jsbsim` is what the
// debug overlay says about it: null while it starts, then which build (and why, for the fallback), or the error.
// `home` is where every flight starts (pull request 6): on the numbers of 8R at Honolulu (index.start), as the
// Worker is asked to park it; the Worker's reply says where it did, and the picture takes it from there.
// With the random runway switch on (pull request 8), Fly and every Restart start somewhere else (nextStart, below).
let game = null, jsbsim = null, home = null;

// ---- the pilot's controls (after Wings) ----
// The throttle and the buttons live here; the stick comes from tilt. They go to the Worker as each sensor
// reading and each touch arrives, not once a frame, so a slow screen adds no delay to the hands.
// `flaps` is down or up (true or false), or for an airplane with a flap lever the setting chosen, 0 to 1.
const PARKED = parkedFor(AIRCRAFT);
const pilot = { throttle: PARKED.throttle, gear: PARKED.gear, flaps: PARKED.flaps, speedbrake: PARKED.speedbrake, brake: PARKED.brake, rudder: 0, trim: false };
// Returns the request, which settles once the flight has the controls (the Trim button waits on it), or nothing.
const send = () => {
  if (mode !== 'flying' || !game) return undefined;
  const sent = game.controls(controlsFrom(pilot, tilt.stick, AIRCRAFT));
  sent.catch(() => {});
  return sent;
};
const recenterButton = $('recenter');
let recenterTimer = null;
const tilt = createTilt({
  // Recenter happened: the button says so for a second.
  onNeutral() {
    recenterButton.textContent = 'Recentered ✓';
    clearTimeout(recenterTimer);
    recenterTimer = setTimeout(() => { recenterButton.textContent = 'Recenter'; }, 1200);
  },
  onStick: send,
});
const throttle = createThrottle($('throttle'), (value) => { pilot.throttle = value; send(); }, { mil: AIRCRAFT.mil ?? null, detent: AIRCRAFT.detent ?? null });
// A button shows only if the airplane has the thing: the Cessna has flaps and brakes. An airplane with more
// than one flap setting has the flap lever in the Flaps button's place: up and down, and between them what the
// setting is (milestone 3, PR F; a rocker with chevrons since 0.0.41). Each button says only its name; its colour says
// whether it is down, out or on (aria-pressed; the owner, 7 December 2026).
const flapStops = flapSettings(AIRCRAFT);
const buttons = buttonsFor(AIRCRAFT).filter(([control]) => !(flapStops && control === 'flaps'));
for (const el of $('toggles').children) el.hidden = el.id === 'flap-lever' ? !flapStops : !buttons.some(([control]) => control === el.id);
for (const [control, name] of buttons) $(control).textContent = name;
const showButtons = () => {
  for (const [control] of buttons) $(control).setAttribute('aria-pressed', String(Boolean(pilot[control])));   // on or off, also when a parked setting came as a number
  if (flapStops) {
    // The indicator reads the setting chosen: while the flaps travel, the one they are going to.
    const lever = flapLever(flapStops, pilot.flaps);
    $('flaps-reads').textContent = lever.reads;
    $('flaps-reads').toggleAttribute('data-up', lever.up === null);   // shaded as the up half is: dim when the flaps are up (#69)
    $('flaps-up').disabled = lever.up === null;
    $('flaps-down').disabled = lever.down === null;
  }
};
const tap = (control) => { pilot[control] = !pilot[control]; showButtons(); send(); };
for (const [control] of buttons) if (control !== 'brake') $(control).addEventListener('click', () => tap(control));
// The Brakes button does nothing with no weight on the wheels, and is faded there: the brakes stay as they were left
// (src/ui/brakes.js; issue #111). The flight has the same rule (src/sim/game.js).
const brakesButton = buttons.some(([control]) => control === 'brake') ? createBrakesButton($('brake'), () => tap('brake')) : null;
// Each press of Up or Dn moves one setting; at the last one the button does nothing.
for (const way of flapStops ? ['up', 'down'] : []) {
  $(`flaps-${way}`).addEventListener('click', () => {
    const next = flapLever(flapStops, pilot.flaps)[way];
    if (next === null) return;
    pilot.flaps = next;
    showButtons();
    send();
  });
}
// The rudder slider, for an airplane whose settings give the pilot a rudder (milestone 4.5, pull request 7): bottom
// right, the buttons above it. Centred whenever the flight is not running: paused, hidden, crashed or new.
const rudder = AIRCRAFT.controls.rudder ? createRudder($('rudder'), (value) => { pilot.rudder = value; send(); }) : null;
$('rudder').hidden = !rudder;
$('controls').classList.toggle('has-rudder', Boolean(rudder));
// Advanced Trim (milestone 4.5, pull request 12; docs/milestones/4.5.md, section 6). `on` is the pause screen's switch,
// and `flying` whether the flight now parked or flying flies Advanced Trim (the Worker's word: an airplane whose
// copilot cannot trim flies as it always did). `said` is what that flight last said of the copilot's trim beside its
// state ({ has, trimming, knots, can }), and `id` its number, so a state of an earlier flight is not taken for it.
const copilot = { on: false, flying: false, said: null, id: null };
// The Trim button, for an airplane whose settings give it the control, shown on a flight that flies Advanced Trim:
// held, it sends `trim`; let go after the copilot took the elevator, the phone's angle in pitch is the new level
// (src/ui/trim.js). Let go whenever the flight is not running, as the rudder is centred.
const trimButton = AIRCRAFT.controls.trim ? createTrimButton($('trim'), { tilt, said: () => copilot.said, onChange(held) { pilot.trim = held; return send(); } }) : null;
/** The flight's word on its trim (the Worker's reply to "fly", or to the switch): the Trim button shows if it flies Advanced Trim. */
const trimIs = (reply) => {
  Object.assign(copilot, { flying: Boolean(reply.copilotTrim && trimButton), said: reply.trim ?? null });
  trimButton?.letGo();
  trimButton?.show(copilot.said);
  $('trim').hidden = !copilot.flying;
};
/** A flight has begun (the Worker's reply to "fly"): the picture takes it, and the Trim button shows if it flies Advanced Trim. */
const began = (reply) => {
  flight.began(reply);
  brakesButton?.show(flight.onWheels);
  touchdown = null;
  copilot.id = reply.flight;
  trimIs(reply);
};
/**
 * The Advanced trim switch, told to the flight that is there, parked, paused or flying (milestone 5, feel round 1:
 * docs/milestones/5.md; the owner, 10 December 2026: "the Advanced trim switch should change the trim right away in
 * flight, not wait for the next Restart"). The flight answers with what it now flies, and the Trim button comes or
 * goes with it. A new flight still waiting for its ground answers nothing: its own start says (`began`). Answers come
 * in the order the flights were told, so the last word is the newest.
 */
const tellTrim = () => {
  if (!game || game.failed || !trimButton) return;
  game.copilotTrim(copilot.on).then((reply) => { if ('copilotTrim' in reply) trimIs(reply); }, () => {});
};
// As every flight starts: throttle closed, gear down, flaps down (or at the takeoff setting, with a flap lever), speedbrakes in, brakes on.
const parkControls = () => {
  Object.assign(pilot, { gear: PARKED.gear, flaps: PARKED.flaps, speedbrake: PARKED.speedbrake, brake: PARKED.brake });
  throttle.letGo();
  throttle.set(PARKED.throttle);
  rudder?.centre();
  trimButton?.letGo();
  showButtons();
};
parkControls();
// The last touchdown, for the debug overlay: how hard, how fast, how much g.
let touchdown = null;

// ---- Hawaii: downloaded once, then always on the device (milestone 4, pull request 5; after Wings' prepareHawaii, src/main.js, commit 6d689b7) ----
// The start screen says how far the download has got; Fly and Settings wait for it all, and JSBSim's Worker is
// started only once it is complete, so the fast build's start marker (src/fdm.js) is never held through it. If it
// stops (no signal), it carries on when the device is back online; closed, it carries on at the next visit.
// `hawaii` is what the debug overlay says about it: the bytes on the device and of them all, and the height of 8R's
// threshold as JSBSim's Worker reads it from the store, or why it could not. It resolves with Hawaii, for the picture.
const hawaii = { have: null, total: null, ready: false, eightRFt: null, error: null };
async function prepareHawaii() {
  const line = $('download'), mb = (bytes) => Math.round(bytes / 1e6);
  const progress = (done, total) => { Object.assign(hawaii, { have: done, total }); showDev(); };
  let opened = null;
  for (;;) {
    try {
      opened = await openHawaii();
      const { have, total } = await opened.missing();
      progress(have, total);
      if (have === total) break;
      line.hidden = false;
      await opened.download((done, all) => { line.textContent = `Hawaii: ${mb(done)} of ${mb(all)} MB`; progress(done, all); });
      break;
    } catch {
      line.hidden = false;
      line.textContent = 'Hawaii’s download stopped. It carries on when the device is back online.';
      await new Promise((resolve) => { window.addEventListener('online', resolve, { once: true }); setTimeout(resolve, 15000); });
    }
  }
  line.hidden = true;
  hawaii.ready = true;
  $('settings').disabled = false;
  showDev();
  return opened;
}

const openGame = (start) => {
  game = null;
  jsbsim = null;
  stopped = null;
  pickerLive();
  showDev();
  return startGame(AIRCRAFT, start, {
    first: { copilotTrim: copilot.on },
    onState(message) {
      flight.state(message);
      brakesButton?.show(flight.onWheels);
      if (copilot.flying && message.flight === copilot.id) { copilot.said = message.trim ?? null; trimButton.show(copilot.said); }
      for (const event of message.events ?? []) if (event.type === 'touchdown') touchdown = event;
      if (message.ended && mode === 'flying') crashed(message.ended);
    },
    // The Worker has failed: whatever was going on is over. Restart opens a fresh one.
    onFailure(error) { crashed({ reason: String(error?.message ?? error) }); },
  }).then((opened) => {
    game = opened;
    jsbsim = { build: opened.build, why: opened.why, version: opened.version, says: opened.says };
    pickerLive();
    began(opened.first);
    if (!overrideOn) game.override(false).catch(() => {});   // a new Worker starts with the override on
    if (Boolean(opened.first.copilotTrim) !== copilot.on) tellTrim();   // the switch was changed while JSBSim started
    showDev();
    // The device's proof of the reader (pull request 5): the height of 8R's threshold, the start, as the Worker reads it from the store.
    Object.assign(hawaii, { eightRFt: null, error: null });
    opened.ground(0, 0).then((ft) => { hawaii.eightRFt = ft; }, (error) => { hawaii.error = String(error?.message ?? error); }).then(showDev);
  }, (error) => {
    jsbsim = { error: String(error?.message ?? error) };
    crashed({ reason: 'JSBSim did not start' });
  });
};

// ---- the debug overlay ----
// A small box of plain facts, for troubleshooting and for screenshots sent to
// Claude Code. Switched on and off on the pause screen, off until the pilot
// turns it on, and the choice is kept between visits. It is written when
// something changes, and four times a second in flight: nothing here runs every frame.
// In flight it shows how the flight is running, with the worst of each number since
// Fly (or Restart); on the pause screen those numbers stay, for a screenshot.
const DEV_KEY = 'fsg.dev';
const devSwitch = $('dev-switch');
let devOn = false, devTimer = null;
let offline = 'not yet';   // yes once the service worker has every file cached
let stopped = null;        // the error's own words, when the flight model or its Worker has failed: read here, not on the screen
// Opened from the home screen, or in a browser tab? iOS says with navigator.standalone.
const installed = () => navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
const fixed = (x, n = 1) => (Number.isFinite(x) ? x.toFixed(n) : '-');
const whole = (x) => (Math.round(x) || 0).toLocaleString('en-US');   // never "-0"
const hawaiiSays = () => {
  const mb = (bytes) => Math.round(bytes / 1e6);
  if (hawaii.total === null) return 'Hawaii: looking';
  if (hawaii.have < hawaii.total) return `Hawaii: ${mb(hawaii.have)} of ${mb(hawaii.total)} MB`;
  const eightR = hawaii.eightRFt !== null ? `, 8R ${hawaii.eightRFt.toFixed(1)} ft` : hawaii.error ? `, 8R: ${hawaii.error}` : '';
  return `Hawaii: all ${mb(hawaii.total)} MB${eightR}`;
};
function showDev() {
  if (!devOn) return;
  // Twelve lines, none longer than about 59 characters, so the box fits between the Trim button and the rudder slider
  // on an iPhone, the smallest landscape one too (since 0.0.44: the same readings as before, packed shorter).
  const lines = [
    `FSG ${APP_VERSION}   ${installed() ? 'home-screen app' : 'browser tab'}`,
    // What is on the device: the app, and Hawaii with 8R's height as the Worker reads it (one line, so the box still
    // fits below the HUD's airspeed and altitude).
    `offline ready: ${offline}   ${hawaiiSays()}`,
    jsbsim === null ? (hawaii.ready ? 'JSBSim: starting' : 'JSBSim: starts once Hawaii is here') : jsbsim.error ? `JSBSim did not start: ${jsbsim.error}` : jsbsim.says,
  ];
  if (stopped && !jsbsim?.error) lines.push(`stopped: ${stopped}`);
  const s = flight.status();
  if (s.time !== undefined) {
    lines.push(
      `${AIRCRAFT.model}   ${mode === 'start' ? 'parked' : mode}   ${s.fps.toFixed(0)} frames/s (least ${s.leastFps.toFixed(0)})   ${s.draws} draws`,
      // Seconds the flight has stood still for ground that had not loaded (pull request 6): 0 on a phone that keeps up.
      `${s.stepsPerSecond.toFixed(1)} steps/s   ${s.droppedSeconds.toFixed(2)} s dropped   ${s.waitedSeconds.toFixed(1)} s waited for ground`,
      // And the tiles of Hawaii still to go into the picture.
      `${whole(s.states)} states, ${s.missing} missing   ${s.tilesWaiting} tiles waiting`,
      `picture ${s.behindMs.toFixed(0)} ms behind (99 in 100 within ${s.behindWithinMs}, most ${s.behindMostMs.toFixed(0)})`,
      `${whole(s.northFt)} ft N, ${whole(s.eastFt)} ft E, ${whole(s.aboveGroundFt - AIRCRAFT.standingFt)} ft up`,
      `heading ${String(Math.round(s.headingDeg) % 360).padStart(3, '0')}, ${s.knots.toFixed(0)} kt` +
        (s.propellerRpm === null ? '' : `, ${whole(s.propellerRpm)} RPM`) +
        (s.engines === null ? '' : `, ${whole(s.engines.thrust.reduce((a, b) => a + b, 0))} lb`) +   // a jet: both engines' thrust
        // The engine's gauge to a tenth (milestone 6.5, pull request 1), where this line has no other power number: the
        // KC-135R's N1. The F-4C's and the P-51D's would take it past the 59 characters the smallest iPhone has room for.
        (s.gauge === null || s.propellerRpm !== null || s.engines !== null ? '' : `, ${AIRCRAFT.gauge.label} ${s.gauge.toFixed(1)}`) +
        // On a flight that flies Advanced Trim (pull request 12): the speed the phone level would hold.
        (copilot.flying ? `   level holds ${Number.isFinite(copilot.said?.knots) ? `${copilot.said.knots.toFixed(0)} kt` : '-'}` : ''),
      `sensor β ${fixed(tilt.raw.beta)} γ ${fixed(tilt.raw.gamma)} screen ${tilt.raw.screen}   tilt ${fixed(tilt.raw.pitch)}/${fixed(tilt.raw.roll)}`,
      // The stick and the rudder as held; what is sent has its middle made gentler, or not, as the airplane's settings say (controlsFrom).
      `stick ${fixed(tilt.stick.pitch, 2)} back ${fixed(tilt.stick.roll, 2)} right   ${rudder ? `rudder ${fixed(pilot.rudder, 2)}   ` : ''}throttle ${fixed(pilot.throttle, 2)}`,
      touchdown ? `last touchdown: ${whole(touchdown.sinkFpm)} ft/min, ${whole(touchdown.knots)} kt, ${fixed(touchdown.g)} g` : 'last touchdown: none yet',
    );
  }
  $('dev').textContent = lines.join('\n');
}
// The overlay's clock: only with the debug overlay on, and only in flight.
const devClock = () => {
  const wanted = devOn && mode === 'flying';
  if (wanted && devTimer === null) devTimer = setInterval(showDev, 250);
  if (!wanted && devTimer !== null) { clearInterval(devTimer); devTimer = null; }
};
const setDev = (on) => {
  devOn = on;
  devSwitch.setAttribute('aria-checked', String(on));
  $('dev').hidden = !on;
  showDev();
  devClock();
  try { localStorage.setItem(DEV_KEY, on ? 'on' : 'off'); } catch { /* storage may be blocked; the choice still holds for this visit */ }
};
let savedDev = null;
try { savedDev = localStorage.getItem(DEV_KEY); } catch { /* storage may be blocked */ }
setDev(savedDev === 'on');
devSwitch.addEventListener('click', () => setDev(devSwitch.getAttribute('aria-checked') !== 'true'));

// The crash override: on, nothing ends a flight but the pilot. It is on until the pilot turns it off, and the
// choice is kept between visits.
const OVERRIDE_KEY = 'fsg.crashOverride';
const overrideSwitch = $('override');
let overrideOn = true;
const setOverride = (on) => {
  overrideOn = on;
  overrideSwitch.setAttribute('aria-checked', String(on));
  game?.override(on).catch(() => {});
  try { localStorage.setItem(OVERRIDE_KEY, on ? 'on' : 'off'); } catch { /* storage may be blocked; the choice still holds for this visit */ }
};
let savedOverride = null;
try { savedOverride = localStorage.getItem(OVERRIDE_KEY); } catch { /* storage may be blocked */ }
setOverride(savedOverride !== 'off');
overrideSwitch.addEventListener('click', () => setOverride(overrideSwitch.getAttribute('aria-checked') !== 'true'));

// The HUD's switch: on until the pilot turns it off, kept between visits. Off, only its airspeed and altitude
// show, in their places.
const HUD_KEY = 'fsg.hud';
const hudSwitch = $('hud-switch');
const setHud = (on) => {
  hudOn = on;
  hudSwitch.setAttribute('aria-checked', String(on));
  flight.redraw();
  try { localStorage.setItem(HUD_KEY, on ? 'on' : 'off'); } catch { /* storage may be blocked; the choice still holds for this visit */ }
};
let savedHud = null;
try { savedHud = localStorage.getItem(HUD_KEY); } catch { /* storage may be blocked */ }
setHud(savedHud !== 'off');
hudSwitch.addEventListener('click', () => setHud(hudSwitch.getAttribute('aria-checked') !== 'true'));

// Random runway (milestone 4, pull request 8; after Wings' src/main.js, commit 6d689b7): off, every flight starts on
// 8R at Honolulu; on, Fly and every Restart start on a runway end picked at random from both ends of every runway in
// Hawaii (54), never the one the flight before started from. Off until the pilot turns it on, kept between visits.
// `ends` and `homeFrom` (8R, as one of them) are there once Hawaii is; `startedFrom` is the end of the flight now parked or flying.
const RANDOM_KEY = 'fsg.randomRunway';
const randomSwitch = $('random-switch');
let randomOn = false, ends = null, homeFrom = null, startedFrom = null;
const setRandom = (on) => {
  randomOn = on;
  randomSwitch.setAttribute('aria-checked', String(on));
  try { localStorage.setItem(RANDOM_KEY, on ? 'on' : 'off'); } catch { /* storage may be blocked; the choice still holds for this visit */ }
};
let savedRandom = null;
try { savedRandom = localStorage.getItem(RANDOM_KEY); } catch { /* storage may be blocked */ }
setRandom(savedRandom === 'on');
randomSwitch.addEventListener('click', () => setRandom(randomSwitch.getAttribute('aria-checked') !== 'true'));
// Advanced Trim (milestone 4.5, pull request 12): off, the flight flies Simple Trim, the configuration's trim speeds;
// on, the copilot trims off the tilt the pilot holds steady, and the Trim button shows. Off until the pilot turns it
// on, kept between visits. A flight starts with it as it is, and a tap tells the flight that is there (`tellTrim`):
// it takes hold at once, in flight too (milestone 5, feel round 1; to 0.0.52 it waited for the next Restart).
const COPILOT_TRIM_KEY = 'fsg.copilotTrim';
const copilotSwitch = $('copilot-trim');
const setCopilotTrim = (on) => {
  copilot.on = on;
  copilotSwitch.setAttribute('aria-checked', String(on));
  try { localStorage.setItem(COPILOT_TRIM_KEY, on ? 'on' : 'off'); } catch { /* storage may be blocked; the choice still holds for this visit */ }
};
let savedCopilotTrim = null;
try { savedCopilotTrim = localStorage.getItem(COPILOT_TRIM_KEY); } catch { /* storage may be blocked */ }
setCopilotTrim(savedCopilotTrim === 'on');
copilotSwitch.addEventListener('click', () => { setCopilotTrim(copilotSwitch.getAttribute('aria-checked') !== 'true'); tellTrim(); });
copilotSwitch.closest('.row').hidden = !(AIRCRAFT.assists?.copilotTrim && trimButton);   // only for an airplane whose copilot can trim

/** Where the next flight starts: a runway end picked at random, or 8R. */
const nextStart = () => {
  startedFrom = randomOn ? randomEnd(ends, startedFrom) : homeFrom;
  return runwayStart(startedFrom.way, startedFrom.from);
};

// The Airplane picker (milestone 3 re-planned, pull request 2; #44): the device's own picker, a <select>, filled
// from the one list (since 0.0.52 the F-4C and the P-51D), and since 0.0.61 Random last. A pick is kept as fsg.aircraft and reloads the app, to the start screen with that airplane
// (with Random, the one drawn)
// parked on the numbers. It is live only once Fly is, and dead again while a fresh Worker starts: a reload while
// JSBSim's fast build is still starting would leave its marker set (src/fdm.js, fsg.fdmStarting) and send the
// next launch to the slow build.
// Its row shows once there is a second airplane (the owner, 1 December 2026; since 0.0.52, the P-51D), and only in
// Settings, before a flight (menu, below): "When the Mustang arrives the row comes back, in Settings only" (the
// owner, docs/milestones/4.md), since the pause menu in flight has no room left for it on a phone.
const picker = $('aircraft');
const pickerRow = picker.closest('.row');
pickerRow.hidden = true;
for (const { aircraft, name } of LIST) picker.add(new Option(name, aircraft.model));
picker.add(new Option(RANDOM.name, RANDOM.model));   // last: a choice, not an airplane (#139). An option, not a row: the menu is no taller
picker.value = CHOICE;
let pictureReady = false;   // the airplane's model has loaded: with the game started, Fly is ready
function pickerLive() { picker.disabled = !(game && pictureReady); }
picker.addEventListener('change', () => {
  if (picker.value === CHOICE) return;   // a named airplane picked while Random flies it still ends Random: it is a different choice
  try { localStorage.setItem(AIRCRAFT_KEY, picker.value); } catch { /* storage may be blocked: the reload gives the first in the list */ }
  location.reload();
});

// ---- the map on the pause screen (milestone 4, pull request 7; after Wings' src/main.js, commit 6d689b7) ----
// The islands from their photographs, north up, a dot on every airport, and the airplane where it is, pointing the
// way it heads: where the newest state has it, or before JSBSim has parked it, where it is to be parked. Made once
// Hawaii is on the device, and its photographs put together then, while the pilot is still on the start screen.
let map = null;
const showMap = () => {
  if (!map) return;
  const s = flight.status();
  map.show(s.northFt === undefined ? { north: home.north, east: home.east, heading: home.headingDeg } : { north: s.northFt * FT, east: s.eastFt * FT, heading: s.headingDeg });
};

// Fly waits for the two things a flight needs: the airplane's model, and the game in its Worker, which is started
// once Hawaii is all on the device.
const opened = prepareHawaii().then((islands) => {
  map = createMap($('map'), $('zoom'), islands, flight.silhouette);
  map.prepare();
  ends = runwayEnds(islands.index.runways);
  const end = homeEnd(islands.index);
  homeFrom = startedFrom = ends.find((e) => e.way === end.way && e.from === end.from);
  home = runwayStart(homeFrom.way, homeFrom.from);
  flight.land(islands, home);
  return openGame(home);
});
Promise.all([flight.ready, opened]).then(() => {
  pictureReady = true;
  if (game) $('fly').disabled = false;
  pickerLive();
});

// A read-only hook for browser tests and troubleshooting (after Wings' window.wings).
window.fsg = Object.freeze({
  version: APP_VERSION,
  get offline() { return offline; },
  get mode() { return mode; },
  get jsbsim() { return jsbsim; },   // null while JSBSim starts; then { build, why, version, says }, or { error }
  get picture() { return flight.status(); },   // what is on screen and how the flight is running
  get framed() { return flight.framed(); },   // where the airplane falls on the screen, every point of it (for the browser checks)
  get stick() { return { ...tilt.stick }; },
  get pilot() { return { ...pilot }; },
  get copilotTrim() { return { on: copilot.on, flying: copilot.flying, said: copilot.said && { ...copilot.said } }; },   // the switch, and the flight's
  get touchdown() { return touchdown; },
  get hawaii() { return { ...hawaii }; },   // how much of Hawaii is on the device, and 8R's height as the Worker reads it
  aircraft: AIRCRAFT.model,   // the airplane this visit flies: the picker's choice (fsg.aircraft), the one Random drew, or the first in its list
  choice: CHOICE,   // what the picker reads: the airplane's model, or random (#139)
});

// ---- flying, pausing, restarting (after Wings) ----
let motionAllowed = false;   // the pilot has allowed motion access on this visit
let starting = false, interrupted = false;   // a new flight being made (Restart, or Fly with random runway on), and whether the app was left or lost focus meanwhile
const isPortrait = () => window.innerHeight > window.innerWidth;   // read directly: the media query's answer can be stale
// The screen is kept awake only in flight. On the start, pause and crashed
// screens it is let go, so a phone put down with the app open can sleep.
let lock = null, awake = false;
const keepAwake = () => {
  awake = true;
  navigator.wakeLock?.request('screen').then((held) => {
    // The pilot may have paused before iOS answered: then let it straight go.
    if (awake) { lock?.release().catch(() => {}); lock = held; } else held.release().catch(() => {});
  }).catch(() => {});
};
const letSleep = () => {
  awake = false;
  lock?.release().catch(() => {});
  lock = null;
};
// Time runs: the Worker is let go, and the picture with it.
const takeOff = () => {
  mode = 'flying';
  stopped = null;
  show(null);
  game.hold(false).catch(() => {});   // a Worker that has failed says so itself (onFailure)
  send();   // the controls as they stand now
  flight.fly();
  devClock();
};
// The pause screen before the first flight (opened with Settings on the start
// screen): its top button is Fly, and Restart and Recenter wait for a flight.
const menu = (beforeFlight) => {
  $('resume').textContent = beforeFlight ? 'Fly' : 'Resume';
  $('restart').hidden = beforeFlight;
  recenterButton.hidden = beforeFlight;
  $('pair').hidden = beforeFlight;   // their row with them
  pickerRow.hidden = LIST.length < 2;   // the Airplane row: in Settings and, since 0.0.54, paused in flight too (the owner, 11 December 2026)
};
const pause = () => {
  if (starting) interrupted = true;
  if (mode !== 'flying') return;
  mode = 'paused';
  menu(false);
  letSleep();
  throttle.letGo();   // the throttle stays where it is, and the next finger to land has it (#184)
  rudder?.centre();   // and sent so as the flight resumes (takeOff): a thumb on the slider when the app was left asks for nothing
  trimButton?.letGo();   // the same for the Trim button: let go as a lifted thumb lets go
  game?.hold(true).catch(() => {});
  flight.hold();
  show('pause');
  showMap();
  devClock();
  showDev();
  checkForUpdate();
};
// The flight is over. A crash (a hard arrival or water, with the crash override off) says which, in a line.
// Anything else is the flight model or its Worker failing: the screen says so in a few words and what to do
// (after Wings' motion-access screen, commits c9ded4f, 4e7745b and 2eb7b98: fewer words, no reasons), and the
// error's own words go to the debug overlay.
const CRASHES = { 'hard impact': (e) => `Hard impact: ${whole(e.closingFpm)} ft/min`, water: () => 'Water' };
function crashed(ended) {
  mode = 'crashed';
  letSleep();
  throttle.letGo();
  rudder?.centre();
  trimButton?.letGo();
  flight.hold();
  const crash = CRASHES[ended.reason];
  stopped = crash ? null : ended.reason;
  $('crash-title').textContent = crash ? 'Crashed' : 'Something went wrong';
  $('crash-why').textContent = crash ? crash(ended) : 'Tap Restart. If it happens again, reopen FSG.';
  show('crashed');
  devClock();
  showDev();
  checkForUpdate();
}

// A new flight, parked at `start` and held: in the Worker that is going, or after a failure in a fresh one. The
// screen it was asked from stays up, its buttons dimmed, until the ground there is ready and the flight is made
// (after Wings' newFlight, src/main.js, commit 6d689b7).
const newFlight = async (start) => {
  const buttons = ['fly', 'resume', 'restart', 'crash-restart'].map($), were = buttons.map((button) => button.disabled);
  for (const button of buttons) button.disabled = true;
  try {
    if (!game || game.failed) await openGame(start);
    else began(await game.fly({ held: true, crashOverride: overrideOn, copilotTrim: copilot.on, start }));
  } finally {
    buttons.forEach((button, k) => { button.disabled = were[k]; });
  }
};
// The new flight is there, held. While it was being made, or while iOS asked for motion access, the app may have
// been hidden, lost focus, or the device been turned upright; pause() could only note it then, with no flight
// running. So look again: if so, the new flight waits on the pause screen, held, for Resume. (The motion prompt
// itself takes focus from the app; that alone is not a reason to wait: it is not counted while Fly asks.)
const goOrWait = () => {
  if (interrupted || document.hidden || isPortrait()) {
    mode = 'paused';
    menu(false);
    letSleep();
    show('pause');
    showMap();
    showDev();
  } else takeOff();
};

// The first flight, from Fly on the start screen or on the pause screen opened with Settings. Off, the airplane
// is already parked on 8R; with random runway on, it is moved to a runway end picked at random first.
const fly = () => {
  if (mode !== 'start' || !game || starting || $('fly').disabled) return;
  // Asking for motion access must be the first thing in the tap, or iOS refuses it.
  const allowed = tilt.request();
  keepAwake();
  starting = true;
  allowed.then(async (yes) => {
    if (!yes) { letSleep(); show('denied'); return; }
    motionAllowed = true;
    interrupted = false;
    // A new flight first with random runway on. (The Advanced trim switch, changed in Settings, has told the parked
    // flight already: `tellTrim`. To 0.0.52 that took a new flight too.)
    if (randomOn) {
      await newFlight(nextStart());
      if (!game) return;   // it did not start: the crashed screen says so
      parkControls();
    }
    tilt.recenter();
    goOrWait();
  }).catch((error) => crashed({ reason: String(error?.message ?? error) })).finally(() => { starting = false; });
};
$('fly').addEventListener('click', fly);
$('settings').addEventListener('click', () => { menu(true); show('pause'); showMap(); checkForUpdate(); });
$('pause').addEventListener('click', pause);
$('resume').addEventListener('click', () => {
  if (mode === 'start') { fly(); return; }
  if (mode !== 'paused' || isPortrait()) return;
  keepAwake();
  takeOff();
});
recenterButton.addEventListener('click', () => tilt.recenter());
// Restart: a new flight, parked on the numbers (8R's, or with random runway on, another runway end's), and straight
// into it. After a Worker has failed, a fresh Worker first.
for (const id of ['restart', 'crash-restart']) {
  $(id).addEventListener('click', async () => {
    if (starting || isPortrait() || (mode !== 'paused' && mode !== 'crashed')) return;
    starting = true;
    interrupted = false;
    // If JSBSim failed before the first Fly, this tap is the first to fly: motion access is asked for here,
    // first thing in the tap, as in Fly.
    const allowed = motionAllowed ? Promise.resolve(true) : tilt.request();
    keepAwake();
    try {
      if (!(await allowed)) { mode = 'start'; letSleep(); show('denied'); return; }
      motionAllowed = true;
      await newFlight(nextStart());
      if (!game) return;   // it did not start: the crashed screen says so
      parkControls();
      tilt.recenter();
      goOrWait();
    } catch (error) {
      crashed({ reason: String(error?.message ?? error) });
    } finally {
      starting = false;
    }
  });
}

// Leaving the app, anything that takes focus from it, or turning the phone to portrait pauses the flight. It
// resumes only from the pause screen. Control Center and its screen-recording menu can't pause it: iOS tells
// a home-screen app nothing when they cover it (no blur, no visibility change; tested on the owner's phone in
// Wings, 22 Nov 2026), so there the pilot pauses by hand.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause(); else checkForUpdate();   // iOS drops the wake lock when the app is hidden; Resume asks again
});
window.addEventListener('blur', pause);   // anything that takes focus from the app
window.addEventListener('resize', () => { if (isPortrait()) pause(); });
window.addEventListener('orientationchange', pause);
screen.orientation?.addEventListener('change', pause);

// iOS ignores user-scalable=no for pinch and double-tap in some versions.
for (const type of ['gesturestart', 'dblclick']) {
  document.addEventListener(type, (event) => event.preventDefault());
}

// ---- service worker and updates ----
// A new version is offered on the start and pause screens; it is taken only when the pilot taps.
let waiting = null, registration = null, updateAccepted = false;
const offerUpdate = () => { for (const el of document.querySelectorAll('.update')) el.hidden = false; };

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    registration = reg;
    // A new worker that has installed while an old one still runs the app is
    // an update waiting to be taken. (With no old one, it's the first install.)
    const watch = (w) => {
      if (!w) return;
      const check = () => {
        if (w.state === 'installed' && navigator.serviceWorker.controller) { waiting = w; offerUpdate(); }
      };
      check();
      w.addEventListener('statechange', check);
    };
    watch(reg.waiting);
    watch(reg.installing);
    reg.addEventListener('updatefound', () => watch(reg.installing));
  }).catch(() => { offline = 'no'; showDev(); });
  // A worker is active only after it has cached every file in its list.
  navigator.serviceWorker.ready.then(() => { offline = 'yes'; showDev(); });
  // Reload only for an update the pilot accepted: the first install also
  // takes control (clients.claim) and must not interrupt anything.
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (updateAccepted) location.reload(); });
} else {
  offline = 'no';
  showDev();
}

// The browser looks for a new sw.js only on a navigation, and a home-screen
// app resumed from the background makes none; so ask whenever the app comes
// back to the screen or the pause screen opens. Nothing activates until the offer is taken.
function checkForUpdate() { registration?.update().catch(() => {}); }

for (const button of document.querySelectorAll('.update')) {
  button.addEventListener('click', () => {
    if (!waiting) return;
    updateAccepted = true;
    waiting.postMessage('skip-waiting');
  });
}
