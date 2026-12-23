// The mockup of the one menu screen (milestone 7.1, pull request 1: docs/milestones/7.1.md). It reads the app's own
// map (src/map.js), sky and light (src/render/world.js), models (src/render/aircraft.js), camera and airplane list, and
// changes none of them. No JSBSim, no service worker, and nothing kept on the phone: Hawaii's few map sheets are read
// from the network, not from the app's store. Taken out at the milestone's closeout.
import * as THREE from 'three';
import { createMap } from '../src/map.js';
import { createAircraft } from '../src/render/aircraft.js';
import { createChaseCamera } from '../src/render/camera.js';
import { FAR, createWorld } from '../src/render/world.js';
import { LIST, RANDOM } from '../src/sim/aircraft/list.js';
import { INDEX, sheetKey } from '../src/sim/hawaii.js';
import { APP_VERSION } from '../src/version.js';

const $ = (id) => document.getElementById(id);
const APP = new URL('../', import.meta.url);
const index = await (await fetch(new URL(INDEX, APP))).json();

// ---- the states (section 4's table) ----
const mb = Math.round(index.bytes / 1e6);
const DOWNLOAD = { empty: true, wait: true };
const STATES = {
  first: { link: 'First launch', ...DOWNLOAD, text: `Hawaii: 120 of ${mb} MB` },
  stopped: { link: 'Download stopped', ...DOWNLOAD, long: true, text: 'Hawaii’s download stopped. It carries on when the device is back online.' },
  ready: { link: 'Ready', text: 'Hold the device like a steering wheel.' },
  paused: { link: 'Paused', paused: true, title: 'Paused' },   // and the airplane's name
  crashed: { link: 'Crashed', title: 'Crashed', text: 'Hard impact: 2,300\u00a0ft/min' },
  water: { link: 'Crashed, water', title: 'Crashed', text: 'Water' },
  wrong: { link: 'Something went wrong', long: true, title: 'Something went wrong.', text: 'Tap New flight. If it happens again, reopen FSG.' },
  denied: { link: 'Motion denied', long: true, title: 'Motion access denied.', text: 'Reopen FSG, tap New flight and allow motion. If it doesn’t ask, allow motion in your browser’s settings.' },
  update: { link: 'Update waiting', text: 'Hold the device like a steering wheel.' },
};

// ---- the airplanes: two speeds and the paint (the owner, 23 December 2026) ----
// The speeds the pilot takes action on, in whole knots (the owner, the same day: "When to lift the nose. When to let the
// airplane fly rather than hold it on the runway. The speed to fly down final"). Rotate, at the takeoff flaps, and
// approach, gear and full flaps, are his own speeds, as docs/speeds.md has them. The Mustang lifts its tail and flies
// off, so its first is its takeoff speed: 96.1, flown with a third of back tilt from 90 knots (tests/p51d-ground.test.js).
// Where a nosewheel first comes up with full back tilt held (the KC-135R's, 132) is not a speed to fly by. What each
// wears is read off its model and models/CREDITS.md; the words are a draft, his to change.
const SAYS = {
  f4c: { name: 'F-4C Phantom II', rotate: ['1/2', 150], approach: ['full', 150], paint: 'Painted as Robin Olds’ Phantom, “SCAT XXVII”.' },
  p51d: { name: 'P-51D Mustang', takeoff: ['1/2', 96], approach: ['full', 105], paint: 'Bare metal, as delivered in March 1944.', credit: 'Model: FlightGear, Hal Van Engel and others, GPL 2' },
  kc135r: { name: 'KC-135R Stratotanker', rotate: ['20°', 137], approach: ['50°', 149], paint: 'Painted as “High Life” of the 100th ARW.' },
  b26b: { name: 'B-26B Marauder', rotate: ['30°', 78], approach: ['40°', 122], paint: 'Painted as “Flak-Bait” of the 322nd Bomb Group.' },
};
const PICKS = [...LIST.map(({ aircraft }) => aircraft.model), RANDOM.model];
const aircraftOf = (model) => LIST.find(({ aircraft }) => aircraft.model === model).aircraft;
const shortName = (model) => LIST.find(({ aircraft }) => aircraft.model === model).name;

