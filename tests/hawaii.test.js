// Hawaii's tiles (terrain/hawaii/, made by terrain/make-hawaii.py, copied from Wings byte for byte) and
// Hawaii as JSBSim's ground. Milestone 4 (docs/milestones/4.md): the first line is pull request 2's, the
// rest pull request 3's, "Hawaii as JSBSim's ground, headless". Its "done" lines were written in the plan
// before any of this was built; each test that holds one is named for it and asserts what the line says.
//
// The islands' lines are Wings' own (135crewdog/wings, tests/hawaii.test.js, commit 6d689b7), their
// tolerances unchanged, read through FSG's source (src/sim/hawaii.js) and FSG's water rule
// (src/sim/ground.js, waterIn). Wings' two lines about its picture are pull request 6's, with "the picture" below.
//
// How each line is read, where the plan's words leave a choice (written before these tests were first run):
//   "across Oahu at 600 knots"   from over the sea off Ewa, heading 040 at 5,000 ft, for 2 minutes: over the
//                     Ewa plain, Pearl Harbor and the Koolau to the windward sea.
//   "down Waimea Canyon"   at 300 knots, the height let down in a straight line with the distance flown.
//   "the lower rim"   the highest ground within 3 km to the left of the track, and to the right, abeam the
//                     jet: the lower of the two.
//   "JSBSim's own ground under the jet"   its height above sea level less its height above the ground,
//                     after every step, against the straight-line blend of the four posts round that place
//                     read from the source (src/sim/ground.js, heightAt).
//   "rolling down 8R at 100 knots"   from the moment it first reaches 100 knots to 9,000 ft down the runway,
//                     the throttle holding the speed within 5 knots.
//   "flown level into the Koolau's face at 300 knots"   from over Kaneohe Bay's runway at 1,500 ft, heading 200.
//   "let down onto the open sea at 150 knots and 300 ft/min"   gear and full flaps down, flown down from 600 ft, 12 km south of 8R,
//                     at 300 ft/min by the stick and 150 knots by the throttle; the sink and the speed are read
//                     back from the touch, within 100 ft/min and 10 knots.
//   "touched down on 8R at 600 ft/min or less"   the same way, at 400 ft/min, onto the runway from 600 ft above it and 6 km short of it.
//   "rolled south off 8R"   from the centreline 1,500 m down the runway, pointing south, the throttle and the
//                     wheel brakes holding the speed. "The step the centre of gravity's nearest post is water": the first step after
//                     which the patch says the place is water (waterIn: Wings' rule).
//   "the brakes stop it, as on a runway"   idle and brakes from the touch: it comes to a stand on the sea,
//                     on its three wheels and nothing else.
//   "the tiles ahead held back"   a source that keeps only the tiles within 700 m, its reads held from just
//                     after the start; the jet rolls east down 8R toward the next tile.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { DT, Flight } from '../src/sim/game.js';
import { heightAt, postsInside, waterAt, waterIn } from '../src/sim/ground.js';
import { HNL_VORTAC, decodePng, tileFrom, toWorld } from '../src/sim/hawaii.js';
import { FT, earthHeadingDeg, runwayStart } from '../src/sim/world.js';
import { decodePng as nodesPng } from '../terrain/png.mjs';
import { moduleWith } from './checkride/files.js';
import { bankTo, clamp, gPilot, seen, wingsLevel } from './checkride/simple-pilot.js';
import { dir, flyOver, ground, hawaii, index, read, sheet } from './tiles.js';

const KT = 1.6878, NM = 1852, DEG = 180 / Math.PI;
const where = (group, lat, lon) => toWorld(index, group, lat, lon);
const feet = (x) => Math.round(x).toLocaleString('en-US');

test('every sheet the index names is there, the bytes it says', () => {
  let bytes = 0;
  for (const [name, s] of Object.entries(index.sheets)) {
    const data = sheet(name);
    assert.equal(data.length, s.bytes, `${name} is ${s.bytes} bytes`);
    assert.equal(createHash('sha256').update(data).digest('hex').slice(0, 16), s.sha256, `${name} is the one the index means`);
    bytes += data.length;
  }
  assert.equal(bytes, index.bytes);
  assert.equal(bytes, 172_790_156, 'the sheets as Wings made them at 0.0.62 (docs/milestones/4.md, pull request 2)');
  const json = statSync(dir + 'index.json').size;
  console.log(`  ${Object.keys(index.sheets).length} sheets, ${index.tiles.length} tiles over ${index.levels} levels: ${(bytes / 1e6).toFixed(1)} MB to download, and the index ${(json / 1e3).toFixed(0)} KB`);
});

// ---- the reader ----

test('"the reader is exact": every one of the 4,145 tiles, decoded by the app\'s reader, is byte for byte what terrain/png.mjs gives', async () => {
  let tiles = 0, bytes = 0;
  const before = performance.now();
  for (const [, , , name, offset, length] of index.tiles) {
    const file = read(name, offset, length), ours = await decodePng(file), nodes = nodesPng(file);
    assert.deepEqual([ours.width, ours.height], [index.tile, index.tile]);
    assert.ok(Buffer.from(ours.rgb.buffer).equals(Buffer.from(nodes.rgb.buffer)), `tile ${tiles} of ${name}`);
    tiles++; bytes += ours.rgb.length;
  }
  console.log(`  ${tiles} tiles, ${feet(bytes)} bytes of heights and water, each the same from DecompressionStream and from Node's zlib (${((performance.now() - before) / tiles).toFixed(1)} ms a tile for both)`);
  assert.equal(tiles, 4145);
  assert.equal(index.tiles.filter(([level]) => level === 0).length, 2917, 'the finest tiles, the ones JSBSim flies on');
});

// ---- the islands are the page's (Wings' lines) ----

test('"each named summit within 100 ft of its real height"', async () => {
  const peaks = [
    ['Mauna Kea', 'hawaii', 19.8207, -155.4681, 13803],
    ['Mauna Loa', 'hawaii', 19.4756, -155.6054, 13679],
    ['Haleakala', 'mauinui', 20.7097, -156.2533, 10023],
    ['Kawaikini', 'kauai', 22.0587, -159.4973, 5243],
    ['Kaala', 'oahu', 21.5086, -158.1428, 4025],
  ];
  for (const [name, group, lat, lon, real] of peaks) {
    const top = Math.max(...(await ground(...where(group, lat, lon), 1500)).heights);
    console.log(`  ${name}: ${feet(top)} ft (real: ${feet(real)})`);
    assert.ok(Math.abs(top - real) <= 100, `${name} is within 100 ft of ${real}`);
  }
});

