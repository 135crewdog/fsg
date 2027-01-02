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

It came from Wings, `models/f4c.glb` (135crewdog/wings, commit `6d689b7`; it last changed there in `9006d56`), and to version 0.0.83 was that file byte for byte; `provenance.json` keeps its fingerprint as the record of where this one came from. Since version 0.0.84 (31 December 2026; milestone 9, pull request 4) it is the owner's own export of 31 December 2026 (SHA-256 `b813a5fe926d60269266ec862b842b4abe89571a86211486d1d4fb85269dc29d`), which Wings does not have: the wing root's underside closed to the belly, and repainted, the camouflage after the Afterburner Decals four-view on Cybermodeler, the decals by the owner's artist. Its moving parts, wheels and engine exits are as they were. Since version 0.0.87 (1 January 2027; the glass pack) its canopy glass is repainted, dark with the sky in it: that file with only its two pictures changed, and only on the glass (SHA-256 `a9225dcfaf5c72d69bcca18e9d3a6a347c14d590775904de8dcfc0a86f35ccb8`). An export of 31 December with SHA-256 `09706093…` was never used: this one replaces it.

It has been the airplane on screen since version 0.0.19 (milestone 3, pull request 8). The F-4C built from NASA data wore it from then, and the F-4C on the simple physics from version 0.0.24; since version 0.0.28 that F-4C is the one airplane in the app, and this is its model. (The NASA F-4C, set aside in `archive/f4c-nasa/`, still has its row in the model's checks there.)

## `p51d.glb`: the P-51D Mustang, "Glamorous Glen III" (milestone 9)

The owner's own model, built in Blender with Claude in his model chat. Its Blender file, `P-51D.blend`, is in the owner's Google Drive, with the scripts that build and export it.

It is painted as 44-14888, "Glamorous Glen III", Captain Chuck Yeager's P-51D-15-NA of the 363rd Fighter Squadron, 357th Fighter Group, B6-Y: bare metal, red and yellow checks and a red rudder. The markings are read from USAF photo 050812-F-1234P-024 of that airplane and from toflyandfight.com's notes on the 357th Fighter Group; the six decals are the owner's own pictures.

**What came from FlightGear.** Its meshes are his own, but the sections they were built on, the hinge lines and the gear's timing were measured from FlightGear's P-51D: https://github.com/zaretto/p51d, commit `bf94556c1be8941e21e6828b980737bb143efd5e`, by Hal Van Engel, who built its exterior between 2010 and 2014, after the first model by Jim Wilson (2003); Jon Berndt; onox; and the FlightGear contributors. Its licence is the GNU General Public License, version 2, whose text stays here, `models/p51d-COPYING.txt`. The shape was then checked against the photo above.

It has been the Mustang's picture since version 0.0.85 (31 December 2026; milestone 9, pull request 5): his export with SHA-256 `0cf64df5489c3c29625f8619ca6d8e2726f579eab451c1a3561c57a39f867b44`, taken as he finished it. Its wheels are where the model before had them, so the P-51D's aircraft file (`aircraft/p51d/p51d.xml`), whose wheels and contact points were measured from that one in milestone 5, is unchanged. Since version 0.0.87 (1 January 2027; the glass pack) its canopy glass is repainted, dark with the sky in it: that file with only its two pictures changed, and only on the glass (SHA-256 `93383725c0087e3454722baf60b8cf13a5cf165b0a26dcba15ca5bc4272cd2cf`).

**The model before it,** from version 0.0.52 to 0.0.84, was FlightGear's P-51D itself, converted to `docs/models.md` by `models/convert-p51d.py` under the same licence, in its "Delivery Day - March 1944" paint. The script stays as the record of how it was made, with what it changed at its top and the fingerprint of each file it fetched; the converted file is in this repo's history (last in commit `3130f96`), and is no longer in the app.

## `kc135r.glb`: the KC-135R Stratotanker (milestone 6)

The owner's own model, built in Blender with Claude in his model chat, from his reference photos and drawings. Its Blender file, `KC-135R.blend`, is in the owner's Google Drive, with the script that exports it (`kcfsg.py`, a text in the Blender file): it bakes the seven motions from the model's rig and writes only the `FSG` collection.

It came into FSG on 14 December 2026 (milestone 6, pull request 2), checked against `docs/models.md` by `tests/model.test.js`. Its airplane's file, `aircraft/kc135r/`, is written on its wheels and engines in pull request 4.

Since version 0.0.82 (31 December 2026; milestone 9, pull request 2) it is his redesigned model, exported on 30 December 2026 (SHA-256 `eee7c71af65ca4ea0f210717285c83198c3a37864bd7f927a5a7e250e7c4718a`), taken as he finished it: fillet flaps and leading-edge flaps, a rounder boom pod and engine inlets, dark spinners, a duller silver, and its lettering and nose art redrawn. Since version 0.0.87 (1 January 2027; the glass pack) its canopy glass is repainted, dark with the sky in it: that file with only its two pictures changed, and only on the glass (SHA-256 `1d5a1362effdb69d0996e01a5f9b362d1dcc78e485e7872f335d1ffa79ff9135`).

## `b26b.glb`: the B-26B Marauder, "Flak-Bait" (milestone 7)

The owner's own model, built in Blender with Claude in his model chat, from drawings and photographs. Its Blender file, `B-26B.blend`, is in the owner's Google Drive, with the script that exports it (`b26fsg.py`, a text in the Blender file): it bakes the five motions from the model's rig and writes only the `FSG` collection.

It wears the markings of "Flak-Bait", the B-26B-25-MA 41-31773 of the 322nd Bomb Group: her nose art, her mission tally and her codes.

It came into FSG on 22 December 2026 (milestone 7, pull request 2), checked against `docs/models.md` by `tests/model.test.js`. The owner attached the Blender file (its SHA-256 `d29497bfc62de65e2ebaae7535eb2f4c3ee1407b9bb39c4f490137c85c1a3af5`), and Claude Code ran its own script on it, in Blender 5.2.6 as a Python module, with nothing in the model changed. Its airplane's file, `aircraft/b26b/`, is written on its wheels and hubs (pull request 3), and it has been in the app since version 0.0.65 (pull request 5).

Since version 0.0.83 (31 December 2026; milestone 9, pull request 3) it is his own export of 31 December 2026 (SHA-256 `99a4c78151522d1412f6a7657edfab728a5b3f31469e5e21759024ce5c6edf89`), taken as he finished it: the flaps, elevators and ailerons at the real airplane's travels, and a light mottling on the olive paint. Since version 0.0.87 (1 January 2027; the glass pack) its canopy glass is repainted, dark with the sky in it: that file with only its two pictures changed, and only on the glass (SHA-256 `5a55d0abb0456043fb786f3a2a35056ccb052aa60d2b1af6ad98bb54bf6d867d`).

## `f35a.glb`: the F-35A Lightning II, of the 65th Aggressor Squadron (milestone 9)

The owner's own model, built in Blender with Claude in his model chats: the shape from the JSF drawings and from photos of production jets through fitted cameras (#213). Its Blender file, `F-35A.blend`, is in the owner's Google Drive.

It is painted as 11-5021, "WA", an adversary aircraft of the 65th Aggressor Squadron, in its splinter paint, traced from photos of that airplane. The three unit badges are the owner's own pictures, and the tail lettering is traced, so no font is in the file.

It has been the Lightning II's picture since version 0.0.86 (31 December 2026; milestone 9, pull request 6): his export of 30 December 2026 with SHA-256 `e154e98c53425f0433cf06003f20127125e75686628995f2954b12eb2a2d895f`, taken as he finished it. It stands on the real jet's wheels, which are not where the stand-in's were, so the F-35A's aircraft file (`aircraft/f35a/f35a.xml`) took its wheels, its airframe's points and its thrust point from this model in the same pull request. Nothing in it is the stand-in's. Since version 0.0.87 (1 January 2027; the glass pack) its canopy is coated glass: that file with only its two pictures changed, and only on the glass (SHA-256 `23db232af2e7216469b0eed14fce3229955f19020d71ebcc8e41eaa6b6c85973`). The glass is painted dark violet, and the red of its roughness and metalness picture is 0 there, which is how the app knows the glass and shifts its colour to rose and amber as it turns from the eye (`docs/models.md`).

**The model before it,** from version 0.0.69 to 0.0.85, was a stand-in: "Low poly 1:1 USAF F35A" by Yi Tsung Lee, converted by `models/convert-f35a.py`. The script stays as the record of how it was made; the converted file is in this repo's history (last in commit `071d627`), and is no longer in the app, nor its credit on the Airplane tab. What follows is that stand-in's credit, kept whole.

"Low poly 1:1 USAF F35A" by Yi Tsung Lee (https://sketchfab.com/WTigerTw), made for Cities: Skylines: https://sketchfab.com/3d-models/low-poly-11-usaf-f35a-dc727cb5c1404f26b3a29a7e2d50bb2b.

**Licence: Creative Commons Attribution 4.0 (CC BY 4.0),** https://creativecommons.org/licenses/by/4.0/. The download itself says so, with the author's name and the link (read on 23 December 2026). It asks for the author's name, a link to the licence, and that changes are said: they are below.

Sketchfab gives a download only to someone signed in, so the owner downloaded it: `low_poly_11_usaf_f35a.glb`, SHA-256 `6b1c5f998375f9344d536b39ba19241cca7a08ff63fe2bb28b02249a8aac2e56`. `models/convert-f35a.py` made the stand-in from it, and checks that fingerprint first.

What the script changed (23 December 2026):
- left out the weapons, their racks and the inside of their bays, and swung the bays' four doors shut;
- took the airframe apart into its moving pieces, along the pieces and edges the author drew: no face is cut, and flat caps close the two tails' roots where they came off;
- turned it to FSG's axes and moved its origin to a quarter of the way back on the wing's mean chord, at the height of the engine's exit. Its size is the author's;
- wrote the gear and its doors, the flaps, elevator, ailerons and rudders as the five one-second motions `docs/models.md` asks for. The author's model has no motions: the doors shut on the openings they were drawn out of, and how the legs fold and how far the surfaces travel are FSG's estimates;
- named the airframe and the three tyres as `docs/models.md` asks;
- made the grey paint lighter and less of a metal (below);
- painted the nozzle a burnt-metal grey, on a material of its own (25 December 2026; below).

It wore the author's paint, an F-35A of the 33rd Fighter Wing at Eglin (tail code EG), made lighter (the owner, 23 December 2026, on side-by-side pictures: "lighter grey half sheen"). The author's grey was nearly black (43, 45, 41 of 255 on bare skin) and 0.66 metal; the skin's and the bay doors' pictures are lighter all over by one factor for each colour, which puts the bare skin at 112, 117, 122 (about FS 36170 as a screen chart gives it, an approximation) and keeps his panel lines and markings, and the two are 0.43 metal with a roughness of 0.55. The canopy is unchanged.

Its nozzle was burnt metal (the owner, 25 December 2026, after flying 0.0.70: "Nozzle too bright"; he chose the mid titanium grey of four on side-by-side pictures drawn under the game's sky). The author painted it copper (109, 91, 79 on the petals, their mean) with a red-brown inside (63, 36, 23, and 34, 21, 15 on the disc at its front end), on the skin's picture, so the lighter grey above took it with the skin: the petals to white and pink (mean 236, 215, 212, a third of them pure white, his shading lost) and the inside to orange. The nozzle's place on the picture is painted again from the author's own pixels: each one's light over his petals' mean light, times a grey, 95, 92, 90. His petals, lines, rivets and shading are kept and his colour is not; the inside wall is 41, 40, 39 and the disc 23, 22, 22. The rest of the picture is the same pixel for pixel. The nozzle's 140 triangles have a material of their own, `nozzle`, the skin's picture at 0.2 metal with a roughness of 0.8 (matte: in the game's light a dark metal is drawn as the blue sky it mirrors), so the model has four materials and still three textures. No corner moved.

The script does the paint as its last two steps, the skin and then the nozzle. Its airplane's file came in milestone 8's pull request 3, and it was in the app from 0.0.69 (pull request 6) to 0.0.85, its credit on the Airplane tab.

## `spad13.glb`: the SPAD XIII, Frank Luke's "26" (milestone 10)

The owner's own model, built in Blender with Claude in his model chat. Its Blender file, `SPAD XIII.blend`, is in the owner's Google Drive, with the scripts that build and export it.

It is painted as Second Lieutenant Frank Luke Jr.'s "26" of the 27th Aero Squadron, as the SPAD XIII at Phoenix Sky Harbor wears it, in the Blériot five-colour camouflage, its patches read off photos of that airplane by GossHawk Unlimited and Skytamer; no pixel comes from a photo. The eagle, the "26" and the rudder's lettering are decals made by the owner's artist.

**What it was measured from.** Its meshes are his own. Its sizes are McCook Field's (Air Service Information Circular 286, 1921), and where its parts are was measured on "Spad XIII 3 vues" by Serge Desmet, 2008, a three-view drawing on Wikimedia Commons (CC BY-SA): https://commons.wikimedia.org/wiki/File:Spad_XIII_3_vues.jpg. `docs/milestones/10-data.md`, the owner's research sheet, has every source.

**The pilot** was built new after looking at three models on Sketchfab, each CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/): "Base Mesh 246 Tri" for his proportions, "Pilot 3" for his coat and collar, and "Classic Pilot Helmet" for the helmet and goggles. None of their points, faces or textures are in this file (the Blender file's own notes). Their authors' names are in the model chat's build log, which this repo does not have.

It came into FSG on 2 January 2027 (milestone 10, pull request 3), his export of that day, taken as he finished it (SHA-256 `83c0fb8df9a950e76cee26bce27a0a2d1a00dd7d906e02646c69c6873ed6a3f5`; its Blender file's, `ac303aa6f68f867a8a78e458e5b246bb94057d37ed16cfd9643c64b9b2806ece`), checked against `docs/models.md` by `tests/model.test.js`. It is not in the app yet: its airplane's file comes in pull requests 4 and 5, and the app has it from pull request 6.
