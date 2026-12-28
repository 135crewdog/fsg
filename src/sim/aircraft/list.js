// The airplanes the app can fly, in the order the pause screen's Airplane picker lists them. New in FSG,
// milestone 3 re-planned, pull request 2 (docs/milestones/3-replan.md; issue #44). One list: the page builds the
// picker from it and flies the pilot's choice (src/main.js), the Worker knows the same airplanes by it
// (src/sim/flight-run.js), and the service worker's test works out from it what the app downloads
// (tests/app.test.js). No DOM code: the Worker imports it too.
//
// The pilot's choice is kept between visits as the airplane's `model` (its JSBSim name, `f4c`). A saved name that
// is not in the list (an airplane since taken out, or nothing saved) gives the first.
//
// Since version 0.0.28 the list is one airplane, the F-4C (the owner, 28 November 2026: "So, we have a picker but
// only one plane to pick. That's fine."). JSBSim's C172 and the NASA F-4C have left it: a choice saved for either
// (`c172p`, or `f4c-simple`, the F-4C's name until then) gives the F-4C.
//
// Since version 0.0.52 it is two, the F-4C first and the P-51D (milestone 5, docs/milestones/5.md, pull request 7):
// the F-4C is still what a new install, or a saved name not in the list, gets.
//
// Since version 0.0.56 it is three, the KC-135R third (milestone 6, docs/milestones/6.md, pull request 6).
//
// Since version 0.0.65 it is four, the B-26B fourth (milestone 7, docs/milestones/7.md, pull request 5).
//
// Since version 0.0.69 it is five, the F-35A fifth and last, the only fly-by-wire one (milestone 8, docs/milestones/8.md,
// pull request 6).
//
// Since version 0.0.61 the picker has a last option, Random (milestone 6.5, docs/milestones/6.5.md, pull request 2;
// issue #139: "Stay on random, I think", the owner, 19 December 2026). It is a choice, not an airplane: kept as
// `random`, and each fresh start of the app draws one of the list (`draw`, below), never the one the visit before
// flew, so picking it always changes something. The draw is made as racing and fighting games' Random slot makes it,
// once at the start and shown as what was drawn (Reasoned, from memory; the plan, section 1).
// Since version 0.0.67 (milestone 7.1, docs/milestones/7.1.md, pull request 3) it draws at each New flight, never the
// airplane just flown, and an airplane is changed without a reload.
import { B26B } from './b26b.js';
import { F35A } from './f35a.js';
import { F4C } from './f4c.js';
import { KC135R } from './kc135r.js';
import { P51D } from './p51d.js';

/** The picker's list, first to last: each airplane's settings (src/sim/aircraft/) and the name the pilot reads. */
export const LIST = Object.freeze([
  Object.freeze({ aircraft: F4C, name: 'F-4C' }),
  Object.freeze({ aircraft: P51D, name: 'P-51D' }),
  Object.freeze({ aircraft: KC135R, name: 'KC-135R' }),
  Object.freeze({ aircraft: B26B, name: 'B-26B' }),
  Object.freeze({ aircraft: F35A, name: 'F-35A' }),
]);

/** The name the pilot reads, for an airplane of the list. */
export const nameOf = (aircraft) => LIST.find((one) => one.aircraft === aircraft).name;

/** The same airplanes by their model name, as the Worker is asked for them ("fly", { aircraft: model }). */
export const BY_MODEL = Object.freeze(Object.fromEntries(LIST.map(({ aircraft }) => [aircraft.model, aircraft])));

/** The airplane for a saved model name: that one if it is in the list, and otherwise the first. */
export const aircraftFor = (model) => (typeof model === 'string' && Object.hasOwn(BY_MODEL, model) ? BY_MODEL[model] : LIST[0].aircraft);

/** The picker's last option, a choice and not an airplane: kept as this, and an airplane drawn from the list at each New flight. */
export const RANDOM = Object.freeze({ model: 'random', name: 'Random' });

/**
 * Random's draw: one of the list, each as likely as another, never `last` (the model just flown), so a
 * New flight on Random always changes something. A list of one gives that one. `roll` is the dice, a number from 0 to
 * just under 1 (Math.random; the tests give a made-up one). A `last` that is not in the list rules nothing out.
 */
export function draw(last, roll = Math.random, list = LIST) {
  const left = list.length > 1 ? list.filter(({ aircraft }) => aircraft.model !== last) : list;
  return left[Math.min(left.length - 1, Math.floor(roll() * left.length))].aircraft;
}

/**
 * What the next flight flies: `choice`, the picker's choice (fsg.aircraft), and `last`, the model last flown, on this
 * visit or the one before (fsg.aircraftFlown). Asked as the app opens, for the airplane parked then, and at each New flight. Random draws, by `draw`; any other choice is `aircraftFor`'s. The Worker is
 * asked for the airplane this gives, by its own name, never for "random".
 */
export const aircraftOf = (choice, last, roll = Math.random) => (choice === RANDOM.model ? draw(last, roll) : aircraftFor(choice));
