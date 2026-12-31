// The menu's Airplane tab (src/ui/airplane.js; milestone 7.1, pull request 4: docs/milestones/7.1.md): what each card says,
// word for word, as the owner saw it on the mockup and left it ("Layout is right.", 23 December 2026), and the arrows'
// round. Since 0.0.69 (milestone 8, pull request 6) a fifth, the F-35A's: its speeds name no flap setting, as it has none (its FCS
// moves them), and since 0.0.70 the line on its paint is the stand-in's (the owner, 24 December 2026: "the line should match the model"). Since 0.0.80 each line says what the airplane is, then how
// it is painted, in the owner's wording (#220, 31 December 2026); the P-51D's since 0.0.85, with the owner's model (#214), and the F-35A's since 0.0.86, with his (#213). Since 0.0.86 (milestone 9, pull request 6) no card has a credit: every model is the owner's own ("Make sure the credit line in the F-35 disappears", 31 December 2026). The numbers are held to docs/speeds.md by tests/speeds.test.js. New in FSG.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cardOf, stepFrom } from '../src/ui/airplane.js';
import { LIST, RANDOM } from '../src/sim/aircraft/list.js';

const CARDS = {
  b26b: ['B-26B Marauder', 'Rotate speed, flaps 30°: 78 knots', 'Approach speed, flaps 40°: 122 knots', 'WWII twin-engine medium bomber. Painted as “Flak-Bait” of the 322nd Bomb Group, veteran of more than 200 missions.'],
  p51d: ['P-51D Mustang', 'Takeoff speed, flaps 1/2: 96 knots', 'Approach speed, flaps full: 105 knots', 'WWII single-engine long-range escort fighter. Painted as double ace Captain Chuck Yeager’s “Glamorous Glen III.”'],
  f4c: ['F-4C Phantom II', 'Rotate speed, flaps 1/2: 150 knots', 'Approach speed, flaps full: 150 knots', 'Vietnam-era supersonic fighter with hydraulically powered mechanical flight controls. Painted as Colonel Robin Olds’ “SCAT XXVII.”'],
  kc135r: ['KC-135R Stratotanker', 'Rotate speed, flaps 20°: 137 knots', 'Approach speed, flaps 50°: 149 knots', 'Aerial refueling tanker in service since the 1950s. Painted as “High Life” of the 100th Air Refueling Wing, the “Bloody Hundredth.”'],
  f35a: ['F-35A Lightning II', 'Rotate speed: 150 knots', 'Approach speed: 150 knots', 'Low-observable multirole fighter with fly-by-wire flight controls. Painted as an adversary aircraft of the 65th Aggressor Squadron.'],
};

test('each airplane\'s card says what the owner approved, word for word, and every airplane in the list has one', () => {
  assert.deepEqual(Object.keys(CARDS), LIST.map(({ aircraft }) => aircraft.model));
  for (const [model, says] of Object.entries(CARDS)) {
    const card = cardOf(model), { name, speeds, line } = card;
    assert.deepEqual([name, ...speeds.map((row) => row.join(': ')), line], says);
    assert.deepEqual(Object.keys(card), ['name', 'speeds', 'line'], `${model}: a name, two speeds and a line, and no credit`);
  }
  assert.deepEqual(cardOf(RANDOM.model), { name: 'Random', speeds: [], line: 'A different airplane at each New flight.' });
  for (const { aircraft } of LIST) assert.deepEqual(Object.keys(aircraft.tab).filter((key) => /credit/i.test(key)), [], `${aircraft.model}'s settings give its card no credit`);
});

test('the arrows go round the five airplanes and Random, both ways', () => {
  const round = (by) => { const seen = ['f4c']; for (let n = 0; n < 6; n++) seen.push(stepFrom(seen.at(-1), by)); return seen; };
  assert.deepEqual(round(1), ['f4c', 'kc135r', 'f35a', 'random', 'b26b', 'p51d', 'f4c']);
  assert.deepEqual(round(-1), ['f4c', 'p51d', 'b26b', 'random', 'f35a', 'kc135r', 'f4c']);
});
