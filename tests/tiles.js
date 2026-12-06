// Hawaii's tiles (terrain/hawaii/) for the headless tests: the index, the sheets on disk, Hawaii as the
// terrain source the game flies on (src/sim/hawaii.js) reading the disk, and a way to fly over it. After
// Wings' tests/tiles.js (135crewdog/wings, commit 6d689b7), through FSG's own reader. Milestone 4, pull
// request 3 (docs/milestones/4.md).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DT } from '../src/sim/game.js';
import { cutPatch } from '../src/sim/ground.js';
import { hawaiiSource } from '../src/sim/hawaii.js';
import { seen } from './checkride/simple-pilot.js';

export const dir = fileURLToPath(new URL('../terrain/hawaii/', import.meta.url));
export const index = JSON.parse(readFileSync(dir + 'index.json', 'utf8'));

const sheets = new Map();
/** A sheet's bytes. Only the last few read are kept: the sheets are 173 MB together. */
export const sheet = (name) => {
  const had = sheets.get(name);
  if (had) return had;
  if (sheets.size >= 8) sheets.delete(sheets.keys().next().value);
  return sheets.set(name, readFileSync(dir + name)).get(name);
};
/** Those bytes of a sheet: what a source reads a tile's height picture with. */
export const read = (name, offset, length) => sheet(name).subarray(offset, offset + length);

/** Hawaii as the game flies on it, read from the disk. `options` are hawaiiSource's; `via` replaces the read. */
export const hawaii = (options, via = read) => hawaiiSource(index, via, options);

/**
 * The ground within `reach` metres of a place as one patch (src/sim/ground.js), for the lines that look at
 * a stretch of an island: its posts' heights and map water, and waterIn for the game's own water.
 */
export async function ground(north, east, reach) {
  const source = hawaii({ reach: reach + 2 * index.post, most: 400 });
  await source.near(north, east);
  const patch = cutPatch(source, north, east, 2 * Math.ceil(reach / index.post) + 1);
  if (!patch) throw new Error(`the ground within ${reach} m of ${north}, ${east} did not load`);
  return patch;
}

/** How often a flight over Hawaii tells the source where it is, in steps: ten times a second. */
const NEAR_EVERY = 12;

/**
 * Flies a flight over Hawaii for `seconds`, as tests/checkride/simple-pilot.js `fly` does, keeping the
 * source's tiles round the airplane as the Worker will (pull request 4): before every step `pilot(r, t)`
 * sees the flight and gives controls, nothing to leave them, or false to stop; `after(r)` is called after
 * every step with what is seen then. It stops when the flight ends. Returns nothing: the caller measures.
 */
export async function flyOver(flight, source, seconds, pilot = () => null, after = null) {
  for (let k = 0; k < Math.round(seconds / DT) && !flight.ended; k++) {
    if (k % NEAR_EVERY === 0) { const at = flight.where(); await source.near(at.north, at.east); }
    const controls = pilot(seen(flight), k * DT);
    if (controls === false) return;
    if (controls) flight.fly(controls);
    if (flight.step(1) !== 0) throw new Error(`JSBSim stopped: ${flight.fdm.lastError()}`);
    if (flight.waiting) throw new Error('the flight waited for ground the test had already decoded');
    if (after) after(seen(flight));
  }
}
