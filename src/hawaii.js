// Hawaii on the device: the sheets of terrain/hawaii/ (docs/hawaii.md), downloaded once into a store of their
// own, apart from the app's, so an app update never fetches them again; only a sheet whose bytes changed is
// fetched anew. Milestone 4, pull request 5 (docs/milestones/4.md).
//
// After 135crewdog/wings, src/hawaii.js, commit 6d689b7: `openHawaii`, `missing` and `download` (three sheets at
// once, every sheet under its own key, the sheets of an older Hawaii let go once the new one is all here, and
// the store kept with persist()). Changed for FSG: the store's name and a sheet's key are src/sim/hawaii.js's
// (`STORE`, `sheetKey`), the very ones JSBSim's Worker reads the store by; the index and the sheets are found
// from the app's folder (APP_BASE), as the Worker finds them, not from the page's address.
//
// Pull request 6: the tiles as pictures for the clipmap (src/render/terrain.js), Wings' `pictures` and `has`
// with its sixteen sheets kept; and the page's own ground, for the camera alone. Wings decodes that through a
// canvas, from every level; FSG reads it with JSBSim's own reader, the finest tiles only (src/sim/hawaii.js,
// hawaiiSource), so the ground the camera keeps clear of is the ground JSBSim flies on, post for post.
import { heightAt as heightOf } from './sim/ground.js';
import { APP_BASE, INDEX, STORE, hawaiiSource, sheetKey } from './sim/hawaii.js';
import { FT } from './sim/world.js';

const AT_ONCE = 3;        // sheets downloading together
const SHEETS_KEPT = 16;   // sheets held in memory, the most recently used (Wings')
const PICTURE = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' };
// The page's ground is only for the camera, which is never far from the airplane: the tiles within 1.5 km of it.
const CAMERA_REACH = 1500, CAMERA_TILES = 16;

/**
 * Opens Hawaii's store. Resolves with { index, missing(), download(onProgress), has, pictures, near, heightAt }:
 *  - `missing()` resolves with { have, total }: the bytes of the sheets in the store, and of them all;
 *  - `download(onProgress)` fetches what is missing, calling onProgress(done, total) in bytes as each sheet is
 *    stored. A download that stops (no signal, the app closed) carries on from there the next time: what is
 *    in the store is not fetched again.
 * Once it is all here (pull request 6):
 *  - `has(level, i, j)`: whether the index has that tile; one it has not is the open sea;
 *  - `pictures(level, i, j)` resolves with a tile's { height, colour } ImageBitmaps, or null for the open sea;
 *  - `near(north, east)` keeps the finest tiles round a place decoded for `heightAt`; call it as the airplane moves;
 *  - `heightAt(north, east)`: the ground's height there in metres, in straight lines between the posts as JSBSim
 *    has it, or null while its tile is not decoded.
 */
export async function openHawaii() {
  const response = await fetch(new URL(INDEX, APP_BASE));
  if (!response.ok) throw new Error(`Hawaii's index: ${response.status}`);
  const index = await response.json();
  const store = await caches.open(STORE);
  navigator.storage?.persist?.().catch(() => {});

  const wanted = Object.entries(index.sheets).map(([name, sheet]) => ({ name, bytes: sheet.bytes, key: sheetKey(index, name) }));
  const total = wanted.reduce((sum, w) => sum + w.bytes, 0);
  const stored = async () => new Set((await store.keys()).map((request) => request.url));
  const missing = async () => {
    const have = await stored();
    return { have: wanted.reduce((sum, w) => sum + (have.has(w.key) ? w.bytes : 0), 0), total };
  };

  const download = async (onProgress) => {
    const have = await stored();
    let done = wanted.reduce((sum, w) => sum + (have.has(w.key) ? w.bytes : 0), 0);
    onProgress(done, total);
    const queue = wanted.filter((w) => !have.has(w.key));
    const worker = async () => {
      while (queue.length) {
        const w = queue.shift();
        const answer = await fetch(w.key, { cache: 'no-store' });
        if (!answer.ok) throw new Error(`${w.name}: ${answer.status}`);
        await store.put(w.key, answer);
        done += w.bytes;
        onProgress(done, total);
      }
    };
    await Promise.all(Array.from({ length: AT_ONCE }, worker));
    // Sheets from an older Hawaii go, now the new one is all here.
    const keep = new Set(wanted.map((w) => w.key));
    for (const request of await store.keys()) if (!keep.has(request.url)) await store.delete(request);
  };

  // Sheets in memory, the most recently used last (Wings' `sheet`).
  const sheets = new Map();
  const sheet = (name) => {
    let blob = sheets.get(name);
    if (blob) { sheets.delete(name); sheets.set(name, blob); return blob; }
    blob = store.match(sheetKey(index, name)).then((answer) => {
      if (!answer) throw new Error(`Hawaii's sheet ${name} is not on the device`);
      return answer.blob();
    });
    blob.catch(() => sheets.delete(name));   // asked for again the next time
    sheets.set(name, blob);
    while (sheets.size > SHEETS_KEPT) sheets.delete(sheets.keys().next().value);
    return blob;
  };

  const tiles = new Map(index.tiles.map(([level, i, j, name, ho, hl, co, cl]) => [`${level}/${i}/${j}`, { name, ho, hl, co, cl }]));
  const has = (level, i, j) => tiles.has(`${level}/${i}/${j}`);
  const pictures = async (level, i, j) => {
    const t = tiles.get(`${level}/${i}/${j}`);
    if (!t) return null;
    const blob = await sheet(t.name);
    const [height, colour] = await Promise.all([
      createImageBitmap(blob.slice(t.ho, t.ho + t.hl, 'image/png'), PICTURE),
      createImageBitmap(blob.slice(t.co, t.co + t.cl, 'image/webp'), PICTURE),
    ]);
    return { height, colour };
  };

  const ground = hawaiiSource(index, async (name, offset, length) => new Uint8Array(await (await sheet(name)).slice(offset, offset + length).arrayBuffer()),
    { reach: CAMERA_REACH, most: CAMERA_TILES });
  const near = (north, east) => { ground.near(north, east).catch(() => {}); };   // a read that fails is asked for again at the next call
  const heightAt = (north, east) => {
    const feet = heightOf(ground, north, east);
    return feet === null ? null : feet * FT;
  };

  return { index, missing, download, has, pictures, near, heightAt };
}
