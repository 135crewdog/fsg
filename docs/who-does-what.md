# Who does what

For each airplane in the app: who flies each job. The pilot, the copilot, the airplane's own FCS, its aerodynamic design, or nobody, because the game leaves it out. New in milestone 4.5 (`docs/milestones/4.5.md`, pull request 2; issue #79). **A pull request that changes who does what changes this table.** A test (`tests/who-does-what.test.js`) fails if an airplane in the app's list has no table here, and holds the F-4C's numbers to its files.

## Any airplane: the fleet's guide

The owner's design guidance for every airplane, now and to come (the owner, 9 December 2026, from his spreadsheet's "Any Airplane" tab). FSG is JSBSim for a phone, not an F-4C sim: the F-4C was the first airplane of the fleet. Everything in the first five columns is the same for every airplane. What makes one airplane different from another is its own file, the last column: its numbers, in `aircraft/<name>/`. The rules that turn those numbers into flying (the surfaces moving less with speed, the trim following the flaps) are written once, in `aircraft/simple/`, for the whole fleet.

**Two kinds of airplane, and only two:** analog and fly-by-wire. They do not mix. The P-51D, B-26B, F-4C and KC-135R are analog; the F-35A is fly-by-wire. An analog airplane has a copilot and no FCS; a fly-by-wire airplane has an FCS and no copilot. **The copilot** makes the inputs the pilot has no way to make on a phone. **Every fly-by-wire airplane's FCS works the same way:** tilt asks for g and for a roll rate, and the phone level holds 1 g.

**Simple Trim and Advanced Trim** are the two trims, both the copilot's. Advanced Trim is the copilot's own trimming plus the Trim button, where the pilot and the copilot meet. Its switch is off by default. (Until the milestone 4.5 closeout renames it, the app calls Advanced Trim "Copilot's trim".)

| Job | Pilot | Copilot (analog airplanes only) | FCS (fly-by-wire airplanes only) | Simplified | The airplane's own file |
|---|---|---|---|---|---|
| Pitch | Tilt the phone fore and aft. A straight line: half tilt sends half | Nothing (but holding the pitch surfaces while Trim is held: see Trim) | Tilt asks for g. Full back is the g limit above corner speed and the most angle of attack the FCS allows below it; full forward is the push limit. The FCS moves the pitch surfaces to give what is asked | Stabilators, elevons and canards fly as a plain elevator in JSBSim; the 3D model still shows them as they are | How far the surfaces move, how quickly the nose answers and how it settles |
| Roll | Tilt the phone left and right, through the softer middle: half tilt sends a quarter, full tilt sends all | Nothing | Tilt asks for a roll rate; the phone level holds the bank. The FCS moves the roll surfaces to give it | Spoilers and mixed or split ailerons fly as a plain pair of ailerons in JSBSim; the 3D model still shows them as they are | Its roll rate and aileron travel |
| Yaw | Rudder slider, bottom right, measured from where the thumb lands, centred the moment it lifts. It asks for a slip, up to what full rudder holds | Keeps the airplane coordinated while the slider is centred. With the slider moved, holds the amount of slip the pilot asks for (not the amount of rudder) | Keeps the airplane coordinated while the slider is centred. With the slider moved, holds the slip asked for | A slider stands in for pedals. A slip adds drag and costs a little lift | How much slip full rudder holds; adverse yaw; how strongly a slip rolls it |
| Trim | Simple Trim: nothing. Advanced Trim: the Trim button resets the phone's zero tilt. Tap it, and the angle the phone is at right now becomes zero tilt; the airplane keeps doing what it was doing. Hold it, and the pitch surfaces stay where they are while you move the phone to a new angle; let go, and that angle becomes zero tilt | Simple Trim: trims for the configuration. Each airplane has a trim speed for each flap setting and one for any afterburner, and the trim moves as the flaps and the afterburner move. Phone level holds it; faster, the nose rises. (F-4C: 350 knots clean, 450 with any afterburner, 203 at 1/2 flaps, 154 at Full.) Advanced Trim: the configuration sets no trim. Every flight starts in takeoff trim (where Simple Trim has it at the takeoff flaps), and gets it again below 40 knots on the wheels. In the air, once the tilt and the throttle have been still for 1.5 s, within 35° of bank, between 0.85 and 1.25 g, with the tilt held to one side of level, he takes off the tilt that is holding the airplane, a quarter of what is left each second, to the speed being flown and never past it. He never trims nose-up slower than the airplane's approach speed for its flaps, nor while it is slower; nose-down he always may. He does not trim while manoeuvring. While Trim is held he holds the pitch surfaces where they are, in the air, at any bank, g or speed. On the ground the button does nothing | Nothing: the FCS holds 1 g with the phone level, at any speed. There is no trim speed, so no Simple or Advanced Trim and no Trim button | No trim wheel or switch. Full back and full forward tilt are the same whatever the trim. The Advanced Trim switch takes hold at Fly and at every Restart | Its trim speeds and its approach speeds |
| Flaps | Buttons to put the flaps down or bring them up; a rocker if the airplane has more than one setting | Nothing | Nothing | Flap limit speeds are reported, not enforced | Its flap settings, travel time, lift, drag and any pitch change |
| Steering on the ground | Rudder slider: the rudder and the nosewheel or tailwheel, blended by speed. The tilt is the ailerons on the ground too, and steers nothing | Nothing | Rudder slider: the nosewheel or tailwheel, and the slip asked for | One control for the rudder and the nosewheel or tailwheel, mixed by speed | How far the wheel steers and how fast that fades |
| Brakes | One button, on or off, both wheels. On at the start | Nothing | Nothing | No toe brakes. The brakes are set so the airplane stops without skidding, ground looping or nosing over onto its prop | How hard its brakes hold |
| Thrust | Throttle slider up and down for more or less thrust | Nothing | Nothing | No P-factor, engine torque, gyroscopic effect or propeller slipstream. No fuel burn | Its engines, their thrust and options (an afterburner, for example) |
| Gear and boards | Buttons to put them out or bring them in. A button shows only if the airplane has the thing | Nothing | Nothing | No limit speeds enforced | Travel times, drag and any pitch change |
| Environment | Nothing | Nothing | Nothing | No wind, rising air or turbulence. Still air and a standard day only | Nothing |
| Stall and g | Full back tilt asks for it | Nothing | The FCS will not let the airplane stall or over-g | Analog: full back tilt stalls it below corner speed and pulls the g limit above it (corner speed is where the two meet). Limits are reported, never enforced. One wing is modelled, so no wing drops by itself and nothing spins | Its stall speeds, g limit and how its stall breaks |
| Crash | The crash override switch, on by default | Nothing | Nothing | Only a hard impact ends a flight: the airplane closing with the ground faster than 1,575 ft/min at a touch. On the level that is its sink rate; into a hillside, most of its speed. Scrapes and wingtip touches survive. Any touch of the sea or a lake ends a flight. With the crash override on nothing ends a flight, and the sea holds the airplane like a runway | Where its wheels are (where the 3D model has them) and its nose, belly, tail and wingtip contact points |
| Every control | Nothing | The copilot makes the inputs the pilot has no way to make on a phone | Nothing | Tilt cannot push back the way a stick does, so on an analog airplane the surfaces move less the faster it goes | Nothing |

