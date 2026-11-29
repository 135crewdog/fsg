# The NASA F-4C, set aside

This folder is the F-4C Phantom II that FSG built first, in milestone 3: a JSBSim aircraft made from NASA and Air Force wind-tunnel and flight data, with the real jet's feel system and dampers in its flight controls. It is not in the app. It is kept here whole, so that it can be flown again, compared, or lifted out for another project.

## What it was built from

- NASA CR-2144 (handling-qualities data, F-4C)
- NASA TN D-6425 (F-4 model forces, −10° to 110° angle of attack)
- NASA TN D-5361 (the F-4's directional divergence at high angle of attack)
- NASA TN D-7721 (high-angle-of-attack yaw derivatives)
- NASA TN D-6091 (roll and yaw damping, −10° to 110° angle of attack)
- AFWAL-TR-80-3141 Part III (the F-4J as a table model to 110° angle of attack, made from those NASA reports and validated against wing rock and a departure)
- AFFDL-TR-73-125 and related reports on the F-4E's stall, departure and spin
- the F-4C flight manual
- the UIUC F-4 model (Scott and Selig)

`SOURCES.md` beside this file has each report's full citation and link, and what was taken from it; the reports themselves are not kept here, only the numbers as read from them (`aircraft/f4c/data/`).

Its precedent is Richard Harrison's FlightGear F-14, a JSBSim fighter built from NASA wind-tunnel reports (zaretto.com). Its plan, its "done" lines and its results are `docs/milestones/3.md`, which stays where it is with the other milestone records.

## Why it was set aside

The owner flew it on his phone and found it hard work for a tilting phone: what he found is `docs/milestones/3-feel-findings.md`. Milestone 3 was re-planned (`docs/milestones/3-replan.md`), and a simpler F-4C was built beside it on a shared simple physics, from a file of spec-sheet numbers. After flying that one the owner decided, on 28 November 2026:

> "Yes, the simple F-4C is fun. We can stop calling it simple. This is our F-4C."
>
> "I don't think we need the NASA F-4C in the app anymore. So, we have a picker but only one plane to pick. That's fine."
>
> "Don't trash the NASA F-4C files. Part of me thinks I need to pull them out of the repo and archive them for a future project, but I don't have to do that right now as long as they are partitioned away safely."

So in version 0.0.28 the simpler F-4C took the plain names (`aircraft/f4c/`, `src/sim/aircraft/f4c.js`, model `f4c`), and this one moved here.

## Flying it

It last flew in the app in version 0.0.27: commit `bdf950a` on `main`. There it is "F-4C (NASA data)" in the pause screen's Airplane picker, and all its tests run in `npm test`. Check that commit out and serve the folder to fly it:

```
git checkout bdf950a
python3 -m http.server 8000
```

## What is here

The folder is laid out as the repo is, so every path inside it reads as it did before the move.

- `aircraft/f4c/`: the aircraft file `f4c.xml`, its engines (`Engines/J79-GE-15.xml`, `Engines/direct.xml`) and `data/`, the record of where the aerodynamics' numbers came from (its own `README.md` says how each was read). JSBSim's model name is still `f4c`. These files are byte for byte what they were in the app, but for one change made here since: the afterburner comes in and goes out over about 0.6 s, as Wings' engine's does (issue #63, version 0.0.33), in the two throttle channels of `f4c.xml`, which the F-4C in the app shares element for element.
- `src/sim/aircraft/f4c.js`: the game's settings for it. Two things changed in the move: the path to the game's rules, and a new `home`, which tells the tests' harness that its files are here.
- `tools/`: the four scripts that wrote its tables (`f4c-mach.mjs`, `f4c-flaps.mjs`, `f4c-sideslip.mjs`, `f4c-thrust.mjs`). Each still writes into `aircraft/f4c/` beside it.
- `tests/`: its checkride (`f4c*.test.js`), its row of the model's checks (`model.test.js`), and `f4c-borrowed.test.js`, which holds what the F-4C in the app took from this one (wheels, systems, settings, book figures) to be the same here. `f4c-afterburner.test.js` flies the afterburner's light (issue #63) by the F-4C's helper, `tests/checkride/afterburner.js`. `tests/checkride/` has the helpers only it uses: its reference sheet (`f4c-reference.js`), its flight conditions, CR-2144's pitch model, the linear fits, AFWAL's Table 1, and its circuit pilot's numbers (`circuit.js`, added to the shared circuit).

## Running its tests

From the repo's root, after native JSBSim is built (`jsbsim/scripts/build-native.sh`, as for `npm test`):

```
npm run test:f4c-nasa
```

That runs every test in `archive/f4c-nasa/tests/`, about five minutes. They need, from the rest of the repo: the game's code in `src/` (`src/sim/`, `src/input/`, `src/fdm.js`, `src/render/surfaces.js`), the shared test helpers (`tests/checkride/files.js`, `tape.js`, `circuit.js`, `pilot.js`, `tests/made-up-timer.js`, `tests/model-checks.js`), the owner's model and the scripts that read it (`models/`), `tools/from-fdm.mjs` and `provenance.json`, and `jsbsim/` (the two WebAssembly builds, JSBSim's data, its test library and the native build). `f4c-borrowed.test.js` also reads the F-4C in the app (`aircraft/f4c/`, `src/sim/aircraft/f4c.js`, `tests/checkride/f4c-book.js`).

These tests are not run on every push any more. Later changes to `src/sim/`, the shared helpers or the F-4C in the app may break them without anyone noticing. Commit `bdf950a` is the known-good one: there every one of them passes, inside `npm test`.

## Lifting it out

To take it to another project: copy this folder whole, and with it what its tests need (the list above), or check out commit `bdf950a` and take `aircraft/f4c/`, `src/sim/aircraft/f4c.js`, `tools/f4c-*.mjs` and the `f4c*` tests and helpers from there. The aircraft file and its engines need nothing but JSBSim v1.3.3: put `aircraft/f4c/` in JSBSim's `aircraft/` folder and load the model `f4c`. Then this folder can be deleted from FSG; nothing in the app or in `npm test` reads it.