let state = null, tab = 'map', inFlight = false, waiting = false;
let pick = PICKS[0], flown = PICKS[0];   // the airplane the tab shows, and the one of the last flight
// The airplane in the picture: the tab's own on the Airplane tab; elsewhere the flight's, or before one the one to fly.
const wanted = () => {
  if (tab === 'airplane' && !inFlight) return pick === RANDOM.model ? null : pick;
  return inFlight || STATES[state].paused || STATES[state].title === 'Crashed' || pick === RANDOM.model ? flown : pick;
};

// ---- the picture: the app's sky, light and models, on one renderer ----
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const scene = new THREE.Scene();
const world = createWorld(scene, renderer);
const chase = createChaseCamera(FAR);
const lens = new THREE.PerspectiveCamera(30, 1, 0.5, FAR);
let plane = null, planeOf = null, loading = null;   // one model held at a time; the one before is freed
const silhouettes = {};
const free = (root) => {
  scene.remove(root);
  root.traverse((part) => {
    part.geometry?.dispose();
    for (const material of [part.material].flat().filter(Boolean)) {
      for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap']) material[key]?.dispose();
      material.dispose();
    }
  });
};
const load = async () => {
  const model = wanted();
  if (model === loading && model !== null) return wake();
  loading = model === planeOf ? null : model;   // one on its way that is no longer wanted is freed when it comes
  if (loading === null) return wake();
  const aircraft = aircraftOf(model);
  const next = createAircraft({ ...aircraft, glb: new URL(aircraft.glb, APP).href });
  try { await next.ready; } catch { if (loading === model) loading = null; return; }   // no signal: asked for again at the next tap
  if (loading !== model) return free(next);   // another was picked meanwhile
  loading = null;
  if (plane) free(plane);
  plane = next; planeOf = model;
  scene.add(plane);
  world.lightAirplane(plane);
  chase.frame(plane.size);
  silhouettes[model] = plane.silhouette(renderer);
  showMap();
  wake();
};

let turn = -0.7, last = null, frame = null, left = 0;   // radians round; frames still to draw at rest
const rate = { frames: 0, since: null, least: Infinity, warm: 0 };
const restRate = () => Object.assign(rate, { frames: 0, since: null, least: Infinity, warm: 0 });
const turning = () => tab === 'airplane' && !inFlight && !document.hidden;
const draw = (time) => {
  const elapsed = last === null ? 0 : Math.min((time - last) / 1000, 0.25);
  last = time;
  const width = canvas.clientWidth, height = canvas.clientHeight, ratio = Math.min(devicePixelRatio || 1, 2);   // as src/flight.js
  if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
  }
  let camera;
  if (tab === 'airplane' && !inFlight) {
    // Turning slowly, once round in 20 s, in the middle of the space over the card, as wide as fits at any heading.
    turn += elapsed * 2 * Math.PI / 20;
    const card = $('airplane').getBoundingClientRect(), panel = $('panel').getBoundingClientRect();
    const across = panel.width, tall = card.top - panel.top;
    const focal = height / 2 / Math.tan(lens.fov * Math.PI / 360);
    if (plane) {
      plane.visible = wanted() !== null && planeOf === wanted();
      plane.position.set(0, 1000, 0);
      plane.quaternion.setFromEuler(new THREE.Euler(0, turn, 0));
      plane.set({ gear: 1, flaps: 0, elevator: 0.5, aileron: 0.5, rudder: 0.5 });
      plane.propeller(0, 0);
      const away = plane.size * focal / Math.min(across * 0.85, tall * 2) + plane.size / 2, up = 14 * Math.PI / 180;
      lens.position.set(0, 1000 + away * Math.sin(up), away * Math.cos(up));
      lens.lookAt(0, 1000, 0);
    }
    lens.aspect = width / height;
    lens.setViewOffset(width, height, width / 2 - (panel.left + across / 2), height / 2 - (panel.top + tall / 2), width, height);
    lens.updateProjectionMatrix();
    camera = lens;
    rate.since ??= time;
    rate.frames++;
    if (time - rate.since >= 1000) {
      const fps = rate.frames * 1000 / (time - rate.since);
      if (rate.warm++ >= 1) rate.least = Math.min(rate.least, fps);   // the first second is the start, not the running
      $('fps').textContent = `${fps.toFixed(0)} frames/s${rate.least < Infinity ? ` (least ${rate.least.toFixed(0)})` : ''}`;
      rate.frames = 0; rate.since = time;
    }
  } else {
    if (plane) {   // the still of a flight: in a gentle left turn, clean, the propellers turning
      plane.visible = true;
      plane.position.set(0, 1000, 0);
      plane.quaternion.setFromEuler(new THREE.Euler(0.05, 0.6, 0.35, 'YXZ'));
      plane.set({ gear: 0, flaps: 0, elevator: 0.55, aileron: 0.5, rudder: 0.5 });
      plane.propeller(1400, 0);
      chase.reset();
      chase.update(plane.position, plane.quaternion, 0, 0);
    }
    chase.camera.aspect = width / height;
    chase.camera.updateProjectionMatrix();
    camera = chase.camera;
  }
  world.follow(camera);
  renderer.render(scene, camera);
  left--;
  frame = turning() || left > 0 ? requestAnimationFrame(draw) : null;
  if (frame === null) last = null;
};
function wake() {
  left = 10;   // a few frames after a change, then rest, as the app
  if (frame === null && !document.hidden) frame = requestAnimationFrame(draw);
}
document.addEventListener('visibilitychange', () => { if (frame !== null) cancelAnimationFrame(frame); frame = null; last = null; restRate(); wake(); });
new ResizeObserver(wake).observe(canvas);

