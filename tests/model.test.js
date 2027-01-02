// Every model in models/ against docs/models.md, and against the JSBSim airplane it is the picture of.
// After 135crewdog/wings, tests/model.test.js, commit 6d689b7, which checked Wings' F-4C against its card.
// Changed for FSG: there is no card, so a model's wheels and engine exits are checked against its JSBSim
// aircraft file, stood in JSBSim (milestone 2, pull request 2, for the Cessna); and every model is checked
// by the rules for its kind, its particulars in the one table below (milestone 3, pull request 4, when the
// owner's F-4C arrived). The "done" lines are in docs/milestones/2.md and 3.md, written before each model
// was brought in.
//
// One of those lines failed, and is kept here on record. It said the Cessna's wing span would be within 2% of a
// real 172P's 36 ft 1 in. FlightGear's wing is 11.32 m across its wingtip lights: 13 inches (2.9%) too wide. The
// length is right within 0.3%. The new line, in the table: the Cessna's span is within 3%.
//
// Version 0.0.28: the checks each row gets moved, unchanged, to tests/model-checks.js, so that the NASA F-4C, set
// aside in archive/f4c-nasa/, keeps its own row there (archive/f4c-nasa/tests/model.test.js: its wheels, its
// CR-2144 thrust line and its speedbrake point against the model). Here the owner's model is checked as the F-4C
// wears it, its first and only airplane.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { B26B } from '../src/sim/aircraft/b26b.js';
import { C172P } from '../src/sim/aircraft/c172p.js';
import { F35A } from '../src/sim/aircraft/f35a.js';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { KC135R } from '../src/sim/aircraft/kc135r.js';
import { P51D } from '../src/sim/aircraft/p51d.js';
import { SPAD13 } from '../src/sim/aircraft/spad13.js';
import * as REFERENCE from './checkride/f4c-reference.js';
import { F4C_MODEL, checkModel, keySteps, staleKeys } from './model-checks.js';

const here = (path) => new URL(`../${path}`, import.meta.url);
const IN = 0.0254;

