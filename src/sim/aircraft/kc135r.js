// The game's settings for the KC-135R Stratotanker (aircraft/kc135r/kc135r.xml): the fleet's third airplane, a file
// of numbers on the shared simple physics and control run (aircraft/simple/). New in FSG, milestone 6
// (docs/milestones/6.md, pull request 4), after the F-4C's settings (f4c.js), which say at more length what each
// setting is.
//
// Flown headless in the air (tests/kc135r.test.js) since pull request 4 and on its wheels (tests/kc135r-ground.test.js)
// since pull request 5. In the app's list (src/sim/aircraft/list.js), third, since version 0.0.56 (pull request 6),
// wearing the owner's model (models/kc135r.glb), with its throttle's detent at 60% N1 and the HUD's power as N1, per cent
// (tests/kc135r-app.test.js).
import { WINGS_CRASH_FPM } from '../rules.js';

const DEG = Math.PI / 180;

export const KC135R = {
  /** JSBSim's name for it: aircraft/kc135r/kc135r.xml. */
  model: 'kc135r',
  /** FSG's own: its files are in the repo's aircraft/ folder. */
  own: true,
  /** How JSBSim steps it forward: the F-4C's rule, for the F-4C's reason (f4c.js). One physics, one way of stepping it. */
  stepping: [3, 3, 3, 4],
  /** The files JSBSim reads to load it, relative to the repo's root. tests/kc135r.test.js shows each is needed. */
  files: [
    'aircraft/kc135r/kc135r.xml',
    'aircraft/kc135r/Engines/F108.xml',
    'aircraft/kc135r/Engines/direct.xml',
    'aircraft/simple/aero.xml',
    'aircraft/simple/controls.xml',
  ],
  /**
   * Its picture: the owner's own model, built to docs/models.md (milestone 6, pull request 2; models/CREDITS.md), as
   * the app's page finds it. Its three tyres are the handoff's usual names (wheel_nose, wheel_left, wheel_right):
   * each main leg's four tyres are one object, its truck's.
   */
  glb: './models/kc135r.glb',
  /** Height of its centre of gravity above the ground when it stands on its three legs, ft (read back from a parked flight). The owner's model's (models/kc135r.glb): its origin stands 9.84 ft up. */
  standingFt: 9.84,
  /** How far its nose is up as it stands there, degrees (read back the same way): level, as the model is drawn. */
  standingPitchDeg: 0,
  /**
   * For a flight started in the air, which only the tests do (the game starts every flight parked): the angle of
   * attack, degrees, at which JSBSim's own trim stops looking for level flight. Its stall angle, the fuselage's,
   * as JSBSim's angle of attack is (the wing's 13.39 less the 2.71 it is set at: the file's incidence). Left alone,
   * JSBSim looks from 5 degrees below to 20 above and gives up unless the far end holds the weight ("wdot doesn't
   * appear to be trimmable": v1.3.3, FGTrimAxis.cpp and FGTrim.cpp, read); at 20 degrees this wing is fully
   * stalled, so no start slower than 198 knots clean was found. The F-4C's and the P-51D's wings still fly there,
   * and their settings do not ask. It changes nothing in a flight: JSBSim reads it for its trim and for a stall
   * warning number the game does not use.
   */
  trimsToDeg: 10.68,
  /**
   * Which JSBSim command each of the game's controls drives (f4c.js has the nine). The one throttle works all four
   * engines. The flaps and the speedbrakes (the spoilers, both wings') drive the aircraft file's own systems. The
   * pilot's rudder, the Trim button and the Brakes button's one command as the F-4C has them.
   */
  controls: {
    pitch: { to: ['fcs/elevator-cmd-norm'], sign: -1 },   // JSBSim: positive is nose down
    roll: { to: ['fcs/aileron-cmd-norm'], sign: 1 },
    throttle: { to: ['fcs/throttle-cmd-norm', 'fcs/throttle-cmd-norm[1]', 'fcs/throttle-cmd-norm[2]', 'fcs/throttle-cmd-norm[3]'] },
    gear: { to: ['gear/gear-cmd-norm'] },
    flaps: { to: ['fcs/flap-cmd-norm'] },
    speedbrake: { to: ['fcs/speedbrake-cmd-norm'] },
    brake: { to: ['fcs/brakes-cmd-norm'] },   // the control run's own: it works both of JSBSim's wheel brakes from it
    rudder: { to: ['fcs/pilot-rudder-cmd-norm'], sign: -1 },   // the control run's own, in JSBSim's sense: positive is nose left
    trim: { to: [] },   // the copilot's to read
  },
  /** How the tilt's stick is sent: the fleet's way, pitch straight and roll through the softer middle (f4c.js). */
  stick: { pitch: 'straight', roll: 'gentle' },
  /**
   * Where the throttle's detent is, 0 to 1: the throttle that holds 60% N1 with the spool settled, the owner's one
   * power setting that flies almost the whole pattern "close enough" (14 December 2026: "Lets try a detent there like
   * the F-4C's afterburner detent. Except there is not barberpole warning area. It's just an invisible detent. You feel
   * it, you don't see it."). A thumb anywhere in a band of the track gives exactly this, as the F-4C's MIL detent does
   * (src/ui/throttle.js), with no stripes, no mark and no change of colour. Worked out by the aircraft file's own rule
   * for the N1 it shows (aircraft/kc135r/kc135r.xml, "N1": 102% at all of the thrust, the idle 7% of it, N1 as the
   * square root of the thrust's share): 54.5% of the throttle. tests/kc135r-app.test.js reads 60% back from JSBSim.
   * An airplane with an afterburner has its detent at MIL (`mil`, f4c.js) instead.
   */
  detent: Math.sqrt(((60 / 102) ** 2 - 0.07) / 0.93),
  /**
   * Its flap settings, from up to fully down: Up, 20, 30, 40 and 50, the real handle's five (the owner, 14
   * December 2026), each where the flaps are of their 50 degrees. Every flight starts at 20, the setting of its
   * takeoff and its takeoff trim ("Flaps 20 for takeoff and flaps 50 for landing are the standards we can plan to").
   * The rocker reads them as angles, "20°" and so on, as the Cessna's does (milestone 6.5, pull request 1, issue
   * #138); the F-4C's and the P-51D's Up, 1/2 and Full are not angles and stay words.
   */
  flaps: {
    settings: [{ at: 0, reads: 'Up' }, { at: 0.4, reads: '20°' }, { at: 0.6, reads: '30°' }, { at: 0.8, reads: '40°' }, { at: 1, reads: '50°' }],
    takeoff: 1,
  },
  /**
   * The copilot (src/sim/assists.js), as on the F-4C (f4c.js): no trimming of his own on Simple Trim, where the
   * trim speeds are the airplane's rigging (275 knots clean, 180 at flaps 20 and 30, 158 at 40 and 149 with gear
   * and flaps 50: the owner, 14 December 2026); Wings' feet in the air, which stand in for the real airplane's yaw
   * damper, holding the slip the pilot's rudder asks for; his feet on the ground, which steady nothing while the
   * pilot steers (a nosewheel airplane: the F-4C's number); and Advanced Trim on a flight started with it, its
   * takeoff trim the flaps 20 trim speed and a slowest trim speed for each of the five settings. `knots` and
   * `heightFt` say where the clean trim speed is checked.
   */
  assists: {
    trim: { knots: 275, heightFt: 2000, sets: [['fcs/pitch-trim-cmd-norm', 0]] },
    feet: { to: 'fcs/rudder-cmd-norm', sign: -1, slip: { power: 'simple/rudder-power', stiffness: 'simple/yaw-stiffness' } },
    groundFeet: { to: 'fcs/copilot-pedals-cmd-norm', sign: -1, steadies: 0 },
    copilotTrim: {
      on: 'fcs/copilot-trim-on', to: 'fcs/copilot-trim-norm', stick: 'fcs/elevator-cmd-norm',
      takeoff: { knots: 'simple/trim-speed-flaps-20-kt', flaps: 0.4 },
      slowest: [[0, 'copilot/slowest-trim-kt'], [0.4, 'copilot/slowest-trim-flaps-20-kt'], [0.6, 'copilot/slowest-trim-flaps-30-kt'],
        [0.8, 'copilot/slowest-trim-flaps-40-kt'], [1, 'copilot/slowest-trim-flaps-50-kt']],
    },
  },
  /**
   * The buffet the chase camera shakes with near the stall (src/sim/buffet.js), by the wing's angle: the angle of
   * attack, which is the fuselage's, plus how far the wing is set nose-up on it.
   *   fullDeg    13.4: its stall angle (the aircraft file's stall speed and lift slope; tests/kc135r.test.js reads
   *              it back from JSBSim)
   *   onsetDeg   11.7: the wing's angle in level flight 7% above its 143 knot stall, 13.4 over 1.07 squared.
   *              A transport's stall warning begins some knots above its stall; the 7% is this file's own
   *              (Reasoned: no source read for it; the owner's phone is its test in pull request 6).
   *   setDeg     2.71: the wing's incidence in the aircraft file's metrics (since 0.0.58; the test checks the two
   *              agree). So the shake is full with the nose 10.7 degrees above the flight path, and begins at 9.0.
   */
  buffet: { onsetDeg: 11.7, fullDeg: 13.4, setDeg: 2.71 },
  /**
   * A name for each wheel and airframe contact point, in the aircraft file's order (tests/kc135r.test.js checks it
   * against the file). The nosewheel is first: it is the steered wheel. The points of its airframe are the owner's
   * model's (models/measure.mjs; milestone 6, pull request 5).
   */
  contacts: ['nose wheel', 'left main wheels', 'right main wheels', 'nose', 'belly (forward)', 'belly (aft)',
    'left inboard pod', 'right inboard pod', 'left outboard pod', 'right outboard pod', 'left wingtip', 'right wingtip',
    'tail underside', 'boom', 'left stabilizer tip', 'right stabilizer tip', 'top of the fin', 'top of the fuselage'],
  /** The crash line: closing with the ground faster than this at a touch is a hard impact. Wings' 8 m/s, one rule for every airplane. */
  crash: { closingFpm: WINGS_CRASH_FPM },
  /**
   * Limits, reported and not enforced (src/sim/rules.js): 2.5 g, a transport's ("n may not be less than 2.5", 14
   * CFR 25.337(b)). A speed limit is not reported: the plan's source for one, the 707's public type certificate,
   * did not open from a cloud chat (docs/milestones/6.md, pull request 4), and no official KC-135 figure is used.
   */
  limits: { g: 2.5 },
  /**
   * The model's moving parts (src/render/surfaces.js), as the F-4C's: JSBSim's own position of each part as the
   * control runs leave it. The angles are the aircraft file's travel: the elevator 15 degrees trailing edge down
   * (JSBSim's positive) to 20 up, the ailerons 20 each way (the left less the right: 40), the rudder 25 each way.
   * Each wing's spoilers are a motion of their own (docs/models.md): the airplane's own system gives each wing's
   * angle, 0 flush to 60 degrees up, the speedbrakes and the roll together (aircraft/kc135r/kc135r.xml, "Spoilers").
   */
  surfaces: {
    gear: { from: 'gear/gear-pos-norm', at: [0, 0.5, 1] },
    flaps: { from: 'fcs/flap-pos-norm', at: [0, 0.5, 1] },
    elevator: { from: 'fcs/elevator-pos-rad', at: [15 * DEG, 0, -20 * DEG] },
    aileron: { from: 'fcs/left-aileron-pos-rad', minus: 'fcs/right-aileron-pos-rad', at: [-40 * DEG, 0, 40 * DEG] },
    rudder: { from: 'fcs/rudder-pos-rad', at: [25 * DEG, 0, -25 * DEG] },
    spoiler_left: { from: 'fcs/spoiler-left-pos-deg', at: [0, 30, 60] },
    spoiler_right: { from: 'fcs/spoiler-right-pos-deg', at: [0, 30, 60] },
  },
  /**
   * The power the game shows: the engine's own gauge, the fan's speed, N1, per cent (milestone 6.5, pull request 1,
   * issue #137; every airplane names its own, f4c.js). A JSBSim number the airplane's own system works out from the
   * engines' spool (aircraft/kc135r/kc135r.xml, "N1"), so the spool's lag shows. It goes beside every state, as a
   * propeller's speed does (src/sim/flight-run.js), and the HUD writes it as a label and a per cent, "N1 60%"
   * (src/hud.js). The throttle's detent (`detent`, above) is where it reads 60. At its idle reading (`idle`,
   * F108.xml's idlen1; the file's N1 rule gives 26.99 at the spool's idle, and tests/who-does-what.test.js holds the
   * two) it writes IDLE once the spool is there (milestone 6.5, pull request 6, issue #166). It has no MIL setting,
   * so its full power stays "N1 102%" (the owner, 20 December 2026).
   */
  gauge: { label: 'N1', from: 'fcs/n1-percent', idle: 27 },
  /**
   * A flight started in the air (src/sim/starts.js; milestone 8.5, pull request 5; the owner, 25 December 2026): in
   * cruise it starts at this calibrated speed, knots, the speed the phone level holds clean on Simple Trim, the owner's own. A start on final is at
   * `tab.approach`, below. tests/speeds.test.js holds it to its card in docs/speeds.md.
   */
  starts: { cruiseKt: 275 },
  /**
   * What the menu's Airplane tab says of it (src/ui/airplane.js; milestone 7.1, pull request 4): its name,
   * the speeds the pilot takes action on, knots (the owner, 23 December 2026: "When to lift the nose. When to let the
   * airplane fly rather than hold it on the runway. The speed to fly down final"), and a line on what it is
   * and how it is painted (his wording of 31 December 2026, #220).
   * Rotate is at the takeoff flaps and approach with gear and full flaps, his own speeds both.
   * tests/speeds.test.js holds them to its card in docs/speeds.md.
   */
  tab: { name: 'KC-135R Stratotanker', rotate: 137, approach: 149, paint: 'Aerial refueling tanker in service since the 1950s. Painted as “High Life” of the 100th Air Refueling Wing, the “Bloody Hundredth.”' },
};
