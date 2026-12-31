// FSG's service worker: caches the whole app so it works offline.
// After 135crewdog/wings, sw.js, commit 6d689b7 (first copied at 557a8d0;
// itself after Rage's), with FSG's prefix and file list.
//
// Every app on this origin shares storage, so every cache here starts with
// "fsg-" and only caches that start with "fsg-" are ever deleted. It never
// skips waiting on its own; the app offers the update and posts
// "skip-waiting" when the pilot accepts.

const VERSION = '0.0.81';   // the same value as APP_VERSION in src/version.js
const CACHE = `fsg-${VERSION}`;
// Hawaii's tiles (173 MB) live in a store of their own that no update touches:
// src/hawaii.js fills it once, and replaces only the sheets that change. Its
// name is STORE in src/sim/hawaii.js; tests/app.test.js holds the two the same.
const HAWAII = 'fsg-hawaii';
const FILES = [
  './',
  './index.html',
  './style.css',
  './manifest.webmanifest',
  './icons/icon-32.png',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './src/main.js',
  './src/version.js',
  './src/fdm.js',
  './src/flight.js',
  './src/hawaii.js',
  './src/hud.js',
  './src/instruments.js',
  './src/map.js',
  './src/readouts.js',
  './src/input/look.js',
  './src/input/pilot.js',
  './src/input/tilt.js',
  './src/render/aircraft.js',
  './src/render/between.js',
  './src/render/camera.js',
  './src/render/frames.js',
  './src/render/plume.js',
  './src/render/surfaces.js',
  './src/render/terrain.js',
  './src/render/turntable.js',
  './src/render/world.js',
  './src/sim/aircraft/b26b.js',
  './src/sim/aircraft/f35a.js',
  './src/sim/aircraft/f4c.js',
  './src/sim/aircraft/kc135r.js',
  './src/sim/aircraft/list.js',
  './src/sim/aircraft/p51d.js',
  './src/sim/assists.js',
  './src/sim/bench.js',
  './src/sim/buffet.js',
  './src/sim/clock.js',
  './src/sim/codes.js',
  './src/sim/core.js',
  './src/sim/draw.js',
  './src/sim/files.js',
  './src/sim/flight-run.js',
  './src/sim/game.js',
  './src/sim/ground.js',
  './src/sim/hawaii.js',
  './src/sim/loop.js',
  './src/sim/rules.js',
  './src/sim/starts.js',
  './src/sim/world.js',
  './src/sim/worker-handler.js',
  './src/sim/worker.js',
  './src/ui/airplane.js',
  './src/ui/brakes.js',
  './src/ui/menu.js',
  './src/ui/overlay.js',
  './src/ui/rudder.js',
  './src/ui/throttle.js',
  './src/ui/trim.js',
  // Three.js, and the loader for the airplane's model with the two files it imports.
  './vendor/three/build/three.module.js',
  './vendor/three/build/three.core.js',
  './vendor/three/examples/jsm/loaders/GLTFLoader.js',
  './vendor/three/examples/jsm/utils/BufferGeometryUtils.js',
  './vendor/three/examples/jsm/utils/SkeletonUtils.js',
  // Each airplane's model (models/CREDITS.md): the F-4C's, the KC-135R's and the B-26B's, the owner's own, the P-51D's,
  // FlightGear's (GPL 2), and the F-35A's, Yi Tsung Lee's (CC BY 4.0).
  './models/b26b.glb',
  './models/f35a.glb',
  './models/f4c.glb',
  './models/kc135r.glb',
  './models/p51d.glb',
  // JSBSim: two builds of it, each an Emscripten file and the .wasm it loads from beside itself.
  './jsbsim/dist-wasm/fdm-weh.mjs',
  './jsbsim/dist-wasm/fdm-weh.wasm',
  './jsbsim/dist-wasm/fdm-jseh.mjs',
  './jsbsim/dist-wasm/fdm-jseh.wasm',
  // The files JSBSim reads to load each airplane in the picker's list (src/sim/aircraft/list.js), FSG's own, in
  // aircraft/: the F-4C's (src/sim/aircraft/f4c.js), the P-51D's (p51d.js), the KC-135R's (kc135r.js), the
  // B-26B's (b26b.js) and the F-35A's (f35a.js), each its own file and engine, and the two shared files every simple airplane flies on, aircraft/simple/. With the shared
  // physics missing JSBSim does not fail the load cleanly, it dies.
  './aircraft/f4c/f4c.xml',
  './aircraft/f4c/Engines/J79.xml',
  './aircraft/f4c/Engines/direct.xml',
  './aircraft/p51d/p51d.xml',
  './aircraft/p51d/Engines/Merlin.xml',
  './aircraft/p51d/Engines/direct.xml',
  './aircraft/kc135r/kc135r.xml',
  './aircraft/kc135r/Engines/F108.xml',
  './aircraft/kc135r/Engines/direct.xml',
  './aircraft/b26b/b26b.xml',
  './aircraft/b26b/Engines/R2800.xml',
  './aircraft/b26b/Engines/direct.xml',
  './aircraft/f35a/f35a.xml',
  './aircraft/f35a/Engines/F135.xml',
  './aircraft/f35a/Engines/direct.xml',
  './aircraft/simple/aero.xml',
  './aircraft/simple/controls.xml',
  // Hawaii's index: which sheets make it, and under which keys they are kept in the store HAWAII.
  './terrain/hawaii/index.json',
];

self.addEventListener('install', (event) => {
  // cache: 'reload' skips the browser's own HTTP cache, so a new version
  // never stores a stale copy of a file.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => k.startsWith('fsg-') && k !== CACHE && k !== HAWAII).map((k) => caches.delete(k)),
    )).then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting();
});

// Cache first, network as the fallback; the app is static and versioned.
// Hawaii's sheets are not in this cache: their fetches go to the network, and src/hawaii.js
// keeps them in their own store, which the Worker reads.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE).then((cache) => cache.match(event.request, { ignoreSearch: true })).then((hit) => hit || fetch(event.request)),
  );
});
