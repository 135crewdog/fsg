// Random's one rule, for everything the game draws: one of a list, each as likely as another, and never the one it gave
// before, so a draw always changes something. New in FSG, milestone 8.5, pull request 6 (docs/milestones/8.5.md): to 0.0.75
// the runway (Wings' randomEnd) and the airplane (milestone 6.5's draw) had it each written out; now they and the start
// (src/sim/starts.js) share it, and whatever is drawn next can. No DOM code: the Worker imports it too.

/**
 * One of `list`, never `last`. A list of one gives that one, and a `last` that is not in the list rules nothing out.
 * `roll` is the dice, a number from 0 to just under 1 (Math.random; the tests give a made-up one).
 */
export function drawOne(list, last = null, roll = Math.random) {
  const others = list.filter((one) => one !== last), left = others.length > 0 ? others : list;
  return left[Math.min(left.length - 1, Math.floor(roll() * left.length))];
}
