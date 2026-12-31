// The game's settings for the P-51D Mustang (aircraft/p51d/p51d.xml): the fleet's second airplane, a file of numbers
// on the shared simple physics and control run (aircraft/simple/). New in FSG, milestone 5 (docs/milestones/5.md,
// pull request 3), after the F-4C's settings (f4c.js), which say at more length what each setting is.
//
// In the app's list (src/sim/aircraft/list.js) since version 0.0.52 (pull request 7), wearing its picture
// (models/p51d.glb, pull request 6); flown headless from pull request 3. Its copilot's feet on the ground are pull
// request 4's (tests/p51d-ground.test.js); its brakes, which ease as its tail comes up, pull request 5's
// (tests/brakes.test.js).
import { WINGS_CRASH_FPM } from '../rules.js';

const DEG = Math.PI / 180;

export const P51D = {
  /** JSBSim's name for it: aircraft/p51d/p51d.xml. */
  model: 'p51d',
  /** FSG's own: its files are in the repo's aircraft/ folder. JSBSim's own P-51D (jsbsim/jsbsim-data/aircraft/p51d/) is another airplane, and is not flown. */
  own: true,
  /** How JSBSim steps it forward: the F-4C's rule, for the F-4C's reason (f4c.js). One physics, one way of stepping it. */
  stepping: [3, 3, 3, 4],
  /** The files JSBSim reads to load it, relative to the repo's root. tests/p51d.test.js shows each is needed. */
  files: [
    'aircraft/p51d/p51d.xml',
    'aircraft/p51d/Engines/Merlin.xml',
    'aircraft/p51d/Engines/direct.xml',
    'aircraft/simple/aero.xml',
    'aircraft/simple/controls.xml',
  ],
  /**
   * Its picture: the owner's own model, "Glamorous Glen III", built to docs/models.md (since version 0.0.85, milestone 9,
   * pull request 5; models/CREDITS.md), as the app's page finds it. To 0.0.84 it was FlightGear's P-51D, converted
   * (milestone 5, pull request 6), and this one's wheels are where that one's were.
   */
  glb: './models/p51d.glb',
  /** The model's three tyres, the steered wheel first (docs/models.md): a taildragger's. The page measures them against the runway (src/flight.js). */
  wheels: ['wheel_tail', 'wheel_left', 'wheel_right'],
  /**
   * Height of its centre of gravity above the ground when it stands on its three wheels, ft (read back from a
   * parked flight). Since pull request 6 it stands on the model's wheels (models/p51d.glb).
   */
  standingFt: 5.505,
  /**
   * How far its nose is up as it stands there, degrees (read back the same way): a taildragger's, the model's. No
   * source that opened gives the real airplane's; "In lieu of technical specifications, match the model" (the
   * owner, 10 December 2026). On JSBSim's bundled P-51D's wheels, to pull request 5, it was 11.58.
   */
  standingPitchDeg: 14.79,
  /**
   * A taildragger: a flight on the ground starts at its standing angle, not level. Started level at its standing
   * height it would begin with its tailwheel three feet in the air and drop onto it. An airplane whose settings
   * do not ask starts level, as every one did before, to the last digit.
   */
  startsNoseUp: true,
  /**
   * Which JSBSim command each of the game's controls drives (f4c.js has the nine). One throttle, one engine. No
   * speedbrakes: that control drives nothing, and the app shows no button for it. The pilot's rudder, the
   * Trim button and the Brakes button's one command as the F-4C has them.
   */
  controls: {
    pitch: { to: ['fcs/elevator-cmd-norm'], sign: -1 },   // JSBSim: positive is nose down
    roll: { to: ['fcs/aileron-cmd-norm'], sign: 1 },
    throttle: { to: ['fcs/throttle-cmd-norm'] },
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
   * Its flap settings, from up to fully down: Up, 1/2 and Full (the plan, section 3). The real handle "has six
   * positions: UP, 10°, TAKE OFF 20°, 30°, 40°, and 50°" (T.O. 1F-51D-1, section I); the game has three. Every
   * flight starts at 1/2, the setting of its takeoff trim and its pattern (the owner, 9 December 2026).
   */
  flaps: {
    settings: [{ at: 0, reads: 'Up' }, { at: 0.5, reads: '1/2' }, { at: 1, reads: 'Full' }],
    takeoff: 1,
  },
  /**
   * The copilot (src/sim/assists.js), as on the F-4C (f4c.js): no trimming of his own on Simple Trim, where the
   * trim speeds are the airplane's rigging (220 knots clean, 140 at 1/2 and 105 with gear and full flaps: the
   * owner, 9 December 2026); Wings' feet in the air, holding the slip the pilot's rudder asks for; his feet on
   * the ground (`groundFeet`: milestone 5, pull request 4), which hold the heading on the wheels with the slider
   * centred and only resist the swing with it moved, what keeps a taildragger from swapping ends (`steadies`,
   * its own number: 0.35 of the pedals for each degree a second; the F-4C's is nothing). Pull request 4 flew 0.15,
   * 0.2 and 0.25 on JSBSim's bundled P-51D's wheels (the slider full for 2 s at 100 knots, tail up, brought the nose
   * 8.5, 7.0 and 6.0 degrees round) and took 0.2. On the model's wheels (pull request 6), let go after 2 s at 60
   * knots three-point, the swing carried the nose 1.18 degrees past the heading he then held, where its line allows
   * 1; at 0.3, 0.35 and 0.4 it is 0.96, 0.86 and 0.78, and the nose comes 5.8, 5.2 and 4.7 degrees round. And Advanced
   * Trim on a flight started with it. `knots` and `heightFt` say where the clean trim speed is checked.
   */
  assists: {
    trim: { knots: 220, heightFt: 2000, sets: [['fcs/pitch-trim-cmd-norm', 0]] },
    feet: { to: 'fcs/rudder-cmd-norm', sign: -1, slip: { power: 'simple/rudder-power', stiffness: 'simple/yaw-stiffness' } },
    groundFeet: { to: 'fcs/copilot-pedals-cmd-norm', sign: -1, steadies: 0.35 },
    copilotTrim: {
      on: 'fcs/copilot-trim-on', to: 'fcs/copilot-trim-norm', stick: 'fcs/elevator-cmd-norm',
      takeoff: { knots: 'simple/trim-speed-half-flaps-kt', flaps: 0.5 },
      slowest: [[0, 'copilot/slowest-trim-kt'], [0.5, 'copilot/slowest-trim-half-flaps-kt'], [1, 'copilot/slowest-trim-landing-kt']],
    },
  },
  /**
   * The buffet the chase camera shakes with near the stall (src/sim/buffet.js), by the angle of attack:
   *   fullDeg    19.1: its stall angle (the aircraft file's stall speed and lift slope; tests/p51d.test.js reads
   *              it back from JSBSim)
   *   onsetDeg   17.8: the angle of attack in level flight 3 knots above its 88 knot stall, 19.1 x (88 / 91)
   *              squared. The flight handbook: "In a straight power-off stall, some warning is given about 3 to
   *              4 mph above the stall by a slight elevator buffet" (T.O. 1F-51D-1, section VI).
   * The same with the flaps down. The owner's phone is its test (0.0.52).
   */
  buffet: { onsetDeg: 17.8, fullDeg: 19.1 },
  /** A name for each wheel and airframe contact point, in the aircraft file's order (tests/p51d.test.js checks it against the file). The tailwheel is first: it is the steered wheel. */
  contacts: ['tail wheel', 'left main wheel', 'right main wheel', 'propeller', 'nose', 'belly', 'radiator scoop',
    'left wingtip', 'right wingtip', 'tail underside', 'top of the fin', 'canopy'],
  /** The crash line: closing with the ground faster than this at a touch is a hard impact. Wings' 8 m/s, one rule for every airplane. */
  crash: { closingFpm: WINGS_CRASH_FPM },
  /**
   * Limits, reported and not enforced (src/sim/rules.js), the flight handbook's (T.O. 1F-51D-1, section V): 8 g
   * ("a maximum positive load factor of 8 G", at 8,000 lb) and 440 knots ("the maximum permissible airspeed (505
   * mph) up to 9000 feet": 439 knots, the plan's 440). Its gear and flap limit speeds are not reported: the plan
   * has the one limit.
   */
  limits: { g: 8, knots: 440 },
  /**
   * The model's moving parts (src/render/surfaces.js), as the F-4C's: JSBSim's own position of each part as the
   * shared control run leaves it. The angles are the aircraft file's travel: the elevator 10 degrees trailing
   * edge down (JSBSim's positive) to 25 up, the ailerons 15 each way (the left less the right: 30), the rudder
   * 30 each way.
   */
  surfaces: {
    gear: { from: 'gear/gear-pos-norm', at: [0, 0.5, 1] },
    flaps: { from: 'fcs/flap-pos-norm', at: [0, 0.5, 1] },
    elevator: { from: 'fcs/elevator-pos-rad', at: [10 * DEG, 0, -25 * DEG] },
    aileron: { from: 'fcs/left-aileron-pos-rad', minus: 'fcs/right-aileron-pos-rad', at: [-30 * DEG, 0, 30 * DEG] },
    rudder: { from: 'fcs/rudder-pos-rad', at: [30 * DEG, 0, -30 * DEG] },
  },
  /**
   * The propeller's speed, for the picture: a JSBSim number sent beside every state (src/sim/flight-run.js), as
   * the Cessna's is. The airplane's own systems work it out from the throttle's engine (aircraft/p51d/p51d.xml,
   * "Propeller"): a propeller on the simple physics has no speed of its own.
   */
  propellerRpm: 'fcs/propeller-rpm',
  /**
   * The power the game shows: the engine's own gauge, its tachometer, per cent of the Merlin's 3,000 rpm (milestone
   * 6.5, pull request 1, issue #137; f4c.js). It is JSBSim's spool (Engines/Merlin.xml: 22% at idle, the handbook's
   * 650 to 700 rpm, and 100% at full power), so the spool-up shows. It goes beside every state (src/sim/flight-run.js)
   * and the HUD writes "RPM 100%" (src/hud.js). At its idle reading (`idle`, Merlin.xml's idlen2; tests/who-does-
   * what.test.js holds it to the file) it writes IDLE once the spool is there (milestone 6.5, pull request 6, issue
   * #166). It has no MIL setting, so its full power stays "RPM 100%" (the owner, 20 December 2026).
   */
  gauge: { label: 'RPM', from: 'propulsion/engine[0]/n2', idle: 22 },
  /**
   * A flight started in the air (src/sim/starts.js; milestone 8.5, pull request 5; the owner, 25 December 2026): in
   * cruise it starts at this calibrated speed, knots, the speed the phone level holds clean on Simple Trim, the owner's own. A start on final is at
   * `tab.approach`, below. tests/speeds.test.js holds it to its card in docs/speeds.md.
   */
  starts: { cruiseKt: 220 },
  /**
   * What the menu's Airplane tab says of it (src/ui/airplane.js; milestone 7.1, pull request 4): its name,
   * the speeds the pilot takes action on, knots (the owner, 23 December 2026: "When to lift the nose. When to let the
   * airplane fly rather than hold it on the runway. The speed to fly down final"), and a line on what it is
   * and how it is painted (the owner's wording, #220, 31 December 2026). Its model is his own, so it has no credit, as his others have none
   * ("Credits file only", the same day). It lifts its tail and flies off, so its first is its takeoff speed: off at 96.1 with a
   * third of back tilt from 90 knots, flown (tests/p51d-ground.test.js), at the takeoff flaps. Approach, with gear and full flaps, is the owner's own.
   * tests/speeds.test.js holds them to its card in docs/speeds.md.
   */
  tab: { name: 'P-51D Mustang', takeoff: 96, approach: 105, paint: 'WWII single-engine long-range escort fighter. Painted as double ace Captain Chuck Yeager’s “Glamorous Glen III.”' },
};
