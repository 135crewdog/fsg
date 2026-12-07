// Which of FSG's copies of Wings have fallen behind Wings' main. New in FSG, milestone 4.5, pull request 4
// (issue #30): the first step of CLAUDE.md's "Before copying anything from Wings".
//
//   node tools/wings-drift.mjs --wings <a clone of 135crewdog/wings>
//
// It fetches Wings' main into the clone it is given (as tools/from-fdm.mjs takes it), reads provenance.json,
// and for every file and folder copied from Wings lists the commits of Wings' main that changed its source
// since the commit on record (the file's own, or Wings' pin in "sources" if it names none). It changes
// nothing. Not run in GitHub: it needs the network. tests/wings-drift.test.js checks it on a throwaway repo.
//
//   --ref <commit>      compare with this commit of the clone instead of fetching main
//   --record <file>     read this record instead of FSG's provenance.json
//
// The method is Git's own: `git log <pin>..<main> -- <path>` lists exactly the commits on main, not in the
// pin, that touched the path (git-log(1), "Commit Limiting").
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const git = (repo, args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', maxBuffer: 1 << 26 }).trim();

/** Every copy from Wings in a provenance record: where it lives here, its path in Wings and its commit. */
export function wingsCopies(record) {
  const pin = record.sources.wings.commit;
  const copies = [];
  for (const [kind, items] of [['file', record.files], ['folder', record.trees]]) {
    for (const [to, item] of Object.entries(items ?? {})) {
      if (!item.from.startsWith('wings:')) continue;
      copies.push({ kind, to, from: item.from.slice('wings:'.length), commit: item.commit ?? pin });
    }
  }
  return copies;
}

/** For each copy, the commits between its commit and `ref` that changed its source, oldest first; and whether the source is gone. */
export function drift(wings, record, ref) {
  return wingsCopies(record).map((copy) => {
    const commits = git(wings, ['log', '--reverse', '--format=%h %s', `${copy.commit}..${ref}`, '--', copy.from]);
    let gone = false;
    try { git(wings, ['cat-file', '-e', `${ref}:${copy.from}`]); } catch { gone = true; }
    return { ...copy, commits: commits ? commits.split('\n') : [], gone };
  });
}

/** The report, in words: what is behind, then one line saying how many are current. */
export function report(results, ref) {
  const behind = results.filter((r) => r.commits.length || r.gone);
  const lines = [];
  for (const r of behind) {
    lines.push(`${r.to}${r.kind === 'folder' ? '/' : ''}  (from wings:${r.from}, on record at ${r.commit.slice(0, 7)})${r.gone ? '  gone from Wings at this commit' : ''}`);
    for (const c of r.commits) lines.push(`    ${c}`);
  }
  lines.push(`${behind.length ? `${behind.length} behind` : 'nothing behind'}: ${results.length} copies from Wings checked against ${ref}.`);
  return lines.join('\n');
}

function main() {
  const args = process.argv.slice(2);
  const arg = (name) => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1]; };
  const wings = arg('--wings');
  if (!wings) throw new Error('give --wings <path to a clone of 135crewdog/wings>');
  const record = JSON.parse(readFileSync(arg('--record') ?? join(ROOT, 'provenance.json'), 'utf8'));
  let ref = arg('--ref');
  if (!ref) {
    git(wings, ['fetch', 'https://github.com/135crewdog/wings.git', 'main']);
    ref = git(wings, ['rev-parse', 'FETCH_HEAD']);
  }
  ref = git(wings, ['rev-parse', '--short', `${ref}^{commit}`]);
  console.log(report(drift(wings, record, ref), `Wings ${arg('--ref') ? ref : `main (${ref})`}`));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