**Not built yet.** Where the app today differs from this guide (Reasoned until built and tested):
- **Flaps that pitch.** The shared physics makes every airplane's flaps lift without pitching (`aircraft/simple/aero.xml`, Wings' rule). Under this guide any pitch change is the airplane's own number. To be planned with the P-51D (milestone 5).
- **Brakes that cannot skid, ground loop or nose over.** Not tested on the F-4C; built and tested with the P-51D.
- **The name Advanced Trim** on the switch and in `CLAUDE.md`: at the milestone 4.5 closeout.
- **Fly-by-wire:** no fly-by-wire airplane is in the fleet yet. Its column is the design the F-35A is built to.
- **The F-4C's table below** still has the "Aerodynamic design" column and calls the configuration trim the rigging; under this guide those cells are its own file's and the copilot's. It is fitted to the guide at the milestone 4.5 closeout.

## The five words

- **Pilot:** the player. The tilt, the throttle slider, the buttons and the pause screen's switches; with Copilot's Trim on, the Trim button.
- **Copilot:** the help the game gives because the pilot has only a tilting phone and no pedals (`src/sim/assists.js`). It keeps the rudder coordinated in the air. With Copilot's Trim on (the pause screen's switch, off unless the pilot turns it on) it also trims: it takes off the tilt the pilot holds steady, and holds the stabilator while the Trim button is held. It makes no roll inputs, and no pitch input but its trim.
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
| trim.js | `src/ui/trim.js`: the Trim button |

## F-4C Phantom II

As it flies today. The fleet's template: a new airplane copies this table and changes only what differs.

