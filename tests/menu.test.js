// The one menu screen (src/ui/menu.js; milestone 7.1, pull request 2: docs/milestones/7.1.md, sections 4 and 5): in
// each state, the status line word for word, which buttons are live and which is bright. New in FSG.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crashSays, menuFor } from '../src/ui/menu.js';

const MB = 1e6;
const READY = { hawaii: { have: 315 * MB, total: 315 * MB, ready: true, stopped: false }, jsbsim: true, model: true, mode: 'start', airplane: 'F-4C', ended: null, denied: false, making: false, update: false };
const at = (change) => ({ ...READY, ...change });
const HOLD = 'Hold the device like a steering wheel.';
const WRONG = 'Something went wrong. Tap New flight. If it happens again, reopen FSG.';

// Section 4's table, with the states it leaves to today's app: while Hawaii is looked for and JSBSim starts the line is
// the ready one, as the start screen had it, and in flight there is no screen. (The apostrophes are the mockup's.)
const STATES = {
  'looking for Hawaii': [at({ hawaii: { have: null, total: null, ready: false, stopped: false }, jsbsim: false }), HOLD],
  downloading: [at({ hawaii: { have: 120 * MB, total: 315 * MB, ready: false, stopped: false }, jsbsim: false }), 'Hawaii: 120 of 315 MB'],
  'download stopped': [at({ hawaii: { have: 120 * MB, total: 315 * MB, ready: false, stopped: true }, jsbsim: false }), 'Hawaii’s download stopped. It carries on when the device is back online.'],
  'stopped before it began': [at({ hawaii: { have: null, total: null, ready: false, stopped: true }, jsbsim: false }), 'Hawaii’s download stopped. It carries on when the device is back online.'],
  'starting: JSBSim': [at({ jsbsim: false }), HOLD],
  'starting: the model': [at({ model: false }), HOLD],
  ready: [READY, HOLD],
  flying: [at({ mode: 'flying' }), ''],
  paused: [at({ mode: 'paused' }), 'Paused F-4C'],
  'paused, the tanker': [at({ mode: 'paused', airplane: 'KC-135R' }), 'Paused KC-135R'],
  'paused, a new flight being made': [at({ mode: 'paused', making: true }), 'Paused F-4C'],
  'crashed, hard': [at({ mode: 'crashed', ended: { reason: 'hard impact', closingFpm: 2300.4 } }), 'Crashed Hard impact: 2,300\u00a0ft/min'],
  'crashed, water': [at({ mode: 'crashed', ended: { reason: 'water' } }), 'Crashed Water'],
  'crashed, a new flight being made': [at({ mode: 'crashed', ended: { reason: 'water' }, making: true }), 'Crashed Water'],
  'failed in flight': [at({ mode: 'crashed', ended: { reason: 'the Worker failed: Uncaught Error' } }), WRONG],
  'failed to start': [at({ jsbsim: false, model: false, mode: 'crashed', ended: { reason: 'JSBSim did not start' } }), WRONG],
  'motion refused': [at({ denied: true }), 'Motion access denied. Reopen FSG, tap New flight and allow motion. If it doesn’t ask, allow motion in your browser’s settings.'],
};

test('in each state the status line says what the plan says, word for word', () => {
  for (const [name, [known, says]] of Object.entries(STATES)) {
    const { title, text } = menuFor(known).status;
    assert.equal([title, text].filter(Boolean).join(' '), says, name);
  }
});

test('the three long lines are the ones in smaller type; the others have a short title over them or none', () => {
  const long = Object.entries(STATES).filter(([, [known]]) => menuFor(known).status.long).map(([name]) => name);
  assert.deepEqual(long, ['download stopped', 'stopped before it began', 'failed in flight', 'failed to start', 'motion refused']);
});

test('New flight is live exactly when Hawaii, JSBSim and the model are ready or JSBSim has failed, and no new flight is being made', () => {
  const live = Object.entries(STATES).filter(([, [known]]) => menuFor(known).newFlight).map(([name]) => name);
  assert.deepEqual(live, ['ready', 'paused', 'paused, the tanker', 'crashed, hard', 'crashed, water', 'failed in flight', 'failed to start', 'motion refused']);
});

test('Resume, and Recenter with it, is live exactly when a flight is paused; bright exactly then, and New flight otherwise', () => {
  for (const [name, [known]] of Object.entries(STATES)) {
    const menu = menuFor(known), paused = known.mode === 'paused';
    assert.equal(menu.resume, paused && !known.making, name);
    assert.equal(menu.bright, paused ? 'resume' : 'new-flight', name);
  }
});

test('the Settings tab has its dot exactly while an update waits, whatever else is going on', () => {
  for (const [name, [known]] of Object.entries(STATES)) {
    assert.equal(menuFor(known).dot, false, name);
    assert.equal(menuFor({ ...known, update: true }).dot, true, name);
  }
});

test('an error\'s own words are never on the screen: only a crash says why', () => {
  assert.equal(crashSays({ reason: 'toString' }), null);
  assert.equal(crashSays({ reason: 'RuntimeError: unreachable' }), null);
  assert.equal(crashSays({ reason: 'hard impact', closingFpm: 1575 }), 'Hard impact: 1,575\u00a0ft/min');
});
