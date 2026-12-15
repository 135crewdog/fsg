// The game's assists: what a helpful copilot does with the controls so the airplane is easy to fly from a
// tilted phone. In the owner's words (CLAUDE.md, "Controls and assists"): the pilot is the player, this file
// is the copilot, and an airplane's own systems (its FCS, in its aircraft file) are not. New in FSG, milestone 1 (docs/milestones/1.md, "Automatic feet and nosewheel steering" and
// "Phone at neutral = a trimmed speed").
//
// They act only through the controls a pilot has: pitch and roll trim, the rudder, the pedals on the ground, the
// nosewheel steering and the two wheel brakes. They add no force and change nothing in the aircraft file. Every number they write
// goes through the flight's one input array, so it is on the tape.
//
//   Neutral trim     set once: JSBSim's own pitch and roll trim for the aircraft's neutral speed, never moved.
//                    Phone neutral is then stick neutral, and the lean of the phone is the trim control.
//   Automatic feet   Wings' law (135crewdog/wings, src/sim/sim.js `coordinate`, commit 557a8d0): rudder against
//                    the sideslip and against where the sideslip is going a second ahead. An aircraft whose
//                    own systems do this (the F-16's flight computer) is left to them, as X-Plane does.
//   The slip asked   Where the pilot has a rudder of his own (milestone 4.5, docs/milestones/4.5.md, pull
//                    request 6; issue #42; an aircraft's `feet.slip` chooses it), the feet hold the slip he
//                    asks for, in place of none: the same law, on the sideslip less the slip asked. His rudder
//                    goes to the airplane by its own command, and the control run adds the two. The slip asked
//                    is what the airplane's own numbers say that much rudder holds, so at that slip the feet
//                    ask nothing, and take nothing of his rudder back. With his rudder centred the slip asked
//                    is none: coordinated, as it always was. After the Airbus A350's pedals: "the rudder pedal
//                    input is converted into a sideslip angle target" (Airbus Safety First, April 2025, "Use
//                    of rudder"); Boeing's patent US5170969 is the same idea. The plan flew the other ways:
//                    the feet left as they were take a third of his rudder back, and the feet switched off
//                    while he holds rudder leave the nose swinging (section 1, "Rudder").
//   Steering         on the ground the roll stick steers: the nosewheel where a pilot can steer it, and the
//                    rudder and the wheel brake on the inside of the turn where he cannot (see c172x.js).
//   The feet on the ground (milestone 5, docs/milestones/5.md, section 2, "A taildragger on the runway", and
//                    pull request 4; an aircraft's `groundFeet` gives them: every analog airplane of the fleet).
//                    The owner, 9 December 2026: "The copilot should keep the plane coordinated with the rudder.
//                    Same goes for steering on the ground. Basically, since the pilot doesn't have foot controls,
//                    the copilot does that." On the wheels, with the pilot's rudder slider centred, he holds the
//                    heading through the pedals: one more command, which the shared control run adds to the
//                    pilot's on the ground, so it moves the rudder and the steered wheel as the slider does
//                    (aircraft/simple/controls.xml). With the slider moved the pilot steers, and the copilot
//                    only resists the swing, by the airplane's own number (`groundFeet.steadies`: a
//                    taildragger's; a nosewheel airplane runs straight by itself, and its number is nothing);
//                    let go, he holds the heading the nose is swinging to. It is the
//                    assist every sim gives a pilot with no pedals (the plan's table: DCS's take-off assistance,
//                    IL-2's and War Thunder's auto-rudder; X-Plane 12's automatic rudder, below), and what a
//                    taildragger's pilot does with his feet: a tail-up Mustang with nobody's swaps ends.
//                    `GROUND_FEET` and `GroundFeet` below have the rule.
//   JSBSim's Cessna's feet on the ground (milestone 3, docs/milestones/3.md, PR 2; an aircraft's `steer.hold`
//                    chooses it: `c172p` alone, a headless test aircraft, where the tilt still steers): two jobs, three controls. The ailerons are always the pilot's tilt. The
//                    nosewheel turns the airplane as the tilt asks, less and less with speed, on one smooth
//                    curve. The rudder is the copilot's alone: it never takes the stick directly; it holds the
//                    nose against any swing the tilt did not ask for (the engine's pull), more and more as the
//                    nosewheel's share falls. After X-Plane 12's automatic rudder for pilots with no pedals,
//                    which holds the track on the ground (developer.x-plane.com, "Rudder auto-coordination").
//   The copilot's trim (Advanced Trim: milestone 4.5, docs/milestones/4.5.md, section 6, "Copilot's Trim: the
//                    rule", and pull request 11; issue #103; an aircraft's `copilotTrim` gives it, and a flight
//                    flies it while the pause screen's switch is on: from its start, or from the step the switch
//                    is turned on in flight, since milestone 5's feel round 1: docs/milestones/5.md). The owner flies a real airplane by setting pitch and
//                    power and then trimming off the control pressure; on the phone the tilt held is the pressure.
//                    So with Advanced Trim on the copilot takes off the tilt the pilot holds steady: an
//                    autopilot's elevator offload, with a fly-by-wire trim's limits (the plan's table has each
//                    source: the S-TEC 55X's 3 s wait, Boeing's and Airbus's stops on nose-up trim, Garmin's
//                    and the helicopters' button). He writes one number, his trim, which the shared control run
//                    takes as the stick's neutral in place of the rigging's (aircraft/simple/controls.xml,
//                    "Trim"); and while the Trim button is held and he has the elevator, the pitch stick's own
//                    command, held at neutral. `TRIM` and `CopilotTrim` below have the rule.
//                    Since feel round 3 (docs/milestones/4.5.md; the owner, 9 December 2026) he judges the g and
//                    the tilt's side over the wait as a whole, as those autopilots do on a filtered signal: judged
//                    at each step, a hand that wanders a degree restarted the wait at every miss and he trimmed 6%
//                    to 18% of the time. And he takes off only the tilt that is holding the airplane, not the tilt
//                    that is moving it: what the elevator holds beyond what a straight path takes is the pilot
//                    flying, and is left with him.
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const KT = 1.6878;   // ft/s in a knot
const DEG = 180 / Math.PI;
const G = 32.174;    // ft/s2

