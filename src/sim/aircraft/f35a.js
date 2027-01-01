// The game's settings for the F-35A Lightning II (aircraft/f35a/f35a.xml): the fleet's fifth airplane and its only
// fly-by-wire one. New in FSG, milestone 8 (docs/milestones/8.md, pull requests 3 and 4), after the F-4C's settings
// (f4c.js), which say at more length what each setting is.
//
// A fly-by-wire airplane has an FCS and no copilot (docs/who-does-what.md): the tilt goes to the FCS in its
// aircraft file, which works the shared control run's stick and rudder, so these settings have no `assists`,
// no trim and no flap settings. Flown headless in the air (tests/f35a-fcs.test.js), on its wheels
// (tests/f35a-ground.test.js) and as the bare airframe, with the FCS switched off (tests/f35a.test.js). In the app since
// 0.0.69 (pull request 6; src/sim/aircraft/list.js).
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
   * Its picture: the owner's own model, of the 65th Aggressor Squadron, built to docs/models.md (since version 0.0.86,
   * milestone 9, pull request 6; models/CREDITS.md), as the app's page finds it. To 0.0.85 it was a stand-in, "Low poly 1:1
   * USAF F35A" by Yi Tsung Lee, CC BY 4.0, converted by models/convert-f35a.py (milestone 8, pull request 2), whose wheels
   * were elsewhere: the aircraft file has this one's.
   */
  glb: './models/f35a.glb',
  /**
   * Its canopy's coating: the glass is painted dark violet, and goes to rose (`mid`) and then amber (`edge`) as a pane
   * turns away from the eye (src/render/world.js, `lightAirplane`). The owner's pick of 1 January 2027, drawn from Air
   * Force photographs of F-35As (DVIDS 8866715, 8866693, 9974898, 9974899). No other airplane has one.
   */
  sheen: { mid: 0x503946, edge: 0x68523c },
  /** Height of its centre of gravity above the ground when it stands on its three wheels, ft (read back from a parked flight). The model's tyres are 7.12 ft (the nose) and 6.76 ft (the mains) below its origin. */
  standingFt: 6.8202,
  /** How far its nose is up as it stands there, degrees (read back the same way): the model is drawn so on its wheels, its nose tyre lower than its mains (to 0.0.85 the stand-in stood level). */
  standingPitchDeg: 1.049,
  /**
   * For a flight started in the air, which only the tests do: the angle of attack, degrees, at which JSBSim's own
   * trim stops looking for level flight. The limit the FCS holds it to, 30 degrees, a little short of its
   * stall (32.5). Left alone JSBSim looks as far as 20 degrees, and a start slower than that takes gives up
   * (kc135r.js says why at more length). It changes nothing in a flight.
   */
  trimsToDeg: 30,
  /**
   * Which JSBSim command each of the game's controls drives (f4c.js has the nine). The tilt goes to the FCS, not
   * to the control run's stick: pitch, 1 for full back tilt, asks for g, and roll, 1 for full right, for a roll
   * rate (the aircraft file's system "FCS"). The slider is the control run's own, as on every airplane, and the
   * FCS reads it as a slip asked for. No flaps: the FCS moves them with the gear. No Trim button: a fly-by-wire
   * airplane has no trim.
   */
  controls: {
    pitch: { to: ['fbw/pitch-tilt-norm'], sign: 1 },
    roll: { to: ['fbw/roll-tilt-norm'], sign: 1 },
    throttle: { to: ['fcs/throttle-cmd-norm'] },
    gear: { to: ['gear/gear-cmd-norm'] },
    speedbrake: { to: ['fcs/speedbrake-cmd-norm'] },
    brake: { to: ['fcs/brakes-cmd-norm'] },   // the control run's own: it works both of JSBSim's wheel brakes from it
    rudder: { to: ['fcs/pilot-rudder-cmd-norm'], sign: -1 },   // the control run's own, in JSBSim's sense: positive is nose left
  },
  /** How the tilt's stick is sent: the fleet's way, pitch straight and roll through the softer middle (f4c.js). */
  stick: { pitch: 'straight', roll: 'gentle' },
  /**
   * The engine's numbers, sent beside every state (src/sim/flight-run.js), as the F-4C's are: its thrust, lb, and what its
   * afterburner gives, 0 to 1 (the aircraft file's own number), which the plume reads.
   */
  engines: {
    thrust: ['propulsion/engine[0]/thrust-lbs'],
    afterburner: ['fcs/afterburner-norm'],
  },
  /**
   * The afterburner plume (src/render/plume.js), one, lit by `afterburner` above; the F-4C's settings say what each number is.
   *   exits     the middle of the engine's exit, the nozzle's lip, ft forward, right and down from the centre
   *             of gravity: the model's, as models/measure.mjs finds it (docs/models.md). tests/f35a-app.test.js holds it to the
   *             model within an inch.
   *   radiusFt  half of the exit's 2.73 ft
   *   flame     the F135's, by the plan (section 4, "Plume"): from two DVIDS photographs at dusk, pale pink-orange, whiter
   *             at the nozzle, a quarter to a third of the jet's length (3.9 to 5.2 m of its 15.7), faint diamonds. The
   *             colours are matched by eye: the owner's phone is their test.
   */
  plumes: {
    exits: [[-16.6, 0, 0]],
    radiusFt: 1.363,
    flame: {
      minLength: 1.6, maxLength: 4.8,
      sheath: 0xff8a6a,     // the flame's body: pale pink-orange
      core: 0xffeedd,       // whiter at the nozzle
      coreLength: 0.4,
      glow: 0xffb48a,       // the nozzle's hot inside, seen from behind
      diamonds: 0.25,
      body: 0.6,
    },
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
   * The buffet the chase camera shakes with (src/sim/buffet.js), by the angle of attack: from 20 degrees, full at
   * 26, the real jet's "heavy buffet" band (the plan, section 4). So nothing on final, at 13 degrees, and all of
   * it at the FCS's limit. The owner's phone is its test.
   */
  buffet: { onsetDeg: 20, fullDeg: 26 },
  /**
   * A name for each contact point, in the aircraft file's order. The nosewheel is first: it is the steered
   * wheel. After the wheels, the points of the airframe that reach the ground first, the model's (milestone 8,
   * pull request 5): the tail's underside is the booms under its two tails.
   */
  contacts: ['nose wheel', 'left main wheel', 'right main wheel', 'nose', 'left belly (forward)', 'right belly (forward)', 'belly', 'belly (aft)', 'nozzle',
    'left wingtip', 'right wingtip', 'left tail underside', 'right tail underside', 'left tail tip', 'right tail tip',
    'top of the left fin', 'top of the right fin', 'top of the canopy'],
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
   * rudders 30 each way. The speedbrake has no panels: the real jet's is its control surfaces, and the model's `speedbrake` toes its
   * rudders in (the model chat, 29 December 2026). The leading-edge flaps are a motion of their own, `leflap`, so that they can follow
   * the angle of attack as the real jet's do: until the aircraft file has a number for that, they go with the flaps, as before.
   */
  surfaces: {
    gear: { from: 'gear/gear-pos-norm', at: [0, 0.5, 1] },
    flaps: { from: 'fcs/flap-pos-norm', at: [0, 0.5, 1] },
    leflap: { from: 'fcs/flap-pos-norm', at: [0, 0.5, 1] },
    speedbrake: { from: 'fcs/speedbrake-pos-norm', at: [0, 0.5, 1] },
    elevator: { from: 'fcs/elevator-pos-rad', at: [15 * DEG, 0, -25 * DEG] },
    aileron: { from: 'fcs/left-aileron-pos-rad', minus: 'fcs/right-aileron-pos-rad', at: [-40 * DEG, 0, 40 * DEG] },
    rudder: { from: 'fcs/rudder-pos-rad', at: [30 * DEG, 0, -30 * DEG] },
  },
  /**
   * A flight started in the air (src/sim/starts.js; milestone 8.5, pull request 5; the owner, 25 December 2026): in
   * cruise it starts at this calibrated speed, knots, the owner's own: it has no trim, so no trim speed, and its FCS holds the line at any speed. A start on final is at
   * `tab.approach`, below. tests/speeds.test.js holds it to its card in docs/speeds.md.
   */
  starts: { cruiseKt: 350 },
  /**
   * What the menu's Airplane tab says of it (src/ui/airplane.js), as the F-4C's: his own two speeds, with no flap setting
   * beside them, since the FCS has the flaps. What it is and how it is painted are the owner's wording (#220, 31 December 2026): his own model wears the 65th
   * Aggressor Squadron's splinter (#213; since 0.0.86), and "the line should match the model" (the owner, 24 December 2026; from 0.0.70 to 0.0.85 it named
   * the stand-in's paint, a jet of the 33rd Fighter Wing, Eglin). His model, so no credit, as his others have none (the owner, 31 December 2026:
   * "Make sure the credit line in the F-35 disappears"): no card has one since.
   */
  tab: { name: 'F-35A Lightning II', rotate: 150, approach: 150, paint: 'Low-observable multirole fighter with fly-by-wire flight controls. Painted as an adversary aircraft of the 65th Aggressor Squadron.' },
};
