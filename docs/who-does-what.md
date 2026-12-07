# Who does what

For each airplane in the app: who flies each job. The pilot, the copilot, the airplane's own FCS, its aerodynamic design, or nobody, because the game leaves it out. New in milestone 4.5 (`docs/milestones/4.5.md`, pull request 2; issue #79). **A pull request that changes who does what changes this table.** A test (`tests/who-does-what.test.js`) fails if an airplane in the app's list has no table here, and holds the F-4C's numbers to its files.

## The five words

- **Pilot:** the player. The tilt, the throttle slider, the buttons and the pause screen's switches.
- **Copilot:** the help the game gives because the pilot has only a tilting phone and no pedals (`src/sim/assists.js`). It keeps the rudder coordinated in the air. It makes no pitch or roll inputs and does no trimming.
- **FCS:** the airplane's own control run and systems, in its files: from the stick to the surfaces, its rigging, its engines' controls. Not the copilot.
- **Aerodynamic design:** the airframe as it is, with nothing acting on it: what the air does to it.
- **Simplified:** what the game leaves out, or rules.

Each cell that states a number names the file it was read from:

| Short name | File |
|---|---|
| f4c.xml | `aircraft/f4c/f4c.xml`: the F-4C's numbers and its own systems |
| J79.xml | `aircraft/f4c/Engines/J79.xml`: its engine |
| controls.xml | `aircraft/simple/controls.xml`: the control run every simple airplane shares |
| aero.xml | `aircraft/simple/aero.xml`: the physics every simple airplane shares |
| f4c.js | `src/sim/aircraft/f4c.js`: the game's settings for the F-4C |
| assists.js | `src/sim/assists.js`: the copilot |
| tilt.js | `src/input/tilt.js`: the phone's tilt to the stick |
| pilot.js | `src/input/pilot.js`: the stick as it is sent, and the buttons |

## F-4C Phantom II

As it flies today. The fleet's template: a new airplane copies this table and changes only what differs.