/** Wings' feet, in Wings' numbers. */
export const FEET = {
  fullRudderSlipRad: (12 * Math.PI) / 180,   // sideslip that calls for full rudder
  leadSeconds: 1,                            // the feet act on where the sideslip will be this far ahead
  slowestFps: 30 / 0.3048,                   // below this speed the sideslip's rate is worked out as if at it
  // A departure from Wings: below 20 knots the feet do nothing, and they are fully in by 40. JSBSim's sideslip
  // is the angle of whatever small velocity a standing airplane has, so it means nothing until there is airflow.
  fromKt: 20,
  fullKt: 40,
};

/**
 * The rudder a pilot's feet would hold, -1 to 1, right rudder positive. `air` has beta, alpha, bank and pitch
 * in radians, p and r in rad/s, and vtrueFps. The sideslip's rate is known without waiting to see it: the nose
 * slips when the airplane rolls at an angle of attack, when it yaws, and when gravity pulls it sideways in a bank.
 */
export function wingsFeet(air) {
  const slipRate = air.p * Math.sin(air.alpha) - air.r * Math.cos(air.alpha) + (G * Math.sin(air.bank) * Math.cos(air.pitch)) / Math.max(air.vtrueFps, FEET.slowestFps);
  return clamp((air.beta + FEET.leadSeconds * slipRate) / FEET.fullRudderSlipRad, -1, 1);
}

/** Wings' steering fade: at this ground speed the nosewheel steering is down to half (15 m/s). */
export const STEER_HALF_KT = 15 / 0.3048 / KT;

/**
 * The nosewheel's share of the tilt at a ground speed: 1 standing still, a half at `halfAtKt`, falling on a
 * smooth curve with no step. `power` 2 is Wings' curve; 3 keeps more of the steering at a taxi and lets go
 * sooner after. No `halfAtKt`: the aircraft file fades its own steering, and the share is always 1.
 */
export const wheelShare = (groundKt, { halfAtKt = 0, power = 2 } = {}) => (halfAtKt ? 1 / (1 + (groundKt / halfAtKt) ** power) : 1);

/**
 * The turn the tilt asks of the copilot's feet, rad/s, nose right positive. `hold` is the aircraft's
 * `steer.hold`; `share` the nosewheel's share now; `stick` the roll stick; `wheelRad` the nosewheel's angle
 * and `groundFps` the speed. Two parts, mixed by the share: the turn the nosewheel's own angle makes at this
 * speed (a wheel that slips makes less: `follow`), and, as the nosewheel lets go, a gentle turn for the tilt.
 */
export function askedTurn(hold, share, stick, wheelRad, groundFps) {
  return hold.follow * share * (groundFps * Math.tan(wheelRad)) / hold.wheelbaseFt + (1 - share) * hold.turnRadPerSec * stick;
}

/** Every JSBSim command an aircraft's assists write, by name. */
export function assistWrites(settings) {
  const names = [];
  if (settings.trim) for (const [name] of settings.trim.sets) names.push(name);
  // Advanced Trim's switch and the copilot's trim, at every step of every flight of an airplane whose copilot can
  // trim: the switch may be changed in flight, so both are on the tape. Off, both are written as nothing.
  if (settings.copilotTrim) names.push(settings.copilotTrim.on, settings.copilotTrim.to);
  if (settings.feet) names.push(settings.feet.to);
  if (settings.groundFeet) names.push(settings.groundFeet.to);
  if (settings.steer?.rudder) names.push(settings.steer.rudder.to);
  if (settings.steer?.wheel) names.push(settings.steer.wheel.to);
  if (settings.steer?.brakes) names.push(settings.steer.brakes.left, settings.steer.brakes.right);
  return [...new Set(names)];
}

/**
 * The copilot's trim, in the rule's own numbers (docs/milestones/4.5.md, section 6, "Copilot's Trim: the rule";
 * the owner's answers of 8 December 2026). They are the same for every airplane; an airplane's own are on its
 * card (its takeoff trim and its slowest trim speeds: aircraft/f4c/f4c.xml), one for each flap setting it has
 * (milestone 6, docs/milestones/6.md, pull request 3). Its settings say where to read them:
 *   takeoff   `knots`: the file's name for the trim speed of the takeoff flap setting, Simple Trim's own number
 *             there, so a takeoff is the same on either trim (to 0.0.55 a second number, written beside it);
 *             `flaps`: where the flaps are at that setting, 0 up to 1 fully down.
 *   slowest   a pair for each flap setting, from up to fully down: where the flaps are there, and the file's name
 *             for the slowest trim speed there. Between two settings, as the flaps travel, a straight line
 *             (`#slowestAt`), as the trim speed itself is in the airplane's file.
 */
export const TRIM = {
  waitSeconds: 1.5,                  // he starts when all of it has been true this long. The S-TEC 55X waits 3 s, and so did he
                                     // to 0.0.46; the owner, 9 December 2026: "3 seconds ... might be too long. In a game, there is
                                     // a lot of maneuvering": 1 or 2. Flown at 3, 2, 1.5 and 1 (docs/milestones/4.5.md, feel round 2)
  mostBankRad: 35 / DEG,             // the bank within this ("I don't fly perfect turns": the owner)
  leastG: 0.85, mostG: 1.25,         // the g between these, on average over the wait (Airbus: nose-up trim limited above 1.25 g)
  mostOfTheWait: 0.5,                // the tilt outside its dead zone one side for more than this share of the wait, and never the other side
  noseStillRad: 2 / DEG,             // the nose still: its pitch within this over the wait
  throttleStill: 0.02,               // the throttle still: within this over the wait
  shareASecond: 0.25,                // then a quarter of what is left each second. Flown at a quarter, a third and a half under a wandering
                                     // hand (feel round 3): a third trims up to 4.5 knots past the speed flown at 250 knots, a half 6 and hunts
  takeoffBelowKt: 40,                // on the wheels slower than this he sets takeoff trim again
};

/**
 * The names of the shared control run's numbers the copilot's trim reads at the start (aircraft/simple/): the
 * ones that make the rigging's measure, a share of the back stick, of a speed and a flap setting. `gearing` is
 * read once more at each press of the Trim button that finds the elevator nose up, and at each step it is held so.
 */
