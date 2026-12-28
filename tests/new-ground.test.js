// How new ground goes into the picture in flight (src/render/terrain.js; issue #180): milestone 8.5, pull request 3
// (docs/milestones/8.5.md, "The fix"). The terrain's own code, run with a made-up graphics chip that writes down
// every picture put on it. Its "done" lines were written in the plan before it was built; each test is named for its line.
//
// How each line is read:
//   "each tile taking 3 frames to unpack"   the pictures asked for in one frame are there three frames later.
//   "on the chip"   a call of texSubImage3D: one picture, a tile's height or its photograph. The sea's plain bytes
//                   count as pictures too.
//   "being unpacked"   asked of Hawaii's store and not there yet.
//   "the finest tiles held"   what level 0 says it holds whole (its `held`, which the shader reads).
//   "Mach 2 diagonally across Oahu"   680 m/s to the north-east, from 20 km south-west of 8R.
//   "as many frames as on 0.0.72"   counted there with this same chip: the number is written beside the test.
// The rates it had before, and what a phone makes of it, are the owner's phone's to say: nothing here times a frame.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { index } from './tiles.js';
import { three } from './three.js';

const THREE = await three();
const { createTerrain } = await import('../src/render/terrain.js');
const WINDOW = 4, UNPACKING = 3, KT = 1852 / 3600;
const has = new Set(index.tiles.map(([l, i, j]) => `${l}/${i}/${j}`));
const mod = (a, n) => ((a % n) + n) % n;

/** Hawaii drawn on a made-up chip. frame(north, east) draws one from there, 300 m up, and says what it did. */
function picture() {
  let now = 0, frame = { put: 0 }, bound = null, unpacking = 0, most = 0;
  const due = [], layers = new Map();   // a texture's places, "layer/x/y", to the picture last put there
  const gl = new Proxy({ texSubImage3D(target, level, x, y, layer, width, height, depth, format, type, source) {
    frame.put++;
    assert.ok(!source.closed, 'a picture is put on the chip before it is let go');
    if (!layers.has(bound)) layers.set(bound, new Map());
    layers.get(bound).set(`${layer}/${x}/${y}`, source.name ?? 'sea');
  } }, { get: (held, name) => held[name] ?? name });
  const chip = new Map();
  const renderer = {
    getContext: () => gl, domElement: { addEventListener() {} },
    properties: { get(texture) { if (!chip.has(texture)) chip.set(texture, { __webglTexture: texture }); return chip.get(texture); } },
    state: { bindTexture(target, texture) { bound = texture; }, pixelStorei() {} },
  };
  const bitmap = (name) => ({ name, closed: false, close() { this.closed = true; } });
  const hawaii = {
    index, has: (l, i, j) => has.has(`${l}/${i}/${j}`), heightAt: () => 0,
    pictures(l, i, j) {
      most = Math.max(most, ++unpacking);
      return new Promise((resolve) => due.push({ at: now + UNPACKING, resolve() { unpacking--; resolve({ height: bitmap(`height ${l}/${i}/${j}`), colour: bitmap(`colour ${l}/${i}/${j}`) }); } }));
    },
  };
  const scene = new THREE.Scene();
  const terrain = createTerrain(scene, renderer, hawaii, new THREE.Vector3(0, 1, 0), new THREE.Fog(0xffffff, 16000, 80000));
  const { held, heights, colours } = scene.children[0].material.uniforms;
  const camera = new THREE.PerspectiveCamera(55, 2.16, 0.5, 80000);
  return {
    terrain, held: held.value,
    async frame(north, east) {
      now++;
      while (due.length && due[0].at <= now) due.shift().resolve();
      await null; await null;   // the pictures' own promises
      frame = { put: 0 }; most = unpacking;
      camera.position.set(east, 300, -north);
      terrain.follow(camera);
      return { put: frame.put, unpacking: most };
    },
    /** Every place of every level against the tile its window says is there: how many were looked at. */
    check(north, east) {
      let looked = 0;
      for (let l = 0; l < index.levels; l++) {
        const span = index.tile * index.post * 2 ** l, i0 = Math.round(north / span) - WINDOW / 2, j0 = Math.round(east / span) - WINDOW / 2;
        assert.deepEqual(held.value[l].toArray().map((v) => v + 0), [j0 * span, -(i0 + WINDOW) * span, (j0 + WINDOW) * span, -i0 * span].map((v) => v + 0), `level ${l} holds its whole window`);
        for (let i = i0; i < i0 + WINDOW; i++) for (let j = j0; j < j0 + WINDOW; j++) {
          const at = `${l}/${mod(j, WINDOW) * index.tile}/${mod(-(i + 1), WINDOW) * index.tile}`, tile = `${l}/${i}/${j}`;
          assert.equal(layers.get(heights.value).get(at), has.has(tile) ? `height ${tile}` : 'sea', `the height at ${at}`);
          assert.equal(layers.get(colours.value).get(at), has.has(tile) ? `colour ${tile}` : 'sea', `the photograph at ${at}`);
          looked++;
        }
      }
      return looked;
    },
  };
}
const settle = async (drawn, north, east) => { let frames = 0; do { await drawn.frame(north, east); frames++; } while (!drawn.terrain.settled && frames < 1000); return frames; };

