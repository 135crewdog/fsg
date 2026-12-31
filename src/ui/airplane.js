// What the menu's Airplane tab says and where its arrows go. New in FSG (milestone 7.1, pull request 4:
// docs/milestones/7.1.md, "The layout, as judged"): the airplanes of the one list and then Random, a card for each. An
// airplane's name, its two speeds, the line on what it is and how it is painted are its own settings' (`tab`,
// src/sim/aircraft/); the flap settings the speeds are at are the settings' too: rotate, or a taildragger's takeoff, at
// the takeoff setting, and approach at the last. An airplane with no flap settings, the F-35A, whose FCS moves them, has
// its speeds alone (milestone 8, pull request 6). No page code, so tests/airplane-tab.test.js reaches all of it;
// src/main.js writes the answer on the screen, and the airplane over the card is src/render/turntable.js's.
import { BY_MODEL, LIST, RANDOM } from '../sim/aircraft/list.js';

const PICKS = [...LIST.map(({ aircraft }) => aircraft.model), RANDOM.model];

/** The pick an arrow goes to from `model`: 1 the next, -1 the one before, round and round. */
export const stepFrom = (model, by) => PICKS[(PICKS.indexOf(model) + by + PICKS.length) % PICKS.length];

/** The card of a pick, an airplane's model name or Random's: { name, speeds: [[what, how fast], ...], line }. No card has a credit since 0.0.86: every model is the owner's own (models/CREDITS.md). */
export function cardOf(model) {
  if (model === RANDOM.model) return { name: RANDOM.name, speeds: [], line: 'A different airplane at each New flight.' };
  const { tab, flaps } = BY_MODEL[model], at = (setting) => (setting ? `, flaps ${setting.reads.toLowerCase()}` : '');
  const takeoff = at(flaps?.settings[flaps.takeoff]), landing = at(flaps?.settings.at(-1));
  return {
    name: tab.name,
    speeds: [
      tab.takeoff ? [`Takeoff speed${takeoff}`, `${tab.takeoff} knots`] : [`Rotate speed${takeoff}`, `${tab.rotate} knots`],
      [`Approach speed${landing}`, `${tab.approach} knots`],
    ],
    line: tab.paint,
  };
}