const RIGGING = {
  stallKt: 'simple/stall-clean-kt', stallLandingKt: 'simple/stall-landing-kt', liftSlope: 'simple/lift-slope', fullBackOverStall: 'simple/full-back-over-stall',
  trimKt: 'simple/trim-speed-kt', upDeg: 'simple/elevator-up-deg', downDeg: 'simple/elevator-down-deg', qPerKt2: 'simple/q-per-kt2', wingSqFt: 'metrics/Sw-sqft',
  tailPower: 'simple/tail-power',
  gearing: 'simple/pitch-gearing',
};
/** The shared control run's own trim for the configuration (aircraft/simple/controls.xml): what Simple Trim holds, and what he takes when the switch is turned on in flight. */
const RIGGINGS_TRIM = 'simple/rigging-trim';
/**
 * How full flaps pitch the nose (aircraft/simple/aero.xml; milestone 5, docs/milestones/5.md, pull request 2):
 * negative nose down, nothing for flaps that only lift. Read at the flight's first step, not with the rest: it
 * may be nothing, and a test may set it at the start, after the copilot is made.
 */
const FLAPS_PITCH = 'simple/flaps-pitch';
/**
 * How far the wing is set nose-up on the fuselage, rad: JSBSim's own wing incidence, the airplane's own number in
 * its file's metrics, nothing for the F-4C and the P-51D (milestone 6, docs/milestones/6.md, feel round 1). The
 * shared physics works on the wing's angle (aircraft/simple/aero.xml, "Lift"; simple/wing-angle-rad), which is
 * the state's angle of attack, the fuselage's, plus this.
 */
const WING_SET = 'metrics/iw-rad';

