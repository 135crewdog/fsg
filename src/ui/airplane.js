// What the menu's Airplane tab says and where its arrows go. New in FSG (milestone 7.1, pull request 4:
// docs/milestones/7.1.md, "The layout, as judged"): the airplanes of the one list and then Random, a card for each. An
// airplane's name, its two speeds, the line on its paint and its model's credit are its own settings' (`tab`,
// src/sim/aircraft/); the flap settings the speeds are at are the settings' too: rotate, or a taildragger's takeoff, at
// the takeoff setting, and approach at the last. No page code, so tests/airplane-tab.test.js reaches all of it;
// src/main.js writes the answer on the screen, and the airplane over the card is src/render/turntable.js's.
import { BY_MODEL, LIST, RANDOM } from '../sim/aircraft/list.js';

const PICKS = [...LIST.map(({ aircraft }) => aircraft.model), RANDOM.model];

/** The pick an arrow goes to from `model`: 1 the next, -1 the one before, round and round. */
export const stepFrom = (model, by) => PICKS[(PICKS.indexOf(model) + by + PICKS.length) % PICKS.length];

/** The card of a pick, an airplane's model name or Random's: { name, speeds: [[what, how fast], ...], line, credit }. */
export function cardOf(model) {
  if (model === RANDOM.model) return { name: RANDOM.name, speeds: [], line: 'A different airplane at each New flight.', credit: '' };
  const { tab, flaps } = BY_MODEL[model], reads = (setting) => setting.reads.toLowerCase();
  const takeoff = reads(flaps.settings[flaps.takeoff]), landing = reads(flaps.settings.at(-1));
  return {
    name: tab.name,
    speeds: [
      tab.takeoff ? [`Takeoff speed, flaps ${takeoff}`, `${tab.takeoff} knots`] : [`Rotate speed, flaps ${takeoff}`, `${tab.rotate} knots`],
      [`Approach speed, flaps ${landing}`, `${tab.approach} knots`],
    ],
    line: tab.paint,
    credit: tab.credit ?? '',
  };
}
