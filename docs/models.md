<!-- After 135crewdog/wings, docs/models.md, commit 6d689b7. Changed for FSG in milestone 2 (docs/milestones/2.md):
     fixed gear, the propeller, a hinge's parent, the wheels checked against the aircraft file, a borrowed
     stand-in's budget, and the stand-in Cessna. In milestone 3 (docs/milestones/3.md, pull request 4) Wings'
     speedbrake and engine-exit rules came back, written for a JSBSim aircraft file where Wings has its card,
     with the owner's F-4C. In milestone 5 (docs/milestones/5.md, pull request 6): a taildragger's wheels, a
     propeller's size, and the stand-in P-51D (the owner's own since milestone 9). In milestone 6 (docs/milestones/6.md, pull request 2): the airframe's
     name, a hinge's rotation, spoilers that are the speedbrakes too, a fan engine's exit, a truck's tyres, and the
     owner's KC-135R. In milestone 7 (docs/milestones/7.md, pull request 2): two propellers, a disc's own material,
     and the owner's B-26B. In milestone 8 (docs/milestones/8.md, pull request 2): surfaces that are flap and aileron in
     one, a nozzle with teeth, and the stand-in F-35A. In milestone 9 (docs/milestones/9.md, pull request 6), three
     rules the owner accepted for his own F-35A, which took the stand-in's place: speedbrakes with no panels, tails
     that also move in a roll, and leading-edge flaps on a motion of their own. In milestone 10 (docs/milestones/10.md,
     pull request 3), for the owner's SPAD XIII: an airplane with no flaps, see-through glass, wheels that roll, a
     left-handed propeller, a tailskid, and two checks that are shares of the airplane's length. -->
# What the app needs from a 3D model

This is the handoff between a model chat and the app: what an airplane's model must be.

A model chat builds an airplane in Blender to these rules and exports one `.glb`. The app can then show it and move its parts without any code written for that airplane, and it stands on its wheels where JSBSim stands it. `tests/model.test.js` checks a model against this page.

Claude Code writes this page and keeps it current. If a rule here is impractical in Blender, say so in the model chat and the owner brings it back; don't work around it.

## Size and which way is which