test('"every channel between the groups 15 km, give or take 1"', async () => {
  // Wings' own sum: the land at level 3 (a post every 80 m) as one grid, cut into islands (land joined to
  // land), each island put in its group by where its middle is; then each group's coastline.
  const level = 3, p = index.post * 8, n = index.tile;
  const rows3 = index.tiles.filter(([l]) => l === level);
  const iMin = Math.min(...rows3.map((k) => k[1])), iMax = Math.max(...rows3.map((k) => k[1]));
  const jMin = Math.min(...rows3.map((k) => k[2])), jMax = Math.max(...rows3.map((k) => k[2]));
  const rows = (iMax - iMin + 1) * n, cols = (jMax - jMin + 1) * n;
  const dry = new Uint8Array(rows * cols);
  for (const [, i, j, name, offset, length] of rows3) {
    const t = tileFrom((await decodePng(read(name, offset, length))).rgb, index);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) dry[((iMax - i) * n + r) * cols + (j - jMin) * n + c] = t.water[r * n + c] ? 0 : 1;
  }
  const at = (k) => [(iMax + 1) * n * p - (Math.floor(k / cols) + 0.5) * p, jMin * n * p + ((k % cols) + 0.5) * p];
  const boxes = { niihau: [21.70, -160.30, 22.10, -159.95], kauai: [21.85, -159.82, 22.26, -159.26], oahu: [21.24, -158.30, 21.73, -157.63], mauinui: [20.47, -157.35, 21.24, -155.96], hawaii: [18.89, -156.08, 20.28, -154.79] };
  const groupOf = ([north, east]) => Object.keys(boxes).find((g) => {
    const [s, w, nn, e] = boxes[g], a = where(g, s, w), b = where(g, nn, e);
    return north >= a[0] && north <= b[0] && east >= a[1] && east <= b[1];
  });
  const seenPost = new Uint8Array(rows * cols), land = {};
  for (let start = 0; start < dry.length; start++) {
    if (!dry[start] || seenPost[start]) continue;
    const island = [start], coast = [];
    seenPost[start] = 1;
    let sn = 0, se = 0;
    for (let q = 0; q < island.length; q++) {
      const k = island[q], r = Math.floor(k / cols), c = k % cols;
      const [north, east] = at(k); sn += north; se += east;
      let shore = false;
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const rr = r + dr, cc = c + dc;
        if (rr < 0 || cc < 0 || rr >= rows || cc >= cols) { shore = true; continue; }
        const kk = rr * cols + cc;
        if (!dry[kk]) shore = true;
        else if (!seenPost[kk]) { seenPost[kk] = 1; island.push(kk); }
      }
      if (shore) coast.push([north, east]);
    }
    const g = groupOf([sn / island.length, se / island.length]);
    if (g && island.length > 3) (land[g] ??= []).push(...coast);
  }
  const gap = (a, b) => {
    let best = Infinity;
    for (const [n1, e1] of land[a]) for (const [n2, e2] of land[b]) { const d = (n1 - n2) ** 2 + (e1 - e2) ** 2; if (d < best) best = d; }
    return Math.sqrt(best);
  };
  for (const [a, b] of [['niihau', 'kauai'], ['kauai', 'oahu'], ['oahu', 'mauinui'], ['mauinui', 'hawaii']]) {
    const km = gap(a, b) / 1000;
    console.log(`  ${a} to ${b}: ${km.toFixed(1)} km`);
    assert.ok(Math.abs(km - 15) <= 1, `${a} to ${b} is 15 km, give or take 1`);
  }
});

// Along a runway: where a point `f` of the way from its first end to its second, `k` metres to the right
// of its centreline, is (Wings').
const on = (way, f, k = 0) => {
  const [a, b] = way.ends, length = Math.hypot(b.north - a.north, b.east - a.east);
  const side = [-(b.east - a.east) / length, (b.north - a.north) / length];
  return [a.north + (b.north - a.north) * f + side[0] * k, a.east + (b.east - a.east) * f + side[1] * k];
};
const nameOf = (way) => `${way.airport} ${way.ends[0].ident}/${way.ends[1].ident}`;
/** The ground round a runway: a patch that holds all of it. */
const under = (way) => ground(...on(way, 0.5), Math.hypot(way.ends[1].north - way.ends[0].north, way.ends[1].east - way.ends[0].east) / 2 + 200);
/** A patch's ground at a place, metres: the straight-line blend of the four posts round it. */
const metresIn = (patch, north, east) => {
  const post = patch.source.post, r = (north - patch.first) / post - patch.row0, c = (east - patch.first) / post - patch.column0;
  const r0 = Math.floor(r), c0 = Math.floor(c), u = r - r0, s = c - c0, h = patch.heights, w = patch.posts;
  const a = h[r0 * w + c0] + u * (h[(r0 + 1) * w + c0] - h[r0 * w + c0]), b = h[r0 * w + c0 + 1] + u * (h[(r0 + 1) * w + c0 + 1] - h[r0 * w + c0 + 1]);
  return (a + s * (b - a)) * FT;
};

