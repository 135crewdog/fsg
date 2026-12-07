// The rudder slider: bottom right, under the buttons, for an airplane that gives the pilot a rudder (milestone 4.5,
// pull request 7; issue #42). After src/ui/throttle.js, FSG's own (itself after 135crewdog/wings and rage).
//
// How others did it (docs/milestones/4.5.md, section 1): Infinite Flight's rudder is a slider bottom right under
// one thumb that springs back to the middle, and its users report it snapping back when the thumb drifts off it;
// Apple's game-controls guidance puts a stick "wherever the player lands their thumb", 44 points at least; Godot's
// virtual stick follows a finger that leaves it. So here:
//   - the rudder is measured from where the finger first lands, not from the groove's middle: a thumb that lands
//     off centre asks for nothing until it slides;
//   - only left and right count, and it is full 50 points either way (about a third of an inch);
//   - it stays live until that finger lifts, wherever the finger wanders, over the buttons or off the screen's
//     edge: they get none of its touch;
//   - lifted, it is centred at once. The copilot does the easing (src/sim/assists.js): he holds the slip asked
//     and brings the airplane back to coordinated.
// The softer middle, as the roll's (half the slider sends a quarter), is put on as the controls are sent
// (src/input/pilot.js, controlsFrom), as the tilt's is, so the knob shows the slider as it is held.

/** Points from where the finger lands to full rudder, either way. */
export const FULL_POINTS = 50;

/** A finger's slide, in points from where it landed (right positive), to the rudder as held: -1 (full left) to 1 (full right). */
export const rudderFromSlide = (points) => (Number.isFinite(points) ? Math.max(-1, Math.min(1, points / FULL_POINTS)) : 0);

/**
 * Makes the slider work. `root` holds the knob (`.thumb`), drawn at the groove's middle at rest; onChange(rudder)
 * is called on every change. Returns { centre(), value }: centre() lets go of the finger and centres the rudder
 * (the app calls it on pausing, on a crash and at a new flight; a finger still down then is ignored until it lifts).
 */
export function createRudder(root, onChange) {
  const thumb = root.querySelector('.thumb');
  let finger = null, from = 0, value = 0;
  const set = (rudder) => {
    value = rudder;
    thumb.style.transform = rudder === 0 ? '' : `translateX(${(rudder * FULL_POINTS).toFixed(1)}px)`;
    root.setAttribute('aria-valuenow', String(Math.round(rudder * 100)));
    onChange(rudder);
  };
  root.addEventListener('pointerdown', (event) => {
    if (finger !== null) return;
    finger = event.pointerId;
    from = event.clientX;
    root.setPointerCapture?.(event.pointerId);   // every move of this finger comes here, wherever it goes
    event.preventDefault();
  });
  root.addEventListener('pointermove', (event) => {
    if (event.pointerId !== finger) return;
    const rudder = rudderFromSlide(event.clientX - from);
    if (rudder !== value) set(rudder);
  });
  const lift = (event) => {
    if (event.pointerId !== finger) return;
    finger = null;
    set(0);
  };
  root.addEventListener('pointerup', lift);
  root.addEventListener('pointercancel', lift);   // iOS took the touch (a system gesture): the same as lifting
  root.addEventListener('lostpointercapture', lift);
  return {
    centre() { finger = null; if (value !== 0) set(0); },
    get value() { return value; },
  };
}
