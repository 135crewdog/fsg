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
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BY_MODEL, LIST, aircraftFor } from '../src/sim/aircraft/list.js';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { KC135R } from '../src/sim/aircraft/kc135r.js';
import { P51D } from '../src/sim/aircraft/p51d.js';

test('the list is the fleet so far, with their names: the F-4C first, as "F-4C", the P-51D, as "P-51D", and the KC-135R, as "KC-135R"', () => {
  assert.deepEqual(LIST.map(({ name }) => name), ['F-4C', 'P-51D', 'KC-135R']);
  assert.deepEqual(LIST.map(({ aircraft }) => aircraft), [F4C, P51D, KC135R]);
  assert.deepEqual(LIST.map(({ aircraft }) => aircraft.model), ['f4c', 'p51d', 'kc135r'], 'kept as the airplane\'s JSBSim name');
  assert.deepEqual(Object.keys(BY_MODEL), ['f4c', 'p51d', 'kc135r']);
  assert.ok(Object.isFrozen(LIST) && LIST.every(Object.isFrozen) && Object.isFrozen(BY_MODEL), 'nothing can change it');
  for (const { aircraft } of LIST) assert.ok(aircraft.glb && aircraft.files.length > 0, `${aircraft.model} has a model and its files`);
});

test('each saved name gives its airplane: a saved "f4c" is the F-4C, a saved "p51d" the P-51D, a saved "kc135r" the KC-135R', () => {
  for (const { aircraft } of LIST) assert.equal(aircraftFor(aircraft.model), aircraft, aircraft.model);
  assert.equal(aircraftFor('f4c'), F4C, 'a saved "f4c" is the F-4C');
  assert.equal(aircraftFor('p51d'), P51D, 'a saved "p51d" is the P-51D');
  assert.equal(aircraftFor('kc135r'), KC135R, 'a saved "kc135r" is the KC-135R');
});

test('nothing saved, or a saved name that is not in the list, gives the first in the list: the F-4C, what a new install gets', () => {
  for (const saved of [null, undefined, '', 'f-16', 'F4C', 'P51D', 'p-51d', 'KC135R', 'kc-135r', 'kc135', 'c172x', 'f4c-simple', 'c172p', 'constructor', '__proto__', 'toString', 42]) {
    assert.equal(aircraftFor(saved), LIST[0].aircraft, String(saved));
  }
  assert.equal(LIST[0].aircraft, F4C);
});
