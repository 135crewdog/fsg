// Random's one rule (src/sim/draw.js), and the Start setting's choices (src/sim/starts.js, kindOf). New in FSG, milestone
// 8.5, pull request 6 (docs/milestones/8.5.md, "PR 6: the Start row in the app"; #160). The runway's draw by the same rule
// is tests/runways.test.js's, the airplane's tests/aircraft-list.test.js's, and the starts themselves tests/starts.test.js's.
// The plan's line: "Random never gives the same start twice running over 50 New flights, and each of the three comes up."
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawOne } from '../src/sim/draw.js';
import { KINDS, RANDOM_START, choiceFor, kindOf } from '../src/sim/starts.js';

const everyRoll = (n) => Array.from({ length: n }, (_, k) => () => k / n);

test('one of a list, never the last: each of the others as likely as another; a list of one gives that one; the dice\'s ends stay in the list', () => {
  const list = ['a', 'b', 'c', 'd'];
  for (const last of [...list, null, 'e']) {
    const others = list.filter((one) => one !== last), drawn = everyRoll(120).map((roll) => drawOne(list, last, roll));
    for (const one of list) assert.equal(drawn.filter((d) => d === one).length, others.includes(one) ? 120 / others.length : 0, `${one}, ${last} last`);
    for (const roll of [0, 1 - Number.EPSILON / 2, 1]) assert.ok(others.includes(drawOne(list, last, () => roll)), `roll ${roll}`);
  }
  for (const last of ['a', 'b', null]) assert.equal(drawOne(['a'], last, () => 0.5), 'a');
});

test('Start: a saved choice is itself, and anything else Takeoff; each kind is flown as chosen, whatever was flown last', () => {
  for (const choice of [...KINDS, RANDOM_START]) assert.equal(choiceFor(choice), choice);
  for (const saved of [null, undefined, '', 'Cruise', 'approach', 'constructor', 42]) {
    assert.equal(choiceFor(saved), 'takeoff', String(saved));
    assert.equal(kindOf(saved, null), 'takeoff', String(saved));
  }
  for (const kind of KINDS) for (const last of [null, ...KINDS]) assert.equal(kindOf(kind, last), kind);
});

test('Random start: over any 50 New flights running never the same start twice running, and each of the three comes up', () => {
  let seed = 1, last = null;
  const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;   // Park and Miller's
  const flown = Array.from({ length: 5000 }, () => (last = kindOf(RANDOM_START, last, dice)));
  for (let k = 1; k < flown.length; k++) assert.notEqual(flown[k], flown[k - 1], `New flight ${k + 1}`);
  for (let k = 0; k + 50 <= flown.length; k += 50) assert.deepEqual([...new Set(flown.slice(k, k + 50))].sort(), [...KINDS].sort(), `from New flight ${k + 1}`);
  assert.deepEqual([...new Set(everyRoll(30).map((roll) => kindOf(RANDOM_START, null, roll)))].sort(), [...KINDS].sort(), 'nothing flown yet: any of the three');
});