const RUNS = [
  { name: "the card's low run, 400 knots east off 8R", from: [0, 0], speed: 400 * KT, headingDeg: 83, seconds: 90 },
  { name: 'the same at 190 knots', from: [0, 0], speed: 190 * KT, headingDeg: 83, seconds: 90 },
  { name: 'Mach 2 diagonally across Oahu', from: [-20000, -20000], speed: 680, headingDeg: 45, seconds: 90 },
];
for (const { name, from, speed, headingDeg, seconds } of RUNS) {
  test(`${name}: "no frame puts more than one picture on the chip and never is more than one tile being unpacked", "the finest tiles held reach at least 3.4 km ahead", "every level's window is whole again within 1.5 s of any crossing", and at the end every place holds its tile`, async () => {
    const drawn = picture(), way = (headingDeg * Math.PI) / 180;
    await settle(drawn, ...from);
    let put = 0, unpacking = 0, pictures = 0, waiting = 0, longest = 0, ahead = Infinity, north, east;
    for (let f = 1; f <= seconds * 60; f++) {
      north = from[0] + (speed * Math.cos(way) * f) / 60; east = from[1] + (speed * Math.sin(way) * f) / 60;
      const did = await drawn.frame(north, east);
      put = Math.max(put, did.put); unpacking = Math.max(unpacking, did.unpacking); pictures += did.put;
      waiting = drawn.terrain.settled ? 0 : waiting + 1; longest = Math.max(longest, waiting);
      const [west, top, right, bottom] = drawn.held[0].toArray();
      ahead = Math.min(ahead, east - west, right - east, north + bottom, -top - north);
    }
    await settle(drawn, north, east);
    console.log(`  ${name}: ${pictures} pictures in ${seconds} s, at most ${put} in a frame and ${unpacking} tile(s) being unpacked; the ground whole again after ${(longest / 60).toFixed(2)} s at the most; the finest tiles held never less than ${(ahead / 1000).toFixed(2)} km off; ${drawn.check(north, east)} places looked at`);
    assert.ok(pictures > 0, 'the run crossed into new ground');
    assert.ok(put <= 1, 'one picture a frame');
    assert.ok(unpacking <= 1, 'one tile at a time');
    assert.ok(longest <= 90, 'whole again within 1.5 s');
    assert.ok(ahead >= 3400, 'the finest tiles held reach 3.4 km');
  });
}

test('"The first ground, and a new flight 100 km away, fill in as many frames as on 0.0.72"', async () => {
  const drawn = picture(), first = await settle(drawn, 0, 0), away = await settle(drawn, -60000, 80000);
  console.log(`  the first ground in ${first} frames, a new flight 100 km away in ${away}`);
  drawn.check(-60000, 80000);
  assert.deepEqual([first, away], [22, 14]);   // 0.0.72's, on this chip
});