test('"every runway one height end to end, dry along its middle, the ground under it within 1 cm of that height edge to edge, and no step over 1 cm"; "the world\'s origin is the threshold of 8R, on the runway\'s surface"', async () => {
  let worst = { off: 0 }, step = { step: 0 };
  for (const way of index.runways) {
    const [a, b] = way.ends, [s0, sn, se] = way.surface, half = way.width / 2 - 1, patch = await under(way), length = Math.hypot(b.north - a.north, b.east - a.east);
    assert.ok(sn === 0 && se === 0 && a.height === s0 && b.height === s0, `${nameOf(way)} is level: one height, end to end`);
    for (let f = 0; f <= 1; f += 0.02) {
      for (const k of [-half, 0, half]) {
        const off = Math.abs(metresIn(patch, ...on(way, f, k)) - s0);
        if (off > worst.off) worst = { off, where: nameOf(way) };
      }
      assert.ok(!waterIn(patch, ...on(way, f)), `${nameOf(way)} is dry along its middle`);
    }
    // A wheel feels a step, not a slope: neighbouring samples a metre apart along the centreline and both main-gear tracks (the F-4C's are 2.7 m either side).
    for (const k of [-2.7, 0, 2.7]) {
      let before = metresIn(patch, ...on(way, 0, k));
      for (let s = 1; s <= length; s++) {
        const here = metresIn(patch, ...on(way, s / length, k)), d = Math.abs(here - before);
        if (d > step.step) step = { step: d, where: `${nameOf(way)}, ${Math.round(s / FT)} ft from ${a.ident}'s threshold` };
        before = here;
      }
    }
  }
  console.log(`  ${index.runways.length} runways: ${[...new Set(index.runways.map((w) => w.airport))].join(', ')}`);
  console.log(`  the ground under a runway, edge to edge: at most ${(worst.off * 100).toFixed(2)} cm off its height${worst.where ? ` (${worst.where})` : ''}; the biggest step on any runway: ${(step.step * 100).toFixed(2)} cm${step.where ? ` (${step.where})` : ''}`);
  assert.equal(index.runways.length, 27);
  assert.ok(worst.off < 0.01, `within 1 cm everywhere (${(worst.off * 100).toFixed(1)} cm at ${worst.where})`);
  assert.ok(step.step <= 0.01, `no step over 1 cm (${(step.step * 100).toFixed(1)} cm at ${step.where})`);
  const s = index.start, patch = await ground(0, 0, 100);
  assert.deepEqual([s.airport, s.runway], ['PHNL', '08R'], 'every flight starts on 8R at Honolulu');
  assert.ok(Math.hypot(s.north, s.east) < 0.01, 'at its threshold, the world\'s origin');
  assert.ok(Math.abs(metresIn(patch, 0, 0) - s.height) < 0.01, 'on the runway\'s surface');
});

test('"the sea is water at sea level in the channels and beyond the islands"', async () => {
  for (const [north, east] of [[-5000, 5000], [-3000, 0], [500000, 500000], [-1e6, -1e6]]) {
    const patch = await ground(north, east, 50);
    assert.ok(waterIn(patch, north, east), `${north}, ${east} is the sea`);
    assert.equal(metresIn(patch, north, east), 0, 'at sea level');
  }
});

test('"nearly none of a sea cliff\'s map-water is water (under a tenth), and Lake Wilson and Lake Waiau still are"', async () => {
  // Hectares within `reach` of a place that the map calls water, and that the game does, standing `up` feet or more above the sea (Wings' sum, on a 5 m grid).
  const standing = async ([north, east], reach, up) => {
    const patch = await ground(north, east, reach + 20), source = patch.source;
    let map = 0, game = 0, top = 0;
    for (let n = north - reach + 2.5; n < north + reach; n += 5) {
      for (let e = east - reach + 2.5; e < east + reach; e += 5) {
        if (!waterAt(source, n, e)) continue;
        const h = metresIn(patch, n, e) / FT;
        if (h < up) continue;
        map++;
        if (waterIn(patch, n, e)) { game++; top = Math.max(top, h); }
      }
    }
    return { map: map * 25 / 1e4, game: game * 25 / 1e4, top };
  };
  const cliffs = [
    ['Makapuu Head', where('oahu', 21.3100, -157.6498), 1500],
    ['the Na Pali coast', where('kauai', 22.175, -159.65), 6000],
    ['Molokai\'s north shore', where('mauinui', 21.17, -156.88), 6000],
  ];
  for (const [name, at, reach] of cliffs) {
    const { map, game, top } = await standing(at, reach, 50);
    console.log(`  ${name}: the map has ${map.toFixed(1)} ha of water 50 ft or more up; the game ${game.toFixed(1)} ha${game ? `, none above ${Math.ceil(top)} ft` : ''}`);
    assert.ok(map > 1, 'the map does put water up this cliff');
    assert.ok(game < 0.1 * map, `${name}: nearly none of it is water (${game.toFixed(1)} of ${map.toFixed(1)} ha)`);
  }
  // Lake Wilson at Wahiawa, 800 ft up in a gulch, and Lake Waiau, 13,000 ft up Mauna Kea.
  const wilson = await standing(where('oahu', 21.495, -158.045), 2500, 500);
  console.log(`  Lake Wilson: ${wilson.map.toFixed(1)} ha on the map, ${wilson.game.toFixed(1)} ha in the game`);
  assert.ok(wilson.game > 0.9 * wilson.map, 'Lake Wilson is still a lake');
  const waiau = where('hawaii', 19.8113, -155.4775);
  assert.ok(waterIn(await ground(...waiau, 50), ...waiau), 'Lake Waiau is still a lake');
});

test('the HNL VORTAC stands on the Honolulu airport: 0.87 nm from the 8R start, bearing 084', async () => {
  const [north, east] = where(HNL_VORTAC.group, HNL_VORTAC.lat, HNL_VORTAC.lon), patch = await ground(north, east, 50);
  const start = runwayStart(index.runways.find((way) => way.airport === 'PHNL' && way.ends[0].ident === '08R'));
  const nm = Math.hypot(north - start.north, east - start.east) / NM, bearing = earthHeadingDeg(Math.atan2(east - start.east, north - start.north) * DEG, start.north, start.east);
  console.log(`  HNL VORTAC ${Math.round(north)} m north, ${Math.round(east)} m east of 8R's threshold: ${nm.toFixed(3)} nm from the start, bearing ${bearing.toFixed(2)} true`);
  assert.ok(Math.abs(nm - 0.867) < 0.005 && Math.abs(bearing - 84.07) < 0.3, 'where the planning run found it');
  assert.ok(!waterIn(patch, north, east), 'on dry land');
  assert.ok(Math.abs(metresIn(patch, north, east) - HNL_VORTAC.feet * FT) < 5, 'at the airport\'s height');
});

// ---- the picture (pull request 6): Wings' two lines about it, on FSG's copy of the clipmap ----