| Job | Pilot | Copilot | FCS | Aerodynamic design | Simplified |
|---|---|---|---|---|---|
| Pitch | Tilt, a straight line; a 2° dead zone, full at 25° (tilt.js, f4c.js) | Nothing | One curve against speed (controls.xml): full back is all 21° of stabilator below corner speed and only what holds 8.5 g above it; full forward 9°, or what holds -3 g when fast (f4c.xml). The trim moves the tilt's middle, never its ends: full back and full forward are the same whatever the trim in afterburner (controls.xml) | The nose comes back to its trim angle; two kinds of damping (aero.xml) | No feel system, bobweight or dampers |
| Roll | Tilt, through the softer middle: half tilt sends a quarter (pilot.js); a 1.5° dead zone, full at 30° (tilt.js) | Nothing | Ailerons 30° each way (f4c.xml); full tilt rolls it 180° a second at 400 knots, and faster the ailerons move less so the rate holds (controls.xml, f4c.xml); neutral on the ground (controls.xml) | Roll damping; a stalled wing keeps a quarter of its ailerons; a slip rolls it away from the slip (f4c.xml) | An ordinary pair of ailerons: the spoilers are in the picture only. One wing, so no wing drops by itself and nothing spins (#92) |
| Yaw in the air | Nothing | Rudder against the sideslip and where it will be a second on; in from 20 to 40 knots (assists.js) | The rudder goes where it is asked, 30° each way (f4c.xml) | The fin's stiffness and damping; adverse yaw; full rudder holds 6° of slip (f4c.xml) | No pedals; a slip adds drag in proportion to it and takes lift by its cosine squared (aero.xml, f4c.xml) |
| Trim speed | The lean of the phone | Nothing: holds the pitch trim at zero (f4c.js) | Rigging: phone level holds 350 knots clean; 450 in full afterburner, moving as the afterburner lights and goes out, about 0.6 s (f4c.xml, controls.xml). FSG's own: no real F-4 has it | As pitch | No trim control |
| Flaps | Flaps Up and Flaps Dn: Up, 1/2, Full; every flight starts at 1/2 (pilot.js, f4c.js) | Nothing | Rigging: the trim follows the flaps as they travel, 203 knots at 1/2 and 154 at Full, whatever the afterburner; 8 s down, 6 s up (f4c.xml) | More lift: stall 145 knots clean, 125 with gear and full flaps; and drag (f4c.xml) | Flaps lift without pitching; the 250-knot limit is reported, not enforced (f4c.js) |
| Steering on the ground | Tilt | Nothing | The rudder at full travel, and the nosewheel, up to 70°, fading with speed: half at 28 knots; the swap with the air takes a third of a second (controls.xml, f4c.xml) | JSBSim's own gear | The tilt is the pedals; the ailerons are neutral |
| Brakes | One toggle, both wheels; on at the start | Nothing | None | JSBSim's own | No toe brakes |
| Stall and g | Full back tilt asks for it | Nothing | Below corner speed (423 knots), full back holds 1.2 times the stall angle (f4c.xml, aero.xml) | Lift straight to 21.7°, then a mush; flies again when let go (aero.xml, f4c.xml) | Limits reported, never enforced: 8.5 g, 750 knots (f4c.js); the buffet is a camera shake |
| Thrust | The slider; MIL at 80%, afterburner above (f4c.xml) | Nothing | The afterburner lights once the engine turns at 97%, then comes in and goes out over about 0.6 s (f4c.xml) | One thrust vector for each engine, along the nose at the centre of gravity's height, thinning with speed and height (J79.xml, f4c.xml) | Fuel never burns; no torque, P-factor or slipstream |
| Gear, boards | Buttons | Nothing | Gear 4 s, boards 1.5 s (f4c.xml) | Drag; the boards pitch the nose down a little (f4c.xml) | No limit speeds enforced |
| The day and the ground | The crash override switch | Nothing | — | — | Standard day, no wind; only a hard impact ends a flight; any water does |

**Decided, not yet built** (`docs/milestones/4.5.md`): each build pull request moves its line into the cells above.

- **Yaw in the air (pull requests 6 to 8):** Pilot "a slider: asks for a slip, up to what full rudder holds". Copilot "holds the slip the pilot asks for; centred, coordinated". Both are built and flown headless (pull request 6, `tests/f4c-rudder.test.js`) and move into the cells when the slider is in the app. The Simplified cell moved with pull request 6, because the F-4C's file is the app's: a slip adds drag and takes a little lift from then on.
- **Steering on the ground (pull request 8):** Pilot "the slider". FCS "from the slider". Roll, FCS: "ailerons follow the tilt on the ground too".
- **Roll, Simplified:** "nothing spins" stays, with #92.

## Test airplanes

JSBSim's bundled `c172x`, `c172p` and `f16` are flown headless only and are not in the app, so they get no table. Each flies JSBSim's own files as they ship. On the Cessnas the copilot sets JSBSim's pitch and roll trim once for 100 knots and holds the rudder against the sideslip, and on the ground it steers too (`src/sim/aircraft/c172x.js`, `c172p.js`); on the F-16 its own flight computer coordinates the rudder, and the copilot sets its pitch trim once for 350 knots and passes the tilt to the nosewheel on the ground (`src/sim/aircraft/f16.js`). The NASA F-4C is set aside (`archive/f4c-nasa/`) and gets none.

## Template

For the next airplane: copy this, name it as the app's list names it (`src/sim/aircraft/list.js`), and start from the F-4C's cells.

| Job | Pilot | Copilot | FCS | Aerodynamic design | Simplified |
|---|---|---|---|---|---|
| Pitch | | | | | |
| Roll | | | | | |
| Yaw in the air | | | | | |
| Trim speed | | | | | |
| Flaps | | | | | |
| Steering on the ground | | | | | |
| Brakes | | | | | |
| Stall and g | | | | | |
| Thrust | | | | | |
| Gear, boards | | | | | |
| The day and the ground | | | | | |
