// The owner's F-4C model (models/f4c.glb) against docs/models.md and against the NASA F-4C's aircraft file: the row of
// tests/model.test.js's table this airplane had from milestone 3, pull request 4, until version 0.0.28, when it was
// set aside here. The same row (the model's own particulars, tests/model-checks.js's F4C_MODEL, with this airplane's
// thrust line and speedbrake point, as it was), checked by the same code (tests/model-checks.js, checkModel): the
// model itself, its wheels, CR-2144's thrust line and the speedbrake point. Only the imports are new.
import { F4C } from '../src/sim/aircraft/f4c.js';
import { SPEEDBRAKE_PANELS, THRUST_LINE_ABOVE_CG, THRUST_TILT } from './checkride/f4c-reference.js';
import { F4C_MODEL, checkModel } from '../../../tests/model-checks.js';

checkModel({ ...F4C_MODEL, aircraft: F4C, thrust: { tilt: THRUST_TILT, aboveCg: THRUST_LINE_ABOVE_CG }, speedbrake: SPEEDBRAKE_PANELS });
