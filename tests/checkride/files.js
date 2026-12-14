// An aircraft's files, for the tests: where they are on disk, and a WebAssembly module holding them. New in
// FSG, milestone 3 (docs/milestones/3.md, pull request 3), when the first aircraft from outside JSBSim's data
// arrived. An aircraft whose settings say `own: true` (the F-4C) has its files in the repo's aircraft/
// folder, their paths from the repo's root; any other has them in jsbsim/jsbsim-data/. Either way a file goes
// into the module under /data at the same path, where JSBSim's usual layout finds it. The app does the same
// from the page (src/fdm.js, homeOf); native JSBSim is told where to look (tests/checkride/tape.js).
import { cpSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadVariant } from '../../jsbsim/tests/lib/node.js';
import { TMP_DIR } from '../../jsbsim/tests/lib/scenario.js';

/** The repo's root on disk. */
export const REPO = fileURLToPath(new URL('../../', import.meta.url));

/**
 * The folder an aircraft's file paths start from, on disk. Since version 0.0.28 an aircraft of FSG's own may say
 * it lives elsewhere in the repo (`home`, from the repo's root): the NASA F-4C, set aside in archive/f4c-nasa/.
 */
export const homeOf = (aircraft) => (aircraft.own ? join(REPO, aircraft.home ?? '') : join(REPO, 'jsbsim', 'jsbsim-data'));

/** One of an aircraft's files. */
export const bytesOf = (aircraft, file) => readFileSync(join(homeOf(aircraft), file));

/**
 * A simple airplane's flap settings as its own file has them (aircraft/simple/aero.xml, "The flap settings";
 * milestone 6, pull request 3): from its one function, simple/trim-speed-flaps-kt, for each setting from up to
 * fully down where the flaps are there (`at`), the name of its trim speed there (`name`) and the knots the file
 * declares for it (`knots`). `text` is the airplane's file.
 */
export function flapSettingsOf(text) {
  const made = [...text.matchAll(/<function name="simple\/trim-speed-flaps-kt" type="post">\s*<interpolate1d>\s*<property> fcs\/flap-pos-norm <\/property>([^]*?)<\/interpolate1d>\s*<\/function>/g)];
  if (made.length !== 1) throw new Error(`the file has simple/trim-speed-flaps-kt ${made.length} times, as JSBSim's interpolate1d on the flaps' position`);
  const pairs = [...made[0][1].matchAll(/<value> (\S+) <\/value>\s*<property> (\S+) <\/property>/g)];
  if (made[0][1].replace(/<value> \S+ <\/value>\s*<property> \S+ <\/property>/g, '').trim() !== '') throw new Error('the function is not all pairs of a flap position and a trim speed\'s name');
  return pairs.map(([, at, name]) => {
    const declared = [...text.matchAll(new RegExp(`<property value="([^"]+)"> ${name} </property>`, 'g'))];
    if (declared.length !== 1) throw new Error(`the file declares ${name} ${declared.length} times`);
    return { at: Number(at), name, knots: Number(declared[0][1]) };
  });
}

/** Puts an aircraft's files (all of them, or the ones given) into a module, under /data. */
export function mount(module, aircraft, files = aircraft.files) {
  for (const file of files) module.writeFile(`/data/${file}`, bytesOf(aircraft, file));
  return module;
}

/** A fresh module of one build holding an aircraft's files (all of them, or the ones given) and nothing else. */
export const moduleWith = async (aircraft, variant, files = aircraft.files) => mount(await loadVariant(variant), aircraft, files);

/**
 * A folder on disk holding an aircraft's files (all of them, or the ones given) and nothing else, laid out as
 * JSBSim's root: for native JSBSim, to show which files it needs. Under jsbsim/build/, which is not committed.
 */
export function rootWith(aircraft, name, files = aircraft.files) {
  const root = join(TMP_DIR, 'roots', name);
  rmSync(root, { recursive: true, force: true });
  for (const file of files) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    cpSync(join(homeOf(aircraft), file), join(root, file));
  }
  return root;
}
