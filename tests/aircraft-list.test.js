// The airplane picker's one list (src/sim/aircraft/list.js): its names, and which airplane a saved name gives.
// New in FSG, milestone 3 re-planned, pull request 2 (docs/milestones/3-replan.md). That the page, the Worker and
// sw.js all take their airplanes from this list is tests/app.test.js's.
//
// Pull request 4 changed the list, as the plan said ("F-4C" goes to the top of the picker ... and is what a new
// install gets. A saved choice stays): it was the two airplanes 'F-4C (NASA data)' and "Cessna 172 (JSBSim's)",
// models f4c and c172p, and became three, the simple F-4C first as "F-4C" (model f4c-simple).
//
// Version 0.0.28 changed it again, by the owner's decision of 28 November 2026 ("This is our F-4C"; "I think the
// C172 has served its purpose"; "I don't think we need the NASA F-4C in the app anymore. So, we have a picker but
// only one plane to pick. That's fine."): one airplane, the F-4C, model f4c. A choice saved before it (f4c-simple,
// c172p) gives the first, as any name not in the list does. (Until then a saved "f4c" was the NASA F-4C, and a
// saved "c172p" JSBSim's C172: each stayed.)
//
// Version 0.0.52 (milestone 5, docs/milestones/5.md, pull request 7): two airplanes, the F-4C first and the P-51D,
// model p51d. The F-4C is still the default.
//
// Version 0.0.56 (milestone 6, docs/milestones/6.md, pull request 6): three, the KC-135R third, model kc135r.
//
// Version 0.0.65 (milestone 7, docs/milestones/7.md, pull request 5): four, the B-26B fourth, model b26b.
//
// Version 0.0.69 (milestone 8, docs/milestones/8.md, pull request 6): five, the F-35A fifth and last, model f35a.
//
// Version 0.0.61 (milestone 6.5, docs/milestones/6.5.md, pull request 2; #139): the picker's last option is Random, a
// choice kept as "random", and each fresh start draws an airplane of the list. The plan's line here: "The draw is
// tested in Node with a made-up dice: over every roll, each other airplane is drawn equally often, the last one
// never, and a list of one gives that one." And: "The Worker is asked for the drawn airplane by its own name, never
// for 'random'. A saved name that is neither an airplane nor Random gives the F-4C, as now."
//
// Version 0.0.67 (milestone 7.1, docs/milestones/7.1.md, pull request 3): Random draws at each New flight. The plan's line:
// "over a thousand draws with a made-up dice, Random never gives the airplane just flown and gives each of the others".
//
// Version 0.0.81 (the owner, 31 December 2026: "Oldest to youngest, then random"): the B-26B, the P-51D, the F-4C, the KC-135R,
// the F-35A. The F-4C is no longer first and is still what a new install gets, or a saved name not in the list.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BY_MODEL, DEFAULT, LIST, RANDOM, aircraftFor, aircraftOf, draw } from '../src/sim/aircraft/list.js';
import { B26B } from '../src/sim/aircraft/b26b.js';
import { F35A } from '../src/sim/aircraft/f35a.js';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { KC135R } from '../src/sim/aircraft/kc135r.js';
import { P51D } from '../src/sim/aircraft/p51d.js';

test('the list is the fleet, with their names: oldest to youngest, the B-26B, the P-51D, the F-4C, the KC-135R and the F-35A', () => {
  assert.deepEqual(LIST.map(({ name }) => name), ['B-26B', 'P-51D', 'F-4C', 'KC-135R', 'F-35A']);
  assert.deepEqual(LIST.map(({ aircraft }) => aircraft), [B26B, P51D, F4C, KC135R, F35A]);
  assert.deepEqual(LIST.map(({ aircraft }) => aircraft.model), ['b26b', 'p51d', 'f4c', 'kc135r', 'f35a'], 'kept as the airplane\'s JSBSim name');
  assert.deepEqual(Object.keys(BY_MODEL), ['b26b', 'p51d', 'f4c', 'kc135r', 'f35a']);
  assert.ok(Object.isFrozen(LIST) && LIST.every(Object.isFrozen) && Object.isFrozen(BY_MODEL), 'nothing can change it');
  for (const { aircraft } of LIST) assert.ok(aircraft.glb && aircraft.files.length > 0, `${aircraft.model} has a model and its files`);
});

test('each saved name gives its airplane: a saved "f4c" is the F-4C, a saved "p51d" the P-51D, a saved "kc135r" the KC-135R, a saved "b26b" the B-26B, a saved "f35a" the F-35A', () => {
  for (const { aircraft } of LIST) assert.equal(aircraftFor(aircraft.model), aircraft, aircraft.model);
  assert.equal(aircraftFor('f4c'), F4C, 'a saved "f4c" is the F-4C');
  assert.equal(aircraftFor('p51d'), P51D, 'a saved "p51d" is the P-51D');
  assert.equal(aircraftFor('kc135r'), KC135R, 'a saved "kc135r" is the KC-135R');
  assert.equal(aircraftFor('b26b'), B26B, 'a saved "b26b" is the B-26B');
  assert.equal(aircraftFor('f35a'), F35A, 'a saved "f35a" is the F-35A');
});

