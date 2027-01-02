// The app's own bookkeeping. After 135crewdog/wings, tests/app.test.js,
// commit 557a8d0 (itself after Rage's): the version is the same in all three
// places, and the service worker's file list matches the app, so an update
// never leaves a phone on old files or a new file uncached.
// Added for FSG: the iPhone platform rules in CLAUDE.md that a test can read
// straight from the source (the shared origin's prefixes, relative paths,
// no skipWaiting on its own, full screen).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { APP_VERSION } from '../src/version.js';
import { BUILDS, homeOf } from '../src/fdm.js';
import { AIRCRAFT } from '../src/sim/flight-run.js';
import { BY_MODEL, LIST } from '../src/sim/aircraft/list.js';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { P51D } from '../src/sim/aircraft/p51d.js';
import { B26B } from '../src/sim/aircraft/b26b.js';
import { KC135R } from '../src/sim/aircraft/kc135r.js';
import { INDEX, STORE } from '../src/sim/hawaii.js';
import { KINDS, RANDOM_START } from '../src/sim/starts.js';
import { cardOf } from '../src/ui/airplane.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (file) => readFileSync(join(root, file), 'utf8');
const sw = read('sw.js');
const html = read('index.html');
const manifest = JSON.parse(read('manifest.webmanifest'));

