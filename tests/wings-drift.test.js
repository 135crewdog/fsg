// tools/wings-drift.mjs, without the network: in a throwaway git repo with two commits, a record pinned at
// the first lists the second for the file it changed, and nothing for the file it did not (milestone 4.5,
// pull request 4). Its run against Wings itself is in that pull request.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { drift, report } from '../tools/wings-drift.mjs';

test('a record pinned at the first commit lists the second for the file it changed, and nothing for the other', () => {
  const repo = mkdtempSync(join(tmpdir(), 'fsg-drift-'));
  try {
    const git = (...args) => execFileSync('git', ['-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { encoding: 'utf8' }).trim();
    git('init', '-q');
    mkdirSync(join(repo, 'src'));
    writeFileSync(join(repo, 'src/hud.js'), 'one\n');
    writeFileSync(join(repo, 'src/map.js'), 'one\n');
    git('add', '-A');
    git('commit', '-q', '-m', 'first');
    const first = git('rev-parse', 'HEAD');
    writeFileSync(join(repo, 'src/hud.js'), 'two\n');
    git('commit', '-q', '-am', 'the HUD changes');
    const second = git('rev-parse', '--short', 'HEAD');

    const record = {
      sources: { wings: { repo: '135crewdog/wings', branch: 'main', commit: first } },
      files: {
        'src/hud.js': { from: 'wings:src/hud.js', how: 'adapted' },                    // on the sources' pin
        'src/map.js': { from: 'wings:src/map.js', how: 'adapted', commit: first },     // a commit of its own
        'jsbsim/pins.env': { from: 'FDM:pins.env', how: 'byte for byte' },            // not Wings': not checked
      },
      trees: { src: { from: 'wings:src', how: 'byte for byte' } },
    };
    const results = drift(repo, record, 'HEAD');
    const by = Object.fromEntries(results.map((r) => [r.to, r]));
    assert.deepEqual(Object.keys(by), ['src/hud.js', 'src/map.js', 'src']);
    assert.deepEqual(by['src/hud.js'].commits, [`${second} the HUD changes`]);
    assert.deepEqual(by['src/map.js'].commits, []);
    assert.deepEqual(by.src.commits, [`${second} the HUD changes`], 'a folder is behind when anything in it changed');
    assert.ok(results.every((r) => !r.gone));
    const words = report(results, 'HEAD');
    assert.match(words, /^src\/hud\.js .*\n {4}\w+ the HUD changes\n/);
    assert.doesNotMatch(words, /src\/map\.js/);
    assert.match(words, /2 behind: 3 copies from Wings checked/);

    // Brought up to the second commit, nothing is behind.
    record.sources.wings.commit = second;
    assert.match(report(drift(repo, record, 'HEAD'), 'HEAD'), /^nothing behind: 3 copies/);

    // A source that has left Wings says so.
    git('rm', '-q', 'src/map.js');
    git('commit', '-q', '-m', 'the map goes');
    const gone = drift(repo, record, 'HEAD').find((r) => r.to === 'src/map.js');
    assert.equal(gone.gone, true);
    assert.equal(gone.commits.length, 1);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});
