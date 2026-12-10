# FSG: Flight Sim Game

A flight sim game for the iPhone: a home-screen web app at `https://135crewdog.github.io/fsg/`. The F-4C Phantom II over the real Hawaiian Islands, in the spirit of Eric Parker's PocketWings. The flight model is **JSBSim**, the open-source flight dynamics model behind FlightGear, compiled to WebAssembly and run unmodified.

It's a **flight sim game**:
- **Sim:** not an arcade game. Simple but honest physics: lift, drag, thrust and weight, by JSBSim. It stalls, it bleeds energy in a hard turn, and the nose cannot be pointed where the airplane has no speed to go. Nothing is scripted.
- **Game:** not a training simulator. Simple but not nit-picky aircraft: each is a file of simple numbers, the kind on a spec sheet, set so it is fun on a tilting phone. If it doesn't feel the way a pilot imagines that airplane, the numbers are wrong, whatever data they came from.

Solo only. No missions, combat, scores or weather.

The owner is a USAF KC-135 instructor pilot, not an engineer. He builds these apps to learn and to have fun. He knows how airplanes fly and feel. He does not know, and should never be asked about, coefficients, damping ratios or the equations behind them.

This is the third try at the idea:
- **Wings** (`135crewdog/wings`) built the game around a home-made flight model.
- **FDM** (`135crewdog/FDM`) built and tested JSBSim for the iPhone.

FSG joins the two: Wings' game on FDM's JSBSim. Only JSBSim is used. FlightGear's other flight model, YASim, is not part of this project.

## Principles

From the owner's design philosophy (https://135crewdog.github.io/hig/), which applies to everything a person sees or touches, and to the code:

- **Simple.** Use what's already there, leave out what isn't needed, and make it obvious to use. Example: JSBSim's own landing gear, atmosphere and flight-control system are used as they are, not rewritten. The pause screen holds only what a pilot needs.
- **Efficient.** Do the work once; one good general rule beats many special cases. Example: the same terrain tiles feed the picture and JSBSim's ground, so what is seen is what is hit. A flaw in an aircraft is fixed once in its file, not covered up by special code in the game.
- **Future-proof.** Build on what will still work in ten years, depend on as little as possible, and leave the data with the owner. Example: JSBSim is pinned at v1.3.3. Aircraft are plain JSBSim XML files. Three.js is vendored at a pinned version. The app works offline with no server.
- **Best practice.** Every problem we meet has almost certainly been solved before, better than we would solve it alone. Before building anything non-trivial, find out how others solved it:
  - independent developers (WebFlight, Sky Hopper, gefly, opengeo-sim, Vazgriz, Why485 and the like)
  - industry (FlightGear, X-Plane, DCS, MSFS, JSBSim's maintainers)
  - coding standards and platform guidance (WebKit, MDN, Emscripten)
  - textbooks and academic sources (Stevens, Lewis & Johnson; Allerton; Zipfel; NASA reports)

  Copy the proven approach. Write down where it came from. A departure from it needs a written reason.

## How we work

1. **Big decisions happen in chats** in the owner's "FDM" Claude project. Their results arrive here as changes to this file or as a prompt.
2. **Every milestone starts in Plan Mode,** in a new Claude Code chat on Fable High. Claude Code reads this file and `docs/`, researches, and proposes the plan. The owner and Claude Code iterate until the owner approves. The owner wrote the first prompt (milestone 0) and writes no others: Claude Code gives him each next prompt.
3. **Every plan says how others solved each real problem it meets,** as deep as that pull request needs (rule 6): for each one, what independent developers, industry and textbooks did, with links. Then the choice, and why. Research is done once, in the plan; a pull request researches only a new problem it turns up.
4. **Every task has a written "done" before it starts:** what will be true, how it will be checked, and the numbers it must meet. Write it in the plan, never change it after seeing a result, and keep a failed result on record. If the line was wrong, say so and add a new one.
5. **Each pull request is built in its own new chat.** A long chat costs more with every message, and the plan already holds everything a pull request needs.
   - The planning chat writes the approved plan into `docs/milestones/` as its own pull request, then gives the prompt for the first build chat.
   - The owner opens a new chat, sets it to the model and effort the plan gives that pull request, switches to Auto Mode and pastes the prompt ("Build pull request 2 of `docs/milestones/4.md`").
   - The chat reads this file and its part of the plan, and nothing it doesn't need. It builds one pull request, small enough for the owner to check on his phone in about a minute, and, once it is merged, ends with what the owner should check on his phone (if anything), then the next one's prompt in a box to copy, and the line "Here's the prompt for pull request 3. Run it on Opus High." The owner relies on Claude Code for that recommendation and does not choose it himself. The planning chat ends the same way for pull request 1.
   - Small pull requests that are closely tied may share a chat when the plan says so.
6. **Right-sized effort.** Spend only what the job needs. Every pull request in a plan says in plain words what it is built on, what research it needs and how it is checked: "Fable Medium. The ground and crash tests, plus the areas they affect." The usual sizes:

   | Job | Built on | Claude Code checks |
   |---|---|---|
   | The shared physics, the controls, anything that changes how `src/sim/` flies a flight, or physics on a new pattern | Fable High, with research and sources | Throwaway flights first, the tests it adds or changes; the native JSBSim comparison runs in GitHub |
   | Physics on a proven pattern: a new airplane's numbers, a feel round, the ground fed from new tiles, crash rules | Fable Medium | That airplane's checkride lines, or the tests of the part changed, plus the areas they affect |
   | The screen and the app's wiring: HUD, pause screen, map, the terrain picture, copying from Wings | Opus High | The tests it adds or changes |
   | Words, docs, in-app text, versions | Opus Medium | A read-through |
   | A 3D model in Blender (the owner's laptop chats, not Claude Code) | Opus High; Fable only if a shape keeps coming out wrong | `docs/models.md` |
   | Bringing a finished `.glb` into the repo | Opus Medium | The model test |

   - **GitHub runs the tests.** Every push runs the whole suite in GitHub Actions at no cost to us. Claude Code runs locally only what it needs to keep working: a test it is writing or fixing, throwaway flights, anything GitHub can't run (the headless-browser run). It never repeats a run GitHub will do. No chat builds native JSBSim: the native replays are GitHub's. The headless-browser checks that can't tell pass from fail there (the picture lag, the shake at 350 knots) are not run locally; the owner's phone is their test.
   - **Codex runs on every pull request.** Its findings are fixed in one pass, not one at a time.
   - **Agents only for independent work or a wide search,** each with a short brief: its part of the plan, the files to read, the "done" line. Never the whole history.
   - **A job that turns out harder moves up a size,** with the reason written in the pull request. For a one-off ask Claude Code says in one line what it will be built on and how it will be checked.
7. **Codex reviews every pull request automatically.** Claude Code fixes what it finds, or explains in the pull request why a finding is wrong.
8. **The owner authorizes each merge; Claude Code merges.** Never merge unasked. He may authorize a whole milestone's merges at once ("merge when clean": tests passing, Codex's findings fixed or answered); the milestone's plan records it. Each build chat merges its own pull request once he has said so, then **confirms the deploy worked** before it tells him what to check: the Pages run for the merge succeeded and the live app serves the new version (`src/version.js` at `https://135crewdog.github.io/fsg/`). If GitHub's publish step fails, it starts a fresh run of the Pages workflow once and checks again; if that fails too, it tells him at once, in plain words (the owner, 7 December 2026, after 0.0.38's deploy failed unnoticed). Phone checks and pilot decisions still wait for him.
9. **The owner checks the app on his phone** and gives feedback, in that pull request's chat or the next one.
10. **When the milestone is done:** the last chat marks it in the table below, writes its results into `docs/milestones/`, and stop. The next milestone starts in a new chat, in Plan Mode.

Rules for Claude Code:
- **Ask the owner pilot questions, never engineering ones.** Not "what pitch damping?" but "after a stall, should the nose drop harder?" Engineering choices are Claude Code's to make, test and write down.
- **Build only the current milestone.** Nothing appears in the app that the owner didn't ask for. Propose, don't add.
- **When a test can't pass, stop and report what you found, in pilot terms, with numbers.** Never loosen a test to make it pass.
- **Label the evidence** behind every claim in plans and reports:
  - **Verified:** checked against something we didn't make (native JSBSim, NASA data, a flight manual, upstream source, the owner's phone).
  - **Supported:** our own test shows it.
  - **Reasoned:** not tested yet; name the test that would settle it.
- **Ideas go to GitHub Issues, labelled `idea`.** When the owner says "idea: …", open an issue for it. Never build from it until the owner picks an idea; the pull request that builds it says "Closes #n".

## Where things live

One home for each kind of thing. Nothing lives in two places.

| What | Home |
|---|---|
| Code, docs, this file, aircraft files, finished 3D models (`.glb`), terrain tiles: anything the app needs | This repo |
| Hawaii's terrain tiles | `terrain/hawaii/`, made by `terrain/make-hawaii.py` (Wings'), never edited by hand |
| FSG's own aircraft files | `aircraft/`: `simple/` holds the one physics and control run every airplane of the fleet flies on; each airplane has a folder of its own numbers (`aircraft/f4c/`). JSBSim's own data in `jsbsim/jsbsim-data/` is never edited |
| The NASA F-4C, set aside whole | `archive/f4c-nasa/`: not part of the app; nothing in the app or the regular tests reads it |
| Who does what in every airplane: the owner's guide (9 December 2026), one table: the pilot, the copilot (analog airplanes), the FCS (fly-by-wire airplanes), what the game simplifies and what is the airplane's own file, then a column of each airplane's own numbers, the F-4C's first. Every airplane follows it. A pull request that changes who does what changes the table | `docs/who-does-what.md` |
| Each milestone's approved plan, its "done" lines and its results | `docs/milestones/` |
| Ideas | GitHub Issues, labelled `idea` |
| Reference photos, drawings, Blender files | The owner's Google Drive, synced to his laptop |
| Brainstorming, big decisions, building 3D models in Blender | Chats in the owner's Claude projects |