/** The least, the most and the mean of the last `n` values given: a sliding window, kept in order as it goes (two queues of where the candidates are). */
export class Lately {
  #n; #count = 0; #sum = 0; #values; #low; #high; #lowFrom = 0; #lows = 0; #highFrom = 0; #highs = 0;
  constructor(n) { this.#n = n; this.#values = new Float64Array(n); this.#low = new Float64Array(n); this.#high = new Float64Array(n); }
  clear() { this.#count = this.#lows = this.#highs = this.#sum = 0; }
  push(x) {
    const n = this.#n, v = this.#values, i = this.#count++, low = this.#low, high = this.#high;
    // What leaves the window leaves the queues first: its place in `v` is the one about to be written over.
    if (this.#lows && low[this.#lowFrom] <= i - n) { this.#lowFrom = (this.#lowFrom + 1) % n; this.#lows--; }
    if (this.#highs && high[this.#highFrom] <= i - n) { this.#highFrom = (this.#highFrom + 1) % n; this.#highs--; }
    this.#sum += i < n ? x : x - v[i % n];
    v[i % n] = x;
    while (this.#lows && v[low[(this.#lowFrom + this.#lows - 1) % n] % n] >= x) this.#lows--;
    low[(this.#lowFrom + this.#lows++) % n] = i;
    while (this.#highs && v[high[(this.#highFrom + this.#highs - 1) % n] % n] <= x) this.#highs--;
    high[(this.#highFrom + this.#highs++) % n] = i;
  }
  /** The least and the most of what the window holds, and the most less the least; nothing with nothing given. */
  get least() { return this.#count ? this.#values[this.#low[this.#lowFrom] % this.#n] : 0; }
  get most() { return this.#count ? this.#values[this.#high[this.#highFrom] % this.#n] : 0; }
  get range() { return this.most - this.least; }
  /** The mean of what the window holds (a running sum: what leaves the window is taken off as it goes). */
  get mean() { return this.#count ? this.#sum / Math.min(this.#count, this.#n) : 0; }
}

/**
 * The copilot's trim, for one flight (the rule in plain words: docs/milestones/4.5.md, section 6).
 *
 * His trim is one number in the rigging's own measure (aircraft/simple/controls.xml, simple/rigging-trim): a
 * share of the back stick, nose up positive, nothing at the clean setting, where the phone level holds the
 * airplane's clean trim speed. The control run makes the stick's neutral of it. He keeps it in `trim`; it is
 * written to JSBSim through the flight's inputs, at every step, by the assists' `apply`.
 *
 *   Takeoff trim   On the wheels below 40 knots: the trim the card gives (the speed the phone level holds at the
 *                  takeoff flap setting, with the flaps' own pitch there taken out, as Simple Trim's rigging
 *                  takes it out). On the ground he does not trim; a touch-and-go keeps what it landed with.
 *   By himself     In the air, with the bank within 35 degrees at every step of the last 1.5 s, and over that
 *                  wait as a whole: the g between 0.85 and 1.25 on average, the nose still (within 2 degrees),
 *                  the throttle still (within 2%), and the tilt outside its dead zone one side of level for most
 *                  of it and never the other side. Then he takes the tilt off as a creep, a quarter of what is
 *                  left each second, while the phone is outside its dead zone that side.
 *                  What is left is what the tilt is holding, not what it is doing. Where the elevator has been
 *                  over the wait, as a trim (`#thereNow`), less his trim, is what the stick holds. Of that, the
 *                  part that is curving the flight path is the pilot flying the airplane (a correction to his
 *                  height, a gentle pull), and is not his to take: it is the way from the wing's angle to the
 *                  angle a straight path would take, which the lift says (the lift there is, over the lift a
 *                  straight path takes). In steady flight the elevator read as a trim is the wing's angle on
 *                  the rigging's measure, to four digits at any speed, height and flap setting, so with that
 *                  part taken off what is left is the way to the trim that holds the speed flown, and he never
 *                  trims past it. (Where the flaps pitch the nose, milestone 5, the elevator holds that too,
 *                  the same in a curve as on a straight path: it is in where the elevator is and in the trim
 *                  that holds the speed flown alike, so what is left is the same.) (To 0.0.47 every limit was judged at each step, and one step outside restarted
 *                  the wait: under a hand that wanders a degree he trimmed 6% to 18% of the time. Judged as a
 *                  whole and nothing else changed, he trimmed 40% of the time and overshot, 5.7 degrees of back
 *                  tilt becoming 3 forward at 250 knots: the pilot's own corrections to his height, held through
 *                  the dead zone for 3 or 4 s, were trimmed as if they were held tilt. Feel round 3.)
 *   Slowest        By himself he never trims nose-up to a trim slower than the card's slowest trim speed for the
 *                  flaps, and never nose-up while the airplane is slower than that: by the angle of attack (more
 *                  than level flight at that speed has), so g does not fool him. Nose-down he may always trim.
 *   The button     Pressed in the air he takes the elevator, whatever the airplane is doing: his trim becomes
 *                  where the elevator is, and the pitch stick is held at neutral for as long as the button is
 *                  held, so nothing moves whatever the hands do or the speed does. Let go, the trim stays there.
 *                  None of the creep's limits are the button's (the owner, 8 December 2026, after flying 0.0.45:
 *                  "trim whatever I'm doing", and nose-up below the approach speed "always", down to the stall):
 *                  with them a press was refused in any turn, pull or push, and one time in six in level flight.
 *                  On the ground it does nothing, and a press begun there does nothing after liftoff either: he
 *                  takes the elevator only at the step the thumb lands, so a thumb left on the button through
 *                  the rotation does not freeze the elevator where the rotation had it.
 *   The switch     Every flight of an airplane whose copilot can trim has him, on or off (`on`), and the pause
 *                  screen's switch may turn him on and off in flight (milestone 5, feel round 1; the owner, 10
 *                  December 2026: "the Advanced trim switch should change the trim right away in flight, not wait
 *                  for the next Restart"). Turned on, he takes the trim from where the configuration has it at
 *                  that moment (the control run's own trim: the flaps', the afterburner's), so nothing moves as
 *                  he takes over: a controller switched in without a bump, as his feet are on the ground
 *                  (`GroundFeet`, "Letting go"). From then on it is his, and his wait starts afresh. Turned
 *                  off, he lets go of the elevator and does nothing: the control run's trim for the
 *                  configuration counts again from the next step, at once (one timing rule for every trim: it
 *                  moves with the thing itself, and a switch moves at once). Off, he keeps nothing and a held
 *                  Trim button is not a press when he is next turned on.
 *
 * Like the feet's memory, his moves on in `advance`, once for every physics step, and `apply` only reads it.
 */
class CopilotTrim {
  /** Whether Advanced Trim is on: the pause screen's switch, as the flight has it (`turn`). Off, he does nothing and nothing of his is read. */
  on = false;
  /** His trim; whether he has the elevator (the Trim button, held, and taken); which way he is trimming by himself (1 nose up, -1 nose down, 0 not: the rule as a whole, so it does not flicker with the hand); and whether the Trim button would work (in the air). */
  trim = 0;
  has = false;
  can = false;
  trimming = 0;
  #s; #n; #read; #dt;
  /** The numbers that need the weight: worked out at the first step, from the state (the weight never changes: fuel freeze). */
  #r = null;
  #takeoff; #slowest; #set;
  /**
   * Steps in a row in the air within the bank, the button not held; and over the wait: the pitch, the throttle,
   * the side of level the tilt is (1 back, -1 forward, 0 inside its dead zone), the g, where the elevator is as
   * a trim, the wing's angle, the lift that holds the airplane up and the lift a straight path takes, in g.
   */
  #steady = 0; #wait; #pitch; #throttle; #sides; #g; #there; #alpha; #up; #straight;
  /** Whether the button was down at the last step. */
  #pressed = false;
  /** The elevator's angle where he took it with the button, degrees (JSBSim's sense: nose up negative). */
  #heldDeg = 0;

  constructor(settings, stateAt, numberOf, dt, on = false) {
    this.on = on;
    this.#dt = dt;
    this.#read = numberOf;
    this.#s = { weight: stateAt('inertia/weight-lbs'), flaps: stateAt('fcs/flap-pos-norm'), elevator: stateAt('fcs/elevator-pos-rad'), alpha: stateAt('aero/alpha-rad'),
      bank: stateAt('attitude/phi-rad'), pitch: stateAt('attitude/theta-rad'), g: stateAt('accelerations/Nz'), vg: stateAt('velocities/vg-fps') };
    const n = this.#n = {};
    for (const [key, name] of Object.entries(RIGGING)) if (key !== 'gearing') n[key] = numberOf(name);
    this.#takeoff = { knots: numberOf(settings.takeoff.knots), flaps: settings.takeoff.flaps };
    this.#slowest = settings.slowest.map(([flaps, name]) => [flaps, numberOf(name)]);
    this.#set = numberOf(WING_SET);
    if (!Number.isFinite(this.#set)) throw new Error(`the copilot's trim: ${WING_SET} reads ${this.#set}`);
    // Where the flaps are at each setting: from up (0) to fully down (1), each further down than the one before, and the takeoff setting one of them.
    const ats = this.#slowest.map(([flaps]) => flaps);
    if (ats[0] !== 0 || ats.at(-1) !== 1 || ats.some((at, i) => i > 0 && !(at > ats[i - 1])) || !ats.includes(this.#takeoff.flaps)) {
      throw new Error(`the copilot's trim: the flap settings read ${ats.join(', ')}, and the takeoff setting ${this.#takeoff.flaps}`);
    }
    for (const [key, value] of [...Object.entries(n), ['takeoff trim', this.#takeoff.knots], ...this.#slowest.map(([flaps, knots]) => [`slowest trim speed at flaps ${flaps}`, knots])]) {
      if (!(value > 0)) throw new Error(`the copilot's trim: ${key} reads ${value}`);
    }
    this.#wait = Math.round(TRIM.waitSeconds / dt);
    const lately = () => new Lately(this.#wait + 1);
    this.#pitch = lately(); this.#throttle = lately(); this.#sides = lately(); this.#g = lately();
    this.#there = lately(); this.#alpha = lately(); this.#up = lately(); this.#straight = lately();
  }

  /** The rigging's measure, with the weight in it: the lift level flight takes at a knot, the flaps' lift, the sines the measure runs between. */
  #rigging(state) {
    if (this.#r) return this.#r;
    const n = this.#n, liftAtAKnot = state[this.#s.weight] / (n.qPerKt2 * n.wingSqFt), liftMax = liftAtAKnot / n.stallKt ** 2;
    const sinTrim = Math.sin(liftAtAKnot / n.trimKt ** 2 / n.liftSlope), sinFullBack = Math.sin(n.fullBackOverStall * liftMax / n.liftSlope);
    // The flaps' own pitch, in the rigging's measure: the share of the back stick whose push is the same as full flaps' (controls.xml, simple/rigging-trim).
    const flapsPitch = this.#read(FLAPS_PITCH) / n.tailPower;
    if (!Number.isFinite(flapsPitch)) throw new Error(`the copilot's trim: ${FLAPS_PITCH} over ${RIGGING.tailPower} reads ${flapsPitch}`);
    return (this.#r = { liftAtAKnot, flapsLift: liftAtAKnot / n.stallLandingKt ** 2 - liftMax, flapsPitch, sinTrim, span: Math.max(0.01, sinFullBack - sinTrim) });
  }
  /** The angle of attack of level flight at a speed with the flaps at `flaps`, rad (aero.xml, simple/trim-angle-now-rad). */
  #angleAt(r, knots, flaps) { return (r.liftAtAKnot / knots ** 2 - r.flapsLift * flaps) / this.#n.liftSlope; }
  /** The trim that holds a speed with the flaps at `flaps`: the wing's angle on the rigging's measure, less the flaps' own pitch (controls.xml, simple/rigging-trim). */
  #trimFor(r, knots, flaps) { return (Math.sin(this.#angleAt(r, knots, flaps)) - r.sinTrim) / r.span - r.flapsPitch * flaps; }
  /** The slowest trim speed with the flaps at `flaps`, knots: the card's, on straight lines between as they travel. */
  #slowestAt(flaps) {
    const list = this.#slowest;
    for (let i = 1; i < list.length; i++) {
      if (flaps <= list[i][0]) return list[i - 1][1] + (list[i][1] - list[i - 1][1]) * clamp((flaps - list[i - 1][0]) / (list[i][0] - list[i - 1][0]), 0, 1);
    }
    return list.at(-1)[1];
  }
  /**
   * Where the elevator is, as a trim: the trim whose neutral is the elevator's angle now. Nose down of the
   * clean setting that is its angle over the travel up, at any speed (controls.xml, simple/stick-neutral: a
   * forward trim is a fixed elevator angle). Nose up it is the share of the back stick, which above corner
   * speed is more than the angle's share, by the speed curve (`gearing`: read from JSBSim for the button, which
   * must be exact; taken as 1 for the creep, which below corner speed it is).
   */
  #thereNow(state, gearing = 1) {
    const deg = state[this.#s.elevator] * DEG, up = this.#n.upDeg;
    return deg >= 0 ? -deg / up : -deg / (up * gearing);
  }
  #least() { return -this.#n.downDeg / this.#n.upDeg; }

  /** The speed the phone level would hold, knots: the level-flight speed of his trim with the flaps where they are. Null where no speed is (a trim further forward than any speed holds). */
  levelKt(state) {
    const r = this.#rigging(state), flaps = state[this.#s.flaps];
    // His trim, with the flaps' own pitch put back, is the wing's angle on the rigging's measure (`#trimFor`, the other way round).
    const lift = this.#n.liftSlope * Math.asin(clamp(r.sinTrim + (this.trim + r.flapsPitch * flaps) * r.span, -1, 1)) + r.flapsLift * flaps;
    return lift > 0 ? Math.sqrt(r.liftAtAKnot / lift) : null;
  }

  /** Forgets the wait: what it has been judged by so far. */
  #forget() {
    this.#steady = 0;
    for (const kept of [this.#pitch, this.#throttle, this.#sides, this.#g, this.#there, this.#alpha, this.#up, this.#straight]) kept.clear();
  }

  /**
   * The switch, changed in flight ("The switch", above); `onGround`: whether a wheel is on the ground. Told what
   * he already is, nothing changes. On, his trim is the configuration's as the control run has it now, read from
   * JSBSim (after a step: before a flight's first, the control run's numbers are not yet worked out).
   */
  turn(on, onGround) {
    if (on === this.on) return;
    this.on = on;
    this.has = false;
    this.trimming = 0;
    this.can = on && !onGround;
    this.#forget();
    if (!on) return;
    const riggings = this.#read(RIGGINGS_TRIM);
    if (!Number.isFinite(riggings)) throw new Error(`the copilot's trim: ${RIGGINGS_TRIM} reads ${riggings}`);
    this.trim = clamp(riggings, this.#least(), 1);
  }

  /** Moves his memory on by one physics step: the state after the last one, the controls for the next, and whether a wheel is on the ground. */
  advance(state, controls, onGround) {
    const pressed = Boolean(controls.trim), rise = pressed && !this.#pressed;
    this.#pressed = pressed;
    if (!this.on) return;   // off: nothing of his is read, and a button held now is no press later
    const s = this.#s, r = this.#rigging(state), stick = controls.pitch, was = this.trim;
    this.trimming = 0;
    this.can = !onGround;
    if (onGround) {
      // On the ground he does not trim, and the button does nothing. Slower than 40 knots, takeoff trim.
      if (state[s.vg] / KT < TRIM.takeoffBelowKt) this.trim = this.#trimFor(r, this.#takeoff.knots, this.#takeoff.flaps);
      this.has = false;
      this.#forget();
      return;
    }
    const flaps = state[s.flaps], g = state[s.g], slowestKt = this.#slowestAt(flaps);
    // The slowest trim speed: the trim that holds it, and whether the airplane is slower (the wing at more angle than level flight there has).
    const slowestTrim = this.#trimFor(r, slowestKt, flaps), slow = state[s.alpha] + this.#set > this.#angleAt(r, slowestKt, flaps);

    // The Trim button. At the press, in the air, he takes the elevator where it is: at any bank and g, and
    // nose-up slower than the slowest trim speed too (the owner, 8 December 2026, after flying 0.0.45). The
    // limits are the creep's alone.
    if (!pressed) this.has = false;
    else if (rise) {
      const deg = state[s.elevator] * DEG;
      this.trim = clamp(this.#thereNow(state, deg < 0 ? this.#read(RIGGING.gearing) : 1), this.#least(), 1);
      this.has = true; this.#heldDeg = deg;
    } else if (this.has && this.#heldDeg < 0) {
      // He holds the elevator's angle. Nose up, above corner speed, the share of the back stick that is that
      // angle changes with the speed (the speed curve), so his trim follows it for as long as the button is held.
      this.trim = clamp(-this.#heldDeg / (this.#n.upDeg * this.#read(RIGGING.gearing)), this.#least(), 1);
    }

    // What the wait is judged by: the nose and the throttle (still), the tilt's side and the g (as a whole), and
    // what the tilt held is holding: where the elevator is as a trim, the wing's angle (the fuselage's, which finds
    // the path, plus the wing's setting on it), the lift that holds the airplane up (the g, less the bank's share)
    // and the lift a straight path takes (the cosine of the path's angle).
    const alpha = state[s.alpha], pitch = state[s.pitch], bank = state[s.bank];
    const sinPath = Math.sin(pitch) * Math.cos(alpha) - Math.cos(pitch) * Math.cos(bank) * Math.sin(alpha);
    this.#pitch.push(pitch); this.#throttle.push(controls.throttle); this.#sides.push(Math.sign(stick)); this.#g.push(g);
    this.#there.push(this.#thereNow(state)); this.#alpha.push(alpha + this.#set); this.#up.push(g * Math.cos(bank)); this.#straight.push(Math.sqrt(Math.max(0, 1 - sinPath * sinPath)));
    // The bank is judged at every step, and so is the button; the rest over the wait as a whole.
    if (!this.has && Math.abs(bank) <= TRIM.mostBankRad) this.#steady++;
    else this.#steady = 0;
    if (this.#steady <= this.#wait) return;
    // The tilt as a whole: outside its dead zone one side for most of the wait, and never the other side.
    const side = Math.sign(this.#sides.mean), meanG = this.#g.mean;
    if (side * this.#sides.mean <= TRIM.mostOfTheWait || this.#sides.least * this.#sides.most < 0) return;
    if (meanG < TRIM.leastG || meanG > TRIM.mostG || this.#pitch.range > TRIM.noseStillRad || this.#throttle.range > TRIM.throttleStill) return;
    // What is left for him to take off: from his trim to where the elevator has been, as a trim, less the part of
    // that which is curving the flight path, not holding it: the way from the wing's angle to the angle it would
    // have with the path straight (as much less as the lift a straight path takes is less than the lift there is).
    const lift = (angle) => angle + r.flapsLift * flaps / this.#n.liftSlope, wing = this.#alpha.mean;
    const straight = lift(wing) * this.#straight.mean / Math.max(0.5, this.#up.mean) - lift(0);
    const left = this.#there.mean - (Math.sin(wing) - Math.sin(straight)) / r.span - was;
    // Only the way the tilt is held; and by himself never nose-up past the slowest trim speed, nor while the airplane is slower.
    if (side * left <= 0 || (side > 0 && (slow || slowestTrim <= was))) return;
    this.trimming = side;
    // He moves while the phone is outside its dead zone that side: a share of what is left each second, and never past it.
    if (side * stick <= 0) return;
    let move = side * Math.min(TRIM.shareASecond * this.#dt, 1) * Math.abs(left);
    if (move > 0) move = Math.min(move, slowestTrim - was);
    this.trim = clamp(was + move, this.#least(), 1);
  }
}

/**
 * The copilot's feet on the ground, in the rule's own numbers: the same for every airplane (milestone 5,
 * docs/milestones/5.md, pull request 4, "As built", has the flights).
 */
export const GROUND_FEET = {
  // Pedal for each degree the nose is off the heading he holds: full pedal at 2.5 degrees. The figure the P-51D's
  // first takeoffs were flown with, by a test pilot's feet on the slider (pull request 3).
  perDeg: 0.4,
  // Pedal against each degree a second the nose is swinging, while he holds a heading: full pedal at 5 degrees a
  // second. (While the pilot steers, how hard he resists the swing is the airplane's own number, its settings'
  // `groundFeet.steadies`: see `GroundFeet`, "Steering".)
  perDegASecond: 0.2,
  // Off the wheels he keeps his heading and his pedals this long: the time the control run takes to swap the
  // pedals for the air's rudder (aircraft/simple/controls.xml, simple/on-the-ground), so that nothing jumps at a
  // liftoff and a skip shorter than that is not a new landing.
  keepsSeconds: 1 / 3,
};

/**
 * The copilot's feet on the ground, for one flight: what he asks of the pedals, which the shared control run adds
 * to the pilot's and sends to the rudder and the steered wheel (aircraft/simple/controls.xml, simple/ground-pedals).
 *
 *   Holding     With a wheel on the ground and the slider centred he holds a heading: pedal against the nose's
 *               angle off it and against its swing, an autopilot's heading hold with a yaw damper (Stevens,
 *               Lewis and Johnson, "Aircraft Control and Simulation", the chapters on the yaw damper and the
 *               heading hold; Reasoned: from memory). It is the nose he holds, not the track: the tyres bring
 *               the track to the nose, so the airplane goes where it points.
 *   Steering    With the slider moved at all he holds no heading, and only resists the swing, by the airplane's
 *               own number (`steadies`, pedal for each degree a second). The slider's own pedal goes straight
 *               to the rudder and the wheel, as it always did; his comes off it as the nose swings faster, so
 *               a slider held gives a turn that settles, not a swing that grows. A taildragger needs it: with
 *               him doing nothing while the pilot steers, the slider full for 2 s at 100 knots, tail up, brought
 *               the P-51D's nose 21 degrees round, twice its line's most; at 0.15, 0.2 and 0.25 it comes 8.5,
 *               7.0 and 6.0 degrees round (the line: 2 to 10), and the P-51D's number is 0.2. A nosewheel
 *               airplane runs straight by itself and needs none: steadied by 0.2 the F-4C's slider turned it
 *               half as far at 100 knots and a seventh as far at 30 (a small push for 3 s: 0.8 degrees for
 *               1.4, and 1.6 for 11.6), which failed two older lines and is not "it steers as before"; the
 *               F-4C's number is nothing, and with the slider moved he leaves its pedals alone.
 *   Letting go  The moment he starts to hold, the heading he takes is the one the nose is swinging to: the
 *               heading at which his pedals are neutral for the swing it has (ahead of the nose by its swing
 *               times `perDegASecond` over `perDeg`: half a second's worth). So his pedals do not jump as he
 *               takes over (a controller switched in without a bump: Astrom and Hagglund, "PID Controllers",
 *               bumpless transfer; Reasoned: from memory), and he does not drag the nose back to where the
 *               thumb happened to lift. The same at a touchdown, and as he comes in with the speed.
 *   With speed  He comes in from 20 to 40 knots, as his feet do in the air (`FEET`), by the same airspeed. Slower
 *               he does nothing and holds no heading: a taxi is the pilot's, wheel and all, and what the nose
 *               did there is not saved up to be paid back when the speed comes (the lesson of `#drift`, below).
 *               A taildragger slower than that sits on its tailwheel and runs straight by itself.
 *
 * His memory is one number, the heading. It moves on in `advance`, once for every physics step; `apply` only
 * writes what this keeps.
 */
class GroundFeet {
  /** What he asks of the pedals, -1 to 1, right positive. */
  pedals = 0;
  #s; #dt;
  /** Pedal against each degree a second of swing while the pilot steers: the airplane's own number (its settings' `groundFeet.steadies`). */
  #steadies;
  /** The heading he holds, degrees; null while he holds none. */
  #heading = null;
  /** How long no wheel has touched, s. */
  #off = Infinity;

  constructor(stateAt, dt, steadies = 0) {
    this.#dt = dt;
    this.#steadies = steadies;
    this.#s = { heading: stateAt('attitude/psi-rad'), rate: stateAt('velocities/r-rad_sec'), vc: stateAt('velocities/vc-kts') };
  }

  /** Moves his memory on by one physics step: the state after the last one, the controls for the next, and whether a wheel is on the ground. */
  advance(state, controls, onGround) {
    const F = GROUND_FEET, s = this.#s;
    this.#off = onGround ? 0 : this.#off + this.#dt;
    if (this.#off > F.keepsSeconds) { this.#heading = null; this.pedals = 0; return; }
    const heading = state[s.heading] * DEG, swing = state[s.rate] * DEG, share = clamp((state[s.vc] - FEET.fromKt) / (FEET.fullKt - FEET.fromKt), 0, 1);
    const steering = (controls.rudder ?? 0) !== 0;
    if (steering || share === 0) this.#heading = null;
    else this.#heading ??= heading + (F.perDegASecond / F.perDeg) * swing;
    const off = this.#heading === null ? 0 : ((heading - this.#heading + 540) % 360) - 180;
    this.pedals = share * clamp(-F.perDeg * off - (steering ? this.#steadies : F.perDegASecond) * swing, -1, 1);
  }
}

/**
 * One flight's assists. `settings` is the aircraft's `assists` (src/sim/aircraft/); `stateAt` and `inputAt`
 * give where a JSBSim name is in the flight's state and input arrays; `wheels` is where each wheel's
 * "on the ground" number is in the state.
 */
export class Assists {
  #s;
  #in;
  #wheels;
  #settings;
  #feet;
  #air = { beta: 0, alpha: 0, bank: 0, pitch: 0, p: 0, r: 0, vtrueFps: 0, roll: 0 };
  #dt;
  /** The sideslip the airplane holds with full rudder and no help, rad: its own numbers. 0 where the pilot has no rudder. */
  #fullSlip = 0;
  /**
   * JSBSim's Cessna's (`steer.hold`). How far the nose has swung, unasked, on the ground (rad), forgotten slowly: the copilot's sense of the
   * heading it is holding. It is moved on by `advance`, once for every physics step and never by `apply`, so
   * that sending the same controls twice changes nothing. It gathers only as fast as the feet have a say
   * (the hold's weight): a swing at a taxi, where the nosewheel has the airplane and the feet have none, is
   * not saved up to be paid back when the speed comes. (Both found by Codex's review of pull request 40.)
   */
  #drift = 0;
  /** The copilot's trim (`CopilotTrim`), for an airplane whose settings give it (`copilotTrim`), on or off; null for any other. */
  #trim = null;
  /** Whether the flight started with Advanced Trim on: then the switch is set from before JSBSim's first step. */
  #startsOn = false;
  /** The copilot's feet on the ground (`GroundFeet`), for an airplane whose settings give them (`groundFeet`); null for any other. */
  #ground = null;

  /**
   * `numberOf` gives one of the airplane's own numbers by JSBSim's name: needed for an aircraft whose feet hold
   * a slip the pilot asks for (`feet.slip`: the names of its rudder's power and of its fin's stiffness, whose
   * ratio is the slip full rudder holds, as they are before the first step), and for the copilot's trim.
   *
   * `copilotTrim`: the flight starts with Advanced Trim on (for an aircraft whose settings have `copilotTrim`; on
   * any other it changes nothing). Off, the copilot does no trimming until the switch is turned on (`switchTrim`),
   * and writes the switch and his trim as nothing, which is what the control run has them as.
   */
  constructor(settings, stateAt, inputAt, wheels, dt = 1 / 120, numberOf = null, { copilotTrim = false } = {}) {
    this.#dt = dt;
    if (settings.copilotTrim) this.#trim = new CopilotTrim(settings.copilotTrim, stateAt, numberOf, dt, this.#startsOn = Boolean(copilotTrim));
    if (settings.groundFeet) this.#ground = new GroundFeet(stateAt, dt, settings.groundFeet.steadies);
    if (settings.feet?.slip) {
      this.#fullSlip = numberOf(settings.feet.slip.power) / numberOf(settings.feet.slip.stiffness);
      if (!(this.#fullSlip > 0 && this.#fullSlip < 1)) throw new Error(`the slip full rudder holds reads ${this.#fullSlip} rad`);
    }
    this.#settings = settings;
    this.#wheels = wheels;
    this.#feet = settings.feet ? settings.feet.law ?? wingsFeet : null;
    const state = (name) => stateAt(name);
    this.#s = {
      beta: state('aero/beta-rad'), alpha: state('aero/alpha-rad'), bank: state('attitude/phi-rad'), pitch: state('attitude/theta-rad'),
      p: state('velocities/p-rad_sec'), r: state('velocities/r-rad_sec'), vtrue: state('velocities/vtrue-kts'), vc: state('velocities/vc-kts'), vg: state('velocities/vg-fps'),
      wheel: state('fcs/steer-pos-deg'),
    };
    const { steer = {} } = settings;
    this.#in = {
      trim: (settings.trim?.sets ?? []).map(([name, value]) => [inputAt(name), value]),
      rudder: settings.feet ? inputAt(settings.feet.to) : steer.rudder ? inputAt(steer.rudder.to) : -1,
      wheel: steer.wheel ? inputAt(steer.wheel.to) : -1,
      left: steer.brakes ? inputAt(steer.brakes.left) : -1,
      right: steer.brakes ? inputAt(steer.brakes.right) : -1,
      pedals: this.#ground ? inputAt(settings.groundFeet.to) : -1,
      trimOn: this.#trim ? inputAt(settings.copilotTrim.on) : -1,
      copilotTrim: this.#trim ? inputAt(settings.copilotTrim.to) : -1,
      pitchStick: this.#trim ? inputAt(settings.copilotTrim.stick) : -1,
    };
  }

  /** The values the assists hold from before JSBSim's first step, as [name, value] pairs: the trim, and that Advanced Trim is on, for a flight that starts with it. */
  get startSets() {
    return [...(this.#settings.trim?.sets ?? []).map(([name, value]) => [name, value]), ...(this.#startsOn ? [[this.#settings.copilotTrim.on, 1]] : [])];
  }

  /** Whether the flight flies Advanced Trim now. */
  get copilotTrimOn() { return Boolean(this.#trim?.on); }

  /**
   * The pause screen's Advanced trim switch, changed in flight: `state` is the state after the last step. On an
   * airplane whose copilot cannot trim it changes nothing. Returns whether the flight now flies Advanced Trim.
   */
  switchTrim(on, state) {
    if (!this.#trim) return false;
    let onGround = false;
    for (const i of this.#wheels) if (state[i] === 1) { onGround = true; break; }
    this.#trim.turn(Boolean(on), onGround);
    return this.#trim.on;
  }

  /**
   * The copilot's trim as a flight tells it, beside its state: whether he has the elevator (`has`), which way
   * he is trimming by himself (`trimming`: 1 nose up, -1 nose down, 0 not), the speed the phone level would
   * hold, knots (`knots`; null where no speed is) and whether the Trim button would work now (`can`: in the air). Null while the flight does not fly Advanced Trim.
   */
  copilotTrim(state) {
    const trim = this.#trim;
    return trim?.on ? { has: trim.has, trimming: trim.trimming, knots: trim.levelKt(state), can: trim.can } : null;
  }

  /** The swing nobody asked for, rad/s: the yaw rate, less the turn the tilt is asking for (`askedTurn`). */
  #swing(state, stick, share) {
    const s = this.#s, { steer } = this.#settings;
    return state[s.r] - askedTurn(steer.hold, share, stick, (steer.wheel.sign * state[s.wheel] * Math.PI) / 180, state[s.vg]);
  }

  /**
   * Moves the copilot's memory on by one physics step: call it once before each step, with the state after
   * the last one and the controls as they are. `apply` only reads what this keeps.
   */
  advance(state, controls) {
    const { steer = {} } = this.#settings, hold = steer.hold;
    if (!this.#trim && !this.#ground && (!hold || !this.#feet)) return;
    let onGround = false;
    for (const i of this.#wheels) if (state[i] === 1) { onGround = true; break; }
    this.#trim?.advance(state, controls, onGround);
    this.#ground?.advance(state, controls, onGround);
    if (!hold || !this.#feet) return;
    if (!onGround) { this.#drift = 0; return; }
    const share = wheelShare(state[this.#s.vg] / KT, steer.wheel), weight = (1 - share) ** 2;
    this.#drift += (weight * this.#swing(state, controls.roll, share) - this.#drift / hold.forgetSeconds) * this.#dt;
  }

  /**
   * Writes the assists' commands into `inputs`, from the state after the last step and the roll stick.
   * The controls' own commands are already there; only the wheel brakes are shared, and the assists never
   * take a brake off: each gets the larger of what the brakes toggle and the steering ask.
   */
  apply(state, controls, inputs) {
    const s = this.#s, at = this.#in, { feet, steer = {} } = this.#settings;
    for (const [i, value] of at.trim) inputs[i] = value;
    // Advanced Trim's switch and the copilot's trim (off, both nothing); and while he has the elevator (the Trim
    // button, held), the pitch stick is not read.
    if (this.#trim) {
      const { on } = this.#trim;
      inputs[at.trimOn] = on ? 1 : 0;
      inputs[at.copilotTrim] = on ? this.#trim.trim : 0;
      if (on && this.#trim.has) inputs[at.pitchStick] = 0;
    }

    // The copilot's pedals on the ground: the control run counts them only there.
    if (this.#ground) inputs[at.pedals] = this.#settings.groundFeet.sign * this.#ground.pedals;

    let onGround = false;
    for (const i of this.#wheels) if (state[i] === 1) { onGround = true; break; }
    const stick = controls.roll, groundKt = state[s.vg] / KT;
    const share = steer.wheel ? wheelShare(groundKt, steer.wheel) : 0, hold = steer.hold;

    if (at.rudder >= 0) {
      let rudder = 0;   // right rudder positive
      if (this.#feet) {
        const air = this.#air;
        // The slip the pilot's rudder asks for: right rudder, nose right, the air from the left (JSBSim's negative).
        air.beta = this.#fullSlip ? state[s.beta] + clamp(controls.rudder ?? 0, -1, 1) * this.#fullSlip : state[s.beta];
        air.alpha = state[s.alpha]; air.bank = state[s.bank]; air.pitch = state[s.pitch];
        air.p = state[s.p]; air.r = state[s.r]; air.vtrueFps = state[s.vtrue] * KT; air.roll = stick;
        let held = 0;
        if (hold && onGround) {
          // The swing nobody asked for: the yaw rate, less the turn the tilt is asking for. The feet's own
          // law sees only that (it must not push against an asked-for turn), and so does the hold.
          const swing = this.#swing(state, stick, share);
          air.r = swing;
          held = -((1 - share) ** 2) * hold.rate * swing - hold.heading * this.#drift;
        }
        rudder = this.#feet(air) * clamp((state[s.vc] - FEET.fromKt) / (FEET.fullKt - FEET.fromKt), 0, 1) + held;
      }
      if (onGround && steer.rudder) rudder += stick;
      inputs[at.rudder] = (feet ?? steer.rudder).sign * clamp(rudder, -1, 1);
    }
    if (at.wheel >= 0) inputs[at.wheel] = onGround ? steer.wheel.sign * stick * share : 0;
    if (at.left >= 0 && onGround) {
      const ask = steer.brakes.strength * clamp(1 - groundKt / steer.brakes.untilKt, 0, 1);
      inputs[at.left] = Math.max(inputs[at.left], ask * clamp(-stick, 0, 1));
      inputs[at.right] = Math.max(inputs[at.right], ask * clamp(stick, 0, 1));
    }
  }
}
