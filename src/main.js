// The app: the flight on screen, the game in its Worker, the menu screen, the debug overlay, and the update offer.
// After 135crewdog/wings, src/main.js, commit 6d689b7 (first copied at 557a8d0): the pause and new flight logic, the wake
// lock, the update offer, the map and the random runway switch are Wings'. The one menu screen is FSG's own (milestone 7.1, pull request 2). The platform rules and the update logic are Rage's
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
import { cardOf, stepFrom } from './ui/airplane.js';
import { createBrakesButton } from './ui/brakes.js';
import { crashSays, menuFor } from './ui/menu.js';
import { createRudder } from './ui/rudder.js';
import { createThrottle } from './ui/throttle.js';
import { createTrimButton } from './ui/trim.js';
import { parkedFor } from './sim/game.js';
import { FT, homeEnd, randomEnd, runwayEnds, runwayStart } from './sim/world.js';
import { readouts } from './readouts.js';
import { LIST, RANDOM, aircraftOf } from './sim/aircraft/list.js';

const $ = (id) => document.getElementById(id);
$('version').textContent = APP_VERSION;

// ---- the menu screen: one, the same at launch, on a pause and after a crash, or none in flight ----
// (Milestone 7.1, pull request 2; docs/milestones/7.1.md, section 4. To 0.0.65 there were four: start, pause, crashed and
// motion denied.) Three tabs and a column that never changes. It opens on Map, whatever tab was open before. What the
// status line says and which buttons are live is worked out in src/ui/menu.js from what is known; `refresh` writes it.
const TABS = ['map', 'airplane', 'settings'];
const showTab = (name) => {
  for (const tab of TABS) {
    $(`tab-${tab}`).hidden = tab !== name;
    $(`to-${tab}`).setAttribute('aria-selected', String(tab === name));
  }
  $('menu').dataset.tab = name;
  showAirplane();
};
for (const tab of TABS) $(`to-${tab}`).addEventListener('click', () => { showTab(tab); if (tab === 'settings') checkForUpdate(); });
const showMenu = (on) => {
  $('menu').hidden = !on;
  $('controls').hidden = on;
  if (on) showTab('map'); else showAirplane();
  refresh();
};
let mode = 'start';   // start, flying, paused or crashed
let ended = null;     // crashed: why
let denied = false;   // motion access was refused at the last tap on New flight
let starting = false, interrupted = false;   // a new flight being made (from the tap on New flight until it flies), and whether the app was left or lost focus meanwhile
let pictureReady = false;   // the airplane's model has loaded: with the game started, New flight is ready
let waiting = null;   // the new version's service worker, waiting to be taken
function refresh() {
  const says = menuFor({ hawaii, jsbsim: Boolean(game), model: pictureReady, mode, airplane: LIST.find((one) => one.aircraft === aircraft).name, ended, denied, making: starting, update: Boolean(waiting) });
  $('status-title').textContent = says.status.title;
  $('status-text').textContent = says.status.text;
  $('status').toggleAttribute('data-long', says.status.long);
  $('resume').disabled = $('recenter').disabled = !says.resume;
  $('new-flight').disabled = !says.newFlight;
  $('airplane-before').disabled = $('airplane-next').disabled = starting;   // the airplane picked is the one being made ready
  for (const id of ['resume', 'new-flight']) $(id).classList.toggle('primary', id === says.bright);
  $('dot').hidden = $('update').hidden = !says.dot;
}