**Older projects are references, never inherited wholesale.** Copy a piece in on purpose. Its commit message and a comment at the top of the file say where it came from (repo, path, commit).

- **`135crewdog/FDM`, branch `baseline/jsbsim`, commit `e478825`.** The JSBSim WebAssembly build and everything proven with it:
  - the build scripts, pins and flags
  - the C++ host layer: C API, height-grid ground callback, logger
  - the JavaScript-facing wrapper, the fixed-step loop and the Worker
  - JSBSim's data files
  - the native answer key and its tests

  Its `REPORT.md`, `RESEARCH.md` and `CLAUDE.md` hold the evidence. Branch `archive/attempt-1` and its integrator and ground patches are not used.
- **`135crewdog/wings`.** Everything around the flight model:
  - the PWA shell, service worker, update offer and iPhone platform rules
  - tilt input, throttle, toggles, pause screen, map, HUD, debug overlay
  - chase camera, renderer, terrain tiles and their culling, detail rings and haze
  - water, sky, afterburner plumes
  - `docs/models.md`, `docs/hawaii.md`, `terrain/make-hawaii.py` and the Hawaii tiles
  - `models/f4c.glb`, the owner's own F-4C
  - the headless checkride idea

  Wings' own flight model is not copied as code. Its F-4C card and its rules (the lift curve, the tail sized by speed, flaps that lift without pitching) are the reference for the numbers of the fleet's airplanes.
- Wings in turn came from `135crewdog/wings-v1` and `135crewdog/rage`. Go to them only when Wings points there.

Wings stays live at its own address, and the owner keeps improving it. FSG never changes it. **Before copying anything from Wings:**
- Run `node tools/wings-drift.mjs --wings <a clone of Wings>` first. It fetches Wings `main` and lists every copy whose source has changed since the commit on record, with those commits. Read them and Wings' `CHANGELOG.md`.
- Copy from current `main`, never from an old pin.
- Adapt FSG's own version of the file rather than overwrite it: FSG's copies have been changed for JSBSim.
- Record the new commit in the file's header and in `provenance.json`.
- Every plan that copies from Wings lists the Wings commits since the last pin, and the items of issue #32 (the running list of what to bring over) that it covers.

## Flying

- **JSBSim flies every airplane,** v1.3.3, unmodified. We use its basics: lift, drag, thrust and weight as plain forces, with size and mass.
- **One physics, and each airplane a file of numbers.** `aircraft/simple/` is written once: a lift curve that is straight to the stall and then drops, drag from speed and lift, plain damping, and the control run. An airplane's own file has its size, mass, wheels, engines and its numbers: weight, span, wing area, thrust, stall speeds, rotation speed, top speeds, corner speed, g limit, roll rate, trim speeds, approach speeds, and a few set by feel. Each number says where it came from. Claude Code sets the engineering ones; the owner never sees one.
- **Thrust is a vector scaled by the throttle,** falling off with speed and height. No propeller torque, P-factor or slipstream, for any airplane of the fleet.
- **The fleet** (the owner, 28 November 2026): P-51D Mustang, B-26B Marauder, KC-135R Stratotanker, F-4C Phantom II and F-35A Lightning II. The F-4C is the first; the Mustang is next.
- **An airplane is tuned to its headline numbers, and relative to the other aircraft in the game** (the owner, 28 November 2026): the F-4C must not fly like a KC-135, nor like an F-35.
- **The F-4C is the airplane:** `aircraft/f4c/`, with the owner's model and its wheels where the model has them. Rotation at 150 knots and the centre of gravity 3.5 ft ahead of the mains still stand.
- **The NASA F-4C** (milestone 3's first build, from NASA CR-2144, AFWAL-TR-80-3141 and the rest, with the real jet's feel system and dampers) is set aside whole in `archive/f4c-nasa/`: not in the app since 0.0.28, its files byte for byte as they flew but for one change, the afterburner's light (#63), which it shares with the F-4C in the app, its tests run on demand (`npm run test:f4c-nasa`), its sources in `SOURCES.md` there. It last flew in the app in 0.0.27 (commit `bdf950a`). Its lift, drag and thrust are there to borrow from. Its plan and results are `docs/milestones/3.md`. JSBSim's bundled `F4N` is a 2007 Aeromatic draft (a generator's first guess) with an empty flight-control system: neither F-4C is built on it.
- **Two kinds of airplane, and only two: analog and fly-by-wire** (the owner, 9 December 2026, `docs/who-does-what.md`). They do not mix. The P-51D, B-26B, F-4C and KC-135R are analog: a copilot and no FCS. The F-35A is fly-by-wire: an FCS and no copilot. Every FCS works the same way: tilt asks for g and for a roll rate, the phone level holds 1 g, and it will not stall or over-g; there is no trim, so no Simple or Advanced Trim and no Trim button.
- **An airplane's flap pitch is its own number,** in its file, as its lift and drag are (the owner, 9 December 2026): `simple/flaps-pitch`, how full flaps pitch the nose (negative: down), times the flaps' position, JSBSim's own P-51D's form (milestone 5, pull request 2). The F-4C's is nothing: its flaps lift without pitching, Wings' rule. On Simple Trim the trim for the configuration takes the flaps' pitch out as they travel, so the phone level holds the flap setting's trim speed all the same. On Advanced Trim the configuration sets no trim, so the pilot feels it, and he or the copilot trims it off. Full back and full forward tilt are the same elevator whatever the number.
- **Test aircraft:** JSBSim's bundled Cessnas and F-16, well-known files used to prove the wiring before the F-4C. They are flown headless only, and are not in the game.
  - `c172x` and `f16` are flown headless against native JSBSim (milestone 1).
  - `c172p` was the Cessna on screen in milestone 2, flown as JSBSim ships it: no slack in its elevator, and a nosewheel the stick can steer. Its picture is FlightGear's own c172p model (GPL 2), which fits it within an inch (the owner's choice, 20 November 2026). It was in the picker again for 0.0.23 to 0.0.27, and is out of the app since 0.0.28, kept as a headless test aircraft. Its model and credit stay in the repo.
  - The owner's own C172 model stays in his Drive.