| Job | Pilot | Copilot | FCS | Aerodynamic design | Simplified |
|---|---|---|---|---|---|
| Pitch | Tilt, a straight line; a 2° dead zone, full at 25° (tilt.js, f4c.js) | With Copilot's Trim on, holds the stabilator where it is while the Trim button is held, in the air: at any bank, g and speed (assists.js) | One curve against speed (controls.xml): full back is all 21° of stabilator below corner speed and only what holds 8.5 g above it; full forward 9°, or what holds -3 g when fast (f4c.xml). The trim moves the tilt's middle, never its ends: full back and full forward are the same whatever the trim, the flaps', the afterburner's or the copilot's (controls.xml) | The nose comes back to its trim angle; two kinds of damping (aero.xml) | No feel system, bobweight or dampers |
| Roll | Tilt, through the softer middle: half tilt sends a quarter (pilot.js); a 1.5° dead zone, full at 30° (tilt.js) | Nothing | Ailerons 30° each way (f4c.xml); full tilt rolls it 180° a second at 400 knots, and faster the ailerons move less so the rate holds (controls.xml, f4c.xml); the ailerons follow the tilt on the ground too (controls.xml) | Roll damping; a stalled wing keeps a quarter of its ailerons; a slip rolls it away from the slip (f4c.xml) | An ordinary pair of ailerons: the spoilers are in the picture only. One wing, so no wing drops by itself and nothing spins (#92) |
| Yaw in the air | The rudder slider, bottom right: asks for a slip, up to what full rudder holds; full 50 points either way from where the thumb lands, through the softer middle; centred when lifted (rudder.js, pilot.js) | Holds the slip the pilot asks for; centred, coordinated: rudder against the sideslip and where it will be a second on; in from 20 to 40 knots (assists.js, f4c.js) | The rudder goes where it is asked, 30° each way (f4c.xml) | The fin's stiffness and damping; adverse yaw; full rudder holds 6° of slip (f4c.xml) | A slider for pedals; a slip adds drag in proportion to it and takes lift by its cosine squared (aero.xml, f4c.xml) |
| Trim speed | The lean of the phone; with Copilot's Trim on, the Trim button, in the air, whatever the airplane is doing: held, bring the phone to where level should be, let go, and that angle is level (trim.js, tilt.js) | Simple Trim (the switch off): nothing, holds the pitch trim at zero (f4c.js). Copilot's Trim (on): with the pitch and the throttle still for 1.5 s, in the air, within 35° of bank and between 0.85 and 1.25 g over that time as a whole, takes off the tilt that is holding the airplane, a quarter of what is left each second, to the speed being flown and never past it; never nose-up slower than 175 knots clean, 155 at 1/2 flaps or 150 at Full. Those limits are his own trimming's: the Trim button has none (assists.js, f4c.xml) | Simple Trim's rigging: phone level holds 350 knots clean; 450 with any afterburner, going all of the way as the afterburner lights and goes out, about 0.6 s; with the flaps' trim speeds (f4c.xml, controls.xml). FSG's own: no real F-4 has it. Under Copilot's Trim none of it: takeoff trim, where Simple Trim has it at 1/2 flaps, set at the start and below 40 knots on the wheels (f4c.xml) | As pitch | No trim wheel or switch; the switch between the two trims takes hold at the next flight |
| Flaps | A rocker, a chevron up and a chevron down with the setting between them: Up, 1/2, Full; every flight starts at 1/2 (pilot.js, f4c.js) | Nothing | Rigging, under Simple Trim only: the trim follows the flaps as they travel, 203 knots at 1/2 and 154 at Full, whatever the afterburner; 8 s down, 6 s up (f4c.xml) | More lift: stall 145 knots clean, 125 with gear and full flaps; and drag (f4c.xml) | Flaps lift without pitching; the 250-knot limit is reported, not enforced (f4c.js) |
| Steering on the ground | The rudder slider; the tilt steers nothing, and holds the wings level (controls.xml) | Nothing | From the slider: the rudder at full travel, and the nosewheel, up to 70°, fading with speed: half at 28 knots; the copilot's rudder comes in over a third of a second as the wheels leave (controls.xml, f4c.xml) | JSBSim's own gear | A slider for pedals; one slider for the rudder and the nosewheel |
| Brakes | One toggle, both wheels; on at the start | Nothing | None | JSBSim's own | No toe brakes |
| Stall and g | Full back tilt asks for it | Nothing | Below corner speed (423 knots), full back holds 1.2 times the stall angle (f4c.xml, aero.xml) | Lift straight to 21.7°, then a mush; flies again when let go (aero.xml, f4c.xml) | Limits reported, never enforced: 8.5 g, 750 knots (f4c.js); the buffet is a camera shake |
| Thrust | The slider; MIL at 80%, afterburner above (f4c.xml) | Nothing | The afterburner lights once the engine turns at 97%, then comes in and goes out over about 0.6 s (f4c.xml) | One thrust vector for each engine, along the nose at the centre of gravity's height, thinning with speed and height (J79.xml, f4c.xml) | Fuel never burns; no torque, P-factor or slipstream |
| Gear, boards | Buttons | Nothing | Gear 4 s, boards 1.5 s (f4c.xml) | Drag; the boards pitch the nose down a little (f4c.xml) | No limit speeds enforced |
| The day and the ground | The crash override switch; the Copilot's Trim switch | Nothing | — | — | Standard day, no wind; only a hard impact ends a flight; any water does |

Simple Trim and Copilot's Trim (the owner, 8 December 2026; `docs/milestones/4.5.md`, section 6; #103) are both in the cells above, built in 0.0.43 and 0.0.44; since 0.0.46 the Trim button works at any bank, g and speed in the air (the owner, 8 December 2026, after flying 0.0.45); since 0.0.47 the copilot waits 1.5 s, not 3, and the button is faded on the ground (the owner, 9 December 2026); since 0.0.48 he judges that wait as a whole, so a hand that is not perfectly still no longer stops him, and full forward tilt is the forward stop whatever the trim (the owner, 9 December 2026: "Full deflection of any tilt should give the whole response"). The owner picks which the app keeps at the milestone's closeout. "Nothing spins" stays, with #92.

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