// ---- the flight on screen, and the game in its Worker ----
// `choice` is the pilot's on the menu's Airplane tab, kept between visits (milestone 3 re-planned, pull request 2): an
// airplane of the one list (src/sim/aircraft/list.js) by its model name, the first in it if nothing is saved or the saved
// one is no longer there, or Random (milestone 6.5, pull request 2; #139). `aircraft` is the airplane parked, paused or
// flying. They part when the pilot picks another: a pick changes nothing until New flight, which flies the choice
// (milestone 7.1, pull request 3; to 0.0.66 a pick reloaded the app). Random draws at each New flight, never the airplane
// just flown: `flown`, kept too, so that a visit's first is never the last one of the visit before.
const AIRCRAFT_KEY = 'fsg.aircraft';
const FLOWN_KEY = 'fsg.aircraftFlown';
let choice = null, flown = null;
try { choice = localStorage.getItem(AIRCRAFT_KEY); flown = localStorage.getItem(FLOWN_KEY); } catch { /* storage may be blocked: the first in the list */ }
let aircraft = aircraftOf(choice, flown);
if (choice !== RANDOM.model) choice = aircraft.model;
const launchedWith = choice;   // the choice the airplane parked at launch was made for
// The HUD (Wings', Rage's before it), or with it off just its airspeed and altitude. Altitude reads at the
// wheels, and below 2,000 ft above the ground it is the radar altitude, with an R.
const hud = createHud($('hud'), () => $('safe').getBoundingClientRect());
let hudOn = true;
const flight = startFlight($('view'), aircraft, {
  space: () => $('airplane-space').getBoundingClientRect(),   // where the Airplane tab has its airplane
  onReadout(reading, project, view) {
    if (mode !== 'flying') return;   // the HUD is in flight only: its canvas is hidden with the controls
    const text = readouts(reading.knots, reading.feet, reading.aboveGround);
    hud.draw({ ...reading, airspeed: text.airspeed, altitude: text.radar || text.altitude }, project, view, hudOn);
  },
});
// The game: JSBSim in its Worker, with the airplane parked on the numbers and held. It is started as soon as
// Hawaii is on the device, so that New flight has nothing more to wait for; held, the Worker rests. `jsbsim` is what the
// debug overlay says about it: null while it starts, then which build (and why, for the fallback), or the error.
// `home` is where every flight starts (pull request 6): on the numbers of 8R at Honolulu (index.start), as the
// Worker is asked to park it; the Worker's reply says where it did, and the picture takes it from there.
// With the random runway switch on (pull request 8), every New flight starts somewhere else (nextStart, below).
let game = null, jsbsim = null, home = null;

