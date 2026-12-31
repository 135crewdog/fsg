# Whose models these are

## `c172p.glb`: the stand-in Cessna 172P (milestone 2)

The exterior of FlightGear's Cessna 172P, by the c172p-team and the FlightGear contributors:
https://github.com/c172p-team/c172p, commit `10a26158b6456244d84cbac27e6882bdc807f98c`, files
`Models/c172-common.ac`, `Models/c172p.xml`, `Models/fuselage.png`, `Models/wing.png`, `Models/tail.png` and `Models/prop.png`.

**Licence: the GNU General Public License, version 2.** Its text is `models/c172p-COPYING.txt`. The converted model is a changed copy of that work and stays under the same licence. Its source is the files above, and the script that makes this file from them: `models/convert-c172p.py`, which fetches them, checks each against its fingerprint and writes `c172p.glb`. The rest of FSG is not part of that work.

What the script changed (20 November 2026):
- left out everything but the outside: the cabin, panel and seats, the tie-downs, cowl plugs and wheel fairings, FlightGear's click spots and light effects, and two blank panes that lay over the door windows;
- made the windows solid glass, since there is no cabin behind them;
- turned it to FSG's axes, put its origin at the centre of gravity JSBSim flies `c172p` about, and sat it so that all three tyres touch the ground where JSBSim stands the airplane;
- shrank the three paint textures from 2,048 to 1,024 pixels and stored them as JPEG;
- wrote FlightGear's flap, elevator, aileron and rudder movements, with their own hinge lines and travel, as the four one-second motions `docs/models.md` asks for;
- named the propeller's parts and the three tyres as `docs/models.md` asks.

It wears FlightGear's own default paint and registration. It was the stand-in for the test flights of milestone 2, and left the app when the F-4C arrived (milestone 3, pull request 8, version 0.0.19). From version 0.0.23 it was in the app again, in the airplane picker, for comparison, with its credit in the pause screen's small print. It left the app again in version 0.0.28 (the owner: "I think the C172 has served its purpose"), and stays in the repo for the headless tests of JSBSim's `c172p` (`tests/model.test.js` checks it).

## `f4c.glb`: the F-4C Phantom II (milestone 3)

The owner's own model, built in Blender with Claude in his Wings project, from his reference photos and drawings. Its Blender file, `f4c.blend`, is in the owner's Google Drive.

It is painted as Colonel Robin Olds's F-4C, 64-0829, "SCAT XXVII", in Southeast Asia camouflage.

It came from Wings, `models/f4c.glb` (135crewdog/wings, commit `6d689b7`; it last changed there in `9006d56`), and to version 0.0.83 was that file byte for byte; `provenance.json` keeps its fingerprint as the record of where this one came from. Since version 0.0.84 (31 December 2026; milestone 9, pull request 4) it is the owner's own export of 31 December 2026 (SHA-256 `b813a5fe926d60269266ec862b842b4abe89571a86211486d1d4fb85269dc29d`), which Wings does not have: the wing root's underside closed to the belly, and repainted, the camouflage after the Afterburner Decals four-view on Cybermodeler, the decals by the owner's artist. Its moving parts, wheels and engine exits are as they were.