- **The physics clock:**
  - JSBSim runs in a Web Worker at a fixed 120 steps a second, decoupled from the screen. It uses an accumulator with a catch-up cap ("Fix Your Timestep").
  - The renderer reads the latest state and interpolates. iOS drops the screen to 30 fps in Low Power Mode, and the physics must not slow with it.
  - State goes by `postMessage`. GitHub Pages can't enable shared memory.
- **Ground:**
  - JSBSim gets the ground the player sees, through its ground callback. The game uploads a height patch around the airplane from the same tiles the picture draws (Sky Hopper's method).
  - Never feed the physics a tile that hasn't loaded. The Worker reads the height tiles itself, the finest only, and the flight waits rather than fly over ground that has not loaded.
  - JSBSim's own gear model is used as it is, at 120 Hz. Change it only if a real landing feels wrong.
  - Contact points on the nose, belly, tail and wingtips make scrapes and crashes register.
  - The model's wheels and the aircraft file's gear must be in the same place. A test checks it.
- **Limits are reported, not enforced.** JSBSim reports over-g, overspeed, Mach and touchdowns. The game decides what they mean.

Game rules (kept from Wings):
- **Standard day:** no wind, weather or turbulence.
- **Constant weight:** fuel never burns (JSBSim's fuel freeze).
- **Forgiving crashes, one rule for every airplane:** only a hard impact ends the flight: the airplane closing with the ground faster than 1,575 ft/min at a touch (Wings' 8 m/s). On the level that is its sink rate; into a hillside, most of its speed. An airplane's own file gives only where its wheels and contact points are. Scrapes and wingtip touches survive. Any touch of the sea or a lake ends the flight. A **crash override** switch, on by default, turns crashes off altogether. With the crash override on, the sea holds the airplane like a runway (the owner, 1 December 2026; Wings ploughs it to a stop).
- **No consequence** for over-g or overspeed.
- **Brakes:** one button, both wheels, on at the start. No toe brakes. Each airplane's brakes are set so it stops without skidding, ground looping or nosing over onto its prop (the owner, 9 December 2026). Not yet tested on the F-4C: built and tested with the P-51D.

## Controls and assists

Three words, used the same way everywhere (the owner's, 26 November 2026):
- **The pilot** is the player.
- **The copilot,** on an analog airplane, makes the inputs the pilot has no way to make on a phone: the rudder in the air, and the trim, on Simple Trim and Advanced Trim alike. In the code these are the assists.
- **The FCS** is a fly-by-wire airplane's flight control system, in its aircraft file, and every one works the same way. It is not a copilot. An analog airplane has none.

And a fourth, for the surface (the owner, 10 December 2026: "this has always been a flight sim, not an F-4C sim. The P-51D has elevators, not stabilators"):
- **The elevator** is every airplane's pitch surface, in the shared physics, the shared control run, the copilot and these rules, whatever the airplane has. The F-4C's is a stabilator, and only the F-4C's own file, tests and results call it that.

- **Tilt for pitch and roll,** the phone held in landscape like a steering wheel, PocketWings style.
- **The copilot** helps only with what the pilot has no control for: he keeps the rudder coordinated in the air, and, as the phone has no trim switch, he works the trim: on Simple Trim for the configuration, on Advanced Trim for what the pilot holds steady (below). He makes no roll inputs, and no pitch input but his trim and, while the Trim button is held, holding the elevator still.
- **Tilt moves the surface directly, through one curve against speed,** as cables and pushrods would: slow, a long way for a little; fast, a little for a lot. Full back tilt is the g limit above corner speed and the stall below it. No modes. The curve is the airplane's own, in its file. The tilt goes to the stick as a straight line in pitch, and through the softer middle in roll: half tilt sends a quarter, full tilt sends all (the owner, 28 November 2026, after flying 0.0.24).
- **A trim speed for each flap setting,** the airplane's own, in its file. Phone level holds it: on the F-4C 350 knots clean, about 200 with flaps 1/2 and about 150 with gear and full flaps; faster than that the nose rises. The trim follows the flaps as they travel: the copilot's Simple Trim, written once in the shared control run, with the trim speeds each airplane's own numbers. Full back and full forward tilt are the same whatever the flaps (full forward since 0.0.48). (The owner, 28 November 2026, after flying 0.0.24: this replaces "like Wings", one trim speed that the flaps lowered only by lifting.)
- **A trim speed for the afterburner,** the F-4C's own, in its file: 450 knots clean with any afterburner lit, however little, so a fast run takes less forward tilt. Only the clean trim speed moves; the flaps' two keep theirs. It goes all of the way over the afterburner's own time, as it lights and goes out (about 0.6 s), with no easing of its own: one timing rule for every trim, which moves with the thing itself. Lighting the afterburner with the phone still nudges the nose down, the same nudge just past MIL as at full throttle, and cancelling it nudges it up. Full back and full forward tilt are the same whatever the trim. It is FSG's own (no real airplane links its trim to the afterburner), and the copilot's Simple Trim. (The owner, 7 December 2026, #75; and 8 December 2026, #103: "That's any AB, not a proportional %AB = %Trim.")
- **Simple Trim** is the copilot's trim for the configuration, the default, its trim speeds the airplane's own numbers: 350 knots clean, 450 with any afterburner, about 200 with flaps 1/2 and about 150 with gear and full flaps (the owner, 8 December 2026, #103). The two trim speed lines above are Simple Trim's.
- **Advanced Trim,** the other trim, also the copilot's, behind a switch on the pause screen that reads "Advanced trim", off by default (the owner, 8 December 2026, #103; `docs/milestones/4.5.md`, section 6; called Copilot's Trim to 0.0.48, renamed by the owner on 9 December 2026): the copilot's own trimming plus the Trim button, where the pilot and the copilot meet. The configuration sets no trim, so the flaps and the afterburner do not move it (the flaps still lift, and pitch the nose where the airplane's number says). A flight starts in takeoff trim, where Simple Trim has it at 1/2 flaps, and gets it again below 40 knots on the wheels. In the air, once the pitch and the throttle have been still for 1.5 s (3 s to 0.0.46; the owner, 9 December 2026: "might be too long. In a game, there is a lot of maneuvering"), within 35° of bank, with the g between 0.85 and 1.25 and the tilt held one side of level outside its dead zone over that time as a whole (since 0.0.48; to 0.0.47 at every step of it, and a hand that was not perfectly still stopped him), the copilot takes the tilt off as a creep, a quarter of what is left each second, while the pilot eases the phone back. He takes off only the tilt that is holding the airplane, so he trims to the speed being flown and never past it; he stops at the dead zone. He does not trim while manoeuvring, turns past 35° of bank included (the owner, 9 December 2026: "pitch is rarely constant for any fun maneuvers, so that's just the way it's going to be"): the Trim button is for that. He never trims nose-up to slower than the approach speed for the flaps (175 knots clean, 155 at 1/2, 150 at Full), nor while the airplane is slower; nose-down he always may. The **Trim button**, held, gives him the elevator where it is, in the air always: at any bank and g, and nose-up slower than the approach speed too, down to the stall (the owner, 8 December 2026, after flying 0.0.45: "Trim whatever I'm doing", and "Yes, always"; the limits above are the creep's alone). The pilot moves the phone to where he wants level, and letting go sets the trim there and makes the phone's angle in pitch the new level. On the ground the button does nothing, and a press begun there does nothing after liftoff. Full back and full forward tilt are the same whatever the trim (the owner, 9 December 2026: "Full deflection of any tilt should give the whole response"; to 0.0.47 full forward tilt with a nose-up trim had that much less push). The switch is read at Fly and every Restart; a flight keeps the trim it started with.
- **On the ground, the rudder slider steers:** rudder and nosewheel, blended by speed. The tilt is the ailerons, always, on the ground as in the air: it steers nothing, and holds the wings level on the roll. The copilot does nothing there. (The owner, 7 December 2026, #42: this replaces "on the ground, tilt steers" of 28 November, which 0.0.23 to 0.0.41 flew.)
- **A rudder slider for the pilot,** on an airplane whose settings give it one (the F-4C): bottom right, under the buttons. It is measured from where the thumb lands, full 50 points either way, through the softer middle, and centres the moment the thumb lifts. In the air it asks for a slip, up to what full rudder holds, and the copilot holds it; centred, the copilot keeps the airplane coordinated. On the ground it is the pedals (the owner, 7 December 2026, #42).
- **Takeoff:** full back tilt lifts the nosewheel at rotation speed; once it flies, ease the tilt to hold the climb. Held, it pitches up steeply and stalls, as it did in Wings.
- **JSBSim's `c172p`,** a headless test aircraft, keeps the copilot and stick it was flown with in milestone 2: the softer middle on both, the copilot's neutral trim and feet, and its hold on the ground.
- **Throttle:** a slider on the left edge.
- **Four toggles:** gear, flaps, speedbrakes and wheel brakes, in a column on the right. A button shows only if the airplane has the thing: one with fixed gear and no speedbrakes shows only Flaps and Brakes. Each says only its name ("Gear", "Boards", "Brakes"); white means down, out or on, see-through up, in or off. An airplane with more than one flap setting gets a rocker in the Flaps button's place, as an iOS stepper stood on end: one capsule the height of two buttons, a chevron up at its top, a chevron down at its foot, and the setting across its middle (the owner, 7 December 2026: smaller, Apple's way).
- **The Trim button,** shown only on a flight that flies Advanced Trim: bottom left, inboard of the throttle, the word "Trim" alone, the size of the other buttons (the owner, 8 December 2026). White while the copilot has the elevator, see-through otherwise, and faded where it does nothing, on the ground, as the flap rocker's chevron is at its last setting. A chevron shows while he trims by himself: up for a faster trim speed, nose down, and down for a slower one, nose up, as a pilot sees a trim wheel move (the owner, 9 December 2026).
- **Pause:** a small round button in the top-left corner, above the throttle, out of the picture and away from the controls the right hand flies with (the owner, 7 December 2026).

## Screen and looks

**The screen and the world** follow Wings, copied in on purpose as milestones need them:
- start screen and pause screen with its switches (crash override, HUD, debug overlay, random runway, and Advanced Trim, which reads "Advanced trim": every label in sentence case, the owner, 8 December 2026; those last two off by default, kept between visits) and the islands map; Restart and Recenter side by side on one row of the menu (since 0.0.44, the owner, 8 December 2026)
- chase camera with drag-to-look
- Rage's green HUD and the debug overlay
- afterburner plumes, with Rage's water and sky
- US units only, with no units setting
- an airplane picker, kept between visits. It lists the fleet's airplanes as they arrive; today the F-4C alone, so it is hidden: it is shown in Settings once there is a second airplane (the owner, 1 December 2026).

**The world** is `docs/hawaii.md`: the real Hawaiian Islands with the channels shortened, USGS heights and Sentinel-2 photographs. Every paved runway of 3,000 feet or more is level and landable. Every flight starts on the numbers of a runway, with gear down, flaps at the takeoff setting and the brakes on: runway 8R at Honolulu and Hickam or, with the random runway switch on, a runway end picked at random at Fly and at every Restart. The tiles download once into their own store on the phone, which app updates never touch.

**Airplanes must look right to a pilot.** 3D models are built in Blender in separate Claude chats on the owner's laptop, never by Claude Code. `docs/models.md` is the handoff: what the app needs from a model. A test checks every model against it. One exception, the owner's: milestone 2's stand-in Cessna is FlightGear's model, converted to the handoff by a script kept in the repo.

## Building it

- **Plain HTML, CSS and JavaScript (ES modules).** No framework, bundler or TypeScript in the app, and no build step to run it.
- **The one build is JSBSim's:** C++ to WebAssembly, with the pinned Emscripten, by a script in the repo. Its output is committed. It's re-run only when JSBSim or the C++ host layer changes, and a rebuild must reproduce the committed files byte for byte.
- **Three.js is the one runtime library,** vendored at a pinned version. Ask before adding any other dependency.
- **Tests use Node's built-in runner** (`node --test`). They run in GitHub Actions on every push and pull request. Pages deploys `main` only if they pass.
- **GitHub's workflow tools** (checkout, setup-node, the cache and the Pages steps in `.github/workflows/`) stay on their current versions. Dependabot (`.github/dependabot.yml`, after Wings) opens at most one pull request a month for all of them together. It goes through tests and Codex like any other, and the owner authorizes the merge.
- **The simulation code** (the Worker, the JSBSim wrapper, assists, game rules) has no DOM or Three.js code, so it runs headless in Node.
- **Target:** 60 fps on an iPhone 16, with the physics at 120 Hz.
- **The checkride** is small. Within about 10%: the speeds a pilot flies by (stall, rotation, top speed; the approach is flown and reported), beside the book. Common sense on energy: a hard turn loses speed, a loop needs a sensible entry speed, it stalls when asked and recovers when let go. Everything else is reported beside the book figure and judged by the owner flying it. No line exists only because it can be measured. Lines are written before the run.

### Known facts about JSBSim in WebAssembly (Verified or Supported in FDM and in milestones 0 and 1; details in FDM's `REPORT.md` and `docs/milestones/`)
- Build all of JSBSim with exception support, or 22 aircraft fail to load. Ship two builds:
  - `-fwasm-exceptions`: about 8 µs per step on the owner's iPhone
  - `-fexceptions`: about 18 µs per step, the fallback for Safari 26.0's WebKit bug 299629
- Fixed 16 MiB memory is enough: the measured peak over every aircraft is about 3.3 MiB.
- Setting a property by name costs about 1 µs. Use handles or one bulk array per step.
- On iPhone, `performance.now()` ticks in 1 ms steps. Time batches of steps, not single steps.
- Native JSBSim silently ignores writes to read-only properties. Read back every value a test relies on.
- A JSBSim initial-condition latitude is geocentric, not geodetic. A grid laid out in geodetic latitude once landed 10 nm away.
- Read back that a scenario is what its name says: on the ground, on the slope, engine running.
- WebAssembly and native JSBSim differ in the last digit from the first step. Compare against native's own spread after a one-last-digit nudge, not against a fixed tiny number.
- GitHub's Pages publish step (`deploy-pages`) sometimes fails on its own with "Deployment failed, try again later", after the tests pass and the files upload. 0.0.38's merge did, and a fresh run of the Pages workflow (`workflow_dispatch`) on the same commit failed the same way seven hours later; GitHub's status page said Pages was working. In Wings a fresh run fixed it and a re-run did not. In FSG the next merge's run published (0.0.38 went live with `e73c91e`).
- The cloud sessions' git proxy has refused tag pushes (HTTP 403). If a tag is needed, record its name and commit and ask the owner to create it on GitHub.
- Each Emscripten file fetches its own `.wasm` from beside itself and ignores bytes handed to it. Each `.wasm` must sit beside its `.mjs` and be in `sw.js`.
- JSBSim's own build stamps its version text on GitHub's machines. A build that must match the committed one runs without `GITHUB_RUN_NUMBER`.
- The installed home-screen app runs JSBSim as fast as a Safari tab: 7.7 µs per step on the owner's iPhone.
- On the owner's iPhone the Worker's own 4 ms timer keeps 120.0 steps a second with a state every 10 ms, in Low Power Mode too. Page ticks deliver a state only every 33 ms there.
- Low Power Mode runs the phone's processor at a little under half speed: 18 µs a step against 8. Step-time lines are for normal mode.
- On the owner's iPhone one whole game step costs 10.3 µs on the fast build (JSBSim alone 8.3) and 21.7 µs on the fallback build.
- The fallback marker covers only the start of the fast build. Held longer, a launch after an update or a mid-flight close lands on the slow build.
- A tape (the start and every step's inputs) replays in native JSBSim to within 0.00001 ft over a seven-minute flight with a landing.
- FDM's C++ scenario runner holds about two minutes of flight in the fixed 16 MiB. Longer flights replay step by step through the wrapper.
- JSBSim starts a "running" piston engine at full power: settle a new flight for 10 seconds of its own time.
- In JSBSim's initial conditions the speed goes in last. `propulsion/fuel_freeze` works but reads back 0. A trim that fails kills that JSBSim.
- Upstream's `c172x` cannot be steered on the ground by a pilot, has 3° of free play in its elevator, and pulls 7.5 g at 120 knots. Upstream's `c172p` has neither flaw.
- JSBSim's position is the centre of gravity as loaded, not the one written in the aircraft file: 4.5 in further back on `c172x`. Measure wheels from the loaded one, read back from a run.
- FDM's host layer refuses an input that is not a number. JSBSim's own state can still break with the step returning "ok", so the flight checks every number it gives out.
- JSBSim's `c172p` at full power and low speed rolls left by itself (its engine's torque, 427 lb-ft: the right main wheel goes light at 53 to 55 knots), climbs about 1,400 ft/min and pulls 4.1 g at 100 knots. Its full-aileron roll, 67°/s at 100 knots, matches UIUC's Cessna 172 figures.
- Headless Chromium has `DeviceOrientationEvent.requestPermission` and answers "prompt" until the permission is granted to the page.
- The stick's middle is made gentler before it is sent (`src/input/pilot.js`): half stick sends a quarter, full stick sends all of it. The softer middle on both axes is JSBSim's `c172p`'s, and was the NASA F-4C's: the owner's choice in milestone 2. The fleet's airplanes take the tilt straight in pitch, as Wings did, and through the softer middle in roll (the owner, 28 November 2026, after flying 0.0.24 with both straight: `docs/milestones/3-feel-round-1.md`). An airplane's settings say which (`stick`).
- A pause menu taller than 348 points runs off an iPhone's landscape screen. With five switches and the update offer it was 382 (Supported, the Chromium run, 0.0.44), so Restart and Recenter share a row: 335.
- JSBSim v1.3.3's turbine gives full afterburner thrust the instant it is asked, has no "afterburner on" number to read, and its trim neither spools the engine nor moves the throttle beyond 0 to 1.
- JSBSim's default stepping of rotations (rectangular Euler) takes damping off a quick swing at 120 steps a second: the F-4C's high, fast wobbles with its dampers off died away 25% to 45% slower than NASA's. The F-4C's settings ask for JSBSim's second-order rule (`stepping`), which matches NASA within 9%; the tape carries it to native JSBSim.
- JSBSim loads an airplane's aerodynamics from a shared file in another folder (`<aerodynamics file="../simple/aero.xml"/>`) and reads numbers the airplane's own file declares.
- JSBSim also loads a shared control run from the folder beside the airplane's (`<system file="../simple/controls"/>`).
- With the shared aerodynamics file missing JSBSim does not fail the load, it dies: WebAssembly traps and that JSBSim is dead, and native JSBSim ends the process. (A missing control run or engine file fails the load cleanly.) So every shared file must be in `sw.js`.
- Wings' F-4C, full back tilt held through the takeoff: off at 174 knots with the nose 9° up, at 40° and stalled 2 s later. Its own test pilot eases to 10°.
- The tilt has a dead zone, 2° in pitch and 1.5° in roll, so any stick at all reads as more than that much tilt. A "done" line must not ask for a tilt inside the dead zone while holding an exact speed (#62).
- At idle, holding its height, the F-4C slows about 3 knots a second (2.8 clean, 3.7 with gear and flaps), so "idle, level and a knot a second" cannot all be had. A stall is flown a knot a second descending, or held level (#58).
- Headless Chromium draws in software. Its "picture 40 ms or less behind" line reads 27 to 54 ms on unchanged code, and "no shake in level flight at 350 knots" sometimes gets 9 steady looks of 10. Neither can tell pass from fail there; the owner's phone read 14 ms (`docs/milestones/3.md`, #57, #59, #62, #66).
- On the owner's iPhone, reloading the page to switch airplanes does not ask for motion access again (Verified: his phone, 0.0.23).
- Both F-4Cs are named `f4c` inside JSBSim, so an archived airplane's settings name its `home`, and the tape carries it to native JSBSim (#66).
- JSBSim stops dead on a number no file declares (a function that reads it traps), and ignores a second declaration of one that exists. So a number only some airplanes have is not read by the shared files: the shared control run declares it as nothing and the airplane's own systems write it (`fcs/trim-speed-rise-kt`, the F-4C's afterburner trim).
- A forward trim is set as a fixed elevator angle and each half of the tilt is stretched from the new middle to its own stop. Added plainly to the tilt it would stop full back tilt short and cost g (about 7.5 g at 600 knots). With the afterburner lit at 500 knots and the phone still, the F-4C goes to 0.5 g and loses about 110 ft in 5 s, the same nudge with the throttle just past MIL (82%) as at full; cancelled at 650, 1.8 g and about 220 ft up, from full or from part afterburner. Level at 650 knots takes 88% throttle and 6.6° of forward lean (Supported, `tests/f4c-trim.test.js`).
- The afterburner itself takes 5.5 s to be all the way in (it closes on its target by a share each step and snaps at a ten-thousandth), so a number that follows it reads 449.98 of 450 after 5 s. The afterburner trim snaps at a thousandth, 4.1 s on.
- The pilot's rudder is an eighth control (`rudder`, right positive) on an airplane whose settings name it, the F-4C alone; a rudder sent to any other airplane is not taken, and its tape is the same to the last digit. The copilot holds the slip it asks for: full rudder held at 200, 300 and 450 knots holds 5.6° to 5.8°, never more than 6.6°, and is coordinated again 0.7 to 2.7 s after letting go. With the wings only held level it banks 11° and skids 16° round in 6 s; a forward slip that keeps its track takes 6° of opposite bank. Full rudder adds 0.019 to the drag, about the gear's: 350 ft/min more sink on a 150-knot final in a forward slip, and 72% more drag at 450 knots (Supported, `tests/f4c-rudder.test.js`).
- Lift by the cosine of the slip, squared, is R. T. Jones's rule for a straight wing (NACA Report 863: on a wing "moving at an angle of sideslip, the pressure distribution is determined solely by that component of the motion in a direction normal to the leading edge"; Verified, read), and JSBSim's angle of attack is already the one square to the span. On a 45° swept wing the same rule gives almost no loss: one half gains what the other loses. The simple physics uses the straight-wing form for every airplane, 1% at 6° (Reasoned for a swept wing; it is the owner's "a little lift").
- Full back tilt and full rudder held 15 s at the stall, idle: no spin. It rolls 214° in all and the nose goes 86° down, 2,900 ft lost; let go, it is flying again in 0.4 s, 66° nose down. Left there with the phone level it does not level before 10,000 ft are gone; a 4 g pull-out takes 3,100 ft (Supported, `tests/f4c-rudder.test.js`; #92).
- With the tilt as the ailerons on the ground, a quarter of tilt held from 60 knots to liftoff leaves the F-4C's heading within 0.5° and banks it 0.6° on the wheels (where the tilt steered, the same tilt took the heading 6.7° off). Full tilt held through the whole roll banks it 8° on one main wheel and it lifts off at 182 knots, 15 ft off the centreline. The slider full over at 100 knots for 3 s brings the nose round 12°, banks it 1° and keeps every wheel down; a taxi with it full over turns in a circle 27 ft across (Supported, `tests/f4c-ground.test.js`).
- An airplane on the shared control run is steered on the ground by its pilot's rudder alone: one whose settings give the pilot no rudder has no steering.
- A trim that follows the flaps means the flaps want forward tilt as they come down: full flaps put down at 250 knots with the tilt left alone zoom the F-4C about 1,800 ft and stall it (#62).
- JSBSim's ground over Hawaii is the tiles' within 0.016 ft at 600 knots across Oahu. A change of height patch costs 0.2 ms in the middle, 1.0 at most. With every tile handed over 8 s late (6 s at Mach 2) the flight still never waits for ground (Supported, `docs/milestones/4.md`).
- A Worker's `location` is its own file's, so the key a tile sheet has in the store is built from the app's folder, in one place (`sheetKey`).
- Headless Chromium draws Hawaii's clipmap in software at 2 to 7 frames a second. Browser lines that time a tilt, a moving part or a roll against a drawn frame fail there on unchanged code. The phone, at 60, is their test (`docs/milestones/4.md`, PRs 6 to 8).
- The debug overlay has room for twelve lines. A thirteenth puts its top above the HUD's airspeed and altitude, so new readings share an existing line. Since 0.0.44 it starts inboard of the Trim button, and between there and the rudder slider the smallest landscape iPhone has room for lines of about 59 characters.
- Bradshaw's runway 9 has ground rising 70 ft within 100 yards of its far end, as the real field does. The checkride's takeoff, eased to 10° nose up, hits it 4 s after liftoff; 15° or full flaps clears it. It is left honest.
- On the owner's iPhone over Hawaii, 0.0.38, 552 knots at 10,000 ft over Kauai: 60 frames a second (least 58), 120.0 steps a second, 0.0 s waited for ground, the picture 17 ms behind (Verified: his debug overlay, 7 December 2026).
- Before a flight's first step JSBSim's `inertia/weight-lbs` reads the empty weight (30,000 lb on the F-4C; 38,924 once it runs), so every number an aircraft file works out from the weight (the most lift, the stall angle, the rigging's trim) reads wrong there. Code that needs one at the start reads the declared numbers and takes the weight from the state (the copilot's trim, `src/sim/assists.js`).
- Advanced Trim (Copilot's Trim to 0.0.48) is in the app since 0.0.44 (milestone 4.5, pull request 12; in the flight since pull request 11): a flight started with `copilotTrim` on an airplane whose settings give it (the F-4C). The copilot's trim is one more input each step, so it is on the tape; the switch is set once at the start; the Trim button is a ninth control that drives no command of JSBSim's. Off, the F-4C's circuit tapes the same to the last digit as before, and so do the Cessnas, the F-16 and the NASA F-4C when asked for it.
- What a share of the stick is worth in trim changes with speed, so the copilot reads it off the elevator each step: where the elevator is, as a trim, less his trim, over the stick sent. The Trim button's trim is the elevator's own angle read the same way, which is why the g does not move when it is pressed (0.993 g throughout at 600 knots).
- On Advanced Trim, by a model pilot whose hands go through the tilt and are steady (Supported, `tests/f4c-copilot-trim.test.js`, 0.0.48): level at 600 knots from the clean setting, the 9° of forward tilt is under 4° in 7 s and inside 2.5° in 13; a burner run from 350 to 700 knots never takes more than 5.3° (Simple Trim 7.7°), and 3.0° afterwards at 600 (Simple Trim 9°); the burner takeoff takes no back tilt at all after liftoff and 7° forward at the most; the clean stall is held with 11.6° of back tilt (Simple Trim 22°), and he last trims nose-up at 175 knots. (0.0.47: 9 s and 15, 5.2° and 3.3°, 11.5° and 170 knots. With the 3 s wait of 0.0.44 to 0.0.46: 15 s and 21, 6.2° and 3.1°, 12.0° and 174 knots.)
- A copilot's rule that judges a limit at every step must be flown by a hand that wanders, or the tests cannot see it fail. To 0.0.47 the g band and "tilt outside its dead zone" were judged at each step and one miss started the wait again: steady hands passed every line, and a hand wandering 1° (`tests/checkride/tilt-pilot.js`, `wander`) was trimmed for only 6% to 18% of the time, with 7.9° of 9° still held after 40 s at 600 knots. Judged over the wait as a whole and nothing else changed, he trimmed 40% of the time and overshot (5.7° of back tilt became 3° forward at 250 knots): the pilot's own corrections to his height, held 3 to 4 s through a dead zone 4° wide, were trimmed as if they were held tilt, and a floor of 1% of the stick a second was 20 to 40 knots of trim a second at 600 knots (Supported, throwaway flights, feel round 3).
- In steady flight the elevator, read as a trim, is the wing's angle on the rigging's measure (its sine less the clean trim angle's, over the rigging's span), to four digits at every speed, height and flap setting flown: the simple physics' balance of the nose's stiffness against the tail. A trim worked out from the airspeed is off by 1° to 2° of tilt (height, and the engines' share of the lift). So the copilot reads what the tilt is holding off the elevator and the wing's angle, and takes from it the part that is curving the flight path (the lift there is, over the lift a straight path takes): what is left is the way to the trim for the speed flown (`src/sim/assists.js`, `CopilotTrim`; Supported, throwaway flights).
- JSBSim's `accelerations/Nz` is along the airplane's own up, so it reads the cosine of the nose's angle in straight flight: 0.97 level at 180 knots, 0.81 in a steady 40° dive, which is outside the copilot's g band.
- Since 0.0.48, under each of three hands wandering 1°, level at 250, 450 and 600 knots from the clean setting: his trim is within 5% of the speed flown to stay from 12 to 21 s, never more than 0.8% past it, and the tilt meant over the last 10 s of 40 averages inside 1.4°; he trims 31% to 49% of the time. A gentle pull held 8 s at 350 knots (3° of back tilt, 1.2 g) is trimmed to the speed flown, 341 knots, and no further; at 4° (1.3 g) not at all. The creep, flown at a quarter, a third and a half of what is left each second: a third goes 4.5 knots past the speed flown at 250 knots and a half 6, with the tilt 5° the far side; a quarter stays. On the burner takeoff he first trims 2.7 s after liftoff (3.4 s on 0.0.47), which fails pull request 11's "between 3 and 8 s": replaced, on record in the plan (Supported, `tests/f4c-copilot-trim.test.js`).
- The copilot's wait, flown at 3, 2, 1.5 and 1 s on the same runs: level at 600 knots the 9° of forward tilt is under 4° in 15.1, 9.6, 8.6 and 7.7 s, and the burner run has more than 4° of tilt for 16, 9, 8 and 7 s of its 36. Most of the gain is by 2 s. At 1 s he first trims 2.9 s after liftoff and last trims nose-up at 167 knots, outside two lines written for him, and in a 30° turn the g swings 0.95 to 1.35. 1.5 s passes every line but the one that states the wait (Supported, throwaway flights, feel round 2).
- The copilot never trims nose-up below the slowest trim speed, so slowing straight through it leaves the tilt with the pilot: from 250 knots, gear and full flaps, idle and level, the F-4C slows 4 knots a second and he got no steady 3 s above 150 (the wait then); a final then flown at 140 took 13° of back tilt. Flown at 150 first, he trims it out in 15 s (the phone level holds 154 knots), and 140 then takes 4.6° (#103).
- The Trim button's first rule, the creep's limits less the wait (within 35° of bank, 0.85 to 1.25 g, not nose-up below the slowest trim speed), refused a press in any turn, pull or push, and often in level flight: the checkride's model pilot, level with its 1° hand wander, is inside that g band 84% of the time at 300 knots, 86% at 450 and 61% at 600 (Supported, a throwaway flight; the owner's phone, 0.0.45: "works sometimes and not others"). A control the pilot presses has no limits of its own; limits are for what the copilot does by himself (0.0.46).
- Since 0.0.46 the button takes the F-4C's stabilator within 0.01° of where it was at the press in a 60° banked turn, in pulls of 2.4 to 4.5 g at 300, 450 and 600 knots and in a push to -0.2 g. Trimmed in the 60° turn and rolled out with the phone level: 2.1 to 2.3 g, the nose 34° up in 10 s. Trimmed at 160 knots clean, the phone level holds it (his trim holds 164 knots), and by himself he still trims only nose-down there. Trimmed at the stall with full back tilt, the phone level keeps it stalled (the wing at 27°, about 1,000 ft lost in 10 s); full forward tilt then only centres the stabilator, and it is flying again in 0.6 s (Supported, `tests/f4c-copilot-trim.test.js`).
- To 0.0.47 a nose-up trim was added plainly to the stick, so full forward tilt lost as much of the forward stick as the trim held of the back stick: 63% of the push left with gear and full flaps, and none trimmed at the stall. Since 0.0.48 the forward half is stretched to its stop for a nose-up trim too, eased in by the square of the stick (a tenth of the forward stick gives up a hundredth of the trim), on Simple Trim and Advanced Trim alike: a straight stretch made forward tilt 37% keener than back tilt on final with full flaps. Full forward tilt held 2 s on final at 150 knots: 0.42 g at the least and the nose 15° down (0.0.47: 0.54 g, 12°). With a trim at or forward of the clean setting a flight is the same to the last digit (`aircraft/simple/controls.xml`, `simple/pitch-asked`; Supported, `tests/f4c-copilot-trim.test.js`).
- A sliding window's least and most (two queues of candidates) must drop what leaves the window before the new value is written over it: written the other way round, a value that rises or falls for longer than the window loses its extremes (1, 2, 3, 4 through a window of three read a range of nothing). Codex found it in the copilot's "nose still" window (#106); the test checks it against the plain way.
- A test that pins the exact list of an airplane's controls or copilot settings (`tests/f4c-ground.test.js`, `tests/f4c-rudder.test.js`, `tests/flaps.test.js`) has to be told of a new one.
- The F-4C's flaps add a third to its lift, so with the phone still they balloon it, and the balloon carries the nose up. Level at 200 knots on Advanced Trim, trimmed, the flaps Up to Full: with flaps that do not pitch the nose is 8° higher and the airplane 180 ft up after the 8 s; with a flap pitch of -0.025, JSBSim's own P-51D's number, still 2° higher and 120 ft up; with -0.05, 4° lower. A small nose-down flap pitch makes the balloon smaller; it does not by itself make the nose drop (Supported, `tests/f4c-flaps-pitch.test.js`).
- On Simple Trim a flap pitch changes nothing a pilot sees but one thing. The trim takes it out: with -0.05 or +0.05 set on the F-4C the phone level holds the same speed to a thousandth of a knot at 1/2 and at Full, and the flaps travelling at 200 knots move the g within 0.03 of the flight with none. The one thing: the flaps' push is still there with the elevator on its stop, so full back tilt with the flaps down pulls less with a nose-down number (-0.05, 200 knots, Full: 1.86 g against 2.24; full forward -0.09 g against 0.39). An airplane whose flaps pitch nose down must still have the tail to flare with them down (Supported, `tests/f4c-flaps-pitch.test.js`).
- With the flaps Full at 200 knots on Advanced Trim from the clean setting the F-4C takes no tilt at all to fly level, and with a flap pitch of -0.05 it takes 9.5° of back tilt, which the copilot takes off under each of three wandering hands: 96% to 98% of it in 20 s. Under that hand the tilt the model pilot means wanders up to 3.5° from level there with no flap pitch too, on unchanged code, so "inside the dead zone to stay" cannot tell pass from fail at that speed and flap setting (Supported, `tests/f4c-flaps-pitch.test.js`, throwaway flights).
- A number a test sets at a flight's start (`sets`) is set after the copilot is made. So the copilot reads the flap pitch at his first step, with the weight, not when he is made (`src/sim/assists.js`, `CopilotTrim`).
- JSBSim's own trim cannot start a flight in the air where level flight takes a wing's angle below zero: the F-4C at 450 knots with the flaps Full ("wdot doesn't appear to be trimmable"). Such a flight starts clean and brings the flaps down.

### iPhone platform rules (proven in Rage and Wings)
- Motion permission is requested synchronously inside the Fly tap, over HTTPS.
- iOS ignores orientation lock, so show a rotate screen in portrait.
- Hold a screen wake lock only in flight.
- Draw only while something is moving.
- Full screen: `display: standalone`, `viewport-fit=cover`. Controls and text stay inside the safe area.
- No scrolling, zooming or selecting. A button meant to be held also cancels its own `touchstart`: page-wide `user-select: none` did not stop iOS's magnifying loupe over the held Trim button (the owner's phone, 0.0.44).
- Pause automatically when the app is hidden or loses focus; resume only from the pause screen.
- iOS tells a home-screen web app nothing when Control Center or its screen-recording menu covers it: no blur, no visibility change (tested on the owner's phone in Wings, 22 November 2026). There the pilot pauses by hand: Pause, then Control Center. For a recording: start it, close Control Center, tap Resume.
- The origin `135crewdog.github.io` is shared with the owner's other apps:
  - Prefix every cache with `fsg-` and every storage key with `fsg.`.
  - Only ever delete caches that start with `fsg-`.
  - Every path is relative (`./`).
  - Hawaii's tiles live in the store `fsg-hawaii`, which no update deletes.
- The service worker never calls `skipWaiting()` on its own. New versions are offered on the start or pause screen, never mid-flight.
- **Versions:** `APP_VERSION`, the service worker's cache name and a `CHANGELOG.md` line change together on every deploy a player would notice. A test fails if they disagree.

## Milestones

Claude Code plans each milestone in Plan Mode when the one before is done. The list below is the intended path; a plan may propose changing it, and the owner decides.

| # | Milestone | Done when |
|---|---|---|
| 0, done | **Setup.** Repo, Actions, Pages, Codex review; the Wings app shell; the JSBSim build copied in from FDM with its tests | A test pull request goes through Codex review, merges and deploys. The shell installs on the owner's iPhone and takes an update. Inside the app, on the phone, the Worker loads `c172x` and reports its step time on the debug overlay |
| 1, done | **JSBSim as the game's core, headless.** Worker clock, controls in, state out, height-patch ground callback, contact points, game rules, assists; the checkride harness | `c172x` and `f16` take off, fly a circuit and land headless, with checkride results matching native JSBSim within the written tolerances |
| 2, done | **First flight.** Tilt, throttle, toggles, chase camera, HUD over a flat test field with a runway, on the phone, flying `c172p` | The owner takes off, flies a circuit and lands on his iPhone, and says the controls and the ground feel right |
| 3, done | **The F-4C.** The F-4C on the shared simple physics, with the owner's model, plumes and buttons; tilt through one speed curve, the softer middle in roll, a trim speed for each flap setting; tilt steering on the ground; an airplane picker; the NASA F-4C set aside in `archive/f4c-nasa/` | The F-4C's speeds are within about 10% of the book and its energy makes sense, and on the test field the owner flies a takeoff, a closed pattern to a landing, a loop and a low pass on his iPhone and says it is fun |
| 4, done | **Hawaii.** The real islands under the F-4C, ground callback fed from the tiles, the islands map, crash rules on real terrain | The owner flies from Hickam to every island on his iPhone, lands on another island, rips down a valley and says it is fun, and the game is the minimum viable FSG |
| 4.5, done | **Groundwork on the F-4C, for the fleet.** The table of who does what (`docs/who-does-what.md`), the F-4C's as the fleet's template; a trim speed for the afterburner (#75); a rudder slider for the pilot, with the copilot holding the slip he asks for (#42); the Wings drift script (#30); "Flight Sim Game" on the start screen. Extended on 8 December 2026 (#103): Simple Trim, today's trim with one afterburner trim speed for any afterburner; Advanced Trim (Copilot's Trim to 0.0.48), where the copilot takes off the tilt the pilot holds steady, with a Trim button; a switch between the two | The table is in `docs/`; the owner flies a burner takeoff and clean-up, a low fast run with the burner in and out, a taxi and takeoff steered by the slider and a slip on his iPhone, and says they are right. For the extension: he flies the same takeoff, fast run, pattern and stall on Simple Trim and on Advanced Trim on his iPhone, and says which the app keeps |
| 5 | **The P-51D Mustang.** The fleet's second airplane, analog, on the shared simple physics: `aircraft/p51d/`, each number with where it came from; flaps that pitch, each airplane's own number; the copilot's feet keeping every analog airplane straight on its wheels, the rudder slider still steering (the owner, 9 December 2026); brakes that cannot nose a taildragger over, tested on both airplanes, and a Brakes button that fades in the air (#111); FlightGear's P-51D as the stand-in picture; the airplane picker shown | The P-51D's speeds are within about 10% of the book and its energy makes sense; the owner picks it in Settings, flies a takeoff, a pattern to a landing and a stop on the brakes, a loop, a stall and a low pass on his iPhone, on both trims, and says it is fun and feels like a Mustang beside the F-4C |

Milestones 0 to 4.5 are done. The plans and results of 0, 1 and 2 are in `docs/milestones/0.md`, `docs/milestones/1.md` and `docs/milestones/2.md`. Milestone 3 was re-planned on 28 November 2026 after the owner's first flights: `docs/milestones/3-feel-findings.md` has what was found, `docs/milestones/3-replan.md` is the approved plan with its results, `docs/milestones/3-feel-round-1.md` is the feel round (the owner's flights of 0.0.24 and 0.0.27), and `docs/milestones/3.md` is the record of the NASA F-4C. Milestone 4's plan, approved on 6 December 2026, is `docs/milestones/4.md`; its merges are "merge when clean" (the owner, 1 December 2026). It was done on 7 December 2026, in 0.0.38: the owner flew it on his iPhone and said "Yes, it's fun." Its results, with his debug overlay's numbers, are there.

Milestone 4.5's plan, approved on 7 December 2026, is `docs/milestones/4.5.md`: groundwork on the F-4C before the P-51D. Its merges are "merge when clean" (the owner, 7 December 2026). It was extended on 8 December 2026, before its closeout, with Simple Trim and Copilot's Trim (#103): section 6 of the plan, and pull requests 9 to 12, whose merges are "merge when clean" too (the owner, 8 December 2026). "Controls and assists" above describes the app as it flies today; each pull request that changed the trim or the rudder changed those lines with it. It was done on 9 December 2026, in 0.0.49: the owner flew the takeoff, the fast run, the pattern and the stall on both trims on 0.0.48, and decided both stay, Advanced Trim off by default; Copilot's Trim was renamed Advanced Trim, and `docs/who-does-what.md` became his guide for every airplane. Its results are there.

Milestone 5's plan, approved on 9 December 2026, is `docs/milestones/5.md`: the P-51D. Its merges are "merge when clean" (the owner, 9 December 2026). "Flying" and "Controls and assists" above describe the app as it flies today; each pull request that changes the copilot, the flaps or the brakes changes those lines with it.