test('nothing saved, or a saved name that is not in the list, gives the F-4C, what a new install gets', () => {
  for (const saved of [null, undefined, '', 'f-16', 'F4C', 'P51D', 'p-51d', 'KC135R', 'kc-135r', 'kc135', 'B26B', 'b-26b', 'b26', 'F35A', 'f-35a', 'f35', 'c172x', 'f4c-simple', 'c172p', 'constructor', '__proto__', 'toString', 42]) {
    assert.equal(aircraftFor(saved), F4C, String(saved));
  }
  assert.equal(DEFAULT, F4C);
});

// A made-up dice: every roll in turn, n of them evenly from 0 to just under 1.
const everyRoll = (n) => Array.from({ length: n }, (_, k) => () => k / n);
const counts = (drawn) => drawn.reduce((c, aircraft) => c.set(aircraft.model, (c.get(aircraft.model) ?? 0) + 1), new Map());

test('Random: "over every roll, each other airplane is drawn equally often, the last one never, and a list of one gives that one"', () => {
  const N = 600;
  for (const { aircraft: last } of LIST) {
    const c = counts(everyRoll(N).map((roll) => draw(last.model, roll)));
    const others = LIST.filter(({ aircraft }) => aircraft !== last).map(({ aircraft }) => aircraft.model);
    assert.equal(c.get(last.model), undefined, `${last.model} flown last: never drawn`);
    assert.deepEqual([...c.keys()].sort(), [...others].sort(), `${last.model} flown last: every other airplane is drawn`);
    for (const model of others) assert.equal(c.get(model), N / others.length, `${last.model} flown last: ${model} drawn ${c.get(model)} times of ${N}`);
  }
  // Nothing flown before, or a name not in the list (Random itself, or an airplane since taken out): every airplane, equally often.
  for (const last of [null, undefined, 'random', 'f111']) {
    const c = counts(everyRoll(N).map((roll) => draw(last, roll)));
    assert.deepEqual(LIST.map(({ aircraft }) => c.get(aircraft.model)), LIST.map(() => N / LIST.length), `${last} flown last: each of the list alike`);
  }
  // The dice's ends: 0 and the largest number under 1 each give an airplane of the list, never the last.
  for (const roll of [0, 1 - Number.EPSILON]) for (const { aircraft: last } of LIST) {
    const got = draw(last.model, () => roll);
    assert.ok(LIST.some(({ aircraft }) => aircraft === got) && got !== last, `roll ${roll}, ${last.model} last: ${got.model}`);
  }
  const one = [LIST[1]];
  for (const last of [LIST[1].aircraft.model, LIST[0].aircraft.model, null]) for (const roll of everyRoll(10)) assert.equal(draw(last, roll, one), LIST[1].aircraft, 'a list of one gives that one, even if it was flown last');
});

test('Random at each New flight: over a thousand draws with a made-up dice, never the airplane just flown, and each of the others after each', () => {
  let seed = 1, flown = null;
  const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;   // Park and Miller's
  const after = new Map(LIST.map(({ aircraft }) => [aircraft.model, new Set()]));
  for (let k = 0; k < 1000; k++) {
    const { model } = aircraftOf(RANDOM.model, flown, dice);
    assert.notEqual(model, flown, `draw ${k + 1}`);
    after.get(flown)?.add(model);
    flown = model;
  }
  for (const [model, next] of after) assert.deepEqual([...next].sort(), LIST.map(({ aircraft }) => aircraft.model).filter((m) => m !== model).sort(), `after ${model}`);
});

test('Random: a choice, not an airplane. Saved, a fresh start draws, by its own name; a named airplane is itself; anything else gives the F-4C, as before', () => {
  assert.deepEqual(RANDOM, { model: 'random', name: 'Random' });
  assert.ok(Object.isFrozen(RANDOM));
  assert.ok(!Object.hasOwn(BY_MODEL, RANDOM.model), 'the Worker knows no airplane called random: it is asked for the one drawn');
  assert.equal(aircraftFor(RANDOM.model), F4C, 'aircraftFor alone knows no Random');
  for (const roll of everyRoll(30)) for (const last of [null, 'f4c', 'p51d', 'kc135r', 'b26b', 'f35a']) {
    const got = aircraftOf(RANDOM.model, last, roll);
    assert.ok(Object.values(BY_MODEL).includes(got) && got.model !== last, `Random, ${last} last: ${got.model}, by its own name`);
  }
  for (const { aircraft } of LIST) for (const last of [null, aircraft.model]) assert.equal(aircraftOf(aircraft.model, last, () => 0.5), aircraft, `a named airplane, ${aircraft.model}, is itself, whatever was flown last`);
  for (const saved of [null, '', 'Random', 'RANDOM', 'f111', '__proto__', 42]) assert.equal(aircraftOf(saved, 'f4c', () => 0.99), F4C, `${String(saved)}: the F-4C`);
});
