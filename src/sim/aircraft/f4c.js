// The game's settings for the F-4C Phantom II (aircraft/f4c/f4c.xml): a file of numbers on the shared simple
// physics and control run (aircraft/simple/). New in FSG, milestone 3 re-planned (docs/milestones/3-replan.md,
// pull request 3), as the F-4C, after the settings of the F-4C built from NASA data, which it borrowed from
// wherever the two airplanes are the same: the picture, the buttons, the plumes, the limits, the contact points.
//
// Since pull request 4 it is the airplane of the app, with its steering on the ground in the shared control run
// (the tilt's until 0.0.41; the rudder slider's since milestone 4.5, pull request 8),
// the pitch stick sent straight and the roll stick through the softer middle (feel round 1). Since version 0.0.28 it
// is the F-4C, the one airplane in the picker (the owner, 28 November 2026: "This is our F-4C"), and what it borrowed
// is written here: the NASA F-4C is set aside, whole, in archive/f4c-nasa/, where its settings say where each of
// these numbers came from at more length.
import { WINGS_CRASH_FPM } from '../rules.js';

const DEG = Math.PI / 180;

export const F4C = {
  /** JSBSim's name for it: aircraft/f4c/f4c.xml. */
  model: 'f4c',
  /**
   * FSG's own: its files are in the repo's aircraft/ folder, not in JSBSim's data (jsbsim/jsbsim-data/), which is
   * never edited. Inside JSBSim they go where its usual layout finds them, as any aircraft's do.
   */
  own: true,
  /**
   * How JSBSim steps it forward (its numbers: rotation rates, speeds, attitude, position; 1 is rectangular Euler, 3
   * and 4 Adams-Bashforth of second and third order). JSBSim's default is 1, 3, 1, 4. A departure from it, for a
   * measured reason: at the game's 120 steps a second the default takes damping off a quick swing (the NASA F-4C's
   * fast swings, with its dampers off, died away 25% to 45% slower than NASA CR-2144's on the default, and within 9%
   * on the second-order rule). Checked once for this airplane (tests/f4c.test.js reports a pitch step high and fast
   * on both rules).
   */
  stepping: [3, 3, 3, 4],
  /**
   * The files JSBSim reads to load it, relative to the repo's root: its own file of numbers and its engine, and the
   * two shared files every simple airplane flies on. tests/f4c.test.js shows each is needed.
   */
  files: [
    'aircraft/f4c/f4c.xml',
    'aircraft/f4c/Engines/J79.xml',
    'aircraft/f4c/Engines/direct.xml',
    'aircraft/simple/aero.xml',
    'aircraft/simple/controls.xml',
  ],
  /** Its picture: the owner's own model, built to docs/models.md, as the app's page finds it (models/CREDITS.md). */
  glb: './models/f4c.glb',
  /** Height of its centre of gravity above the ground when it stands on its wheels, ft (read back from a parked flight; the model's wheels are 6.4 ft below its origin). */
  standingFt: 6.403,
  /** How far its nose is up as it stands there, degrees (read back the same way): level, but for what the nose leg gives under the idle thrust. */
  standingPitchDeg: -0.06,
  /**
   * Which JSBSim command each of the game's seven controls drives. The one throttle works both engines. The flaps
   * and the speedbrakes drive the aircraft file's own systems. The pitch stick is a position: the shared control run
   * adds it to the trim and moves the stabilator through one curve against speed (aircraft/simple/controls.xml).
   *
   * And an eighth, the pilot's rudder (milestone 4.5, docs/milestones/4.5.md, pull request 6; issue #42): -1 to 1,
   * right positive. It drives a command of its own, which the shared control run declares and adds to the
   * copilot's in the air; on the ground it alone is the pedals, rudder and nosewheel (pull request 8: the tilt
   * steers nothing). An airplane has the control only if its settings name it here. The slider on the screen
   * sends it (src/ui/rudder.js, pull request 7).
   *
   * And a ninth, the Trim button (milestone 4.5, docs/milestones/4.5.md, section 6 and pull request 11; issue
   * #103): held or not. It drives no command of JSBSim's: the copilot reads it (src/sim/assists.js), on a flight
   * that flies Advanced Trim, and on any other nothing does. An airplane has the control only if its settings
   * name it here. The button on the screen is pull request 12.
   *
   * The Brakes button drives one command of the shared control run's, which works both of JSBSim's wheel brakes
   * from it by the airplane's own numbers (milestone 5, docs/milestones/5.md, pull request 5; to 0.0.50 it drove
   * JSBSim's two itself). The F-4C's numbers: all of JSBSim's brake standing still, 0.45 of it at the speed the
   * Brakes went on at (since 0.0.59: brakes that build as it slows, milestone 6's feel round 1, #120), and nothing
   * to ease.
   */
  controls: {
    pitch: { to: ['fcs/elevator-cmd-norm'], sign: -1 },   // JSBSim: positive is nose down
    roll: { to: ['fcs/aileron-cmd-norm'], sign: 1 },
    throttle: { to: ['fcs/throttle-cmd-norm', 'fcs/throttle-cmd-norm[1]'] },
    gear: { to: ['gear/gear-cmd-norm'] },
    flaps: { to: ['fcs/flap-cmd-norm'] },
    speedbrake: { to: ['fcs/speedbrake-cmd-norm'] },
    brake: { to: ['fcs/brakes-cmd-norm'] },   // the control run's own: it works both of JSBSim's wheel brakes from it
    rudder: { to: ['fcs/pilot-rudder-cmd-norm'], sign: -1 },   // the control run's own, in JSBSim's sense: positive is nose left
    trim: { to: [] },   // the copilot's to read
  },
  /**
   * How the tilt's stick is sent (src/input/pilot.js, controlsFrom). Pitch as a straight line, as Wings did (the
   * owner, 28 November 2026): the speed curve in the control run is what makes it gentle when fast. Roll through
   * the softer middle (half tilt sends a quarter, full tilt sends all): the owner's choice after flying 0.0.24, where
   * roll was straight too and a small tilt rolled it seven times as fast as the NASA F-4C (feel round 1,
   * docs/milestones/3-feel-round-1.md). The rudder slider has the softer middle of its own (src/ui/rudder.js), so the steering has it too.
   */
  stick: { pitch: 'straight', roll: 'gentle' },
  /**
   * Its flap settings, from up to fully down: the flight manual's switch, UP, 1/2 and DN, "Selecting the 1/2
   * position moves the leading edge flaps to the full down position and the trailing edge flaps 1/2 down.
   * Selection of DN, moves the trailing edge flaps to the fully extended position" (T.O. 1F-4C-1, section I, "Wing
   * flap switch"). The indicator reads "Up", "1/2" and "Full". Every flight starts at 1/2, the flight manual's
   * takeoff setting ("full flap takeoffs are prohibited").
   */
  flaps: {
    settings: [{ at: 0, reads: 'Up' }, { at: 0.5, reads: '1/2' }, { at: 1, reads: 'Full' }],
    takeoff: 1,
  },
  /** Where MIL is on the game's throttle, 0 to 1: beyond it is the afterburner. The aircraft file's throttle system has the same number (fcs/mil-throttle-norm); tests/f4c.test.js holds the two together. */
  mil: 0.8,
  /** A jet: the HUD shows its power as a jet's (src/hud.js). */
  jet: true,
  /**
   * The power the game shows: the engine's own gauge, a tachometer, per cent of the J79's own speed (milestone 6.5,
   * pull request 1, issue #137: every airplane reads its engine's own gauge, a label and a per cent, the owner, 19
   * December 2026). It is JSBSim's spool of the left engine (Engines/J79.xml: 53% at idle, 100% at MIL), so the
   * spool-up shows. It goes beside every state (src/sim/flight-run.js) and the HUD writes "RPM nn%", and with any
   * afterburner lit "AB nn%" as before (src/hud.js). At its idle and its MIL readings (`idle`, J79.xml's idlen2,
   * and `mil`, its maxn2; tests/who-does-what.test.js holds them to the file) it writes IDLE and MIL once the spool
   * is there (milestone 6.5, pull request 6, issue #166).
   */
  gauge: { label: 'RPM', from: 'propulsion/engine[0]/n2', idle: 53, mil: 100 },
  /**
   * The copilot (src/sim/assists.js). On a simple airplane he has the feet and the trim (the owner, 28
   * November 2026: "The copilot helps only with what the pilot has no control for").
   *   trim   Held at zero: the copilot does no trimming. The trim speed is the airplane's rigging, a number in
   *          its file (simple/trim-speed-kt, 350 knots): with the stick at neutral the stabilator is at zero and
   *          the nose settles at the angle of attack that holds 350 knots. `knots` and `heightFt` say where
   *          that is checked (tests/f4c.test.js flies it hands off for a minute). With the flaps down
   *          the stabilator moves with them, in the shared control run, to hold the flap setting's own trim
   *          speed (feel round 1: about 200 knots at 1/2 and 150 at Full; tests/f4c-feel.test.js). That
   *          too is the airplane's: the copilot writes nothing for it. So is the afterburner's trim (milestone
   *          4.5, issues #75 and #103): flaps up, the trim speed goes all of the way to 450 knots with any
   *          afterburner lit, over the afterburner's own 0.6 s, by the airplane's own systems
   *          (aircraft/f4c/f4c.xml, "Afterburner trim"; tests/f4c-trim.test.js). Together these trim speeds,
   *          set by the configuration, are Simple Trim.
   *   feet   Wings' feet (src/sim/assists.js, wingsFeet): the rudder against sideslip, and the nose's swing
   *          damped. JSBSim's rudder command is positive nose left. They count only in the air: on the ground
   *          the control run leaves this command out, and takes the pedals (`groundFeet`, below).
   *          `slip`: they hold the slip the pilot's rudder asks for, in place of none (the owner, 7 December
   *          2026: the Airbus A350's way). All of the rudder asks for the slip full rudder holds by itself,
   *          the airplane's own numbers: its rudder's power over its fin's stiffness, read from its file
   *          at the start (6.0 degrees). Rudder centred, coordinated, as always.
   *   copilotTrim   Advanced Trim (milestone 4.5, docs/milestones/4.5.md, section 6; issue #103): only while the pause
   *          screen's switch is on (pull request 12; off unless the owner turns it on; since 0.0.53 it may be changed
   *          in flight: milestone 5, feel round 1). Then
   *          the configuration sets no trim and the copilot takes off the tilt the pilot holds steady. `on` and
   *          `to` are the shared control run's two numbers for it (aircraft/simple/controls.xml, "Trim"): that it
   *          is on, and his trim, both written at every step (nothing while it is off). `stick` is the pitch stick's
   *          command, which he holds at neutral while the Trim button is held and he has the stabilator.
   *          `takeoff` and `slowest` name the card's numbers (aircraft/f4c/f4c.xml, "The copilot's trim"), by the
   *          flap settings above (milestone 6, docs/milestones/6.md, pull request 3; tests/flaps.test.js holds
   *          the three together). Takeoff trim is the trim Simple Trim holds at the takeoff setting: `knots`
   *          names that setting's own trim speed in the file, and `flaps` says where the flaps are there.
   *          `slowest` is a pair for each flap setting: where the flaps are there, and the file's name for
   *          the slowest trim speed there. While it is off he does nothing.
   *   groundFeet   His feet on the ground (milestone 5, docs/milestones/5.md, pull request 4; the owner, 9
   *          December 2026: the copilot keeps every analog airplane straight on its wheels). `to` is the shared
   *          control run's command for his pedals there, which it adds to the pilot's: with the slider centred
   *          he holds the heading (src/sim/assists.js, "The feet on the ground"; tests/f4c-ground.test.js).
   *          `steadies` is how hard he resists the swing while the pilot steers, pedal for each degree a
   *          second: the airplane's own number, and the F-4C's is nothing. On its nosewheel it runs straight by
   *          itself, so with the slider moved he leaves the pedals alone and the slider steers as it did to
   *          0.0.49 (steadied by the P-51D's 0.2, a small push of the slider at 30 knots turned it a seventh
   *          as far). To 0.0.49 he did nothing on the ground at all.
   * No `steer`: the tilt steers nothing on a simple airplane. On the ground the pedals steer, rudder and
   * nosewheel, in the shared control run (aircraft/simple/controls.xml; the tilt did from pull request 4 to
   * 0.0.41): the pilot's rudder slider and the copilot's feet. So the copilot's moving commands are two: the
   * rudder in the air and the pedals on the ground.
   */
  assists: {
    trim: { knots: 350, heightFt: 2000, sets: [['fcs/pitch-trim-cmd-norm', 0]] },
    feet: { to: 'fcs/rudder-cmd-norm', sign: -1, slip: { power: 'simple/rudder-power', stiffness: 'simple/yaw-stiffness' } },
    groundFeet: { to: 'fcs/copilot-pedals-cmd-norm', sign: -1, steadies: 0 },
    copilotTrim: {
      on: 'fcs/copilot-trim-on', to: 'fcs/copilot-trim-norm', stick: 'fcs/elevator-cmd-norm',
      takeoff: { knots: 'simple/trim-speed-half-flaps-kt', flaps: 0.5 },
      slowest: [[0, 'copilot/slowest-trim-kt'], [0.5, 'copilot/slowest-trim-half-flaps-kt'], [1, 'copilot/slowest-trim-landing-kt']],
    },
  },
  /**
   * The buffet the chase camera shakes with near the stall (src/sim/buffet.js), by the angle of attack, set by the
   * flight manual's "Onset of buffet normally occurs approximately 40 knots before the stall" (T.O. 1F-4C-1, section
   * VI, "1-G Stalls"), for this airplane's own stall:
   *   fullDeg    21.7: its stall angle (the aircraft file's stall speed and lift slope; tests/f4c.test.js
   *              reads it back from JSBSim)
   *   onsetDeg   13.3: the angle of attack at 185 knots in level flight, 40 knots above its 145 knot stall: lift
   *              goes as the speed squared, so 21.7 x (145 / 185) squared
   *   flaps      the flight manual's "There is virtually no increase in airframe buffet during stall approaches"
   *              with the flaps down (section VI, "Landing Configuration Stalls"): with the flaps at 1/2 or more the
   *              shake begins only 2 degrees before the stall, so an approach does not shake all the way down
   */
  buffet: { onsetDeg: 13.3, fullDeg: 21.7, flapsOnsetDeg: 19.7, flapsAt: 0.5 },
  /** A name for each wheel and airframe contact point, in the aircraft file's order (tests/f4c.test.js checks it against the file). */
  contacts: ['nose wheel', 'left main wheel', 'right main wheel', 'nose', 'belly (left)', 'belly (right)', 'tail underside (left)', 'tail underside (right)',
    'left wingtip', 'right wingtip', 'left stabilator tip', 'right stabilator tip', 'top of the fin'],
  /** The crash line: closing with the ground faster than this at a touch is a hard impact. Wings' 8 m/s. */
  crash: { closingFpm: WINGS_CRASH_FPM },
  /**
   * Limits, reported and not enforced (src/sim/rules.js reports the lowest that applies at each step). The flight
   * manual's, where its text gives a number (T.O. 1F-4C-1, section V, "Operating limitations"):
   *   g       8.5: "MAXIMUM CLEAN SUBSONIC (M= 0.72 OR LESS) AT COMBAT DESIGN GROSS WEIGHT - 37,500 POUNDS 8.5G"
   *           (figure 5-1). What the limit is at other weights and Mach numbers is a chart, so 8.5 g stands everywhere.
   *   knots   750 from sea level to 30,000 ft and 710 above (figure 5-5, the engine airspeed limits), read as
   *           calibrated airspeed
   *   gear    250 knots and 0 to +2.0 g while it is out (figure 5-6, "LANDING GEAR EXTENDED")
   *   flaps   250 knots and 0 to +2.0 g while they are out at all (figure 5-6, "WING FLAPS FULLY OR PARTIALLY EXTENDED")
   * The game reports only the upper ends: no negative g limit is in the text (a chart, figure 5-9).
   */
  limits: { g: 8.5, knots: 750, high: { aboveFt: 30000, knots: 710 }, gear: { knots: 250, g: 2 }, flaps: { knots: 250, g: 2 } },
  /**
   * The model's moving parts (src/render/surfaces.js): for each of the model's six motions (docs/models.md), the
   * number of the state that drives it and that number's values where the motion is at 0, 0.5 and 1. Each is JSBSim's
   * own position of the part as the shared control run leaves it, so the picture shows what the flight model's
   * surfaces are doing, not what the stick asks:
   *   elevator    the stabilator, 9 degrees trailing edge down (JSBSim's positive) to 21 up: the aircraft file's
   *               travel and the model's
   *   aileron     the left aileron less the right. The control run writes an ordinary pair, one 30 degrees down
   *               and the other 30 up at full travel, so the difference runs to 60 degrees each way; the model's
   *               one motion shows it as the real jet's aileron down on one wing and spoiler up on the other
   *   rudder      30 degrees each way; JSBSim counts its trailing edge left as positive. On the ground it is the
   *               pilot's rudder slider; the ailerons follow the tilt there as in the air
   *   flaps       the flaps, up 0, 1/2 at 0.5 and full at 1: the model's flaps at half their travel at 1/2
   *   gear, speedbrake   their positions, 0 up or in, 1 down or out
   */
  surfaces: {
    gear: { from: 'gear/gear-pos-norm', at: [0, 0.5, 1] },
    flaps: { from: 'fcs/flap-pos-norm', at: [0, 0.5, 1] },
    speedbrake: { from: 'fcs/speedbrake-pos-norm', at: [0, 0.5, 1] },
    elevator: { from: 'fcs/elevator-pos-rad', at: [9 * DEG, 0, -21 * DEG] },
    aileron: { from: 'fcs/left-aileron-pos-rad', minus: 'fcs/right-aileron-pos-rad', at: [-60 * DEG, 0, 60 * DEG] },
    rudder: { from: 'fcs/rudder-pos-rad', at: [30 * DEG, 0, -30 * DEG] },
  },
  /**
   * The engines' numbers, sent beside every state (src/sim/flight-run.js), as a propeller's speed is: the state's
   * own list is the same for every aircraft (milestone 1's tests fix it at 34 numbers, with the first engine's
   * thrust), so both engines' go here. `thrust`, each engine's, lb; `afterburner`, what each engine's afterburner
   * gives, 0 to 1 (the aircraft file's own number: 0 at any dry power, and 0 until the engine is at MIL speed),
   * which the plumes read.
   */
  engines: {
    thrust: ['propulsion/engine[0]/thrust-lbs', 'propulsion/engine[1]/thrust-lbs'],
    afterburner: ['fcs/afterburner-norm', 'fcs/afterburner-norm[1]'],
  },
  /**
   * The afterburner plumes (src/render/plume.js), one for each engine, in the engines' order, each lit by that
   * engine's `afterburner` above. As Wings' card had them (135crewdog/wings, src/sim/cards/f4c.js, nozzles_ft and
   * nozzle_radius_ft, commit 6d689b7), with this repo's measure of the same model:
   *   exits     the middle of each engine's exit, ft forward, right and down from the centre of gravity: the
   *             model's, as models/measure.mjs finds them (docs/models.md). tests/model.test.js holds them to
   *             the model within an inch. Engine 0 is the left one, as in the aircraft file.
   *   radiusFt  the exit's opening, the same way
   *   flame     the J79's flame, Wings' own (its src/render/plume.js, J79, commit 6d689b7), as the owner
   *             approved it on his phone there: from photographs of QF-4s climbing out in afterburner, a
   *             glowing orange-yellow nozzle, a short yellow-white core, and a salmon-orange flame about as
   *             wide as the nozzle and four to five metres long at full burner, the shock diamonds faint
   *             (an F-16's F100, Rage's, is long, pale and blue-white). Lengths in metres, at the least and
   *             the most afterburner; `coreLength` a share of the flame's; `diamonds` how bright the shock
   *             diamonds are against the flame, 0 to 1; `body` how solid the flame looks face-on, 0 (only
   *             its edges glow) to 1.
   */
  plumes: {
    exits: [[-16.16, -2.14, 0.60], [-16.16, 2.14, 0.60]],
    radiusFt: 1.2,
    flame: {
      minLength: 1.5, maxLength: 4.5,
      sheath: 0xff6a3a,     // the flame's body: salmon-orange
      core: 0xffd890,       // the hot core at the nozzle: yellow-white
      coreLength: 0.4,
      glow: 0xffa040,       // the nozzle's hot inside, seen from behind
      diamonds: 0.25,
      body: 0.6,
    },
  },
  /**
   * A flight started in the air (src/sim/starts.js; milestone 8.5, pull request 5; the owner, 25 December 2026): in
   * cruise it starts at this calibrated speed, knots, the speed the phone level holds clean on Simple Trim, the owner's own. A start on final is at
   * `tab.approach`, below. tests/speeds.test.js holds it to its card in docs/speeds.md.
   */
  starts: { cruiseKt: 350 },
  /**
   * What the menu's Airplane tab says of it (src/ui/airplane.js; milestone 7.1, pull request 4): its name,
   * the speeds the pilot takes action on, knots (the owner, 23 December 2026: "When to lift the nose. When to let the
   * airplane fly rather than hold it on the runway. The speed to fly down final"), and a line on what it is
   * and how it is painted (his wording of 31 December 2026, #220).
   * Rotate is at the takeoff flaps and approach with gear and full flaps, his own speeds both.
   * tests/speeds.test.js holds them to its card in docs/speeds.md.
   */
  tab: { name: 'F-4C Phantom II', rotate: 150, approach: 150, paint: 'Vietnam-era supersonic fighter with hydraulically powered mechanical flight controls. Painted as Colonel Robin Olds’ “SCAT XXVII.”' },
};
