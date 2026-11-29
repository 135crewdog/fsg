# Milestone 3, re-planned: a simple F-4C that is fun to fly

The plan below was approved by the owner on 28 November 2026, before any work started, after his answers and one independent review; both are in it. Its "done" lines are not changed after a result is seen, and a failed line stays on record. The results are added at the end when the milestone closes.

---

## The approved plan

## Context

Milestone 3 built the F-4C from NASA and Air Force data with the real jet's feel system. Its checkride passes. The owner flew 0.0.22 and it is not fun: pitch far too sensitive, the tail drags on rotation, a stall in the closed pull-up, no holding final, no loop. `docs/milestones/3-feel-findings.md` has the cause (mostly the controls: a real stick that light needs a hand that can feel it) and the numbers.

**What FSG is now (the owner, 28 November 2026):** simple but honest physics; simple but not nit-picky aircraft. An airplane is a file of simple numbers on JSBSim's basics. Tilt moves the surface through one speed curve. The copilot only coordinates the rudder. On the ground, tilt steers. "Close enough" is about 10% on the speeds a pilot flies by, common-sense energy checks, and the owner flying it.

**Done when:** on the test field, on his iPhone, the owner flies the simple F-4C through a takeoff, a closed pattern to a landing, a loop and a low, fast pass down the runway, and says it is fun. The valley run through real Hawaii closes milestone 4 (his choice, below).

Not in this milestone: Hawaii, a P-51D or B-26, the rudder slider (#42 stays open), anything from `docs/ideas.md`.

**Evidence labels** as in `CLAUDE.md`. Planning runs were flown in Node, in memory, on the committed build and on Wings' own code; nothing was written to either repo.

**Sources read for this plan:** this repo at `f3c6df9`; `135crewdog/wings` at `6d689b7` (0.0.62, still its `main` today; its checkride re-run, 26 of 26 pass); the findings file and `docs/milestones/3.md`; issues #29, #32, #33, #42, #44.

**An independent review** of the first draft did the sums and read the code, and found fifteen things: lines that could not pass, could not fail, or could not be measured as written, and facts I had missed. All are corrected here. The three a pilot would notice: I had told the owner Wings' full back tilt was safe to hold through the takeoff, and it is not once airborne (flown, below); there is no valley on the test field; and a tilt held across liftoff would have rolled past the line I wrote for it.

---

## The owner's answers (28 November 2026)

1. **Flaps and trim: like Wings.** Clean, phone level holds 350 knots. Gear and flaps down it holds about 200, and final is flown with a little back tilt. It comes from the flaps' lift; the copilot does no trimming.
2. **Takeoff: Wings' way, and he eases.** Full back to rotate; it lifts off with the nose about 9° up and no tail strike; then he eases the tilt to hold the climb. He chose this knowing what a held tilt does (the table below).
3. **The stick's middle: Wings' straight line** for the simple airplanes. The data-built F-4C and JSBSim's Cessna keep the softer middle they were flown with.
4. **Resources: Claude Code hands lighter work down itself,** and the levels cover research too: "Sometimes that effort is appropriate. Sometimes it is not." And: "Fable on Medium is also a viable choice."
5. **The valley run closes milestone 4.** Milestone 3 ends on the test field.
6. **Merges:** "Merge when clean." Phone checks and pilot decisions still wait for him.

**Wings' takeoff with the tilt simply held** (full flaps, full afterburner; flown on Wings' code for this plan; Supported):

