# FSG: Flight Sim Game

A flight sim game for the iPhone: a home-screen web app at <https://135crewdog.github.io/fsg/>. It is finished: 0.0.86, of 31 December 2026, is the last version. The flight model is JSBSim, compiled to WebAssembly and run unmodified. `CLAUDE.md` says what the game is and the rules it's built under.

## Where things are

- `CLAUDE.md`: the project's rules. Read it first.
- `docs/hawaii.md`: the world. `terrain/hawaii/`: its tiles, made by `terrain/make-hawaii.py` (Wings'), never edited by hand. `src/hawaii.js` downloads them once into the store `fsg-hawaii`; `src/sim/hawaii.js` reads them, for JSBSim's ground and the picture alike. `src/map.js`: the menu screen's map.
- `docs/models.md`: what the app needs from a 3D model. `models/`: the models, whose they are (`CREDITS.md`), the script that made the stand-in Cessna from FlightGear's (`convert-c172p.py`; it needs Python with Pillow, and is run by hand), and the script that measures where a model has its wheels, engine exits and speedbrakes, for its aircraft file (`node models/measure.mjs models/f4c.glb`).
- `docs/speeds.md`: each airplane's speed card, every number with where it lives and where it came from, held to the files by `tests/speeds.test.js`.
- `docs/milestones/`: each milestone's approved plan, its "done" lines and its results. Milestone 0 (setup) is done: `docs/milestones/0.md`. Milestone 1 (JSBSim as the game's core, headless) is done: `docs/milestones/1.md`. Milestone 2 (first flight) is done: `docs/milestones/2.md`. Milestone 3 (the F-4C) is done: `docs/milestones/3-replan.md` is its plan and results, with `3-feel-findings.md`, `3-feel-round-1.md`, and `3.md`, the record of the NASA F-4C. Milestone 4 (Hawaii) is done: `docs/milestones/4.md` is its plan and results. Each later milestone's file is named for its number, to `9.md`, the last; `CLAUDE.md`'s table says what each was.
- Ideas are GitHub Issues labelled `idea`. Those still open were never built, and are kept as the record of them.
- `index.html`, `style.css`, `sw.js`, `manifest.webmanifest`, `icons/`, `src/`: the app. Plain HTML, CSS and JavaScript; nothing is built.
- `start/index.html`: the page to share, <https://135crewdog.github.io/fsg/start/>: how to put FSG on a Home Screen, in English and French, and a button to the game. Not part of the app, so not in `sw.js`.
- `jsbsim/`: everything about JSBSim, copied from `135crewdog/FDM`. Its `README.md` says where each piece came from.
- `tools/from-fdm.mjs` and `provenance.json`: the script that copied pieces in from FDM and Wings, and the record of what it copied.
- `src/sim/`: the simulation code: the JSBSim wrapper, the fixed-step loop and the Worker. No DOM code, so it runs in Node too.
- `aircraft/`: FSG's own aircraft files. `aircraft/simple/` is the one physics and control run every airplane of the fleet flies on, and each airplane has a folder with a file of its own numbers on it (`f4c/`, `p51d/`, `kc135r/`, `b26b/`, `f35a/`).
- `src/sim/aircraft/`: the game's settings for each JSBSim aircraft. `list.js` is the list the menu screen's Airplane tab offers, kept between visits: oldest to youngest, the B-26B, the P-51D, the F-4C (`f4c.js`, what a new install flies), the KC-135R and the F-35A. `c172p.js` (JSBSim's Cessna, which the game flew in milestone 2), `c172x.js` and `f16.js` are flown by the tests only.
- `archive/f4c-nasa/`: the F-4C built from NASA data in milestone 3, set aside whole in version 0.0.28, with its own tests (`npm run test:f4c-nasa`). Its `README.md` says what is there and how to run it.
- `index.html`, `style.css` and `src/main.js`: the screen, its one menu and the app's wiring. `src/ui/menu.js` works out what the menu says and which of its buttons are live, with no page code, and `src/ui/airplane.js` what the Airplane tab says of each airplane.
- `src/flight.js` and `src/render/`: the picture. `terrain.js` draws Hawaii (Wings' clipmap), `world.js` the sky, the haze and the runways, `aircraft.js` the airplane's model with its moving parts, `camera.js` the chase camera, `turntable.js` the airplane turning on the menu's Airplane tab. Two files there are plain sums with no DOM and no Three.js, tested in Node: `between.js`, the picture's clock, which will draw between the Worker's physics steps, and `frames.js`, which puts JSBSim's position and attitude into the picture's axes.
- `vendor/three/`: Three.js 0.187.0, the one runtime library, byte for byte as Wings vendored it from npm (`vendor/three/VERSION`).
- `tests/`, `jsbsim/tests/`: the tests.

## Running the tests

You need Node 22 or later; there are no dependencies to install. The tests of the JSBSim build compare it with native JSBSim, which is built once on your machine (it needs `cmake`, `ninja`, `g++` and `git`, and takes a few minutes):

```
jsbsim/scripts/build-native.sh
npm test
```

The same command runs in GitHub Actions on every push and pull request (`.github/workflows/test.yml`).

The NASA F-4C's tests, set aside with it in `archive/f4c-nasa/`, are not part of `npm test`. They run on demand, with the same native JSBSim: `npm run test:f4c-nasa`.

One more check is not part of `npm test`, because it needs a browser: `node tests/browser/app.chromium.mjs` runs the app in headless Chromium (the menu screen, service worker, the download of Hawaii, offline reload, rotate screen, the update offer, flights over Hawaii, the map, random runway, starts in the air). It takes a folder for pictures (`-` for none) and then the parts to run, so a change can run only the parts it touches: `node tests/browser/app.chromium.mjs - 17,19`. Claude Code runs it before each pull request that changes the app and puts its output in the pull request.

## Running it locally

Any static file server works. From the repo's folder:

```
python3 -m http.server 8000
```

Then open <http://localhost:8000/>.

## How JSBSim runs in the app

- `src/fdm.js`, on the page, starts a module Worker, `src/sim/worker.js`, when the app opens, and posts it the JSBSim files every airplane of the fleet needs (their settings in `src/sim/aircraft/`), fetched as they are from FSG's own `aircraft/`, so an airplane can be changed without a reload (since 0.0.67).
- The Worker imports the Emscripten file `jsbsim/dist-wasm/fdm-weh.mjs`, which fetches `fdm-weh.wasm` from beside itself. If that build doesn't start, a fresh Worker tries the fallback build, `fdm-jseh`, and the debug overlay says why.
- Every one of those files is in `sw.js`, so it all works offline.
- The Worker holds one flight at a time (`src/sim/flight-run.js`): the chosen airplane at a runway end in Hawaii (8R at Honolulu, or one picked at random), parked on the numbers, in cruise over them or on final (`src/sim/starts.js`), made only once the ground there is read from the store, held until New flight is tapped, then stepped 120 times a second by the Worker's own clock (`src/sim/clock.js`), with the state posted to the page after every batch of steps. Paused, the Worker's timer is stopped. Each New flight takes the last one's place. The Worker keeps the tiles round the airplane decoded and hands JSBSim a height patch of them; if a tile is not read yet, the flight waits rather than fly over ground that has not loaded.
- The page draws it (`src/flight.js`): the picture's clock (`src/render/between.js`) trails the newest state by two steps, and the airplane is drawn between the two states either side of it.
- With the debug overlay on (Settings), three lines (`src/ui/overlay.js`) show how the flight is running: frames a second, steps a second, how far the picture is behind, and the controls. Anything wrong adds a line of its own while it is wrong.
- The Worker's own clock was chosen over ticks from the page on the owner's phone (`docs/milestones/1.md`): it kept 120.0 steps a second, in Low Power Mode too.

## The one build

The app itself is not built. JSBSim is: C++ to WebAssembly, by `jsbsim/scripts/build.sh`, with its output committed in `jsbsim/dist-wasm/`. It is rebuilt only when JSBSim or the C++ host layer changes, and a rebuild must reproduce the committed files byte for byte (`.github/workflows/rebuild.yml`). `jsbsim/README.md` has the steps.

## Versions

`APP_VERSION` in `src/version.js`, `VERSION` in `sw.js` and the newest entry in `CHANGELOG.md` change together on every deploy a player would notice. The tests fail if they disagree. Every file the app needs is listed in `sw.js`, so it works offline.

## How the tools are connected

- **GitHub Actions** runs the tests on every push and pull request. On `main`, it publishes the site to GitHub Pages only if they pass (`.github/workflows/pages.yml`).
- **Codex** reviews every pull request when it opens. Claude Code fixes what it finds, or says in the pull request why a finding is wrong. The owner authorizes each merge.