// ---- the map: the app's own, its photographs read from the network and not kept ----
const sheets = new Map();
const tiles = new Map(index.tiles.map((t) => [t.slice(0, 3).join('/'), t]));
const plain = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' };
const pictures = async (level, i, j) => {
  const t = tiles.get(`${level}/${i}/${j}`);
  if (!t) return null;
  const [, , , name, ho, hl, co, cl] = t;
  if (!sheets.has(name)) sheets.set(name, fetch(sheetKey(index, name, APP)).then((answer) => answer.blob()));
  const blob = await sheets.get(name);
  const [height, colour] = await Promise.all([[ho, hl, 'image/png'], [co, cl, 'image/webp']].map(([from, long, type]) => createImageBitmap(blob.slice(from, from + long, type), plain)));
  return { height, colour };
};
let map = null, mapOf = null;
// src/map.js colours the airplane once, so another airplane needs a new map, on a fresh canvas and zoom button.
function showMap() {
  const model = pick === RANDOM.model || STATES[state].paused || STATES[state].title === 'Crashed' ? flown : pick;
  if (!map || (silhouettes[model] && mapOf !== model)) {
    for (const id of ['map', 'zoom']) $(id).replaceWith($(id).cloneNode(true));
    map = createMap($('map'), $('zoom'), { index, pictures }, () => silhouettes[model] ?? null);
    mapOf = silhouettes[model] ? model : null;
  }
  const over = STATES[state].paused || STATES[state].title === 'Crashed';
  map.show(over ? { north: 12000, east: 62000, heading: 110 } : { north: 0, east: 0, heading: 90 });   // off Molokai, or on 8R
}