- **Real size, in metres.** An F-4C is 17.7 m long with a span of 11.7 m. The test allows 2% either way. Where the published length leaves out something the model has (the B-26B's gun barrels), its row in `tests/model.test.js` holds the airframe to it and reports the whole.
- **Axes in the exported file:** nose along −Z, right wing along +X, up along +Y. In Blender, which has Z up, that means the nose points along +Y and the right wing along +X; the glTF exporter's "+Y Up" option (on by default) does the rest.
- **The origin is the centre of gravity:** the one JSBSim flies the airplane about, as loaded, read back from a run (it is not the empty airplane's, which is the one written in an aircraft file). JSBSim turns and pitches the airplane around this point, so a wrong origin makes it look as if it pivots about its nose or tail.
- Apply scale to every object before animating anything (Ctrl-A, "Scale"), so the file carries no hidden scaling, and rotation to every part that does not move. A hinged part may keep its rotation, turned so that its own axis lies along its hinge: that is what lets one channel turn it (the KC-135R's). Not "All Transforms" and not "Location": those move each object's origin to the middle of the scene, which throws away the hinges below.
- **The fuselage is a part named exactly `airframe`.** `tests/model.test.js` finds the centreline by it.

## The parts that move

Every moving part is its own object, with its origin on its hinge line, so it rotates where the real one does. It may have a parent that only places it.

The app does not know any airplane's hinges or angles. It only knows **five named motions**, which every model must have. Two exceptions: an airplane with fixed gear has no `gear` motion, and one with no flaps, as the SPAD XIII, has no `flaps` motion. `tests/model.test.js` holds the motions a model has to the ones its airplane's settings drive (`surfaces` in `src/sim/aircraft/`), no more and no fewer. (An airplane may have others the rules below name: `speedbrake`, a spoiler motion for each wing, `leflap`.) Each is an animation (a Blender action, exported as a glTF animation) of **exactly one second**, and the app sets the time to say where the part is. The time is the position:

| Name | 0 s | 0.5 s | 1 s |
|---|---|---|---|
| `gear` | up, doors closed | part way | down and locked |
| `flaps` | up | part way | fully down |
| `elevator` | full forward stick: trailing edge down | neutral | full back stick: trailing edge up |
| `aileron` | full left stick: the airplane rolls left | neutral | full right stick: it rolls right |
| `rudder` | full left: trailing edge left | neutral | full right |

Rules for the motions:

- **Names are exact,** lower case, as in the table.
- **`aileron` moves whatever rolls the airplane, the way the real one does.** On most airplanes that is two ailerons, one up and one down. The F-4 is different: its ailerons only go down, and a spoiler on top of the other wing comes up. For a left roll the right aileron goes down and the left spoiler rises, while the left aileron stays put; a right roll is the mirror image; at neutral everything is flush.
- **One motion may move many parts.** `gear` moves all three legs and every door. `flaps` moves every flap panel, leading and trailing edge. `aileron` moves both ailerons, and the spoilers too if the airplane rolls with them, as the F-4 does.
- **A part belongs to one motion only.** The app runs all five at once, so two motions moving the same part would fight.
- **A surface that is flap and aileron in one,** as the F-35's flaperons are, is two parts, so that each has one motion: a parent in `flaps`, with no mesh in a borrowed stand-in, that droops it, and its child in `aileron`, which has the skin and rolls the airplane from wherever the droop has put it.
- **Frame rate:** set the scene to 24 frames per second and key frames 0, 12 and 24. Use linear interpolation between keys, so half way in time is half way in travel. The exporter may write a key for every frame; that is fine. But Blender's sometimes repeats a key, about one export in four, so that a part stands still for one step and goes twice as far in the next: read the file back against the action and export again until they match (#212 has the script). `tests/model.test.js` fails a file with a stale key.
- **The file's own resting pose doesn't matter.** The app sets all five motions before it draws anything, and the tools and tests pose the model the same way: gear down, flaps up, controls at 0.5 s.
- **Deflections are the real airplane's.** Check them against the references; for the F-4C they are about: stabilator 21° trailing edge up to 9° down; ailerons 30° down, with the spoiler on the other wing up 45°; rudder 30° each way; trailing-edge flaps 60° and leading-edge flaps 30°; speedbrakes 60°.
- The gear should take its whole second: doors opening first, legs swinging down after.
- **A model may carry other motions.** The app leaves any it doesn't know at 0 s, so 0 s must be the closed, flush position. No spinning wheels (the app rolls those itself, below), no pilots' heads that move: a pilot sitting still is a fixed part.
- **Spoilers that are the speedbrakes too,** as the KC-135's are: each wing's spoilers rise to roll the airplane, and both wings' rise together to slow it. A part belongs to one motion only, so such an airplane has no `speedbrake` motion and its spoilers are not in `aileron`: each wing's are a motion of their own, `spoiler_left` and `spoiler_right`, 0 s flush and 1 s fully up. `aileron` moves only the ailerons. The aircraft file's control run gives each wing's spoiler position, mixing the roll and the speedbrake as the real airplane does, and the airplane's settings drive each motion from it (`surfaces` in `src/sim/aircraft/`). The speedbrakes' drag acts where both wings' spoilers are, fully up: `models/measure.mjs` measures their middle as it does a `speedbrake` motion's.
- **Leading-edge flaps on a motion of their own, `leflap`,** for an airplane whose leading-edge flaps do not go with its trailing-edge ones, as the F-35's follow its angle of attack and not its gear (the owner, 31 December 2026): 0 s up and flush, 1 s fully down, and they are then not in `flaps`. The airplane's settings say what drives it (`surfaces`).
- **Tails that also move in a roll,** as the F-35's do, the two moving apart: each tail has a parent in `aileron` that turns it about the tail's own axis, and the tail itself pitches from there in `elevator`, so each part still has one motion. Picture only: the roll the airplane flies is its file's.
- **Speedbrakes with no panels:** an airplane that slows with its control surfaces, as the F-35 does, has a `speedbrake` motion that moves those, each through a parent of its own: the F-35A's rudders toe in. Nothing then hangs into the airflow, and the rule below that the open panels hang well below where they sit shut is not asked of it.
- **`speedbrake`,** if the airplane has them: 0 s closed and flush, 1 s fully open, every panel it moves opening into the airflow, one each side. The app opens them with the speedbrake button. Their drag is JSBSim's, from the airplane's aircraft file, and acts where the model has the panels: the middle of the open panels, on the centreline, is measured from the model (`models/measure.mjs`) and the aircraft file's speedbrake point is written there. `tests/model.test.js` holds the two together, within an inch.

## The engines' exits

A jet's exits need nothing named: Claude Code measures the middle and the opening of each one from the model (`models/measure.mjs` finds them by their shape). Fore and aft and sideways, the aircraft file's thrust points are written there, and `tests/model.test.js` holds the two together, within an inch. The afterburner plumes start there too: the aircraft's settings carry the same measure (`plumes` in `src/sim/aircraft/`), and `tests/plume.test.js` holds each plume to its exit within an inch. In height the thrust line is the real airplane's, from its data, and the test reports how far that is from the model's exits.

An exit must be a round rim, open at the back, with nothing of the airframe inside the opening for the first metre behind it, or the flame would come out through the skin.

A lip cut into teeth, as the F-35's is, counts as round: its exit is at the teeth's tips.

**A fan engine** (a turbofan, the KC-135R's CFM56) is not an open pipe: its fan stream leaves through a ring round its core, whose cowl and plug run on behind the fan nozzle. Its exit is the fan nozzle: a round rim at least 30 cm in radius, with the core inside it and nothing else in its stream for the metre behind it. Build the nacelle as the real one is, a fan nozzle round a core cowl and plug; nothing is named for it, and a nozzle drawn with as few as ten sides is found. Fore and aft and sideways, the aircraft file's thrust points are written at the middle of the fan nozzle's rearmost edge. A fan engine has no plume.

## The propeller

An airplane with a propeller has a part named exactly `propeller`, its origin on the hub. The app turns it about its own Z axis, which must lie along the thrust line and point aft, at the engine's speed.

It holds two parts. `propeller_blades` is the solid blades and spinner, drawn while the propeller turns slowly. `propeller_disc` is a flat, see-through disc painted as the blur of the blades, drawn in their place as it speeds up. The app fades one into the other; the model only has to carry both.

**A twin has two:** `propeller_left` and `propeller_right`, each with its origin on its own hub and holding its own two parts, `propeller_left_blades` and `propeller_left_disc`, `propeller_right_blades` and `propeller_right_disc`. They are the same either side of the centreline. The app turns both at the one speed, the same way round, and swaps both discs in together. A spinner may be a fixed part of its own, so that it stays when the blades are hidden (the B-26B's).

The hub itself carries no mesh: it is the one kind of empty a model may have. The disc may have a material of its own, see-through (Blend), beside the skin's; both may use the same picture.

**A propeller that turns the other way,** counter-clockwise seen from the cockpit, as the SPAD XIII's geared Hispano-Suiza turned its, is built the same, its hub's Z axis aft, with its blades twisted for it: the upright blade's leading edge is to the left and ahead. The airplane's settings say `leftHandedPropeller`; without it the app turns every propeller clockwise.

The propeller is at the front: the blades' middle is at least 15% of the airplane's length ahead of the origin (to milestone 9, 1.5 m, which the SPAD, 6.2 m long, is too small for). By the same measure its rudder is at least 10% of its length above its steered wheel (it was 1 m).

The disc is the real propeller's size: `tests/model.test.js` holds it to the real airplane's figure, given in each model's row there.

## The wheels

Three objects named exactly `wheel_nose`, `wheel_left` and `wheel_right`: the tyres. A taildragger's are `wheel_tail`, `wheel_left` and `wheel_right`; with a tailskid in the place of a tailwheel, `wheel_tail` is the skid's foot, where it meets the ground. If a leg has two tyres, as the F-4's nose leg does, join them into one object; a truck of four, as each of the KC-135's main legs has, is one object too, and JSBSim's wheel for it is the truck's middle, as JSBSim's own `737` and `B747` have theirs. They may be children of their gear legs: they are measured where they end up with the gear down. Each tyre must touch the ground where the airplane's JSBSim file has that wheel, with the gear down, so that the airplane sits and rolls on the wheels you can see. `tests/model.test.js` stands the airplane in JSBSim and checks all three, within an inch.

**Wheels that roll.** The app rolls the wheels an airplane's settings name (`rolling`; the SPAD XIII's two main wheels, whose painted covers would show that they did not): by the airplane's speed over the ground, each only while it is on the ground. Such a wheel is one object with its origin on its axle, in the middle of its tyre, and its own Z axis (in the exported file) along the axle, pointing to the left wingtip, so that a positive turn rolls it forward; it is round about that axis and in no motion. The app reads its radius from it. An airplane whose settings name none keeps its wheels still.

Model the gear at its length with the airplane's weight on it, not hanging fully extended: JSBSim's springs are squeezed that far when it stands.

## Looks

- **Shape and proportions come first:** the planform, the tail, the intakes, the canopy line. Fine detail nobody sees from a chase camera 30 m away isn't worth its triangles.
- **Markings:** a real paint scheme and national insignia. Tail codes, serials and unit badges are invented unless the owner says otherwise. Nose art and kill markings are his call: his F-4C carries Robin Olds's "SCAT XXVII" and MiG-kill stars. The owner settles the scheme and what hangs under the wings in the model chat.
- **Gear bays and flap gaps** should look right when open: no see-through holes into an empty fuselage.
- Smooth shading with sharp edges marked where the real airplane has them, or flat shading throughout: whichever suits the model.

## Budget

- The `.glb` is under **2 MB**.
- Under **50,000 triangles.**
- **One material, single-sided (a propeller's disc may have a second, see-through, and so may the glass, below), and up to two textures**, each up to 1024 × 1024 pixels, packed into the file: base colour, and optionally roughness with metalness in the standard glTF layout. No normal or emission maps. (The KC-135R's are 2,048, the owner's choice for an airplane that big: its row in `tests/model.test.js` allows them.)
- **Red in the roughness and metalness picture marks coated glass** (since 0.0.87, the F-35A's alone). glTF reads roughness from green and metalness from blue and leaves red free: 255 everywhere, and 0 on glass whose colour shifts with the viewing angle. The app shifts it only on an airplane whose settings give the colours (`sheen`; `src/render/world.js`, `lightAirplane`): the F-35A's canopy goes from its painted violet to rose and then amber as a pane turns from the eye. Every other airplane's picture is 255 all over.
- **Glass is painted, or seen through.** A canopy is painted on the skin (the fleet's are). An open cockpit's windscreen may be real glass: a part of its own in a see-through material of its own (Blend), which nothing else wears, and the airplane's settings name the part (`glass`; the SPAD XIII's `Windscreen`). Make it a closed piece, single-sided. The app draws it with the propeller's disc, after the rest of the airplane, the farther of the two first.
- No cameras, lights, empties left over from modelling (a propeller's hub is not one), or hidden objects.
- **A borrowed stand-in** (a model made for another simulator, converted by a script) may keep its own materials, and up to four textures of 1,024 pixels. The 2 MB and the 50,000 triangles hold for it too.

## Exporting

File → Export → glTF 2.0, format **glTF Binary (.glb)**, with: +Y Up on; Apply Modifiers on; Animations on, with one glTF animation per action (animation mode "Actions"); and everything else left at its default.

Save the Blender file and the export side by side in the owner's Drive. The owner then attaches the `.glb` to the Claude Code chat.

## What happens to it in the app

Claude Code puts the file in `models/` and runs `tests/model.test.js`. If the test finds a rule broken, Claude Code reports exactly what is off for the model chat to fix. The owner gets two rounds of revision on the look, unless he asks for more.

`node models/measure.mjs models/f4c.glb` prints where a model has its wheels (a taildragger's tailwheel in place of a nosewheel), propellers, engine exits, speedbrake panels and lowest points, in feet forward, right and down from its origin, for the author of its aircraft file.

## The models today

### The stand-in Cessna, no longer in the app

`models/c172p.glb` is milestone 2's stand-in, in the app until the F-4C took its place (milestone 3, pull request 8, version 0.0.19), and again in the airplane picker from version 0.0.23 to 0.0.27; it stays in the repo for the headless tests of `c172p`: FlightGear's Cessna 172P, licence GPL version 2, converted by `models/convert-c172p.py`. It, the stand-in F-35A and, to version 0.0.84, a stand-in P-51D are the exceptions to "models are built in a model chat": `models/CREDITS.md` says whose each is and what its script changed. It flies as JSBSim's `c172p`, which came from the same FlightGear airplane, so its wheels are where the flight model's are.

Two things about it are not as this page asks, and are on record, not fixed:
- Its gear is drawn hanging free, as FlightGear models it. So that the tyres still stand on the ground, the airplane is sat about 2° more nose-up than FlightGear draws it.
- Its wing is 13 inches wider than a real 172's (2.9%).

### The owner's F-4C, in the app

`models/f4c.glb` is the owner's own F-4C, built in Blender with Claude in a Wings project chat. To 0.0.83 it was the same file as Wings'; since 0.0.84 it is his export of 31 December 2026 (milestone 9, pull request 4), mended and repainted, which Wings does not have. `provenance.json` keeps where it came from, and `models/CREDITS.md` has its history. It is 17.70 m long and 11.70 m in span, 3,693 triangles, with one material and two textures of 1,024 pixels. It has been the airplane in the app since milestone 3, pull request 8 (version 0.0.19), its six motions following JSBSim's own positions of the parts (`src/sim/aircraft/f4c.js`, `surfaces`).

It has six motions, each one second, measured by `tests/model.test.js` and each exactly the travel this page asks:

| Motion | What it moves | Travel |
|---|---|---|
| `gear` | three legs, their wheels and three doors | up and closed to down and locked |
| `flaps` | two trailing-edge flaps, and four leading-edge flaps | 60° down; 30° down |
| `elevator` | the stabilator, one piece | 9° trailing edge down (forward stick) to 21° up (back stick) |
| `aileron` | two ailerons and two spoilers | the aileron 30° down on the wing that rises, with the other wing's spoiler 45° up; the other aileron and spoiler stay flush |
| `rudder` | the rudder | 30° each way |
| `speedbrake` | two panels under the wings | 60° open |

Against the F-4C's aircraft file, `aircraft/f4c/f4c.xml`, stood in JSBSim:
- **Its wheels.** The gear is drawn at its loaded length, so the airplane stands on its tyres at the height JSBSim stands it: the tyres meet the runway 6.40 ft below the origin, the nose wheel 19.75 ft ahead of it and the main wheels 3.52 ft behind and 8.96 ft out. Every tyre is within a quarter of an inch of the file's wheel, fore and aft, sideways and in height.
- **Its engine exits.** Their middles are 16.16 ft behind the origin, 2.14 ft out and 0.60 ft below it, each opening 2.4 ft across. The file's thrust points are within half an inch of them fore and aft and sideways. In height and direction the thrust is along the body's axis through the centre of gravity (Wings' rule), which passes 7 in above the model's exits.
- **Its speedbrake panels.** Open, their middle is 5.99 ft behind the origin and 2.49 ft below it. The F-4C's speedbrakes' drag is a number of the simple physics, with no point of its own.

The F-4C built from NASA data (milestone 3), set aside in `archive/f4c-nasa/` in version 0.0.28, wears the same model, with the same wheels. Its file's thrust line is NASA CR-2144's, which passes 6 in below the model's exits, and its speedbrake point is the panels' middle above (its `tests/checkride/f4c-reference.js`); its own row of the model's checks, `archive/f4c-nasa/tests/model.test.js`, holds both within an inch.

### The owner's P-51D

`models/p51d.glb` is the owner's own P-51D, "Glamorous Glen III", built in Blender with Claude in his model chat, in the app since version 0.0.85 (milestone 9, pull request 5; #214). Its Blender file, `P-51D.blend`, is in the owner's Drive, and exports with its own script, `p51fsg.py`: not File → Export. It took the place of FlightGear's P-51D, converted by `models/convert-p51d.py` (milestone 5; to 0.0.84); `models/CREDITS.md` says what was measured from that one. It is 9.84 m long and 11.29 m in span (a real P-51D's are 9.83 m and 11.28 m), 3,204 triangles in 0.6 MB, with two textures of 1,024 pixels, the skin's one material and the propeller disc's see-through one. Its origin is the centre of gravity the airplane flies about, and its gear is drawn at its loaded length. Its propeller is 3.40 m across, the disc and the blades, as the real one is; the spinner is a part of its own and does not turn.

It has five motions, each one second, with a key for every frame at 24 frames a second:

| Motion | What it moves | Travel |
|---|---|---|
| `gear` | two main legs and the tailwheel's leg, their wheels their children, and six doors | up and closed to down and locked: the inner doors open over the first third, the main legs swing down 89° over the rest with the outer doors, and the inner doors close again over the last third; the tailwheel's doors open first, then its leg swings down 58° |
| `flaps` | two flaps | 47° down |
| `elevator` | the elevators, one piece | 10° trailing edge down (forward stick) to 25° up (back stick) |
| `aileron` | two ailerons | 15° each way |
| `rudder` | the rudder | 30° each way |

The surfaces turn to the travel the game flies them to (`aircraft/p51d/p51d.xml`). Its flaps hinge below their leading edge.

Its wheels are where the P-51D's aircraft file has them, which took them from the model before it, and it is unchanged: the main tyres meet the runway 6.19 ft below the origin, 1.89 ft ahead of it and 6.0 ft out; the tailwheel 1.89 ft below it and 14.41 ft behind. On them it stands 14.8° nose-up: no source that opened gives the real airplane's angle, and the owner's answer was to match the model (10 December 2026). Every tyre is within a twentieth of an inch of the file's wheel, fore and aft, sideways and in height.

### The owner's KC-135R

`models/kc135r.glb` is the owner's own KC-135R, built in Blender with Claude in his model chat (milestone 6, pull request 2). Its Blender file, `KC-135R.blend`, is in the owner's Drive, and exports with its own script, `kcfsg.py`, which bakes the motions from the model's rig: not File → Export. It is 41.53 m long and 39.88 m in span (the USAF fact sheet's 136 ft 3 in and 130 ft 10 in), 6,998 triangles in 1.4 MB, with one material and two textures of 2,048 pixels. Its origin is a quarter of the way back on the wing's mean chord: the wing it is drawn with is 226.7 m² with a mean chord of 6.19 m (the public 226.0 m² and 6.14 m), and the origin is 0.12 m ahead of its quarter point, at 23% of it. Its aircraft file came in pull request 4, and it is in the app since version 0.0.56 (pull request 6). Since 0.0.82 it is the owner's redesigned model of 30 December 2026 (milestone 9, pull request 2; #216), its wheels and engine exits where they were.

It has seven motions, each one second, with a key for every frame at 24 frames a second. The deflections are the model chat's, most of them estimates from drawings: if the aircraft file's data says otherwise, the rig changes in one place.

| Motion | What it moves | Travel |
|---|---|---|
| `gear` | both main legs, braces and trucks, the nose leg and its tyres, and eleven doors | up and closed to down and locked, the real sequence: going down the main inboard doors open over the first quarter, the legs swing through the middle half and the inboard doors close over the last quarter; the nose leg is down two thirds of the way through |
| `flaps` | inboard and outboard flaps; the fillet flaps under the wing roots; a leading-edge flap inboard of each outboard nacelle | 50° down, 25° at 0.5 s; the fillet flaps 45°, 20° when the main flaps are at 30°; the leading-edge flaps 105°, out between flaps 8 and 18. The last two are picture only: the flight's flaps are the main flaps |
| `elevator` | the two elevators (the stabilizer does not move) | 15° trailing edge down (forward stick) to 20° up (back stick) |
| `aileron` | inboard and outboard ailerons | 20° each way |
| `rudder` | the rudder | 25° each way |
| `spoiler_left`, `spoiler_right` | each wing's inboard and outboard spoilers | flush to 60° up |

Its four engines are numbered 1 to 4 from the left. Each has a nacelle, the fan's hub, its 18 blades and the fan's disc, the blade row as it looks spinning: drawn together, only the disc shows, and the blades are kept so that the disc can be hidden.

What `models/measure.mjs` finds on it, in feet forward, right and down from its origin:
- **Its wheels.** With the gear down the airplane sits level on its tyres. The nose pair is 41.83 ft ahead of the origin, 2.62 ft wide; each main truck 3.94 ft behind it and 11.04 ft out, 4.40 ft wide. All three meet the ground 9.84 ft below it.
- **Its engine exits,** the fan nozzles: the inboard pair 6.19 ft ahead of the origin, 26.25 ft out and 4.31 ft below it; the outboard pair 8.73 ft behind it, 45.41 ft out and 1.75 ft below it; each opening 6.56 ft across.
- **Its spoilers,** both wings' fully up: their middle 8.87 ft behind the origin and 2.64 ft above it.
- **Its boom operator's pod:** its lowest point 39.86 ft behind the origin and 3.81 ft below it. Standing on its wheels it is on the runway at 9.5° nose up, the tail's underside behind it at 9.6°; the aircraft file has the tail's underside.
- **Its pods.** The inboard nacelles hang 1.37 ft above the tyres' ground line, as the real jet's nearly do: with the gear up they are the lowest things on it, so the test's "gear up, the airplane is half a metre shallower" is of the airframe without them (with them it is 1.37 ft).


### The owner's B-26B

`models/b26b.glb` is the owner's own B-26B Marauder, "Flak-Bait", built in Blender with Claude in his model chat (milestone 7, pull request 2). Its Blender file, `B-26B.blend`, is in the owner's Drive, and exports with its own script, `b26fsg.py`, which bakes the motions from the model's rig: not File → Export. It is 21.64 m in span (71 ft 0 in); the airframe is 17.16 m long (56 ft 3 in, the published length), 18.28 m over the gun barrels; 3,644 triangles in 0.7 MB, with two textures of 1,024 pixels, the skin's one material and the propeller discs' see-through one. Its aircraft file came in pull request 3, and it is in the app since version 0.0.65 (pull request 5), fourth in the airplane picker.

It has five motions, each one second, with a key for every frame at 24 frames a second. Since 0.0.83 it is his export of 31 December 2026 (milestone 9, pull request 3), whose control travels are the public figures the aircraft file flies; the first export's were its rig's own, and it was taken as built (#173).

| Motion | What it moves | Travel | From |
|---|---|---|---|
| `gear` | two main legs, the nose leg and its fork, and six doors | up and closed to down and locked: the doors open over the first quarter and stay open, the legs swing down over the rest, the nosewheel turning upright on the way | |
| `flaps` | inboard and outboard flaps | 40° down | AN 01-35EB-1 |
| `elevator` | the two elevators | 12° trailing edge down (forward stick) to 20° up (back stick) | NACA ARR L4K07 |
| `aileron` | the two ailerons | 20° up, 15° down | the E&M manual by Johnsen |
| `rudder` | the rudder | 25° each way | NACA ARR L4K07 |

What `models/measure.mjs` finds on it, in feet forward, right and down from its origin:
- **Its wheels.** With the gear down the airplane sits level on its tyres. The nosewheel is 17.70 ft ahead of the origin, 0.95 ft wide; each main wheel 1.51 ft behind it and 10.96 ft out, 1.58 ft wide. All three meet the ground 7.70 ft below it.
- **Its propellers:** the hubs 10.91 ft ahead of the origin, 10.96 ft out and 0.45 ft above it, their axes 1° nose-up on the fuselage; the discs and the blades' tips 13.50 ft across, clearing the runway by 17 in. The spinners are a fixed part.
- **Its wingtips:** 35.34 ft out, 1.97 ft behind the origin and 2.60 ft above it.

### The owner's F-35A

`models/f35a.glb` is the owner's own F-35A, 11-5021, "WA", of the 65th Aggressor Squadron in its splinter paint, built in Blender with Claude in his model chats, in the app since version 0.0.86 (milestone 9, pull request 6; #213). Its Blender file, `F-35A.blend`, is in the owner's Drive. It took the place of a stand-in, Yi Tsung Lee's "Low poly 1:1 USAF F35A" (CC BY 4.0), converted by `models/convert-f35a.py` (milestone 8; 0.0.69 to 0.0.85); `models/CREDITS.md` has both. It is 15.66 m long and 10.67 m in span (a real F-35A's are 15.67 m and 10.67 m), 2,337 triangles in 0.7 MB, with one material and two textures of 1,024 pixels. Its origin is the centre of gravity the airplane flies about, at the height of the engine's exit. It stands on the real jet's wheels (a track of 14.24 ft, a wheelbase of 19.75 ft, by the published figures the model chat used: #213), which are not where the stand-in's were, so the aircraft file took them from it (`aircraft/f35a/f35a.xml`, since 0.0.86).

It has seven motions, each one second, with a key for every frame at 24 frames a second. Only the flaps' travel has a public figure behind it; the rest are estimates, and the aircraft file flies the tails', the ailerons' and the rudders'.

| Motion | What it moves | Travel |
|---|---|---|
| `gear` | the two main legs and the nose leg with their wheels, and six doors: two on each main bay and two on the nose bay | up and closed to down and locked |
| `flaps` | both flaperons (`flaperon_left`, `flaperon_right`, which carry the ailerons) | 30° down: an F-35C's half flap is 15° (Tegler, 2012) |
| `leflap` | the two leading-edge flaps, on a motion of their own (the rule above) | 25° down, an estimate |
| `elevator` | the two all-moving tails, together | 15° trailing edge down (forward stick) to 25° up (back stick), estimates |
| `aileron` | the two flaperons' skins, and the two tails, which move apart (`tailroll_left`, `tailroll_right`, each tail's parent) | the flaperons 20° each way, the tails 6° each way, estimates |
| `rudder` | the rudders on both fins, together | 30° each way, an estimate |
| `speedbrake` | both rudders, toed in (`rudderbrake_left`, `rudderbrake_right`, each rudder's parent): the Boards, with no panels | 25°, an estimate |

The app drives `leflap` from the flaps' position, so the leading edges go down with the gear as they did on the stand-in; following the angle of attack, as the real jet's do, and the flaps' share of the speedbrake are idea #223.

What `models/measure.mjs` finds on it, in feet forward, right and down from its origin:
- **Its wheels.** With the gear down the airplane stands 1.05° nose up on its tyres, as the real jet does. The nosewheel is 16.31 ft ahead of the origin, 0.62 ft wide, and meets the ground 7.12 ft below it; each main wheel 3.44 ft behind it and 7.12 ft out, 0.92 ft wide, 6.76 ft below it.
- **Its engine exit:** the nozzle's lip, 16.60 ft behind the origin, on the centreline and at its height, 2.73 ft across.
- **Its lowest points.** Gear up, the belly, 8.37 ft behind the origin and 3.79 ft below it.
- **Its wingtips:** 17.50 ft out, 3.27 to 8.43 ft behind the origin and at its height. Banked on its wheels, one reaches the ground at 33.5°.
- **Its tail's underside:** the booms under the tails, 21.83 ft behind the origin and 3.28 ft out, 0.11 ft above it: on the runway at 20.7° nose up with the airplane standing on its main wheels. The nozzle's underside, 16.6 ft behind and 1.38 ft below, would not be until 22.5°, so the tails shield it; the aircraft file keeps a point there all the same, held to the model's skin.

### The owner's SPAD XIII, not yet in the app

`models/spad13.glb` is the owner's own SPAD XIII, Frank Luke's "26" of the 27th Aero Squadron, built in Blender with Claude in his model chat (milestone 10, pull request 3). Its Blender file, `SPAD XIII.blend`, is in the owner's Drive, and exports with its own script, `spadfsg.py`: not File → Export. It is 6.21 m long and 8.02 m in span (McCook Field's 6.198 m and 8.020 m), 4,244 triangles in 0.7 MB, with two textures of 1,024 pixels, the skin's one material, the propeller disc's see-through one and the windscreen's. Its origin is his estimate of the centre of gravity, 1.20 m behind the propeller and 0.10 m below the thrust line: no source gives it. Its airplane's file comes in pull requests 4 and 5, and the app has it from pull request 6.

It has three motions, each one second, with a key for every frame at 24 frames a second: no flaps, and its gear is fixed. No source gives the real travels; these are his sheet's estimates (`docs/milestones/10-data.md`, section 7):

| Motion | What it moves | Travel |
|---|---|---|
| `elevator` | the elevators, one piece | 20° trailing edge down (forward stick) to 25° up (back stick) |
| `aileron` | two ailerons, on the upper wing | 20° up, 15° down |
| `rudder` | the rudder | 25° each way |

What the airplane's settings are to say for its picture: `leftHandedPropeller`, `glass: ['Windscreen']` and `rolling: ['wheel_left', 'wheel_right']`.

What `models/measure.mjs` finds on it, in feet forward, right and down from its origin:
- **Its wheels.** The main tyres' feet [1.71, ±2.45, 4.55], 0.43 ft wide; the tailskid's foot [-12.91, 0, 0.72]. On them it stands about 14.7° nose-up. The tyres have twelve flat sides, one of them on the ground as it stands: 0.325 m from the axle there and 0.336 m at a corner.
- **Its propeller.** The hub [3.94, 0, -0.33], its axis level on the fuselage, the disc and the blades 8.20 ft across (2.50 m).
- **Lowest besides the tyres:** the lower wing's tips [1.02, ±13.16, 1.03] and [-2.79, ±13.16, 1.05], and the tail [-13.12, 0, 0.65].