test('"Wings\' picture line": every summit as the picture draws it within 5 pixels of its real height, at every distance', async () => {
  // Wings' line as it is (tests/hawaii.test.js, commit 6d689b7), its tolerance unchanged. The picture's grids are read
  // from src/render/terrain.js itself so the two can't drift apart. Wings reads a level of the tile pyramid with its
  // own decoder; here each level's tiles are decoded with terrain/png.mjs, which the reader is held to byte for byte
  // above, and joined in straight lines between posts as the clipmap's shader joins them (Wings' layout: post (R, C)
  // at north -(R + 0.5)·p, east (C + 0.5)·p, rows counting south, p the level's post spacing). The real summit is the
  // highest post of the finest tiles within 1.5 km, as JSBSim has it.
  const source = readFileSync(new URL('../src/render/terrain.js', import.meta.url), 'utf8');
  const N = +source.match(/const N = (\d+);/)[1];
  const EASE_FROM = N / 3, EASE_TO = N / 2 - 4;
  const tiles = new Map(index.tiles.map(([level, i, j, name, offset, length]) => [`${level}/${i}/${j}`, { name, offset, length }]));
  const decoded = new Map();
  const tileAt = (level, i, j) => {
    const key = `${level}/${i}/${j}`, t = tiles.get(key);
    if (!t) return null;   // the open sea
    if (!decoded.has(key)) decoded.set(key, tileFrom(nodesPng(read(t.name, t.offset, t.length)).rgb, index));
    return decoded.get(key);
  };
  // The ground from one level of the pyramid, metres: what the shader's groundAt reads (src/render/terrain.js).
  const post = (level, R, C) => {
    const i = -Math.floor(R / index.tile) - 1, j = Math.floor(C / index.tile), t = tileAt(level, i, j);
    return t ? index.min + t.count[(R + (i + 1) * index.tile) * index.tile + C - j * index.tile] * index.step : 0;
  };
  const at = (level, x, z) => {   // three.js axes: x east, z south
    const p = index.post * 2 ** level, q = x / p - 0.5, r = z / p - 0.5, c0 = Math.floor(q), r0 = Math.floor(r), fx = q - c0, fz = r - r0;
    const top = post(level, r0, c0) + (post(level, r0, c0 + 1) - post(level, r0, c0)) * fx;
    const bottom = post(level, r0 + 1, c0) + (post(level, r0 + 1, c0 + 1) - post(level, r0 + 1, c0)) * fx;
    return top + (bottom - top) * fz;
  };
  const reads = (m) => Math.min(Math.max(m - 1, 0), index.levels - 1);
  // The top of a peak as drawn by mesh level m, from d metres off: the grid's corners lie every `s` metres; toward
  // the level's edge each eases into the next level's ground, the in-between corners onto its triangles' edges.
  const drawnTop = (m, d, [north, east], reach) => {
    const s = index.post * 2 ** m, l = reads(m), k = reads(m + 1);
    const ease = Math.min(Math.max((d / s - EASE_FROM) / (EASE_TO - EASE_FROM), 0), 1);
    let top = -Infinity;
    for (let a = Math.floor((east - reach) / s); a <= Math.ceil((east + reach) / s); a++) {
      for (let b = Math.floor((-north - reach) / s); b <= Math.ceil((-north + reach) / s); b++) {
        const x = a * s, z = b * s, ox = Math.abs(a % 2), oz = Math.abs(b % 2);
        let h = at(l, x, z);
        if (ease > 0) {
          const [dx, dz] = ox && oz ? [s, -s] : [ox * s, oz * s];
          const coarse = ox || oz ? 0.5 * (at(k, x - dx, z - dz) + at(k, x + dx, z + dz)) : at(k, x, z);
          h += (coarse - h) * ease;
        }
        top = Math.max(top, h);
      }
    }
    return top;
  };
  // The mesh level that draws ground d metres off: the finest that reaches that far.
  const meshFor = (d) => {
    let m = 0;
    while ((N / 2) * index.post * 2 ** m < d) m++;
    return m;
  };
  const PIXELS_PER_DEGREE = 1179 / 55;   // an iPhone 16's screen, landscape, 55 degrees top to bottom
  const peaks = [
    ['Mauna Kea', 'hawaii', 19.8207, -155.4681],
    ['Haleakala', 'mauinui', 20.7097, -156.2533],
    ['Kawaikini', 'kauai', 22.0587, -159.4973],
    ['Kaala', 'oahu', 21.5086, -158.1428],
    ['Konahuanui', 'oahu', 21.3433, -157.7956],
    ['Puu Kukui', 'mauinui', 20.8906, -156.5867],
  ];
  const kms = [2, 3, 5, 8, 12, 16, 20, 25, 30, 40, 50, 60];
  console.log(`  feet short of the real summit, and iPhone pixels, from km off (${N} cells a grid):`);
  console.log(`  ${''.padEnd(11)}${kms.map((k) => `${k} km`.padStart(11)).join('')}`);
  let worst = 0;
  for (const [name, group, lat, lon] of peaks) {
    const place = where(group, lat, lon), reach = 1500;
    const real = Math.max(...(await ground(...place, reach)).heights) * FT;
    const row = kms.map((km) => {
      const d = km * 1000, short = real - drawnTop(meshFor(d), d, place, reach);
      const px = (Math.atan2(short, d) * DEG) * PIXELS_PER_DEGREE;
      worst = Math.max(worst, px);
      return `${Math.round(short / FT)}/${px.toFixed(1)}`.padStart(11);
    });
    console.log(`  ${name.padEnd(11)}${row.join('')}`);
  }
  assert.ok(worst <= 5, `every summit within 5 pixels of its real height at every distance (worst ${worst.toFixed(1)})`);
});

test('every runway\'s paint lies on its ground, right to its edges and ends (Wings\' line)', async () => {
  // Wings' (tests/hawaii.test.js, commit 6d689b7): the paint (src/render/world.js, runwayMesh) is a flat sheet at the
  // runway's height from end to end and edge to edge; the ground under it, and a post's width beyond, is that height
  // within 1 cm, so the paint neither floats nor sinks anywhere on it.
  const reach = index.post * Math.SQRT2;
  let worst = { off: 0 };
  for (const way of index.runways) {
    const [a, b] = way.ends, length = Math.hypot(b.north - a.north, b.east - a.east), out = reach / length, patch = await under(way);
    for (let f = -out; f <= 1 + out; f += 0.005) {
      for (const k of [-way.width / 2 - reach, -way.width / 2, way.width / 2, way.width / 2 + reach]) {
        const off = Math.abs(metresIn(patch, ...on(way, f, k)) - way.surface[0]);
        if (off > worst.off) worst = { off, where: nameOf(way) };
      }
    }
    for (const f of [0, 1, -out, 1 + out]) {
      for (let k = -way.width / 2 - reach; k <= way.width / 2 + reach; k += 1) {
        const off = Math.abs(metresIn(patch, ...on(way, f, k)) - way.surface[0]);
        if (off > worst.off) worst = { off, where: nameOf(way) };
      }
    }
  }
  console.log(`  the paint's edges and ends: the ground at most ${(worst.off * 100).toFixed(1)} cm off${worst.where ? ` (${worst.where})` : ''}`);
  assert.ok(worst.off < 0.01, `within 1 cm everywhere (${(worst.off * 100).toFixed(1)} cm at ${worst.where})`);
});