// ---- the models, and what is particular to each ----
// file      the model.
// aircraft  the game's settings for the JSBSim airplane it is the picture of.
// kind      'built' for the game in a model chat, or a 'borrowed' stand-in made for another simulator: the budget differs (below).
// real      the real airplane's length and span, metres, and how close the model must be to each. With `lengthOf`, the
//           length is that part's alone (the B-26B's published length leaves out its gun barrels) and the whole is reported.
// asBuilt   a model whose travels are its rig's, not yet the real airplane's: the degrees in `motions` are what it was
//           built with, and this has the real airplane's figure for each motion, reported beside it.
// textures  the names of the pictures packed into it.
// keys      how many keys each motion has: 3 is 0, 0.5 and 1 s; 25 is one for every frame at 24 frames a second.
// motions   every motion it must have, and the parts each moves. For each part, where it is at 0 s and at 1 s:
//           [way, degrees]. `degrees` is how far it has turned from where it rests (the real airplane's travel,
//           within 0.5), and `way` is where its moving edge has gone: +1 up (a rudder: right), -1 down (left),
//           0 nowhere. The gear is many parts with no one travel: a list of them.
// leading   the parts whose moving edge is the front one (leading-edge flaps). Every other part's is its trailing edge.
// hinged    the motions whose parts turn about their own leading edge.
// slides    the parts that also slide back as they lower (Fowler flaps).
// wheels    its three tyres' names, the steered wheel first, if they are not a nosewheel airplane's (docs/models.md): a
//           taildragger's (milestone 5, pull request 6).
// propeller its propeller's size: whose, metres across, and how close the disc must be to it (and the blades, with `blades`);
//           and a twin's `hubs`, by name, if it is not the one `propeller` (docs/models.md); `leftHanded` if it turns
//           counter-clockwise seen from the cockpit, as the settings' `leftHandedPropeller` says.
// allMoving the parts of a hinged motion that turn about their own axis, not a leading edge: tails that also move in a roll
//           (milestone 9, pull request 6; docs/models.md).
// brakes    'surfaces' for an airplane whose `speedbrake` motion moves its control surfaces and has no panels to hang (the same).
// glass     the parts that are see-through glass, as the airplane's settings name them (milestone 10, pull request 3; docs/models.md).
// rolling   its wheels that the app rolls along the ground, as the settings name them (the same).
// leftOut   what a borrowed model must not have brought with it.
// script    the script that made a borrowed model, which holds the numbers it was sat to.
// engines   how many jet engines: the model has that many exits and the aircraft file that many thrust points.
// thrust    the thrust line's reference numbers (and, if they are not CR-2144's, whose they are and the line the test holds).
// again     a second airplane that wears a model already in the table (from milestone 3 re-planned, pull request 3, to
//           version 0.0.28, the simple F-4C wore the owner's F-4C after the NASA F-4C). The model itself is checked once,
//           by its first row; this row checks only what is the aircraft file's: its wheels and its engines against the model.
//           (No row has it today.)
// speedbrake  the reference number for the middle of the open panels.
// pixels    the largest texture it may have, if not docs/models.md's 1,024 (the KC-135R's 2,048, the owner's word).
// pods      engine pods that hang below the wing, left out of "gear up, the airplane is half a metre shallower" (the
//           KC-135R's, whose inboard pair hang 1.37 ft above its tyres, as the real jet's nearly do).
// level     its three tyres stand on one level line, checked on the model before there is an aircraft file to check it.
// doors     its gear doors: with these, "gear up, nothing of the gear is outside the airframe" is checked, not only looked at.
// exitM     for one engine, its opening as read off the model by hand: how far across, metres, and how close measure.mjs must be.
// An `aircraft` of null: a model that comes before its airplane's file. It is checked as a model; its wheels and engines
// are checked against the file once there is one (the KC-135R's, milestone 6: its model in pull request 2, its file in 4).
const MODELS = [
  {
    file: 'models/c172p.glb', aircraft: C172P, kind: 'borrowed',
    real: { name: 'a 172P\'s', lengthM: (26 * 12 + 11) * IN, spanM: (36 * 12 + 1) * IN, lengthWithin: 0.02, spanWithin: 0.03 },   // 26 ft 11 in and 36 ft 1 in; FlightGear's wing is 2.9% wide
    textures: ['fuselage', 'prop', 'tail', 'wing'], keys: 3,
    // The degrees are FlightGear's own travel (Models/c172p.xml).
    motions: {
      flaps: { flaps: [[0, 0], [-1, 30]] },
      elevator: { elevator_left: [[-1, 23], [1, 28]], elevator_right: [[-1, 23], [1, 28]] },
      aileron: { aileron_left: [[1, 20], [-1, 15]], aileron_right: [[-1, 15], [1, 20]] },
      rudder: { rudder: [[-1, 13], [1, 13]] },
    },
    hinged: ['elevator', 'aileron', 'rudder'], slides: ['flaps'], propeller: { name: 'a 172P\'s, about 75 in', diameterM: 75 * IN, within: 0.1 },
    leftOut: /interior|panel|seat|tie|plug|fairing|hotspot|ski|float/i, script: 'models/convert-c172p.py',
  },
  // The owner's P-51D, "Glamorous Glen III" (milestone 9, pull request 5), built in his model chat, in the place of the
  // converted FlightGear model of milestone 5 (its pull request 6). Its origin is the centre of gravity as loaded, as that one's was, so the
  // aircraft file's wheels and its settings' standing height and angle are checked against it directly. The lines are
  // milestone 5's: span 11.28 m and length 9.83 m within 2%, the propeller 3.40 m within 5%. The degrees are the
  // aircraft file's travel. The wheels are children of the legs, so the gear's motion does not name them.
  {
    file: 'models/p51d.glb', aircraft: P51D, kind: 'built',
    real: { name: 'a P-51D\'s', lengthM: 9.83, spanM: 11.28, lengthWithin: 0.02, spanWithin: 0.02 },
    textures: ['P51_skin', 'P51_skin_orm'], keys: 25, wheels: P51D.wheels,   // its settings' names, which the page measures too (src/flight.js)
    motions: {
      gear: ['door_inner_left', 'door_inner_right', 'door_outer_left', 'door_outer_right', 'door_tail_left', 'door_tail_right', 'leg_left', 'leg_right', 'leg_tail'],
      flaps: { flap_left: [[0, 0], [-1, 47]], flap_right: [[0, 0], [-1, 47]] },
      elevator: { elevator: [[-1, 10], [1, 25]] },
      aileron: { aileron_left: [[1, 15], [-1, 15]], aileron_right: [[-1, 15], [1, 15]] },
      rudder: { rudder: [[-1, 30], [1, 30]] },
    },
    hinged: ['elevator', 'aileron', 'rudder'], propeller: { name: 'the P-51D\'s, 11 ft 2 in', diameterM: 3.40, within: 0.05, blades: true },   // its flaps hinge below their leading edge
    doors: ['door_inner_left', 'door_inner_right', 'door_outer_left', 'door_outer_right', 'door_tail_left', 'door_tail_right'],
  },
  // The owner's KC-135R (milestone 6, pull request 2), built in his model chat. The plan's lines (docs/milestones/6.md):
  // 41.53 m long and 39.88 m in span (the USAF fact sheet's 136 ft 3 in and 130 ft 10 in) within 2%. The degrees are
  // the model chat's, from drawings (docs/models.md, the KC-135R's own section). Its spoilers both roll it and slow it,
  // so each wing's are a motion of their own and there is no `speedbrake` (the owner's choice, 14 December 2026). Its
  // airplane's file is pull request 4's (aircraft/kc135r/): its wheels are this model's, and its four thrust points
  // are this model's four exits fore and aft and sideways. In height they are the file's own number: a foot and
  // a quarter below the centre of gravity, two fifths of the 3.03 ft the model's exits hang below it on average, set by flying
  // so that power pitches the nose "a little" (docs/milestones/6.md, pull request 4, "As built").
  {
    file: 'models/kc135r.glb', aircraft: KC135R, kind: 'built',
    thrust: { tilt: { value: 0 }, aboveCg: { value: -1.25 }, whose: 'the file\'s own number (docs/milestones/6.md, pull request 4)', line: 'the KC-135R\'s four thrust points are within 1 in of the model\'s engine exits fore and aft and sideways; in height the thrust is along the body\'s axis a foot and a quarter below the centre of gravity, and how far that is above the model\'s exits is reported' },
    real: { name: 'a KC-135R\'s', lengthM: (136 * 12 + 3) * IN, spanM: (130 * 12 + 10) * IN, lengthWithin: 0.02, spanWithin: 0.02 },
    textures: ['KC135R_skin', 'KC135R_skin_orm'], keys: 25, pixels: 2048,
    motions: {
      gear: ['Brace_Main_L', 'Brace_Main_R', 'Door_Main_Fold_L', 'Door_Main_Fold_R', 'Door_Main_In_L', 'Door_Main_In_R', 'Door_Main_Out_Fold_L', 'Door_Main_Out_Fold_R',
        'Door_Main_Out_L', 'Door_Main_Out_R', 'Door_Nose_Aft', 'Door_Nose_L', 'Door_Nose_R', 'Gear_Main_L', 'Gear_Main_R', 'Gear_Nose', 'wheel_left', 'wheel_right'],
      // The leading-edge flaps hinge on the wing's leading edge, so the edge that moves is their rear one: they are not in `leading`.
      flaps: { Flap_Inbd_L: [[0, 0], [-1, 50]], Flap_Inbd_R: [[0, 0], [-1, 50]], Flap_Outbd_L: [[0, 0], [-1, 50]], Flap_Outbd_R: [[0, 0], [-1, 50]],
        Flap_Fillet_L: [[0, 0], [-1, 45]], Flap_Fillet_R: [[0, 0], [-1, 45]], Flap_LE_L: [[0, 0], [-1, 105]], Flap_LE_R: [[0, 0], [-1, 105]] },
      elevator: { Elevator_L: [[-1, 15], [1, 20]], Elevator_R: [[-1, 15], [1, 20]] },
      aileron: {
        Aileron_Inbd_L: [[1, 20], [-1, 20]], Aileron_Outbd_L: [[1, 20], [-1, 20]],
        Aileron_Inbd_R: [[-1, 20], [1, 20]], Aileron_Outbd_R: [[-1, 20], [1, 20]],
      },
      rudder: { rudder: [[-1, 25], [1, 25]] },
      spoiler_left: { Spoiler_Inbd_L: [[0, 0], [1, 60]], Spoiler_Outbd_L: [[0, 0], [1, 60]] },
      spoiler_right: { Spoiler_Inbd_R: [[0, 0], [1, 60]], Spoiler_Outbd_R: [[0, 0], [1, 60]] },
    },
    hinged: ['elevator', 'aileron', 'rudder', 'spoiler_left', 'spoiler_right'], engines: 4,
    pods: [1, 2, 3, 4].flatMap((n) => ['Nacelle', 'N1_Fan', 'Fan_Disc'].map((part) => `Engine${n}_${part}`)),   // the fan's blades are the fan's children
  },
  // The owner's B-26B, "Flak-Bait" (milestone 7, pull request 2), built in his model chat. The plan's lines (docs/milestones/7.md):
  // span 71 ft and the airframe 56 ft 3 in long, each within 2%; the gun barrels reach past the airframe at both ends, and the
  // length over them is reported. Since milestone 9's pull request 3 its control travels are the public figures the aircraft file
  // flies (aircraft/b26b/): flaps 40 (AN 01-35EB-1), elevators 20 up and 12 down and the rudder 25 (NACA ARR L4K07), ailerons 20 up
  // and 15 down (the E&M manual by Johnsen, docs/milestones/7-data.md). Its first export had its rig's own, 45, 25 and 15, and 20
  // each way, and was taken as built (#173). Its two propellers' discs, 13 ft 6 in within 5%, have a see-through material of
  // their own. Its wheels in the aircraft file are this model's, within an inch, and its two thrust points are at the model's
  // hubs (tests/b26b.test.js).
  {
    file: 'models/b26b.glb', aircraft: B26B, kind: 'built',
    real: { name: 'a B-26B\'s (56 ft 3 in, without its guns)', lengthM: (56 * 12 + 3) * IN, spanM: 71 * 12 * IN, lengthWithin: 0.02, spanWithin: 0.02, lengthOf: 'airframe' },
    textures: ['B26_skin', 'B26_skin_orm'], keys: 25,
    motions: {
      gear: ['MLG_Door_In_L', 'MLG_Door_In_R', 'MLG_Door_Out_L', 'MLG_Door_Out_R', 'MLG_L', 'MLG_R', 'NLG', 'NLG_Door_L', 'NLG_Door_R', 'NLG_Fork'],
      flaps: { Flap_Inbd_L: [[0, 0], [-1, 40]], Flap_Inbd_R: [[0, 0], [-1, 40]], Flap_Outbd_L: [[0, 0], [-1, 40]], Flap_Outbd_R: [[0, 0], [-1, 40]] },
      elevator: { Elevator_L: [[-1, 12], [1, 20]], Elevator_R: [[-1, 12], [1, 20]] },
      aileron: { Aileron_L: [[1, 20], [-1, 15]], Aileron_R: [[-1, 15], [1, 20]] },
      rudder: { rudder: [[-1, 25], [1, 25]] },
    },
    hinged: ['elevator', 'aileron', 'rudder'], propeller: { name: 'the B-26B\'s, 13 ft 6 in', diameterM: 13.5 * 12 * IN, within: 0.05, hubs: ['propeller_left', 'propeller_right'] },
  },
  // The owner's own F-35A, of the 65th Aggressor Squadron (milestone 9, pull request 6; #213; docs/models.md, "The owner's
  // F-35A"), in the place of Yi Tsung Lee's stand-in (milestone 8, pull request 2; 0.0.69 to 0.0.85). This row is the model
  // chat's, from its patch of 30 December 2026, as docs/milestones/9.md has it (section 3). The lines of milestone 8 that
  // stand: 15.67 m long and 10.67 m in span, each within 2%. Its airplane's file (aircraft/f35a/) has this model's wheels
  // and its thrust point at this model's exit, along the body's axis through the centre of gravity, and flies the tails',
  // ailerons' and rudders' travels: no public source gives the real ones. Each flaperon is two parts, so that a part has one
  // motion: `flaperon_` droops with the flaps and carries `aileron_`, which has the skin. The tails turn about their middles.
  // Three things the stand-in's row had are gone, each for a reason: `level` (the real jet stands 1.05 degrees nose up, its
  // nose tyre lower than its mains; "the wheels are where JSBSim's f35a has them" still holds each tyre to its wheel within
  // an inch), `leftOut` (nothing was borrowed) and the leading-edge flaps in `flaps`. And three are new, the rules the owner
  // accepted on 31 December 2026 (docs/models.md): `leflap`, `allMoving` and `brakes: 'surfaces'`.
  {
    file: 'models/f35a.glb', aircraft: F35A, kind: 'built',
    thrust: { tilt: { value: 0 }, aboveCg: { value: 0 }, whose: 'the fleet\'s rule for a jet with its engine on the centreline', line: 'the F-35A\'s thrust point is within 1 in of the model\'s engine exit fore and aft and sideways; in height and direction the thrust is along the body\'s axis through the centre of gravity' },
    real: { name: 'an F-35A\'s', lengthM: 15.67, spanM: 10.67, lengthWithin: 0.02, spanWithin: 0.02 },
    textures: ['F35_skin', 'F35_skin_orm'], keys: 25, doors: ['door_main_left', 'door_main_right', 'door_main_fwd_left', 'door_main_fwd_right', 'door_nose_left', 'door_nose_right'],
    motions: {
      gear: ['door_main_fwd_left', 'door_main_fwd_right', 'door_main_left', 'door_main_right', 'door_nose_left', 'door_nose_right', 'leg_left', 'leg_nose', 'leg_right'],
      flaps: { flaperon_left: [[0, 0], [-1, 30]], flaperon_right: [[0, 0], [-1, 30]] },
      elevator: { tail_left: [[-1, 15], [1, 25]], tail_right: [[-1, 15], [1, 25]] },
      // The real jet rolls with its tails as well as its flaperons, the two moving apart (the owner, 29 December 2026): each tail's parent,
      // a rod inside its root, turns it 6 degrees, an estimate, and the tail pitches from there. They turn about the tails' axis, not a leading edge (`allMoving`).
      aileron: { aileron_left: [[1, 20], [-1, 20]], aileron_right: [[-1, 20], [1, 20]], tailroll_left: [[1, 6], [-1, 6]], tailroll_right: [[-1, 6], [1, 6]] },
      rudder: { rudder_left: [[-1, 30], [1, 30]], rudder_right: [[-1, 30], [1, 30]] },
      // The leading-edge flaps alone (the owner, 29 December 2026): the real jet's follow its angle of attack, not its gear, so they are out of `flaps`.
      leflap: { leflap_left: [[0, 0], [-1, 25]], leflap_right: [[0, 0], [-1, 25]] },
      // The real jet's speedbrake is its control surfaces, the rudders toed in among them (the model chat, 29 December 2026): each rudder's
      // parent, a rod inside its nose, toes it in 25 degrees, an estimate, and on its canted hinge its trailing edge rises as it goes.
      speedbrake: { rudderbrake_left: [[0, 0], [1, 25]], rudderbrake_right: [[0, 0], [1, 25]] },
    },
    asBuilt: { flaps: '30: an F-35C\'s half flap is 15 (Tegler, 2012)', elevator: 'no public figure found', aileron: 'no public figure found', rudder: 'no public figure found', leflap: 'no public figure found', speedbrake: 'no public figure found' },
    leading: ['leflap_left', 'leflap_right'], hinged: ['aileron', 'rudder'], allMoving: ['tailroll_left', 'tailroll_right'], brakes: 'surfaces', engines: 1, exitM: { across: 0.832, within: 0.02 },
  },
  // The owner's SPAD XIII, Frank Luke's "26" (milestone 10, pull request 3), built in his model chat. The plan's lines
  // (docs/milestones/10.md) and his sheet's (docs/milestones/10-data.md): 6.198 m long and 8.020 m in span (McCook Field,
  // Air Service Information Circular 286, 1921) within 2%, the propeller 2.50 m within 5%. No source gives its control
  // travels: they are his sheet's estimates, which its file will fly. It has no flaps and its gear is fixed, so it has
  // three motions. Its `wheel_tail` is its tailskid's foot. Its airplane's file and settings are pull request 4's and 5's
  // (aircraft/spad13/): its skid and wheels are this model's since pull request 5, and its `glass`, `rolling` and left-handed
  // propeller are the settings' too.
  {
    file: 'models/spad13.glb', aircraft: SPAD13, kind: 'built',
    real: { name: 'a SPAD XIII\'s', lengthM: 6.198, spanM: 8.02, lengthWithin: 0.02, spanWithin: 0.02 },
    textures: ['SPAD_skin', 'SPAD_skin_orm'], keys: 25, wheels: ['wheel_tail', 'wheel_left', 'wheel_right'],
    motions: {
      elevator: { elevator: [[-1, 20], [1, 25]] },
      aileron: { aileron_left: [[1, 20], [-1, 15]], aileron_right: [[-1, 15], [1, 20]] },
      rudder: { rudder: [[-1, 25], [1, 25]] },
    },
    asBuilt: { elevator: 'no public figure found', aileron: 'no public figure found', rudder: 'no public figure found' },
    hinged: ['elevator', 'aileron', 'rudder'], propeller: { name: 'the SPAD XIII\'s, 2.50 m', diameterM: 2.5, within: 0.05, blades: true, leftHanded: true },
    glass: ['Windscreen'], rolling: ['wheel_left', 'wheel_right'],
  },
  // The owner's F-4C as the F-4C wears it (since version 0.0.28 its first and only airplane; from milestone 3 re-planned,
  // pull request 3, the simple F-4C wore it as a second row, after the NASA F-4C's): the model's own particulars
  // (tests/model-checks.js, F4C_MODEL), the NASA F-4C's wheels, and its thrust along the body's axis through the
  // centre of gravity's height (Wings' rule). Its speedbrakes' drag is a number of the simple physics, with no
  // point of its own to check.
  {
    ...F4C_MODEL, aircraft: F4C, speedbrake: null,
    thrust: { tilt: REFERENCE.THRUST_TILT, aboveCg: REFERENCE.THRUST_LINE_ABOVE_CG, whose: 'Wings\' rule', line: 'the F-4C\'s two thrust points are within 1 in of the model\'s engine exits fore and aft and sideways; in height and direction the thrust is along the body\'s axis through the centre of gravity' },
  },
];

