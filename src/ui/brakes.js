// The Brakes button with no weight on the wheels (milestone 5, pull request 5; issue #111; the owner, 9 December
// 2026: "the brakes button should be faded clear and not work when there is no weight on wheels"). After
// src/ui/trim.js, which fades the Trim button where it does nothing, on the ground. FSG's own.
//
// With any wheel on the ground it is the button it always was: a tap puts the brakes on or lets them go, white on
// and see-through off. With none it is faded, as the Trim button is on the ground and the flap rocker's chevron at
// its last setting, and a tap changes nothing: the brakes stay as they were left, the button's colour still says
// which, and on touchdown they are that. The flight has the same rule for itself, whatever it is sent
// (src/sim/game.js, DEAD_IN_THE_AIR), so the two cannot disagree for longer than a state takes to come (10 ms).

/**
 * Makes the button work. `root` is the button; `onTap()` is called for a tap that counts, and puts the brakes on or
 * lets them go. Returns { show(onWheels), dead }: show(onWheels) is called with whether any wheel is on the ground,
 * at a new flight and with every state, and fades the button or brings it back; `dead` is true while a tap does
 * nothing.
 */
export function createBrakesButton(root, onTap) {
  let dead = false;
  root.addEventListener('click', () => { if (!dead) onTap(); });
  return {
    show(onWheels) {
      if (dead === !onWheels) return;   // a state comes every 10 ms; the page is touched only when it changes
      dead = !onWheels;
      root.setAttribute('aria-disabled', String(dead));
    },
    get dead() { return dead; },
  };
}