// ---- JSBSim over the tiles ----

const module = await moduleWith(F4C, 'weh');
const source = hawaii();
const touching = (flight) => seen(flight).touching;
/** A flight started in the air over Hawaii, level and steady by JSBSim's own trim, its ground decoded first. */
async function inTheAirOver(at, heightFt, knots, options = {}) {
  await source.near(at.north, at.east);
  return Flight.start(module, F4C, { airborne: { heightFt, knots }, at, terrain: source, ...options });
}
/** A pilot who holds a height that may change (`feetWanted()`, changing at `fpmWanted()`), through the g pilot (after levelPilot, tests/checkride/simple-pilot.js). */
function heightPilot(feetWanted, stick, fpmWanted = () => 0) {
  const hands = gPilot(stick);
  return (r) => {
    const climb = clamp(fpmWanted() + (feetWanted() - r.ft) * 4, -3000, 3000);
    return hands(r, clamp(1 + (climb - r.fpm) / 4000, 0.3, 1.7) / Math.max(Math.cos(r.bank / DEG), 0.3));
  };
}
/** What every flight over the tiles is held to, and reported with. */
function watchGround(flight, out) {
  const at = flight.where(), own = at.heightFt - at.aboveGroundFt, tiles = heightAt(source, at.north, at.east);
  out.worst = Math.max(out.worst ?? 0, Math.abs(own - tiles));
  out.highest = Math.max(out.highest ?? 0, tiles);
}

test('"JSBSim\'s ground is the tiles\'", "patches change unseen", "the source never holds more than 64 tiles decoded" and "the cost": 2 minutes across Oahu at 600 knots, and down Waimea Canyon', async () => {
  // Across Oahu.
  {
    const at = { north: -2000, east: -20000, headingDeg: earthHeadingDeg(40, -2000, -20000) }, decodes = source.decodes;
    const flight = await inTheAirOver(at, 5000, 600), level = heightPilot(() => 5000, flight.trimmed.pitch), out = {}, power = flight.trimmed.throttle;
    const swapTimes = [], stepTimes = [];
    let swaps = 0, before = 0, land = 0, slow = Infinity, fast = 0, low = Infinity, high = 0;
    const began = performance.now();
    await flyOver(flight, source, 120, (r) => { before = performance.now(); return { throttle: clamp(power + 0.05 * (600 - r.kt), 0, 1), pitch: level(r), roll: wingsLevel(r) }; }, (r) => {
      const took = performance.now() - before;
      (flight.swaps > swaps ? swapTimes : stepTimes).push(took);
      swaps = flight.swaps;
      watchGround(flight, out);
      if (r.agl < r.ft - 1) land += DT;
      slow = Math.min(slow, r.kt); fast = Math.max(fast, r.kt); low = Math.min(low, r.ft); high = Math.max(high, r.ft);
    });
    const seconds = (performance.now() - began) / 1000, steps = swapTimes.length + stepTimes.length, end = flight.where();
    const median = (list) => list.toSorted((a, b) => a - b)[Math.floor(list.length / 2)];
    console.log(`  across Oahu: ${slow.toFixed(0)} to ${fast.toFixed(0)} kt at ${feet(low)} to ${feet(high)} ft for 120 s, ${(Math.hypot(end.north - at.north, end.east - at.east) / 1000).toFixed(1)} km, ${land.toFixed(0)} s of it over land as high as ${feet(out.highest)} ft`);
    console.log(`    JSBSim's ground against the tiles': ${out.worst.toFixed(4)} ft at most; ${flight.swaps} changes of patch, ${flight.stepsOutside} steps outside one`);
    console.log(`    the cost: a change of patch ${median(swapTimes).toFixed(2)} ms in the middle (${Math.max(...swapTimes).toFixed(2)} at most), a quarter of a step is 2.08; ${feet(steps / seconds)} steps a second over the run, ${source.decodes - decodes} tiles decoded, ${source.held} held (${source.mostHeld} at most), the longest single step ${Math.max(...swapTimes, ...stepTimes).toFixed(2)} ms`);
    assert.ok(slow > 590 && fast < 610 && low > 4900 && high < 5100, 'it held 600 knots and 5,000 ft');
    assert.ok(land > 60 && out.highest > 2000, 'it crossed the island and its mountains');
    assert.ok(out.worst <= 0.1, `JSBSim's ground is within 0.1 ft of the tiles' at every step (${out.worst} ft)`);
    assert.equal(flight.stepsOutside, 0, 'no step is run outside its patch');
    assert.ok(flight.swaps > 50, 'across many changes of patch');
    assert.ok(median(swapTimes) < 2, `the middle cost of a change of patch is under 2 ms (${median(swapTimes)} ms)`);
    flight.dispose();
  }
  // Down Waimea Canyon.
  {
    const A = { north: 46600, east: -79870 }, B = { north: 40510, east: -81940 }, length = Math.hypot(B.north - A.north, B.east - A.east);
    const along = { north: (B.north - A.north) / length, east: (B.east - A.east) / length }, mapHeading = (Math.atan2(along.east, along.north) * DEG + 360) % 360;
    const flight = await inTheAirOver({ ...A, headingDeg: earthHeadingDeg(mapHeading, A.north, A.east) }, 1900, 300), out = {}, power = flight.trimmed.throttle;
    const place = () => { const at = flight.where(), n = at.north - A.north, e = at.east - A.east; return { at, s: n * along.north + e * along.east, across: e * along.north - n * along.east }; };
    const line = () => 1900 - 800 * clamp(place().s / length, 0, 1);
    const down = heightPilot(line, flight.trimmed.pitch, () => (-800 / length) * flight.value('velocities/vg-fps') * FT * 60);
    let nearestRim = Infinity, nearestFloor = Infinity, widest = 0, offPath = 0;
    await flyOver(flight, source, 60, (r) => {
      const { s, across } = place();
      if (s >= length) return false;
      const track = Math.atan2(flight.value('velocities/v-east-fps'), flight.value('velocities/v-north-fps')) * DEG, off = ((track - mapHeading + 540) % 360) - 180;
      return { throttle: clamp(power + 0.05 * (300 - r.kt), 0, 1), pitch: down(r), roll: bankTo(r, clamp(-(0.5 * across + 3 * off), -20, 20)) };
    }, (r) => {
      watchGround(flight, out);
      const { at, s, across } = place();
      const rim = [-1, 1].map((side) => { let top = 0; for (let k = 50; k <= 3000; k += 50) top = Math.max(top, heightAt(source, at.north - side * along.east * k, at.east + side * along.north * k)); return top; });
      nearestRim = Math.min(nearestRim, Math.min(...rim) - r.ft);
      nearestFloor = Math.min(nearestFloor, r.agl);
      widest = Math.max(widest, Math.abs(across));
      offPath = Math.max(offPath, Math.abs(r.ft - (1900 - 800 * clamp(s / length, 0, 1))));
    });
    const end = place(), r = seen(flight);
    console.log(`  down Waimea Canyon: heading ${mapHeading.toFixed(0)}, ${(end.s / 1000).toFixed(1)} km at ${r.kt.toFixed(0)} kt, let down from 1,900 to ${feet(r.ft)} ft (within ${offPath.toFixed(0)} ft of the line down, ${widest.toFixed(0)} m of the track); never less than ${nearestRim.toFixed(0)} ft below the lower rim or ${nearestFloor.toFixed(0)} ft above the floor`);
    console.log(`    JSBSim's ground against the tiles': ${out.worst.toFixed(4)} ft at most; ${flight.swaps} changes of patch, ${flight.stepsOutside} steps outside one`);
    assert.ok(Math.abs(mapHeading - 199) < 0.5 && Math.abs(length - 6400) < 50, 'heading 199, 6.4 km');
    assert.ok(end.s >= length && Math.abs(r.ft - 1100) < 50, 'flown to the end, down to 1,100 ft');
    assert.ok(nearestRim >= 100, `at least 100 ft below the lower rim all the way (${nearestRim} ft)`);
    assert.ok(nearestFloor >= 250, `at least 250 ft above the floor all the way (${nearestFloor} ft)`);
    assert.ok(out.worst <= 0.1, `JSBSim's ground is within 0.1 ft of the tiles' at every step (${out.worst} ft)`);
    assert.equal(flight.stepsOutside, 0, 'no step is run outside its patch');
    flight.dispose();
  }
  assert.ok(source.mostHeld <= 64, `never more than 64 tiles decoded (${source.mostHeld})`);
});

