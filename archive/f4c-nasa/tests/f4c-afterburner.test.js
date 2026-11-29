// The NASA F-4C's afterburner comes in and goes out over about 0.6 s, as Wings' engine does (issue #63): its own
// throttle channels are the F-4C's in the app, element for element (f4c-borrowed.test.js), and this flies them. The
// "done" line and how it is measured are in tests/checkride/afterburner.js, which tests/plume.test.js flies for the F-4C.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { VARIANTS } from '../../../jsbsim/tests/lib/node.js';
import { holdsTheLine } from '../../../tests/checkride/afterburner.js';

for (const variant of VARIANTS) {
  test(`${variant}, the NASA F-4C (issue #63): "from MIL, throttle slammed to full afterburner: the plume's length and the afterburner's thrust both rise over about 0.6 s, with no single step bigger than a tenth of the rise; coming out, both fall the same way"`, async () => {
    console.log(`  ${variant}: ${await holdsTheLine(F4C, variant, assert)}`);
  });
}