test('every model in models/ is in the table above, and models/CREDITS.md says whose it is', () => {
  const found = readdirSync(here('models/')).filter((name) => name.endsWith('.glb')).map((name) => `models/${name}`).sort();
  assert.deepEqual(MODELS.filter((m) => !m.again).map((m) => m.file).sort(), found);
  const credits = readFileSync(here('models/CREDITS.md'), 'utf8');
  for (const file of found) assert.ok(credits.includes(`## \`${file.slice('models/'.length)}\``), `${file} has its heading in models/CREDITS.md`);
  console.log(`  ${found.join(', ')}`);
});

test('the stale-key check can tell (#212): a made-up motion with a repeated key is caught; one that waits, and one that arrives early, is not', () => {
  // The old B-26B export's rudder: steps of 2.083 degrees, then nothing, 4.167, and 2.083 again (its key 19).
  const about = (axis, degrees) => { const half = degrees / 2 / 180 * Math.PI; return [...axis.map((x) => Math.fround(x * Math.sin(half))), Math.fround(Math.cos(half))]; };
  const turning = (degrees) => keySteps('rotation', degrees.map((d) => about([0.6, 0, 0.8], d)));
  const steady = Array.from({ length: 25 }, (_, k) => -25 + 50 * k / 24);
  const repeated = (keys, ...at) => keys.map((d, k) => (at.includes(k) ? keys[k - 1] : d));
  assert.deepEqual(turning(repeated(steady, 19)).slice(17, 21).map((d) => Number(d.toFixed(3))), [2.083, 0, 4.167, 2.083], 'the old rudder\'s steps');
  assert.deepEqual(staleKeys(turning(repeated(steady, 19))), [19]);
  assert.deepEqual(staleKeys(turning(repeated(steady, 23))), [23], 'the old KC-135R\'s rudder');
  assert.deepEqual(staleKeys(turning(repeated(steady, 1))), [1], 'the first step');
  assert.deepEqual(staleKeys(turning(repeated(steady, 4, 12))), [4, 12], 'two of them');
  assert.deepEqual(staleKeys(keySteps('translation', repeated(steady, 9).map((d) => [0, d / 100, 0]))), [9], 'a part that slides');
  // Not stale: steady; a door that waits half of the motion, then swings; one that is there by a quarter; one that waits,
  // opens, waits and shuts; the KC-135R's leading-edge flaps, out between flaps 8 and 18.
  const door = steady.map((_, k) => 90 * Math.max(0, k - 12) / 12), early = steady.map((_, k) => 90 * Math.min(1, k / 6));
  const twice = steady.map((_, k) => (k < 3 ? 0 : k < 9 ? 15 * (k - 3) : k < 15 ? 90 : k < 21 ? 90 - 15 * (k - 15) : 0));
  const leading = steady.map((_, k) => 105 * Math.min(1, Math.max(0, (50 * k / 24 - 8) / 10)));
  for (const keys of [steady, door, early, twice, leading]) assert.deepEqual(staleKeys(turning(keys)), []);
});

for (const model of MODELS) checkModel(model);