test('"patches change unseen": rolling down 8R at 100 knots across changes of patch and a tile\'s edge, the g stays within 0.02 of 1 and no wheel leaves the ground', async () => {
  const at = runwayStart(index.runways.find((way) => way.airport === 'PHNL' && way.ends[0].ident === '08R'));
  await source.near(at.north, at.east);
  const flight = Flight.start(module, F4C, { at, terrain: source }), wheels = touching(flight);
  assert.equal(wheels.length, 3);
  let rolling = false, swaps = null, power = 0, least = Infinity, most = 0, slow = Infinity, fast = 0, from = null, to = null, lifted = 0;
  await flyOver(flight, source, 120, (r) => {
    const here = flight.where();
    if (here.east / FT >= 9000) return false;
    if (Math.abs(100.5 - r.kt) < 5) power = clamp(power + 0.05 * DT * (100.5 - r.kt), 0, 1);
    return { brake: false, pitch: 0, roll: 0, throttle: clamp(power + 0.1 * (100.5 - r.kt), 0, 1) };
  }, (r) => {
    if (!rolling && r.kt >= 100) { rolling = true; swaps = flight.swaps; from = flight.where().east; }
    if (!rolling) return;
    to = flight.where().east;
    least = Math.min(least, r.g); most = Math.max(most, r.g); slow = Math.min(slow, r.kt); fast = Math.max(fast, r.kt);
    if (r.touching.length !== 3 || !wheels.every((wheel) => r.touching.includes(wheel))) lifted++;
  });
  const side = index.tile * index.post;
  console.log(`  8R at ${slow.toFixed(1)} to ${fast.toFixed(1)} kt from ${feet(from / FT)} to ${feet(to / FT)} ft down the runway: g ${least.toFixed(4)} to ${most.toFixed(4)} across ${flight.swaps - swaps} changes of patch and the tile's edge at ${feet(side / FT)} ft; ${lifted} steps with a wheel off the ground`);
  assert.ok(rolling && slow > 95 && fast < 105, 'it rolled at 100 knots');
  assert.ok(from < side && to > side, 'across a tile\'s edge');
  assert.ok(flight.swaps - swaps >= 5, 'across changes of patch');
  assert.ok(least >= 0.98 && most <= 1.02, `the g stays within 0.02 of 1 (${least} to ${most})`);
  assert.equal(lifted, 0, 'no wheel leaves the ground');
  assert.equal(flight.stepsOutside, 0);
  flight.dispose();
});

// ---- crash rules on real ground ----

const KANEOHE = index.runways.find((way) => way.airport === 'PHNG').ends[0];
const SEA = { north: -12000, east: 0, headingDeg: 90 };
const touches = (events) => events.filter((e) => e.type === 'touch');

/** Flown level at 1,500 ft and 300 knots from over Kaneohe Bay's runway, heading 200: into the Koolau's face. Then `secondsAfter` more, if the flight goes on. */
async function intoTheKoolau(crashOverride, secondsAfter = 0) {
  const flight = await inTheAirOver({ north: KANEOHE.north, east: KANEOHE.east, headingDeg: 200 }, 1500, 300, { crashOverride });
  const level = heightPilot(() => 1500, flight.trimmed.pitch), power = flight.trimmed.throttle, events = [];
  let now = 0, hit = null;
  await flyOver(flight, source, 90, (r, t) => {
    now = t;
    return hit !== null && t > hit + secondsAfter ? false : { throttle: clamp(power + 0.05 * (300 - r.kt), 0, 1), pitch: level(r), roll: wingsLevel(r) };
  }, () => {
    events.push(...flight.rules.takeEvents());
    if (hit === null && touches(events).length) hit = now;
  });
  events.push(...flight.rules.takeEvents());
  return { flight, events, first: touches(events)[0] };
}
/**
 * Let down at `fpm` and `knots`, gear and full flaps down, from `fromFt` above the ground at a place, until
 * it touches; then idle and brakes for `secondsAfter`, or until it stands still or the flight ends.
 */