| Back tilt | Nosewheel off | Airborne | Then |
|---|---|---|---|
| Full on the runway, then eased to hold 10° (Wings' own test pilot) | 150 knots | 174, nose 9° up, nothing touches | A normal climb: 226 knots and 3,000 ft/min 5 s later |
| Full, held | 150 | 174, nose 9° up, nothing touches | The nose is at 40° 2 s later, stalled; hanging at 155 knots after 10 s |
| Three quarters, held | 162 | 185 | The nose at 37° 2 s later, 64° after 5 s; not stalled; 133 knots after 10 s |
| Half, held | 179 | 199 | The nose at 30° 2 s later; near vertical after 10 s |

---

## 1. How others solved this

| Problem | What others did | Label |
|---|---|---|
| **An airplane from headline numbers** | **Wings' card** (`src/sim/cards/f4c.js`, `card.js`, `aero.js`): spec-sheet numbers plus a few feel numbers; every coefficient derived from them. The owner flew it and liked it. **YASim** (FlightGear): the author gives approach and cruise speeds and a solver fits lift and drag to them ([wiki](https://wiki.flightgear.org/YASim)). **Aeromatic** (JSBSim's own): a first guess from size and weight, meant to be tuned by hand; raw, it made energy stop mattering (findings). **Vazgriz**: lift from one curve against angle of attack, induced drag from lift squared ([part 1](https://vazgriz.com/346/flight-simulator-in-unity3d-part-1/)) | Verified (read; Wings re-run) |
| **Tilt to the tail, by speed** | **Wings:** full stick is sized to the moment that holds the g limit above corner speed (423 knots) and about 1.2 times the stall angle below it, so the tail's power is level when slow and falls as one over the air's stiffness when fast. **Vazgriz:** "an animation curve that reduces the strength of the turn at low speeds", plus a g limiter that scales the pilot's input. **F-15** pitch ratio changer; **ArduPlane** scales by speed (findings). The owner's design is Wings' rule said honestly | Verified (read) |
| **Rotation with the wheels 3.5 ft behind the centre of gravity** | **Wings** gave the tail about double bite at a low angle of attack when slow, fading by the stall, after two simpler fixes failed; its pilot still eases after liftoff (the table above). The real F-4: full aft stick from 80 knots, then ease | Verified (Wings, flown); the flight manual |
| **Steering with no pedals** | **MSFS** and **X-Plane 11**: auto-rudder ties rudder and nosewheel to the roll stick; the ailerons still move ([forum](https://forums.flightsimulator.com/t/auto-rudder/272561); milestone 3's plan). **Wings:** tilt steers the nosewheel, fading with speed. Nobody found switches the ailerons off on the ground: that is the owner's choice, for the reason milestone 3 measured (one tilt doing three jobs: steering at 60 knots also rolled the Cessna) | From forum posts; Supported |
| **One physics for every airplane** | Wings: "one physics model flies every airplane; each airplane is a card." JSBSim's own `F450` keeps its aerodynamics in a separate file (`<aerodynamics file="Aero.xml"/>`) | Verified (read) |
| **A propeller with no torque** | JSBSim's turbine with a `direct` thruster is thrust from a table times the throttle, with no torque, P-factor or slipstream. The F-4C's J79 already uses it | Verified (read) |

**Choices**
- **One shared physics file, and each airplane a file of numbers.** `aircraft/simple/` holds the lift curve, drag, moments and control run, written once. An airplane's own file holds its size, mass, wheels, engines and about 35 named numbers, each with a comment saying where it came from. **Supported:** the F-4C's file, split in memory, loads with its aerodynamics in `../simple/aero.xml` and reads a number declared in the airplane's file (WebAssembly; native JSBSim is PR 3's first check). If native will not, each file carries the block and a test holds the copies identical.
- **Wings' card is the reference for the simple F-4C's numbers and rules,** since the owner approved that feel. Its code is not copied: the rules are written in JSBSim's format. Where the data-built jet has the better number (weight, inertias, wheels, thrust lapse, drag in a pull) it is borrowed and the file says so.
- **The speed curve is the airplane's control run, in its file** (as a fly-by-wire jet's would be). The copilot never touches pitch or roll.
- **The tail is sized Wings' way:** full back tilt lifts the nosewheel at 150 knots, and in the air below corner speed it holds a little past the stall angle. Whether one plain set of numbers gives both on FSG's half-flap takeoff, or the tail needs Wings' extra bite on the runway, is PR 3's first throwaway run (the reviewer's rough sum says a plain set would need a nose about twice as stiff as Wings'; Reasoned).
- **Thrust is JSBSim's turbine and `direct` thruster for every airplane,** jet or propeller: a table shaped like that engine's thrust, times the throttle.
- **Tilt steering lives in the shared control run** (changed from the first draft, where it was in the game): with a wheel on the ground it sends the tilt to the pedals and holds the ailerons neutral, swapping over a third of a second. There the swap is one filter, the tape carries only the tilt, and the copilot's code is not touched.

---

## 2. Right-sized effort

Every pull request below carries a level. GitHub's tests and Codex's review run on all of them regardless.

| Level | For | Model | Research | Checked in the session before it goes up |
|---|---|---|---|---|
| **Full** | The shared physics, an airplane's first numbers, the control curve, steering, anything that changes how `src/sim/` flies a flight | Fable, High | "How others solved this", with sources | Throwaway flights first; the whole `npm test` with native JSBSim; the Chromium run |
| **Standard, flying** | How an airplane flies, on a pattern already proven: a feel round (one number, that airplane's checkride), a new airplane's numbers on the shared physics | Fable, Medium | Only if a new problem turns up, and then said | That airplane's checkride; native JSBSim only if its tape is re-flown |
| **Standard, app** | The picker, the app's wiring, the screen, the test harness | Opus, High | Only if a new problem turns up, and then said | The tests the change touches; the Chromium run if the screen changed |
| **Light** | Words on a screen, docs, `CLAUDE.md`, versions | Opus, Medium | None | A quick sanity check; a screenshot if it shows |

- The split in the middle is by what a mistake costs: a wrong number in an airplane is felt in every flight and is hard to see in a diff, so it keeps Fable's judgement at less effort; a wrong line in the app's wiring is caught by a test or a screenshot.
- In a milestone chat on Fable, Claude Code hands Standard and Light work to an agent at that level itself, checks the result and carries on.
- For a one-off small ask, the owner starts the chat at that level; if he didn't, Claude Code says so in one line and carries on.
- A job that turns out harder than its level is raised a level, and Claude Code says why.

---

## 3. What gets built

| Piece | Where | From |
|---|---|---|
| The airplane picker | `index.html`, `style.css`, `src/main.js`, new `src/sim/aircraft/list.js`, `src/sim/flight-run.js` (its list only), `sw.js` | #44; Wings' switch rows |
| The shared simple physics and control run | new `aircraft/simple/` | Wings' rules, in JSBSim's format |
| The simple F-4C | new `aircraft/f4c-simple/`, `src/sim/aircraft/f4c-simple.js` | Wings' card; the data-built file's mass, wheels, contact points and engine logic |
| The straight stick | `src/input/pilot.js`, aircraft settings | Wings' tilt |
| The simple Cessna | new `aircraft/c172-simple/`, `src/sim/aircraft/c172-simple.js` | The handbook's numbers; `c172p`'s wheels |
| One small checkride per simple airplane | new `tests/simple-*.test.js`, `tests/checkride/` | Reuses `flyCircuit`, `flyNative`, `moduleWith` |

**Rules the design keeps**
- **The data-built F-4C is not touched:** `aircraft/f4c/`, `src/sim/aircraft/f4c.js` and its tests stay as they are, and it flies in the picker exactly as 0.0.22 did, with its own copilot (trim, feet, the hold on the ground) and tilt on the ailerons. JSBSim's `c172p` the same.
- **JSBSim's data is not edited. No WebAssembly rebuild.**
- **A flight is still a start and a tape;** native JSBSim replays each simple airplane's circuit.
- **The model's wheels and the file's gear are in the same place,** held by `tests/model.test.js`.
- **On a simple airplane the copilot moves only the rudder.** Its pitch trim is held at zero: the trim speed is the airplane's rigging, a number in its file. Nothing pulls a simple airplane off the centreline, so nothing holds it there.
- **Wings since FSG's last pin:** none (`6d689b7`). **#32:** no new items; its note "Not copied: Wings' flight model" gains "its card and rules are the reference for the simple airplanes".

---

## 4. The pull requests

One open at a time, on `claude/loving-hawking-2vhmpd`, restarted from `main` after each merge. Merged when clean. Each line is tried in a throwaway run before its code is written; a line that cannot be met stops the work for one report in pilot terms.

**Words used in the lines.** *Stalled:* the angle of attack is beyond the file's stall angle. *Flying again:* it is back below the stall angle and stays there for 2 s. *Upright:* banked less than 90°. *Over the top:* the nose passes straight up and comes on down to wings-level inverted, never stalled, never slower than the clean stall speed.

### PR 1. The re-plan and `CLAUDE.md` (Light)
**In it:** this plan as `docs/milestones/3-replan.md`; a pointer at the top of `docs/milestones/3.md`; the `CLAUDE.md` changes of section 5; #44 marked as picked.
**Done when:** tests green; Codex reviewed.

### PR 2. The airplane picker. Version 0.0.23 (Standard, app; phone check)
**In it**
- A row on the pause screen, "Airplane", with the phone's own picker, there before a flight (Settings) and when paused. The list for now: "F-4C (NASA data)", "Cessna 172 (JSBSim's)".
- The choice is kept between visits (`fsg.aircraft`). Picking another reloads the app to the start screen with that airplane on the numbers. A saved name that no longer exists gives the first in the list.
- The row is live only once Fly is: a reload while JSBSim's fast build is still starting would leave its marker set and send the next launch to the slow build (`src/fdm.js`).
- One list (`src/sim/aircraft/list.js`) feeds the page, the Worker and the service worker's test. The Cessna's files and model come back into the download. Its credit joins JSBSim's on the pause screen's one line of small print (two lines would run into the menu).

**Done when**
- `npm test`: `sw.js` lists exactly what every airplane in the list loads; the page's list and the Worker's are one; the three versions agree; the Cessna's credit is on the page.
- Headless Chromium: the row shows in Settings and when paused; the pause menu with an update offered still fits 348 points with the small print under it (the existing line, unchanged); the row is disabled until Fly is enabled; pick the Cessna: within 5 s the start screen is back, Fly puts the Cessna on the numbers with only Flaps and Brakes; reopen the app: still the Cessna, on the fast build; pick the F-4C: its five buttons and its plumes; a made-up saved name gives the first in the list; 0 console errors; works after an offline reload. Screenshots in the chat.
- **On the owner's iPhone:** he switches between the two and flies each. Does it ask for motion access again after a switch? (Reasoned: no; the app copes either way.)

### PR 3. The simple physics and the simple F-4C, headless (Full)
**In it**
- `aircraft/simple/`: one lift curve (straight to the stall, then a drop to a flat-plate mush: Wings' shape); drag from zero-lift drag, lift squared, Mach, gear, flaps and boards; side force; three moments with plain damping numbers; flaps that lift without pitching; the control run (trim and stick summed, then to the tail through the speed curve; stick to ailerons through its own; forward stick its own smaller share). It gives JSBSim's standard names for the surfaces, which the game's state and JSBSim's own trim read.
- `aircraft/f4c-simple/`: 38,924 lb and the data-built file's inertias, wheels, contact points, engine places, throttle and afterburner logic, and gear, flap and board times. Its numbers: span, wing area, MIL and afterburner thrust, stall speeds clean and landing (145, 125), rotation 150, corner speed, 8.5 g, roll rate, trim speed 350, zero-lift drag and drag in a pull. Thrust falls off with speed and height by a plain rule, borrowing the data-built table where the top speeds need it.
- Its settings file, not yet in the picker, with the pitch trim held at zero. `tests/checkride/simple-reference.js`: every reference with its source, before the first run.

**Done when** (38,924 lb; within 10% means of the reference)
- It loads in both WebAssembly builds and native JSBSim from its listed files; standing, every tyre is within 1 in of the model's; weight and centre of gravity read back.
- **Stall, clean, idle,** slowing 1 knot a second in level flight: stalled at 145 knots within 10% (Wings' card; the data-built jet 140).
- **Stall, gear and full flaps, idle,** the same way: 125 knots within 10% (the flight manual's 122 to 126).
- **Rotation, flown as Wings' pilot flies it** (1/2 flaps, full afterburner, full back tilt from 80 knots, then the nose held 10° up once airborne): the nosewheel lifts at 150 knots within 10%; nothing but wheels touches; 5 s after liftoff it is climbing, not stalled. Liftoff speed and ground roll reported (Wings, on full flaps: 174 knots, 1,700 ft).
- **Top speed, full afterburner:** 750 knots at sea level within 10% (the flight manual's limit; the data-built jet 754); Mach 2.2 at 40,000 ft within 10%.
- **Phone level, clean:** from 350 knots, hands off for 60 s, still within 35 knots; started level at 450 the nose rises within 3 s. **Gear and flaps down:** it settles between 180 and 220 knots.
- **Full back tilt at 500 knots:** 8.5 g within 10%. **At 250 knots:** stalled before it reaches 8.5 g.
- **A hard turn loses speed:** full back tilt from 450 knots at 5,000 ft in full afterburner, level, through 180°: it comes out at least 40 knots slower and still above 250.
- **A loop needs speed:** a tilt that gives 4 g at 450 knots, held without easing from 450 knots at 5,000 ft in full afterburner, goes over the top. From 250 knots in MIL, no held back tilt (a quarter, a half or full) gets over the top.
- **A power-off stall, clean, and one with gear and full flaps:** from level flight at idle, slowing 1 knot a second to full back tilt, held 5 s: stalled. Let go: flying again within 5 s, upright.
- **A power-on stall:** from level flight at 200 knots clean in MIL, full back tilt over 2 s and held 10 s: stalled. Let go: flying again within 5 s, upright.
- **A sloppy stall:** from the clean power-off stall, full back and full right tilt held 5 s, then let go: flying again within 15 s, upright (Wings 10.4 s).
- A two-minute tape replays in native JSBSim by milestone 1's lines.
- **Reported, no pass or fail,** beside Wings', the data-built jet's and the book's:
  - the takeoff with the tilt simply held at full, three quarters and a half (the table above);
  - g for one more degree of tilt at 180, 250, 350, 450 and 550 knots (the findings' table);
  - tilt for level flight at 180, 250, 450 and 600 knots clean, and at 150 and 180 with gear and flaps;
  - on a 3° final at 150 knots with gear and full flaps: the margin above the stall, the throttle and the tilt (the data-built jet flew final at 147; the F-4E appendix 152);
  - sustained g at 450 knots at sea level (CR-2144 implies 4.8); the loop's speed over the top and height gained;
  - roll rate at 250, 400 and 600 knots (Wings 102, 180, 183);
  - MIL top speeds; 300 to 600 knots in afterburner; idle slow-down with the boards in and out;
  - the stall's nose attitude and sink (Wings: nose high, 1,360 ft/min); the full-afterburner, full-back climb.

### PR 4. Tilt steers on the ground; the simple F-4C in the picker: first flight. Version 0.0.24 (Full; the flight)
**In it**
- In the shared control run: with a wheel on the ground the tilt is the pedals (rudder, and the nosewheel fading with speed on the curve FSG has) and the ailerons are neutral. The two swap over a third of a second as the wheels leave or touch. The pedals on the ground are the pilot's alone; the copilot's rudder counts only in the air.
- The straight stick for an airplane whose settings ask for it (the simple ones).
- "F-4C" goes to the top of the picker, with the owner's model, plumes, buffet and buttons, and is what a new install gets. A saved choice stays.
- The checkride's circuit pilot learns it.

**Done when**
- `npm test`:
  - from half a second after any wheel touches, whatever the tilt: both ailerons within 0.5° of neutral; from half a second after the last wheel leaves: the ailerons follow the tilt and the tilt no longer moves the rudder;
  - across a liftoff with a 10° tilt held, the ailerons reach what the tilt asks no sooner than a quarter second and no later than half a second after the wheels leave, with no step;
  - a taxi, tilt full over, a quarter throttle: it turns in a circle 84 ft across or less (the line this gear met before);
  - at 100 knots on the roll, a 10° tilt for 3 s: the nose comes round 1° to 10°, the bank stays under 3°, every wheel stays down;
  - hands off in roll, full afterburner: within 10 ft of the centreline to liftoff;
  - the copilot's only moving command is the rudder; the pitch trim it holds reads zero all flight;
  - **the circuit,** crash override off: takeoff, a 1,500 ft pattern at 250 knots, final at 150, touchdown on the mains in the first third within 25 ft of the centreline at 600 ft/min or less, stopped on the runway. Its tape replays in native JSBSim.
  - The data-built F-4C's and both Cessnas' tests pass unchanged.
- Headless Chromium: Fly shows the simple F-4C on the numbers, wheels within 1 in, flaps "1/2"; tilted right on the runway the rudder moves on the model and the ailerons do not; in the air the ailerons do; full afterburner and full back tilt, eased after liftoff: off between 150 and 190 knots; plumes lit; 0 console errors.
- **On the owner's iPhone, 0.0.24:** a takeoff, a closed pattern to a landing, a loop and a low, fast pass. Then, in his words: the pull, the roll, the lean at speed, the rotation, the steering, final, the stall. He flies the data-built jet beside it from the picker.

### Feel rounds, as the owner flies (Standard, flying, each)
One pull request per round of his words: the change in pilot terms, the numbers before and after, that airplane's checkride flown again. A change to the shared physics or control run is Full and re-flies every simple airplane.

### PR 5. The simple Cessna. Version as it falls (Standard, flying; phone check)
**In it:** `aircraft/c172-simple/`: a file of numbers on the same physics; `c172p`'s wheels and FlightGear's model; one "engine" whose thrust falls with speed as a propeller's does, no torque. Buttons: Flaps (four settings) and Brakes. The propeller in the picture turns with the throttle. "Cessna 172" joins the picker. The engine standing in for a propeller is the one new thing here: if its throwaway run shows trouble, the pull request is raised to Full.
**References,** from the Cessna 172P handbook (the reviewer checked them; each is written into the reference file with its page before the first run): stall 51 knots clean and 46 with full flaps (calibrated); rotation 55; approach 65; top speed 123 at sea level; manoeuvring speed 99; 3.8 g; climb about 700 ft/min.
**Done when**
- The two stalls, the top speed and the rotation within 10%.
- Phone level holds 100 knots within 10 after 60 s; faster, the nose rises.
- Full back tilt at 110 knots: 3.8 g within 10%; at 80, stalled before it reaches 3.8 g.
- Power-on (full throttle from 70 knots) and power-off stalls: stalled with full back tilt held; flying again within 5 s of letting go, upright.
- Full back tilt in a 60° bank at full throttle from 100 knots, through 360°: it comes out at least 10 knots slower.
- On the takeoff roll, hands off: both main wheels leave within 2 knots of each other, within 10 ft of the centreline.
- The circuit, by milestone 2's lines; its tape replays in native JSBSim.
- Reported: climb rate; g per degree of tilt at 60, 80 and 100 knots; roll rate at 100 (UIUC's about 67°/s); on final at 65 knots with full flaps, the margin above the stall, the throttle and the tilt.
- **On the owner's iPhone:** a circuit, a power-on and a power-off stall. Is this the pattern for the P-51D and the B-26?

### Last PR. Closeout (Light)
Results into `docs/milestones/3-replan.md`, every line with its outcome, failed lines kept, the owner's words; `CLAUDE.md`'s table and known facts; `README.md`; #32 and #44. The owner says which airplanes stay in the picker. Then stop: milestone 4 starts in a new chat, in Plan Mode.

---

## 5. The changes to `CLAUDE.md` (PR 1)

**Top, under "It's a flight sim game":**
> - **Sim:** not an arcade game. Simple but honest physics: lift, drag, thrust and weight, by JSBSim. It stalls, it bleeds energy in a hard turn, and the nose cannot be pointed where the airplane has no speed to go. Nothing is scripted.
> - **Game:** not a training simulator. Simple but not nit-picky aircraft: each is a file of simple numbers, the kind on a spec sheet, set so it is fun on a tilting phone. If it doesn't feel the way a pilot imagines that airplane, the numbers are wrong, whatever data they came from.

**How we work, rule 3:** "Every plan opens with 'How others solved this'" becomes "Every plan says how others solved each real problem it meets, as deep as the work's level calls for (below)." **A new rule after 5:**
> **Right-sized effort.** Not everything needs the same resources, research included. Every pull request in a plan carries a level. **Full** (Fable on High; how others solved it, with sources; throwaway flights first; the whole test suite): the shared physics, an airplane's first numbers, the controls, anything that changes how `src/sim/` flies a flight. **Standard** (the tests the change touches; research only if a new problem turns up): Fable on Medium for how an airplane flies on a proven pattern (a feel round, a new airplane's numbers), Opus on High for the app's wiring and the screen. **Light** (Opus on Medium; no research; a quick sanity check): words, docs and versions. GitHub's tests and Codex run on all of them. In a milestone chat Claude Code hands Standard and Light work to an agent at that level itself, checks the result and carries on. For a one-off ask it says in one line which level the job is. A job that turns out harder is raised a level, with the reason.

**Where things live:** the aircraft row becomes "`aircraft/`: `simple/` holds the one physics and control run every simple airplane flies on; each airplane has a folder of its own numbers. `aircraft/f4c/` is the data-built F-4C, kept as it is." Under Wings: "Wings' own flight model is not copied as code. Its F-4C card and its rules (the lift curve, the tail sized by speed, flaps that lift without pitching) are the reference for the simple airplanes' numbers."

**Flying, replacing "JSBSim flies every airplane" and "The F-4C is the airplane":**
> - **JSBSim flies every airplane,** v1.3.3, unmodified. We use its basics: lift, drag, thrust and weight as plain forces, with size and mass.
> - **One physics, and each airplane a file of numbers.** `aircraft/simple/` is written once: a lift curve that is straight to the stall and then drops, drag from speed and lift, plain damping, and the control run. An airplane's own file has its size, mass, wheels, engines and its numbers: weight, span, wing area, thrust, stall speeds, rotation speed, top speeds, corner speed, g limit, roll rate, trim speed, and a few set by feel. Each number says where it came from. Claude Code sets the engineering ones; the owner never sees one.
> - **Thrust is a vector scaled by the throttle,** falling off with speed and height. No propeller torque, P-factor or slipstream, for any simple airplane.
> - **The F-4C is the airplane:** the simple one (`aircraft/f4c-simple/`), with the owner's model and its wheels where the model has them. Rotation at 150 knots and the centre of gravity 3.5 ft ahead of the mains still stand.
> - **The data-built F-4C** (`aircraft/f4c/`: NASA CR-2144, AFWAL-TR-80-3141 and the rest, with the real feel system and dampers) is kept, untouched, flyable from the picker for comparison, and its lift, drag and thrust are there to borrow from. It and JSBSim's `c172p` fly as they were built, with the copilot and controls they had in 0.0.22; the rules under "Controls and assists" are the simple airplanes'. Its checkride and results are `docs/milestones/3.md`.
> - **A fly-by-wire airplane may differ in its own file:** tilt asks for g, and it will not stall or over-g. That is that airplane's FCS, not the copilot.

The test-aircraft bullets stay, with two changes: `c172p` "is in the picker again from 0.0.23, for comparison, with its model and credit"; and a new one, "`c172-simple` is the Cessna on the same simple physics, the pattern for a P-51D and a B-26."

**The checkride (Building it):**
> **The checkride** is small. Within about 10%: the speeds a pilot flies by (stall, rotation, top speed; the approach is flown and reported), beside the book. Common sense on energy: a hard turn loses speed, a loop needs a sensible entry speed, it stalls when asked and recovers when let go. Everything else is reported beside the book figure and judged by the owner flying it. No line exists only because it can be measured. Lines are written before the run.

**Controls and assists, replacing the copilot's list and the tilt, rudder and "acts only through" bullets:**
> - **The copilot** helps only with what the pilot has no control for: it keeps the rudder coordinated in the air. It makes no pitch or roll inputs and does no trimming.
> - **Tilt moves the surface directly, through one curve against speed,** as cables and pushrods would: slow, a long way for a little; fast, a little for a lot. Full back tilt is the g limit above corner speed and the stall below it. No modes. The curve is the airplane's own, in its file. The tilt goes to the stick as a straight line.
> - **One trim speed.** Phone level holds it (350 knots on the F-4C); faster, the nose rises. Flaps lower it by themselves, because they lift: gear and flaps down, the F-4C holds about 200.
> - **On the ground, tilt steers:** rudder and nosewheel, blended by speed. It does not move the ailerons. (This replaces the choice of 26 November.)
> - **No rudder control in the air** (#42, a pilot's rudder slider, is open).
> - **Takeoff:** full back tilt lifts the nosewheel at rotation speed; once it flies, ease the tilt to hold the climb. Held, it pitches up steeply and stalls, as it did in Wings.

**Screen and looks** gains: "an airplane picker on the pause screen, kept between visits: a development tool until the fleet (#33)".

**Known facts:** the "stick's middle is made gentler" line gains "on the data-built F-4C and JSBSim's Cessna; the simple airplanes take the tilt straight, as Wings did (the owner, 28 November 2026)". New: "JSBSim loads an airplane's aerodynamics from a shared file in another folder (`<aerodynamics file="../simple/aero.xml"/>`) and reads numbers the airplane's own file declares." New: "Wings' F-4C, full back tilt held through the takeoff: off at 174 knots with the nose 9° up, at 40° and stalled 2 s later. Its own test pilot eases to 10°."

**Milestones table, rows 3 and 4:**
> | 3 | **The F-4C.** A simple F-4C on the shared simple physics, with the owner's model, plumes and buttons; tilt through one speed curve; tilt steering on the ground; an airplane picker; the simple Cessna as the pattern. The data-built F-4C kept for comparison | The simple F-4C's speeds are within about 10% of the book and its energy makes sense, and on the test field the owner flies a takeoff, a closed pattern to a landing, a loop and a low pass on his iPhone and says it is fun |
> | 4 | **Hawaii.** (as now) | The owner flies from Hickam to every island on his iPhone, lands on another island, rips down a valley and says it is fun, and the game is the minimum viable FSG |

And under the table: "Milestone 3 was re-planned on 28 November 2026 after the owner's first flights: `docs/milestones/3-feel-findings.md` and `docs/milestones/3-replan.md`."

---

## 6. What the owner does, and when

- **After PR 2 (0.0.23):** switch airplanes in Settings; fly each; say whether it asked for motion access again.
- **After PR 4 (0.0.24):** fly the simple F-4C: takeoff, closed pattern, landing, loop, a low pass. Say what you think, in your words.
- **After each feel round:** fly it again.
- **After PR 5:** fly the simple Cessna: a circuit and both stalls.
- **Any time a line cannot be met:** read one report in pilot terms and decide.

---

## 7. Risks

| Risk | What settles it | If it fails |
|---|---|---|
| The tail cannot both lift the nose at 150 on half flaps and stop a full pull just past the stall in the air | PR 3's throwaway runs, first thing | Tried in this order: back tilt that bites harder on the runway than in the air, as Wings had. If that is not enough, one report with what each choice flies like: a nosewheel that lifts later than 150, or a nose that is quicker and firmer at every speed. The owner picks by those numbers |
| Sized like Wings but flown by JSBSim, it still feels twitchy | PR 3's g-per-degree table beside Wings'; the first flight | A feel round: the corner speed and the stick's middle are each one number |
| Native JSBSim will not load the shared file | PR 3's first check | Each airplane carries the block; a test holds the copies identical |
| The swap from pedals to ailerons at liftoff jolts | PR 4's swap line; the first flight | The swap's time is one number; or it follows the speed instead of the wheels |
| The picker row pushes the pause menu past 348 points (it fits by about 2) | PR 2's Chromium line | The row shows only in Settings, before a flight |
| The reload asks for motion access again on the phone | PR 2's phone check | It is one tap; if it annoys, switch without a reload (a larger change, proposed then) |
| A turbine standing in for a propeller reads oddly (spool-up, idle thrust) | PR 5's throwaway run | Its spool numbers are set quick; if JSBSim won't, report and propose; the pull request goes to Full |
| A line written from a sum, not from a run, cannot pass | Each is tried before its code is written | Kept, reported as failed, a new one proposed with the numbers |
| Milestone 4 adds a fifth row (random runway) and the pause menu overflows | Milestone 4's plan | The picker is a development tool: it moves or goes then |

**Defaults I chose; say so if you want otherwise**
- Picker names: "F-4C", "F-4C (NASA data)", "Cessna 172", "Cessna 172 (JSBSim's)". All four stay until the closeout.
- The simple F-4C flies at the data-built jet's weight, 38,924 lb, so the two compare like for like (Wings: 38,000).
- Its stall is Wings': a nose-high mush with a high sink rate, not a sharp break. A sloppy stall in a turn can drop a wing; let go and it recovers.
- Tilt keeps Wings' small dead zone at neutral (2° in pitch, 1.5° in roll) and full stick at 25° and 30°.
- Folder names `f4c-simple` and `c172-simple`.
- Versions: 0.0.23 the picker, 0.0.24 the simple F-4C's first flight.

---

## Critical files

- **New:** `aircraft/simple/`, `aircraft/f4c-simple/`, `aircraft/c172-simple/`; `src/sim/aircraft/list.js`, `f4c-simple.js`, `c172-simple.js`; `tests/checkride/simple-reference.js`, `tests/simple-f4c.test.js`, `tests/simple-c172.test.js`; `docs/milestones/3-replan.md`.
- **Changed:** `src/main.js` (`const AIRCRAFT = F4C` becomes the saved choice; the picker row), `index.html` (the row; the one credit line), `style.css`, `sw.js`, `src/sim/flight-run.js` (`AIRCRAFT` from the list), `src/input/pilot.js` (`controlsFrom`: the straight stick by the airplane's settings), `tests/app.test.js` (lines 97 to 135 hard-code the F-4C and forbid the Cessna), `tests/browser/app.chromium.mjs` (sets the airplane itself before each part), `tests/model.test.js` (two more rows), `tests/checkride/circuit.js` and `pilot.js`, `CLAUDE.md`, `README.md`, `CHANGELOG.md`, `src/version.js`, `provenance.json`.
- **Reused as they are:** `src/fdm.js` (`homeOf`, `own`), `src/sim/game.js` (`Flight`, the tape, the airborne trim), `src/sim/assists.js` (`wingsFeet`; a held trim of zero through `trim.sets`), `tests/checkride/files.js` (`moduleWith`, `rootWith`), `tape.js` (`flyNative`), `src/render/` (model, plumes, surfaces), `src/sim/buffet.js`, the flap lever.
- **Watch for:**
  - `Flight.start`'s airborne start (tests only) works out the stick from JSBSim's trim by assuming trim and stick add one for one (`src/sim/game.js:232-247`): so the control run sums them before the speed curve, and the settings hold the trim at zero.
  - The state's 34 numbers need JSBSim's standard names (`fcs/elevator-pos-rad`, `fcs/steer-pos-deg` and the rest).
  - On the ground the control run must fade out the rudder command the copilot still writes; `src/sim/assists.js` is not changed for it.
  - The simple airplanes ask for the second-order stepping the F-4C uses (`stepping`), checked once.
  - The Chromium test wants the small print under the pause card (`tests/browser/app.chromium.mjs:1114`): one credit line, not two.
- **Not changed:** `aircraft/f4c/`, `src/sim/aircraft/f4c.js`, `c172p.js`, `src/sim/assists.js`, `src/sim/game.js`, every `tests/f4c*.test.js` and milestone 1 and 2 test, `jsbsim/`.

## Verification, end to end

- Every push: `npm test` in GitHub Actions. In the session: by the pull request's level (Full builds native JSBSim with `jsbsim/scripts/build-native.sh` and runs everything).
- App pull requests: `node tests/browser/app.chromium.mjs`, its output in the pull request, screenshots in the chat.
- After each deploy: fetch the live site and confirm the version.
- Each headless pull request pastes its checkride: every number beside its reference and source.
- The phone: 0.0.23 (the picker), 0.0.24 (the four flights), each feel round, the Cessna.
- At the end: the owner has flown the takeoff, the pattern, the loop and the low pass and said it is fun, in his words, in `docs/milestones/3-replan.md`.

---

# Results

Closed 28 November 2026, at the owner's word, after he flew 0.0.27: "Yes, the simple F-4C is fun. We can stop calling it simple. This is our F-4C." Evidence labels as in `CLAUDE.md`: **Verified** (checked against something we didn't make: the owner's phone, native JSBSim, the flight manual), **Supported** (our own test shows it), **Reasoned** (not tested).

Since 0.0.28 the airplane this plan calls "the simple F-4C" is the F-4C, in `aircraft/f4c/`, and the one it calls "the data-built F-4C" is the NASA F-4C, set aside in `archive/f4c-nasa/`. The plan above keeps its own words.

## The milestone's own line (from `CLAUDE.md`)

> The simple F-4C's speeds are within about 10% of the book and its energy makes sense, and on the test field the owner flies a takeoff, a closed pattern to a landing, a loop and a low pass on his iPhone and says it is fun

**Met.**
- **The speeds** (#58; Supported, against the references in `tests/checkride/f4c-reference.js`): the clean stall at 142.3 knots against 145 (1.9% slow), 142.1 held level; with gear and full flaps 121.3 against 125 (3.0% slow), 124.0 held level; the nosewheel off at 148.3 against 150 (1.1% early); top speed 765.6 knots low against 750 (2.1% fast) and Mach 2.24 at 40,000 ft against 2.2 (1.8%). The approach, flown and reported: final at 150 knots with gear and full flaps is 29 knots above the stall (#58), and from 0.0.27 the phone left level holds it at 149.9 (#62).
- **The energy** (#58; Supported): a full pull from 450 knots through 180 degrees comes out at 343.9, 106 knots lost, height held within 150 ft. A 4 g pull from 450 knots goes over the top at 300 knots; from 250 knots in MIL no held tilt does. It stalls when asked, clean, dirty and in MIL, and flies again 0.55 to 0.71 s after letting go (0.88 s dirty in 0.0.27, #62), upright.
- **The flights** (Verified: his phone). 0.0.24: "Takeoff seemed good." "Loop was good." "Low and fast was fun." "Closed pattern was difficult to fly, but doable. Definitely never made it down to 150 on final." After the feel round, 0.0.27: the takeoff, wings level and a steady bank, the pattern with the flaps down in steps, and final near phone level at 150 knots, each "Good"; "All your other stuff to watch for was good." Then: "Yes, the simple F-4C is fun."

## The pull requests

Each merged when clean, on the owner's standing word ("Merge when clean", answer 6).

| | Pull request | Version | Phone check |
|---|---|---|---|
| PR 1, the plan | [#56](https://github.com/135crewdog/fsg/pull/56) | (0.0.22) | None asked |
| PR 2, the airplane picker | [#57](https://github.com/135crewdog/fsg/pull/57) | 0.0.23 | Switch airplanes; does it ask for motion access again? "It did not ask me for motion access again. I still had motion access from tapping allow previously." |
| PR 3, the simple physics and the simple F-4C, headless | [#58](https://github.com/135crewdog/fsg/pull/58) | | None asked. A pilot decision on the stall lines: "both ways" |
| PR 4, tilt steers on the ground; the simple F-4C in the picker | [#59](https://github.com/135crewdog/fsg/pull/59) | 0.0.24 | Takeoff, closed pattern, landing, loop, low pass: his words above. The roll: "The roll response seems twitchy. Don't get me wrong, the roll rate feels good and the way I imagine a 3rd gen fighter would feel. But trying to keep wings level is a constant balancing act." The same day he reported the bank scale reading a bank that wasn't there when the view was dragged (#55) |
| Not in the plan: the bank scale | [#60](https://github.com/135crewdog/fsg/pull/60) | 0.0.25 | Flown in 0.0.27: parked, the view dragged round, the pointer on its 0 tick: "Looks good." Closes #55 |
| Feel round 1a, the softer roll middle | [#61](https://github.com/135crewdog/fsg/pull/61) | 0.0.26 | Flown in 0.0.27: wings level and a steady bank: "Good." The roll: "not super brisk. *However,* I think that might be okay" |
| Feel round 1b, the trim follows the flaps | [#62](https://github.com/135crewdog/fsg/pull/62) | 0.0.27 | The pattern with the flaps down in steps: "Good." Final near phone level at 150, power setting the glidepath: "Good." |
| Not in the plan: the F-4C takes the plain name; the NASA F-4C to `archive/f4c-nasa/`; JSBSim's C172 out of the app | [#66](https://github.com/135crewdog/fsg/pull/66) | 0.0.28 | None asked: it flies as 0.0.27 did |
| The closeout | this pull request | | None |

`npm test` in the session with native JSBSim: 717 of 717 at #58, 725 at #59, 738 at #62, and 401 at #66, with the NASA F-4C's 350 run apart (`npm run test:f4c-nasa`), all passing. Headless Chromium: at each app pull request every line passed but the two timing lines below (all 178 at #60). Every pull request's own "done" table is in its description.

## The numbers, on the owner's iPhone (Verified)

No overlay numbers were taken on the phone in this re-plan. The one phone fact on record: after a switch of airplane (a reload), 0.0.23 did not ask for motion access again. The last overlay figures are 0.0.22's, on the NASA F-4C (`docs/milestones/3.md`): 60 frames a second, 120.0 steps a second, the picture 14 ms behind.

## The numbers, headless (Supported; the native replays Verified)

### PR 2, the picker (#57)
Every line met: `sw.js` lists exactly what each listed airplane loads; one list feeds the page and the Worker; the menu with an update offered ends 358 px down against 360; the row is never live before Fly; a pick is back on the start screen in 2.15 s; a made-up saved name (`f111`) gives the first airplane; 0 console errors; it works after an offline reload.

### PR 3, the simple F-4C (#58; 38,924 lb)

| Line | Result | Later |
|---|---|---|
| Loads in both builds and native JSBSim; tyres within 1 in; weight | From its 5 files and not without any one; tyres 0.24, 0.07, 0.07 in; 38,924 lb | |
| Stall clean, 145 within 10% | 142.3 knots (held level, 142.1) | |
| Stall with gear and full flaps, 125 within 10% | 121.3 (held level, 124.0) | The same in 0.0.27 |
| Rotation: nosewheel at 150 within 10%; only wheels touch; climbing 5 s on | 148.3; airborne at 177.9 after 1,761 ft, nose 10.3 degrees; 1,584 ft/min | 0.0.27: the same liftoff; 2,190 ft/min, nose 11 degrees |
| Top speed: 750 knots low, Mach 2.2 at 40,000 ft | 765.6 knots; Mach 2.24 | |
| Phone level clean from 350 for 60 s, within 35; from 450 the nose rises within 3 s | 346.7 to 350.0; up 4.6 degrees in 3 s | 0.0.27: the same flight, to the last digit |
| Gear and flaps down: settles between 180 and 220 | 197 to 202 | Replaced in 0.0.27 (below): 147.2 to 150.6 |
| Full back at 500 knots, 8.5 g within 10%; at 250, stalled first | 8.34 g at most, 8.24 held; at 250 stalled after 2 s at 3.2 g | |
| A hard turn from 450 knots: 40 knots slower or more, still above 250 | 343.9 knots, in 9.1 s | |
| A loop needs speed | 4 g held from 450: over the top at 300 knots, 10,600 ft gained, never stalled. From 250 in MIL: a quarter back stops 52 degrees nose up; a half and full stall | |
| Power-off stalls, clean and dirty: flying again within 5 s, upright | 0.68 s and 0.71 s | Dirty 0.88 s in 0.0.27 |
| Power-on stall | 0.56 s | |
| Sloppy stall: flying again within 15 s, upright | Banked 54 degrees; 0.55 s | |
| Two-minute tape in native JSBSim | Within 0.000000007 ft | |

### PR 4, steering and the swap (#59)

| Line | Result | Later |
|---|---|---|
| On the ground, ailerons within 0.5 degree of neutral | 0.000 over 8 touchdowns, a takeoff roll and the circuit | |
| In the air the ailerons follow the tilt, and the tilt no longer moves the rudder | 0.000 off; two opposite full tilts give the same rudder to the last digit | |
| Across a liftoff, the ailerons arrive 0.25 to 0.5 s after the wheels leave, with no step | 0.333 s; the most in one step 0.224 degree | 0.0.26: 0.333 s |
| Taxi circle, full tilt, 84 ft or less | 27 ft at 6.9 knots | Unchanged |
| At 100 knots, 10 degrees of tilt for 3 s: the nose round 1 to 10 degrees, bank under 3 | 4.36 right, 4.35 left; bank 0.39 | 1.72 in 0.0.26; **1.42 in 0.0.27** |
| Hands off to liftoff, within 10 ft of the centreline | 0.26 ft | Unchanged |
| The copilot moves only the rudder; its pitch trim reads zero | Zero after each of 57,192 steps | |
| The circuit, crash override off; its tape in native JSBSim | Airborne at 178; downwind 1,501 to 1,566 ft at 249.7 to 251.1 knots; final 144.9 to 156.0; mains down 1,289 ft along, 4.3 ft off the centreline, 253 ft/min; stopped at 3,152 ft; replays on both builds | Flown and replayed again at #62 |
| Headless Chromium | On the numbers, wheels within 0.22 in, flaps 1/2; tilted right the rudder moves and the ailerons do not, standing and at 107 knots; in the air the ailerons move; airborne at 178.6; plumes lit | |

### The bank scale (#60)
Over 5,280 views, banks of 0 to 60 degrees each way, nose level and 10 up: the tick under the pointer equals the bank within 0.0000 degree (the old code was up to 35 degrees off). From straight behind nothing moved.

### Feel round 1 (#61, #62)
Their "done" tables are in `docs/milestones/3-feel-round-1.md`, every line met but one (below). In short: full tilt still rolls 93, 166 and 173 degrees a second at 250, 400 and 600 knots; one degree of tilt past the dead zone rolls 1.11 and 1.97 degrees a second at 250 and 400 knots (3.34 and 5.91 before); the test pilot's bank error is 0.44 degree wings level and 0.56 in a 45 degree turn (1.48 and 1.23 before). The phone level holds 147.2 to 150.6 knots with gear and full flaps and 196.2 to 204.0 with flaps 1/2; clean is unchanged to the last digit.

### The plain name and the archive (#66)
The NASA F-4C's seven aircraft files match by sha256 before and after the move. `npm test` 401 of 401, about 5 minutes (738 in 9 min 37 s before); the archive's run 350 of 350.

## Lines that failed, were wrong, or were replaced

In the order they happened.

- **The plan, before any work.** The independent review found fifteen lines and facts that were wrong, and all were corrected in the plan itself. One had been told to the owner: that Wings' full back tilt was safe to hold through the takeoff. It is not once airborne (flown: the table under his answers).
- **PR 2, "the picture 40 ms or less behind", in the browser.** 48 to 52 ms (#57), then 46 (#61), 48 (#62), and 41 to 48 over four runs (#66). This software-drawn browser reads 27 to 54 ms on unchanged code; the phone read 14. Not changed, and not counted as met.
- **PR 3, the two stall lines, "slowing 1 knot a second in level flight" at idle.** Cannot be flown as written: holding its height at idle the jet slows 2.8 knots a second clean and 3.7 with gear and flaps. The first push flew both stalls slowing a knot a second by the nose, descending, and treated that as met. **Codex rightly called it loosening** (#58): the level-flight result was only printed. Fixed before the merge: the line is kept on record as not met as written, and both ways that can be flown are asserted against the line's speed, a knot a second descending (142.3 and 121.3 knots) and held level within 200 ft at idle (142.1 and 124.0). The owner's word, 28 November 2026: "both ways".
- **PR 4, "no shake in level flight at 350 knots", in the browser,** on the NASA F-4C: 9 steady looks of 10, the buffet reading zero in all nine (#59, and again at #62). Timing-sensitive in this browser; it has failed on unchanged code. Not changed.
- **The owner's answer 3, "Wings' straight line", in roll.** Replaced by his word after 0.0.24: "Yes, like 0.0.22." The softer middle in roll; pitch stays straight (#61).
- **The owner's answer 1, "Flaps and trim: like Wings", and PR 3's "Gear and flaps down: it settles between 180 and 220 knots"** (met as written, 197 to 202, through 0.0.26). Replaced by his word: "Full: 150. 1/2: about 200." (#62). The test's header keeps the old line.
- **Feel round 1b, "on a 3 degree final at 150 knots with gear and full flaps, the back tilt needed is 2 degrees or less either side of phone level".** Not met as written, by 0.03 of a degree. No back tilt is needed; the 0.116% of forward stick that holds exactly 150 reads as 2.03 degrees of forward tilt, because the tilt has a 2 degree dead zone. My line asked for a stick of exactly nothing. Replaced by the owner's line: on that final the phone left level holds 150 knots within 5. Met, 149.9 (#62).
- **A correction to what the owner was told,** on full flaps put down at 250 knots with the tilt held. When he chose that trim he was told it "balloons more (about 1,000 ft against 650)": that was the height 12 s in (1,025 ft against 650 in the feel round's table). Flown to the end with the tilt left alone it zooms about 1,800 ft and stalls at about 70 knots before it settles at 150 (#62). He then flew the flaps down in steps, and the balloon does not bother him.
- **The plan's PR 5, the simple Cessna,** dropped by the owner's word: the Mustang will be the first propeller airplane (#66). None of its lines was flown.
- **Browser lines retired with the airplanes they were about** (#66): the NASA F-4C's takeoff with 20 degrees of back tilt (the F-4C's own takeoff line stands), and the twelve lines for picking the Cessna and picking the F-4C back.
- **One archive assertion less strict in form** (#66): the two settings files no longer share one list of contact names, so "the same list" became "equal lists".
- **A fault in the browser test's made-up pilot** (#66): it tapped Restart still holding the device 55 degrees forward from a dive, so the next dive was flown at "neutral". It now levels the device first; the line is unchanged.

## Departures from the plan

- **Two pull requests not in the plan:** the bank scale (#60, from the owner's report on 28 November) and the plain names with the archive (#66, his decision after 0.0.27).
- **The picker:** the pause menu was 20 px wider for "Cessna 172 (JSBSim's)" (#57), and is back to its old width in 0.0.28. It ends with one airplane, not the plan's four. The closeout's question, which airplanes stay, the owner answered: "we have a picker but only one plane to pick. That's fine."
- **PR 3:** the airplane is 34 numbers; its thrust table is written by `tools/simple-thrust.mjs` from Wings' rule and held to the tool by a test; the stalled aileron keeps a quarter of its power (at half, the sloppy stall went past 90 degrees of bank).
- **PR 4:** the swap is JSBSim's own `kinematic` on weight-on-wheels; the simple F-4C's settings drop the copilot's steering altogether.
- **Feel round 1b:** the trim speed for each flap setting is two more numbers in the airplane's file (203.3 and 153.7 knots, each set by flying), worked out in `aircraft/simple/aero.xml` and added to the stick in `aircraft/simple/controls.xml`, before the speed curve and the stops.
- **#66 changed `src/sim/game.js`,** which the plan lists as not changed: a recorded flight carries the airplane's `home` when its settings name one, so native JSBSim finds the archived F-4C (both are `f4c` inside JSBSim). Nineteen book figures are kept in two places (`tests/checkride/f4c-book.js` and the archive's sheet), held equal by a test in the archive, so `npm test` never reads the archive.
- **`CLAUDE.md`'s known facts** also changed in #59, #61 and #62, not only in PR 1 and the closeout.
- **#32 and #44:** #44 closed with #57. #32 was brought up to date at this closeout (below).

## Reported for feel

- **Beside Wings and the NASA F-4C** (#58): g for one more degree of tilt 0.05, 0.10, 0.20, 0.15 and 0.22 at 180, 250, 350, 450 and 550 knots (Wings 0.06, 0.19, 0.29, 0.19, 0.23); sustained 6.2 g at 450 knots low (Wings 6.9; CR-2144 implies 4.8); MIL top speed 615 knots; 300 to 600 knots in 20.7 s; idle from 400 to 250 knots in 70 s, 22 s with the boards; the stall held at 142 knots, nose 21 to 16 degrees up, sinking 2,100 ft/min (Wings 1,360).
- **Takeoff with full back tilt simply held** (#58): airborne at 178 knots, nose 10 degrees; 30 degrees 2 s later; 56 degrees and stalled after 5 s.
- **Steering** (#59, #61): in 0.0.24 about two and a half times quicker than the NASA F-4C's (10 degrees of tilt for 3 s from 10 knots swings the nose 50 degrees), softer in the middle from 0.0.26 (19.8 degrees). A tilt held to keep the wings level at touchdown steers: full tilt at 150 knots swings the nose 12 degrees in 5 s.
- **The roll** (#61): a 45 degrees a second roll at 400 knots takes 16.2 degrees of tilt (9.0 before); it rolls on 4.1 degrees after letting go from 10 (10 before); a 30 degree bank still eases out to about 25 in 10 s.
- **The flaps** (#62): after liftoff on 1/2 flaps the nose rises above about 200 knots (36 degrees up 13 s on, the phone let go level); holding 200 knots with full flaps takes 10.7 degrees of forward tilt; a go-around with the tilt held, flaps Full to 1/2, has the nose 22 degrees up and 280 ft higher 12 s later.
- **The owner, on the roll in 0.0.27:** "The roll was not super brisk. *However,* I think that might be okay. Think about it next to the future planned F-35. I need the F-35 to obviously outperform the F-4." Left as it is. His rule from it: an airplane is tuned to its headline numbers, and relative to the other aircraft in the game.

## What the work found out

- **Native JSBSim loads a shared physics file and a shared control run** from beside the airplane's folder (Verified, #58, #59). With the shared physics file missing it dies rather than failing the load (Supported). Both were added to `CLAUDE.md`.
- **The first speed curve had a hole** between about 105 and 147 knots, where full back tilt gave almost no tail. Found in the throwaway runs and fixed before any line was flown (#58).
- **At idle the F-4C slows 2.8 knots a second clean and 3.7 dirty, holding its height** (Supported, #58), so a stall line must say level or a knot a second, not both.
- **The tilt's dead zone makes "within 2 degrees of level" mean "no stick at all"** (Supported, #62).
- **The bank scale's fault was perspective:** the arc and the pointer were turned by two different projections, which agree only from straight behind (Supported, #60). Wings has the same code; FSG does not change Wings.
- **The roll's twitch was the stick's middle, not the airplane:** the simple F-4C rolls within about 15% of Wings, and the copilot's feet, adverse yaw, pulling and speed bleed were ruled out by numbers. The phone's own geometry links pull to roll for a hand that leans it, less for one that turns it like a wheel, as the owner holds it (Supported, `3-feel-round-1.md`).
- **A trim that follows the flaps lightens the nosewheel on the roll:** the 100-knot steering line fell from 4.36 to 1.42 degrees against its floor of 1 (Supported, #62).
- **The test browser cannot settle two timing lines** (the picture lag; no shake at 350 knots). Only the phone can.
- **Codex caught one loosened line** (#58). It was put right, not argued away.

The facts that will matter again are added to `CLAUDE.md`'s known facts by this closeout.

## Open at the close, for milestone 4's plan

- **The pause menu:** the Airplane row and milestone 4's random-runway switch cannot both fit 348 points (#57). The picker moves or goes when the runway switch comes.
- **`c172p`** stays a headless test aircraft until a Mustang flies. Then it, and the copilot's ground hold that only it still uses (`steer.hold` in `src/sim/aircraft/c172p.js`), can go. My recommendation; the owner has not ruled.
- **The archive's tests are no longer run on every push** (#66). Later changes to `src/sim/` may break them unseen; commit `bdf950a` is the known-good one. A tag there was suggested to the owner, since tag pushes are refused from cloud sessions; it is his to make on GitHub.
- **The 100-knot steering line** stands at 1.42 degrees against its floor of 1 (#62). The next change that takes weight off the nosewheel may break it.
- **A bank that eases out** (about half a degree a second) **and the flap balloon** were flown and accepted by the owner in 0.0.27, not built: "bank stays" and flaps that will not come down above about 230 knots remain proposals.
- **Not flown:** a lighter stick when slow (Wings' extra bite); whether Wings itself feels the same in roll to him.
- **The Mustang is next,** a taildragger and the first propeller airplane. Its model is the owner's to build ("I'll work on the Mustang").
- **#63,** the afterburner flame appears at once, where Wings fades it in over about 0.6 s. The likely fix is in the aircraft file, with the thrust, so it touches how the jet flies.
- **#64,** a blue band sometimes fills the bottom of the screen until a rotation, in the home-screen app. Not reproduced.
- **#65,** famous liveries for the fleet: an idea, not built until he picks it, and painted in Blender, not by Claude Code.
- **#42,** a rudder slider for the pilot: open, the owner's call.
- **#33,** the fleet: its list (with a CL-415) is older than the owner's fleet of 28 November (in `CLAUDE.md`, with the B-26B). The picker lists the fleet as airplanes arrive.
- **#30,** a script to show when FSG's copies of Wings fall behind: open.
- **#29,** a trim that follows the speed: open. The trim that follows the flaps is not it.
- **#32,** what to bring over from Wings: at this closeout its milestone 3 boxes were ticked (the owner's model #43; the Boards button and the afterburner band #50; the plumes #51; the app icon, in FSG since 0.0.9), and its "Not copied" note now says that Wings' card and rules are the reference for the numbers of FSG's own airplanes. Its Hawaii items are milestone 4's list.