// ---- the pilot's controls (after Wings) ----
// The throttle and the buttons live here; the stick comes from tilt. They go to the Worker as each sensor
// reading and each touch arrives, not once a frame, so a slow screen adds no delay to the hands.
// `flaps` is down or up (true or false), or for an airplane with a flap lever the setting chosen, 0 to 1.
const pilot = { throttle: 0, gear: true, flaps: 0, speedbrake: false, brake: true, rudder: 0, trim: false };   // as the airplane parks: parkControls
// Returns the request, which settles once the flight has the controls (the Trim button waits on it), or nothing.
const send = () => {
  if (mode !== 'flying' || !game) return undefined;
  const sent = game.controls(controlsFrom(pilot, tilt.stick, aircraft));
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
// The controls that are an airplane's own: which of them it has, the throttle's detent and the flap rocker's settings. They
// are made for the airplane that is flying, and again when a new flight changes it (milestone 7.1, pull request 3), from
// clean copies of the page's own, so what listened for the airplane before goes with its controls. The buttons as they are
// now are kept here for the rest of the file.
const OWN_CONTROLS = ['throttle', 'toggles', 'rudder', 'trim'].map((id) => $(id).cloneNode(true));
let flapStops, buttons, throttle, brakesButton, rudder, trimButton;
function fitControls() {
  for (const clean of OWN_CONTROLS) $(clean.id).replaceWith(clean.cloneNode(true));
  throttle = createThrottle($('throttle'), (value) => { pilot.throttle = value; send(); }, { mil: aircraft.mil ?? null, detent: aircraft.detent ?? null });
  // A button shows only if the airplane has the thing: the Cessna has flaps and brakes. An airplane with more
  // than one flap setting has the flap lever in the Flaps button's place: up and down, and between them what the
  // setting is (milestone 3, PR F; a rocker with chevrons since 0.0.41). Each button says only its name; its colour says
  // whether it is down, out or on (aria-pressed; the owner, 7 December 2026).
  flapStops = flapSettings(aircraft);
  buttons = buttonsFor(aircraft).filter(([control]) => !(flapStops && control === 'flaps'));
  for (const el of $('toggles').children) el.hidden = el.id === 'flap-lever' ? !flapStops : !buttons.some(([control]) => control === el.id);
  for (const [control, name] of buttons) $(control).textContent = name;
  const tap = (control) => { pilot[control] = !pilot[control]; showButtons(); send(); };
  for (const [control] of buttons) if (control !== 'brake') $(control).addEventListener('click', () => tap(control));
  // The Brakes button does nothing with no weight on the wheels, and is faded there: the brakes stay as they were left
  // (src/ui/brakes.js; issue #111). The flight has the same rule (src/sim/game.js).
  brakesButton = buttons.some(([control]) => control === 'brake') ? createBrakesButton($('brake'), () => tap('brake')) : null;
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
  rudder = aircraft.controls.rudder ? createRudder($('rudder'), (value) => { pilot.rudder = value; send(); }) : null;
  $('rudder').hidden = !rudder;
  $('controls').classList.toggle('has-rudder', Boolean(rudder));
  // The Trim button, for an airplane whose settings give it the control, shown on a flight that flies Advanced Trim:
  // held, it sends `trim`; let go after the copilot took the elevator, the phone's angle in pitch is the new level
  // (src/ui/trim.js). Let go whenever the flight is not running, as the rudder is centred.
  trimButton = aircraft.controls.trim ? createTrimButton($('trim'), { tilt, said: () => copilot.said, onChange(held) { pilot.trim = held; return send(); } }) : null;
  $('copilot-trim').hidden = !(aircraft.assists?.copilotTrim && trimButton);   // its switch in Settings, only for an airplane whose copilot can trim
}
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
// Advanced Trim (milestone 4.5, pull request 12; docs/milestones/4.5.md, section 6). `on` is the menu's switch,
// and `flying` whether the flight now parked or flying flies Advanced Trim (the Worker's word: an airplane whose
// copilot cannot trim flies as it always did). `said` is what that flight last said of the copilot's trim beside its
// state ({ has, trimming, knots, can }), and `id` its number, so a state of an earlier flight is not taken for it.
const copilot = { on: false, flying: false, said: null, id: null };
/** The flight's word on its trim (the Worker's reply to "fly", or to the switch): the Trim button shows if it flies Advanced Trim. */
const trimIs = (reply) => {
  Object.assign(copilot, { flying: Boolean(reply.copilotTrim && trimButton), said: reply.trim ?? null });
  trimButton?.letGo();
  trimButton?.show(copilot.said);
  $('trim').hidden = !copilot.flying;
};
/** A flight has begun in `next` (the Worker's reply to "fly"): the picture and the controls take it, and the Trim button shows if it flies Advanced Trim. */
const began = (reply, next) => {
  flight.began(reply, next);
  if (next !== aircraft) {
    aircraft = next;
    fitControls();
  }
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
  const parked = parkedFor(aircraft);
  Object.assign(pilot, { gear: parked.gear, flaps: parked.flaps, speedbrake: parked.speedbrake, brake: parked.brake });
  throttle.set(parked.throttle);
  throttle.letGo();
  rudder?.centre();
  trimButton?.letGo();
  showButtons();
};
fitControls();
parkControls();
// The last touchdown, for the debug overlay: how hard, how fast, how much g.
let touchdown = null;

// ---- Hawaii: downloaded once, then always on the device (milestone 4, pull request 5; after Wings' prepareHawaii, src/main.js, commit 6d689b7) ----
// The status line says how far the download has got; New flight waits for it all, and JSBSim's Worker is
// started only once it is complete, so the fast build's start marker (src/fdm.js) is never held through it. If it
// stops (no signal), it carries on when the device is back online; closed, it carries on at the next visit.
// `hawaii` is what the debug overlay says about it: the bytes on the device and of them all, and the height of 8R's
// threshold as JSBSim's Worker reads it from the store, or why it could not; `stopped` while it waits to carry on. It resolves with Hawaii, for the picture.
const hawaii = { have: null, total: null, ready: false, stopped: false, eightRFt: null, error: null };
async function prepareHawaii() {
  const progress = (done, total) => { Object.assign(hawaii, { have: done, total }); refresh(); showDev(); };
  let opened = null;
  for (;;) {
    let going = true;   // this try: sheets still coming in after one has failed do not say it is going again
    try {
      opened = await openHawaii();
      const { have, total } = await opened.missing();
      progress(have, total);
      if (have === total) break;
      await opened.download((done, all) => { if (going) hawaii.stopped = false; progress(done, all); });
      break;
    } catch {
      going = false;
      hawaii.stopped = true;
      refresh();
      await new Promise((resolve) => { window.addEventListener('online', resolve, { once: true }); setTimeout(resolve, 15000); });
    }
  }
  Object.assign(hawaii, { ready: true, stopped: false });
  refresh();
  showDev();
  return opened;
}

const openGame = (next, start) => {
  game = null;
  jsbsim = null;
  stopped = null;
  refresh();
  showDev();
  return startGame(next, start, {
    first: { copilotTrim: copilot.on },
    onState(message) {
      flight.state(message);
      brakesButton?.show(flight.onWheels);
      if (copilot.flying && message.flight === copilot.id) { copilot.said = message.trim ?? null; trimButton.show(copilot.said); }
      for (const event of message.events ?? []) if (event.type === 'touchdown') touchdown = event;
      if (message.ended && mode === 'flying') crashed(message.ended);
    },
    // The Worker has failed: whatever was going on is over. New flight opens a fresh one.
    onFailure(error) { crashed({ reason: String(error?.message ?? error) }); },
  }).then((opened) => {
    game = opened;
    jsbsim = { build: opened.build, why: opened.why, version: opened.version, says: opened.says };
    began(opened.first, next);
    refresh();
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
// Claude Code. Switched on and off in Settings, off until the pilot
// turns it on, and the choice is kept between visits. It is written when
// something changes, and four times a second in flight: nothing here runs every frame.
// In flight it shows how the flight is running, with the worst of each number since
// New flight; on the menu screen those numbers stay, for a screenshot.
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
  // On the Airplane tab, first, over the card: how its turntable is running (milestone 7.1, pull request 4).
  if (s.turntable?.model) lines.unshift(`${s.turntable.model} turning   ${s.turntable.fps.toFixed(0)} frames/s (least ${s.turntable.leastFps.toFixed(0)})   ${s.draws} draws`);
  if (s.time !== undefined) {
    lines.push(
      `${aircraft.model}   ${mode === 'start' ? 'parked' : mode}   ${s.fps.toFixed(0)} frames/s (least ${s.leastFps.toFixed(0)})   ${s.draws} draws`,
      // Seconds the flight has stood still for ground that had not loaded (pull request 6): 0 on a phone that keeps up.
      `${s.stepsPerSecond.toFixed(1)} steps/s   ${s.droppedSeconds.toFixed(2)} s dropped   ${s.waitedSeconds.toFixed(1)} s waited for ground`,
      // The tiles of Hawaii still to go into the picture; and, for issue #180, the slowest frame while some were and while
      // none were (milestone 8.5, pull request 3: in the place of the states' count, and gone again with pull request 4).
      `${s.tilesWaiting} tiles waiting   slowest frame ${s.slowestMs[1].toFixed(0)} ms with them, ${s.slowestMs[0].toFixed(0)} not`,
      `picture ${s.behindMs.toFixed(0)} ms behind (99 in 100 within ${s.behindWithinMs}, most ${s.behindMostMs.toFixed(0)})`,
      `${whole(s.northFt)} ft N, ${whole(s.eastFt)} ft E, ${whole(s.aboveGroundFt - aircraft.standingFt)} ft up`,
      `heading ${String(Math.round(s.headingDeg) % 360).padStart(3, '0')}, ${s.knots.toFixed(0)} kt` +
        (s.propellerRpm === null ? '' : `, ${whole(s.propellerRpm)} RPM`) +
        (s.engines === null ? '' : `, ${whole(s.engines.thrust.reduce((a, b) => a + b, 0))} lb`) +   // a jet: both engines' thrust
        // The engine's gauge to a tenth (milestone 6.5, pull request 1), where this line has no other power number: the
        // KC-135R's N1. The F-4C's and the P-51D's would take it past the 59 characters the smallest iPhone has room for.
        (s.gauge === null || s.propellerRpm !== null || s.engines !== null ? '' : `, ${aircraft.gauge.label} ${s.gauge.toFixed(1)}`) +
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
// The overlay's clock: only with the debug overlay on, and only in flight or with the Airplane tab open.
const devClock = () => {
  const wanted = devOn && (mode === 'flying' || flight.status().turntable !== undefined);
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
// 8R at Honolulu; on, every New flight starts on a runway end picked at random from both ends of every runway in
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
// it takes hold at once, on a paused flight too (milestone 5, feel round 1; to 0.0.52 it waited for the next flight).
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

/** Where the next flight starts: a runway end picked at random, or 8R. */
const nextStart = () => {
  startedFrom = randomOn ? randomEnd(ends, startedFrom) : homeFrom;
  return runwayStart(startedFrom.way, startedFrom.from);
};

// The Airplane tab (since 0.0.68, milestone 7.1, pull request 4, as the owner judged it on the mockup; in 0.0.66 and
// 0.0.67 a list of names, and before that the picker, a row on the pause screen: milestone 3 re-planned, pull request 2,
// #44): one airplane at a time, turning, with its card, and an arrow to the next and the one before; Random last, a
// choice and not an airplane (#139). What it shows is the pilot's choice: kept as fsg.aircraft, it changes nothing else
// until New flight, so a paused flight is still there for Resume. Its arrows are live but while a new flight is made.
const showCard = () => {
  const card = cardOf(choice);
  $('airplane').dataset.model = choice;
  $('airplane-name').textContent = card.name;
  $('airplane-speeds').replaceChildren(...card.speeds.map(([what, fast]) => {
    const row = document.createElement('div');
    row.append(Object.assign(document.createElement('dt'), { textContent: what }), document.createElement('i'), Object.assign(document.createElement('dd'), { textContent: fast }));
    return row;
  }));
  $('airplane-line').textContent = card.line;
  $('airplane-credit').textContent = card.credit;
  $('airplane-random').hidden = choice !== RANDOM.model;
};
/** The picture behind the menu: the airplane picked, turning, while its tab is open, and otherwise the flight. */
function showAirplane() {
  const open = !$('menu').hidden && !$('tab-airplane').hidden;
  flight.show(open ? (choice === RANDOM.model ? null : aircraftOf(choice)) : undefined);
  showDev();
  devClock();
}
for (const [id, by] of [['airplane-before', -1], ['airplane-next', 1]]) {
  $(id).addEventListener('click', () => {
    choice = stepFrom(choice, by);
    try { localStorage.setItem(AIRCRAFT_KEY, choice); } catch { /* storage may be blocked; the choice still holds for this visit */ }
    showCard();
    showAirplane();
  });
}
showCard();

// ---- the menu's map (milestone 4, pull request 7; after Wings' src/main.js, commit 6d689b7) ----
// The islands from their photographs, north up, a dot on every airport, and the airplane where it is, pointing the
// way it heads: where the newest state has it, or before JSBSim has parked it, where it is to be parked. Made once
// Hawaii is on the device; before that its tab is plain sea.
let map = null;
const showMap = () => {
  if (!map) return;
  const s = flight.status();
  map.show(s.northFt === undefined ? { north: home.north, east: home.east, heading: home.headingDeg } : { north: s.northFt * FT, east: s.eastFt * FT, heading: s.headingDeg });
};

// New flight waits for the two things a flight needs: the airplane's model, and the game in its Worker, which is started
// once Hawaii is all on the device.
const opened = prepareHawaii().then((islands) => {
  map = createMap($('map'), $('zoom'), islands, flight.silhouette);
  $('tab-map').removeAttribute('data-empty');
  ends = runwayEnds(islands.index.runways);
  const end = homeEnd(islands.index);
  homeFrom = startedFrom = ends.find((e) => e.way === end.way && e.from === end.from);
  home = runwayStart(homeFrom.way, homeFrom.from);
  showMap();
  flight.land(islands, home);
  return openGame(aircraft, home);
});
flight.ready.then(showMap, () => {});   // the airplane is on the map once its model gives its shape
Promise.all([flight.ready, opened]).then(() => {
  pictureReady = true;
  refresh();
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
  get aircraft() { return aircraft.model; },   // the airplane parked, paused or flying
  get choice() { return choice; },   // what the Airplane tab shows, and the next New flight flies: an airplane's model, or random (#139)
});

// ---- flying, pausing, a new flight (after Wings) ----
let motionAllowed = false;   // the pilot has allowed motion access on this visit
const isPortrait = () => window.innerHeight > window.innerWidth;   // read directly: the media query's answer can be stale
// The screen is kept awake only in flight. On the menu it is let go, so a phone put down with the app open can sleep.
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
  showMenu(false);
  game.hold(false).catch(() => {});   // a Worker that has failed says so itself (onFailure)
  send();   // the controls as they stand now
  flight.fly();
  devClock();
};
/** The menu opens, on its map: a pause or a crash. */
const openMenu = () => {
  letSleep();
  showMenu(true);
  showMap();
  devClock();
  showDev();
  checkForUpdate();
};
const pause = () => {
  if (starting) interrupted = true;
  if (mode !== 'flying') return;
  mode = 'paused';
  throttle.letGo();   // it stays where it was set; a thumb still on it when the app was left has it no more
  rudder?.centre();   // and sent so as the flight resumes (takeOff): a thumb on the slider when the app was left asks for nothing
  trimButton?.letGo();   // the same for the Trim button: let go as a lifted thumb lets go
  game?.hold(true).catch(() => {});
  flight.hold();
  openMenu();
};
// The flight is over. A crash (a hard arrival or water, with the crash override off) says which, in a line.
// Anything else is the flight model or its Worker failing: the status line says so in a few words and what to do
// (src/ui/menu.js), and the error's own words go to the debug overlay.
function crashed(why) {
  mode = 'crashed';
  ended = why;
  denied = false;
  throttle.letGo();
  rudder?.centre();
  trimButton?.letGo();
  flight.hold();
  stopped = crashSays(why) === null ? why.reason : null;
  openMenu();
}

// A new flight in `next`, parked at `start` and held: in the Worker that is going, or after a failure in a fresh one. Its
// model first, so that a flight there is stays whole until both are ready. The
// menu stays up, its buttons dimmed, until the ground there is ready and the flight is made
// (after Wings' newFlight, src/main.js, commit 6d689b7).
const newFlight = async (next, start) => {
  await flight.load(next);
  pictureReady = true;
  if (!game || game.failed) await openGame(next, start);
  else began(await game.fly({ aircraft: next, held: true, crashOverride: overrideOn, copilotTrim: copilot.on, start }), next);
};
// New flight (milestone 7.1, pull request 2: it replaces Fly and Restart): always a new flight, parked on the numbers
// (8R's, or with random runway on, another runway end's), and straight into it. One tap, with no warning. The first
// flight of a visit is the one already parked on 8R, unless random runway moves it or another airplane has been picked.
// It flies the pilot's choice, and Random draws at each one (src/sim/aircraft/list.js, aircraftOf). After a Worker has
// failed, a fresh Worker first.
$('new-flight').addEventListener('click', async () => {
  if (starting || mode === 'flying' || isPortrait()) return;
  // Asking for motion access must be the first thing in the tap, or iOS refuses it.
  const asked = !motionAllowed, allowed = asked ? tilt.request() : Promise.resolve(true);
  keepAwake();
  starting = true;
  interrupted = false;
  denied = false;
  refresh();
  try {
    if (!(await allowed)) { denied = true; letSleep(); return; }
    motionAllowed = true;
    if (asked) interrupted = false;   // the motion prompt itself takes focus from the app: that alone is no reason to wait
    // (The Advanced trim switch, changed before the first flight, has told the parked flight already: `tellTrim`.)
    const first = mode === 'start' && choice === launchedWith;   // the airplane parked at launch is the one to fly
    if (!first || randomOn || !game || game.failed) {
      await newFlight(first ? aircraft : aircraftOf(choice, flown), nextStart());
      if (!game) return;   // it did not start: the status line says so
      parkControls();
    }
    flown = aircraft.model;
    try { localStorage.setItem(FLOWN_KEY, flown); } catch { /* storage may be blocked; it still holds for this visit */ }
    tilt.recenter();
    starting = false;
    // The new flight is there, held. While it was being made, or while iOS asked for motion access, the app may have
    // been hidden, lost focus, or the device been turned upright; pause() could only note it then, with no flight
    // running. So look again: if so, the new flight waits on the menu, held, for Resume.
    if (interrupted || document.hidden || isPortrait()) { mode = 'paused'; openMenu(); } else takeOff();
  } catch (error) {
    crashed({ reason: String(error?.message ?? error) });
  } finally {
    starting = false;
    refresh();
  }
});
$('pause').addEventListener('click', pause);
$('resume').addEventListener('click', () => {
  if (mode !== 'paused' || starting || isPortrait()) return;
  keepAwake();
  takeOff();
});
recenterButton.addEventListener('click', () => tilt.recenter());

// Leaving the app, anything that takes focus from it, or turning the phone to portrait pauses the flight. It
// resumes only from the menu. Control Center and its screen-recording menu can't pause it: iOS tells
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
// A new version is offered in Settings, with a dot on its tab, and never in flight; it is taken only when the pilot taps.
let registration = null, updateAccepted = false;

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    registration = reg;
    // A new worker that has installed while an old one still runs the app is
    // an update waiting to be taken. (With no old one, it's the first install.)
    const watch = (w) => {
      if (!w) return;
      const check = () => {
        if (w.state === 'installed' && navigator.serviceWorker.controller) { waiting = w; refresh(); }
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
// back to the screen or the menu opens. Nothing activates until the offer is taken.
function checkForUpdate() { registration?.update().catch(() => {}); }

$('update').addEventListener('click', () => {
  if (!waiting) return;
  updateAccepted = true;
  waiting.postMessage('skip-waiting');
});

refresh();