async function letDown(at, { knots = 150, fpm = 300, fromFt = 600, groundFt = 0, crashOverride, secondsAfter = 5 }) {
  const flight = await inTheAirOver(at, groundFt + fromFt, knots, { crashOverride, controls: { gear: true, flaps: 1 } });
  // The pilot of the checkride's final (tests/checkride/simple-pilot.js, onFinal): the stick holds the path, the throttle the speed.
  const events = [], slopeDeg = Math.atan2(fpm / 60, knots * KT) * DEG;
  let now = 0, touched = null, trim = flight.trimmed.pitch, power = flight.trimmed.throttle, nose = seen(flight).pitch - slopeDeg;
  const down = (r) => {
    const high = -slopeDeg - Math.atan2(r.fpm / 60, flight.value('velocities/vg-fps')) * DEG;
    nose = clamp(nose + 0.5 * DT * high, -15, 25);
    const off = nose + high - r.pitch;
    trim = clamp(trim + 0.03 * DT * off, -1, 1);
    power = clamp(power + 0.006 * DT * (knots - r.kt), 0, 1);
    return { throttle: clamp(power + 0.03 * (knots - r.kt), 0, 1), pitch: clamp(trim + 0.06 * off - 0.025 * r.pitchRate, -1, 1), roll: wingsLevel(r) };
  };
  await flyOver(flight, source, 240, (r, t) => {
    now = t;
    if (touched === null) return down(r);
    return t > touched + secondsAfter || flight.value('velocities/vg-fps') < 0.1 * KT ? false : { throttle: 0, brake: true, pitch: 0, roll: 0 };
  }, () => {
    events.push(...flight.rules.takeEvents());
    if (touched === null && touches(events).length) touched = now;
  });
  events.push(...flight.rules.takeEvents());
  return { flight, events, first: touches(events)[0] };
}
/** Rolled south off 8R at `knots`, from the centreline 1,500 m down the runway, the throttle and the wheel brakes holding the speed. */
async function offTheSouthEdge(knots, crashOverride) {
  const at = { north: 0, east: 1500, headingDeg: 180 };
  await source.near(at.north, at.east);
  const flight = Flight.start(module, F4C, { at, terrain: source, crashOverride }), events = [];
  let wet = null, steps = 0, fast = 0, touchedWet = 0;
  await flyOver(flight, source, 240, (r) => (wet !== null && steps > wet.step + 5 / DT ? false : { brake: r.kt > knots + 1, pitch: 0, roll: 0, throttle: clamp(0.2 * (knots - r.kt), 0, 1) }), (r) => {
    steps++;
    events.push(...flight.rules.takeEvents());
    fast = Math.max(fast, r.kt);
    const here = flight.where(), water = waterIn(flight.patch, here.north, here.east);
    if (wet === null && water) wet = { step: steps, north: here.north, kt: flight.value('velocities/vg-fps') / KT, touching: r.touching.length, wheelsUpFt: r.agl - F4C.standingFt };
    if (water && r.touching.length && !flight.ended) touchedWet++;
  });
  events.push(...flight.rules.takeEvents());
  return { flight, events, wet, steps, fast, touchedWet };
}

test('"crash rules on real ground, override off": the Koolau\'s face at 300 knots is a hard impact; the open sea at 150 knots and 300 ft/min is water; a touchdown on 8R at 600 ft/min or less goes on; rolled south off 8R at 20, 50 and 80 knots is water, never a hard impact, at the first touch of the sea and never before the place is water', async () => {
  {
    const { flight, first } = await intoTheKoolau(false), at = flight.where();
    console.log(`  into the Koolau: ${first.point} first, ${first.knots.toFixed(0)} kt, closing at ${feet(first.closingFpm)} ft/min, ${feet(at.heightFt - at.aboveGroundFt)} ft up its face, ${((KANEOHE.north - at.north) / 1000).toFixed(1)} km south of Kaneohe Bay's runway: ${flight.ended?.reason}`);
    assert.ok(Math.abs(first.knots - 300) < 15 && !first.water);
    assert.equal(flight.ended?.reason, 'hard impact');
    flight.dispose();
  }
  {
    const { flight, first } = await letDown(SEA, { crashOverride: false });
    console.log(`  onto the open sea: ${first.point} first, ${first.knots.toFixed(0)} kt, closing at ${first.closingFpm.toFixed(0)} ft/min: ${flight.ended?.reason}`);
    assert.ok(Math.abs(first.knots - 150) <= 10 && Math.abs(first.closingFpm - 300) <= 100, 'at 150 knots and 300 ft/min');
    assert.ok(first.water && !first.hard);
    assert.equal(flight.ended?.reason, 'water');
    flight.dispose();
  }
  {
    const { flight, events, first } = await letDown({ north: 0, east: -6000, headingDeg: 90 }, { fpm: 400, fromFt: 600, groundFt: index.start.height / FT, crashOverride: false });
    const all = touches(events), at = flight.where();
    console.log(`  onto 8R, the reef runway: ${first.point} first, ${first.knots.toFixed(0)} kt; every touch: ${all.map((e) => `${e.point} ${e.closingFpm.toFixed(0)}`).join(', ')} ft/min; 5 s later ${feet(at.east / FT)} ft down the runway at ${(flight.value('velocities/vg-fps') / KT).toFixed(0)} kt: ${flight.ended ? flight.ended.reason : 'the flight goes on'}`);
    assert.ok(all.every((e) => e.closingFpm <= 600 && !e.water && !e.hard), 'at 600 ft/min or less, on dry runway');
    assert.ok(all.some((e) => e.wheel) && Math.abs(at.north) < 20, 'on its wheels, on the runway');
    assert.equal(flight.ended, null, 'the flight goes on');
    flight.dispose();
  }
  for (const knots of [20, 50, 80]) {
    const { flight, events, wet, steps, fast, touchedWet } = await offTheSouthEdge(knots, false), asWritten = wet.step === steps;
    console.log(`  south off 8R at ${knots} kt (${fast.toFixed(0)} at most): ${touches(events).filter((e) => !e.wheel).map((e) => e.point).join(', ') || 'nothing but wheels'} touched on the way; the sea ${feet(-wet.north)} m south of the centreline, reached at ${wet.kt.toFixed(0)} kt on step ${wet.step} with ${wet.touching ? 'a wheel on it' : `the wheels ${wet.wheelsUpFt.toFixed(1)} ft in the air off the bank`}; the flight ended on step ${steps}: ${flight.ended?.reason}, ${flight.ended?.point}`
      + (asWritten ? '' : `: ${steps - wet.step} step after reaching it, at the first touch of the sea`));
    assert.ok(fast < knots + 5 && wet.kt > knots - 5, `at ${knots} knots`);
    assert.ok(!touches(events).some((e) => e.hard), 'never a hard impact');
    assert.equal(flight.ended?.reason, 'water');
    assert.ok(steps >= wet.step, 'not before the place is water');
    // The plan's line, as written: "on the step the centre of gravity's nearest post is water". Met at 20 and 50
    // knots. Not met at 80, and on record as that (docs/milestones/4.md, "Results", pull request 3): the bank
    // falls away under the jet, its wheels are a foot in the air on that step, and the flight ends one step
    // (1/120 s) later, when the nosewheel touches the sea. The line was wrong: a rule that ends a flight on a
    // touch cannot end one in the air. The line added in its place, held at all three speeds: the flight ends
    // at the first touch on water, the very step of it, and never on a step before the place is water. The owner,
    // 6 December 2026: a non-issue; with the override off, touching water is a crash, and that is the rule.
    if (knots < 80) assert.ok(asWritten && wet.touching > 0, 'on the step the place is water');
    assert.equal(touchedWet, 0, 'no step touches water and goes on');
    assert.ok(steps - wet.step <= 0.5 / DT, 'within half a second of reaching the water');
    flight.dispose();
  }
});

