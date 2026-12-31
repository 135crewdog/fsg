// The game's settings for the B-26B Marauder, "Flak-Bait" (aircraft/b26b/b26b.xml): the fleet's fourth airplane, a
// file of numbers on the shared simple physics and control run (aircraft/simple/). New in FSG, milestone 7
// (docs/milestones/7.md, pull request 3), after the F-4C's settings (f4c.js), which say at more length what each
// setting is.
//
// Flown headless in the air (tests/b26b.test.js) since pull request 3 and on its wheels (tests/b26b-ground.test.js)
// since pull request 4. In the app since 0.0.65 (pull request 5): fourth in the picker (src/sim/aircraft/list.js).
import { WINGS_CRASH_FPM } from '../rules.js';

const DEG = Math.PI / 180;

export const B26B = {
  /** JSBSim's name for it: aircraft/b26b/b26b.xml. */
  model: 'b26b',
  /** FSG's own: its files are in the repo's aircraft/ folder. */
  own: true,
  /** How JSBSim steps it forward: the F-4C's rule, for the F-4C's reason (f4c.js). One physics, one way of stepping it. */
  stepping: [3, 3, 3, 4],
  /** The files JSBSim reads to load it, relative to the repo's root. tests/b26b.test.js shows each is needed. */
  files: [
    'aircraft/b26b/b26b.xml',
    'aircraft/b26b/Engines/R2800.xml',
    'aircraft/b26b/Engines/direct.xml',
    'aircraft/simple/aero.xml',
    'aircraft/simple/controls.xml',
  ],
  /**
   * Its picture: the owner's own model, "Flak-Bait", built to docs/models.md and taken as built (milestone 7, pull
   * request 2; models/CREDITS.md; what it wants corrected is issue #173), as the app's page finds it. Its three
   * tyres are the handoff's usual names (wheel_nose, wheel_left, wheel_right); its two propellers are
   * `propeller_left` and `propeller_right`, which the app turns together (src/render/aircraft.js).
   */
  glb: './models/b26b.glb',
  /** Height of its centre of gravity above the ground when it stands on its three wheels, ft (read back from a parked flight). The owner's model's (models/b26b.glb): its origin stands 7.70 ft up. */
  standingFt: 7.7,
  /** How far its nose is up as it stands there, degrees (read back the same way): level, as the model is drawn. */
  standingPitchDeg: 0,
  /**
   * For a flight started in the air, which only the tests do (the game starts every flight parked): the angle of
   * attack, degrees, at which JSBSim's own trim stops looking for level flight. Its stall angle, the fuselage's,
   * as JSBSim's angle of attack is (the wing's 14.87 less the 4.5 it is set at: the file's incidence). Left alone
   * JSBSim looks as far as 20 degrees, where this wing is fully stalled, and gives up on a slow start (kc135r.js
   * says why at more length). It changes nothing in a flight.
   */
  trimsToDeg: 10.37,
  /**
   * Which JSBSim command each of the game's controls drives (f4c.js has the nine). The one throttle works both
   * engines. No speedbrakes: that control drives nothing, and the app shows no button for it. The pilot's rudder,
   * the Trim button and the Brakes button's one command as the F-4C has them.
   */
  controls: {
    pitch: { to: ['fcs/elevator-cmd-norm'], sign: -1 },   // JSBSim: positive is nose down
    roll: { to: ['fcs/aileron-cmd-norm'], sign: 1 },
    throttle: { to: ['fcs/throttle-cmd-norm', 'fcs/throttle-cmd-norm[1]'] },
    gear: { to: ['gear/gear-cmd-norm'] },
    flaps: { to: ['fcs/flap-cmd-norm'] },
    speedbrake: { to: [] },
    brake: { to: ['fcs/brakes-cmd-norm'] },   // the control run's own: it works both of JSBSim's wheel brakes from it
    rudder: { to: ['fcs/pilot-rudder-cmd-norm'], sign: -1 },   // the control run's own, in JSBSim's sense: positive is nose left
    trim: { to: [] },   // the copilot's to read
  },
  /** How the tilt's stick is sent: the fleet's way, pitch straight and roll through the softer middle (f4c.js). */
  stick: { pitch: 'straight', roll: 'gentle' },
  /**
   * Its flap settings, from up to fully down: Up, 10, 20, 30 and 40 degrees, each where the flaps are of their 40
   * (the owner, 22 December 2026: "Set the flaps the way the airplane is intended to fly"; the flight manual names
   * them in degrees, 30 for takeoff and 40 full: docs/milestones/7.md, section 1). The real lever has no notches:
   * its pilot stops the flaps by the gauge. Every flight starts at 30, the manual's takeoff setting. The rocker
   * reads them as angles, as the KC-135R's does (#138).
   */
  flaps: {
    settings: [{ at: 0, reads: 'Up' }, { at: 0.25, reads: '10°' }, { at: 0.5, reads: '20°' }, { at: 0.75, reads: '30°' }, { at: 1, reads: '40°' }],
    takeoff: 3,
  },
  /**
   * The copilot (src/sim/assists.js), as on the F-4C (f4c.js): no trimming of his own on Simple Trim, where the
   * trim speeds are the airplane's rigging (174 knots clean, 145 at 10 degrees, 135 at 20 and 122 with gear and
   * flaps 40: the owner, 22 December 2026; 130 at 30, approved with the plan); Wings' feet in the air, holding the
   * slip the pilot's rudder asks for; his feet on the ground, which steady nothing while the pilot steers (a
   * nosewheel airplane: the F-4C's number); and Advanced Trim on a flight started with it, its takeoff trim the
   * flaps 30 trim speed and a slowest trim speed for each of the five settings. `knots` and `heightFt` say where
   * the clean trim speed is checked.
   */
  assists: {
    trim: { knots: 174, heightFt: 2000, sets: [['fcs/pitch-trim-cmd-norm', 0]] },
    feet: { to: 'fcs/rudder-cmd-norm', sign: -1, slip: { power: 'simple/rudder-power', stiffness: 'simple/yaw-stiffness' } },
    groundFeet: { to: 'fcs/copilot-pedals-cmd-norm', sign: -1, steadies: 0 },
    copilotTrim: {
      on: 'fcs/copilot-trim-on', to: 'fcs/copilot-trim-norm', stick: 'fcs/elevator-cmd-norm',
      takeoff: { knots: 'simple/trim-speed-flaps-30-kt', flaps: 0.75 },
      slowest: [[0, 'copilot/slowest-trim-kt'], [0.25, 'copilot/slowest-trim-flaps-10-kt'], [0.5, 'copilot/slowest-trim-flaps-20-kt'],
        [0.75, 'copilot/slowest-trim-flaps-30-kt'], [1, 'copilot/slowest-trim-flaps-40-kt']],
    },
  },
  /**
   * The buffet the chase camera shakes with near the stall (src/sim/buffet.js), by the wing's angle: the angle of
   * attack, which is the fuselage's, plus how far the wing is set nose-up on it.
   *   fullDeg    14.9: its stall angle (the aircraft file's stall speed and lift slope; tests/b26b.test.js reads
   *              it back from JSBSim)
   *   onsetDeg   13.0: the wing's angle in level flight 7% above its 107 knot stall, 14.9 over 1.07 squared, the
   *              KC-135R's rule (Reasoned: no source read for a B-26's stall warning; the owner's phone is its
   *              test in pull request 5).
   *   setDeg     4.5: the wing's incidence in the aircraft file's metrics (the test checks the two agree). So the
   *              shake is full with the nose 10.4 degrees above the flight path, and begins at 8.5.
   */
  buffet: { onsetDeg: 13.0, fullDeg: 14.9, setDeg: 4.5 },
  /**
   * A name for each wheel and airframe contact point, in the aircraft file's order (tests/b26b-ground.test.js
   * checks it against the file). The nosewheel is first: it is the steered wheel. The points of its airframe are
   * the owner's model's (milestone 7, pull request 4): each propeller has two, the foot of the circle its tips
   * turn in and a point of that circle 30 degrees round it outboard, which is lowest when it arrives banked.
   */
  contacts: ['nose wheel', 'left main wheel', 'right main wheel', 'left propeller', 'right propeller',
    'left propeller (outboard)', 'right propeller (outboard)', 'nose', 'belly', 'belly (aft)', 'left wingtip', 'right wingtip',
    'tail underside', 'tail guns', 'left stabilizer tip', 'right stabilizer tip', 'top of the fin', 'top of the fuselage'],
  /** The crash line: closing with the ground faster than this at a touch is a hard impact. Wings' 8 m/s, one rule for every airplane. */
  crash: { closingFpm: WINGS_CRASH_FPM },
  /**
   * Limits, reported and not enforced (src/sim/rules.js): 3.0 g, an estimate (the flight manual prohibits
   * aerobatics and gives no figure: docs/milestones/7.md, section 3), and 307 knots, the manual's dive limit (353
   * mph, p. 54, by the plan).
   */
  limits: { g: 3, knots: 307 },
  /**
   * The model's moving parts (src/render/surfaces.js), as the F-4C's: JSBSim's own position of each part as the
   * shared control run leaves it. The angles are the aircraft file's travel: the elevator 12 degrees trailing edge
   * down (JSBSim's positive) to 20 up, the ailerons 17.5 each way (the left less the right: 35), the rudder 25 each
   * way. Each plays the whole of the model's own motion, whose travels are its rig's (25 up and 15 down, 20 each
   * way, 25, and 45 of flap: issue #173): "the picture plays the model's own motions" (the plan, section 2).
   */
  surfaces: {
    gear: { from: 'gear/gear-pos-norm', at: [0, 0.5, 1] },
    flaps: { from: 'fcs/flap-pos-norm', at: [0, 0.5, 1] },
    elevator: { from: 'fcs/elevator-pos-rad', at: [12 * DEG, 0, -20 * DEG] },
    aileron: { from: 'fcs/left-aileron-pos-rad', minus: 'fcs/right-aileron-pos-rad', at: [-35 * DEG, 0, 35 * DEG] },
    rudder: { from: 'fcs/rudder-pos-rad', at: [25 * DEG, 0, -25 * DEG] },
  },
  /**
   * The propellers' speed, for the picture: a JSBSim number sent beside every state (src/sim/flight-run.js), as the
   * P-51D's is. The airplane's own systems work it out from the first engine (aircraft/b26b/b26b.xml, "Propeller"):
   * a propeller on the simple physics has no speed of its own, and the app turns both at the one speed.
   */
  propellerRpm: 'fcs/propeller-rpm',
  /**
   * The power the game shows: the engine's own gauge, its tachometer, per cent of the R-2800's 2,700 rpm (every
   * airplane names its own, f4c.js). It is JSBSim's spool (Engines/R2800.xml: 30% at idle, 800 rpm, and 100% at
   * full power), so the spool-up shows. At its idle reading (`idle`, R2800.xml's idlen2) the HUD writes IDLE once
   * the spool is there; it has no MIL setting, so its full power reads "RPM 100%", as the P-51D's does.
   */
  gauge: { label: 'RPM', from: 'propulsion/engine[0]/n2', idle: 30 },
  /**
   * A flight started in the air (src/sim/starts.js; milestone 8.5, pull request 5; the owner, 25 December 2026): in
   * cruise it starts at this calibrated speed, knots, the speed the phone level holds clean on Simple Trim, the owner's own. A start on final is at
   * `tab.approach`, below. tests/speeds.test.js holds it to its card in docs/speeds.md.
   */
  starts: { cruiseKt: 174 },
  /**
   * What the menu's Airplane tab says of it (src/ui/airplane.js; milestone 7.1, pull request 4): its name,
   * the speeds the pilot takes action on, knots (the owner, 23 December 2026: "When to lift the nose. When to let the
   * airplane fly rather than hold it on the runway. The speed to fly down final"), and a line on what it is
   * and how it is painted (his wording of 31 December 2026, #220).
   * Rotate is at the takeoff flaps and approach with gear and full flaps, his own speeds both.
   * tests/speeds.test.js holds them to its card in docs/speeds.md.
   */
  tab: { name: 'B-26B Marauder', rotate: 78, approach: 122, paint: 'WWII twin-engine medium bomber. Painted as “Flak-Bait” of the 322nd Bomb Group, veteran of more than 200 missions.' },
};
