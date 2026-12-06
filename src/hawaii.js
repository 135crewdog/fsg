// Hawaii on the device: the sheets of terrain/hawaii/ (docs/hawaii.md), downloaded once into a store of their
// own, apart from the app's, so an app update never fetches them again; only a sheet whose bytes changed is
// fetched anew. Milestone 4, pull request 5 (docs/milestones/4.md).
//
// After 135crewdog/wings, src/hawaii.js, commit 6d689b7: `openHawaii`, `missing` and `download` (three sheets at
// once, every sheet under its own key, the sheets of an older Hawaii let go once the new one is all here, and
// the store kept with persist()). Changed for FSG: the store's name and a sheet's key are src/sim/hawaii.js's
// (`STORE`, `sheetKey`), the very ones JSBSim's Worker reads the store by; the index and the sheets are found
// from the app's folder (APP_BASE), as the Worker finds them, not from the page's address. Wings' pictures and
// decoded tiles are not here: FSG's Worker reads the heights itself (src/sim/hawaii.js), and the pictures come
// with the picture (pull request 6).
import { APP_BASE, INDEX, STORE, sheetKey } from './sim/hawaii.js';

const AT_ONCE = 3;   // sheets downloading together

/**
 * Opens Hawaii's store. Resolves with { index, missing(), download(onProgress) }:
 *  - `missing()` resolves with { have, total }: the bytes of the sheets in the store, and of them all;
 *  - `download(onProgress)` fetches what is missing, calling onProgress(done, total) in bytes as each sheet is
 *    stored. A download that stops (no signal, the app closed) carries on from there the next time: what is
 *    in the store is not fetched again.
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

  return { index, missing, download };
}