// ---- the screen ----
function showTab(name) {
  tab = name;
  $('menu').dataset.tab = name;
  for (const button of $('tabs').children) button.setAttribute('aria-selected', String(button.dataset.tab === name));
  for (const each of ['map', 'airplane', 'settings']) $(`tab-${each}`).hidden = each !== name;
  $('fps').textContent = '';
  restRate();
  load();
}
function show(name) {
  state = name;
  const s = STATES[name];
  if (name === 'update') waiting = true;
  inFlight = false;
  $('controls').hidden = true;
  $('menu').hidden = false;
  $('status-title').textContent = s.title ?? '';
  $('status-text').textContent = s.paused ? shortName(flown) : s.text;
  $('status').toggleAttribute('data-long', Boolean(s.long));
  $('resume').disabled = $('recenter').disabled = !s.paused;
  $('new-flight').disabled = Boolean(s.wait);
  $('resume').classList.toggle('primary', Boolean(s.paused));
  $('new-flight').classList.toggle('primary', !s.paused);
  $('dot').hidden = $('update').hidden = !waiting;
  $('tab-map').toggleAttribute('data-empty', Boolean(s.empty));
  for (const link of $('strip').children) link.setAttribute('aria-current', String(link.hash === `#${name}`));
  history.replaceState(null, '', `#${name}`);
  showTab('map');   // it always opens on Map
  showMap();
}
const fly = () => {
  inFlight = true;
  $('menu').hidden = true;
  $('controls').hidden = false;
  load();
};
const strip = (open) => { $('strip').hidden = !open; $('states').setAttribute('aria-expanded', String(open)); };

for (const [name, { link }] of Object.entries(STATES)) $('strip').append(Object.assign(document.createElement('a'), { href: `#${name}`, textContent: link }));
$('strip').addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link) return;
  event.preventDefault();
  waiting = false;
  strip(false);
  show(link.hash.slice(1));
});
$('states').addEventListener('click', () => strip($('strip').hidden));
$('tabs').addEventListener('click', (event) => { const button = event.target.closest('button'); if (button) showTab(button.dataset.tab); });
$('new-flight').addEventListener('click', () => {
  const others = LIST.map(({ aircraft }) => aircraft.model).filter((model) => model !== flown);
  flown = pick === RANDOM.model ? others[Math.floor(Math.random() * others.length)] : pick;
  fly();
});
$('resume').addEventListener('click', fly);
$('pause').addEventListener('click', () => show('paused'));
$('recenter').addEventListener('click', () => { $('recenter').textContent = 'Recentered ✓'; setTimeout(() => { $('recenter').textContent = 'Recenter'; }, 1500); });
$('update').addEventListener('click', () => { waiting = false; show('ready'); });
$('switches').addEventListener('click', (event) => {
  const row = event.target.closest('button');
  row?.setAttribute('aria-checked', String(row.getAttribute('aria-checked') !== 'true'));
});

const showPick = () => {
  const says = SAYS[pick];
  $('airplane-name').textContent = says?.name ?? 'Random';
  $('speeds').replaceChildren(...(says ? [says.takeoff ? ['Takeoff speed', says.takeoff] : ['Rotate speed', says.rotate], ['Approach speed', says.approach]].map(([what, [flaps, knots]]) => {
    const row = document.createElement('div');
    row.append(Object.assign(document.createElement('dt'), { textContent: `${what}, flaps ${flaps}` }), document.createElement('i'),
      Object.assign(document.createElement('dd'), { textContent: `${knots} knots` }));
    return row;
  }) : []));
  $('line').textContent = says?.paint ?? 'A different airplane at each New flight.';
  $('credit').textContent = says?.credit ?? '';
  $('question').hidden = Boolean(says);
};
const step = (by) => {
  pick = PICKS[(PICKS.indexOf(pick) + by + PICKS.length) % PICKS.length];
  showPick();
  load();
};
$('next').addEventListener('click', () => step(1));
$('before').addEventListener('click', () => step(-1));

$('version').textContent = APP_VERSION;
showPick();
show(STATES[location.hash.slice(1)] ? location.hash.slice(1) : 'ready');
window.addEventListener('hashchange', () => { if (STATES[location.hash.slice(1)]) { waiting = false; show(location.hash.slice(1)); } });
// For the check beside this file (check.chromium.mjs).
window.mockup = Object.freeze({ states: Object.keys(STATES), get plane() { return planeOf; }, get wanted() { return wanted(); }, get still() { return frame === null; }, get memory() { return { ...renderer.info.memory }; } });
