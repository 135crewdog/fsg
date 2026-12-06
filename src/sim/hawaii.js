// Hawaii's ground for JSBSim: the height tiles terrain/make-hawaii.py writes (docs/hawaii.md), read into a
// terrain source for src/sim/ground.js. New in FSG, milestone 4 (docs/milestones/4.md, pull request 3).
// No browser page is needed: it runs the same in JSBSim's Worker and in Node, so the bytes the tests check
// are the bytes the phone flies on.
//
// After Wings' src/sim/hawaii.js (135crewdog/wings, commit 6d689b7): the tiles' layout, `toWorld` and the
// HNL VORTAC are its own. Two departures, each for a written reason (docs/milestones/4.md, "Choices"):
//   - The height picture is decoded here, in plain JavaScript, with the browser's own DecompressionStream;
//     Wings reads it through a canvas on the page. A canvas is not in a Worker or in Node, and reading
//     heights back through one has gone wrong on iPhones (MapLibre, issue 3110). The method is WebFlight's
//     (packages/environment/src/png.ts).
//   - The finest tiles only. Wings falls back to a coarser copy of the map while the fine one loads; a
//     coarser copy is different ground, and swapping it for the fine one under the wheels is a jump
//     (opengeo-sim's warning). Here ground that is not decoded yet is `null`, and the flight waits.
//
// The tiles (terrain/hawaii/index.json). Level 0 has a post every `post` metres (10), in tiles of `tile`
// posts a side (256). A post is the middle of its square. Tile (i, j) covers north from i·S to (i+1)·S and
// east from j·S to (j+1)·S, S = tile·post, with its row 0 along its north edge. A tile that is not in the
// index is open sea. North and east are metres from the threshold of runway 8R at Honolulu.
//
// The store (pull request 4): the one key a sheet is kept under (`sheetKey`) and the reader that takes a
// store handed to it (`storeReader`), both after Wings' src/hawaii.js at the same commit (`urlOf`, `sheet`).
//
// As a terrain source the posts are numbered FSG's way, rows counting north: post (row, column) stands
// (row + 0.5)·post north and (column + 0.5)·post east of the origin, so the source's first post is half a
// post off the origin both ways (`first`). Row r is in tile i = floor(r / tile), and is that tile's own
// row tile − 1 − (r − i·tile), counted from its north edge.

const FT = 0.3048;

/** WGS 84: metres per degree of latitude and of longitude at a latitude (as terrain/make-hawaii.py). */
function metresPerDegree(lat) {
  const p = (lat * Math.PI) / 180;
  return [111132.954 - 559.822 * Math.cos(2 * p) + 1.175 * Math.cos(4 * p), 111412.84 * Math.cos(p) - 93.5 * Math.cos(3 * p) + 0.118 * Math.cos(5 * p)];
}

/**
 * A real place (latitude, longitude, degrees) on one of the island groups, as [north, east] metres in the
 * game's world: the group's own flat map, moved where the channels put it (index.groups). Wings'.
 */
export function toWorld(index, group, lat, lon) {
  const g = index.groups[group], [mLat, mLon] = metresPerDegree(g.lat0);
  return [(lat - g.lat0) * mLat + g.origin[0], (lon - g.lon0) * mLon + g.origin[1]];
}

/** The Honolulu VORTAC (114.8), on the airport: OurAirports' position and elevation. Wings'. */
export const HNL_VORTAC = Object.freeze({ name: 'HNL', group: 'oahu', lat: 21.3083, lon: -157.9300, feet: 10 });

/** Where the app's own folder is, from this file: the same address on the page, in JSBSim's Worker and in Node. */
export const APP_BASE = new URL('../../', import.meta.url).href;

/**
 * The store Hawaii's sheets are kept in on the device (pull request 5): a Cache store of its own, apart from the
 * app's, which no update of the app deletes (sw.js). The one name for it: the download (src/hawaii.js) fills it
 * and the Worker's reader (storedHawaii, below) reads it. After Wings' `STORE` (src/hawaii.js, commit 6d689b7).
 */
export const STORE = 'fsg-hawaii';
/** The tiles' index, from the app's folder. It is one of the app's own files (sw.js), so it is there offline. */
export const INDEX = './terrain/hawaii/index.json';

/**
 * The key a sheet of tiles has in the store: its address under the app's folder, with the start of its
 * SHA-256 after it, so a sheet that is made again is a new key. The one function for it: the download puts
 * each sheet under this key and the Worker's reader asks for it by this key, so the two cannot disagree.
 * After Wings' `urlOf` and `href` (135crewdog/wings, src/hawaii.js, commit 6d689b7). Wings works it out from the page's
 * `location`; a Worker's `location` is its own file's, so here the app's folder is handed in (APP_BASE).
 */
export const sheetKey = (index, name, base = APP_BASE) => {
  const sheet = index.sheets[name];
  if (!sheet) throw new Error(`Hawaii has no sheet ${name}`);
  return new URL(`./terrain/hawaii/${name}?v=${sheet.sha256}`, base).href;
};

