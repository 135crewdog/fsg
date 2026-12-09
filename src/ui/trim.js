// The Trim button: bottom left, inboard of the throttle (the owner, 8 December 2026), on a flight that flies Copilot's
// Trim for an airplane whose settings give it the control (milestone 4.5, pull request 12; issue #103). After
// src/ui/rudder.js, FSG's own.
//
// How others did it (docs/milestones/4.5.md, section 6): a helicopter's force trim release is held. "The pilot should
// press the FTR, manipulate the controls to their desired position, and then release the FTR" (US Army, the AH-64's
// note; the FAA's Helicopter Flying Handbook, ch. 4). Garmin's autopilots trim nothing while the pilot holds the
// control-wheel-steering button. So here:
//   - held, it sends `trim`; the flight's copilot then holds the stabilator where it is (in the air, always: the owner, 8 December 2026), and
//     the pilot moves the phone to where he wants level to be;
//   - let go, if the flight said the copilot had the stabilator, the phone's angle in pitch at that moment becomes the
//     tilt's neutral, in the same message that lets the button go, so the stick sent with it is neutral and nothing
//     jumps. The roll's neutral is not touched. If the flight said he did not have it, only the button is let go;
//   - it stays held until that finger lifts, wherever it wanders: a drag that starts on it presses nothing else;
//   - it is white while the copilot has the stabilator, and see-through otherwise; faded, as the flap rocker's
//     chevron is at its last setting, where it does nothing: on the ground (the owner, 9 December 2026). A chevron
//     beside the word shows while the copilot trims by himself: up for a faster trim speed, nose down, and down for
//     a slower one, nose up, as a trim wheel is seen to turn in a cockpit (the owner, 9 December 2026; to 0.0.46
//     it pointed the way the nose went) (MSFS's auto-trim, which players call "totally opaque", is what
//     to avoid). The word is only "Trim" (the owner).

/**
 * Makes the button work. `root` is the button, holding the chevron (`.arrow`). `tilt` is src/input/tilt.js's;
 * `said()` is what the flight last said of the copilot's trim, beside its state ({ has, trimming, knots, can }, or null);
 * `onChange(held)` is called when the button is pressed and when it is let go, and sends the controls: when it is let
 * go after a press the flight took, the tilt's new neutral is already set. For a press, it returns what sending it
 * returns: a promise that settles once the flight has the message (src/fdm.js, controls), or nothing if nothing was
 * sent. Returns { letGo(), show(trim), held }: letGo() lets go of the finger as a lift does (the app calls it on
 * pausing, on a crash and at a new flight; a finger still down then is ignored until it lifts); show(trim) is called
 * with what the flight says beside every state, and draws it.
 *
 * Whether the copilot has the stabilator is decided by the flight at the step it takes the press, and holds until the
 * button is let go (src/sim/assists.js). A state that answers a press is the first one to come after the flight has
 * the press; one already on its way does not. So a thumb lifted before that answer has come (a quick tap) waits for
 * it, a state or so, about 10 ms, before the button is let go (Codex, on pull request 12): decided from the state
 * before, a tap the copilot took would set no new level, and the stick held would be added to his new trim.
 */
export function createTrimButton(root, { tilt, said, onChange }) {
  let finger = null, held = false, press = 0, taken = false, answered = false, waiting = false;
  const decide = () => {
    waiting = false;
    if (said()?.has) tilt.levelPitch();
    onChange(false);
  };
  const release = (now = false) => {
    if (!held) return;
    held = false;
    if (answered || now) decide();
    else waiting = true;   // decided when the flight's answer to this press comes (show)
  };
  root.addEventListener('pointerdown', (event) => {
    if (finger !== null) return;
    finger = event.pointerId;
    root.setPointerCapture?.(event.pointerId);   // every move of this finger comes here, wherever it goes
    event.preventDefault();
    if (waiting) decide();   // the last press's answer never came: let it go first
    held = true;
    taken = answered = false;
    const mine = ++press, sent = onChange(true);
    const had = () => { if (mine === press) taken = true; };
    const lost = () => { if (mine !== press) return; taken = answered = true; if (waiting) decide(); };   // never got there
    if (sent && typeof sent.then === 'function') sent.then(had, lost);
    else taken = answered = true;   // nothing went to a flight (none is running): nothing to wait for
  });
  const lift = (event) => {
    if (event.pointerId !== finger) return;
    finger = null;
    release();
  };
  // iOS's magnifying loupe: a thumb held on a word, or a quick tap and then held, brings up a magnified bubble over
  // the button (the owner's phone, 0.0.44), although the page lets nothing be selected. CSS alone does not stop the
  // tap-then-hold one; cancelling the touch's own action on this button does (WebKit bugs 231161 and 251572, and the
  // three.js forum's "iPhone - how to remove text selection magnifier"). It cancels no pointer event, and the button
  // listens for nothing else.
  root.addEventListener('touchstart', (event) => event.preventDefault(), { passive: false });
  root.addEventListener('pointerup', lift);
  root.addEventListener('pointercancel', lift);   // iOS took the touch (a system gesture): the same as lifting
  root.addEventListener('lostpointercapture', lift);
  let shown = '';
  return {
    letGo() {
      finger = null;
      if (held) release(true);
      else if (waiting) decide();
    },
    show(trim) {
      if (taken) answered = true;   // this state came after the flight had the press: it says whether he took it
      if (waiting && answered) decide();
      const has = Boolean(trim?.has), way = trim?.trimming > 0 ? 'down' : trim?.trimming < 0 ? 'up' : '';   // nose up is a slower trim speed: the chevron down
      const off = Boolean(trim) && trim.can === false;   // where the button does nothing (on the ground)
      const now = `${has} ${way} ${off}`;
      if (now === shown) return;   // a state comes every 10 ms; the page is touched only when it changes
      shown = now;
      root.setAttribute('aria-pressed', String(has));
      root.setAttribute('aria-disabled', String(off));
      if (way) root.dataset.trimming = way; else delete root.dataset.trimming;
    },
    get held() { return held; },
  };
}
