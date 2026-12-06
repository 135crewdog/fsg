// Hawaii's tiles (terrain/hawaii/, made by terrain/make-hawaii.py, copied from Wings byte for byte).
// The first line is Wings' own, from 135crewdog/wings, tests/hawaii.test.js, commit 6d689b7: every sheet
// the index names is on disk, the size and checksum the index gives it. Milestone 4's later pull requests
// add the lines that read the ground from them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('../terrain/hawaii/', import.meta.url));
const index = JSON.parse(readFileSync(dir + 'index.json', 'utf8'));

test('every sheet the index names is there, the bytes it says', () => {
  let bytes = 0;
  for (const [name, s] of Object.entries(index.sheets)) {
    const data = readFileSync(dir + name);
    assert.equal(data.length, s.bytes, `${name} is ${s.bytes} bytes`);
    assert.equal(createHash('sha256').update(data).digest('hex').slice(0, 16), s.sha256, `${name} is the one the index means`);
    bytes += data.length;
  }
  assert.equal(bytes, index.bytes);
  assert.equal(bytes, 172_790_156, 'the sheets as Wings made them at 0.0.62 (docs/milestones/4.md, pull request 2)');
  const json = statSync(dir + 'index.json').size;
  console.log(`  ${Object.keys(index.sheets).length} sheets, ${index.tiles.length} tiles over ${index.levels} levels: ${(bytes / 1e6).toFixed(1)} MB to download, and the index ${(json / 1e3).toFixed(0)} KB`);
});
