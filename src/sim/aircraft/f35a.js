// The game's settings for the F-35A Lightning II (aircraft/f35a/f35a.xml): the fleet's fifth airplane and its only
// fly-by-wire one. New in FSG, milestone 8 (docs/milestones/8.md, pull request 3), after the F-4C's settings
// (f4c.js), which say at more length what each setting is.
//
// So far it is the airframe alone, flown directly and headless (tests/f35a.test.js): its FCS is pull request 4's,
// its wheels' work pull request 5's, and it is not in the app's list until pull request 6.
import { WINGS_CRASH_FPM } from '../rules.js';

const DEG = Math.PI / 180;

export const F35A = {
  /** JSBSim's name for it: aircraft/f35a/f35a.xml. */
  model: 'f35a',
  /** FSG's own: its files are in the repo's aircraft/ folder. */
  own: true,
  /** How JSBSim steps it forward: the F-4C's rule, for the F-4C's reason (f4c.js). One physics, one way of stepping it. */
  stepping: [3, 3, 3, 4],
  /** The files JSBSim reads to load it, relative to the repo's root. tests/f35a.test.js shows each is needed. */
  files: [
    'aircraft/f35a/f35a.xml',
    'aircraft/f35a/Engines/F135.xml',
    'aircraft/f35a/Engines/direct.xml',
    'aircraft/simple/aero.xml',
    'aircraft/simple/controls.xml',
  ],
  /**
   * Its picture: a stand-in until the owner builds his own, "Low poly 1:1 USAF F35A" by Yi Tsung Lee, CC BY 4.0,
   * converted by models/convert-f35a.py (milestone 8, pull request 2; models/CREDITS.md).
   */
  glb: './models/f35a.glb',
  /** Height of its centre of gravity above the ground when it stands on its three wheels, ft (read back from a parked flight). The model's tyres are 7.16 and 7.18 ft below its origin. */
  standingFt: 7.164,
  /** How far its nose is up as it stands there, degrees (read back the same way): level, as the model is drawn, but for the legs' give. */
  standingPitchDeg: 0.06,
  /**
   * For a flight started in the air, which only the tests do: the angle of attack, degrees, at which JSBSim's own
   * trim stops looking for level flight. The limit the FCS will hold it to, 30 degrees, a little short of its
   * stall (32.5). Left alone JSBSim looks as far as 20 degrees, and a start slower than that takes gives up
   * (kc135r.js says why at more length). It changes nothing in a flight.
   */
  trimsToDeg: 30,
  /**
   * Which JSBSim command each of the game's controls drives (f4c.js has the nine). Flown directly, for now: the
   * pitch and roll sticks are the shared control run's. The flaps have a command of their own until the FCS moves
   * them with the gear (pull request 4), and the tests move the two together. No Trim button: a fly-by-wire
   * airplane has no trim.
   */
  controls: {
    pitch: { to: ['fcs/elevator-cmd-norm'], sign: -1 },   // JSBSim: positive is nose down
    roll: { to: ['fcs/aileron-cmd-norm'], sign: 1 },
    throttle: { to: ['fcs/throttle-cmd-norm'] },
    gear: { to: ['gear/gear-cmd-norm'] },
    flaps: { to: ['fcs/flap-cmd-norm'] },
    speedbrake: { to: ['fcs/speedbrake-cmd-norm'] },
    brake: { to: ['fcs/brakes-cmd-norm'] },   // the control run's own: it works both of JSBSim's wheel brakes from it
    rudder: { to: ['fcs/pilot-rudder-cmd-norm'], sign: -1 },   // the control run's own, in JSBSim's sense: positive is nose left
  },
  /** How the tilt's stick is sent: the fleet's way, pitch straight and roll through the softer middle (f4c.js). */
  stick: { pitch: 'straight', roll: 'gentle' },
  /** Its flaps, up and down: they are down with the gear, so every flight starts with them down. No lever in the app (pull request 6). */
  flaps: {
    settings: [{ at: 0, reads: 'Up' }, { at: 1, reads: 'Down' }],
    takeoff: 1,
  },
  /** Where MIL is on the game's throttle, 0 to 1: beyond it is the afterburner. The aircraft file's throttle system has the same number (fcs/mil-throttle-norm); tests/f35a.test.js holds the two together. */
  mil: 0.8,
  /** A jet: the HUD shows its power as a jet's (src/hud.js). */
  jet: true,
  /**
   * The power the game shows: a tachometer, per cent of the F135's own speed, as the F-4C's (the plan, section 4,
   * "Gauge": approved with it). JSBSim's spool (Engines/F135.xml: 60% at idle, 100% at MIL); with any afterburner
   * lit the HUD writes "AB nn%".
   */
  gauge: { label: 'RPM', from: 'propulsion/engine[0]/n2', idle: 60, mil: 100 },
  /**
   * The tests' stand-in for the FCS that is not built yet (pull request 4, which takes this away: a fly-by-wire
   * airplane has no copilot): the analog airplanes' copilot, as far as flying the bare airframe needs him. He holds
   * JSBSim's pitch trim at nothing, so the trim speed is the file's rigging (350 knots clean; `knots` and
   * `heightFt` say where that is checked), and his feet keep it coordinated in the air.
   */
  assists: {
    trim: { knots: 350, heightFt: 2000, sets: [['fcs/pitch-trim-cmd-norm', 0]] },
    feet: { to: 'fcs/rudder-cmd-norm', sign: -1, slip: { power: 'simple/rudder-power', stiffness: 'simple/yaw-stiffness' } },
  },
  /**
   * The buffet the chase camera shakes with (src/sim/buffet.js), by the angle of attack: from 20 degrees, full at
   * 26, the real jet's "heavy buffet" band (the plan, section 4). So nothing on final, at 13 degrees, and all of
   * it at the FCS's limit. The owner's phone is its test (pull request 6).
   */
  buffet: { onsetDeg: 20, fullDeg: 26 },
  /** A name for each wheel, in the aircraft file's order. The nosewheel is first: it is the steered wheel. The points of its airframe are pull request 5's. */
  contacts: ['nose wheel', 'left main wheel', 'right main wheel'],
  /** The crash line: closing with the ground faster than this at a touch is a hard impact. Wings' 8 m/s, one rule for every airplane. */
  crash: { closingFpm: WINGS_CRASH_FPM },
  /**
   * Limits, reported and not enforced (src/sim/rules.js): 9 g and 700 knots (Flightglobal, 2013: "rated at 9g", and "a maximum
   * speed of 700 knots calibrated airspeed"), and 300 knots with the gear down (The Aviationist): the plan, section 4.
   */
  limits: { g: 9, knots: 700, gear: { knots: 300, g: 9 } },
  /**
   * The model's moving parts (src/render/surfaces.js), as the F-4C's: JSBSim's own position of each part as the
   * shared control run leaves it. The angles are the aircraft file's travel and the model's: the tails 15 degrees
   * trailing edge down (JSBSim's positive) to 25 up, the flaperons 20 each way (the left less the right: 40), the
   * rudders 30 each way. No speedbrake: the model has no panels to show.
   */
  surfaces: {
    gear: { from: 'gear/gear-pos-norm', at: [0, 0.5, 1] },
    flaps: { from: 'fcs/flap-pos-norm', at: [0, 0.5, 1] },
    elevator: { from: 'fcs/elevator-pos-rad', at: [15 * DEG, 0, -25 * DEG] },
    aileron: { from: 'fcs/left-aileron-pos-rad', minus: 'fcs/right-aileron-pos-rad', at: [-40 * DEG, 0, 40 * DEG] },
    rudder: { from: 'fcs/rudder-pos-rad', at: [30 * DEG, 0, -30 * DEG] },
  },
};