/**
 * A source's `read` from a store handed in: anything with the Cache store's `match(key)`, which gives a
 * Response or nothing (the store `fsg-hawaii` in the app, a made-up one in tests). A sheet is asked for
 * once and kept as a Blob, of which a tile's bytes are a slice, as Wings' `sheet` does (the same file and
 * commit): a tile then costs its own bytes, not a look in the store. The last `kept` sheets stay open
 * (Wings keeps sixteen). A sheet that is not in the store is an error that names it: the flight then
 * waits, and says why (src/sim/game.js, groundError).
 */
export function storeReader(store, index, { base = APP_BASE, kept = 16 } = {}) {
  const sheets = new Map();   // name to a promise of its Blob, the longest unused first
  return async (name, offset, length) => {
    let blob = sheets.get(name);
    if (blob) sheets.delete(name);
    else {
      blob = Promise.resolve(store.match(sheetKey(index, name, base))).then((response) => {
        if (!response) throw new Error(`Hawaii's sheet ${name} is not in the store`);
        return response.blob();
      });
      blob.catch(() => sheets.delete(name));   // asked for again the next time
      if (sheets.size >= kept) sheets.delete(sheets.keys().next().value);
    }
    sheets.set(name, blob);
    return new Uint8Array(await (await blob).slice(offset, offset + length).arrayBuffer());
  };
}

/**
 * Hawaii as a terrain source read from the device's store (pull request 5): the index fetched from the app's
 * folder and the sheets from the store `STORE`, which the download has filled. For JSBSim's Worker
 * (src/sim/flight-run.js), which the page starts only once the download is complete. `caches` is the
 * browser's CacheStorage (the page's and a Worker's are the same).
 */
export async function storedHawaii(caches = globalThis.caches, base = APP_BASE) {
  const response = await fetch(new URL(INDEX, base));
  if (!response.ok) throw new Error(`Hawaii's index: ${response.status}`);
  const index = await response.json();
  return hawaiiSource(index, storeReader(await caches.open(STORE), index, { base }));
}

const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];

/**
 * The bytes of an 8-bit RGB PNG (a Uint8Array) as { width, height, rgb }: rgb is width · height · 3 bytes,
 * top row first. The PNG's data is inflated by the browser's own DecompressionStream ("deflate" is the
 * format PNG uses: MDN) and its five row filters undone by hand. tests/hawaii.test.js holds every tile to
 * what terrain/png.mjs (Node's own zlib) gives.
 */
export async function decodePng(file) {
  if (SIGNATURE.some((byte, k) => file[k] !== byte)) throw new Error('not a PNG');
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength), data = [];
  let width = 0, height = 0;
  for (let at = 8; at + 12 <= file.length;) {
    const length = view.getUint32(at), type = String.fromCharCode(file[at + 4], file[at + 5], file[at + 6], file[at + 7]);
    if (type === 'IHDR') {
      width = view.getUint32(at + 8); height = view.getUint32(at + 12);
      if (file[at + 16] !== 8 || file[at + 17] !== 2 || file[at + 20] !== 0) throw new Error('only 8-bit RGB, not interlaced');
    } else if (type === 'IDAT') data.push(file.subarray(at + 8, at + 8 + length));
    at += length + 12;
  }
  const raw = new Uint8Array(await new Response(new Blob(data).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  const stride = width * 3, rgb = new Uint8Array(stride * height);
  if (raw.length !== (stride + 1) * height) throw new Error('the PNG is not the size it says');
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)], from = y * (stride + 1) + 1, row = y * stride, up = row - stride;
    // a is the byte one pixel to the left, b the byte above, c the byte above a; 0 where there is none.
    if (filter === 0) rgb.set(raw.subarray(from, from + stride), row);
    else if (filter === 1) for (let i = 0; i < stride; i++) rgb[row + i] = raw[from + i] + (i >= 3 ? rgb[row + i - 3] : 0);
    else if (filter === 2) for (let i = 0; i < stride; i++) rgb[row + i] = raw[from + i] + (y ? rgb[up + i] : 0);
    else if (filter === 3) for (let i = 0; i < stride; i++) rgb[row + i] = raw[from + i] + (((i >= 3 ? rgb[row + i - 3] : 0) + (y ? rgb[up + i] : 0)) >> 1);
    else if (filter === 4) {
      for (let i = 0; i < stride; i++) {
        const a = i >= 3 ? rgb[row + i - 3] : 0, b = y ? rgb[up + i] : 0, c = y && i >= 3 ? rgb[up + i - 3] : 0;
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        rgb[row + i] = raw[from + i] + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
      }
    } else throw new Error(`a PNG row filter ${filter}`);
  }
  return { width, height, rgb };
}

/**
 * A tile's posts from its height picture's bytes: `count` is the height as the picture has it (red · 256 +
 * green; metres above sea level = index.min + count · index.step), `water` 1 where blue is over 127.
 */
export function tileFrom(rgb, index) {
  const n = index.tile * index.tile, count = new Uint16Array(n), water = new Uint8Array(n);
  for (let k = 0; k < n; k++) {
    count[k] = rgb[k * 3] * 256 + rgb[k * 3 + 1];
    water[k] = rgb[k * 3 + 2] > 127 ? 1 : 0;
  }
  return { count, water };
}

