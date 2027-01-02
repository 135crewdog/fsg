// The game's settings for the SPAD XIII (aircraft/spad13/spad13.xml): the fleet's sixth airplane, Frank Luke's "26",
// a file of numbers on the shared simple physics and control run (aircraft/simple/). New in FSG, milestone 10
// (docs/milestones/10.md, pull request 4), after the P-51D's settings (p51d.js); the F-4C's (f4c.js) say at more
// length what each setting is.
//
// Flown headless in the air from pull request 4 (tests/spad13.test.js) and on its wheels and skid from pull request
// 5 (tests/spad13-ground.test.js). Not yet in the app's list (src/sim/aircraft/list.js): the app is pull request
// 6's, which gives it what the menu and the starts in the air read (`tab`, `starts`).
//
// As the real one (the owner, 2 January 2027): no flaps, fixed gear, no brakes and no trim. So the game's gear,
// flaps, speedbrake and brake controls go nowhere, it has no Trim button's control and no Advanced Trim, and it has
// no flap settings.
import { WINGS_CRASH_FPM } from '../rules.js';

const DEG = Math.PI / 180;

export const SPAD13 = {
  /** JSBSim's name for it: aircraft/spad13/spad13.xml. */
  model: 'spad13',
  /** FSG's own: its files are in the repo's aircraft/ folder. */
  own: true,
  /** How JSBSim steps it forward: the F-4C's rule, for the F-4C's reason (f4c.js). One physics, one way of stepping it. */
  stepping: [3, 3, 3, 4],
  /** The files JSBSim reads to load it, relative to the repo's root. tests/spad13.test.js shows each is needed. */
  files: [
    'aircraft/spad13/spad13.xml',
    'aircraft/spad13/Engines/HS8Be.xml',
    'aircraft/spad13/Engines/direct.xml',
    'aircraft/simple/aero.xml',
    'aircraft/simple/controls.xml',
  ],
  /** Its picture: the owner's own model, Frank Luke's "26", built to docs/models.md (milestone 10, pull request 3; models/CREDITS.md), as the app's page finds it. */
  glb: './models/spad13.glb',
  /** The model's skid's foot and its two tyres, the steered one first (docs/models.md): a taildragger's. */
  wheels: ['wheel_tail', 'wheel_left', 'wheel_right'],
  /** Its propeller turns counter-clockwise seen from the cockpit, as the geared Hispano-Suiza turned it (docs/models.md; src/render/aircraft.js). */
  leftHandedPropeller: true,
  /** Its windscreen is real glass, seen through (the same). */
  glass: ['Windscreen'],
  /** Its main wheels roll along the ground, each while it is on it (the same). */
  rolling: ['wheel_left', 'wheel_right'],
  /**
   * Height of its centre of gravity above the ground when it stands on its wheels and skid, ft (read back from a
   * parked flight; tests/model.test.js holds it). On the model's wheels and skid, its legs longer by what they give
   * under its weight (milestone 10, pull request 5).
   */
  standingFt: 3.969,
  /** How far its nose is up as it stands there, degrees (read back the same way): a taildragger's, the model's. */
  standingPitchDeg: 14.69,
  /** A taildragger: a flight on the ground starts at its standing angle, not level (p51d.js). */
  startsNoseUp: true,
  /**
   * For a flight started in the air: the angle of attack, degrees, at which JSBSim's own trim stops looking for
   * level flight. Its stall angle, the fuselage's, as JSBSim's angle of attack is (the wing's 15.34 less the 3.5 it
   * is set at: the file's incidence). Left alone JSBSim looks as far as 20 degrees, where this wing is fully
   * stalled, and gives up on a slow start (kc135r.js says why at more length). It changes nothing in a flight.
   */
  trimsToDeg: 11.84,
  /**
   * Which JSBSim command each of the game's controls drives (f4c.js has them). One throttle, one engine. The gear,
   * the flaps, the speedbrakes and the brakes drive nothing: it has none of them, and the app shows no button for
   * a control that goes nowhere. The pilot's rudder as the F-4C has it. No Trim button: it has no `trim` control.
   */
  controls: {
    pitch: { to: ['fcs/elevator-cmd-norm'], sign: -1 },   // JSBSim: positive is nose down
    roll: { to: ['fcs/aileron-cmd-norm'], sign: 1 },
    throttle: { to: ['fcs/throttle-cmd-norm'] },
    gear: { to: [] },
    flaps: { to: [] },
    speedbrake: { to: [] },
    brake: { to: [] },
    rudder: { to: ['fcs/pilot-rudder-cmd-norm'], sign: -1 },   // the control run's own, in JSBSim's sense: positive is nose left
  },
  /** How the tilt's stick is sent: the fleet's way, pitch straight and roll through the softer middle (f4c.js). */
  stick: { pitch: 'straight', roll: 'gentle' },
  /**
   * The copilot (src/sim/assists.js): no trimming at all (the owner, 2 January 2027: "No trim at all"), so no
   * `copilotTrim`, and the phone level holds its one trim speed, 90 knots, his own; Wings' feet in the air, holding
   * the slip the pilot's rudder asks for; his feet on the ground (`groundFeet`), which hold the heading on the
   * wheels with the slider centred and only resist the swing with it moved (`steadies`: the P-51D's 0.35, a
   * taildragger's, flown on its skid in pull request 5: tests/spad13-ground.test.js). `knots` and `heightFt` say where the trim speed is checked.
   */
  assists: {
    trim: { knots: 90, heightFt: 2000, sets: [['fcs/pitch-trim-cmd-norm', 0]] },
    feet: { to: 'fcs/rudder-cmd-norm', sign: -1, slip: { power: 'simple/rudder-power', stiffness: 'simple/yaw-stiffness' } },
    groundFeet: { to: 'fcs/copilot-pedals-cmd-norm', sign: -1, steadies: 0.35 },
  },
  /**
   * The buffet the chase camera shakes with near the stall (src/sim/buffet.js), by the wing's angle: the angle of
   * attack, which is the fuselage's, plus how far the wing is set nose-up on it.
   *   fullDeg    15.34: its stall angle (the aircraft file's stall speed and lift slope; tests/spad13.test.js reads
   *              it back from JSBSim)
   *   onsetDeg   13.65: the wing's angle in level flight 3 knots above its 50 knot stall, 15.34 x (50 / 53) squared.
   *              Little warning: a sharp stall ("brutal stalls", the plan). The owner's phone is its test.
   *   setDeg     3.5: the file's wing incidence
   */
  buffet: { onsetDeg: 13.65, fullDeg: 15.34, setDeg: 3.5 },
  /** A name for each wheel and airframe contact point, in the aircraft file's order (tests/spad13.test.js checks it against the file). The skid is first: it is the steered one. Then the points of its airframe that reach the ground first, the model's (pull request 5; tests/spad13-ground.test.js). */
  contacts: ['tail skid wheel', 'left main wheel', 'right main wheel', 'propeller', 'nose', 'belly', 'left wingtip', 'right wingtip', 'left upper wingtip', 'right upper wingtip', 'top of the upper wing', 'top of the rudder'],
  /** The crash line: closing with the ground faster than this at a touch is a hard impact. Wings' 8 m/s, one rule for every airplane. */
  crash: { closingFpm: WINGS_CRASH_FPM },
  /**
   * Limits, reported and not enforced (src/sim/rules.js), both estimates: no primary figure exists (the plan; the
   * owner's sheet, docs/milestones/10-data.md, section 8): 5 g and 165 knots.
   */
  limits: { g: 5, knots: 165 },
  /**
   * The model's moving parts (src/render/surfaces.js), as the P-51D's: JSBSim's own position of each part as the
   * shared control run leaves it. It has no gear motion and no flaps (docs/models.md). The angles are the aircraft
   * file's travel: the elevator 20 degrees trailing edge down (JSBSim's positive) to 25 up, the ailerons 17.5 each
   * way (the left less the right: 35), the rudder 25 each way.
   */
  surfaces: {
    elevator: { from: 'fcs/elevator-pos-rad', at: [20 * DEG, 0, -25 * DEG] },
    aileron: { from: 'fcs/left-aileron-pos-rad', minus: 'fcs/right-aileron-pos-rad', at: [-35 * DEG, 0, 35 * DEG] },
    rudder: { from: 'fcs/rudder-pos-rad', at: [25 * DEG, 0, -25 * DEG] },
  },
  /**
   * The propeller's speed, for the picture: a JSBSim number sent beside every state (src/sim/flight-run.js). The
   * airplane's own system works it out from the throttle's engine (aircraft/spad13/spad13.xml, "Propeller").
   */
  propellerRpm: 'fcs/propeller-rpm',
  /**
   * The power the game shows: the engine's own gauge, its tachometer, per cent of the Hispano-Suiza's 2,300 rpm
   * (p51d.js). It is JSBSim's spool (Engines/HS8Be.xml: 26% at idle, 100% at full power), so the spool-up shows. At
   * its idle reading (`idle`, HS8Be.xml's idlen2) the HUD writes IDLE; it has no MIL setting, so its full power
   * stays "RPM 100%".
   */
  gauge: { label: 'RPM', from: 'propulsion/engine[0]/n2', idle: 26 },
};
