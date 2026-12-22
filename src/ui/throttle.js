// The throttle: a knob in a groove on the left edge. It stays where it is left.
// After 135crewdog/wings, src/ui/throttle.js, commit 6d689b7 (itself after 135crewdog/rage, src/ui/throttle.js).
// Changed for FSG: Wings' throttle always had a detent at MIL and an afterburner above it. Here that is for
// an airplane that has them (`mil`, the throttle position of MIL power): a finger anywhere in a band around
// the mark gives exactly MIL, so reaching for MIL gets MIL, and the band has to be crossed to light the
// afterburner. An airplane with no afterburner (the Cessna) has a plain throttle: idle at the bottom, full at
// the top, a straight line between, and no caution stripes.
//
// Milestone 6, pull request 6 (docs/milestones/6.md): a detent with no afterburner (`detent`, the throttle position
// of one power setting the airplane's settings name: the KC-135R's 60% N1). It is the MIL detent's band, as wide, cut
// out of the plain throttle where the detent falls, so the throttle either side of it is still one straight line of
// the same gearing; anywhere in the band gives exactly the detent. Felt and not seen (the owner, 14 December 2026:
// "It's just an invisible detent. You feel it, you don't see it"): no stripes, no mark, no change of colour. The
// knob holds still while the thumb crosses the band, which is the feel: iPhone Safari gives a web app no vibration.
// War Wagon's throttle has a detent of its own, at maximum continuous thrust (135crewdog/warwagon, CLAUDE.md).
//
// Version 0.0.66 (issue #184, a player's throttle dead in flight): it cannot be left waiting for a finger that is gone.
// iOS can take a touch and never say it ended, neither pointerup nor pointercancel (WebKit bug 322561, iOS 27; Flutter
// met the same, flutter/flutter#188781). To 0.0.65 the first finger kept the throttle until it was said to lift, so one
// lost that way locked out every touch after it, and Restart did not free it. Now the newest finger to land has the
// throttle, one from before is ignored, and it lets go when the capture is lost, and whenever the flight stops (letGo).

// Places along the track, 0 at the bottom, 1 at the top, for a throttle with a MIL detent.
const DRY = 0.66;    // idle to MIL runs up to here
const MARK = 0.72;   // where the thumb sits at MIL, and where the caution stripes start
const BURNER = 0.8;  // the afterburner starts here and is full at the top
const BAND = BURNER - DRY;   // how much of the track a detent holds

/** Where a detent with no afterburner holds, along the track: { from, to, mark } (the band's ends, and the knob's place in its middle). */
function band(detent) {
  const from = detent * (1 - BAND), to = from + BAND;
  return { from, to, mark: (from + to) / 2 };
}

/**
 * A finger's place along the track (0 bottom, 1 top) to a throttle position 0..1. `mil`: MIL's position, or null for
 * none. `detent`: a detent with no afterburner, its throttle position, or null for none (an airplane has one or the other).
 */
export function throttleFromPosition(place, mil = null, detent = null) {
  const p = Math.max(0, Math.min(1, place));
  if (mil === null && detent !== null) {
    const { from, to } = band(detent);
    if (p < from) return (p / from) * detent;
    if (p <= to) return detent;
    return detent + ((p - to) / (1 - to)) * (1 - detent);
  }
  if (mil === null) return p;
  if (p <= DRY) return (p / DRY) * mil;
  if (p <= BURNER) return mil;
  return mil + ((p - BURNER) / (1 - BURNER)) * (1 - mil);
}

/** The other way, for drawing the thumb: at MIL, or at the detent, it sits on the mark. */
export function positionFromThrottle(throttle, mil = null, detent = null) {
  if (mil === null && detent !== null) {
    const { from, to, mark } = band(detent), t = Math.max(0, Math.min(1, throttle));
    if (t < detent) return (t / detent) * from;
    if (t === detent) return mark;
    return to + ((t - detent) / (1 - detent)) * (1 - to);
  }
  if (mil === null) return Math.max(0, Math.min(1, throttle));
  if (throttle < mil) return (throttle / mil) * DRY;
  if (throttle === mil) return MARK;
  return BURNER + ((throttle - mil) / (1 - mil)) * (1 - BURNER);
}

/**
 * Makes the slider work. onChange(throttle) is called on every change. Returns { set(throttle), letGo() }: letGo()
 * lets go of the finger and leaves the throttle where it is (the app calls it on pausing, on a crash and at a new
 * flight; a finger still down then is ignored until it lands again).
 */
export function createThrottle(root, onChange, { mil = null, detent = null } = {}) {
  const rail = root.querySelector('.rail'), thumb = root.querySelector('.thumb'), stripes = root.querySelector('.ab');
  // The caution stripes run from the knob's place at MIL to the top of the groove; with no afterburner there are none.
  stripes.hidden = mil === null;
  // (The knob travels between the middles of the groove's rounded ends, 7 px in from each: 0.0.41.)
  if (mil !== null) stripes.style.bottom = `calc(7px + ${MARK} * (100% - 14px))`;
  let finger = null;
  const set = (throttle) => {
    const value = Number.isFinite(throttle) ? Math.max(0, Math.min(1, throttle)) : 0;
    const place = positionFromThrottle(value, mil, detent);
    thumb.style.top = `${(1 - place) * 100}%`;
    root.classList.toggle('burner', mil !== null && value > mil);
    root.setAttribute('aria-valuenow', String(Math.round(value * 100)));
    onChange(value);
  };
  const follow = (event) => {
    const r = rail.getBoundingClientRect();
    set(throttleFromPosition(1 - (event.clientY - r.top) / r.height, mil, detent));
  };
  root.addEventListener('pointerdown', (event) => {
    finger = event.pointerId;   // the newest finger has it, whatever became of the one before
    root.setPointerCapture?.(event.pointerId);
    follow(event);
    event.preventDefault();
  });
  root.addEventListener('pointermove', (event) => { if (event.pointerId === finger) follow(event); });
  const lift = (event) => { if (event.pointerId === finger) finger = null; };
  root.addEventListener('pointerup', lift);
  root.addEventListener('pointercancel', lift);   // iOS took the touch (a system gesture): the same as lifting
  root.addEventListener('lostpointercapture', lift);
  return { set, letGo() { finger = null; } };
}
