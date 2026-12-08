// The Trim button: bottom left, inboard of the throttle (the owner, 8 December 2026), on a flight that flies Copilot's
// Trim for an airplane whose settings give it the control (milestone 4.5, pull request 12; issue #103). After
// src/ui/rudder.js, FSG's own.
//
// How others did it (docs/milestones/4.5.md, section 6): a helicopter's force trim release is held. "The pilot should
// press the FTR, manipulate the controls to their desired position, and then release the FTR" (US Army, the AH-64's
// note; the FAA's Helicopter Flying Handbook, ch. 4). Garmin's autopilots trim nothing while the pilot holds the
// control-wheel-steering button. So here:
//   - held, it sends `trim`; the flight's copilot then holds the stabilator where it is, if he could trim then, and
//     the pilot moves the phone to where he wants level to be;
//   - let go, if the flight said the copilot had the stabilator, the phone's angle in pitch at that moment becomes the
//     tilt's neutral, in the same message that lets the button go, so the stick sent with it is neutral and nothing
//     jumps. The roll's neutral is not touched. If the flight said he did not have it, only the button is let go;
//   - it stays held until that finger lifts, wherever it wanders: a drag that starts on it presses nothing else;
//   - it is white while the copilot has the stabilator, and see-through otherwise; a chevron up or down beside the
//     word shows while the copilot trims by himself (MSFS's auto-trim, which players call "totally opaque", is what
//     to avoid). The word is only "Trim" (the owner).

/**
 * Makes the button work. `root` is the button, holding the chevron (`.arrow`). `tilt` is src/input/tilt.js's;
 * `said()` is what the flight last said of the copilot's trim, beside its state ({ has, trimming, knots }, or null);
 * `onChange(held)` is called when the button is pressed and when it is let go, and sends the controls: when it is let
 * go after a press the flight took, the tilt's new neutral is already set. Returns { letGo(), show(trim), held }:
 * letGo() lets go of the finger as a lift does (the app calls it on pausing, on a crash and at a new flight; a finger
 * still down then is ignored until it lifts); show(trim) draws what the flight says.
 */
export function createTrimButton(root, { tilt, said, onChange }) {
  let finger = null, held = false;
  const release = () => {
    if (!held) return;
    held = false;
    if (said()?.has) tilt.levelPitch();
    onChange(false);
  };
  root.addEventListener('pointerdown', (event) => {
    if (finger !== null) return;
    finger = event.pointerId;
    root.setPointerCapture?.(event.pointerId);   // every move of this finger comes here, wherever it goes
    event.preventDefault();
    held = true;
    onChange(true);
  });
  const lift = (event) => {
    if (event.pointerId !== finger) return;
    finger = null;
    release();
  };
  root.addEventListener('pointerup', lift);
  root.addEventListener('pointercancel', lift);   // iOS took the touch (a system gesture): the same as lifting
  root.addEventListener('lostpointercapture', lift);
  let shown = '';
  return {
    letGo() { finger = null; release(); },
    show(trim) {
      const has = Boolean(trim?.has), way = trim?.trimming > 0 ? 'up' : trim?.trimming < 0 ? 'down' : '';
      const now = `${has} ${way}`;
      if (now === shown) return;   // a state comes every 10 ms; the page is touched only when it changes
      shown = now;
      root.setAttribute('aria-pressed', String(has));
      if (way) root.dataset.trimming = way; else delete root.dataset.trimming;
    },
    get held() { return held; },
  };
}