/**
 * Hawaii as a terrain source (src/sim/ground.js). `index` is terrain/hawaii/index.json; `read(sheet, offset,
 * length)` gives those bytes of a sheet, as a Uint8Array or a promise of one (the tile store in the app,
 * the disk in tests).
 *
 * The source answers only from tiles it has decoded, and decodes only when asked to: whoever flies calls
 * `near(north, east)` as the airplane moves, which keeps every tile within `reach` metres (4 km in every
 * direction: 10 s at 750 knots) decoded and lets the longest-unused go once more than `most` are held (64:
 * 13 MB). Its promise settles when the ground round that place is there. Open sea, beyond the data, is
 * always there: sea level, water.
 *
 * For reports: `held` tiles are decoded now, `mostHeld` the most there have been, `decodes` how many were
 * decoded, `loading` how many are being read and decoded now.
 */
export function hawaiiSource(index, read, { reach = 4000, most = 64 } = {}) {
  const { tile, post } = index, side = tile * post;
  // Every height a picture can hold, in feet: a post is looked up, not worked out.
  const feet = new Float64Array(65536);
  for (let count = 0; count < 65536; count++) feet[count] = (index.min + count * index.step) / FT;
  const where = new Map();   // "i/j" to where the tile's height picture is: the finest level only
  for (const [level, i, j, sheet, offset, length] of index.tiles) if (level === 0) where.set(`${i}/${j}`, { sheet, offset, length });
  const decoded = new Map(), loading = new Map();
  let clock = 0;
  const source = { post, first: post / 2, mostHeld: 0, decodes: 0 };

  /** Fills `heights` (feet) or `water` (1 or 0), row by row, for the posts asked for. False if a tile is not decoded. */
  const fill = (row0, column0, rows, columns, heights, water) => {
    const i1 = Math.floor((row0 + rows - 1) / tile), j1 = Math.floor((column0 + columns - 1) / tile);
    for (let i = Math.floor(row0 / tile); i <= i1; i++) {
      for (let j = Math.floor(column0 / tile); j <= j1; j++) {
        const key = `${i}/${j}`, t = decoded.get(key);
        if (!t && where.has(key)) return false;
        const r0 = Math.max(row0, i * tile), r1 = Math.min(row0 + rows, (i + 1) * tile);
        const c0 = Math.max(column0, j * tile), c1 = Math.min(column0 + columns, (j + 1) * tile);
        for (let r = r0; r < r1; r++) {
          const out = (r - row0) * columns + c0 - column0, from = (tile - 1 - (r - i * tile)) * tile + c0 - j * tile, n = c1 - c0;
          if (!t) { water?.fill(1, out, out + n); continue; }   // open sea: the heights are already 0
          if (heights) for (let k = 0; k < n; k++) heights[out + k] = feet[t.count[from + k]];
          water?.set(t.water.subarray(from, from + n), out);
        }
      }
    }
    return true;
  };
  source.heights = (row0, column0, rows, columns) => {
    const out = new Float64Array(rows * columns);
    return fill(row0, column0, rows, columns, out, null) ? out : null;
  };
  /** The posts' water as the map has it, 1 or 0, row by row; or null if that ground is not decoded. */
  source.waters = (row0, column0, rows, columns) => {
    const out = new Uint8Array(rows * columns);
    return fill(row0, column0, rows, columns, null, out) ? out : null;
  };
  source.water = (row, column) => source.waters(row, column, 1, 1)?.[0] === 1;

  const load = async (key) => {
    const { sheet, offset, length } = where.get(key);
    const t = tileFrom((await decodePng(await read(sheet, offset, length))).rgb, index);
    t.used = clock;
    decoded.set(key, t);
    source.decodes++;
    // Let the longest-unused go. The ones just asked for carry the latest stamp, so they stay.
    while (decoded.size > most) {
      let oldest = null;
      for (const [k, held] of decoded) if (oldest === null || held.used < decoded.get(oldest).used) oldest = k;
      decoded.delete(oldest);
    }
    source.mostHeld = Math.max(source.mostHeld, decoded.size);
  };
  // A tile being read is forgotten when its read is over, either way, so one that failed is asked for again.
  // (Forgotten here and not inside `load`: a read that fails at once would be forgotten before it was noted.)
  const loadOnce = (key) => loading.get(key) ?? loading.set(key, load(key).finally(() => loading.delete(key))).get(key);
  source.near = (north, east) => {
    clock++;
    const waits = [];
    for (let i = Math.floor((north - reach) / side); i <= Math.floor((north + reach) / side); i++) {
      for (let j = Math.floor((east - reach) / side); j <= Math.floor((east + reach) / side); j++) {
        const key = `${i}/${j}`, t = decoded.get(key);
        if (t) t.used = clock;
        else if (where.has(key)) waits.push(loadOnce(key));
      }
    }
    return Promise.all(waits);
  };
  Object.defineProperty(source, 'held', { get: () => decoded.size });
  Object.defineProperty(source, 'loading', { get: () => loading.size });
  return source;
}