It has been the airplane on screen since version 0.0.19 (milestone 3, pull request 8). The F-4C built from NASA data wore it from then, and the F-4C on the simple physics from version 0.0.24; since version 0.0.28 that F-4C is the one airplane in the app, and this is its model. (The NASA F-4C, set aside in `archive/f4c-nasa/`, still has its row in the model's checks there.)

## `p51d.glb`: the stand-in P-51D Mustang (milestone 5)

The exterior of FlightGear's P-51D: https://github.com/zaretto/p51d, commit `bf94556c1be8941e21e6828b980737bb143efd5e`. Its authors, as its own files name them: Hal Van Engel, who built this exterior between 2010 and 2014, after the first model by Jim Wilson (2003); Jon Berndt; onox; and the FlightGear contributors. The files used are `Models/P-51D-25NA.ac`, `Models/P-51D-25-NA.xml`, `Models/prop.ac`, `Models/propDisk.ac`, `Models/Cockpit/canopy.ac`, `Models/Cockpit/enclosure.xml`, the "Delivery Day" livery (`Models/Liveries/DD.xml` and its five pictures) and `p51d-jsbsim.xml` (for its centre of gravity).

**Licence: the GNU General Public License, version 2.** Its text is `models/p51d-COPYING.txt`. The converted model is a changed copy of that work and stays under the same licence. Its source is the files above, and the script that makes this file from them: `models/convert-p51d.py`, which fetches them, checks each against its fingerprint and writes `p51d.glb`. The script thins the model with meshoptimizer (Arseny Kapoulkine, MIT licence), fetched from npm at version 1.3.0 and checked the same way; none of meshoptimizer is in the model. The rest of FSG is not part of that work.

What the script changed (10 December 2026):
- left out everything but the outside: the cockpit, its panel and the pilot, and everything inside the fuselage, wheel wells and wings (hydraulic lines, retracting struts, baffles);
- made the canopy solid glass, since there is no cockpit behind it;
- thinned every part, from 100,291 triangles to 34,473;
- turned it to FSG's axes and put its origin at the centre of gravity FlightGear's own P-51D flies about;
- drew the gear at its length with the airplane's weight on it, each leg pushed in along FlightGear's own line for it;
- shrank the paint to four pictures of 1,024 pixels, folding the right wing's two sheets into one and the propeller disc's picture into the blades' sheet;
- wrote FlightGear's gear and door movements, from its own tables, and the flaps, elevator, ailerons and rudder about its own hinge lines, to the travel FSG flies them to, as the five one-second motions `docs/models.md` asks for;
- named the propeller's parts and the three tyres as `docs/models.md` asks.

It wears FlightGear's "Delivery Day - March 1944" livery: bare metal, an olive drab anti-glare panel and the national insignia. Since milestone 5's pull request 6, the P-51D's aircraft file (`aircraft/p51d/p51d.xml`) has its wheels and contact points where this model has them. It has been in the app since version 0.0.52 (milestone 5, pull request 7), the P-51D's picture in the airplane picker, with its credit on its card on the menu screen's Airplane tab (to 0.0.65, at the foot of the pause screen's map). It is the Mustang's picture until the owner builds his own.

## `kc135r.glb`: the KC-135R Stratotanker (milestone 6)

The owner's own model, built in Blender with Claude in his model chat, from his reference photos and drawings. Its Blender file, `KC-135R.blend`, is in the owner's Google Drive, with the script that exports it (`kcfsg.py`, a text in the Blender file): it bakes the seven motions from the model's rig and writes only the `FSG` collection.

It came into FSG on 14 December 2026 (milestone 6, pull request 2), checked against `docs/models.md` by `tests/model.test.js`. Its airplane's file, `aircraft/kc135r/`, is written on its wheels and engines in pull request 4.

Since version 0.0.82 (31 December 2026; milestone 9, pull request 2) it is his redesigned model, exported on 30 December 2026 (SHA-256 `eee7c71af65ca4ea0f210717285c83198c3a37864bd7f927a5a7e250e7c4718a`), taken as he finished it: fillet flaps and leading-edge flaps, a rounder boom pod and engine inlets, dark spinners, a duller silver, and its lettering and nose art redrawn.

## `b26b.glb`: the B-26B Marauder, "Flak-Bait" (milestone 7)

The owner's own model, built in Blender with Claude in his model chat, from drawings and photographs. Its Blender file, `B-26B.blend`, is in the owner's Google Drive, with the script that exports it (`b26fsg.py`, a text in the Blender file): it bakes the five motions from the model's rig and writes only the `FSG` collection.

It wears the markings of "Flak-Bait", the B-26B-25-MA 41-31773 of the 322nd Bomb Group: her nose art, her mission tally and her codes.

It came into FSG on 22 December 2026 (milestone 7, pull request 2), checked against `docs/models.md` by `tests/model.test.js`. The owner attached the Blender file (its SHA-256 `d29497bfc62de65e2ebaae7535eb2f4c3ee1407b9bb39c4f490137c85c1a3af5`), and Claude Code ran its own script on it, in Blender 5.2.6 as a Python module, with nothing in the model changed. Its airplane's file, `aircraft/b26b/`, is written on its wheels and hubs (pull request 3), and it has been in the app since version 0.0.65 (pull request 5).