// Source with its comments taken out, so a rule's name in a comment doesn't count as code.
const code = (source) => source.replace(/\/\*[^]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');

// Every file the app loads: src/main.js and whatever it imports, followed to
// the end. A name that is not a path ("three") is looked up in index.html's
// import map, as the browser does (after Wings' tests/app.test.js).
const importMap = JSON.parse(html.match(/<script type="importmap">([^]*?)<\/script>/)[1]).imports;
function resolve(specifier, from) {
  if (specifier.startsWith('.')) return './' + posix.normalize(posix.join(posix.dirname(from), specifier));
  const prefix = Object.keys(importMap).filter((key) => (key.endsWith('/') ? specifier.startsWith(key) : specifier === key)).sort((a, b) => b.length - a.length)[0];
  if (prefix === undefined) throw new Error(`${from} imports ${specifier}, which is neither a relative path nor in the import map`);
  return './' + posix.normalize(importMap[prefix] + specifier.slice(prefix.length));
}
function filesLoaded(entry) {
  const seen = new Set();
  const visit = (file) => {
    if (seen.has(file)) return;
    seen.add(file);
    const source = read(file);
    // import ... from '...', export ... from '...', import '...', import('...'), and the Worker's own file
    const imports = [/^\s*(?:import|export)\b[^'";]*?\bfrom\s*['"]([^'"\n]+)['"]/gm, /^\s*import\s*['"]([^'"\n]+)['"]/gm, /\bimport\(\s*['"]([^'"\n]+)['"]\s*\)/g,
      /\bnew Worker\(\s*new URL\(\s*['"]([^'"\n]+)['"]/g];
    for (const pattern of imports) for (const m of source.matchAll(pattern)) visit(resolve(m[1], file));
  };
  visit(entry);
  return [...seen];
}
// Every .js file under src/, for the rules that hold for all the app's code.
function sources(dir = 'src') {
  return readdirSync(join(root, dir)).flatMap((name) => {
    const file = `${dir}/${name}`;
    if (statSync(join(root, file)).isDirectory()) return sources(file);
    return file.endsWith('.js') ? [file] : [];
  });
}
const listed = [...sw.matchAll(/['"](\.\/[^'"]*)['"]/g)].map((m) => m[1]);
// What the app fetches that is not code it imports: JSBSim's two builds, and each airplane's files and its model.
// src/fdm.js names them relative to src/. FSG's own airplane, the F-4C, has its files in aircraft/; an airplane of
// JSBSim's would have them in JSBSim's data (src/fdm.js, homeOf). Since milestone 3 re-planned, pull request 2, the airplanes are the picker's
// list (src/sim/aircraft/list.js): the page flies one of it (src/main.js), and the Worker's list of what it can
// fly (src/sim/flight-run.js) is the same one.
const fromSrc = (path) => './' + posix.normalize(posix.join('src', path));
const flown = LIST.map(({ aircraft }) => aircraft);
const assets = Object.values(BUILDS).flatMap((build) => [build.module, build.wasm]).map(fromSrc)
  .concat(flown.flatMap((aircraft) => aircraft.files.map((file) => fromSrc(homeOf(aircraft) + file))))
  .concat(flown.map((aircraft) => aircraft.glb))   // and the airplane's model, which the page finds from its own address
  .concat([INDEX]);   // and Hawaii's index (milestone 4, pull request 5), which the page and the Worker find from the app's folder

// ---- Wings' tests ----

test('the version is the same in src/version.js, sw.js and CHANGELOG.md', () => {
  const inSw = sw.match(/const VERSION = '([^']+)'/);
  assert.ok(inSw, 'VERSION in sw.js');
  assert.equal(inSw[1], APP_VERSION, 'VERSION in sw.js equals APP_VERSION');
  const newest = read('CHANGELOG.md').match(/^## (\S+)/m);
  assert.ok(newest, 'a version heading in CHANGELOG.md');
  assert.equal(newest[1], APP_VERSION, 'the newest CHANGELOG.md entry equals APP_VERSION');
  console.log(`  version ${APP_VERSION}`);
});

test('sw.js caches every file the app loads, and lists only files that exist', () => {
  const files = listed.filter((f) => f !== './');
  assert.ok(listed.includes('./'), 'the app\'s own address is cached');
  assert.deepEqual(files.filter((f) => !existsSync(join(root, f))), [], 'listed but not on disk');
  const modules = filesLoaded('./src/main.js');
  assert.deepEqual(modules.filter((m) => !files.includes(m)), [], 'loaded by the app but not in sw.js');
  assert.ok(modules.includes('./src/sim/worker.js'), 'the Worker\'s own file and what it imports are followed');
  assert.deepEqual(assets.filter((a) => !files.includes(a)), [], 'fetched by the app but not in sw.js');
  // What index.html and the manifest name: the stylesheet, the icons, the manifest itself.
  const named = [...html.matchAll(/\b(?:href|src)="([^"]+)"/g)].map((m) => m[1]).concat(manifest.icons.map((icon) => icon.src));
  assert.deepEqual(named.filter((f) => !files.includes(f)), [], 'named by index.html or the manifest but not in sw.js');
  assert.equal(new Set(files).size, files.length, 'no file listed twice');
  console.log(`  ${files.length} files cached: ${modules.length} loaded by the app's code, ${assets.length} JSBSim files and models`);
});

test('the app flies the airplane picked from the one list, and the Worker\'s list is that list', () => {
  // Milestone 3 re-planned, pull request 2: the Airplane picker (since 0.0.66 the menu's Airplane tab). The page's airplane is the saved
  // choice (fsg.aircraft) from the one list, and its picker is filled from that list; the Worker's list is that
  // list. (From milestone 3's pull request 8 until then the app flew the F-4C alone: "const AIRCRAFT = F4C".)
  const main = code(read('src/main.js'));
  assert.match(main, /^import \{ LIST, RANDOM, aircraftOf, nameOf \} from '\.\/sim\/aircraft\/list\.js';$/m, 'the page takes its airplanes from the list');
  assert.deepEqual([...main.matchAll(/from '\.\/sim\/aircraft\/([^']+)'/g)].map((m) => m[1]), ['list.js'], 'and from nowhere else');
  assert.match(main, /const AIRCRAFT_KEY = 'fsg\.aircraft';\nconst FLOWN_KEY = 'fsg\.aircraftFlown';/);
  assert.match(main, /try \{ choice = localStorage\.getItem\(AIRCRAFT_KEY\); flown = localStorage\.getItem\(FLOWN_KEY\); \} catch/);
  // Since 0.0.61 (milestone 6.5, pull request 2; #139): Random draws one of the list (src/sim/aircraft/list.js, aircraftOf), never the one flown before.
  // Since 0.0.67 (milestone 7.1, pull request 3) at each New flight, and a pick reloads nothing: only an update does.
  assert.match(main, /let aircraft = aircraftOf\(choice, flown\);/, 'parked at launch: the saved choice, the one Random draws, or the F-4C');
  assert.match(main, /await newFlight\(first \? aircraft : aircraftOf\(choice, flown\), nextStart\(\), kind\);/, 'and at each New flight the choice as it is then');
  assert.match(main, /flown = aircraft\.model;\s*try \{ localStorage\.setItem\(FLOWN_KEY, flown\); localStorage\.setItem\(START_FLOWN_KEY, kindFlown\); \} catch/, 'what is flown is kept, for the next draw');
  assert.deepEqual([...main.matchAll(/.*location\.reload\(\).*/g)].map((m) => m[0].includes('updateAccepted')), [true], 'the page is reloaded for an update alone');
  // Since 0.0.68 (milestone 7.1, pull request 4) the tab shows one at a time, and its arrows go round the list and Random (tests/airplane-tab.test.js).
  assert.match(main, /choice = stepFrom\(choice, by\);/, 'the Airplane tab\'s arrows go round the list, and Random last');
  assert.match(code(read('src/sim/flight-run.js')), /^import \{ BY_MODEL \} from "\.\/aircraft\/list\.js";$/m);
  assert.equal(AIRCRAFT, BY_MODEL, 'the Worker\'s list is the list');
  assert.deepEqual(Object.keys(AIRCRAFT), LIST.map(({ aircraft }) => aircraft.model));
  // Pull request 4 (docs/milestones/3-replan.md) put the simple F-4C first: ['f4c-simple', 'f4c', 'c172p'] (it was
  // ['f4c', 'c172p']). Version 0.0.28, the owner's decision of 28 November 2026: the F-4C alone, by its plain name.
  // Version 0.0.52 (milestone 5, pull request 7): the F-4C and the P-51D. Version 0.0.56 (milestone 6, pull request 6): and the KC-135R.
  // Version 0.0.65 (milestone 7, pull request 5): and the B-26B.
  // Version 0.0.69 (milestone 8, pull request 6): and the F-35A.
  // Version 0.0.81: oldest to youngest.
  assert.deepEqual(Object.keys(AIRCRAFT), ['b26b', 'p51d', 'f4c', 'kc135r', 'f35a']);
  assert.equal(AIRCRAFT.f4c, F4C);
  assert.equal(AIRCRAFT.p51d, P51D);
  assert.equal(AIRCRAFT.kc135r, KC135R);
  assert.equal(AIRCRAFT.b26b, B26B);
  assert.equal(F4C.glb, './models/f4c.glb', 'the F-4C wears the owner\'s model');
  assert.equal(P51D.glb, './models/p51d.glb', 'the P-51D wears the owner\'s model (since 0.0.85; FlightGear\'s, converted, to 0.0.84)');
  assert.equal(KC135R.glb, './models/kc135r.glb', 'the KC-135R wears the owner\'s model');
  assert.equal(B26B.glb, './models/b26b.glb', 'the B-26B wears the owner\'s model');
  // Its own file and engine, and both shared files: with the shared physics missing JSBSim does not fail the load cleanly, it dies (tests/f4c.test.js).
  assert.deepEqual(F4C.files.map((file) => fromSrc(homeOf(F4C) + file)),
    ['./aircraft/f4c/f4c.xml', './aircraft/f4c/Engines/J79.xml', './aircraft/f4c/Engines/direct.xml', './aircraft/simple/aero.xml', './aircraft/simple/controls.xml']);
  assert.deepEqual(P51D.files.map((file) => fromSrc(homeOf(P51D) + file)),
    ['./aircraft/p51d/p51d.xml', './aircraft/p51d/Engines/Merlin.xml', './aircraft/p51d/Engines/direct.xml', './aircraft/simple/aero.xml', './aircraft/simple/controls.xml']);
  assert.deepEqual(KC135R.files.map((file) => fromSrc(homeOf(KC135R) + file)),
    ['./aircraft/kc135r/kc135r.xml', './aircraft/kc135r/Engines/F108.xml', './aircraft/kc135r/Engines/direct.xml', './aircraft/simple/aero.xml', './aircraft/simple/controls.xml']);
  assert.deepEqual(B26B.files.map((file) => fromSrc(homeOf(B26B) + file)),
    ['./aircraft/b26b/b26b.xml', './aircraft/b26b/Engines/R2800.xml', './aircraft/b26b/Engines/direct.xml', './aircraft/simple/aero.xml', './aircraft/simple/controls.xml']);
});

test('sw.js lists exactly what the app loads: every airplane in the list, its files and model, and nothing it does not load', () => {
  // Since milestone 3's pull request 8 this holds for every file listed, not only the code and JSBSim: the
  // airplanes' own folder and the models too. What the page and the manifest name are loaded by the browser.
  // Since milestone 3 re-planned, pull request 2, that is every airplane in the picker's list (the F-4C alone
  // before it, when nothing of the Cessna was downloaded; and since version 0.0.28 the F-4C alone again: nothing of
  // JSBSim's C172 or of the NASA F-4C is downloaded).
  const named = [...html.matchAll(/\b(?:href|src)="([^"]+)"/g)].map((m) => m[1]).concat(manifest.icons.map((icon) => icon.src));
  const loaded = filesLoaded('./src/main.js').concat(assets, named, ['./', './index.html']);
  assert.deepEqual(listed.filter((f) => !loaded.includes(f)), [], 'cached but never loaded');
  const airplanes = LIST.flatMap(({ aircraft }) => aircraft.files.map((file) => fromSrc(homeOf(aircraft) + file)).concat([aircraft.glb]));
  // (Each once: from pull request 4 to version 0.0.27 two airplanes in the list, the two F-4Cs, wore one model.)
  assert.deepEqual(listed.filter((f) => /^\.\/(aircraft|models|jsbsim\/jsbsim-data)\//.test(f)).sort(), [...new Set(airplanes)].sort(), 'the airplanes\' files and models in sw.js are exactly the list\'s');
  assert.ok(LIST.every(({ aircraft }) => listed.includes(`./src/sim/aircraft/${aircraft.model}.js`)), 'and each airplane\'s settings are cached');
  const bytes = listed.filter((f) => f !== './').reduce((sum, f) => sum + statSync(join(root, f)).size, 0);
  console.log(`  the app's download: ${listed.length - 1} files, ${bytes.toLocaleString('en-US')} bytes`);
});

test('each JSBSim build is an Emscripten file with its .wasm beside it, and both are cached', () => {
  for (const [key, build] of Object.entries(BUILDS)) {
    assert.equal(build.wasm, build.module.replace(/\.mjs$/, '.wasm'), `${key}: the .wasm has the .mjs's name`);
    // The Emscripten file fetches the .wasm itself, by this name, from its own folder.
    const name = posix.basename(build.wasm);
    assert.ok(read(fromSrc(build.module)).includes(`new URL("${name}",import.meta.url)`), `${key}: the .mjs loads ${name} from beside itself`);
    for (const file of [build.module, build.wasm]) assert.ok(listed.includes(fromSrc(file)), `${fromSrc(file)} is in sw.js`);
  }
  assert.deepEqual(Object.keys(BUILDS), ['weh', 'jseh'], 'the fast build and the fallback');
});

test('the credits name the JSBSim that is pinned (in Settings), and Hawaii\'s photographs (on the map); no airplane\'s card has a credit, and models/CREDITS.md says whose each model is', () => {
  const tag = read('jsbsim/pins.env').match(/^JSBSIM_TAG=v(.+)$/m)[1];
  // The credits are the small print at the pause screen's foot (they left its menu so the menu fits a phone's screen).
  // The Cessna's model and its credit left the app with the Cessna (milestone 3, pull request 8), came back with it
  // in the picker (milestone 3 re-planned, pull request 2) on JSBSim's line, and left again with it in version 0.0.28
  // (the owner, 28 November 2026: "I think the C172 has served its purpose"). The model stays in the repo for the
  // headless tests, with its credit beside it.
  // Hawaii's photographs' credit joined JSBSim's on the one line in milestone 4 (pull request 6), as Wings words it
  // (index.html, commit 6d689b7); the index's own credits name the photographs' source. Since pull request 7 the
  // photographs' credit is along the foot of the pause screen's map, as in Wings, and JSBSim's stays under the menu.
  // Since version 0.0.52 (milestone 5, pull request 7) the P-51D's model, FlightGear's (GPL 2, models/CREDITS.md), is
  // credited on the line over the photographs': a second line under the menu ran into it on an iPhone 16 with an
  // update offered, and out over the map (the plan's wording, docs/milestones/5.md, PR 7).
  // Since 0.0.54 (milestone 5, feel round 2; the owner, 11 December 2026: "Move the credit to the start screen. You can
  // make it simpler. FSG [version number] JSBSim [version number]", and of the licence's name, "JSBSim 1.3.3, LGPL 2.1 that's fine") JSBSim's credit is on the start screen, under the
  // app's version, and nothing is under the pause menu: this test's "<p class="about credits">Flight model: JSBSim
  // 1.3.3, LGPL 2.1</p> on the pause screen" is replaced. Its licence is in the repo, as the line below checks.
  // Since 0.0.66 (milestone 7.1, pull request 2) the one menu screen has them all: the photographs' along the map's
  // foot, the P-51D's model on the Airplane tab, and FSG's version over JSBSim's credit in Settings. Since 0.0.68 (pull
  // request 4) the P-51D's is on its own card there, from its settings: "P-51D model: FlightGear, ..." is "Model: ...".
  // Since 0.0.85 (milestone 9, pull request 5) the P-51D's model is the owner's own, so its card has no credit; what was
  // measured from FlightGear's, and whose that is, stays in models/CREDITS.md (his answer, "Credits file only").
  // Since 0.0.86 (milestone 9, pull request 6) the F-35A's is his own too, the last stand-in gone (the owner, 31 December
  // 2026: "Make sure the credit line in the F-35 disappears"): no card has a credit, and the Airplane tab has no place
  // for one, so no empty gap is left where it was. models/CREDITS.md still says whose the stand-in was, whose script
  // (models/convert-f35a.py) stays in the repo as the record.
  const part = (from, to) => html.slice(html.indexOf(`id="${from}"`), html.indexOf(`id="${to}"`));
  const map = part('tab-map', 'tab-airplane'), settings = part('tab-settings', 'column');
  assert.ok(settings.includes(`<p class="about">FSG <span id="version"></span><br>JSBSim ${tag}, LGPL 2.1</p>`), `"FSG" and the version, then JSBSim ${tag} and its licence, in Settings`);
  assert.equal([...html.matchAll(/JSBSim \d/g)].length, 1, 'once');
  assert.ok(map.includes('<p id="photos" class="about">Photos: ESA WorldCover 2021, Copernicus Sentinel-2</p>'), 'the photographs, along the map\'s foot');
  for (const { aircraft, name } of LIST) assert.ok(!('credit' in cardOf(aircraft.model)) && !('credit' in aircraft.tab), `the ${name}'s card has no credit: every model is the owner's own`);
  assert.doesNotMatch(html + read('src/main.js') + read('src/ui/airplane.js') + read('style.css'), /airplane-credit|card\.credit|tab\.credit/, 'and the Airplane tab has no place for one: no empty gap where the F-35A\'s was');
  assert.doesNotMatch(html + LIST.map(({ aircraft }) => JSON.stringify(aircraft.tab)).join(''), /Yi Tsung Lee|CC BY/, 'nothing of the stand-in on the page or a card');
  assert.ok(JSON.parse(read('terrain/hawaii/index.json')).credits.some((line) => /ESA WorldCover[^]*Copernicus Sentinel/.test(line)), 'the photographs are the ones the tiles credit');
  assert.match(read('models/CREDITS.md'), /`p51d\.glb`[^]*Hal Van Engel[^]*GNU General Public License, version 2/, 'what the P-51D\'s was measured from, with its authors and licence, is in the repo');
  assert.match(read('models/p51d-COPYING.txt'), /GNU GENERAL PUBLIC LICENSE\s+Version 2/, 'and the licence\'s text beside it');
  assert.match(read('models/CREDITS.md'), /`f35a\.glb`: the F-35A Lightning II[^]*The owner's own model[^]*Yi Tsung Lee[^]*creativecommons\.org\/licenses\/by\/4\.0/, 'the F-35A\'s is the owner\'s own, and the stand-in it replaced is on record with its author and licence');
  assert.doesNotMatch(html, /Cessna|c172p/, 'nothing of the Cessna on the page');
  assert.equal([...html.matchAll(/class="about credits"/g)].length, 0, 'no line of credits under the menu');
  assert.match(read('models/CREDITS.md'), /FlightGear's Cessna 172P[^]*GNU General Public License, version 2/, 'the Cessna model\'s credit is with it in the repo');
  assert.match(read('jsbsim/jsbsim-data/COPYING'), /GNU LESSER GENERAL PUBLIC LICENSE\s+Version 2\.1/, 'and its licence is in the repo');
});

test('the simulation code has no DOM or Three.js code, so it runs headless in Node', () => {
  const files = sources('src/sim');
  for (const file of files) {
    assert.doesNotMatch(code(read(file)), /\b(document|window|navigator|localStorage|sessionStorage|requestAnimationFrame|THREE)\b\s*[.(]/, `${file} uses nothing from the page`);
  }
  assert.ok(files.length >= 7, 'the wrapper, the loop and the Worker are there');
  console.log(`  ${files.length} headless files`);
});

// ---- added for FSG: the platform rules a test can read from the source ----

test('the shared origin: every cache is fsg-, only fsg- caches are deleted, every storage key is fsg.', () => {
  const worker = code(sw);
  assert.match(worker, /const CACHE = `fsg-\$\{VERSION\}`;/, 'the cache is named fsg-<version>');
  const opened = [...worker.matchAll(/caches\.open\(([^)]*)\)/g)].map((m) => m[1]);
  assert.ok(opened.length > 0 && opened.every((name) => name === 'CACHE'), `caches opened: ${opened}`);
  const deletes = [...worker.matchAll(/caches\.delete\(/g)];
  assert.equal(deletes.length, 1, 'one place deletes caches');
  // Milestone 4, pull request 5: the clean-up also spares Hawaii's store (until then it read "k !== CACHE)" alone).
  assert.match(worker, /keys\.filter\(\(k\) => k\.startsWith\('fsg-'\) && k !== CACHE && k !== HAWAII\)\.map\(\(k\) => caches\.delete\(k\)\)/, 'and it deletes only caches that start with fsg-, never Hawaii\'s');
  for (const file of sources()) {
    const source = code(read(file));
    // Until milestone 4, pull request 5, no file under src/ touched the caches at all ("leaves the caches to sw.js").
    // Since then two files open one store, Hawaii's, by its one name, and do nothing else with the caches: the download
    // fills it (src/hawaii.js) and JSBSim's Worker reads it (src/sim/hawaii.js). The rest leave the caches to sw.js.
    const uses = [...source.matchAll(/\bcaches\.(\w+)\(([^)]*)\)/g)].map((m) => m[0]);
    const want = ['src/hawaii.js', 'src/sim/hawaii.js'].includes(file) ? ['caches.open(STORE)'] : [];
    assert.deepEqual(uses, want, `${file}: what it does with the caches`);
    assert.equal([...source.matchAll(/\bcaches\./g)].length, want.length, `${file}: and nothing else`);
    // Storage is reached only through named keys, and every key starts with "fsg.".
    for (const m of source.matchAll(/(?:local|session)Storage\.\w+\(([^,)]*)/g)) assert.match(m[1], /^[A-Z_]+_KEY$/, `${file}: storage key ${m[1]}`);
    for (const m of source.matchAll(/\b[A-Z_]+_KEY = ([^;]+);/g)) assert.match(m[1], /^'fsg\.[A-Za-z]+'$/, `${file}: ${m[0]}`);
  }
});

test('every path is relative', () => {
  const paths = [...html.matchAll(/\b(?:href|src)="([^"]+)"/g)].map((m) => m[1])
    .concat([manifest.id, manifest.start_url, manifest.scope], manifest.icons.map((icon) => icon.src), listed);
  assert.ok(paths.length > 10);
  assert.deepEqual(paths.filter((p) => !p.startsWith('./')), [], 'not relative');
  for (const file of sources()) {
    const source = code(read(file));
    for (const m of source.matchAll(/(?:register|fetch|new URL|new Worker)\(\s*['"`]([^'"`]+)['"`]/g)) assert.ok(m[1].startsWith('./') || m[1].startsWith('../'), `${file}: ${m[1]}`);
  }
});

test('the service worker skips waiting only when the app posts the pilot\'s tap', () => {
  const worker = code(sw);
  assert.equal([...worker.matchAll(/skipWaiting/g)].length, 1, 'skipWaiting appears once');
  assert.match(worker, /addEventListener\('message', \(event\) => \{\s*if \(event\.data === 'skip-waiting'\) self\.skipWaiting\(\);\s*\}\);/);
  // And the app posts it only from the update button's tap.
  const main = code(read('src/main.js'));
  assert.equal([...main.matchAll(/'skip-waiting'/g)].length, 1);
  assert.match(main, /\$\('update'\)\.addEventListener\('click', \(\) => \{[^}]*postMessage\('skip-waiting'\);\s*\}\);/);
});

test('full screen: standalone, viewport-fit=cover, no zooming, a rotate screen in portrait', () => {
  assert.equal(manifest.display, 'standalone');
  const viewport = html.match(/<meta name="viewport" content="([^"]+)"/)[1];
  for (const part of ['viewport-fit=cover', 'user-scalable=no', 'maximum-scale=1']) assert.ok(viewport.includes(part), part);
  assert.match(html, /<meta name="apple-mobile-web-app-capable" content="yes">/);
  const css = read('style.css');
  assert.match(css, /@media \(orientation: portrait\) \{[^}]*\{[^}]*\} #rotate \{ display: flex; \} \}/, 'portrait shows the rotate screen');
  for (const rule of ['overflow: hidden', 'user-select: none', 'touch-action: none', 'overscroll-behavior: none']) assert.ok(css.includes(rule), rule);
});

test('the page is pinned to the screen\'s four edges, with no viewport-unit height (#64)', () => {
  // WebKit can keep dvh, lvh and svh stale in a home-screen app (bugs 244264, 254868): a band under the picture until a rotation.
  const css = read('style.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(css, /\nbody \{ position: fixed; inset: 0; height: auto; \}/);
  assert.doesNotMatch(css, /\d+(dvh|lvh|svh|vh)\b/, 'no viewport-unit sizes');
  assert.match(css, /#view \{ position: absolute; inset: 0;/, 'the picture fills the page');
});

test('Hawaii\'s store: one name, kept by every update, filled and read by the one key (milestone 4, pull request 5)', () => {
  assert.equal(STORE, 'fsg-hawaii', 'the store is fsg-hawaii');
  assert.match(code(sw), /^const HAWAII = 'fsg-hawaii';$/m, 'sw.js spares the store of that very name');
  assert.equal(INDEX, './terrain/hawaii/index.json');
  // The download and the Worker's reader find a sheet by the one key, sheetKey: neither builds it itself.
  const download = code(read('src/hawaii.js'));
  assert.match(download, /^import \{ APP_BASE, INDEX, STORE, hawaiiSource, sheetKey \} from '\.\/sim\/hawaii\.js';$/m);
  assert.match(download, /key: sheetKey\(index, name\)/, 'each sheet is fetched and stored under sheetKey');
  // The picture reads a sheet back by the same key (pull request 6), and the page's own ground with JSBSim's reader.
  assert.match(download, /store\.match\(sheetKey\(index, name\)\)/, 'the picture reads each sheet by sheetKey');
  assert.match(download, /const ground = hawaiiSource\(index, /, 'the camera\'s ground is read by the reader JSBSim flies on');
  assert.match(download, /fetch\(w\.key, \{ cache: 'no-store' \}\)[^]*store\.put\(w\.key, answer\)/);
  assert.match(code(read('src/sim/hawaii.js')), /storeReader\(await caches\.open\(STORE\), index, \{ base \}\)/, 'the Worker reads the store with storeReader, which asks by sheetKey');
  const built = sources().flatMap((file) => [...code(read(file)).matchAll(/\?v=\$\{/g)].map(() => file));
  assert.deepEqual(built, ['src/sim/hawaii.js'], 'a key is built in one place, sheetKey');
  // JSBSim's Worker is started only once the download is complete, so its start marker is never held through it.
  // The picture is given Hawaii and the start at the same moment (pull request 6).
  // Since pull request 8 the start is handed to openGame: 8R's here, and a new flight's (newFlight) after a Worker has failed.
  assert.match(code(main), /const opened = prepareHawaii\(\)\.then\(\(islands\) => \{[^}]*flight\.land\(islands, home\);\s*return openGame\(aircraft, home, KINDS\[0\]\);\s*\}\);/, 'parked on the runway, whatever Start says: New flight makes the start in the air');
  assert.deepEqual([...code(main).matchAll(/\bopenGame\(([\w, [\]]*)\)/g)].map((m) => m[1]), ['aircraft, home, KINDS[0]', 'next, start, kind'], 'that one, and a new flight\'s after a Worker has failed: no other');
  // New flight waits for it, faded as the page opens (when it is live is tests/menu.test.js's); the tabs never fade.
  assert.match(html, /<button id="new-flight" class="btn primary" disabled>New flight<\/button>/);
  assert.doesNotMatch(html, /role="tab"[^>]*disabled/);
});

// ---- added for FSG: the owner's icon (icons/make-icons.py) ----

test('every icon is a square, opaque PNG of the size its page names', () => {
  // A PNG's header holds its width, height and colour type: 2 is RGB, with no transparency for iOS to fill with black.
  const png = (file) => {
    const bytes = readFileSync(join(root, file));
    assert.equal(bytes.toString('latin1', 1, 4), 'PNG', `${file} is a PNG`);
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20), colour: bytes[25] };
  };
  const named = [
    [html.match(/<link rel="icon" href="([^"]+)">/)[1], '32x32'],
    [html.match(/<link rel="apple-touch-icon" href="([^"]+)">/)[1], '180x180'],   // the home screen: 60 points at 3x
    ...manifest.icons.map((icon) => [icon.src, icon.sizes]),
  ];
  assert.deepEqual(named.map(([, sizes]) => sizes), ['32x32', '180x180', '192x192', '512x512']);
  for (const [file, sizes] of [...named, ['./icons/icon-1024.png', '1024x1024']]) {
    const { width, height, colour } = png(file);
    assert.equal(`${width}x${height}`, sizes, `${file} is ${sizes}`);
    assert.equal(colour, 2, `${file} is opaque RGB`);
    if (file !== './icons/icon-1024.png') assert.equal(file, `./icons/icon-${width}.png`, `${file} is named for its size`);
  }
  for (const icon of manifest.icons) assert.equal(icon.type, 'image/png');
});

// ---- caught up with Wings (docs/milestones/2.md, "Wings catch-up"; Wings commits 1ced0e8, c9ded4f, 4e7745b, 2eb7b98, 6542a06, b0485bc, 3fdad59) ----
const main = read('src/main.js');
// What a player reads: the page's own text, the manifest's description, and every string the app's page code writes.
const pageText = html.replace(/<!--[^]*?-->/g, '').replace(/<script[^]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
const written = ['src/main.js', 'src/ui/menu.js', 'src/flight.js', 'src/fdm.js'].map((f) => code(read(f))).join('\n');

// The pause screen's settings in the owner's order (6 December 2026, milestone 4, pull requests 7 and 8): until
// pull request 8, Airplane, HUD, Crash override, Debug overlay; it set Random runway between HUD and Crash override.
// Milestone 4.5, pull request 12: Advanced Trim, the fifth switch, above Debug overlay, which stays last.
// Since 0.0.66 (milestone 7.1, pull request 2) the five switches are the menu's Settings, and the airplanes have a tab.
test('the menu: the tabs read Map, Airplane, Settings; the settings HUD, Random runway, Crash override, Advanced trim, Debug overlay; the buttons Recenter, Resume, New flight', () => {
  const words = (pattern) => [...html.matchAll(pattern)].map((m) => m[1]);
  assert.deepEqual(words(/role="tab" [^>]*>([^<]+)</g), ['Map', 'Airplane', 'Settings']);
  assert.deepEqual(words(/role="switch" [^>]*>([^<]+)<i>/g), ['HUD', 'Random runway', 'Crash override', 'Advanced trim', 'Debug overlay']);
  assert.deepEqual(words(/<button id="(?:recenter|resume|new-flight)"[^>]*>([^<]+)</g), ['Recenter', 'Resume', 'New flight']);
  assert.doesNotMatch(html, /class="screen"/, 'one screen, in place of start, pause, crashed and motion denied');
});

// Milestone 4, pull request 8 (docs/milestones/4.md): the random runway switch, as Wings has it, and the Airplane row
// hidden while the list has one airplane (the owner, 1 December 2026); since 0.0.52 shown in Settings, and since 0.0.54 paused in flight too.
test('random runway: off until turned on, kept as fsg.randomRunway; on, every New flight picks a runway end, never the one before', () => {
  const m = code(main);
  assert.match(html, /<button id="random-switch" role="switch" aria-checked="false">/, 'off in the page as it opens');
  assert.match(m, /const RANDOM_KEY = 'fsg\.randomRunway';/);
  assert.match(m, /setRandom\(savedRandom === 'on'\);/, 'off unless the pilot turned it on');
  assert.match(m, /startedFrom = randomOn \? randomEnd\(ends, startedFrom\) : homeFrom;/, 'a random end, never the one the flight before started from; off, 8R');
  assert.match(m, /homeFrom = startedFrom = ends\.find\(/, 'the first flight starts from 8R, so the first random end is never 8R');
  assert.equal(m.match(/newFlight\([^;]*, nextStart\(\), kind\);/g)?.length, 1, 'New flight (to 0.0.65, Fly with the switch on, and Restart)');
  assert.match(m, /const first = mode === 'start' && choice === launchedWith;\s*const kind = kindOf\(startChoice, kindFlown\);\s*if \(!first \|\| randomOn \|\| kind !== KINDS\[0\] \|\| !game \|\| game\.failed\) \{\s*await newFlight\(/, 'the first flight of a visit is the one already parked on 8R, but with the switch on, a start in the air or another airplane picked');
  assert.equal(LIST.length, 5, 'the F-4C, the P-51D, since 0.0.56 the KC-135R, since 0.0.65 the B-26B and, since 0.0.69, the F-35A');
});

// Milestone 8.5, pull request 6 (docs/milestones/8.5.md; #160). What each choice gives is tests/draw.test.js's and tests/starts.test.js's.
test('Start: the menu\'s own select over a row of Settings, Takeoff, Cruise, Final and Random; kept as fsg.start; the controls are set to what the Worker says the flight has', () => {
  const m = code(main), select = html.match(/<select id="start" aria-label="Start">(.*)<\/select>/)[1];
  assert.deepEqual([...select.matchAll(/<option value="(\w+)">(\w+)<\/option>/g)].map(([, value, reads]) => [value, reads]), [['takeoff', 'Takeoff'], ['cruise', 'Cruise'], ['final', 'Final'], ['random', 'Random']]);
  assert.deepEqual([...select.matchAll(/value="(\w+)"/g)].map(([, value]) => value), [...KINDS, RANDOM_START], 'the kinds of start there are, and Random');
  assert.match(m, /const START_KEY = 'fsg\.start';/);
  assert.match(m, /const START_FLOWN_KEY = 'fsg\.startFlown';/, 'what Random never draws next, kept as the airplane\'s is');
  assert.match(m, /setControls\(reply\.controls\);/, 'every new flight, on the runway or in the air');
  assert.equal(m.match(/\bsetControls\(/g).length, 2, 'there, and as the page opens');
});

test('Copilot\'s Trim: off until turned on, kept as fsg.copilotTrim; a flight starts with it as it is, and a tap tells the flight that is there (milestone 5, feel round 1; to 0.0.52 it was read only when a flight started); the Trim button only on a flight that flies it', () => {
  const m = code(main);
  assert.match(html, /<button id="copilot-trim" role="switch" aria-checked="false">/, 'off in the page as it opens');
  assert.match(m, /const COPILOT_TRIM_KEY = 'fsg\.copilotTrim';/);
  assert.match(m, /setCopilotTrim\(savedCopilotTrim === 'on'\);/, 'off unless the pilot turned it on');
  assert.match(m, /first: \{ copilotTrim: copilot\.on, kind \}/, 'the first flight, parked as the app opens, is started with it');
  assert.match(m, /game\.fly\(\{ aircraft: next, held: true, crashOverride: overrideOn, copilotTrim: copilot\.on, start, kind \}\)/, 'and every new flight');
  // To 0.0.52: "the switch itself sends nothing to a flight under way". The owner, 10 December 2026: it changes the trim right away.
  assert.match(m, /copilotSwitch\.addEventListener\('click', \(\) => \{ setCopilotTrim\(copilotSwitch\.getAttribute\('aria-checked'\) !== 'true'\); tellTrim\(\); \}\);/, 'a tap sets the switch and tells the flight that is there');
  // Since 0.0.88 (milestone 10, pull request 2; the owner, 2 January 2027: "Always there"): whatever airplane is flying or picked.
  assert.doesNotMatch(m, /(\$\('copilot-trim'\)|copilotSwitch)\.(hidden|disabled)/, 'nothing hides the switch or puts it out of use');
  assert.match(m, /if \(!game \|\| game\.failed\) return;\s*game\.copilotTrim\(/, 'and any flight is told: with the F-35A flying, the one waiting for its ground may be the F-4C\'s');
  assert.match(m, /game\.copilotTrim\(copilot\.on\)\.then\(\(reply\) => \{ if \('copilotTrim' in reply\) trimIs\(reply\); \}/, 'the flight answers with what it now flies, and the Trim button comes or goes with it');
  assert.match(code(read('src/fdm.js')), /copilotTrim: \(on\) => request\(\{ type: 'copilot-trim', on \}\)/, 'through the Worker\'s message');
  assert.doesNotMatch(m, /copilot\.asked/, 'and the first flight is not made again for it');
  assert.match(html, /<button id="trim" aria-pressed="false" hidden>Trim<svg/, 'the button says "Trim", and is hidden until a flight flies Copilot\'s Trim');
  assert.match(m, /\$\('trim'\)\.hidden = !copilot\.flying;/);
});

test('the debug overlay: its switch says so, and nothing a player reads says "Developer"', () => {
  assert.match(html, /<button id="dev-switch" role="switch" aria-checked="false">Debug overlay</);
  assert.doesNotMatch(pageText, /developer/i);
  for (const file of ['CLAUDE.md', 'README.md', 'src/main.js', 'src/flight.js', 'src/fdm.js', 'style.css', 'index.html']) assert.doesNotMatch(read(file), /developer overlay/i, file);
  assert.match(main, /const DEV_KEY = 'fsg\.dev';/, 'the choice is kept where it was, so an overlay that was on stays on');
});

test('device wording: nothing a player reads says "phone" or "iPhone"', () => {
  assert.doesNotMatch(pageText, /phone/i, 'index.html');
  assert.doesNotMatch(manifest.description, /phone/i, 'the manifest');
  assert.doesNotMatch(written, /phone/i, 'what the app writes on a screen');
});

test('the rotate screen says it in few words', () => {
  assert.match(html, /<section id="rotate">\s*<h1>Rotate your device<\/h1>\s*<p>If it won't turn, turn off rotation lock\.<\/p>\s*<\/section>/);
});

test('losing focus pauses, as leaving the app does', () => {
  assert.match(code(main), /window\.addEventListener\('blur', pause\);/);
  assert.match(code(main), /document\.addEventListener\('visibilitychange', \(\) => \{\s*if \(document\.hidden\) pause\(\);/);
});

test('Dependabot keeps the workflow tools current, and they are at least where Wings has them', () => {
  const dependabot = read('.github/dependabot.yml').replace(/^#.*\n/gm, '');
  assert.equal(dependabot, 'version: 2\nupdates:\n  - package-ecosystem: github-actions\n    directory: /\n    schedule:\n      interval: monthly\n    groups:\n      workflow-tools:\n        patterns: ["*"]\n    commit-message:\n      prefix: "Workflow tools"\n');
  const wings = { checkout: 7, 'setup-node': 7, 'configure-pages': 6, 'upload-pages-artifact': 5, 'deploy-pages': 5 };   // Wings at 3fdad59
  const used = readdirSync(join(root, '.github/workflows')).flatMap((f) => [...read(`.github/workflows/${f}`).matchAll(/uses: actions\/([\w-]+)@v(\d+)/g)].map((m) => [f, m[1], Number(m[2])]));
  for (const [name, least] of Object.entries(wings)) assert.ok(used.some(([, n]) => n === name), `${name} is used`);
  for (const [file, name, version] of used) if (name in wings) assert.ok(version >= wings[name], `${file}: ${name} v${version}, Wings has v${wings[name]}`);
});