test('"override on": the same hillside and the same sea end nothing, and every touch is still reported; on the sea the jet stays on its wheels and its brakes stop it, as on a runway', async () => {
  {
    const { flight, events, first } = await intoTheKoolau(true, 5);
    console.log(`  into the Koolau, override on: ${first.point} first at ${first.knots.toFixed(0)} kt, closing at ${feet(first.closingFpm)} ft/min, reported as ${first.hard ? 'a hard impact' : 'a scrape'}; ${touches(events).length} touches in the next 5 s; ${flight.ended ? `ended: ${flight.ended.reason}` : 'the flight goes on'}`);
    assert.ok(first.hard, 'the hit is reported as hard');
    assert.equal(flight.ended, null, 'and ends nothing');
    flight.dispose();
  }
  {
    const { flight, events, first } = await letDown(SEA, { crashOverride: true, secondsAfter: 120 });
    const all = touches(events), at = flight.where(), r = seen(flight);
    console.log(`  onto the open sea, override on: ${first.point} first at ${first.knots.toFixed(0)} kt, closing at ${first.closingFpm.toFixed(0)} ft/min, reported as water; ${all.length} touches; idle and brakes: standing still ${feet((at.east - SEA.east) / FT)} ft from where the let-down began, on ${r.touching.join(', ')}; ${flight.ended ? `ended: ${flight.ended.reason}` : 'the flight goes on'}`);
    assert.ok(first.water && all.every((e) => e.water), 'every touch is reported, as water');
    assert.equal(flight.ended, null, 'and ends nothing');
    assert.ok(flight.value('velocities/vg-fps') < 0.1 * KT, 'its brakes stop it');
    assert.deepEqual(r.touching.toSorted(), F4C.contacts.filter((name) => /wheel/.test(name)).toSorted(), 'standing on its three wheels and nothing else');
    assert.ok(all.every((e) => e.wheel), 'nothing but its wheels ever touched the sea');
    assert.ok(Math.abs(at.aboveGroundFt - F4C.standingFt) < 0.05 && Math.abs(at.heightFt - F4C.standingFt) < 0.05, 'at sea level, as it stands on a runway');
    flight.dispose();
  }
});

// ---- waiting for the ground ----

test('"the flight waits for its ground": with the tiles ahead held back, a flight toward them stops by the last post but one of its patch, runs no step outside it, and says it is waiting; when the tiles arrive it goes on from the very state it stopped in', async () => {
  let held = false, open = null;
  const gate = () => new Promise((resolve) => { open = resolve; });
  let waitFor = null;
  const near = hawaii({ reach: 700 }, async (...args) => { if (held) await waitFor; return read(...args); });
  const at = runwayStart(index.runways.find((way) => way.airport === 'PHNL' && way.ends[0].ident === '08R'));
  await near.near(at.north, at.east);
  const flight = Flight.start(module, F4C, { at, terrain: near }), side = index.tile * index.post;
  held = true; waitFor = gate();
  flight.fly({ brake: false, throttle: 1 });
  let steps = 0, asked = null;
  while (!flight.waiting && steps < 120 / DT) {
    assert.equal(flight.step(1), 0);
    steps += flight.stepsRun;
    const here = flight.where();
    asked = near.near(here.north, here.east);   // asked for, and not given
  }
  assert.ok(flight.waiting, 'it says it is waiting');
  const here = flight.where(), inside = postsInside(flight.patch, here.north, here.east), state = Float64Array.from(flight.state), patch = flight.patch;
  console.log(`  rolled ${feet(here.east / FT)} ft down 8R to ${(flight.value('velocities/vg-fps') / KT).toFixed(0)} kt and stopped to wait ${inside.toFixed(2)} posts inside its patch, ${(side - here.east).toFixed(0)} m short of the tile that was held back; ${flight.stepsOutside} steps outside the patch`);
  assert.ok(inside >= 0 && inside < 1, `it stopped by the last post but one (${inside} posts inside)`);
  assert.ok(here.east < side && patch.first + (patch.column0 + patch.posts - 1) * index.post < side, 'on the ground it had, short of the tile held back');
  assert.equal(flight.stepsOutside, 0, 'no step outside its patch');
  // Asked for ten more seconds, it runs no step: no time passes for it.
  assert.equal(flight.step(Math.round(10 / DT)), 0);
  assert.equal(flight.stepsRun, 0);
  assert.deepEqual(Float64Array.from(flight.state), state);
  open();   // the tiles arrive
  await asked;
  assert.equal(flight.step(0), 0);
  assert.deepEqual(Float64Array.from(flight.state), state, 'the very state it stopped in');
  assert.equal(flight.step(1), 0);
  assert.ok(flight.stepsRun === 1 && !flight.waiting && flight.patch !== patch, 'it goes on, on a new patch');
  assert.ok(Math.abs(flight.state[0] - state[0] - DT) < 1e-9, 'one step on from where it stopped');
  assert.equal(flight.step(599), 0);
  assert.ok(flight.stepsRun === 599 && flight.where().east > side, 'and across onto the tile that arrived');
  assert.equal(flight.stepsOutside, 0);
  assert.ok(near.mostHeld <= 64);
  flight.dispose();
});

test('"the source never holds more than 64 tiles decoded", on any flight above', () => {
  console.log(`  ${source.decodes} tiles decoded over the flights above, never more than ${source.mostHeld} held (${(source.mostHeld * index.tile * index.tile * 3 / 1e6).toFixed(1)} MB)`);
  assert.ok(source.mostHeld <= 64 && source.held <= 64);
});