Since version 0.0.83 (31 December 2026; milestone 9, pull request 3) it is his own export of 31 December 2026 (SHA-256 `99a4c78151522d1412f6a7657edfab728a5b3f31469e5e21759024ce5c6edf89`), taken as he finished it: the flaps, elevators and ailerons at the real airplane's travels, and a light mottling on the olive paint.

## `f35a.glb`: the stand-in F-35A Lightning II (milestone 8)

"Low poly 1:1 USAF F35A" by Yi Tsung Lee (https://sketchfab.com/WTigerTw), made for Cities: Skylines: https://sketchfab.com/3d-models/low-poly-11-usaf-f35a-dc727cb5c1404f26b3a29a7e2d50bb2b.

**Licence: Creative Commons Attribution 4.0 (CC BY 4.0),** https://creativecommons.org/licenses/by/4.0/. The download itself says so, with the author's name and the link (read on 23 December 2026). It asks for the author's name, a link to the licence, and that changes are said: they are below.

Sketchfab gives a download only to someone signed in, so the owner downloaded it: `low_poly_11_usaf_f35a.glb`, SHA-256 `6b1c5f998375f9344d536b39ba19241cca7a08ff63fe2bb28b02249a8aac2e56`. `models/convert-f35a.py` makes this file from it, and checks that fingerprint first.

What the script changed (23 December 2026):
- left out the weapons, their racks and the inside of their bays, and swung the bays' four doors shut;
- took the airframe apart into its moving pieces, along the pieces and edges the author drew: no face is cut, and flat caps close the two tails' roots where they came off;
- turned it to FSG's axes and moved its origin to a quarter of the way back on the wing's mean chord, at the height of the engine's exit. Its size is the author's;
- wrote the gear and its doors, the flaps, elevator, ailerons and rudders as the five one-second motions `docs/models.md` asks for. The author's model has no motions: the doors shut on the openings they were drawn out of, and how the legs fold and how far the surfaces travel are FSG's estimates;
- named the airframe and the three tyres as `docs/models.md` asks;
- made the grey paint lighter and less of a metal (below);
- painted the nozzle a burnt-metal grey, on a material of its own (25 December 2026; below).

It wears the author's paint, an F-35A of the 33rd Fighter Wing at Eglin (tail code EG), made lighter (the owner, 23 December 2026, on side-by-side pictures: "lighter grey half sheen"). The author's grey was nearly black (43, 45, 41 of 255 on bare skin) and 0.66 metal; the skin's and the bay doors' pictures are lighter all over by one factor for each colour, which puts the bare skin at 112, 117, 122 (about FS 36170 as a screen chart gives it, an approximation) and keeps his panel lines and markings, and the two are 0.43 metal with a roughness of 0.55. The canopy is unchanged.

Its nozzle is burnt metal (the owner, 25 December 2026, after flying 0.0.70: "Nozzle too bright"; he chose the mid titanium grey of four on side-by-side pictures drawn under the game's sky). The author painted it copper (109, 91, 79 on the petals, their mean) with a red-brown inside (63, 36, 23, and 34, 21, 15 on the disc at its front end), on the skin's picture, so the lighter grey above took it with the skin: the petals to white and pink (mean 236, 215, 212, a third of them pure white, his shading lost) and the inside to orange. The nozzle's place on the picture is painted again from the author's own pixels: each one's light over his petals' mean light, times a grey, 95, 92, 90. His petals, lines, rivets and shading are kept and his colour is not; the inside wall is 41, 40, 39 and the disc 23, 22, 22. The rest of the picture is the same pixel for pixel. The nozzle's 140 triangles have a material of their own, `nozzle`, the skin's picture at 0.2 metal with a roughness of 0.8 (matte: in the game's light a dark metal is drawn as the blue sky it mirrors), so the model has four materials and still three textures. No corner moved.

The script does the paint as its last two steps, the skin and then the nozzle. It is the Lightning II's picture until the owner builds his own. Its airplane's file came in pull request 3, and it is in the app since 0.0.69 (pull request 6), its credit on the Airplane tab.
