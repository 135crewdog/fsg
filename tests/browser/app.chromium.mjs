// Runs the app in headless Chromium, served under /fsg/ as on GitHub Pages,
// and prints what it found. Chromium is not Safari: this shows the shell and
// its service worker work in a browser; the iPhone result comes from the owner.
// After 135crewdog/FDM, tests/page.chromium.mjs, commit e478825, adapted to
// drive the app instead of FDM's test page.
//
// It is not part of `npm test`: it needs Playwright, which Claude Code's
// sessions have and the repo does not depend on.
//   node tests/browser/app.chromium.mjs [folder for pictures, or -] [parts]
// The parts are numbered below; "7,11" runs those two alone. 1 is parts 1 to 6, one visit; each of the others is visits
// of its own. (Milestone 7.1, pull request 2: a pull request runs here only the parts it changes.)
//
// Since that pull request the app has one menu screen in place of its start, pause, crashed and motion-denied screens,
// and New flight in place of Fly and Restart. The lines below that drove the old screens drive the new one, and part 19
// is its own. Where an older note says Fly, Restart, Settings or the pause screen, it is the app of its time.
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const { chromium } = createRequire(import.meta.url)('playwright');
const version = readFileSync(join(root, 'src/version.js'), 'utf8').match(/APP_VERSION = '([^']+)'/)[1];
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.wasm': 'application/wasm', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.xml': 'application/xml', '.glb': 'model/gltf-binary',
};

// Hawaii (milestone 4, pull request 5). Every visit downloads Hawaii into its own store before it can fly, so each is
// served a cut-down Hawaii: the index with Oahu's sheets alone (those with a tile within the box round the island
// below) and Oahu's runways. One visit, part 14, is served the whole of it (`whole`), as GitHub Pages serves it.
// `sheets` lists every sheet asked for, by name; `slow` holds each sheet back that many milliseconds.
const fullIndex = readFileSync(join(root, 'terrain/hawaii/index.json'));
const oahuIndex = (() => {
  const index = JSON.parse(fullIndex), inside = (north, east) => north > -10000 && north < 50000 && east > -40000 && east < 35000;
  const kept = new Set(index.tiles.filter(([level, i, j]) => {
    const side = index.tile * index.post * 2 ** level;
    return (i + 1) * side > -10000 && i * side < 50000 && (j + 1) * side > -40000 && j * side < 35000;
  }).map((row) => row[3]));
  index.sheets = Object.fromEntries(Object.entries(index.sheets).filter(([name]) => kept.has(name)));
  index.tiles = index.tiles.filter((row) => kept.has(row[3]));
  index.runways = index.runways.filter((way) => way.ends.every((end) => inside(end.north, end.east)));
  index.bytes = Object.values(index.sheets).reduce((sum, sheet) => sum + sheet.bytes, 0);
  return Buffer.from(JSON.stringify(index));
})();
const oahuMB = Math.round(JSON.parse(oahuIndex).bytes / 1e6), wholeMB = Math.round(JSON.parse(fullIndex).bytes / 1e6);
let whole = false, slow = 0;
const sheets = [];

let next = null;
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (!url.pathname.startsWith('/fsg/')) { res.writeHead(404).end('not found'); return; }
  const file = normalize(join(root, url.pathname.slice('/fsg/'.length) || 'index.html'));
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404).end('not found'); return; }
  let body = readFileSync(file);
  // Once `next` is set, the server plays a newer deploy: the same app with a later version number.
  if (next && (file.endsWith('sw.js') || file.endsWith('version.js'))) body = body.toString().replaceAll(`'${version}'`, `'${next}'`);
  if (url.pathname === '/fsg/terrain/hawaii/index.json' && !whole) body = oahuIndex;
  if (url.pathname.startsWith('/fsg/terrain/hawaii/') && url.pathname.endsWith('.bin')) {
    sheets.push(decodeURIComponent(url.pathname.slice('/fsg/terrain/hawaii/'.length)));
    if (slow) await new Promise((done) => setTimeout(done, slow));
  }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body);
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const base = `http://127.0.0.1:${server.address().port}/fsg/`;

const browser = await chromium.launch();
// Motion access is allowed, as a pilot who taps Allow: this Chromium answers the app's question as an iPhone does.
const MOTION = ['accelerometer', 'gyroscope', 'magnetometer'];
// The parts below until part 11 were written for the NASA F-4C (milestone 3, pull request 8). Since the airplane
// picker (milestone 3 re-planned, pull request 2) the app flies the pilot's saved choice, so each of their visits picks
// "f4c" itself, as a pilot would, unless something on that visit has already picked: fsg.aircraft is set to "f4c"
// only when nothing is saved. From pull request 4 to version 0.0.27 "f4c" was the picker's "F-4C (NASA data)". Since
// 0.0.28 "f4c" is the F-4C, the one airplane in the list, and these parts fly it: the lines about the app are as they
// were, and those that were about how the NASA F-4C flies are retired (each is named where it stood). Part 11 is the
// picker's own, and part 12 the F-4C's first flight.
const f4cContext = async (options) => {
  const made = await browser.newContext(options);
  await made.addInitScript(() => { try { if (localStorage.getItem('fsg.aircraft') === null) localStorage.setItem('fsg.aircraft', 'f4c'); } catch { /* not yet on the page's origin */ } });
  return made;
};
// The made-up device (parts 10 and 12): Chromium has no tilt sensor, so the page is sent the same orientation events
// a device sends, sixty a second. Held in landscape, leaning back 15 degrees, then tipped `back` (top edge toward the
// pilot) and turned `clockwise`, in degrees, as window.held says. The sums are tests/tilt.test.js's, from the sensor's
// definition. (Until pull request 4 this was written out in part 10; it is the same code.)
const madeUpDevice = () => {
  const D = Math.PI / 180;
  window.held = { back: 0, clockwise: 0 };
  const sensor = ([x, y, z]) => {
    for (const beta of [Math.asin(y), Math.PI - Math.asin(y)]) {
      const cb = Math.cos(beta);
      if (Math.abs(cb) < 1e-9) return { beta: beta / D, gamma: 0 };
      if (z / cb >= -1e-12) return { beta: beta / D, gamma: Math.atan2(-x / cb, z / cb) / D };
    }
    return { beta: 0, gamma: 0 };
  };
  // With `level` set, the made-up pilot holds the wings level with the tilt, as a pilot does in the climb.
  let tick = 0, bias = 0;
  setInterval(() => {
    if (window.held.level && tick++ % 6 === 0) {
      const roll = window.fsg.picture.reading?.roll ?? 0;
      bias = Math.max(-15, Math.min(15, bias - roll * 0.04));
      window.held.clockwise = Math.max(-25, Math.min(25, bias - roll * 0.5));
    }
    const { back, clockwise } = window.held, lean = (back - 15) * D, turn = clockwise * D;
    const u = [-Math.sin(turn) * Math.cos(lean), Math.cos(turn) * Math.cos(lean), -Math.sin(lean)];
    const angle = (((screen.orientation?.angle ?? 0) % 360) + 360) % 360, a = -angle * D, ca = Math.cos(a), sa = Math.sin(a);
    const { beta, gamma } = sensor([ca * u[0] - sa * u[1], sa * u[0] + ca * u[1], u[2]]);
    window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta, gamma }));
  }, 1000 / 60);
};
const context = await f4cContext({ viewport: { width: 852, height: 393 }, permissions: MOTION });   // an iPhone 16 in landscape
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

// Where the debug overlay's box is on a page: how far its left and bottom edges are from the screen's, and its rectangle.
// Milestone 3, PR 2: one place on every screen (the owner's advice).
const overlayAt = (p) => p.evaluate(() => { const r = document.getElementById('dev').getBoundingClientRect(); return { left: r.left, fromBottom: innerHeight - r.bottom, top: r.top, right: r.right, bottom: r.bottom }; });
const overlayPlaces = {};

let failed = 0;
const check = (ok, what, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? `: ${detail}` : ''}`);
};
const visible = (selector) => page.locator(selector).isVisible();
const text = (selector) => page.locator(selector).textContent();

// `node tests/browser/app.chromium.mjs <folder>` also saves pictures of what it looks like, for the pull request.
const shots = process.argv[2] === '-' ? undefined : process.argv[2];
const chosen = process.argv[3]?.split(',').map(Number);
const part = (n) => !chosen || chosen.includes(n);

// An error on the status line (docs/milestones/2.md, "Wings catch-up"): its title is not "Crashed", it has one sentence
// of 12 words or fewer that says what to do, and none of the error's own text.
const errorScreen = (said, error) => said.title !== 'Crashed' && said.title.length > 0 && /New flight/.test(said.line)
  && said.line.trim().split(/\s+/).length <= 12 && !(error && (said.line.includes(error) || said.title.includes(error))) && !/Worker|JSBSim|Error/.test(said.title + said.line);

const KT = 1.6878;
const on = (p) => ({
  // Ready: Fly is let go, and (since milestone 4, pull request 5) the Worker has read 8R's height from Hawaii's store, or said why not.
  ready: () => p.waitForFunction(() => !document.getElementById('new-flight').disabled && (window.fsg.hawaii.eightRFt !== null || window.fsg.hawaii.error !== null), null, { timeout: 60000 }).then(() => true, () => false),
  flight: () => p.evaluate(() => window.fsg.picture),
  jsbsim: () => p.evaluate(() => window.fsg.jsbsim),
  mode: () => p.evaluate(() => window.fsg.mode),
  /** Fly, and wait for the flight to be running on screen. */
  async fly(button = '#new-flight') {
    await p.click(button);
    return p.waitForFunction(() => window.fsg.picture.flying && window.fsg.picture.states > 0 && window.fsg.picture.withModel > 0, null, { timeout: 3000 }).then(() => true, () => false);
  },
});
// Since milestone 4 (pull request 6) the numbers are 8R's at Honolulu, and the start is 200 ft in from its threshold,
// the world's origin, down the runway: 200 ft east (the test field had its start at the origin itself).
const START_EAST_FT = 200;
const fromStartFt = (f) => Math.hypot(f.northFt, f.eastFt - START_EAST_FT);
const parked = (f) => f.wheelsDown === 3 && f.groundKt < 0.1 && fromStartFt(f) < 1 && Math.abs(f.headingDeg - 90) < 0.1 && f.wheelsIn.every((inches) => Math.abs(inches) <= 1) &&
  f.surfaces.gear === 1 && f.surfaces.flaps === 0.5 && f.surfaces.speedbrake === 0 && Math.abs(f.model.gear - 1) < 1e-5 && Math.abs(f.model.flaps - 0.5) < 1e-5 &&
  f.engines?.thrust.every((lb) => lb > 100 && lb < 1000) && f.engines.afterburner.every((x) => x === 0) && f.reading?.power === 0 && f.ended === null;
const where = (f) => `${fromStartFt(f).toFixed(2)} ft from the numbers, heading ${f.headingDeg.toFixed(2)}, ${f.wheelsDown} wheels down (${f.wheelsIn.map((x) => x.toFixed(2)).join(', ')} in), ${f.groundKt.toFixed(2)} kt, gear ${f.surfaces.gear}, flaps ${f.surfaces.flaps}, boards ${f.surfaces.speedbrake}, engines ${f.engines?.thrust.map((lb) => lb.toFixed(0)).join(' and ')} lb at power ${f.reading?.power}`;
// The overlay with nothing wrong: its three lines (since 0.0.78, milestone 8.5's feel round; four from 0.0.74, #181; twelve before). `faults`,
// a pattern, is the lines over them. A visit with no service worker is never ready offline, so it always says that one.
const overlaySays = (box, what, faults = '') => new RegExp(`^${faults}FSG [^ \n]+ {2}(browser tab|home-screen app) {2}F-4C {2}${what}\n\\d+ frames/s \\(least \\d+\\) {2}[\\d.]+ steps/s {2}\\d+ ms behind\ntilt -?[\\d.]+/-?[\\d.]+ {2}rudder -?[\\d.]+ {2}throttle [\\d.]+( {2}level (\\d+|-) kt)?$`).test(box);
const NOT_OFFLINE = 'not ready offline(?: yet)?\n';
// Every text the overlay has shown on a page, written down as it changes: a fault's line is there only while it is wrong.
const keepsBoxes = (p) => p.addInitScript(() => {
  window.boxes = [];
  new MutationObserver(() => { const said = document.getElementById('dev')?.textContent; if (said && said !== window.boxes.at(-1)) window.boxes.push(said); }).observe(document, { childList: true, subtree: true });
});
const boxSays = (p, pattern, there, timeout) => p.waitForFunction(([source, wanted]) => new RegExp(source, 'm').test(document.getElementById('dev').textContent) === wanted, [pattern, there], { timeout }).then(() => true, () => false);
/** The overlay once the ground round the airplane is all drawn, which takes this browser seconds and a phone a third of one. */
const settledBox = async (p) => { await boxSays(p, '^tiles still arriving', false, 60000); return p.locator('#dev').textContent(); };

/** What the status line says: its title, its words, and whether it is in the smaller type. */
const statusOf = (p) => p.evaluate(() => ({ title: document.getElementById('status-title').textContent, line: document.getElementById('status-text').textContent, long: document.getElementById('status').hasAttribute('data-long') }));
/** The menu as it stands: whether it is up, the tab open, and which of its buttons are live and bright. */
const menuOf = (p) => p.evaluate(() => {
  const live = (id) => !document.getElementById(id).disabled, bright = (id) => document.getElementById(id).classList.contains('primary');
  return { up: document.getElementById('menu').checkVisibility(), tab: document.querySelector('#tabs [aria-selected="true"]').textContent, panel: [...document.querySelectorAll('#panel > section')].filter((el) => el.checkVisibility()).map((el) => el.id).join(),
    recenter: live('recenter'), resume: live('resume'), newFlight: live('new-flight'), bright: ['recenter', 'resume', 'new-flight'].filter(bright).join(), dot: document.getElementById('dot').checkVisibility() };
});
const onTheMap = (m) => m.up && m.tab === 'Map' && m.panel === 'tab-map';
const isPaused = (m) => onTheMap(m) && m.resume && m.recenter && m.newFlight && m.bright === 'resume';
// The Airplane tab (since 0.0.68, milestone 7.1, pull request 4, one airplane at a time, with an arrow either side; a list
// of the names before it, and the lines that read its rows now read the card): each pick, in the arrows' order, by the
// name on its card.
// From the F-4C, which a new install is on, and round (since 0.0.81 oldest to youngest, then Random).
const CARDS = { f4c: 'F-4C Phantom II', kc135r: 'KC-135R Stratotanker', f35a: 'F-35A Lightning II', random: 'Random', b26b: 'B-26B Marauder', p51d: 'P-51D Mustang' };
/** The airplane the Airplane tab shows: its name for the app, and as its card reads. */
const checkedOf = (p) => p.evaluate(() => ({ value: document.getElementById('airplane').dataset.model, reads: document.getElementById('airplane-name').textContent }));
/** Pick an airplane on its tab, as a pilot does, by the arrow: it waits for New flight (since 0.0.67; to 0.0.66 the app opened afresh). */
const pickOn = async (p, model) => {
  await p.click('#to-airplane');
  for (let n = 0; n < 5 && (await checkedOf(p)).value !== model; n++) await p.click('#airplane-next');
};

if (part(1)) {
const app = on(page);
// 1. It loads, and opens the menu on its map, with the name; the version is in Settings.
slow = 100;   // so the download is slow enough to be seen: each sheet a tenth of a second late
await page.goto(base);
check(onTheMap(await menuOf(page)), 'the menu opens, on its map', JSON.stringify(await menuOf(page)));
check((await text('#name')) === 'Flight Sim Game' && await visible('#name'), 'the name is Flight Sim Game');
// On one line, on an iPhone 16 and on the smallest landscape iPhone (milestone 4.5, pull request 3).
for (const size of [{ width: 852, height: 393 }, { width: 667, height: 375 }]) {
  await page.setViewportSize(size);
  const lines = await page.locator('#name').evaluate((h) => {
    const range = document.createRange();
    range.selectNodeContents(h);
    return range.getClientRects().length;
  });
  check(lines === 1, `the name is on one line at ${size.width} by ${size.height}`, `${lines} lines`);
}
await page.setViewportSize({ width: 852, height: 393 });
await page.click('#to-settings');
check((await text('#version')) === version && await visible('#version'), 'the version shows, in Settings', version);
check((await page.evaluate(() => document.querySelector('#about .about').innerText)) === `FSG ${version}\nJSBSim 1.3.3, LGPL 2.1`, 'under it JSBSim\'s, two lines of small print: "FSG" and the version, "JSBSim", its own and its licence', await page.evaluate(() => document.querySelector('#about .about').innerText.replace('\n', ' | ')));
check(!(await visible('#rotate')), 'no rotate screen in landscape');
check(!(await visible('#update')) && !(await visible('#dot')), 'no update offered on a first visit, and no dot on Settings');
await page.click('#to-map');

// 1a. Hawaii's download (milestone 4, pull request 5): a first visit counts the download on the status line, with New flight
//     faded and the map plain sea until it is done; JSBSim's Worker is not started, nor its start marker set, until then.
{
  const shown = await page.waitForFunction((mb) => {
    const line = document.getElementById('status-text');
    return new RegExp(`^Hawaii: \\d+ of ${mb} MB$`).test(line.textContent) && Number(line.textContent.match(/\d+/)[0]) < mb;
  }, oahuMB, { timeout: 10000 }).then(() => true, () => false);
  const during = await page.evaluate(() => ({ line: document.getElementById('status-text').textContent, sea: ['map', 'zoom', 'photos'].every((id) => !document.getElementById(id).checkVisibility({ visibilityProperty: true })),
    marker: localStorage.getItem('fsg.fdmStarting'), jsbsim: window.fsg.jsbsim })), menu = await menuOf(page);
  check(shown && !menu.newFlight && !menu.resume && !menu.recenter && menu.bright === 'new-flight' && during.sea, 'a first visit counts the download on the status line, with every button faded and the map plain sea', `"${during.line}"; ${JSON.stringify(menu)}`);
  if (shots) await page.screenshot({ path: join(shots, 'download.png') });
  check(page.workers().length === 0 && during.marker === null && during.jsbsim === null, 'and JSBSim\'s Worker is not started, nor its start marker set, while it downloads',
    `${page.workers().length} Workers, marker ${during.marker}`);
  // Done, and Fly let go: JSBSim's Worker starts once the download is complete, and the parked airplane it gives is
  // drawn; part 1b then looks at the picture once it rests.
  const done = await page.waitForFunction(() => document.getElementById('status-text').textContent === 'Hold the device like a steering wheel.' && !document.getElementById('new-flight').disabled && document.getElementById('zoom').checkVisibility({ visibilityProperty: true }),
    null, { timeout: 60000 }).then(() => true, () => false);
  const asked = new Set(sheets);
  check(done && asked.size === Object.keys(JSON.parse(oahuIndex).sheets).length && sheets.length === asked.size, 'the download finishes: the status line says how to hold the device, the map shows and New flight is let go; every sheet was fetched, each once',
    `${asked.size} sheets of ${oahuMB} MB, ${sheets.length} fetches`);
  slow = 0;
}

// 1b. The picture (milestone 2, pull request 4): the airplane (the F-4C since milestone 3, pull request 8; the Cessna before it) stands on the runway's numbers behind the
// menu, and once it has been drawn the app rests. `node tests/browser/app.chromium.mjs <folder>` also saves
// what it looks like there, for the pull request.
const pictureIs = async (when) => {
  // Drawn: the model has arrived and a frame has been drawn with it. (Headless Chromium draws in software, a
  // frame every 60 ms or more, so the 30 frames it draws before it rests take longer than they do on a phone.)
  const drawn = await page.waitForFunction(() => window.fsg.picture.loaded && window.fsg.picture.withModel > 0, null, { timeout: 3000 }).then(() => true, () => false);
  check(drawn, `${when}: the picture is drawn behind the menu within 3 s`);
  const rested = await page.waitForFunction(() => window.fsg.picture.resting, null, { timeout: 15000 }).then(() => true, () => false);
  const p = await page.evaluate(() => window.fsg.picture);
  check(rested, `${when}: and then the app rests`, `${p.frames} frames, ${p.triangles} triangles`);
  check(p.loaded && p.wheelsIn.every((inches) => Math.abs(inches) <= 1), `${when}: the F-4C's wheels are within 1 in of the runway`, p.wheelsIn?.map((inches) => `${inches.toFixed(2)} in`).join(', '));
  check(p.loaded && p.nose[0] > 0.99 && Math.abs(p.nose[2]) < 0.01, `${when}: its nose points down the runway, to the east`, p.nose?.map((x) => x.toFixed(3)).join(', '));
  await page.waitForTimeout(1000);
  const later = await page.evaluate(() => window.fsg.picture);
  check(later.resting && later.frames === p.frames, `${when}: once it has settled no more frames are drawn`, `${later.frames} frames a second later`);
  return p;
};
await pictureIs('first visit');
if (shots) await page.screenshot({ path: join(shots, 'start.png') });
if (shots) {
  await page.evaluate(() => { document.getElementById('menu').hidden = true; });
  await page.screenshot({ path: join(shots, 'picture.png') });
  await page.evaluate(() => { document.getElementById('menu').hidden = false; });
}
// A new size is a change: it draws again for a moment, then rests again.
{
  const before = (await page.evaluate(() => window.fsg.picture)).frames;
  await page.setViewportSize({ width: 800, height: 380 });
  await page.waitForFunction((n) => window.fsg.picture.frames > n && window.fsg.picture.resting, before, { timeout: 5000 }).catch(() => {});
  const after = await page.evaluate(() => window.fsg.picture);
  check(after.frames > before && after.resting, 'a new size draws it again for a moment, then it rests', `${after.frames - before} frames`);
  await page.setViewportSize({ width: 852, height: 393 });
}

// 2. The service worker installs and takes control.
await page.waitForFunction(() => window.fsg.offline === 'yes', null, { timeout: 15000 });
await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
const caches = await page.evaluate(() => caches.keys());
check(caches.sort().join() === `fsg-${version},fsg-hawaii`, 'two caches: the app\'s, named for the version, and Hawaii\'s store', caches.join(', '));

// 2b. A second visit fetches no sheet of Hawaii, and shows no download line (milestone 4, pull request 5).
{
  sheets.length = 0;
  let lineSeen = false;
  await page.reload();
  const looking = setInterval(() => { page.evaluate(() => /Hawaii/.test(document.getElementById('status-text').textContent)).then((on) => { lineSeen ||= on; }, () => {}); }, 20);
  const ready = await page.waitForFunction(() => !document.getElementById('new-flight').disabled, null, { timeout: 60000 }).then(() => true, () => false);
  clearInterval(looking);
  check(ready && sheets.length === 0 && !lineSeen, 'a second visit fetches no sheet of Hawaii, and shows no download line', `${sheets.length} sheets fetched`);
}

// 3. The game (milestone 2, pull request 5). JSBSim starts in its Worker when the app opens: the fast build,
//    the airplane parked on the numbers and held. Fly lets it go. Since milestone 3, pull request 8, it is the F-4C:
//    "parked" is the plan's PR 8 line: on the numbers, wheels on the runway within 1 in, gear down, flaps at 1/2,
//    boards in, brakes on, engines at idle (until then it was the Cessna's propeller at 700 to 900 RPM).
check(await app.ready(), 'New flight is ready: the model has loaded and JSBSim has started');
let js = await app.jsbsim();
check(!js.error && js.build === 'weh' && js.says === 'JSBSim 1.3.3   wasm exceptions', 'JSBSim starts in its Worker when the app opens: the fast build', js.error ?? js.says);
check((await page.evaluate(() => localStorage.getItem('fsg.fdmStarting'))) === null, 'the starting marker is cleared once JSBSim has started');
// The device's proof of the tile reader (milestone 4, pull request 5): 8R's threshold as the Worker reads it from Hawaii's store.
const eightR = await page.evaluate(() => window.fsg.hawaii);
check(eightR.ready && eightR.have === eightR.total && Math.abs(eightR.eightRFt - 10.7) <= 0.1, 'JSBSim\'s Worker reads 8R\'s height from Hawaii\'s store: within 0.1 ft of 10.7',
  `${eightR.eightRFt?.toFixed(3)} ft${eightR.error ? `; ${eightR.error}` : ''}`);
let f = await app.flight();
const rests = await page.waitForFunction(() => window.fsg.picture.resting, null, { timeout: 15000 }).then(() => true, () => false);
await page.waitForTimeout(1500);
let later = await app.flight();
check(parked(f) && !f.flying && f.states === 0 && later.states === 0 && later.time === f.time, 'the F-4C is parked on the numbers and held: no state is posted and no time passes', where(f));
check(rests && later.resting, 'held, the picture rests');

// Settings before the first flight, with the Debug overlay switch; the column beside it is the same.
await page.click('#to-settings');
{
  const m = await menuOf(page);
  check(m.panel === 'tab-settings' && m.newFlight && !m.resume && !m.recenter && m.bright === 'new-flight', 'the Settings tab, before a flight: New flight is bright, and Resume and Recenter are faded', JSON.stringify(m));
}
check(!(await visible('#dev')), 'the overlay is off until it is switched on');
await page.click('#dev-switch');
check((await text('#dev-switch')) === 'Debug overlay' && await visible('#dev'), 'the switch reads "Debug overlay", and on, it shows the overlay');
let box = await text('#dev');
check(box.includes(`FSG ${version}`) && overlaySays(box, 'parked'), 'the overlay says what it should, three lines, with nothing wrong', box.replace(/\n/g, ' | '));
check((await page.evaluate(() => localStorage.getItem('fsg.dev'))) === 'on', 'the choice is kept as fsg.dev');
const keys = await page.evaluate(() => Object.keys(localStorage));
check(keys.every((k) => k.startsWith('fsg.')), 'every storage key starts with fsg.', keys.join(', '));

// New flight, from that tab.
check(await app.fly(), 'New flight shows the flight within 3 s');
f = await app.flight();
check((await app.mode()) === 'flying' && !(await visible('#menu')) && (await visible('#pause')), 'in flight there is no screen, only the pause button');
await page.waitForTimeout(500);
later = await app.flight();
// Milestone 3, PR 8: the F-4C (until 0.0.19 the Cessna, its propeller turning at 700 to 900 RPM and its flaps at 10 degrees, PR F's takeoff setting).
const brakesOn = (await page.evaluate(() => window.fsg.pilot.brake)) === true && (await text('#brake')) === 'Brakes' && (await page.getAttribute('#brake', 'aria-pressed')) === 'true';
check(parked(f) && parked(later) && brakesOn, 'New flight shows the F-4C on the numbers within 3 s, and half a second later it is still there: within 1 ft of the numbers on heading 090, wheels on the runway within 1 in, gear down, flaps at 1/2, boards in, brakes on, engines at idle',
  `at once: ${where(f)}; half a second later: ${where(later)}; brakes ${brakesOn ? 'on' : 'NOT ON'}`);
if (shots) await page.screenshot({ path: join(shots, 'flying.png') });
// Ten seconds by the Worker's own clock.
{
  const from = await app.flight();
  await page.waitForTimeout(10000);
  const to = await app.flight();
  const seconds = to.seconds - from.seconds, steps = to.steps - from.steps, inTen = (steps / seconds) * 10;
  check(seconds > 9 && inTen >= 1188 && inTen <= 1212 && to.missing === 0 && to.outOfOrder === 0 && to.droppedSeconds === 0, '1,188 to 1,212 steps in 10 s; every state in order and none missing',
    `${steps} steps in ${seconds.toFixed(3)} s (${inTen.toFixed(1)} in ten), ${to.states} states, ${to.missing} missing, ${to.outOfOrder} out of order, ${to.droppedSeconds.toFixed(2)} s dropped`);
  check(to.behindWithinMs > 0 && to.behindWithinMs <= 40, 'the picture trails the newest state (in this browser, drawing in software)', `99 frames in 100 within ${to.behindWithinMs} ms, most ${to.behindMostMs.toFixed(0)}; ${to.fps.toFixed(0)} frames a second`);
  box = await text('#dev');
  check(overlaySays(box, 'flying'), 'in flight with nothing wrong the overlay is three lines: how it is running', box.replace(/\n/g, ' | '));
  // In flight: the overlay's box against the throttle, the buttons and the pause button, and against what the HUD has drawn.
  overlayPlaces.flying = await overlayAt(page);
  const under = await page.evaluate(() => {
    const dev = document.getElementById('dev').getBoundingClientRect();
    const hits = ['throttle', 'toggles', 'rudder', 'pause'].filter((id) => { const r = document.getElementById(id).getBoundingClientRect(); return r.width > 0 && r.left < dev.right && r.right > dev.left && r.top < dev.bottom && r.bottom > dev.top; });
    // The HUD's canvas under the box: how many of its pixels carry any drawing.
    const hud = document.getElementById('hud'), box = hud.getBoundingClientRect(), k = hud.width / box.width;
    const x = Math.max(0, Math.round((dev.left - box.left) * k)), y = Math.max(0, Math.round((dev.top - box.top) * k));
    const w = Math.max(1, Math.round(dev.width * k)), h = Math.max(1, Math.round(dev.height * k));
    const px = hud.getContext('2d').getImageData(x, y, w, h).data;
    let ink = 0;
    for (let i = 3; i < px.length; i += 4) if (px[i] > 0) ink++;
    const pause = document.getElementById('pause').getBoundingClientRect(), tapped = document.elementFromPoint((pause.left + pause.right) / 2, (pause.top + pause.bottom) / 2);
    return { hits, ink, of: w * h, pauseTapped: Boolean(tapped?.closest('#pause')), box: `${Math.round(dev.width)} x ${Math.round(dev.height)} px at ${Math.round(dev.left)}, ${Math.round(dev.top)} of ${innerWidth} x ${innerHeight}` };
  });
  // Since 0.0.41 the rudder slider too, and Pause in the top-left corner (the owner, 7 December 2026).
  check(under.hits.length === 0 && under.pauseTapped, 'in flight the overlay covers none of the throttle, the buttons, the rudder slider or the pause button', `${under.hits.join(', ') || under.box}; ${under.pauseTapped ? 'the pause button takes the tap' : 'THE TAP DOES NOT REACH THE PAUSE BUTTON'}`);
  // The plan's line "it covers none of the HUD's numbers" failed (docs/milestones/3.md, PR 2): a twelve-line box does not fit
  // anywhere on a phone's screen clear of the HUD. What is true is checked: it sits wholly below the airspeed and altitude,
  // which are on the screen's middle line. What it does cover is reported.
  const middle = await page.evaluate(() => { const r = document.getElementById('safe').getBoundingClientRect(); return (r.top + r.bottom) / 2; });
  check(overlayPlaces.flying.top > middle, 'it sits wholly below the HUD\'s airspeed and altitude', `its top is at ${Math.round(overlayPlaces.flying.top)} px, the airspeed's line at ${Math.round(middle)}`);
  console.log(`     reported: ${under.ink} of ${under.of} HUD pixels under it carry drawing (g, angle of attack, Mach and power, and the lower left of the pitch ladder)`);
}
// A finger dragged across the picture looks around; let go and the view comes back.
{
  await page.mouse.move(300, 250);
  await page.mouse.down();
  await page.mouse.move(600, 210, { steps: 8 });
  await page.waitForTimeout(300);
  const dragged = (await app.flight()).look;
  if (shots) await page.screenshot({ path: join(shots, 'look.png') });
  await page.mouse.up();
  const back = await page.waitForFunction(() => window.fsg.picture.look.yaw === 0 && window.fsg.picture.look.pitch === 0, null, { timeout: 5000 }).then(() => true, () => false);
  check(Math.abs(dragged.yaw - 75) < 1 && Math.abs(dragged.pitch + 10) < 1 && back, 'a drag across the picture looks around the airplane; let go and the view comes back', `dragged to yaw ${dragged.yaw}, pitch ${dragged.pitch}`);
}
// The HUD (pull request 6): drawn in green over the flight; its tape follows the view; switched off, only the
// airspeed and altitude are left. What is on its canvas is read back and held against src/hud.js's own places.
{
  // Green at a place on the HUD's canvas (CSS px, within 2 px), and how much green there is in a band of rows.
  const hudRead = (swungBy) => page.evaluate(async (wantYaw) => {
    const hud = await import('./src/hud.js');
    const canvas = document.getElementById('hud'), scale = canvas.width / canvas.clientWidth;
    const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    const green = (x, y) => { const i = (Math.round(y * scale) * canvas.width + Math.round(x * scale)) * 4; return data[i + 3] > 128 && data[i + 1] > 180 && data[i] < 190 && data[i + 2] < 160; };
    const near = (x, y) => { for (let dx = -2; dx <= 2; dx++) for (let dy = -1; dy <= 1; dy++) if (green(x + dx, y + dy)) return true; return false; };
    const count = (y0, y1) => { let n = 0; for (let y = y0; y < y1; y++) for (let x = 0; x < canvas.clientWidth; x++) if (green(x, y)) n++; return n; };
    const w = canvas.clientWidth, h = canvas.clientHeight, cx = w / 2, cy = h / 2, top = document.getElementById('safe').getBoundingClientRect().top + 8;
    const { reading, look } = window.fsg.picture;
    const focal = hud.focalLength(55, h), reach = w * 0.22;
    const swing = hud.viewHeading(reading.pitch, reading.roll, look.yaw, look.pitch), pointer = hud.tapeX(-swing, focal);
    const centre = hud.magnetic(reading.heading) + swing, marks = hud.tapeMarks(centre, focal, reach, pointer);
    const gaps = marks.slice(1).map((m, k) => (m.x + marks[k].x) / 2).filter((x) => Math.abs(x - pointer) > 12);
    return {
      yaw: look.yaw, wantYaw, swing, pointer, centre, marks: marks.length,
      ticksDrawn: marks.filter((m) => near(cx + m.x, top + 6)).length, gapsClear: gaps.filter((x) => !near(cx + x, top + 6)).length, gaps: gaps.length,
      pointerDrawn: near(cx + pointer - 3, top + 6) && near(cx + pointer + 3, top + 6), middleClear: !near(cx - 3, top + 5) || !near(cx + 3, top + 5),
      topGreen: count(0, 45), middleGreen: count(cy - 12, cy + 12), lowGreen: count(h - 80, h),
    };
  }, swungBy);
  const plain = await hudRead(0);
  check(await visible('#hud') && plain.topGreen > 200 && plain.middleGreen > 200 && plain.lowGreen > 200 && plain.pointerDrawn && plain.ticksDrawn === plain.marks && plain.marks >= 6,
    'the HUD is drawn: the heading tape with its pointer in the middle, the numbers, the rows lower left', `${plain.ticksDrawn} of ${plain.marks} tape marks where src/hud.js puts them; tape centred on ${plain.centre.toFixed(1)} magnetic`);
  if (shots) await page.screenshot({ path: join(shots, 'hud.png') });
  // The view swung 15 degrees left: the tape's middle is the heading the view looks along, and the pointer has gone right with the nose.
  await page.mouse.move(300, 250);
  await page.mouse.down();
  await page.mouse.move(360, 250, { steps: 6 });
  await page.waitForTimeout(300);
  const swung = await hudRead(15);
  if (shots) await page.screenshot({ path: join(shots, 'hud-swung.png') });
  await page.mouse.up();
  await page.waitForFunction(() => window.fsg.picture.look.yaw === 0, null, { timeout: 5000 }).catch(() => {});
  check(Math.abs(swung.yaw - 15) < 1 && Math.abs(swung.centre - (plain.centre - 15)) < 2 && swung.ticksDrawn === swung.marks && swung.gapsClear === swung.gaps && swung.gaps >= 4,
    'with the view swung, the tape\'s middle reads the heading the view looks along, within 2 degrees', `swung ${swung.yaw} deg left: the tape is centred on ${swung.centre.toFixed(1)} (${plain.centre.toFixed(1)} not swung); ${swung.ticksDrawn} of ${swung.marks} marks in place, ${swung.gapsClear} of ${swung.gaps} gaps between them clear`);
  check(swung.pointer > 90 && swung.pointer < 115 && swung.pointerDrawn && swung.middleClear, 'and the pointer has moved with the nose', `${swung.pointer.toFixed(0)} px right of the middle`);
  // The bank scale (issue #55): parked wings level, the pointer is on the 0 tick from behind and with the view dragged
  // well to the side and up. Read from the lines the HUD strokes over one frame (its canvas's own context, listened
  // to and then let go): the pointer is the last small triangle drawn, the arc's 13 ticks the lines just before it.
  const bankRead = () => page.evaluate(() => new Promise((done) => {
    const ctx = document.getElementById('hud').getContext('2d'), names = ['clearRect', 'beginPath', 'moveTo', 'lineTo', 'closePath', 'stroke'];
    let frames = [], paths = [], path = [];
    const own = Object.fromEntries(names.map((k) => [k, ctx[k]]));
    ctx.clearRect = function (...a) { if (paths.length) frames.push(paths); paths = []; return own.clearRect.apply(this, a); };
    ctx.beginPath = function () { path = []; return own.beginPath.call(this); };
    ctx.moveTo = function (x, y) { path.push([x, y]); return own.moveTo.call(this, x, y); };
    ctx.lineTo = function (x, y) { path.push([x, y]); return own.lineTo.call(this, x, y); };
    ctx.closePath = function () { path.closed = true; return own.closePath.call(this); };
    ctx.stroke = function (...a) { paths.push(path); return own.stroke.apply(this, a); };
    requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => {
      for (const k of names) delete ctx[k];
      const frame = frames.at(-1) ?? [], { reading, look } = window.fsg.picture;
      const triangles = frame.flatMap((p, k) => (p.length === 3 && p.closed ? [k] : []));
      const at = triangles.at(-2), ticks = frame.slice(at - 26, at);
      if (at === undefined || ticks.length !== 26 || ticks.some((p) => p.length !== 2 || p.closed)) { done({ drawn: false, roll: reading.roll, look }); return; }
      const top = document.getElementById('safe').getBoundingClientRect().top + 8, radius = Math.min(140, innerHeight / 2 - top - 60);
      const [inner, outer] = ticks[12], len = Math.hypot(outer[0] - inner[0], outer[1] - inner[1]);
      const c = [inner[0] - (radius * (outer[0] - inner[0])) / len, inner[1] - (radius * (outer[1] - inner[1])) / len];
      const onArc = ticks.every((p) => Math.abs(Math.hypot(p[0][0] - c[0], p[0][1] - c[1]) - radius) < 0.01);
      const glass = (p) => (Math.atan2(p[0] - c[0], -(p[1] - c[1])) * 180) / Math.PI;
      const read = ((((glass(frame[at][0]) - glass(inner)) % 360) + 540) % 360) - 180;
      done({ drawn: onArc, read, zero: glass(inner), roll: reading.roll, look });
    })));
  }));
  const behind = await bankRead();
  if (shots) await page.screenshot({ path: join(shots, 'bank-behind.png') });
  await page.mouse.move(450, 200);
  await page.mouse.down();
  await page.mouse.move(290, 260, { steps: 6 });
  await page.waitForTimeout(300);
  const side = await bankRead();
  if (shots) await page.screenshot({ path: join(shots, 'bank-side.png') });
  await page.mouse.up();
  await page.waitForFunction(() => window.fsg.picture.look.yaw === 0 && window.fsg.picture.look.pitch === 0, null, { timeout: 5000 }).catch(() => {});
  check(behind.drawn && side.drawn && Math.abs(side.look.yaw + 40) < 1 && Math.abs(side.look.pitch - 15) < 1 && Math.abs(behind.read - behind.roll) < 1 && Math.abs(side.read - side.roll) < 1,
    'parked, the bank pointer reads the bank, from behind and with the view dragged to the side and up',
    `bank ${behind.roll.toFixed(2)}: the pointer reads ${behind.read?.toFixed(2)} from behind, ${side.read?.toFixed(2)} with the view swung ${(-side.look.yaw).toFixed(0)} deg right and ${side.look.pitch.toFixed(0)} up (the arc's zero turned ${side.zero?.toFixed(1)} deg on the glass)`);
  // Off: only the airspeed and altitude, in the same places. The choice is kept as fsg.hud.
  await page.click('#pause');
  await page.click('#to-settings');
  await page.click('#hud-switch');
  await page.click('#resume');
  await page.waitForTimeout(400);
  const off = await hudRead(0);
  if (shots) await page.screenshot({ path: join(shots, 'hud-off.png') });
  check(off.topGreen === 0 && off.lowGreen === 0 && off.middleGreen > 100 && off.middleGreen < plain.middleGreen && (await page.evaluate(() => localStorage.getItem('fsg.hud'))) === 'off',
    'HUD off: only the airspeed and altitude are drawn, and the choice is kept as fsg.hud', `green: ${off.topGreen} at the top, ${off.middleGreen} across the middle (${plain.middleGreen} with it on), ${off.lowGreen} at the bottom`);
}
// Pause: the picture stops, the Worker rests. Resume catches nothing up.
{
  // The tap and the count of frames at that moment, in one go: this browser draws slowly, and a count read a moment before the tap would be stale.
  const atTap = await page.evaluate(() => { document.getElementById('pause').click(); return window.fsg.picture.frames; });
  const m = await menuOf(page), said = await statusOf(page);
  check((await app.mode()) === 'paused' && isPaused(m) && said.title === 'Paused' && said.line === 'F-4C', 'the pause button opens the menu on its map, whatever tab was open before (Settings): "Paused", "F-4C"; Recenter, Resume and New flight live, Resume the bright one', `${JSON.stringify(m)}; "${said.title}" "${said.line}"`);
  await page.waitForFunction(() => window.fsg.picture.resting, null, { timeout: 15000 }).catch(() => {});
  const stopped = await app.flight();
  check(stopped.resting && stopped.frames - atTap <= 30, 'paused, the picture stops within 30 frames', `${stopped.frames - atTap} frames after the tap`);
  box = await text('#dev');
  check(overlaySays(box, 'paused') && /\(least [1-9]/.test(box), 'on the menu the overlay keeps the flight\'s numbers, for a screenshot', box.replace(/\n/g, ' | '));
  overlayPlaces.paused = await overlayAt(page);
  if (shots) await page.screenshot({ path: join(shots, 'paused.png') });
  await page.waitForTimeout(3000);
  const held = await app.flight();
  check(held.states === stopped.states && held.time === stopped.time && held.frames === stopped.frames, 'for three seconds the Worker posts nothing and no frame is drawn', `${held.states} states`);
  await page.click('#resume');
  await page.waitForTimeout(1000);
  const resumed = await app.flight();
  const moved = resumed.time - held.time;
  check((await app.mode()) === 'flying' && moved > 0.3 && moved < 1.8, 'Resume carries on from where it stopped: the three seconds are not caught up', `${moved.toFixed(2)} s of the flight's own time in the second after Resume`);
  // The overlay's numbers are the whole flight's: they carry on across the pause, the worst of each kept.
  check(resumed.steps > held.steps && resumed.seconds > held.seconds && resumed.seconds - held.seconds < 1.8 && resumed.behindMostMs >= held.behindMostMs && resumed.leastFps <= held.leastFps && resumed.leastFps > 0,
    'the flight\'s numbers carry on across the pause, and the pause itself is not counted', `${held.steps} steps in ${held.seconds.toFixed(2)} s before, ${resumed.steps} in ${resumed.seconds.toFixed(2)} s after; least ${held.leastFps.toFixed(1)} then ${resumed.leastFps.toFixed(1)} frames a second`);
}
// New flight from a pause: a new flight, parked on the numbers again, and straight into it.
{
  const before = await app.flight();
  await page.click('#pause');
  await page.click('#new-flight');
  await page.waitForFunction((n) => window.fsg.picture.flight > n && window.fsg.picture.flying && window.fsg.picture.states > 0, before.flight, { timeout: 5000 }).catch(() => {});
  const again = await app.flight();
  check((await app.mode()) === 'flying' && again.flight === before.flight + 1 && parked(again) && again.time < before.time && again.pictureTime <= again.time && again.pictureTime >= 10,
    'New flight from a pause parks it on the numbers again, in a new flight, and no moment of the old one is shown', `flight ${again.flight}: ${where(again)}; its own time ${again.time.toFixed(2)} s`);
}
// The app is hidden while a restart is being made: the new flight waits on the pause screen, held.
{
  const before = await app.flight();
  await page.click('#pause');
  await page.evaluate(() => {
    document.getElementById('new-flight').click();   // the tap; the new flight is asked for, and is not there yet
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForFunction((n) => window.fsg.picture.flight > n, before.flight, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(500);
  const waiting = await app.flight();
  check((await app.mode()) === 'paused' && waiting.flight === before.flight + 1 && !waiting.flying && waiting.states === 0 && isPaused(await menuOf(page)),
    'hidden while the new flight is made: it waits on the menu, paused', `flight ${waiting.flight}, ${waiting.states} states, mode ${await app.mode()}`);
  await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
  await page.click('#resume');
  check((await app.mode()) === 'flying', 'and Resume flies it');
}
// Losing focus pauses the flight, as leaving the app does (Wings 6542a06): the Worker rests, and only Resume flies on.
{
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.waitForTimeout(500);
  const stopped = await app.flight();
  await page.waitForTimeout(1000);
  const held = await app.flight();
  check((await app.mode()) === 'paused' && isPaused(await menuOf(page)) && held.states === stopped.states && held.time === stopped.time,
    'the app loses focus: the menu within half a second, and the Worker posts nothing more', `${held.states} states`);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await page.waitForTimeout(300);
  check((await app.mode()) === 'paused', 'focus coming back does not fly it on');
  // Losing focus while a restart is being made: the new flight waits on the pause screen, held.
  const before = await app.flight();
  await page.evaluate(() => {
    document.getElementById('new-flight').click();   // the tap; the new flight is asked for, and is not there yet
    window.dispatchEvent(new Event('blur'));
  });
  await page.waitForFunction((n) => window.fsg.picture.flight > n, before.flight, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(500);
  const waiting = await app.flight();
  check((await app.mode()) === 'paused' && waiting.flight === before.flight + 1 && !waiting.flying && waiting.states === 0 && isPaused(await menuOf(page)),
    'focus lost while the new flight is made: it waits on the menu, paused', `flight ${waiting.flight}, ${waiting.states} states, mode ${await app.mode()}`);
  await page.click('#resume');
  check((await app.mode()) === 'flying', 'and Resume flies it');
}
// A hidden page pauses the flight, and it stays paused when the page comes back.
{
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  const hidden = await app.mode();
  await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
  check(hidden === 'paused' && (await app.mode()) === 'paused' && isPaused(await menuOf(page)), 'a hidden page pauses the flight; it resumes only from the menu');
  await page.click('#resume');
}
await page.click('#pause');

// 4. With the network off, a reload still works, the switch is still on, and the game starts and flies.
await context.setOffline(true);
await page.reload();
check((await text('#version')) === version && onTheMap(await menuOf(page)), 'offline: a reload still opens the app');
await pictureIs('offline');
check(await visible('#dev'), 'the Debug overlay switch is still on after a reload');
overlayPlaces.start = await overlayAt(page);
check((await page.getAttribute('#hud-switch', 'aria-checked')) === 'false', 'and the HUD switch is still off after a reload');
await page.evaluate(() => document.getElementById('hud-switch').click());
check((await page.getAttribute('#hud-switch', 'aria-checked')) === 'true' && (await page.evaluate(() => localStorage.getItem('fsg.hud'))) === 'on', 'switched on again, it says so');
check(await app.ready(), 'offline: New flight is ready');
{
  const offlineHawaii = await page.evaluate(() => window.fsg.hawaii);
  check(Math.abs(offlineHawaii.eightRFt - 10.7) <= 0.1 && overlaySays(await text('#dev'), 'parked'), 'offline: nothing is wrong on the overlay, Hawaii is all on the device, and the Worker reads 8R from its store all the same',
    `${offlineHawaii.eightRFt?.toFixed(3)} ft`);
}
js = await app.jsbsim();
check(!js.error && js.build === 'weh', 'offline: JSBSim starts in its Worker all the same', js.error ?? js.says);
check(await app.fly(), 'offline: New flight shows the flight within 3 s');
await page.waitForTimeout(2000);
f = await app.flight();
check(parked(f) && f.missing === 0 && Math.abs(f.stepsPerSecond - 120) < 1.2, 'offline: the game runs in the Worker all the same', `${where(f)}; ${f.stepsPerSecond.toFixed(1)} steps a second`);
await context.setOffline(false);

// 5. Portrait shows the rotate screen, and pauses the flight.
await page.setViewportSize({ width: 393, height: 852 });
check(await visible('#rotate') && (await text('#rotate h1')) === 'Rotate your device' && (await text('#rotate p')) === 'If it won\'t turn, turn off rotation lock.', 'portrait shows the rotate screen, in its few words');
if (shots) await page.screenshot({ path: join(shots, 'rotate.png') });
check((await app.mode()) === 'paused', 'and pauses the flight');
await page.setViewportSize({ width: 852, height: 393 });
check(!(await visible('#rotate')) && (await app.mode()) === 'paused' && isPaused(await menuOf(page)), 'landscape takes it away, and the flight waits on the menu');

// 6. A newer version is offered, not taken; the tap takes it. (The menu asks the server for a new sw.js when it opens.)
next = `${version}-next`;
sheets.length = 0;
await page.click('#resume');
await page.click('#pause');
const dotted = await page.waitForFunction(() => document.getElementById('dot').checkVisibility(), null, { timeout: 15000 }).then(() => true, () => false);
check(dotted && !(await visible('#update')), 'a newer version is waiting: a dot on the Settings tab, and nothing on the map');
await page.click('#to-settings');
check((await text('#update')) === 'New version, tap to update' && await visible('#update'), 'and it is offered in Settings');
check((await page.evaluate(() => window.fsg.version)) === version, 'and nothing changes until it is tapped', `still ${version}`);
await Promise.all([page.waitForEvent('load'), page.click('#update')]);
await page.waitForFunction(() => window.fsg !== undefined);
check((await text('#version')) === next, 'the tap takes the update', next);
const after = await page.evaluate(() => caches.keys());
check(after.sort().join() === `fsg-${next},fsg-hawaii`, 'the old cache is gone, the new one is in, and Hawaii\'s store is still there', after.join(', '));
check(!(await visible('#dot')) && await page.evaluate(() => document.getElementById('update').hidden), 'and the offer is gone, with its dot');
// That update was taken in the middle of a flight (paused, the Worker holding it): the fast build had started
// long before, so the launch after it starts the fast build, as any launch does. (On the owner's phone the
// launch after each of two updates once said "fallback build"; docs/milestones/1.md has what was found.)
await app.ready();
js = await app.jsbsim();
check(!js.error && js.build === 'weh' && !(await text('#dev')).includes('JSBSim'), 'after an update taken in mid-flight, JSBSim starts on the fast build', js.error ?? js.says);
// Milestone 4, pull request 5: an update leaves Hawaii on the device. Nothing of it is fetched again, and the Worker reads it.
check(sheets.length === 0 && Math.abs((await page.evaluate(() => window.fsg.hawaii.eightRFt)) - 10.7) <= 0.1, 'after taking the update no sheet of Hawaii is fetched, and the Worker reads 8R from the store',
  `${sheets.length} sheets fetched`);

}

// 7. The fallback. Fresh visits with no service worker, so the fast build can be made to fail.
if (part(7)) {
  // (a) The fast build does not start: the app falls back to the second build by itself, and says why.
  const broken = await f4cContext({ viewport: { width: 852, height: 393 }, serviceWorkers: 'block', permissions: MOTION });
  await broken.route('**/fdm-weh.wasm', (route) => route.abort());
  const p = await broken.newPage();
  await p.addInitScript(() => { try { localStorage.setItem('fsg.dev', 'on'); } catch { /* not yet on the page's origin */ } });
  await p.goto(base);
  await on(p).ready();
  const r = await on(p).jsbsim();
  const b = await settledBox(p);
  check(!r.error && r.build === 'jseh' && overlaySays(b, 'parked', `${NOT_OFFLINE}JSBSim fallback build: [^\n]+\n`), 'the fast build fails to start: the fallback build runs', r.error ?? r.says);
  check(/^JSBSim fallback build: the fast build did not start \(.+\)$/m.test(b), 'and the overlay has a line for it, which says why: the fast build did not start', b.split('\n').find((line) => line.includes('fallback build')));
  check((await p.evaluate(() => localStorage.getItem('fsg.fdmStarting'))) === null, 'and the marker is cleared');
  check((await on(p).fly()) && parked(await on(p).flight()), 'and it flies on the fallback build', where(await on(p).flight()));
  await broken.close();

  // (b) The marker is still set from a launch that died while starting the fast build: straight to the fallback.
  const died = await f4cContext({ viewport: { width: 852, height: 393 }, serviceWorkers: 'block', permissions: MOTION });
  const q = await died.newPage();
  const asked = [];
  q.on('request', (request) => { if (request.url().includes('/dist-wasm/')) asked.push(request.url().split('/').pop()); });
  await q.addInitScript(() => {
    if (sessionStorage.getItem('test.once')) return;   // only before the first load
    sessionStorage.setItem('test.once', '1');
    localStorage.setItem('fsg.dev', 'on');
    localStorage.setItem('fsg.fdmStarting', 'weh');
  });
  await q.goto(base);
  await on(q).ready();
  const r2 = await on(q).jsbsim();
  check(!r2.error && r2.build === 'jseh' && !asked.some((name) => name.startsWith('fdm-weh')), 'a marker left by a launch that died: straight to the fallback build', `fetched ${asked.join(', ')}`);
  const b2 = await q.locator('#dev').textContent();
  check(b2.includes('\nJSBSim fallback build: the launch before this stopped while the fast build was starting\n'), 'and its line says why: the launch before stopped while the fast build was starting', b2.split('\n').find((line) => line.includes('fallback build')));
  check((await q.evaluate(() => localStorage.getItem('fsg.fdmStarting'))) === null, 'and the next launch will try the fast build again');
  await q.reload();
  await on(q).ready();
  check((await on(q).jsbsim()).build === 'weh' && overlaySays(await settledBox(q), 'parked', NOT_OFFLINE), 'which it does, and the line is gone');
  await died.close();

  // (c) The Worker's own file fails to load, and fails while the aircraft files are still on their way.
  //     Neither build can start: the app must say so, not sit waiting, and Restart must try again.
  const noWorker = await f4cContext({ viewport: { width: 852, height: 393 }, serviceWorkers: 'block', permissions: MOTION });
  await noWorker.route('**/src/sim/worker.js', (route) => route.abort());
  await noWorker.route('**/aircraft/f4c/**', async (route) => { await new Promise((done) => setTimeout(done, 400)); await route.continue(); });   // the F-4C's files (the Cessna's were in jsbsim-data/ until 0.0.19)
  const w = await noWorker.newPage();
  await w.addInitScript(() => { try { localStorage.setItem('fsg.dev', 'on'); } catch { /* not yet on the page's origin */ } });
  // Motion access has not been given on this visit: the page counts how often it is asked for, and allows it.
  await w.addInitScript(() => { window.asked = 0; DeviceOrientationEvent.requestPermission = () => { window.asked++; return Promise.resolve('granted'); }; });
  await w.goto(base);
  const settled = await w.waitForFunction(() => window.fsg.jsbsim !== null, null, { timeout: 20000 }).then(() => true, () => false);
  const r3 = settled ? await on(w).jsbsim() : null;
  const b3 = await w.locator('#dev').textContent();
  const said3 = await statusOf(w), menu3 = await menuOf(w);
  check(settled && typeof r3.error === 'string' && b3.includes(`JSBSim did not start: ${r3?.error}`) && onTheMap(menu3) && errorScreen(said3, r3?.error) && said3.long && menu3.newFlight && !menu3.resume && menu3.bright === 'new-flight',
    'the Worker itself fails to load: the screen says so in a few words and what to do, and the error\'s own words are on the overlay', settled ? b3.replaceAll('\n', ' | ') : `stuck at: ${b3.replaceAll('\n', ' | ')}`);
  if (shots) await w.screenshot({ path: join(shots, 'error-start.png') });
  overlayPlaces.crashed = await overlayAt(w);
  check((await w.evaluate(() => localStorage.getItem('fsg.fdmStarting'))) === null, 'and the marker is cleared');
  if (settled) {
    await noWorker.unroute('**/src/sim/worker.js');
    await w.click('#new-flight');
    await w.waitForFunction(() => window.fsg.mode === 'flying' && window.fsg.picture.states > 0, null, { timeout: 60000 }).catch(() => {});
    check((await on(w).jsbsim())?.build === 'weh' && parked(await on(w).flight()), 'New flight tries again, and now it starts and flies');
    check(await boxSays(w, '^JSBSim', false, 5000) && overlaySays(await settledBox(w), 'flying', NOT_OFFLINE), 'and the line that said it did not start is gone', (await w.locator('#dev').textContent()).replaceAll('\n', ' | '));
    check((await w.evaluate(() => window.asked)) === 1, 'and that tap, the first to fly, asked for motion access', `asked ${await w.evaluate(() => window.asked)} time(s)`);
    await w.click('#pause');
    await w.click('#new-flight');
    await w.waitForFunction(() => window.fsg.mode === 'flying' && window.fsg.picture.states > 0, null, { timeout: 10000 }).catch(() => {});
    check((await w.evaluate(() => window.asked)) === 1 && (await on(w).mode()) === 'flying', 'a later New flight does not ask again');
  }
  await noWorker.close();
}

// 8. A Worker made to fail in mid-flight: the crashed screen, and Restart gives a parked airplane in a fresh
//    Worker. Its own page, so that the error it makes is not counted above.
if (part(8)) {
  const failing = await f4cContext({ viewport: { width: 852, height: 393 }, serviceWorkers: 'block', permissions: MOTION });
  const g = await failing.newPage();
  await g.addInitScript(() => { try { localStorage.setItem('fsg.dev', 'on'); } catch { /* not yet on the page's origin */ } });
  await g.goto(base);
  await on(g).ready();
  await on(g).fly();
  await g.waitForTimeout(1000);
  const first = g.workers()[0];
  check(g.workers().length === 1 && (await on(g).mode()) === 'flying', 'a Worker is running the flight');
  await first.evaluate(() => { setTimeout(() => { throw new Error('made to fail'); }, 0); });
  const shown = await g.waitForFunction(() => window.fsg.mode === 'crashed', null, { timeout: 10000 }).then(() => true, () => false);
  const said = await statusOf(g), menu8 = await menuOf(g);
  const box8 = await g.locator('#dev').textContent();
  check(shown && onTheMap(menu8) && menu8.newFlight && !menu8.resume && errorScreen(said, 'made to fail') && box8.includes('stopped: the Worker failed: Uncaught Error: made to fail'),
    'the Worker is made to fail: the screen says so in a few words and what to do, and the Worker\'s own error is on the overlay', `"${said.title}" "${said.line}" | ${box8.split('\n').find((l) => l.startsWith('stopped'))}`);
  if (shots) await g.screenshot({ path: join(shots, 'error-flight.png') });
  await g.click('#new-flight');
  await g.waitForFunction(() => window.fsg.mode === 'flying' && window.fsg.picture.states > 0, null, { timeout: 60000 }).catch(() => {});
  const again = await on(g).flight();
  check((await on(g).mode()) === 'flying' && parked(again) && g.workers().length === 1 && g.workers()[0] !== first && (await on(g).jsbsim()).build === 'weh',
    'New flight: a fresh Worker on the fast build, and a parked airplane again', where(again));
  check(await boxSays(g, '^stopped', false, 5000), 'and the overlay\'s "stopped" line is gone', (await g.locator('#dev').textContent()).replaceAll('\n', ' | '));
  await failing.close();
}

// 9. The app goes away in mid-flight, with time running (the pilot closes the app): the fast build had started
//    long before, so the next launch must use it again, not the fallback. Found on the owner's phone at 0.0.5.
if (part(9)) {
  const leaving = await f4cContext({ viewport: { width: 852, height: 393 }, serviceWorkers: 'block', permissions: MOTION });
  const g = await leaving.newPage();
  await g.addInitScript(() => { try { localStorage.setItem('fsg.dev', 'on'); } catch { /* not yet on the page's origin */ } });
  await g.goto(base);
  await on(g).ready();
  await on(g).fly();
  await g.waitForTimeout(1500);
  check((await on(g).mode()) === 'flying' && (await on(g).flight()).states > 60, 'the flight is running in the Worker when the app goes away');
  await g.reload();
  await on(g).ready();
  const r = await on(g).jsbsim();
  const b = await g.locator('#dev').textContent();
  check(!r.error && r.build === 'weh' && b.includes('JSBSim 1.3.3   wasm exceptions\n'), 'the launch after a reload in mid-flight says "wasm exceptions"', r.error ?? r.says);
  await leaving.close();
}

// 10. The controls (pull request 7): flown on the screen's own controls with a made-up tilt. Chromium has no
//     tilt sensor, so the page is sent the same orientation events a device sends, sixty a second.
//     Since milestone 3, pull request 8, the airplane is the F-4C, and these are that pull request's lines
//     (docs/milestones/3.md, PR 8): until 0.0.19 they were flown on the Cessna, with its own numbers.
if (part(10)) {
  const F4C_STANDING_FT = 6.403;   // src/sim/aircraft/f4c.js, standingFt: its centre of gravity above the runway, parked
  const flown = await f4cContext({ viewport: { width: 852, height: 393 }, serviceWorkers: 'block', permissions: MOTION });
  const c = await flown.newPage();
  const errs = [];
  c.on('pageerror', (error) => errs.push(String(error)));
  c.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await c.addInitScript(() => { try { localStorage.setItem('fsg.dev', 'on'); } catch { /* not yet on the page's origin */ } });
  // What the HUD writes: every text it draws on its canvas in a frame, kept for the last whole frame (it clears the canvas to start each).
  await c.addInitScript(() => {
    window.hudSays = [];
    let drawing = [];
    const { clearRect, fillText } = CanvasRenderingContext2D.prototype;
    CanvasRenderingContext2D.prototype.clearRect = function (...args) { if (this.canvas.id === 'hud') { window.hudSays = drawing; drawing = []; } return clearRect.apply(this, args); };
    CanvasRenderingContext2D.prototype.fillText = function (words, ...args) { if (this.canvas.id === 'hud') drawing.push(String(words)); return fillText.call(this, words, ...args); };
  });
  await c.goto(base);
  // The made-up device (above): held in landscape, leaning back 15 degrees, then tipped `back` (top edge toward the
  // pilot) and turned `clockwise`, in degrees. The sums are tests/tilt.test.js's, from the sensor's definition.
  await c.evaluate(madeUpDevice);
  const hold = (back, clockwise) => c.evaluate(([b, cw]) => { window.held = cw === 'level' ? { back: b, clockwise: window.held.clockwise, level: true } : { back: b, clockwise: cw }; }, [back, clockwise]);
  const now = () => c.evaluate(() => ({ ...window.fsg.picture, stick: window.fsg.stick, pilot: window.fsg.pilot, touchdown: window.fsg.touchdown, mode: window.fsg.mode, hudSays: window.hudSays }));
  const until = (test, arg, timeout = 90000) => c.waitForFunction(test, arg, { timeout, polling: 50 }).then(() => true, () => false);
  const shown = (selector) => c.locator(selector).isVisible();
  const says = (selector) => c.locator(selector).textContent();
  const pressed = async (selector) => (await c.getAttribute(selector, 'aria-pressed')) === 'true';   // the button white: down, out or on
  // The owner's pictures: taken with the debug overlay's box out of the way for the moment, so the airplane shows.
  const shot = async (name) => {
    if (!shots) return;
    await c.evaluate(() => { document.getElementById('dev').style.visibility = 'hidden'; });
    await c.screenshot({ path: join(shots, name) });
    await c.evaluate(() => { document.getElementById('dev').style.visibility = ''; });
  };
  // The plumes' pictures (milestone 3, PR 9), at an iPhone's own sharpness: the page is shown at two pixels a point for the
  // moment (the app draws at up to 2, src/flight.js), and put back at one, at which this script's other lines are run.
  const cdp = await flown.newCDPSession(c);
  const sharpShot = async (name) => {
    if (!shots) return;
    await c.evaluate(() => { document.getElementById('dev').style.visibility = 'hidden'; });
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 852, height: 393, deviceScaleFactor: 2, mobile: false });
    await c.waitForTimeout(800);
    writeFileSync(join(shots, name), Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 852, height: 393, deviceScaleFactor: 1, mobile: false });
    await c.evaluate(() => { document.getElementById('dev').style.visibility = ''; });
  };
  await on(c).ready();

  // The picture reaches all four edges (#64), on the start screen and after the phone is turned to portrait and back.
  const edges = () => c.evaluate(() => { const r = document.getElementById('view').getBoundingClientRect(), b = document.body.getBoundingClientRect();
    return { off: Math.max(Math.abs(r.left), Math.abs(r.top), Math.abs(r.right - innerWidth), Math.abs(r.bottom - innerHeight), Math.abs(b.bottom - innerHeight)), size: `${innerWidth} x ${innerHeight}` }; });
  const startEdges = await edges(), was = c.viewportSize();
  await c.setViewportSize({ width: was.height, height: was.width });
  await c.waitForTimeout(300);
  await c.setViewportSize(was);
  await c.waitForTimeout(300);
  const turnedEdges = await edges();
  check(startEdges.off < 0.5 && turnedEdges.off < 0.5, 'the picture and the page reach all four edges of the screen, at the start and after a turn to portrait and back (#64)',
    `${startEdges.off.toFixed(1)} px off at the start, ${turnedEdges.off.toFixed(1)} px after the turn, at ${turnedEdges.size}`);

  // What is on the screen: Gear, the flap rocker (Up and Dn with the indicator between them), Boards and Brakes, each saying only its name, in
  // title case, and white when down, out or on (the owner, 7 December 2026); the throttle's groove and knob; the rudder slider.
  check(await on(c).fly(), 'New flight: motion is allowed (Chromium does not ask), and the flight is on screen');
  const buttons = await c.evaluate(() => [...document.querySelectorAll('#toggles button')].filter((b) => b.getClientRects().length > 0).map((b) => b.textContent || b.getAttribute('aria-label')));
  const reads = () => says('#flaps-reads');
  const states = [await pressed('#gear'), await pressed('#speedbrake'), await pressed('#brake')];
  check(buttons.join(', ') === 'Gear, Flaps up, Flaps down, Boards, Brakes' && (await reads()) === '1/2' && !(await shown('#flaps')) && [buttons[0], ...buttons.slice(3)].every((b) => /^[A-Z][a-z]+$/.test(b)) && states.join() === 'true,false,true' && (await shown('#rudder')),
    'the F-4C shows Gear, the flap rocker (its chevrons up and down, and between them "1/2", its takeoff setting), Boards and Brakes, each its name alone in title case and each because it has the thing; Gear and Brakes white (down, on), Boards see-through (in); and the rudder slider',
    `${buttons.join(', ')}; the indicator reads "${await reads()}"; gear, boards, brakes pressed: ${states.join(', ')}; the slider ${(await shown('#rudder')) ? 'shown' : 'NOT SHOWN'}`);
  const insideSafe = await c.evaluate(() => {
    const safe = document.getElementById('safe').getBoundingClientRect();
    return [...document.querySelectorAll('#toggles button, #flaps-reads, #throttle, #pause, #rudder')].filter((b) => b.getClientRects().length > 0).every((b) => { const r = b.getBoundingClientRect(); return r.left >= safe.left && r.right <= safe.right && r.top >= safe.top && r.bottom <= safe.bottom; });
  });
  check(insideSafe, 'every button, the indicator, the throttle, the pause button and the rudder slider are inside the safe area');
  // The buttons' width (#70): one width for all, set by the widest name. Every button's name sits on one line with at least
  // 8 px to spare each side (the owner, 7 December 2026: 64 points wide; 12 px before); the buttons are narrower than the 101 px they were with their states in words (0.0.40); the
  // column's right edge is 14 px from the screen's, where it was; and the indicator is in the middle of the lever.
  const fits = await c.evaluate(() => {
    const shown = [...document.querySelectorAll('#toggles button')].filter((b) => b.getClientRects().length > 0 && b.textContent);   // the rocker's halves carry chevrons, not words
    const widths = shown.map((b) => b.getBoundingClientRect().width), labels = [];
    for (const b of shown) {
      const was = b.textContent, height = b.getBoundingClientRect().height;
      for (const label of [was]) {
        b.textContent = label;
        const range = document.createRange();
        range.selectNodeContents(b);
        const box = b.getBoundingClientRect(), words = range.getBoundingClientRect();
        labels.push({ label, lines: range.getClientRects().length, spare: Math.min(words.left - box.left, box.right - words.right), same: box.height === height && box.width === widths[0] });
      }
      b.textContent = was;
    }
    const lever = document.getElementById('flap-lever').getBoundingClientRect(), pill = document.getElementById('flaps-reads').getBoundingClientRect();
    return { widths, labels, right: innerWidth - document.getElementById('toggles').getBoundingClientRect().right, middle: (pill.left + pill.right) / 2 - (lever.left + lever.right) / 2 };
  });
  const widest = Math.max(...fits.widths);
  check(fits.widths.every((w) => w === fits.widths[0]) && widest < 101 && fits.labels.length === 3 && fits.labels.every((k) => k.lines === 1 && k.spare >= 7.5 && k.same) && Math.abs(fits.right - 14) < 0.5 && Math.abs(fits.middle) < 0.5,
    'the buttons are one width, set by the widest name (#70): every button\'s name fits on one line with 8 px to spare each side, the buttons are narrower than the 101 px they were, the column\'s right edge stays 14 px in, and the indicator sits in the middle of the lever',
    `${widest.toFixed(1)} px wide (was 101); ${fits.labels.map((k) => `"${k.label}" ${k.spare.toFixed(1)} px to spare${k.lines === 1 ? '' : `, ${k.lines} LINES`}${k.same ? '' : ', THE BUTTON CHANGED SIZE'}`).join('; ')}${fits.widths.every((w) => w === fits.widths[0]) ? '' : `; NOT ONE WIDTH: ${fits.widths.join(', ')}`}; right edge ${fits.right.toFixed(1)} px in; the indicator ${fits.middle.toFixed(1)} px off the middle`);
  const groove = async () => c.evaluate(() => {
    const box = (q) => document.querySelector(q).getBoundingClientRect();
    const track = box('#throttle .track'), thumb = box('#throttle .thumb'), rail = box('#throttle .rail'), stripes = document.querySelector('#throttle .ab');
    // The groove's ends as the knob meets them: the middles of its rounded ends (0.0.41; its very ends before).
    return { width: track.width, top: track.top + track.width / 2, bottom: track.bottom - track.width / 2, rail: { top: rail.top, height: rail.height }, knob: thumb.top + thumb.height / 2, knobHeight: thumb.height,
      stripes: !stripes.hidden && stripes.getBoundingClientRect().height > 0, colour: getComputedStyle(document.querySelector('#throttle .thumb')).backgroundColor, burner: document.getElementById('throttle').classList.contains('burner') };
  });
  // The model's part is exactly where JSBSim had it in the state the frame was drawn from (within the clip's last millionth). And
  // that state is recent: JSBSim's part has moved on since then by no more than 0.05 of its whole travel, which is the boards'
  // travel (the quickest of the slow parts, 1.5 s end to end) in this browser's two frames at about 20 a second (headless
  // Chromium draws in software). (First written as 0.02, a frame at 60 a second: wrong for this browser; it failed once at 0.022.)
  const follows = (p, part) => Math.abs(p.model[part] - p.drawn[part]) < 1e-5 && Math.abs(p.drawn[part] - p.surfaces[part]) <= 0.05;
  const ORANGE = 'rgb(255, 159, 10)';   // Wings' afterburner knob (style.css, .throttle.burner .thumb)
  const idle = await groove();
  check(idle.width === 14 && Math.abs(idle.knob - idle.bottom) <= 1 && idle.knobHeight > idle.width && idle.stripes && !idle.burner && idle.colour !== ORANGE,
    'the throttle: a 14 px groove, the knob over its end at idle and white, and the caution stripes of an airplane with an afterburner', `groove ${idle.width} px wide; the knob's middle ${Math.abs(idle.knob - idle.bottom).toFixed(1)} px from its foot, ${idle.colour}; stripes ${idle.stripes}`);
  const parkedNow = await now();
  check(parked(parkedNow) && parkedNow.hudSays.includes('IDLE'), 'on the numbers: gear down, flaps at 1/2, boards in, brakes on, engines at idle, and the HUD reads IDLE, its engines settled at idle (milestone 6.5, pull request 6: from 0.0.60 to 0.0.63 "RPM 53%")', `${where(parkedNow)}; the HUD writes ${parkedNow.hudSays.filter((w) => /IDLE|MIL|AB|%/.test(w)).join(', ')}`);
  await shot('f4c-start.png');

  // A takeoff: Brakes off and the throttle slid to the top. Until version 0.0.28 it was the plan's PR 8 line, flown on the NASA
  // F-4C: from 100 knots the device tipped back 20 degrees, eased at liftoff to 3.5. Since then it is the F-4C's own way, as part
  // 12 flies it: from 100 knots the device tipped full back (27 degrees; 25 is all of the stick) until every wheel is off the
  // runway, then eased to 4.3 degrees back (a tenth of the stick) with the wings held level, and the gear raised.
  // Returns what it found.
  // The Brakes button as the page shows it: faded where it does nothing (aria-disabled, which style.css fades), white if the brakes are on.
  const brakes = () => c.evaluate(() => { const b = document.getElementById('brake'); return { dead: b.getAttribute('aria-disabled') === 'true', white: b.getAttribute('aria-pressed') === 'true', opacity: Number(getComputedStyle(b).opacity), on: window.fsg.pilot.brake, wheelsDown: window.fsg.picture.wheelsDown }; });
  const parkedBrakes = await brakes();
  const takeOff = async ({ gearUp = false, afterburnerShot = false } = {}) => {
    await c.click('#brake');
    const knob = await c.locator('#throttle .thumb').boundingBox();
    await c.mouse.move(knob.x + knob.width / 2, knob.y + knob.height / 2);
    await c.mouse.down();
    await c.mouse.move(knob.x + knob.width / 2, 2, { steps: 10 });
    await c.mouse.up();
    const rolling = await until(() => window.fsg.picture.groundKt > 5, null, 20000);
    // The afterburner lights once the engines are at MIL speed (the aircraft file waits for 97%): then the HUD reads AB.
    const lit = await until(() => { const p = window.fsg.picture; return p.engines.afterburner.every((x) => x === 1) && window.hudSays.some((w) => w.startsWith('AB ')); }, null, 20000);
    const inBurner = { ...(await groove()), ...(await now()) };
    if (afterburnerShot) await shot('f4c-afterburner.png');
    await until(() => window.fsg.picture.knots >= 100, null, 60000);
    await hold(27, 0);
    await until(() => window.fsg.stick.pitch === 1, null, 3000);
    const from = await now();
    const off = await until(() => window.fsg.picture.wheelsDown === 0, null, 30000);
    const liftoff = await now();
    await hold(4.3, 'level');
    let gear = null;
    if (gearUp) {
      const clicked = Date.now();
      await c.click('#gear');
      await c.waitForTimeout(1000);
      const moving = await now();
      await shot('f4c-airborne.png');
      const up = await until(() => window.fsg.picture.model.gear < 1e-5 && window.fsg.picture.surfaces.gear === 0, null, 6000);
      gear = { moving, up, seconds: (Date.now() - clicked) / 1000, says: await says('#gear'), white: await pressed('#gear') };
    }
    return { rolling, lit, inBurner, from, off, liftoff, gear };
  };
  const first = await takeOff({ gearUp: true, afterburnerShot: true });
  // In the air in full afterburner, the plumes as they are drawn.
  {
    const air = await now();
    check(air.wheelsDown === 0 && air.engines.afterburner.every((x) => x === 1) && air.plumes.length === 2 && air.plumes.every((p) => p.lit && p.lengthM === 4.5),
      'in the air in full afterburner both plumes show, at full length', air.plumes.map((p) => (p.lit ? `lit, ${p.lengthM} m` : 'out')).join(' and '));
  }
  // The Brakes button with no weight on the wheels (milestone 5, pull request 5; issue #111): faded, as the Trim button is on the
  // ground, and a tap changes nothing. On its wheels, before the takeoff and after Restart (below), it is not faded.
  {
    const before = await brakes();
    await c.click('#brake', { force: true });   // a finger taps it all the same; Playwright by itself waits for a button that says it is disabled
    await c.waitForTimeout(300);
    const tapped = await brakes();
    check(!parkedBrakes.dead && parkedBrakes.opacity === 1 && parkedBrakes.white && parkedBrakes.on === true && parkedBrakes.wheelsDown === 3, 'parked on its wheels the Brakes button is not faded, and white: the brakes are on',
      JSON.stringify(parkedBrakes));
    check(before.wheelsDown === 0 && before.dead && Math.abs(before.opacity - 0.4) < 1e-6 && !before.white && before.on === false, 'with no wheel on the ground the Brakes button is faded (0.4), and still see-through: the brakes were left off (#111)',
      JSON.stringify(before));
    check(tapped.wheelsDown === 0 && tapped.dead && tapped.on === before.on && tapped.white === before.white, 'and a tap on it changes nothing: the brakes are as they were left', JSON.stringify(tapped));
  }
  const b = first.inBurner;
  check(!(await pressed('#brake')) && b.pilot.throttle === 1 && Math.abs(b.knob - b.top) <= 1 && b.burner && b.colour === ORANGE && first.lit && first.rolling,
    'Brakes off (see-through) and the throttle slid to the top: the knob covers the groove\'s top and is orange above MIL, the HUD reads AB, and it rolls',
    `throttle ${b.pilot.throttle}; the knob's middle ${Math.abs(b.knob - b.top).toFixed(1)} px from the groove's top, ${b.colour}; the HUD writes "${b.hudSays.find((w) => w.startsWith('AB')) ?? b.hudSays.filter((w) => /IDLE|MIL|RPM|%/.test(w)).join(', ')}"; afterburners ${b.engines.afterburner.join(', ')}; ${b.groundKt.toFixed(0)} kt over the ground`);
  // Retired in version 0.0.28: "flaps at 1/2, full afterburner, tipped back 20 degrees from 100 knots: it lifts off between 150
  // and 190 knots", the NASA F-4C's takeoff. The F-4C's own line, full back tilt eased after liftoff, off between 150 and 190
  // knots, is part 12's. What this takeoff did is reported.
  const liftoffKt = first.liftoff.knots;
  check(first.off, 'the takeoff: every wheel off the runway');
  console.log(`     reported: tipped full back at ${first.from.knots.toFixed(1)} kt (stick ${first.from.stick.pitch.toFixed(2)} back as held); every wheel off at ${liftoffKt.toFixed(1)} kt, ${(first.liftoff.aboveGroundFt - F4C_STANDING_FT).toFixed(1)} ft up, nose ${first.liftoff.reading.pitch.toFixed(1)} degrees up, flaps ${first.liftoff.surfaces.flaps}`);
  const g = first.gear;
  check(g.up && g.says === 'Gear' && !g.white && g.moving.model.gear > 0 && g.moving.model.gear < 1 && follows(g.moving, 'gear'),
    'Gear (see-through: up): the gear on the model travels as JSBSim\'s does, and is up within 6 s', `a second after the tap the model's gear is at ${g.moving.model.gear.toFixed(3)}, JSBSim's at ${g.moving.surfaces.gear.toFixed(3)}; up ${g.seconds.toFixed(1)} s after the tap`);
  // Stick back shows the stabilator's trailing edge up; the HUD's flight path is above the horizon in the climb.
  await until(() => window.fsg.picture.aboveGroundFt > 300, null, 60000);
  const climbing = await now();
  check(first.liftoff.stick.pitch > 0.3 && first.liftoff.surfaces.elevator > 0.6 && follows(first.liftoff, 'elevator') && climbing.reading.velocity[2] < 0 && climbing.reading.pitch > 0,
    'stick back: the stabilator\'s trailing edge is up on the model as in JSBSim, and the HUD\'s flight path marker is above the horizon in the climb', `stick ${first.liftoff.stick.pitch.toFixed(2)} back; stabilator motion ${first.liftoff.surfaces.elevator.toFixed(2)} (0.5 is neutral); climbing ${(-climbing.reading.velocity[2] * 100).toFixed(0)} in 100`);
  // The picture's clock in the air: milestone 2's lines, flown on the ground above, again here.
  {
    const from = await now();
    await c.waitForTimeout(10000);
    const to = await now();
    const seconds = to.seconds - from.seconds, steps = to.steps - from.steps, inTen = (steps / seconds) * 10;
    check(to.wheelsDown === 0 && seconds > 9 && inTen >= 1188 && inTen <= 1212 && to.missing === 0 && to.outOfOrder === 0 && to.droppedSeconds === 0, 'in the air: 1,188 to 1,212 steps in 10 s; every state in order and none missing',
      `${steps} steps in ${seconds.toFixed(3)} s (${inTen.toFixed(1)} in ten), ${to.missing} missing, ${to.outOfOrder} out of order, ${to.droppedSeconds.toFixed(2)} s dropped; ${to.knots.toFixed(0)} kt, ${(to.aboveGroundFt - F4C_STANDING_FT).toFixed(0)} ft up`);
  }
  // Turned 20 degrees clockwise for one second, from wings held level: a right roll.
  await hold(4.3, 'level');
  await c.waitForTimeout(3000);
  const level = await now(), holding = await c.evaluate(() => window.held.clockwise);
  await hold(4.3, holding + 20);
  await c.waitForTimeout(500);
  const rolling = await now();
  await c.waitForTimeout(500);
  const banked = await now();
  await hold(4.3, 'level');
  // Milestone 2's line, unchanged from the Cessna: banked 10 to 50 degrees. (The NASA F-4C, which rolled faster, banked 33 to 42.)
  check(Math.abs(level.reading.roll) < 5 && banked.reading.roll >= 10 && banked.reading.roll <= 50, 'turned 20 degrees right for one second, it is banked 10 to 50 degrees right',
    `from ${level.reading.roll.toFixed(1)} to ${banked.reading.roll.toFixed(1)} deg, at ${banked.knots.toFixed(0)} kt (the wings were being held level with the device ${holding.toFixed(1)} deg right)`);
  check(rolling.stick.roll > 0.3 && rolling.surfaces.aileron > 0.6 && follows(rolling, 'aileron'), 'stick right: the left aileron is down and the right spoiler up, on the model as in JSBSim', `stick ${rolling.stick.roll.toFixed(2)} right; aileron motion ${rolling.surfaces.aileron.toFixed(2)} (0.5 is neutral), the model's ${rolling.model.aileron.toFixed(2)}`);
  check(banked.behindWithinMs > 0 && banked.behindWithinMs <= 40 && banked.missing === 0, 'in the air the picture still trails the newest state as it did on the ground', `99 frames in 100 within ${banked.behindWithinMs} ms`);
  await c.waitForTimeout(3000);
  // Boards: white, the speedbrakes open on the model as JSBSim opens them (1.5 s); see-through, they close.
  {
    await c.click('#speedbrake');
    await c.waitForTimeout(500);
    const opening = await now();
    const open = await until(() => window.fsg.picture.model.speedbrake > 0.99999 && window.fsg.picture.surfaces.speedbrake === 1, null, 3000);
    await c.waitForTimeout(300);
    await shot('f4c-boards.png');
    const out = await now(), outWhite = await pressed('#speedbrake');
    await c.click('#speedbrake');
    const closed = await until(() => window.fsg.picture.model.speedbrake < 1e-5 && window.fsg.picture.surfaces.speedbrake === 0, null, 3000);
    check(outWhite && !(await pressed('#speedbrake')) && (await says('#speedbrake')) === 'Boards' && open && closed && opening.model.speedbrake > 0 && opening.model.speedbrake < 1 && follows(opening, 'speedbrake'),
      'Boards, white: the speedbrakes open on the model as JSBSim opens them; Boards again, see-through, closes them', `half a second after the tap the model's at ${opening.model.speedbrake.toFixed(3)}, JSBSim's at ${opening.drawn.speedbrake.toFixed(3)} in the state it was drawn from and ${opening.surfaces.speedbrake.toFixed(3)} in the newest; out ${out.model.speedbrake.toFixed(3)}; then in`);
  }
  // A finger in the detent band gives exactly MIL: three places in it, from its foot to its top (src/ui/throttle.js: 0.66 to 0.80 of the knob's travel).
  // The HUD writes what the engines give: since issue #63 their afterburners go out over about 0.6 s, as Wings' do, and are out
  // exactly about 5.5 s after the throttle leaves the afterburner, so each look waits for that (at most 7 s) before it is taken.
  {
    const g0 = await groove(), x = (await c.locator('#throttle .thumb').boundingBox()).x + 15, got = [];
    for (const place of [0.665, 0.72, 0.795]) {
      await c.mouse.move(x, g0.rail.top + (1 - place) * g0.rail.height);
      await c.mouse.down();
      await c.mouse.up();
      await c.waitForTimeout(400);
      await until(() => window.fsg.picture.engines.afterburner.every((x) => x === 0) && window.hudSays.includes('MIL'), null, 7000);
      const at = { ...(await groove()), ...(await now()) };
      got.push({ place, throttle: at.pilot.throttle, burner: at.burner, colour: at.colour, hud: at.hudSays.filter((w) => /IDLE|MIL|AB|%/.test(w)).join(' '), knobAt: 1 - (at.knob - at.rail.top) / at.rail.height });
    }
    check(got.every((p) => p.throttle === 0.8 && !p.burner && p.colour !== ORANGE && p.hud === 'MIL'), 'a finger anywhere in the detent band gives exactly MIL: the knob white, on the mark, and the HUD reads MIL, its engines settled at MIL (milestone 6.5, pull request 6: from 0.0.60 to 0.0.63 "RPM 100%")',
      got.map((p) => `at ${p.place} of the way up: throttle ${p.throttle}, knob at ${p.knobAt.toFixed(3)}, ${p.colour}, the HUD "${p.hud}"`).join('; '));
  }
  // Gear down and flaps Full in the air, at MIL: the model's gear and flaps follow JSBSim's.
  {
    await c.click('#gear');
    await c.click('#flaps-down');
    const there = await until(() => { const p = window.fsg.picture; return p.model.gear > 0.99999 && p.surfaces.gear === 1 && p.model.flaps > 0.99999 && p.surfaces.flaps === 1; }, null, 8000);
    await c.waitForTimeout(300);
    const dirty = await now();
    await shot('f4c-flaps-full.png');
    check(there && (await reads()) === 'Full' && (await pressed('#gear')) && dirty.wheelsDown === 0, 'in the air, Gear (white) and Dn: the indicator reads "Full", and the model\'s gear and flaps are down as JSBSim\'s are',
      `flaps ${dirty.surfaces.flaps} (model ${dirty.model.flaps.toFixed(3)}), gear ${dirty.surfaces.gear} (model ${dirty.model.gear.toFixed(3)}), at ${dirty.knots.toFixed(0)} kt, ${(dirty.aboveGroundFt - F4C_STANDING_FT).toFixed(0)} ft up, nose ${dirty.reading.pitch.toFixed(1)} degrees`);
  }
  // Recenter: however the device is held then is neutral.
  await c.evaluate(() => { window.held = { back: 8, clockwise: window.held.clockwise - 14 }; });
  await c.waitForTimeout(400);
  const offCentre = await now();
  await c.click('#pause');
  const heldAt = (await now()).time;
  await c.waitForTimeout(800);
  check((await now()).time === heldAt && isPaused(await menuOf(c)), 'Pause holds it');
  await c.waitForTimeout(300);
  await shot('f4c-pause.png');
  await c.click('#recenter');
  await c.waitForTimeout(300);
  const centred = await c.evaluate(() => ({ stick: window.fsg.stick, says: document.getElementById('recenter').textContent }));
  check(Math.hypot(offCentre.stick.pitch, offCentre.stick.roll) > 0.3 && Math.abs(centred.stick.pitch) <= 0.02 && Math.abs(centred.stick.roll) <= 0.02 && centred.says === 'Recentered ✓',
    'Recenter makes the present tilt neutral: the stick within 0.02 of zero', `from ${offCentre.stick.pitch.toFixed(2)} back, ${offCentre.stick.roll.toFixed(2)} right to ${centred.stick.pitch.toFixed(3)}, ${centred.stick.roll.toFixed(3)}`);
  await hold(0, 0);
  await c.click('#resume');
  const after = await now();
  // Restart parks it, with the throttle closed, the gear down, the flaps back at 1/2 and the brakes on.
  await hold(0, 0);
  await c.click('#pause');
  await c.click('#new-flight');
  await until((n) => window.fsg.picture.flight > n && window.fsg.picture.flying, after.flight, 10000);
  await c.waitForTimeout(1500);
  const again = await now(), knobAgain = await groove();
  check(again.mode === 'flying' && parked(again) && again.pilot.throttle === 0 && again.pilot.brake === true && again.pilot.gear === true && again.pilot.speedbrake === false && again.pilot.flaps === 0.5 && (await reads()) === '1/2' &&
    Math.abs(knobAgain.knob - knobAgain.bottom) <= 1 && !knobAgain.burner && (await pressed('#brake')) && (await pressed('#gear')) && Math.abs(again.stick.pitch) < 0.05 && again.pilot.rudder === 0,
    'New flight parks it with the throttle closed, the gear down, the flaps back at 1/2 (from "Full") and the brakes on', `${where(again)}; throttle ${again.pilot.throttle}; the indicator "${await reads()}"`);
  {
    const back = await brakes();
    check(!back.dead && back.opacity === 1 && back.white && back.on === true && back.wheelsDown === 3, 'and on its wheels again the Brakes button is back: not faded, and white', JSON.stringify(back));
  }
  // The plumes (docs/milestones/3.md, PR 9), on the runway with the brakes on: none at any dry power (idle, 50%, MIL), both at full
  // afterburner, and gone within 1 s of the throttle chopped to idle. What is drawn is read from the scene (src/render/plume.js,
  // shown()) every 50 ms; the frame rate is the overlay's, at idle and in full afterburner.
  {
    const watch = (ms) => c.evaluate((ms) => new Promise((done) => {
      const seen = [], from = performance.now();
      const id = setInterval(() => {
        const p = window.fsg.picture;
        seen.push({ t: performance.now() - from, lit: p.plumes.map((x) => x.lit), lengthM: p.plumes.map((x) => x.lengthM), afterburner: p.engines.afterburner, fps: p.fps, throttle: window.fsg.pilot.throttle, knots: p.groundKt });
        if (performance.now() - from >= ms) { clearInterval(id); done(seen); }
      }, 50);
    }), ms);
    const none = (seen) => seen.every((x) => x.lit.every((lit) => !lit));
    const fps = (seen) => seen.reduce((sum, x) => sum + x.fps, 0) / seen.length;
    const knob = async () => { const k = await c.locator('#throttle .thumb').boundingBox(); return [k.x + k.width / 2, k.y + k.height / 2]; };
    const slide = async (y) => { const [x, from] = await knob(); await c.mouse.move(x, from); await c.mouse.down(); await c.mouse.move(x, y, { steps: 10 }); await c.mouse.up(); };
    const tap = async (place) => { const g0 = await groove(), [x] = await knob(); await c.mouse.move(x, g0.rail.top + (1 - place) * g0.rail.height); await c.mouse.down(); await c.mouse.up(); };
    const idleSeen = await watch(3000);
    await tap(0.4125);   // 50%: half of MIL, src/ui/throttle.js's place for it
    const halfSeen = await watch(8000);
    await tap(0.72);     // MIL: in the detent band
    const milSeen = await watch(8000);
    await sharpShot('plumes-mil.png');
    check(none(idleSeen) && none(halfSeen) && none(milSeen) && halfSeen.at(-1).throttle > 0.45 && halfSeen.at(-1).throttle < 0.55 && milSeen.at(-1).throttle === 0.8,
      'no plume at any dry power: idle, 50% and MIL, each held on the runway',
      `${idleSeen.length + halfSeen.length + milSeen.length} looks; throttle ${idleSeen.at(-1).throttle}, ${halfSeen.at(-1).throttle.toFixed(3)} and ${milSeen.at(-1).throttle}; afterburners at MIL ${milSeen.at(-1).afterburner.join(', ')}`);
    await slide(2);      // full afterburner
    const lit = await until(() => window.fsg.picture.plumes.every((p) => p.lit), null, 20000);
    // Since issue #63 the afterburners come in over about 0.6 s, as Wings' do, and the flames are at full length about 5.5 s after they light.
    await until(() => window.fsg.picture.plumes.every((p) => p.lengthM === 4.5), null, 7000);
    const abSeen = await watch(3000);
    await sharpShot('plumes-runway-ab.png');
    check(lit && abSeen.every((x) => x.lit.every(Boolean) && x.lengthM.every((m) => m === 4.5)) && abSeen.at(-1).throttle === 1,
      'at full afterburner both plumes show, at full length', `throttle ${abSeen.at(-1).throttle}; afterburners ${abSeen.at(-1).afterburner.join(', ')}; plumes ${abSeen.at(-1).lengthM.join(' and ')} m; ${abSeen.at(-1).knots.toFixed(1)} kt over the ground on the brakes`);
    await tap(0);        // chopped to idle, at a tap
    const chopSeen = await watch(2500);
    const outAt = chopSeen.find((x) => x.lit.every((lit) => !lit))?.t ?? null;
    check(outAt !== null && outAt <= 1000 && none(chopSeen.filter((x) => x.t >= 1000)) && chopSeen.at(-1).throttle === 0,
      'chopped to idle, both plumes are gone within 1 s, and stay gone', `out ${outAt === null ? 'never' : `${outAt.toFixed(0)} ms`} after the chop (read every 50 ms); throttle ${chopSeen.at(-1).throttle}`);
    console.log(`     reported: the frame rate on the runway (the overlay's, this browser drawing in software): ${fps(idleSeen).toFixed(1)} a second at idle, ${fps(milSeen).toFixed(1)} at MIL, ${fps(abSeen).toFixed(1)} in full afterburner with both plumes lit`);
    // Parked again, for what follows.
    const n = (await now()).flight;
    await c.click('#pause');
    await c.click('#new-flight');
    await until((m) => window.fsg.picture.flight > m && window.fsg.picture.flying, n, 10000);
    await c.waitForTimeout(1500);
  }
  // Buffet (docs/milestones/3.md, PR 10): the chase camera's shake, read from the scene (src/render/camera.js, `shaking`, through
  // the flight's status) every 50 ms. Off the runway in full afterburner, gear up; then held at neutral tilt with the wings level
  // until it passes 350 knots, and read for 2 s there ("level flight at 350 knots" is read as: 340 to 360 knots, wings within 10
  // degrees of level, within 0.3 g of 1 g): no shake. Then the throttle to idle and the device tipped full back: once the angle of
  // attack is past 22 degrees, the camera shakes, as hard as it gets. (22 degrees was the NASA F-4C's stall, AFWAL's nose slice,
  // where its band was full. Since version 0.0.28 these lines are flown on the F-4C, whose band is full at its own stall, 21.7
  // degrees, src/sim/aircraft/f4c.js: so past 22 it is full too. The camera's shake is the app's; the lines are unchanged.)
  {
    const looks = (ms) => c.evaluate((ms) => new Promise((done) => {
      const seen = [], from = performance.now();
      const id = setInterval(() => {
        const p = window.fsg.picture;
        seen.push({ shake: p.shake, knots: p.knots, alpha: p.reading.alpha, g: p.reading.g, roll: p.reading.roll });
        if (performance.now() - from >= ms) { clearInterval(id); done(seen); }
      }, 50);
    }), ms);
    const flight = await takeOff({ gearUp: true });
    // The F-4C's trim follows its flaps (version 0.0.27): at 1/2, phone level holds about 200 knots. So, as its pilot does, the
    // flaps come up after the takeoff, and phone level then holds 350. (The NASA F-4C's trim was 350 at any flap setting.)
    await c.click('#flaps-up');
    await hold(0, 'level');
    const fast = await until(() => window.fsg.picture.knots >= 345, null, 90000);
    const cruise = (await looks(2000)).filter((x) => x.knots >= 340 && x.knots <= 360 && Math.abs(x.roll) < 10 && Math.abs(x.g - 1) < 0.3);
    check(flight.off && fast && cruise.length >= 10 && cruise.every((x) => x.shake.buffet === 0 && x.shake.metres === 0),
      'buffet: no shake in level flight at 350 knots', `${cruise.length} looks at 340 to 360 kt, wings level, about 1 g: the most buffet ${Math.max(...cruise.map((x) => x.shake.buffet))}, the camera moved ${Math.max(...cruise.map((x) => x.shake.metres))} m; ${cruise.length ? `at ${cruise[0].knots.toFixed(0)} kt, ${cruise[0].alpha.toFixed(1)} degrees, ${cruise[0].g.toFixed(2)} g` : ''}`);
    const g0 = await groove(), x0 = (await c.locator('#throttle .thumb').boundingBox()).x + 15;
    await c.mouse.move(x0, g0.rail.top + g0.rail.height);
    await c.mouse.down();
    await c.mouse.up();
    await hold(30, 'level');
    const past = await until(() => window.fsg.picture.reading.alpha >= 22, null, 30000);
    const stalled = (await looks(1500)).filter((x) => x.alpha >= 22);
    check(past && stalled.length >= 5 && stalled.every((x) => x.shake.buffet > 0.99 && x.shake.metres > 0), 'buffet: the camera shakes at the stall, as hard as it gets',
      `${stalled.length} looks past 22 degrees: buffet ${Math.min(...stalled.map((x) => x.shake.buffet)).toFixed(3)} at the least, the camera moved up to ${Math.max(...stalled.map((x) => x.shake.metres)).toFixed(3)} m; at ${stalled[0]?.knots.toFixed(0)} kt, ${stalled[0]?.alpha.toFixed(1)} degrees`);
    await hold(0, 0);
    const n = (await now()).flight;
    await c.click('#pause');
    await c.click('#new-flight');
    await until((m) => window.fsg.picture.flight > m && window.fsg.picture.flying, n, 10000);
    await c.waitForTimeout(1500);
  }
  // With the crash override off, flown into the ground at more than 1,575 ft/min: the crashed screen.
  await c.click('#pause');
  await c.click('#to-settings');
  await c.click('#override');
  check((await c.getAttribute('#override', 'aria-checked')) === 'false' && (await c.evaluate(() => localStorage.getItem('fsg.crashOverride'))) === 'off', 'the crash override switch goes off, kept as fsg.crashOverride');
  await c.click('#resume');
  const second = await takeOff();
  // Flaps up after the takeoff, as the F-4C's pilot does (its trim follows the flaps, version 0.0.27: at 1/2, phone level holds about
  // 200 knots, so the nose rises as it speeds up in the climb). Both dives, this one and the one with the crash override on, are
  // flown so. (The NASA F-4C's trim was 350 knots at any flap setting.)
  await c.click('#flaps-up');
  await until(() => window.fsg.picture.aboveGroundFt > 300, null, 60000);
  await hold(-55, 'level');
  const crashed = await until(() => window.fsg.mode === 'crashed', null, 60000);
  const said = crashed ? await statusOf(c) : {};
  const crashMenu = await menuOf(c);
  const fpm = Number((said.line ?? '').replace(/[^\d]/g, ''));
  check(second.off && crashed && said.title === 'Crashed' && /^Hard impact: [\d,]+\sft\/min$/.test(said.line) && fpm > 1575 && onTheMap(crashMenu) && crashMenu.newFlight && !crashMenu.resume && !crashMenu.recenter && crashMenu.bright === 'new-flight', 'crash override off: flown into the ground hard, the menu opens on its map (Settings was open before) and says so, New flight the bright button', `"${said.title}" "${said.line}"`);
  await shot('f4c-crashed.png');
  // The same again with the crash override on: the same dive into the ground, and the flight carries on.
  // The device back at neutral before the tap: Restart takes the device as it is then as neutral (src/main.js, tilt.recenter), and
  // it was still tipped 55 degrees forward from the dive. (Until version 0.0.28 it was put back only after the tap, so the next
  // flight's neutral was 55 degrees forward and its "dive" was the device held at neutral. The line passed on the NASA F-4C all
  // the same; the F-4C, held at neutral, climbs away. The line is as it was: the same dive.)
  await hold(0, 0);
  await c.waitForTimeout(300);
  await c.click('#new-flight');
  await until(() => window.fsg.mode === 'flying' && window.fsg.picture.states > 0, null, 10000);
  await c.click('#pause');
  await c.click('#to-settings');
  await c.click('#override');
  await c.click('#resume');
  const third = await takeOff();
  await c.click('#flaps-up');
  // For the owner, the plumes just after liftoff in full afterburner (PR 9), the view dragged round: from the side, and from behind and to one side.
  // Taken here, in a flight whose picture timing is not one of the lines: the sharper pictures slow this browser's frames for the moment.
  for (const [name, dx] of [['plumes-air-side.png', 360], ['plumes-air-quarter.png', 150]]) {
    if (!shots) break;
    await c.mouse.move(250, 250);
    await c.mouse.down();
    await c.mouse.move(250 + dx, 240, { steps: 8 });
    await sharpShot(name);
    await c.mouse.up();
    await c.waitForTimeout(1000);
  }
  await until(() => window.fsg.picture.aboveGroundFt > 300, null, 60000);
  await hold(-55, 'level');
  // Its centre of gravity stands 6.4 ft up: under 10 ft it is at the ground. The fastest sink on the way down is kept, read every 50 ms.
  await c.evaluate(() => { window.sink = 0; });
  const down = await until(() => { const p = window.fsg.picture; window.sink = Math.min(window.sink, p.reading.climb); return p.aboveGroundFt < 10; }, null, 60000);
  const sinking = await c.evaluate(() => window.sink);
  await c.waitForTimeout(2000);
  const survived = await now();
  check(third.off && down && sinking < -1575 && survived.mode === 'flying' && !(await shown('#menu')) && (await c.getAttribute('#override', 'aria-checked')) === 'true',
    'crash override on: the same dive into the ground, and the flight carries on', `arriving at ${Math.round(-sinking).toLocaleString('en-US')} ft/min; at the ground (under 10 ft): ${down}; off at ${third.liftoff.knots.toFixed(1)} kt: ${third.off}; mode ${survived.mode} two seconds later, ${Math.round(survived.aboveGroundFt)} ft up`);
  const box10 = await c.locator('#dev').textContent();
  check(/\ntilt -?[\d.]+\/-?[\d.]+ {2}rudder -?[\d.]+ {2}throttle [\d.]+$/.test(box10) && (await now()).touchdown?.sinkFpm > 0, 'the overlay shows the tilt, the rudder and the throttle, and the last touchdown is kept', box10.split('\n').slice(-2).join(' | '));
  console.log(`     reported: the three takeoffs lifted off at ${[first, second, third].map((t) => t.liftoff.knots.toFixed(1)).join(', ')} kt`);
  check(errs.length === 0, 'no page errors or console errors in the flight', errs.join(' | '));
  await flown.close();

  // The flap lever (docs/milestones/3.md, PR F and PR 8), parked on the numbers with the brakes on, in a flight of its own.
  // (This script's mouse taps each put a frame of headless Chromium's picture about 50 ms behind: PR F found it on the
  // Cessna. So the lever is pressed here, in a flight whose picture timing is not one of the lines.)
  {
    const levered = await f4cContext({ viewport: { width: 852, height: 393 }, serviceWorkers: 'block', permissions: MOTION });
    const v = await levered.newPage();
    const leverErrs = [];
    v.on('pageerror', (error) => leverErrs.push(String(error)));
    v.on('console', (m) => { if (m.type() === 'error') leverErrs.push(m.text()); });
    // A tap on the messages between the page and its Worker, to time the flaps by JSBSim's own clock.
    // The Worker answers in order, so the last state before its reply to a press is
    // JSBSim's time when the press reached it; the first state after with the flaps at the setting
    // asked for is its time when they got there. `flapWire.press` holds the last press that changed the setting:
    // { to, sent, from, there, seen } (the setting; the page's clock when it was sent, ms; JSBSim's time when it
    // arrived and when the flaps were there, s; the page's clock when the page was told, ms).
    await v.addInitScript(() => {
      const wire = window.flapWire = { press: null, sentFlaps: null };
      let time = -1, flaps = -1, newest = null, waiting = null;
      const Real = window.Worker;
      window.Worker = class extends Real {
        constructor(...args) {
          super(...args);
          this.addEventListener('message', ({ data }) => {
            if (data?.stateNames) { time = data.stateNames.indexOf('simulation/sim-time-sec'); flaps = data.stateNames.indexOf('fcs/flap-pos-norm'); newest = data.state[time]; }
            if (data?.type === 'state') {
              newest = data.state[time];
              const press = wire.press;
              if (press && press.from !== null && press.there === null && Math.abs(data.state[flaps] - press.to) < 1e-6) Object.assign(press, { there: newest, seen: performance.now() });
            } else if (waiting && data?.id === waiting.id) { waiting.press.from = newest; waiting = null; }
          });
        }
        postMessage(message, ...rest) {
          if (message?.type === 'controls') {
            if (wire.sentFlaps !== null && message.controls.flaps !== wire.sentFlaps) waiting = { id: message.id, press: wire.press = { to: Number(message.controls.flaps), sent: performance.now(), from: null, there: null, seen: null } };
            wire.sentFlaps = message.controls.flaps;
          }
          return super.postMessage(message, ...rest);
        }
      };
    });
    await v.goto(base);
    await on(v).ready();
    const now = () => v.evaluate(() => ({ ...window.fsg.picture, pilot: window.fsg.pilot }));
    const until = (test, arg, timeout) => v.waitForFunction(test, arg, { timeout, polling: 50 }).then(() => true, () => false);
    const reads = () => v.locator('#flaps-reads').textContent();
    check(await on(v).fly(), 'the flap lever: a flight of its own, parked');
    // Where it is: inside the safe area; over none of the throttle, the pause button or the other buttons; and no part of the HUD under it.
    const placed = await v.evaluate(() => {
      const box = (id) => document.getElementById(id).getBoundingClientRect();
      const safe = box('safe'), lever = box('flap-lever'), parts = ['flaps-up', 'flaps-down', 'flaps-reads'].map(box), below = box('speedbrake');
      const inside = (r) => r.width > 0 && r.left >= safe.left && r.right <= safe.right && r.top >= safe.top && r.bottom <= safe.bottom;
      const others = ['throttle', 'pause', 'gear', 'flaps', 'speedbrake', 'brake', 'rudder'].filter((id) => { const r = box(id); return r.width > 0 && r.left < lever.right && r.right > lever.left && r.top < lever.bottom && r.bottom > lever.top; });
      // The HUD's canvas: its drawn pixels under the lever, and how far right its drawing goes in the airspeed and altitude's row (the VSI over the altitude with it).
      const hud = document.getElementById('hud'), at = hud.getBoundingClientRect(), k = hud.width / at.width, px = hud.getContext('2d').getImageData(0, 0, hud.width, hud.height).data;
      const ink = (x, y) => px[(Math.round(y * k) * hud.width + Math.round(x * k)) * 4 + 3] > 0;
      let under = 0, rowRight = 0, rowInk = 0;
      for (let y = Math.ceil(lever.top); y < lever.bottom; y++) for (let x = Math.ceil(lever.left); x < lever.right; x++) if (ink(x - at.left, y - at.top)) under++;
      const row = (safe.top + safe.bottom) / 2;
      for (let y = Math.round(row - 34); y <= row + 14; y++) for (let x = Math.round(innerWidth / 2); x < innerWidth; x++) if (ink(x - at.left, y - at.top)) { rowInk++; rowRight = Math.max(rowRight, x); }
      // Every button and the HUD's numbers: is any of the HUD drawn under any button?
      let underButtons = 0;
      for (const b of document.querySelectorAll('#toggles button, #pause')) {
        if (b.getClientRects().length === 0) continue;
        const r = b.getBoundingClientRect();
        for (let y = Math.ceil(r.top); y < r.bottom; y++) for (let x = Math.ceil(r.left); x < r.right; x++) if (ink(x - at.left, y - at.top)) underButtons++;
      }
      const up = getComputedStyle(document.getElementById('flaps-up')), down = getComputedStyle(document.getElementById('flaps-down'));
      return {
        inside: parts.every(inside) && inside(lever), within: parts.every((r) => r.left >= lever.left && r.right <= lever.right && r.top >= lever.top && r.bottom <= lever.bottom), others, under, rowRight, rowInk, underButtons,
        lever: { left: lever.left, right: lever.right, top: lever.top, bottom: lever.bottom, width: lever.width, height: lever.height }, below: { left: below.left, right: below.right, top: below.top },
        joint: parts[1].top - parts[0].bottom, heights: [parts[0].height, parts[1].height], onJoint: (parts[2].top + parts[2].bottom) / 2 - parts[0].bottom, tapped: document.elementFromPoint((parts[2].left + parts[2].right) / 2, (parts[2].top + parts[2].bottom) / 2)?.id, safe: { right: safe.right, bottom: safe.bottom },
        corners: [up.borderTopLeftRadius, up.borderBottomLeftRadius, down.borderTopLeftRadius, down.borderBottomLeftRadius].join(' '),
      };
    });
    check(placed.inside && placed.within, 'the flap lever: both buttons and the indicator are inside the safe area', `the lever is ${placed.lever.width} x ${placed.lever.height} px at ${placed.lever.left}, ${placed.lever.top}; the safe area ends at ${placed.safe.right}, ${placed.safe.bottom}`);
    // On the F-4C the lever stands between Gear and Boards (on the Cessna it stood over Brakes, its only other button).
    check(placed.others.length === 0 && placed.lever.left === placed.below.left && placed.lever.right === placed.below.right && placed.below.top - placed.lever.bottom === 10,
      'it is over none of the throttle, the pause button or the other buttons: it stands in the buttons\' column, as wide as they are, 10 px above Boards', placed.others.join(', ') || `${placed.lever.left} to ${placed.lever.right} px across, as Boards; ${placed.below.top - placed.lever.bottom} px above it`);
    check(placed.under === 0 && placed.underButtons === 0 && placed.rowInk > 0 && placed.rowRight < placed.lever.left, 'no button covers any of the HUD: nothing of the HUD is drawn under the lever or any other button, and the altitude\'s row ends to the lever\'s left',
      `${placed.under} HUD pixels under the lever, ${placed.underButtons} under the buttons; the altitude and the VSI over it end ${placed.lever.left - placed.rowRight} px left of it`);
    check(placed.joint === 0 && placed.heights.join() === '44,44' && Math.abs(placed.onJoint) < 0.5 && placed.tapped === 'flaps-reads' && placed.corners === '10px 0px 0px 10px',
      'a rocker, as an iOS stepper stood on end (the owner, 7 December 2026): its two halves 44 px each, joined in one capsule rounded only on the outside, and the indicator across the joint, where a tap meets the indicator',
      `halves ${placed.heights.join(' and ')} px, ${placed.joint} px apart; the indicator ${placed.onJoint.toFixed(1)} px off the joint; a tap there meets ${placed.tapped}; corners ${placed.corners}`);
    // The words fit the indicator: at least 4 px to spare each side of each of the F-4C's, "Up", "1/2" and "Full".
    const SAYS = ['Up', '1/2', 'Full'];
    const spare = await v.evaluate((all) => {
      const pill = document.getElementById('flaps-reads'), was = pill.textContent, box = pill.getBoundingClientRect(), out = {};
      for (const word of all) {
        pill.textContent = word;
        const range = document.createRange();
        range.selectNodeContents(pill);
        const words = range.getBoundingClientRect();
        out[word] = { wide: words.width, spare: Math.min(words.left - box.left, box.right - words.right) };
      }
      pill.textContent = was;
      return out;
    }, SAYS);
    check(SAYS.every((word) => spare[word].wide > 0 && spare[word].spare >= 4), 'the indicator\'s words fit inside it with at least 4 px to spare each side: "Up", "1/2" and "Full"',
      SAYS.map((word) => `"${word}" ${spare[word].wide.toFixed(1)} px wide, ${spare[word].spare.toFixed(1)} to spare`).join('; '));
    // A press, as a finger makes it: a tap in the middle of the button. Then how long until JSBSim's flaps are at the setting
    // the indicator reads, and the model's flaps on screen with them. The time is JSBSim's own, read off the Worker's messages
    // (`flapWire`, above): from the press reaching JSBSim to the first state with the flaps there.
    const AT = { Up: 0, '1/2': 0.5, Full: 1 };
    const middle = async (id) => { const r = await v.locator(id).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
    // The indicator's shading (#69): the same opacity as the up half, which is dim when the flaps are up and a working button otherwise.
    const shade = () => v.evaluate(() => {
      const look = (q) => { const k = getComputedStyle(document.querySelector(q)); return { background: k.backgroundColor, opacity: Number(k.opacity) }; };
      const pill = look('#flaps-reads'), up = look('#flaps-up'), upDim = document.getElementById('flaps-up').disabled;
      return { pill, want: up, upDim, same: pill.opacity === up.opacity };
    });
    const shades = [];
    const shadeAt = async () => { const k = await shade(); shades.push({ says: await reads(), ...k }); };
    const dim = (id) => v.evaluate((q) => { const b = document.querySelector(q); return b.disabled && Number(getComputedStyle(b).opacity) <= 0.45; }, id);
    const press = async (id) => {
      const before = await now(), dimmed = await dim(id);
      await v.evaluate(() => { window.flapWire.press = null; window.flapWire.sentFlaps ??= window.fsg.pilot.flaps; });
      await v.mouse.click(...await middle(id));
      const says = await reads(), want = AT[says];
      // A dim button changes nothing: no new setting is sent, and the flaps stay where they were.
      if (dimmed) await v.waitForTimeout(500);
      else await until(() => window.flapWire.press !== null && window.flapWire.press.there !== null, null, 12000);
      const modelThere = await until((to) => Math.abs(window.fsg.picture.model.flaps - to) < 1e-5, want, 2000);
      const after = await now(), wire = await v.evaluate(() => window.flapWire.press);
      await shadeAt();
      const arrived = wire !== null && wire.there !== null;
      return {
        says, want, dimmed, nothingSent: wire === null, there: (dimmed ? wire === null : arrived) && modelThere && after.surfaces.flaps === want && Math.abs(after.model.flaps - want) < 1e-5,
        seconds: arrived ? wire.there - wire.from : null, jsbsim: after.surfaces.flaps, model: after.model.flaps, moved: after.model.flaps - before.model.flaps, sent: after.pilot.flaps,
      };
    };
    const told = (p) => (p.dimmed ? `"${p.says}" (the button dim): ${p.nothingSent ? 'nothing sent' : 'A SETTING WAS SENT'}; JSBSim's flaps stay at ${p.jsbsim} and the model's at ${p.model.toFixed(3)}`
      : `"${p.says}": JSBSim's flaps ${p.jsbsim} and the model's ${p.model.toFixed(3)}; there ${p.seconds?.toFixed(2)} s after the press by JSBSim's clock`);
    const start = await now();
    check(start.surfaces.flaps === 0.5 && Math.abs(start.model.flaps - 0.5) < 1e-5 && start.pilot.flaps === 0.5 && (await reads()) === '1/2' && !(await dim('#flaps-up')) && !(await dim('#flaps-down')),
      'parked, the indicator reads "1/2", JSBSim\'s flaps and the model\'s are at half, and neither button is dim', `JSBSim's ${start.surfaces.flaps}, the model's ${start.model.flaps.toFixed(3)}`);
    await shadeAt();
    // A tap on the indicator does nothing: it is not a button.
    await v.mouse.click(...await middle('#flaps-reads'));
    await v.waitForTimeout(300);
    check((await reads()) === '1/2' && (await now()).pilot.flaps === 0.5, 'a tap on the indicator does nothing');
    // Down gives "Full"; there the down half is dim and does nothing. The flight manual: 8 s for the whole travel down, so 4 s from 1/2.
    const down = await press('#flaps-down'), downAgain = await press('#flaps-down');
    check(down.says === 'Full' && down.there && down.moved > 0.49 && down.seconds <= 5 && downAgain.dimmed && downAgain.says === 'Full' && downAgain.there && downAgain.nothingSent,
      'Down from "1/2" reads "Full", and JSBSim\'s flaps and the model\'s are fully down; there the down half is dim and a press of it changes nothing', `${told(down)}; ${told(downAgain)}`);
    // Up twice gives "Up". The flight manual: 6 s for the whole travel up, so 3 s each half.
    const ups = [await press('#flaps-up'), await press('#flaps-up')], upAgain = await press('#flaps-up');
    check(ups.map((p) => p.says).join(', ') === '1/2, Up' && ups.every((p) => p.there && p.moved < -0.49 && p.seconds <= 4) && [0.5, 0].every((at, k) => ups[k].sent === at) && upAgain.dimmed && upAgain.nothingSent && upAgain.there,
      'Up twice from "Full" reads "1/2", then "Up", and the model\'s flaps follow JSBSim\'s; there the up half is dim and a press changes nothing', `${ups.map(told).join('; ')}; ${told(upAgain)}`);
    check(shades.length === 6 && shades.every((k) => k.same && k.want.background === 'rgba(0, 0, 0, 0.3)' && (k.says === 'Up' ? k.upDim && k.pill.opacity === 0.4 : !k.upDim && k.pill.opacity === 1)) && shades.some((k) => k.says === 'Up') && shades.some((k) => k.says === 'Full'),
      'the indicator is shaded as the buttons are (#69): with flaps up, dimmed with the up half; at "1/2" and "Full", as bright as a working button',
      shades.map((k) => `"${k.says}": the indicator ${k.pill.background} at ${k.pill.opacity}, the button ${k.want.background} at ${k.want.opacity}`).join('; '));
    check(leverErrs.length === 0, 'no page errors with the lever', leverErrs.join(' | '));
    await levered.close();
  }

  // The rudder slider (milestone 4.5, pull request 7), in a flight of its own with an iPhone 16's landscape safe areas: 59 points
  // each side and 21 at the foot. Headless Chromium has none, so the stylesheet is served with them written in. Its "done" lines:
  // Pause, the four button rows and the slider inside the safe area and none over another; every target at least 44 points tall
  // (the plan let the rocker's halves be 42, as before; they are 44); a drag that starts on the slider and wanders over the buttons presses none. And, as the
  // app sends it: 50 points from the first touch is full rudder, JSBSim's rudder goes there, lifting centres it, Pause centres it.
  {
    const INSET = { top: 0, right: 59, bottom: 21, left: 59 };
    const ruddered = await f4cContext({ viewport: { width: 852, height: 393 }, serviceWorkers: 'block', permissions: MOTION });
    await ruddered.addInitScript(() => { try { localStorage.setItem('fsg.dev', 'on'); } catch { /* not yet on the page's origin */ } });   // the debug overlay on, to hold its place too
    await ruddered.route('**/style.css', async (route) => {
      const res = await route.fetch();
      await route.fulfill({ response: res, body: (await res.text()).replace(/env\(safe-area-inset-(\w+), 0px\)/g, (_, side) => `${INSET[side]}px`) });
    });
    const r = await ruddered.newPage();
    const rudderErrs = [];
    r.on('pageerror', (error) => rudderErrs.push(String(error)));
    r.on('console', (m) => { if (m.type() === 'error') rudderErrs.push(m.text()); });
    await r.goto(base);
    await on(r).ready();
    check(await on(r).fly(), 'the rudder slider: a flight of its own, parked, with an iPhone\'s safe areas');
    const laid = await r.evaluate(() => {
      const safe = document.getElementById('safe').getBoundingClientRect();
      const rows = ['pause', 'gear', 'flap-lever', 'speedbrake', 'brake', 'rudder', 'throttle'].map((id) => { const b = document.getElementById(id).getBoundingClientRect(); return { id, left: b.left, right: b.right, top: b.top, bottom: b.bottom }; });
      const inside = rows.filter((b) => !(b.left >= safe.left && b.right <= safe.right && b.top >= safe.top && b.bottom <= safe.bottom)).map((b) => b.id);
      const over = [];
      rows.forEach((a, i) => rows.slice(i + 1).forEach((b) => { if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) over.push(`${a.id} and ${b.id}`); }));
      const targets = [...document.querySelectorAll('#pause, #toggles button, #rudder')].filter((e) => e.getClientRects().length > 0).map((e) => ({ id: e.id, tall: e.getBoundingClientRect().height }));
      const short = targets.filter((t) => t.tall < 44).map((t) => `${t.id} ${t.tall} pt`);
      const dev = document.getElementById('dev').getBoundingClientRect(), devOver = rows.filter((b) => b.id !== 'pause' && b.left < dev.right && dev.left < b.right && b.top < dev.bottom && dev.top < b.bottom).map((b) => b.id);
      return { safe: [safe.left, safe.top, innerWidth - safe.right, innerHeight - safe.bottom], inside, over, short, targets, rows, devOver, dev: { id: 'the overlay', left: dev.left, right: dev.right, top: dev.top, bottom: dev.bottom } };
    });
    const pt = (b) => `${b.id} ${Math.round(b.left)} to ${Math.round(b.right)} across, ${Math.round(b.top)} to ${Math.round(b.bottom)} down`;
    check(laid.safe.join() === '59,0,59,21', 'the safe areas are an iPhone 16\'s in landscape: 59 points each side, 21 at the foot', laid.safe.join(', '));
    check(laid.inside.length === 0 && laid.over.length === 0, 'Pause, Gear, the flap rocker, Boards, Brakes, the rudder slider and the throttle are all inside the safe area, and none is over another', `${laid.inside.length ? `OUTSIDE: ${laid.inside.join(', ')}; ` : ''}${laid.over.length ? `OVERLAPPING: ${laid.over.join('; ')}; ` : ''}${laid.rows.map(pt).join('; ')}`);
    const lined = await r.evaluate(() => {
      const box = (q) => document.querySelector(q).getBoundingClientRect(), mid = (b) => (b.top + b.bottom) / 2;
      const tt = box('#throttle .track'), tk = box('#throttle .thumb'), rt = box('#rudder .track'), rk = box('#rudder .thumb'), pause = box('#pause'), throttle = box('#throttle');
      return { grooves: tt.bottom - rt.bottom, knobs: mid(tk) - mid(rk), clear: throttle.top - pause.bottom, flush: document.getElementById('brake').getBoundingClientRect().right - rt.right };
    });
    check([lined.grooves, lined.knobs, lined.flush].every((d) => Math.abs(d) < 0.5) && lined.clear >= 20,
      'the owner\'s lines (7 December 2026): the throttle groove\'s foot level with the rudder groove\'s, the throttle\'s knob at idle level with the rudder\'s at rest, the rudder groove flush with the buttons\' right edge, and 20 points clear under Pause',
      `grooves ${lined.grooves.toFixed(1)}, knobs ${lined.knobs.toFixed(1)}, right edges ${lined.flush.toFixed(1)} points apart; ${lined.clear.toFixed(0)} points under Pause`);
    check(laid.devOver.length === 0 && laid.dev.right > laid.dev.left, 'with the debug overlay on, it covers none of the throttle, the buttons or the slider on an iPhone either', `${laid.devOver.length ? `OVER ${laid.devOver.join(', ')}; ` : ''}${pt(laid.dev)}`);
    check(laid.short.length === 0 && laid.targets.length === 7, 'every target is at least 44 points tall (the rocker\'s halves too: 42 until 0.0.40)', laid.short.join(', ') || laid.targets.map((t) => `${t.id} ${t.tall}`).join(', '));
    const middle = async (q) => { const b = await r.locator(q).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
    const held = () => r.evaluate(() => ({ rudder: window.fsg.pilot.rudder, gear: window.fsg.pilot.gear, flaps: window.fsg.pilot.flaps, boards: window.fsg.pilot.speedbrake, brake: window.fsg.pilot.brake, surface: window.fsg.picture.surfaces.rudder, knob: document.querySelector('#rudder .thumb').style.transform, mode: window.fsg.mode }));
    const before = await held();
    const [x0, y0] = await middle('#rudder');
    await r.mouse.move(x0 + 20, y0);
    await r.mouse.down();
    const landed = await held();
    await r.mouse.move(x0 + 70, y0, { steps: 5 });
    const full = await held();
    const turned = await r.waitForFunction((was) => Math.abs(window.fsg.picture.surfaces.rudder - was) > 0.4, before.surface, { timeout: 3000 }).then(() => true, () => false);
    const surfaceFull = (await held()).surface;
    if (shots) await r.screenshot({ path: join(shots, 'rudder-slider.png') });
    // Wander up over the buttons, Brakes to Gear, and lift over Gear.
    const path = [];
    for (const q of ['#brake', '#speedbrake', '#flaps-down', '#flaps-up', '#gear']) { const [x, y] = await middle(q); await r.mouse.move(x, y, { steps: 4 }); path.push({ q, x, rudder: (await held()).rudder }); }
    await r.mouse.up();
    await r.waitForTimeout(300);
    const after = await held();
    const back = await r.waitForFunction((was) => Math.abs(window.fsg.picture.surfaces.rudder - was) < 0.01, before.surface, { timeout: 3000 }).then(() => true, () => false);
    check(landed.rudder === 0 && full.rudder === 1 && /^translateX\(50(\.0)?px\)$/.test(full.knob), 'a finger that lands 20 points right of the middle asks for nothing; 50 points further right is full right rudder, and the knob is at the groove\'s right end',
      `landed: ${landed.rudder}; 50 points on: ${full.rudder}, the knob ${full.knob || 'in the middle'}`);
    check(turned, 'JSBSim\'s rudder goes to its stop as the slider is held full', `${before.surface.toFixed(3)} parked (0.5 is neutral), ${surfaceFull.toFixed(3)} held`);
    const wanted = path.map((p) => Math.max(-1, Math.min(1, (p.x - (x0 + 20)) / 50)));
    check(path.every((p, k) => Math.abs(p.rudder - wanted[k]) < 0.01) && after.rudder === 0 && after.knob === '' && back,
      'wandering over the buttons, the finger still works the rudder, measured from where it landed; lifted over Gear, the rudder is centred, the knob springs back and JSBSim\'s rudder comes back to neutral',
      `${path.map((p) => `over ${p.q} ${p.rudder.toFixed(2)}`).join(', ')}; lifted: ${after.rudder}, JSBSim's ${after.surface.toFixed(3)}`);
    check(after.gear === before.gear && after.flaps === before.flaps && after.boards === before.boards && after.brake === before.brake && after.mode === 'flying',
      'and that drag pressed none of the buttons: gear, flaps, boards and brakes as they were', `gear ${after.gear}, flaps ${after.flaps}, boards ${after.boards}, brakes ${after.brake}`);
    // Pause with the slider held: the rudder is centred, and the finger, still down, asks for nothing more.
    await r.mouse.move(x0, y0);
    await r.mouse.down();
    await r.mouse.move(x0 - 50, y0, { steps: 3 });
    const left = await held();
    await r.evaluate(() => document.getElementById('pause').click());
    const paused = await held();
    await r.mouse.move(x0 - 30, y0);
    await r.mouse.up();
    await r.click('#resume');
    await r.waitForTimeout(300);
    const resumed = await held();
    check(left.rudder === -1 && paused.mode === 'paused' && paused.rudder === 0 && paused.knob === '' && resumed.mode === 'flying' && resumed.rudder === 0,
      'Pause with full left rudder held centres it; resumed, it is still centred', `held ${left.rudder}; paused ${paused.rudder}; resumed ${resumed.rudder}`);
    check(rudderErrs.length === 0, 'no page errors with the slider', rudderErrs.join(' | '));
    await ruddered.close();
  }

  // The flap lever's pictures, on a screen as sharp as a phone's (two device pixels to the point; the flight above is
  // drawn at one): the F-4C on the numbers at "1/2", as every flight starts, and at "Full".
  {
    const sharp = await f4cContext({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 2, serviceWorkers: 'block', permissions: MOTION });
    const s = await sharp.newPage();
    await s.goto(base);
    await on(s).ready();
    const flew = await on(s).fly();
    const flapsAt = (want) => s.waitForFunction((to) => { const p = window.fsg.picture; return p.surfaces.flaps === to && Math.abs(p.model.flaps - to) < 1e-5; }, want, { timeout: 8000, polling: 50 }).then(() => true, () => false);
    const atHalf = await flapsAt(0.5), readsHalf = await s.locator('#flaps-reads').textContent();
    await s.waitForTimeout(300);
    if (shots) await s.screenshot({ path: join(shots, 'f4c-start-sharp.png') });
    await s.click('#flaps-down');
    const atFull = await flapsAt(1), readsFull = await s.locator('#flaps-reads').textContent();
    await s.waitForTimeout(300);
    if (shots) await s.screenshot({ path: join(shots, 'f4c-flaps-full-parked-sharp.png') });
    check(flew && atHalf && readsHalf === '1/2' && atFull && readsFull === 'Full' && (await s.locator('#flaps-down').isDisabled()), 'on a screen with two device pixels to the point, the lever reads "1/2" at the start and "Full" a press of Flaps Down later, with the flaps there', `"${readsHalf}", then "${readsFull}"`);
    await sharp.close();
  }

  // Motion refused: the status line says so, and no flight.
  const refused = await f4cContext({ viewport: { width: 852, height: 393 }, serviceWorkers: 'block' });
  const r = await refused.newPage();
  // Not allowed here: the browser's own answer to the app's question is not "granted".
  await r.goto(base);
  await on(r).ready();
  await r.click('#new-flight');
  await r.waitForTimeout(500);
  {
    const said = await statusOf(r), m = await menuOf(r);
    check(said.title === 'Motion access denied.' && said.line === 'Reopen FSG, tap New flight and allow motion. If it doesn’t ask, allow motion in your browser’s settings.' && said.long && onTheMap(m) && m.newFlight && (await on(r).mode()) === 'start' && !(await on(r).flight()).flying,
      'motion refused: the status line says so, in its few words, and nothing flies', `"${said.title}" "${said.line}"`);
  }
  if (shots) await r.screenshot({ path: join(shots, 'denied.png') });
  await refused.close();

  // The prompt takes focus from the app while it is up; then Allow: the flight flies.
  const asked = await f4cContext({ viewport: { width: 852, height: 393 }, serviceWorkers: 'block', permissions: MOTION });
  const a = await asked.newPage();
  await a.addInitScript(() => {
    DeviceOrientationEvent.requestPermission = () => new Promise((allow) => { window.dispatchEvent(new Event('blur')); setTimeout(() => { window.dispatchEvent(new Event('focus')); allow('granted'); }, 600); });
  });
  await a.goto(base);
  await on(a).ready();
  check(await on(a).fly(), 'focus lost to the motion prompt, then Allow: the flight flies');
  check((await on(a).mode()) === 'flying' && !(await a.locator('#menu').isVisible()), 'and it is not left on the menu');
  await asked.close();

  // The device is turned upright while the prompt is up, then Allow: no flight starts behind the rotate screen.
  // It waits on the pause screen, held, for Resume.
  const turned = await f4cContext({ viewport: { width: 852, height: 393 }, serviceWorkers: 'block' });
  const t = await turned.newPage();
  await t.addInitScript(() => { DeviceOrientationEvent.requestPermission = () => new Promise((allow) => { window.allow = () => allow('granted'); }); });
  await t.goto(base);
  await on(t).ready();
  await t.click('#new-flight');
  await t.setViewportSize({ width: 393, height: 852 });
  await t.evaluate(() => window.allow());
  await t.waitForTimeout(800);
  const upright = await on(t).flight();
  check((await on(t).mode()) === 'paused' && !upright.flying && upright.states === 0 && (await t.locator('#rotate').isVisible()), 'turned upright while the motion prompt is up, then Allow: nothing flies behind the rotate screen', `mode ${await on(t).mode()}, ${upright.states} states`);
  await t.setViewportSize({ width: 852, height: 393 });
  await t.waitForTimeout(300);
  check(isPaused(await menuOf(t)), 'back in landscape it is on the menu, paused');   // (Whether the menu fits: part 19.)
  await t.click('#resume');
  check(await t.waitForFunction(() => window.fsg.picture.flying && window.fsg.picture.states > 0, null, { timeout: 3000 }).then(() => true, () => false), 'and Resume flies it');
  await turned.close();
}

// 11. The airplane picker (milestone 3 re-planned, pull request 2; docs/milestones/3-replan.md, PR 2). Its own visits,
//     with the service worker, at two device pixels to the point as on a phone. From version 0.0.28 to 0.0.51 the list
//     was the F-4C alone, and from milestone 4's pull request 8 its row was hidden (the owner, 1 December 2026), so the
//     lines here saw it not shown and the F-4C flown whatever was saved; the lines about picking another airplane (the
//     Cessna, from milestone 3 re-planned) were retired with it.
//     Version 0.0.52 (milestone 5, docs/milestones/5.md, pull request 7): the P-51D joins the F-4C, and the row comes
//     back in Settings only, before a flight, where Restart and Recenter leave it room ("When the Mustang arrives the row
//     comes back, in Settings only": the owner, docs/milestones/4.md). The plan's lines: Settings shows the picker with
//     both airplanes; the choice is kept between visits; the F-4C is the default; each airplane starts on the numbers of
//     8R, standing on its wheels, with its own buttons and HUD, the P-51D's model wheels on the runway as JSBSim's are;
//     the app works offline with the P-51D picked. And as before: the row is disabled until Fly is enabled; a saved name
//     not in the list gives the F-4C; no console errors.
//     Version 0.0.56 (milestone 6, docs/milestones/6.md, pull request 6): the KC-135R joins them, third. The plan's
//     lines: the picker lists three airplanes and the menu still fits the screen, with an update offered; it starts on
//     the numbers of 8R on its wheels, at flaps 20, with its own buttons; the rocker steps Up, 20, 30, 40, 50; a thumb
//     anywhere in the detent's band gives exactly the detent's power, the HUD reads 60% N1 there within 1%, and nothing
//     on the throttle shows where it is; the F-4C's MIL detent and the P-51D's plain throttle are as they were; all of it
//     and its wingtips are in the picture, parked and in the air; the app works offline with it picked.
//     Version 0.0.65 (milestone 7, docs/milestones/7.md, pull request 5): the B-26B joins them, fourth. The plan's lines:
//     the picker lists F-4C, P-51D, KC-135R and B-26B, then Random, and the pause menu with an update offered still ends
//     inside 360 points; it starts on 8R with the flaps at 30, with Gear, the flap rocker (Up, 10, 20, 30, 40), Brakes and
//     the rudder slider, no Boards, no caution stripes and no plumes; both propellers turn; the HUD reads IDLE settled at
//     idle, then "RPM nn%", and "RPM 100%" at full power; it flies with the network off after one visit.
//     Version 0.0.67 (milestone 7.1, docs/milestones/7.1.md, pull request 3): an airplane is changed without a reload. The
//     plan's lines: with the F-4C paused, a pick of the P-51D loads no page; Resume flies the F-4C on with the F-4C's
//     buttons, and its flight's own time carries on; New flight then gives the P-51D parked on the numbers with its own
//     buttons, HUD and wheels on the runway within an inch; after eight changes of airplane the renderer holds no more
//     geometries and textures than after two; on Random, five New flights never fly the same airplane twice running; with
//     the network off after one visit, every airplane still flies; no console errors. The lines above that say a pick opens
//     the app afresh, and that the picker is dead until New flight is live (a reload then would have left JSBSim's start
//     marker set), went with the reload.
//     Version 0.0.69 (milestone 8, docs/milestones/8.md, pull request 6): the F-35A joins them, fifth. The plan's lines: it
//     starts on 8R with the gear and flaps down and the brakes on, with Gear, Boards and Brakes, the rudder slider and the
//     throttle's stripes above MIL; no flap rocker, no Trim button, and no Advanced trim row in Settings while it is the
//     airplane (since 0.0.88 the row is always there: milestone 10, pull request 2, below); one plume, lit by the afterburner; the HUD reads IDLE, "RPM nn%", MIL and "AB nn%"; a change to it and from
//     it loads no page; it flies with the network off after one visit.
if (part(11)) {
  const NAMES = ['B-26B', 'P-51D', 'F-4C', 'KC-135R', 'F-35A', 'Random'], MODELS = ['b26b', 'p51d', 'f4c', 'kc135r', 'f35a', 'random'];   // src/sim/aircraft/list.js, and since 0.0.61 Random last (#139)
  const AIRPLANES = MODELS.slice(0, -1), TAKEOFF_READS = { f4c: '1/2', p51d: '1/2', kc135r: '20°', b26b: '30°', f35a: '' };   // each airplane's rocker as a flight starts: which one is parked (the F-35A has none, and its word is left empty)
  const P51D_STANDING_DEG = 14.79;   // src/sim/aircraft/p51d.js, standingPitchDeg: its nose up as it stands on its three wheels
  const KC135R_DETENT = Math.sqrt(((60 / 102) ** 2 - 0.07) / 0.93);   // src/sim/aircraft/kc135r.js, detent: the throttle at 60% N1
  const picking = await browser.newContext({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 2, permissions: MOTION });
  const k = await picking.newPage();
  const pickErrs = [];
  k.on('pageerror', (error) => pickErrs.push(String(error)));
  k.on('console', (m) => { if (m.type() === 'error') pickErrs.push(m.text()); });
  // The first visit's files come slowly, so the time before Fly is ready can be watched: every 10 ms until Fly
  // is enabled, whether the picker is live. (The slow files
  // are everything under aircraft/.)
  let slow = true;
  await picking.route('**/aircraft/**', async (route) => { if (slow) await new Promise((done) => setTimeout(done, 1500)); await route.continue(); });
  await k.addInitScript(() => {
    window.pickerWatch = { looks: 0, dead: 0 };
    const id = setInterval(() => {
      const fly = document.getElementById('new-flight'), rows = [...document.querySelectorAll('#airplane > button')];
      if (!fly || !rows.length) return;
      const picker = { disabled: rows.every((b) => b.disabled) };
      window.pickerWatch.looks++;
      if (picker.disabled) window.pickerWatch.dead++;
      if (!fly.disabled) clearInterval(id);
    }, 10);
  });
  // What the HUD writes, as part 10 reads it: every text it draws on its canvas in the last whole frame. And (milestone 6.5,
  // pull request 1) where each is drawn: its box on the page, in CSS pixels, from the canvas's own transform and measure.
  await k.addInitScript(() => {
    window.hudSays = [];
    window.hudBoxes = [];
    let drawing = [], boxes = [];
    const { clearRect, fillText } = CanvasRenderingContext2D.prototype;
    CanvasRenderingContext2D.prototype.clearRect = function (...args) { if (this.canvas.id === 'hud') { window.hudSays = drawing; window.hudBoxes = boxes; drawing = []; boxes = []; } return clearRect.apply(this, args); };
    CanvasRenderingContext2D.prototype.fillText = function (words, x, y, ...args) {
      if (this.canvas.id === 'hud') {
        drawing.push(String(words));
        const m = this.measureText(String(words)), t = this.getTransform(), at = this.canvas.getBoundingClientRect(), k = this.canvas.width / at.width;
        const left = x - m.actualBoundingBoxLeft, right = x + m.actualBoundingBoxRight, top = y - m.actualBoundingBoxAscent, bottom = y + m.actualBoundingBoxDescent;
        const corners = [[left, top], [right, top], [left, bottom], [right, bottom]].map(([u, v]) => [(t.a * u + t.c * v + t.e) / k + at.left, (t.b * u + t.d * v + t.f) / k + at.top]);
        boxes.push({ words: String(words), left: Math.min(...corners.map((c) => c[0])), right: Math.max(...corners.map((c) => c[0])), top: Math.min(...corners.map((c) => c[1])), bottom: Math.max(...corners.map((c) => c[1])) });
      }
      return fillText.call(this, words, x, y, ...args);
    };
  });
  // The HUD's power line in the last whole frame (a label, a whole number and a per cent sign: milestone 6.5, pull request 1), and
  // what it overlaps: any other text the HUD draws, and any control shown on the page (an iPhone 16's screen, 852 by 393).
  const powerLine = () => k.evaluate(() => {
    const power = window.hudBoxes.filter((b) => /^((N1|RPM|AB) \d+%|IDLE|MIL)$/.test(b.words));   // IDLE and MIL since pull request 6
    const meets = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    const controls = [...document.querySelectorAll('#toggles button, #flap-lever, #pause, #throttle, #rudder, #trim')].filter((el) => el.getClientRects().length > 0 && el.checkVisibility())
      .map((el) => ({ id: el.id || el.textContent, ...el.getBoundingClientRect().toJSON() }));
    const p = power[0];
    return {
      count: power.length, words: p?.words ?? null, box: p ? { left: p.left, right: p.right, top: p.top, bottom: p.bottom } : null,
      texts: p ? window.hudBoxes.filter((b) => b !== p && b.words !== p.words && meets(p, b)).map((b) => b.words) : [],
      controls: p ? controls.filter((c) => meets(p, c)).map((c) => c.id) : [],
      onScreen: p ? p.left >= 0 && p.top >= 0 && p.right <= innerWidth && p.bottom <= innerHeight : false,
    };
  });
  const clearOf = (l) => l.count >= 1 && l.texts.length === 0 && l.controls.length === 0 && l.onScreen;
  const told = (l) => `"${l.words}" from ${l.box?.left.toFixed(0)} to ${l.box?.right.toFixed(0)} px across and ${l.box?.top.toFixed(0)} to ${l.box?.bottom.toFixed(0)} down; over ${[...l.texts, ...l.controls].join(', ') || 'nothing'}`;
  const pick = on(k);
  // The Airplane tab: opened, and its card and arrows as they stand.
  const row = async () => { await k.evaluate(() => document.getElementById('to-airplane').click()); return { ...(await checkedOf(k)), ...(await k.evaluate(() => {
    const parts = ['airplane', 'airplane-before', 'airplane-next'].map((id) => document.getElementById(id));
    return { shown: parts.every((b) => b.checkVisibility()), disabled: parts.some((b) => b.disabled), least: Math.min(...parts.slice(1).flatMap((b) => [b.getBoundingClientRect().height, b.getBoundingClientRect().width])) };
  })) }; };
  const flown = () => k.evaluate(() => ({ ...window.fsg.picture, pilot: window.fsg.pilot, hudSays: window.hudSays, aircraft: window.fsg.aircraft,
    buttons: [...document.querySelectorAll('#toggles button')].filter((b) => b.getClientRects().length > 0).map((b) => b.textContent || b.getAttribute('aria-label')),
    reads: document.getElementById('flaps-reads').textContent, rudder: document.getElementById('rudder').checkVisibility(),
    stripes: (() => { const ab = document.querySelector('#throttle .ab'); return !ab.hidden && ab.getBoundingClientRect().height > 0; })() }));
  // On the numbers of 8R as part 3's `parked` has it, for any airplane: within 1 ft of the numbers, heading 090, its
  // three tyres on the runway within 1 in, gear down and flaps at 1/2 in JSBSim and on the model, stopped.
  const standing = (f) => f.wheelsDown === 3 && f.groundKt < 0.1 && fromStartFt(f) < 1 && Math.abs(f.headingDeg - 90) < 0.1 && f.wheelsIn.length === 3 && f.wheelsIn.every((inches) => Math.abs(inches) <= 1) &&
    f.surfaces.gear === 1 && f.surfaces.flaps === 0.5 && Math.abs(f.model.gear - 1) < 1e-5 && Math.abs(f.model.flaps - 0.5) < 1e-5;
  const noseUpDeg = (f) => Math.asin(f.nose[1]) * 180 / Math.PI;

  await k.goto(base);
  const early = await k.evaluate(() => document.getElementById('new-flight').disabled);
  check(await pick.ready(), 'the picker: Fly is ready on a visit of its own');
  slow = false;
  const watched = await k.evaluate(() => window.pickerWatch);
  const live = await row();
  check(early && watched.looks > 20 && watched.dead === 0 && !live.disabled, 'the airplanes can be picked from the first, while New flight is still faded', `${watched.looks} looks every 10 ms while New flight was not ready: dead in ${watched.dead}`);
  check((await k.evaluate(() => window.fsg.aircraft)) === 'f4c' && live.value === 'f4c', 'with nothing saved, the F-4C', `${await k.evaluate(() => window.fsg.aircraft)}, the picker reads ${live.value}`);
  // Its tab, before a flight: the arrow goes to every airplane by name, then Random, and round to the first again.
  const before = await row(), stepped11 = [];
  for (let n = 0; n < MODELS.length; n++) { await k.click('#airplane-next'); stepped11.push((await checkedOf(k)).reads); }
  check(before.shown && before.reads === CARDS.f4c && !before.disabled && before.least >= 44 && [before.reads, ...stepped11].join(' | ') === [...Object.values(CARDS), CARDS.f4c].join(' | '),
    'the Airplane tab, before a flight: the F-4C, and by the arrow the KC-135R, the F-35A, Random, the B-26B, the P-51D and the F-4C again; each arrow 44 points or more', `${before.reads}, ${stepped11.join(', ')}; the arrows ${before.least} px at the least`);
  if (shots) await k.screenshot({ path: join(shots, 'picker-settings.png') });
  check(await pick.fly(), 'New flight, from that tab: the F-4C\'s flight within 3 s');
  await k.waitForTimeout(800);
  // Paused in flight: to 0.0.53 the row was not shown ("paused in flight: the Airplane row is not shown, Settings only").
  // Overruled by the owner, 11 December 2026 (milestone 5, feel round 2: "I should be able to pause, pick a new plane,
  // and start again"): since 0.0.54 it is shown there too, under Restart and Recenter, live, reading the airplane flown,
  // and the menu with an update offered still fits 348 points, no button of it less than 34 points tall.
  await k.click('#pause');
  const paused = await row();
  const pausedMenu = await menuOf(k);
  check((await pick.mode()) === 'paused' && paused.shown && !paused.disabled && paused.value === 'f4c' && pausedMenu.panel === 'tab-airplane' && pausedMenu.resume,
    'paused in flight: the Airplane tab is live, on the F-4C, and Resume is there beside it', JSON.stringify(pausedMenu));

  // Pick another, paused: no page is loaded (a mark left on the window is still there), the choice is kept, and the flight
  // is there as it was.
  const now = () => k.evaluate(() => ({ same: window.sameVisit === true, aircraft: window.fsg.aircraft, choice: window.fsg.choice, saved: localStorage.getItem('fsg.aircraft'), checked: document.getElementById('airplane').dataset.model,
    flight: window.fsg.picture.flight, time: window.fsg.picture.time }));
  const pickPaused = async (model) => {
    await k.evaluate(() => { window.sameVisit = true; });
    const was = await now();
    await pickOn(k, model);
    await k.waitForTimeout(300);
    const is = await now(), menu = await menuOf(k);
    check(is.same && is.aircraft === was.aircraft && is.flight === was.flight && is.time === was.time && [is.choice, is.saved, is.checked].every((m) => m === model) && menu.panel === 'tab-airplane' && menu.resume && menu.newFlight && menu.bright === 'resume',
      `pick ${NAMES[MODELS.indexOf(model)]}, the ${NAMES[MODELS.indexOf(was.aircraft)]} paused: no page is loaded, the choice is kept, and the flight is still there for Resume`, `${JSON.stringify(is)}`);
    return was;
  };
  // New flight with another airplane: from the tap until it flies. (Drawn in software here: the phone's time is the owner's.)
  const changes = [];
  const change = async (model) => {
    // The airplane parked since the app opened flies the flight it is parked in, so its number stays (milestone 9, pull
    // request 4: which airplane that is, in the lines with the network off, is Random's draw, and the wait timed out on it).
    const { flight, aircraft } = await now(), parkedHere = (await pick.mode()) === 'start' && aircraft === model, from = Date.now();
    await k.click('#new-flight');
    const flew = await k.waitForFunction(([was, m, parked]) => window.fsg.mode === 'flying' && (parked || window.fsg.picture.flight !== was) && window.fsg.picture.states > 0 && (m === 'random' || window.fsg.aircraft === m), [flight, model, parkedHere], { timeout: 10000, polling: 20 }).then(() => true, () => false);
    changes.push(Date.now() - from);
    return flew && (await now()).same;
  };
  const f4cWas = await pickPaused('p51d');
  await k.click('#resume');
  await k.waitForTimeout(1000);
  const on1 = await now(), f4cOn = await flown();
  check(on1.same && on1.aircraft === 'f4c' && on1.flight === f4cWas.flight && on1.time > f4cWas.time && on1.time < f4cWas.time + 5 && f4cOn.buttons.join(', ') === 'Gear, Flaps up, Flaps down, Boards, Brakes' && f4cOn.stripes && f4cOn.plumes.length === 2,
    'Resume: the F-4C flies on, the same flight, its own time carrying on, with the F-4C\'s buttons', `flight ${f4cWas.flight} to ${on1.flight}, ${f4cWas.time.toFixed(2)} to ${on1.time.toFixed(2)} s; ${f4cOn.buttons.join(', ')}`);
  await k.click('#pause');
  check((await row()).value === 'p51d' && (await statusOf(k)).line === 'F-4C', 'paused again: the P-51D is still the one picked, and the status line names the F-4C');
  check(await change('p51d'), 'New flight: the P-51D flies, with no page loaded', `${changes.at(-1)} ms`);
  await k.waitForTimeout(800);
  const p = await flown();
  check(standing(p) && Math.abs(noseUpDeg(p) - P51D_STANDING_DEG) < 0.2 && p.pilot.brake === true,
    'the P-51D on the numbers of 8R, standing on its three wheels nose up as JSBSim stands it, its model\'s tyres (the tailwheel\'s too) on the runway within 1 in; gear down, flaps at 1/2, brakes on',
    `${where(p)}; the nose ${noseUpDeg(p).toFixed(2)} degrees up`);
  check(p.buttons.join(', ') === 'Gear, Flaps up, Flaps down, Brakes' && p.reads === '1/2' && p.rudder && !p.stripes && p.engines === null && p.plumes.length === 0,
    'its own buttons: Gear, the flap rocker at "1/2" and Brakes, no Boards; the rudder slider; no caution stripes on the throttle, and no plumes',
    `${p.buttons.join(', ')}; the indicator reads "${p.reads}"; the slider ${p.rudder ? 'shown' : 'NOT SHOWN'}; stripes ${p.stripes}; ${p.plumes.length} plumes`);
  // Its HUD at idle and at full power: its power in percent, never MIL or AB. Its propeller turns, and faster at full power.
  const turnOf = () => k.evaluate(() => window.fsg.picture.propellerTurns[0]);
  const idleTurn = [await turnOf(), await k.waitForTimeout(500).then(turnOf)];
  // Full throttle: the knob slid from the groove's middle up past its top, as a thumb does.
  const rail = await k.evaluate(() => { const r = document.querySelector('#throttle .rail').getBoundingClientRect(); return { x: r.left + r.width / 2, middle: r.top + r.height / 2, above: r.top - 30 }; });
  await k.mouse.move(rail.x, rail.middle); await k.mouse.down(); await k.mouse.move(rail.x, rail.above, { steps: 5 }); await k.mouse.up();
  const p51dLine = await powerLine();
  const fullOn = await k.waitForFunction(() => window.fsg.pilot.throttle === 1 && window.fsg.picture.propellerRpm > 1400 && window.hudSays.includes('RPM 100%'), null, { timeout: 20000 }).then(() => true, () => false);
  const full = await flown(), p51dFull = await powerLine();
  // Milestone 5's "the HUD reads IDLE and 100%", restated at the owner's word (milestone 6.5, pull request 1): "RPM 22%" and "RPM 100%"; and again (pull request 6, #166): IDLE and "RPM 100%".
  check(p.hudSays.includes('IDLE') && fullOn && !full.hudSays.some((w) => /^(MIL|AB|IDLE)/.test(w)) && idleTurn[0] !== idleTurn[1] && p.propellerRpm > 250 && p.propellerRpm < 400,
    'its HUD reads IDLE parked, its engine settled at idle, and its RPM at full throttle, "RPM 100%", never MIL or AB; its propeller turns, about 300 rpm at idle and 1,400 or more at full power',
    `parked the HUD writes ${p.hudSays.filter((w) => /IDLE|MIL|AB|%/.test(w)).join(', ')}, at full throttle ${full.hudSays.filter((w) => /IDLE|MIL|AB|%/.test(w)).join(', ')}; the propeller ${p.propellerRpm.toFixed(0)} rpm, then ${full.propellerRpm.toFixed(0)}`);
  check(clearOf(p51dLine) && clearOf(p51dFull), 'the P-51D\'s power line overlaps no other HUD text and no control, parked and at full throttle', `${told(p51dLine)}; ${told(p51dFull)}`);
  await k.evaluate(() => { for (const el of document.querySelectorAll('#dev')) el.style.visibility = 'hidden'; });
  if (shots) await k.screenshot({ path: join(shots, 'p51d-start.png') });
  await k.click('#pause');
  const p51dPaused = await row();
  await k.click('#to-settings');
  check(p51dPaused.shown && p51dPaused.value === 'p51d' && (await k.evaluate(() => document.getElementById('copilot-trim').checkVisibility())),
    'paused: the Airplane tab has the P-51D checked; the Advanced trim switch is there in Settings, the P-51D\'s copilot can trim', `${p51dPaused.reads}`);
  if (shots) await k.screenshot({ path: join(shots, 'p51d-pause.png') });
  // Reopen the app: still the P-51D, on the fast build.
  await k.reload();
  check(await pick.ready(), 'reopened: New flight is ready');
  const again = await pick.jsbsim();
  check((await k.evaluate(() => window.fsg.aircraft)) === 'p51d' && (await row()).value === 'p51d' && !again.error && again.build === 'weh',
    'reopen the app: still the P-51D, on the fast build', `${await k.evaluate(() => window.fsg.aircraft)}; ${again.build}`);

  // The KC-135R (0.0.56): picked in flight, paused, from the P-51D's.
  check(await pick.fly(), 'New flight: the P-51D\'s flight within 3 s');
  await k.waitForTimeout(800);
  await k.click('#pause');
  await pickPaused('kc135r');
  await k.evaluate(madeUpDevice);   // held level in landscape, as a pilot holds the phone at Fly
  check(await change('kc135r'), 'New flight: the KC-135R flies, with no page loaded', `${changes.at(-1)} ms`);
  await k.waitForTimeout(800);
  // On the numbers of 8R as `standing` has it, but at flaps 20 (0.4 of the flaps' travel), level on its three legs.
  const atFlaps20 = (f) => f.wheelsDown === 3 && f.groundKt < 0.1 && fromStartFt(f) < 1 && Math.abs(f.headingDeg - 90) < 0.1 && f.wheelsIn.length === 3 && f.wheelsIn.every((inches) => Math.abs(inches) <= 1) &&
    f.surfaces.gear === 1 && Math.abs(f.surfaces.flaps - 0.4) < 1e-9 && Math.abs(f.model.gear - 1) < 1e-5 && Math.abs(f.model.flaps - 0.4) < 1e-5 && f.ended === null;
  // All of it in the picture: every point of the model on the canvas, none behind the camera.
  const inPicture = (r) => r && r.behind === 0 && r.left >= 0 && r.top >= 0 && r.right <= r.width && r.bottom <= r.height;
  const box = (r) => (r ? `the airplane from ${r.left.toFixed(0)} to ${r.right.toFixed(0)} px across and ${r.top.toFixed(0)} to ${r.bottom.toFixed(0)} down, on a ${r.width} by ${r.height} picture${r.behind ? `, ${r.behind} points behind the camera` : ''}` : 'no model');
  const t = await flown(), tFramed = await k.evaluate(() => window.fsg.framed);
  check(atFlaps20(t) && Math.abs(noseUpDeg(t)) < 0.2 && t.pilot.brake === true && t.pilot.flaps === 0.4,
    'the KC-135R on the numbers of 8R, level on its three legs, its model\'s tyres on the runway within 1 in; gear down, flaps at 20, brakes on', `${where(t)}; the nose ${noseUpDeg(t).toFixed(2)} degrees up`);
  check(t.buttons.join(', ') === 'Gear, Flaps up, Flaps down, Boards, Brakes' && t.reads === '20°' && t.rudder && !t.stripes && t.engines === null && t.propellerRpm === null && t.plumes.length === 0,
    'its own buttons: Gear, the flap rocker at "20°", Boards and Brakes; the rudder slider; no caution stripes on the throttle, no plumes and no propeller',
    `${t.buttons.join(', ')}; the indicator reads "${t.reads}"; the slider ${t.rudder ? 'shown' : 'NOT SHOWN'}; stripes ${t.stripes}; ${t.plumes.length} plumes`);
  check(inPicture(tFramed), 'parked: all of the KC-135R, wingtips and all, is in the picture', box(tFramed));
  if (shots) await k.screenshot({ path: join(shots, 'kc135r-start.png') });
  // The rocker: Dn three times to 50, where Dn is dimmed; Up four times to Up, where Up is dimmed; Dn once, back to 20.
  // Milestone 6.5, pull request 1 (#138): at each setting, where its word is drawn (the text itself, not its box) against the capsule, and its type's size.
  const rocker = () => k.evaluate(() => {
    const words = document.getElementById('flaps-reads'), range = document.createRange(), capsule = document.getElementById('flap-lever').getBoundingClientRect();
    range.selectNodeContents(words);
    const text = range.getBoundingClientRect();
    return { reads: words.textContent, flaps: window.fsg.pilot.flaps, up: document.getElementById('flaps-up').disabled, down: document.getElementById('flaps-down').disabled,
      inside: text.width > 0 && text.left >= capsule.left && text.right <= capsule.right && text.top >= capsule.top && text.bottom <= capsule.bottom,
      room: Math.min(text.left - capsule.left, capsule.right - text.right), size: getComputedStyle(words).fontSize };
  });
  const stepped = [], looked = [await rocker()];
  for (const way of ['down', 'down', 'down', 'up', 'up', 'up', 'up', 'down']) { await k.click(`#flaps-${way}`, { force: true }); const r = await rocker(); looked.push(r); stepped.push(`${r.reads}${r.up ? ' (Up dimmed)' : ''}${r.down ? ' (Dn dimmed)' : ''}`); }
  check(stepped.join(', ') === '30°, 40°, 50° (Dn dimmed), 40°, 30°, 20°, Up (Up dimmed), 20°' && (await rocker()).flaps === 0.4,
    'the rocker steps Up, 20°, 30°, 40°, 50°: from 20°, Dn to 30°, 40° and 50°, where Dn does nothing; Up to 40°, 30°, 20° and Up, where Up does nothing; Dn back to 20°', stepped.join(', '));
  check(looked.every((r) => r.inside && r.size === '15px'), 'at every setting the rocker\'s word is inside its capsule, the type the size it was (15 px)',
    [...new Map(looked.map((r) => [r.reads, r])).values()].map((r) => `"${r.reads}" ${r.inside ? 'inside' : 'NOT INSIDE'}, ${r.room.toFixed(1)} px to spare each side at the least, ${r.size}`).join('; '));
  // The detent: a thumb put down at a place along the groove (0 its bottom, 1 its top, where the knob's middle can go).
  const thumbAt = async (place) => {
    const r = await k.evaluate(() => { const g = document.querySelector('#throttle .rail').getBoundingClientRect(); return { x: g.left + g.width / 2, top: g.top, height: g.height }; });
    await k.mouse.move(r.x, r.top + (1 - place) * r.height); await k.mouse.down(); await k.mouse.up();
    return k.evaluate(() => {
      const root = document.getElementById('throttle'), thumb = root.querySelector('.thumb'), look = getComputedStyle(thumb);
      return { throttle: window.fsg.pilot.throttle, top: thumb.getBoundingClientRect().top, colour: look.backgroundColor, border: look.borderColor, burner: root.classList.contains('burner'),
        stripes: (() => { const ab = root.querySelector('.ab'); return !ab.hidden && ab.getBoundingClientRect().height > 0; })(),
        marks: [...root.querySelectorAll('*')].filter((el) => el.checkVisibility() && el !== thumb && !el.classList.contains('rail')).length };
    });
  };
  const idleLook = await thumbAt(0);
  const band = 0.8 - 0.66, from = KC135R_DETENT * (1 - band), to = from + band;   // src/ui/throttle.js: the MIL detent's band, as wide, where the detent falls
  const inBand = [];
  for (const place of [from + 0.01, (from + to) / 2, to - 0.01]) inBand.push(await thumbAt(place));
  const below = await thumbAt(from - 0.02), above = await thumbAt(to + 0.02);
  check(inBand.every((x) => x.throttle === KC135R_DETENT) && below.throttle < KC135R_DETENT && above.throttle > KC135R_DETENT && Math.max(...inBand.map((x) => x.top)) - Math.min(...inBand.map((x) => x.top)) < 0.5,
    'a thumb anywhere in the detent\'s band gives exactly the detent\'s power, the knob holding still; just below and above the band, less and more',
    `in the band ${inBand.map((x) => x.throttle.toFixed(4)).join(', ')} (the detent ${KC135R_DETENT.toFixed(4)}), the knob ${inBand.map((x) => x.top.toFixed(1)).join(', ')} px down; below ${below.throttle.toFixed(4)}, above ${above.throttle.toFixed(4)}`);
  const looks = [idleLook, ...inBand, below, above, await thumbAt(1)];
  check(looks.every((x) => !x.stripes && !x.burner && x.colour === idleLook.colour && x.border === idleLook.border && x.marks === idleLook.marks),
    'nothing on the throttle shows where the detent is: no stripes, no mark, the knob the same colour at idle, in the band and at full power',
    looks.map((x) => `${x.throttle.toFixed(2)}: ${x.colour}${x.burner ? ', burner' : ''}${x.stripes ? ', stripes' : ''}, ${x.marks} other parts shown`).join('; '));
  await thumbAt((from + to) / 2);
  const onDetent = await k.waitForFunction(() => Math.abs(window.fsg.picture.gauge - 60) < 0.05 && window.hudSays.includes('N1 60%'), null, { timeout: 30000 }).then(() => true, () => false);
  const d = await flown(), kcLine = await powerLine();
  // Milestone 6's "the HUD writes 'N1 60'", restated at the owner's word (milestone 6.5, pull request 1): "N1 60%".
  // Parked, "N1 27%" from 0.0.60 to 0.0.63, IDLE since (pull request 6, #166).
  check(onDetent && Math.abs(d.gauge - 60) < 0.6 && d.pilot.throttle === KC135R_DETENT && t.hudSays.includes('IDLE') && !d.hudSays.some((w) => /^(MIL|AB|IDLE|RPM)/.test(w)),
    'on the detent the HUD reads 60% N1 within 1% ("N1 60%"), from the engines: parked at idle it read IDLE; on the detent never MIL, AB, IDLE or RPM',
    `parked the HUD writes ${t.hudSays.filter((w) => /N1|IDLE|MIL|AB|%/.test(w)).join(', ')}; on the detent ${d.hudSays.filter((w) => /N1|IDLE|MIL|AB|%/.test(w)).join(', ')}, N1 ${d.gauge?.toFixed(2)}`);
  check(clearOf(kcLine) && kcLine.words === 'N1 60%', 'the KC-135R\'s power line overlaps no other HUD text and no control', told(kcLine));
  // In the air: brakes off and full power; full back tilt from 130 knots until every wheel is off, then the phone
  // level, the wings held level with the tilt, until it is 300 ft up (the plan's numbers: off at about 158 knots).
  await thumbAt(1);
  await k.click('#brake', { force: true });
  const until = (fn, arg, timeout) => k.waitForFunction(fn, arg, { timeout, polling: 100 }).then(() => true, () => false);
  await k.evaluate(() => { window.held = { back: 0, clockwise: 0, level: true }; });
  const rolled = await until(() => window.fsg.picture.knots >= 130, null, 90000);
  await k.evaluate(() => { window.held = { back: 27, clockwise: 0, level: true }; });
  const off = await until(() => window.fsg.picture.wheelsDown === 0, null, 60000);
  await k.evaluate(() => { window.held = { back: 0, clockwise: 0, level: true }; });
  const up = await until(() => window.fsg.picture.wheelsDown === 0 && window.fsg.picture.aboveGroundFt > 300 + 9.84, null, 60000);
  const a = await flown(), aFramed = await k.evaluate(() => window.fsg.framed);
  check(rolled && off && up && a.ended === null && inPicture(aFramed),
    'in the air (off with full back tilt, then the phone level, 300 ft up): all of the KC-135R, wingtips and all, is in the picture',
    `${rolled ? '' : 'NEVER REACHED 130 KT; '}${off ? '' : 'NEVER OFF; '}${(a.aboveGroundFt - 9.84).toFixed(0)} ft up at ${a.knots.toFixed(0)} kt, the nose ${a.pitchDeg.toFixed(1)} degrees up, banked ${a.rollDeg.toFixed(1)}; ${box(aFramed)}`);
  if (shots) await k.screenshot({ path: join(shots, 'kc135r-air.png') });

  // The B-26B (0.0.65): picked in flight, paused, from the KC-135R's.
  await k.click('#pause');
  await pickPaused('b26b');
  await k.evaluate(() => { window.held = { back: 0, clockwise: 0 }; });
  check(await change('b26b'), 'New flight: the B-26B flies, with no page loaded', `${changes.at(-1)} ms`);
  await k.waitForTimeout(800);
  const atFlaps30 = (f) => f.wheelsDown === 3 && f.groundKt < 0.1 && fromStartFt(f) < 1 && Math.abs(f.headingDeg - 90) < 0.1 && f.wheelsIn.length === 3 && f.wheelsIn.every((inches) => Math.abs(inches) <= 1) &&
    f.surfaces.gear === 1 && f.surfaces.flaps === 0.75 && Math.abs(f.model.gear - 1) < 1e-5 && Math.abs(f.model.flaps - 0.75) < 1e-5 && f.ended === null;
  const b = await flown(), bFramed = await k.evaluate(() => window.fsg.framed);
  check(atFlaps30(b) && Math.abs(noseUpDeg(b)) < 0.2 && b.pilot.brake === true && b.pilot.flaps === 0.75,
    'the B-26B on the numbers of 8R, level on its three wheels, its model\'s tyres on the runway within 1 in; gear down, flaps at 30, brakes on', `${where(b)}; the nose ${noseUpDeg(b).toFixed(2)} degrees up`);
  check(b.buttons.join(', ') === 'Gear, Flaps up, Flaps down, Brakes' && b.reads === '30°' && b.rudder && !b.stripes && b.engines === null && b.plumes.length === 0,
    'its own buttons: Gear, the flap rocker at "30°" and Brakes, no Boards; the rudder slider; no caution stripes on the throttle, and no plumes',
    `${b.buttons.join(', ')}; the indicator reads "${b.reads}"; the slider ${b.rudder ? 'shown' : 'NOT SHOWN'}; stripes ${b.stripes}; ${b.plumes.length} plumes`);
  check(inPicture(bFramed), 'parked: all of the B-26B, wingtips and all, is in the picture', box(bFramed));
  // Both propellers turn, together, at idle and at full power.
  const turns = () => k.evaluate(() => window.fsg.picture.propellerTurns);
  const turned = async () => { const from = await turns(); await k.waitForTimeout(500); return [from, await turns()]; };
  const together = ([from, to]) => from.length === 2 && to.length === 2 && from.every((x, side) => x !== to[side]) && from[0] === from[1] && to[0] === to[1];
  const idleTurns = await turned(), bLine = await powerLine();
  if (shots) await k.screenshot({ path: join(shots, 'b26b-start.png') });
  // The rocker: Dn to 40, where Dn is dimmed; Up four times to Up, where Up is dimmed; Dn three times, back to 30.
  const bStepped = [], bLooked = [await rocker()];
  for (const way of ['down', 'up', 'up', 'up', 'up', 'down', 'down', 'down']) { await k.click(`#flaps-${way}`, { force: true }); const r = await rocker(); bLooked.push(r); bStepped.push(`${r.reads}${r.up ? ' (Up dimmed)' : ''}${r.down ? ' (Dn dimmed)' : ''}`); }
  check(bStepped.join(', ') === '40° (Dn dimmed), 30°, 20°, 10°, Up (Up dimmed), 10°, 20°, 30°' && (await rocker()).flaps === 0.75 && bLooked.every((r) => r.inside && r.size === '15px'),
    'the rocker steps Up, 10°, 20°, 30°, 40°, its word inside its capsule at every setting', bStepped.join(', '));
  // Full throttle, on the brakes.
  await thumbAt(1);
  const bFull = await k.waitForFunction(() => window.fsg.pilot.throttle === 1 && window.fsg.picture.propellerRpm > 1349 && window.hudSays.includes('RPM 100%'), null, { timeout: 30000 }).then(() => true, () => false);
  const bf = await flown(), bFullLine = await powerLine(), fullTurns = await turned();
  check(b.hudSays.includes('IDLE') && bFull && !bf.hudSays.some((w) => /^(MIL|AB|IDLE|N1)/.test(w)) && Math.abs(b.propellerRpm - 405) < 1 && bf.wheelsDown === 3,
    'its HUD reads IDLE parked, its engines settled at idle, and "RPM 100%" at full throttle, never MIL or AB; its propellers go from 405 rpm to 1,350',
    `parked the HUD writes ${b.hudSays.filter((w) => /IDLE|MIL|AB|%/.test(w)).join(', ')}, at full throttle ${bf.hudSays.filter((w) => /IDLE|MIL|AB|%/.test(w)).join(', ')}; the propellers ${b.propellerRpm?.toFixed(0)} rpm, then ${bf.propellerRpm?.toFixed(0)}`);
  check(together(idleTurns) && together(fullTurns), 'both propellers turn, together, at idle and at full power', `at idle ${idleTurns.map((x) => x.map((a) => a.toFixed(2)).join(' and ')).join(', then ')} radians round; at full power ${fullTurns.map((x) => x.map((a) => a.toFixed(2)).join(' and ')).join(', then ')}`);
  check(clearOf(bLine) && clearOf(bFullLine), 'the B-26B\'s power line overlaps no other HUD text and no control, parked and at full throttle', `${told(bLine)}; ${told(bFullLine)}`);
  // In the air: brakes off; full back tilt from 60 knots until every wheel is off, then the phone level, until it is 300 ft
  // up (the plan's: held, it is off at about 94 knots).
  await k.click('#brake', { force: true });
  await k.evaluate(() => { window.held = { back: 0, clockwise: 0, level: true }; });
  const bRolled = await until(() => window.fsg.picture.knots >= 60, null, 90000);
  await k.evaluate(() => { window.held = { back: 27, clockwise: 0, level: true }; });
  const bOff = await until(() => window.fsg.picture.wheelsDown === 0, null, 60000);
  await k.evaluate(() => { window.held = { back: 0, clockwise: 0, level: true }; });
  const bUp = await until(() => window.fsg.picture.wheelsDown === 0 && window.fsg.picture.aboveGroundFt > 300 + 7.7, null, 90000);
  const ba = await flown(), baFramed = await k.evaluate(() => window.fsg.framed);
  check(bRolled && bOff && bUp && ba.ended === null && inPicture(baFramed),
    'in the air (off with full back tilt, then the phone level, 300 ft up): all of the B-26B, wingtips and all, is in the picture',
    `${bRolled ? '' : 'NEVER REACHED 60 KT; '}${bOff ? '' : 'NEVER OFF; '}${(ba.aboveGroundFt - 7.7).toFixed(0)} ft up at ${ba.knots.toFixed(0)} kt, the nose ${ba.pitchDeg.toFixed(1)} degrees up, banked ${ba.rollDeg.toFixed(1)}; ${box(baFramed)}`);
  if (shots) await k.screenshot({ path: join(shots, 'b26b-air.png') });
  await k.click('#pause');
  const bPaused = await row();
  check(bPaused.shown && bPaused.value === 'b26b', 'paused: the Airplane tab is on the B-26B', bPaused.reads);

  // The F-35A (0.0.69): picked in flight, paused, from the B-26B's.
  await pickPaused('f35a');
  await k.evaluate(() => { window.held = { back: 0, clockwise: 0 }; });
  check(await change('f35a'), 'New flight: the F-35A flies, with no page loaded', `${changes.at(-1)} ms`);
  await k.waitForTimeout(800);
  const flapsDown = (f) => f.wheelsDown === 3 && f.groundKt < 0.1 && fromStartFt(f) < 1 && Math.abs(f.headingDeg - 90) < 0.1 && f.wheelsIn.length === 3 && f.wheelsIn.every((inches) => Math.abs(inches) <= 1) &&
    f.surfaces.gear === 1 && f.surfaces.flaps === 1 && Math.abs(f.model.gear - 1) < 1e-5 && Math.abs(f.model.flaps - 1) < 1e-5 && f.ended === null;
  const l = await flown(), lFramed = await k.evaluate(() => window.fsg.framed);
  // (Since 0.0.86, milestone 9's pull request 6, on the owner's model's wheels: 1.05 degrees nose up, as the real jet stands. To 0.0.85 the line was "level", within 0.2.)
  check(flapsDown(l) && Math.abs(noseUpDeg(l) - 1.05) < 0.2 && l.pilot.brake === true,
    'the F-35A on the numbers of 8R, on its three wheels 1.05 degrees nose up as its model stands, its model\'s tyres on the runway within 1 in; gear and flaps down, brakes on', `${where(l)}; the nose ${noseUpDeg(l).toFixed(2)} degrees up`);
  check(l.buttons.join(', ') === 'Gear, Boards, Brakes' && l.rudder && l.stripes && l.engines?.afterburner.length === 1 && l.plumes.length === 1 && !l.plumes[0].lit && l.propellerRpm === null,
    'its own buttons: Gear, Boards and Brakes, no Flaps button and no rocker; the rudder slider; caution stripes on the throttle; one plume, out at idle',
    `${l.buttons.join(', ')}; the slider ${l.rudder ? 'shown' : 'NOT SHOWN'}; stripes ${l.stripes}; ${l.plumes.length} plume`);
  check(inPicture(lFramed), 'parked: all of the F-35A is in the picture', box(lFramed));
  const lIdleLine = await powerLine();
  if (shots) await k.screenshot({ path: join(shots, 'f35a-start.png') });
  // The Advanced trim switch is in Settings whatever is flying (0.0.88: milestone 10, docs/milestones/10.md, pull request 2;
  // the owner, 2 January 2027: "Always there"). To 0.0.87 the line was "no Advanced trim row while it is the airplane". In
  // the F-35A, on, it does nothing: no Trim button.
  await k.click('#pause'); await k.click('#to-settings');
  const lRow = await k.evaluate(() => ({ shown: document.getElementById('copilot-trim').checkVisibility(), others: ['hud-switch', 'random-switch', 'dev-switch'].every((id) => document.getElementById(id).checkVisibility()) }));
  if (shots) await k.screenshot({ path: join(shots, 'f35a-settings.png') });
  await k.click('#copilot-trim');
  await k.click('#new-flight');
  await k.waitForFunction(() => window.fsg.mode === 'flying' && window.fsg.picture.states > 0, null, { timeout: 10000 });
  await k.waitForTimeout(500);
  const lTrim = await k.evaluate(() => ({ ...window.fsg.copilotTrim, button: document.getElementById('trim').checkVisibility() }));
  check(lRow.shown && lRow.others && lTrim.on && !lTrim.flying && !lTrim.button, 'the F-35A flying, paused: the Advanced trim switch is in Settings and can be turned on; on, the F-35A still has no Trim button', `${JSON.stringify(lRow)}; ${JSON.stringify(lTrim)}`);
  await k.evaluate(() => { document.getElementById('copilot-trim').click(); });   // off again, as it was
  // MIL, on the brakes: no plume, the HUD through its RPM to MIL. Then all of the throttle: one plume, and AB.
  await k.evaluate(() => { window.said = new Set(); window.sayer = setInterval(() => { for (const w of window.hudSays) if (/^(RPM \d+%|AB \d+%|IDLE|MIL)$/.test(w)) window.said.add(w); }, 20); });
  await thumbAt(0.72);
  const lMil = await until(() => window.hudSays.includes('MIL'), null, 30000);
  const lm = await flown(), lMilLine = await powerLine();
  await thumbAt(1);
  const lBurner = await until(() => window.hudSays.includes('AB 100%') && window.fsg.picture.plumes[0].lengthM > 4.7, null, 30000);
  const lb = await flown(), lBurnerLine = await powerLine(), saidAll = await k.evaluate(() => { clearInterval(window.sayer); return [...window.said]; });
  check(lMil && lm.pilot.throttle === 0.8 && !lm.plumes[0].lit && lBurner && lb.plumes[0].lit && saidAll.includes('IDLE') && saidAll.some((w) => /^RPM/.test(w)) && saidAll.includes('MIL') && saidAll.includes('AB 100%') && saidAll.some((w) => /^AB \d\d?%$/.test(w)),
    'its HUD reads IDLE, "RPM nn%", MIL and "AB nn%"; its one plume is out at MIL and lit in the afterburner', `it wrote ${saidAll.slice(0, 4).join(', ')} ... ${saidAll.slice(-4).join(', ')}; the plume ${lm.plumes[0].lit ? 'LIT' : 'out'} at MIL, ${lb.plumes[0].lengthM.toFixed(2)} m long at full afterburner`);
  check([lIdleLine, lMilLine, lBurnerLine].every(clearOf), 'the F-35A\'s power line overlaps no other HUD text and no control, at idle, MIL and in afterburner', [lIdleLine, lMilLine, lBurnerLine].map(told).join('; '));
  if (shots) await k.screenshot({ path: join(shots, 'f35a-burner.png') });
  // In the air: brakes off; full back tilt from 100 knots until every wheel is off, then the phone level, until it is 300 ft
  // up (docs/milestones/8.md, pull request 5: off at 174 knots).
  await k.click('#brake', { force: true });
  await k.evaluate(() => { window.held = { back: 0, clockwise: 0, level: true }; });
  const lRolled = await until(() => window.fsg.picture.knots >= 100, null, 90000);
  await k.evaluate(() => { window.held = { back: 27, clockwise: 0, level: true }; });
  const lOff = await until(() => window.fsg.picture.wheelsDown === 0, null, 60000);
  await k.evaluate(() => { window.held = { back: 0, clockwise: 0, level: true }; });
  const lUp = await until(() => window.fsg.picture.wheelsDown === 0 && window.fsg.picture.aboveGroundFt > 300 + 6.8, null, 60000);
  const la = await flown(), laFramed = await k.evaluate(() => window.fsg.framed);
  check(lRolled && lOff && lUp && la.ended === null && inPicture(laFramed),
    'in the air (off with full back tilt, then the phone level, 300 ft up): all of the F-35A is in the picture',
    `${lRolled ? '' : 'NEVER REACHED 100 KT; '}${lOff ? '' : 'NEVER OFF; '}${(la.aboveGroundFt - 6.8).toFixed(0)} ft up at ${la.knots.toFixed(0)} kt, the nose ${la.pitchDeg.toFixed(1)} degrees up, banked ${la.rollDeg.toFixed(1)}; ${box(laFramed)}`);
  if (shots) await k.screenshot({ path: join(shots, 'f35a-air.png') });
  // The gear up: the flaps go up with it, in JSBSim and on the model, by themselves.
  await k.click('#gear', { force: true });
  const lClean = await until(() => { const f = window.fsg.picture; return f.surfaces.gear === 0 && f.surfaces.flaps === 0 && Math.abs(f.model.flaps) < 1e-5; }, null, 30000);
  const lc = await flown();
  check(lClean, 'the Gear button up: the flaps go up with it by themselves, on the model too', `gear ${lc.surfaces.gear}, flaps ${lc.surfaces.flaps}, the model's flaps ${lc.model.flaps}`);
  if (shots) await k.screenshot({ path: join(shots, 'f35a-clean.png') });
  await k.click('#pause');
  check((await row()).value === 'f35a', 'paused: the Airplane tab is on the F-35A');

  // Back to the F-4C: its five buttons and the caution stripes, on the numbers. (Picked on the pause screen in flight since
  // 0.0.54; to 0.0.53 in Settings, the only place the row was.) The Advanced trim switch is turned on first, the F-35A still
  // the airplane: the F-4C's flight flies Advanced Trim (0.0.88). Then off again, as it was.
  await k.click('#to-settings');
  await k.click('#copilot-trim');
  await k.click('#to-map');
  await pickPaused('f4c');
  await k.evaluate(() => { window.held = { back: 0, clockwise: 0 }; });
  check(await change('f4c'), 'New flight: the F-4C flies, with no page loaded', `${changes.at(-1)} ms`);
  const setThere = await k.evaluate(() => ({ ...window.fsg.copilotTrim, button: document.getElementById('trim').checkVisibility() }));
  check(setThere.on && setThere.flying && setThere.button, 'the Advanced trim switch turned on with the F-35A flying: the next New flight, in the F-4C, flies Advanced Trim, with its Trim button', JSON.stringify(setThere));
  await k.evaluate(() => { document.getElementById('copilot-trim').click(); });
  await k.waitForFunction(() => !window.fsg.copilotTrim.flying, null, { timeout: 10000 });
  await k.waitForTimeout(800);
  const f4 = await flown();
  // Its MIL detent as it was: a thumb at the mark gives MIL, the knob turns orange past it (0.0.56: the KC-135R's detent changed nothing here).
  const f4Mil = await k.evaluate(() => {
    const g = document.querySelector('#throttle .rail').getBoundingClientRect();
    return { x: g.left + g.width / 2, top: g.top, height: g.height };
  });
  const thumbF4 = async (place) => { await k.mouse.move(f4Mil.x, f4Mil.top + (1 - place) * f4Mil.height); await k.mouse.down(); await k.mouse.up(); return k.evaluate(() => ({ throttle: window.fsg.pilot.throttle, burner: document.getElementById('throttle').classList.contains('burner') })); };
  const atMark = await thumbF4(0.72), past = await thumbF4(0.9);
  await thumbF4(0);
  const f4Line = await powerLine();
  check(atMark.throttle === 0.8 && !atMark.burner && past.throttle > 0.8 && past.burner && f4.hudSays.includes('IDLE'),
    'the F-4C\'s throttle as it was: a thumb on the mark is exactly MIL, past the band the knob turns to the afterburner\'s colour; parked, its HUD reads IDLE (0.0.60 to 0.0.63: "RPM 53%")', `${atMark.throttle} at the mark, ${past.throttle.toFixed(3)} past it${past.burner ? ', burner' : ''}; parked the HUD writes ${f4.hudSays.filter((w) => /N1|RPM|IDLE|MIL|AB|%/.test(w)).join(', ')}`);
  check(clearOf(f4Line), 'the F-4C\'s power line overlaps no other HUD text and no control', told(f4Line));
  check(f4.aircraft === 'f4c' && parked(f4) && f4.buttons.join(', ') === 'Gear, Flaps up, Flaps down, Boards, Brakes' && f4.stripes && f4.plumes.length === 2 && f4.propellerRpm === null,
    'pick the F-4C again: on the numbers with Gear, the flap rocker, Boards and Brakes, the throttle\'s caution stripes and its two plumes, and no propeller', `${where(f4)}; ${f4.buttons.join(', ')}`);
  // What the renderer holds, the same airplane at the same place with all the ground round it in: eight changes on, no more
  // than after two.
  const holds = async () => { await k.waitForFunction(() => window.fsg.picture.settled, null, { timeout: 60000 }).catch(() => {}); await k.waitForTimeout(500); return k.evaluate(() => window.fsg.picture.held); };
  const swap = async (model) => { await k.click('#pause'); await pickOn(k, model); return change(model); };
  const swapped = [], held = [];
  for (const model of ['p51d', 'f4c', 'kc135r', 'b26b', 'f35a', 'kc135r', 'f35a', 'f4c']) { swapped.push(await swap(model)); if (model === 'f4c') held.push(await holds()); }
  check(swapped.every(Boolean) && held.length === 2 && held[1].geometries <= held[0].geometries && held[1].textures <= held[0].textures && held[0].geometries > 0,
    'after eight changes of airplane the renderer holds no more geometries and textures than after two', `${JSON.stringify(held[0])} after two, ${JSON.stringify(held[1])} after eight; each change ${changes.slice(-8).join(', ')} ms from the tap until it flies, drawn in software`);
  // The map draws the airplane that is flying, not the one before: its green on the map, zoomed in, for each of two.
  const drawnOnMap = async () => { await k.click('#pause'); await k.waitForTimeout(500); return k.evaluate(() => {
    const c = document.getElementById('map'), px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let green = 0;
    for (let i = 0; i < px.length; i += 4) if (px[i] === 0x7c && px[i + 1] === 0xff && px[i + 2] === 0x4f) green++;
    return green;
  }); };
  const f4cGreen = await drawnOnMap();
  await k.click('#resume');
  await swap('kc135r');
  const kcGreen = await drawnOnMap();
  await k.click('#resume');
  await swap('f4c');
  const f4cGreen2 = await drawnOnMap();
  check(f4cGreen > 0 && f4cGreen === f4cGreen2 && kcGreen !== f4cGreen, 'the map draws the airplane that is flying, and changes with it', `${f4cGreen}, ${kcGreen} and ${f4cGreen2} pixels of the F-4C, the KC-135R and the F-4C again`);

  // Random (milestone 6.5, pull request 2, #139; milestone 7.1, pull request 3): kept as the choice, a new airplane at each New
  // flight, never the one just flown, by its own name to the Worker, with its own rocker; Recenter and Resume keep it. A
  // fresh start draws too, never the one last flown, and its first New flight flies the one parked. A named airplane ends it.
  const visit = () => k.evaluate(() => ({ aircraft: window.fsg.aircraft, choice: window.fsg.choice, saved: localStorage.getItem('fsg.aircraft'), flown: localStorage.getItem('fsg.aircraftFlown'),
    value: document.getElementById('airplane').dataset.model, reads: document.getElementById('airplane-name').textContent, rocker: document.getElementById('flaps-reads').textContent, same: window.sameVisit === true }));
  const onRandom = (v) => AIRPLANES.includes(v.aircraft) && v.choice === 'random' && v.saved === 'random' && v.value === 'random' && v.reads === 'Random' && v.rocker === TAKEOFF_READS[v.aircraft];
  const told2 = (v) => `flies ${v.aircraft} (the rocker reads "${v.rocker}"); the picker reads ${v.reads} (${v.value}); saved ${v.saved}, flown ${v.flown}`;
  await pickPaused('random');
  const five = [];
  for (let n = 0; n < 5; n++) {
    if (n) { await k.waitForTimeout(300); await k.click('#pause'); }
    const flew = await change('random');
    five.push({ flew, ...(await visit()) });
  }
  check(five.every((v, n) => v.flew && v.same && onRandom(v) && v.flown === v.aircraft && v.aircraft !== (n ? five[n - 1].aircraft : 'f4c')),
    'on Random, five New flights never fly the same airplane twice running, the picker reading Random, with no page loaded', `the F-4C, then ${five.map((v) => v.aircraft).join(', ')}`);
  await k.waitForTimeout(300);
  await k.click('#pause');
  await k.click('#recenter');
  const drawnSays = await statusOf(k);
  await k.click('#resume');
  await k.waitForTimeout(500);
  const kept = await visit();
  check(kept.same && kept.aircraft === five[4].aircraft && onRandom(kept) && drawnSays.title === 'Paused' && drawnSays.line === NAMES[MODELS.indexOf(kept.aircraft)], 'Recenter and Resume keep the airplane drawn, and paused the status line names it', `${told2(kept)}; "${drawnSays.title}" "${drawnSays.line}"`);
  await k.goto(base);
  const redrawReady = await pick.ready(), redrawn = await visit();
  const redrawFlew = await pick.fly(), firstFlown = await visit();
  check(redrawReady && redrawFlew && onRandom(redrawn) && redrawn.aircraft !== kept.aircraft && redrawn.flown === kept.aircraft && firstFlown.aircraft === redrawn.aircraft && firstFlown.flown === redrawn.aircraft,
    'a fresh start with Random saved parks another airplane than the last one flown, and the first New flight flies that one', `${told2(redrawn)}; then ${told2(firstFlown)}`);
  const named = AIRPLANES.find((m) => m !== redrawn.aircraft);
  await k.click('#pause');
  await pickPaused(named);
  await change(named);
  const ended = await visit();
  await k.goto(base);
  await pick.ready();
  const stays = await visit();
  check([ended, stays].every((v) => v.aircraft === named && v.saved === named && v.choice === named && v.value === named && v.rocker === TAKEOFF_READS[named]),
    'picking a named airplane ends Random: New flight flies it, and the next fresh start parks it again', `${told2(ended)}; then ${told2(stays)}`);

  // Another airplane picked before the first New flight of a visit: that one is flown, not the one parked.
  const other = AIRPLANES.find((m) => m !== named);
  await k.evaluate(() => { window.sameVisit = true; });
  await pickOn(k, other);
  check(await change(other) && (await visit()).flown === other, 'picked before the first New flight of a visit: New flight flies it', told2(await visit()));

  // Offline, after that one visit's download: every airplane flies, on the numbers with its three tyres on the runway.
  await k.waitForFunction(() => window.fsg.offline === 'yes', null, { timeout: 30000 }).catch(() => {});
  await picking.setOffline(true);
  await k.reload();
  const offlineReady = await pick.ready(), offline = [];
  await k.evaluate(() => { window.sameVisit = true; });
  for (const model of AIRPLANES) {
    if (offline.length) await k.click('#pause');
    await pickOn(k, model);
    const flew = await change(model);
    await k.waitForTimeout(800);
    const f = await flown();
    offline.push({ model, ok: flew && f.aircraft === model && f.loaded && f.wheelsDown === 3 && fromStartFt(f) < 1 && f.wheelsIn.every((inches) => Math.abs(inches) <= 1) && f.reads === TAKEOFF_READS[model], wheels: f.wheelsIn });
  }
  check(offlineReady && offline.every(({ ok }) => ok), 'with the network off, every airplane flies, on the numbers with its three tyres on the runway within 1 in', offline.map(({ model, ok, wheels }) => `${model} ${ok ? 'flies' : 'DOES NOT'} (${wheels.map((x) => x.toFixed(2)).join(', ')} in)`).join('; '));
  await picking.setOffline(false);
  check(pickErrs.length === 0, 'no page errors or console errors with the picker', pickErrs.join(' | '));
  await picking.close();

  // A saved name that is not in the list (an airplane since taken out, or made up): the first in the list.
  for (const saved of ['f111', 'f4c-simple', 'c172p', 'Random']) {   // 'Random' as the picker writes it, not its kept name 'random' (0.0.61)
    const madeUp = await browser.newContext({ viewport: { width: 852, height: 393 }, serviceWorkers: 'block', permissions: MOTION });
    const m = await madeUp.newPage();
    const madeErrs = [];
    m.on('pageerror', (error) => madeErrs.push(String(error)));
    m.on('console', (msg) => { if (msg.type() === 'error') madeErrs.push(msg.text()); });
    await m.addInitScript((name) => { try { localStorage.setItem('fsg.aircraft', name); } catch { /* not yet on the page's origin */ } }, saved);
    await m.goto(base);
    await on(m).ready();
    const firstIs = await m.evaluate(() => ({ aircraft: window.fsg.aircraft, value: document.getElementById('airplane').dataset.model }));
    check(firstIs.aircraft === 'f4c' && firstIs.value === 'f4c' && (await on(m).fly()) && madeErrs.length === 0, `a saved name not in the list, "${saved}", gives the first in the list, the F-4C, and it flies`, `${firstIs.aircraft}; the picker reads ${firstIs.value}${madeErrs.length ? `; ${madeErrs.join(' | ')}` : ''}`);
    await madeUp.close();
  }
  // Storage blocked (milestone 6.5, pull request 2: "With storage blocked the app flies the F-4C, as now"), Random or no Random.
  {
    const blocked = await browser.newContext({ viewport: { width: 852, height: 393 }, serviceWorkers: 'block', permissions: MOTION });
    const b = await blocked.newPage();
    const blockedErrs = [];
    b.on('pageerror', (error) => blockedErrs.push(String(error)));
    b.on('console', (msg) => { if (msg.type() === 'error') blockedErrs.push(msg.text()); });
    await b.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } }); });
    await b.goto(base);
    const blockedReady = await on(b).ready();
    const blockedIs = await b.evaluate(() => ({ aircraft: window.fsg.aircraft, value: document.getElementById('airplane').dataset.model }));
    check(blockedReady && blockedIs.aircraft === 'f4c' && blockedIs.value === 'f4c' && (await on(b).fly()) && blockedErrs.length === 0, 'with storage blocked, the first in the list, the F-4C, and it flies',
      `${blockedIs.aircraft}; the picker reads ${blockedIs.value}${blockedErrs.length ? `; ${blockedErrs.join(' | ')}` : ''}`);
    await blocked.close();
  }
}

// 12. The F-4C's first flight (milestone 3 re-planned, pull request 4; docs/milestones/3-replan.md, PR 4). A visit of
//     its own with nothing saved, as a new install has it, flown on the screen's own controls with the made-up tilt. The
//     plan's lines: Fly shows the F-4C on the numbers, wheels within 1 in, flaps "1/2"; tilted right on the runway
//     the rudder moves on the model and the ailerons do not; in the air the ailerons do; full afterburner and full back
//     tilt, eased after liftoff: off between 150 and 190 knots; plumes lit; 0 console errors.
//     How it is flown: parked on the brakes, the device is turned 26 degrees clockwise and back (the rudder, with no
//     speed at all); then Brakes off and the throttle to the top; at 100 knots it is turned 26 degrees clockwise again
//     for a moment (the rudder on the roll), and from then on the made-up pilot steers for the runway's heading with
//     the tilt, as a pilot does, and tips the device full back (27 degrees; 25 is all of the stick) until every wheel
//     is off; then eased to 4.3 degrees back (a tenth of the stick), the wings held level with the tilt; half a second
//     later it is turned 20 degrees clockwise for a moment (the ailerons). Its pictures are taken at two device
//     pixels to the point, as part 10's plumes are; the one on the roll is from a second roll, after a Restart, flown
//     for the picture alone.
//     (Feel round 1, version 0.0.26, docs/milestones/3-feel-round-1.md: the roll stick now goes through the softer middle,
//     so the same turn of the device moves the rudder and the ailerons less. The device is turned further, 26 degrees
//     where it was 20 and 20 where it was 10, so that the surfaces still go as far over as these lines look for; what
//     the lines look for is as it was.)
//     (Milestone 4.5, pull request 8, version 0.0.42; docs/milestones/4.5.md; the owner, 7 December 2026: the slider
//     steers and the tilt is the ailerons, always. The plan's line "tilted right on the runway the rudder moves on the
//     model and the ailerons do not" is replaced by that decision; it was met from 0.0.23 to 0.0.41. In its place:
//     tilted right on the runway the ailerons move on the model and the rudder does not; the rudder slider slid right
//     there moves the rudder and not the ailerons, and on the roll brings the nose right. How it is flown now: where
//     the device was turned on the ground, the slider is slid full right, 50 points, and the device is turned too,
//     standing, to see the ailerons; from 100 knots the made-up pilot steers for the runway's heading with the
//     slider, his thumb down on it to the liftoff, a quarter of it for each degree the nose is off, and the tilt
//     holds the wings level. First written with the thumb moved from outside the page, a look and a move at a time:
//     this browser took so long over each that the slide meant for 100 knots went in at 143 and the steering ran
//     seconds late, 4 degrees off at the liftoff. The thumb's moves on the roll are now made in the page, every 50 ms,
//     as the tilt's steering was.)
//     (First written with the pictures taken in the one takeoff: this browser, drawing in software, takes three or
//     four seconds over a picture at two pixels to the point, so the tilt meant for a moment at 100 knots was held to
//     135 or 158 and the full back tilt went in at 186: off at 193 and 196 knots. The airplane was not at fault: a
//     picture is no longer taken between 100 knots and the liftoff.)
if (part(12)) {
  const fresh = await browser.newContext({ viewport: { width: 852, height: 393 }, serviceWorkers: 'block', permissions: MOTION });
  const s = await fresh.newPage();
  const errs = [];
  s.on('pageerror', (error) => errs.push(String(error)));
  s.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await s.goto(base);
  await s.evaluate(madeUpDevice);
  // The rudder slider under a thumb: down on its middle, slid `points` right of where it landed, and lifted.
  const thumb = {
    at: null,
    async down() { const b = await s.locator('#rudder').boundingBox(); this.at = [b.x + b.width / 2, b.y + b.height / 2]; await s.mouse.move(...this.at); await s.mouse.down(); },
    async slide(points) { await s.mouse.move(this.at[0] + points, this.at[1], { steps: 2 }); },
    async lift() { await s.mouse.up(); },
  };
  // The made-up pilot's thumb on the roll, moved in the page every 50 ms (this browser, drawing in software, is too slow
  // to steer by from outside): once the real thumb is down on the slider (thumb.down, the mouse: pointer 1), its moves
  // are made here. window.thumbs: 'right at 100' slides it full right from 100 knots, keeps what the page shows at the
  // first frame drawn with the rudder over (window.nudge.first) and, once the nose has come a degree and a half right,
  // what it shows then (window.nudge.last), and goes on to 'steer'; 'steer' slides it toward the runway's heading, a
  // quarter of the slider for each degree the nose is off, four fifths at the most.
  const thumbs = (how) => s.evaluate(([h, at]) => {
    window.thumbs = h;
    window.thumbsTimer ??= setInterval(() => {
      const p = window.fsg.picture, mode = window.thumbs;
      const points = mode === 'steer' ? Math.max(-40, Math.min(40, 12.5 * (90 - p.headingDeg))) : mode === 'right at 100' && p.knots >= 100 ? 50 : null;
      if (points !== null) document.getElementById('rudder').dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientX: at[0] + points, clientY: at[1], bubbles: true }));
      if (mode !== 'right at 100' || points === null) return;
      const seen = () => JSON.parse(JSON.stringify({ ...p, stick: window.fsg.stick, pilot: window.fsg.pilot, mode: window.fsg.mode }));
      window.nudge ??= {};
      if (!window.nudge.first && p.surfaces.rudder > 0.8 && p.drawn.rudder > 0.8 && Math.abs(p.model.rudder - p.drawn.rudder) < 1e-5) window.nudge.first = seen();
      if (window.nudge.first && p.headingDeg >= 91.5) { window.nudge.last = seen(); window.thumbs = 'steer'; }
    }, 50);
  }, [how, thumb.at]);
  const simple = on(s);
  const hold = (back, clockwise) => s.evaluate(([b, cw]) => { window.held = cw === 'level' ? { back: b, clockwise: window.held.clockwise, level: true } : { back: b, clockwise: cw }; }, [back, clockwise]);
  const now = () => s.evaluate(() => ({ ...window.fsg.picture, stick: window.fsg.stick, pilot: window.fsg.pilot, mode: window.fsg.mode }));
  const until = (test, arg, timeout = 90000) => s.waitForFunction(test, arg, { timeout, polling: 50 }).then(() => true, () => false);
  // A picture at an iPhone's own sharpness: the page is shown at two pixels a point for the moment, and put back at one.
  const cdp12 = await fresh.newCDPSession(s);
  const shot = async (name, wait = 800) => {
    if (!shots) return;
    await cdp12.send('Emulation.setDeviceMetricsOverride', { width: 852, height: 393, deviceScaleFactor: 2, mobile: false });
    await s.waitForTimeout(wait);
    writeFileSync(join(shots, name), Buffer.from((await cdp12.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    await cdp12.send('Emulation.setDeviceMetricsOverride', { width: 852, height: 393, deviceScaleFactor: 1, mobile: false });
  };
  // A part of the model is where JSBSim had it in the state the frame was drawn from (within the clip's last millionth).
  const drawnAs = (p, part) => Math.abs(p.model[part] - p.drawn[part]) < 1e-5;
  const parts = (p) => `rudder ${p.surfaces.rudder.toFixed(3)} in JSBSim and ${p.model.rudder.toFixed(3)} on the model, ailerons ${p.surfaces.aileron.toFixed(3)} and ${p.model.aileron.toFixed(3)} (0.5 is neutral)`;

  check(await simple.ready(), 'the F-4C: Fly is ready on a visit with nothing saved');
  const picked = await s.evaluate(() => ({ aircraft: window.fsg.aircraft, saved: localStorage.getItem('fsg.aircraft'), reads: document.getElementById('airplane-name').textContent, value: document.getElementById('airplane').dataset.model }));
  const js12 = await simple.jsbsim();
  check(picked.aircraft === 'f4c' && picked.saved === null && picked.value === 'f4c' && picked.reads === CARDS.f4c && !js12.error && js12.build === 'weh',
    'a new install flies the F-4C, on the fast build, and the picker reads "F-4C"', `${picked.aircraft}; nothing saved: ${picked.saved === null}; the picker reads "${picked.reads}"; ${js12.error ?? js12.says}`);
  check(await simple.fly(), 'New flight shows its flight within 3 s');
  await s.waitForTimeout(800);
  const numbers = await now();
  const buttons12 = await s.evaluate(() => [...document.querySelectorAll('#toggles button')].filter((b) => b.getClientRects().length > 0).map((b) => b.textContent || b.getAttribute('aria-label')));
  const reads12 = await s.locator('#flaps-reads').textContent();
  check(parked(numbers) && reads12 === '1/2' && buttons12.join(', ') === 'Gear, Flaps up, Flaps down, Boards, Brakes' && numbers.plumes.length === 2 && numbers.plumes.every((p) => !p.lit) && numbers.sizeM > 15,
    'New flight shows the F-4C on the numbers, wheels within 1 in, flaps "1/2", with the owner\'s model, its five buttons and its two plumes, out at idle', `${where(numbers)}; the lever reads "${reads12}"; buttons ${buttons12.join(', ')}; ${numbers.sizeM?.toFixed(1)} m long; ${numbers.plumes.length} plumes`);
  check(numbers.surfaces.rudder === 0.5 && numbers.surfaces.aileron === 0.5 && drawnAs(numbers, 'rudder') && drawnAs(numbers, 'aileron'), 'phone level, parked: the rudder and the ailerons are neutral', parts(numbers));
  await shot('f4c-first-flight-numbers.png');

  // Parked on the brakes, the device turned 26 degrees clockwise: the ailerons go over, the rudder stays where it is.
  await hold(0, 26);
  const overParked = await until(() => { const p = window.fsg.picture; return p.surfaces.aileron > 0.8 && p.drawn && p.drawn.aileron > 0.8 && Math.abs(p.model.aileron - p.drawn.aileron) < 1e-5; }, null, 5000);
  const standing = await now();
  await hold(0, 0);
  const backParked = await until(() => window.fsg.picture.surfaces.aileron === 0.5, null, 5000);
  check(overParked && backParked && standing.wheelsDown === 3 && standing.groundKt < 0.1 && standing.stick.roll > 0.6 && standing.surfaces.rudder === 0.5 && Math.abs(standing.model.rudder - 0.5) < 1e-5,
    'tilted right standing on the runway: the ailerons move on the model and the rudder does not', `stick ${standing.stick.roll.toFixed(2)} right; ${parts(standing)}`);
  // The same, the slider slid full right: the rudder goes over, the ailerons stay where they are; lifted, it comes back.
  await thumb.down();
  await thumb.slide(50);
  const sliderParked = await until(() => { const p = window.fsg.picture; return p.surfaces.rudder > 0.8 && p.drawn && p.drawn.rudder > 0.8 && Math.abs(p.model.rudder - p.drawn.rudder) < 1e-5; }, null, 5000);
  const slid = await now();
  await thumb.lift();
  const sliderBack = await until(() => window.fsg.picture.surfaces.rudder === 0.5, null, 5000);
  check(sliderParked && sliderBack && slid.wheelsDown === 3 && slid.groundKt < 0.1 && slid.pilot.rudder === 1 && slid.surfaces.aileron === 0.5 && Math.abs(slid.model.aileron - 0.5) < 1e-5,
    'the slider slid right standing on the runway: the rudder moves on the model and the ailerons do not', `slider ${slid.pilot.rudder} right; ${parts(slid)}`);

  // The takeoff: Brakes off, the throttle to the top.
  await s.click('#brake');
  {
    const knob = await s.locator('#throttle .thumb').boundingBox();
    await s.mouse.move(knob.x + knob.width / 2, knob.y + knob.height / 2);
    await s.mouse.down();
    await s.mouse.move(knob.x + knob.width / 2, 2, { steps: 10 });
    await s.mouse.up();
  }
  // On the roll at 100 knots, the slider slid full right for a moment: the thumb goes down on it now, before there is any speed.
  await thumb.down();
  await thumbs('right at 100');
  const lit = await until(() => window.fsg.picture.engines.afterburner.every((x) => x === 1) && window.fsg.picture.plumes.every((p) => p.lit), null, 20000);
  await until(() => window.fsg.picture.knots >= 100, null, 60000);
  const overRolling = await until(() => Boolean(window.nudge?.last), null, 8000);
  const { first: rolling, last: rolled } = await s.evaluate(() => window.nudge ?? {});
  // From here the pilot steers for the runway's heading with the slider, his thumb still down on it, and tips the device
  // full back until every wheel is off; then lifts his thumb and eases. The tilt holds the wings level on the roll.
  await hold(27, 'level');
  await thumbs('steer');
  check(overRolling && rolling && rolled && rolling.wheelsDown === 3 && rolled.wheelsDown === 3 && rolling.knots >= 100 && rolling.knots < 115 && rolling.pilot.throttle === 1 && rolling.pilot.rudder === 1 && rolling.surfaces.aileron === 0.5 && rolled.surfaces.aileron === 0.5 && Math.abs(rolling.model.aileron - 0.5) < 1e-5 && Math.abs(rolled.model.aileron - 0.5) < 1e-5 && rolled.headingDeg > rolling.headingDeg,
    'the slider slid right on the roll: the rudder moves on the model and the ailerons do not, and the nose comes right', `at ${rolling.knots.toFixed(0)} kt, slider ${rolling.pilot.rudder} right: ${parts(rolling)}; heading ${rolling.headingDeg.toFixed(2)}, then ${rolled.headingDeg.toFixed(2)} at ${rolled.knots.toFixed(0)} kt`);
  await until(() => window.fsg.stick.pitch === 1, null, 3000);
  const backAt = await now();
  const off = await until(() => window.fsg.picture.wheelsDown === 0, null, 30000);
  const liftoff = await now();
  await thumbs(null);
  await thumb.lift();
  await hold(4.3, 'level');
  check(off && Math.abs(liftoff.headingDeg - 90) < 3 && Math.abs(liftoff.northFt) < 75,
    'steered with the slider to the liftoff: the nose within 3 degrees of the runway\'s heading, the airplane over the runway', `heading ${liftoff.headingDeg.toFixed(2)}, ${Math.abs(liftoff.northFt).toFixed(0)} ft from the centreline (the line is 75 ft, as on the test field; 8R is 100 ft either side); ${parts(liftoff)}`);
  check(off && lit && backAt.stick.pitch === 1 && backAt.wheelsDown === 3 && backAt.knots < 150 && liftoff.pilot.throttle === 1 && liftoff.surfaces.flaps === 0.5 && liftoff.knots >= 150 && liftoff.knots <= 190,
    'full afterburner and full back tilt, eased after liftoff: off between 150 and 190 knots', `full back from ${backAt.knots.toFixed(0)} kt (stick ${backAt.stick.pitch.toFixed(2)} back); every wheel off at ${liftoff.knots.toFixed(1)} kt, the nose ${liftoff.reading.pitch.toFixed(1)} degrees up, heading ${liftoff.headingDeg.toFixed(1)}, flaps ${liftoff.surfaces.flaps}`);
  // In the air, half a second on, turned 20 degrees clockwise for a moment: the ailerons move on the model.
  await s.waitForTimeout(600);
  const levelled = await now();
  await hold(4.3, 20);
  const rollingRight = await until(() => { const p = window.fsg.picture; return p.wheelsDown === 0 && p.surfaces.aileron > 0.6 && p.drawn.aileron > 0.6 && Math.abs(p.model.aileron - p.drawn.aileron) < 1e-5; }, null, 5000);
  const air = await now();
  await hold(4.3, 'level');
  check(rollingRight && air.wheelsDown === 0 && air.stick.roll > 0.25 && air.surfaces.aileron > 0.6 && drawnAs(air, 'aileron'),
    'in the air the ailerons do move on the model with the tilt', `stick ${air.stick.roll.toFixed(2)} right at ${air.knots.toFixed(0)} kt: ${parts(air)}; before the tilt: ${parts(levelled)}`);
  check(air.engines.afterburner.every((x) => x === 1) && air.plumes.length === 2 && air.plumes.every((p) => p.lit && p.lengthM === 4.5), 'plumes lit: in the air in full afterburner both show, at full length', air.plumes.map((p) => (p.lit ? `lit, ${p.lengthM} m` : 'out')).join(' and '));
  // A few seconds of the climb, eased: still flying, the nose up, the wings near level, speeding up.
  await s.waitForTimeout(2000);
  await shot('f4c-first-flight-airborne-afterburner.png', 400);
  const climbing = await now();
  check(climbing.mode === 'flying' && climbing.ended === null && climbing.wheelsDown === 0 && climbing.aboveGroundFt > liftoff.aboveGroundFt + 10 && climbing.reading.pitch > 0 && climbing.reading.pitch < 30 && Math.abs(climbing.reading.roll) < 20 && climbing.knots > liftoff.knots,
    'eased, it climbs away: nose up, wings near level, speeding up', `${((climbing.time - liftoff.time)).toFixed(1)} s after liftoff: ${(climbing.aboveGroundFt - 6.403).toFixed(0)} ft up, ${climbing.knots.toFixed(0)} kt, the nose ${climbing.reading.pitch.toFixed(1)} degrees up, banked ${climbing.reading.roll.toFixed(1)}`);
  // Paused: the picker reads "F-4C". (Since pull request 8 of milestone 4 its row is hidden, the list having one airplane;
  // since 0.0.52, with the P-51D in the list, it was hidden in flight all the same: Settings only, part 11. Overruled by
  // the owner, 11 December 2026, milestone 5's feel round 2: since 0.0.54 it is shown in flight too, and this line's
  // "its row not shown in flight" is replaced. The whole run of 0.0.54 failed here on the old wording, on record in
  // docs/milestones/5.md. From 0.0.56 to 0.0.60 it failed again, still listing two airplanes where there were three:
  // since 0.0.61 it lists every option, Random last.)
  await s.click('#pause');
  await s.click('#to-airplane');
  const pausedPicker = { mode: await s.evaluate(() => window.fsg.mode), ...(await checkedOf(s)) };
  check(pausedPicker.mode === 'paused' && pausedPicker.reads === CARDS.f4c && pausedPicker.value === 'f4c', 'paused: the Airplane tab is on the F-4C (part 11 goes round the rest)', pausedPicker.reads);
  await shot('f4c-first-flight-pause-picker.png');
  // For the picture alone: a second roll after a Restart, the slider slid full right at 100 knots.
  if (shots) {
    const flightBefore = (await now()).flight;
    await hold(0, 0);
    await s.click('#new-flight');
    await until((m) => window.fsg.picture.flight > m && window.fsg.picture.flying, flightBefore, 10000);
    await s.waitForTimeout(1500);
    await s.click('#brake');
    const knob = await s.locator('#throttle .thumb').boundingBox();
    await s.mouse.move(knob.x + knob.width / 2, knob.y + knob.height / 2);
    await s.mouse.down();
    await s.mouse.move(knob.x + knob.width / 2, 2, { steps: 10 });
    await s.mouse.up();
    await until(() => window.fsg.picture.knots >= 100, null, 60000);
    await thumb.down();
    await thumb.slide(50);
    await until(() => window.fsg.picture.drawn.rudder > 0.8, null, 5000);
    const before = await now();
    await shot('f4c-first-flight-roll-slider-right.png', 300);
    const after = await now();
    await thumb.lift();
    check(before.wheelsDown === 3 && after.wheelsDown === 3 && before.surfaces.rudder > 0.8 && after.surfaces.rudder > 0.8 && before.surfaces.aileron === 0.5 && after.surfaces.aileron === 0.5,
      'the picture on the roll: every wheel down, the rudder over and the ailerons neutral before it and after', `${before.knots.toFixed(0)} kt before and ${after.knots.toFixed(0)} after; ${parts(after)}; heading ${before.headingDeg.toFixed(1)} and ${after.headingDeg.toFixed(1)}`);
  }
  check(errs.length === 0, 'no page errors or console errors on the F-4C\'s first flight', errs.join(' | '));
  await fresh.close();
}

// 13. A visit closed during Hawaii's download (milestone 4, pull request 5; docs/milestones/4.md, PR 5): the next visit
//     carries on from where it was, fetching nothing already on the device, and starts JSBSim on the fast build (the
//     start marker is never set while it downloads). Each sheet is held back a little, so the first visit is closed
//     with a third or more of Hawaii stored and the rest still to come.
if (part(13)) {
  const closing = await f4cContext({ viewport: { width: 852, height: 393 }, permissions: MOTION });
  const errs = [];
  const listen = (q) => { q.on('pageerror', (error) => errs.push(String(error))); q.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); };
  slow = 300;
  sheets.length = 0;
  const one = await closing.newPage();
  listen(one);
  await one.goto(base);
  await one.waitForFunction(() => window.fsg.hawaii.have >= window.fsg.hawaii.total / 3 && window.fsg.hawaii.have < window.fsg.hawaii.total, null, { timeout: 60000 }).catch(() => {});
  const nameOf = (url) => decodeURIComponent(new URL(url).pathname.slice('/fsg/terrain/hawaii/'.length));
  const stored = new Set((await one.evaluate(async () => (await (await caches.open('fsg-hawaii')).keys()).map((r) => r.url))).map(nameOf));
  const closedAt = await one.evaluate(() => ({ ...window.fsg.hawaii, marker: localStorage.getItem('fsg.fdmStarting') }));
  const workers = one.workers().length;
  await one.close();
  const all = Object.keys(JSON.parse(oahuIndex).sheets);
  check(stored.size > 0 && stored.size < all.length && closedAt.marker === null && workers === 0, 'a first visit closed during the download: part of Hawaii stored, JSBSim\'s Worker not started and no start marker set',
    `${stored.size} of ${all.length} sheets stored, ${Math.round(closedAt.have / 1e6)} of ${Math.round(closedAt.total / 1e6)} MB`);
  await new Promise((done) => setTimeout(done, 1000));   // what was on its way when it was closed has arrived, or not
  sheets.length = 0;
  slow = 100;
  const two = await closing.newPage();
  listen(two);
  await two.goto(base);
  const line = await two.waitForFunction(() => { const l = document.getElementById('status-text'); return /^Hawaii: \d+ of \d+ MB$/.test(l.textContent) && l.textContent; }, null, { timeout: 10000 }).then((h) => h.jsonValue(), () => null);
  const resumed = await on(two).ready();
  slow = 0;
  const again = sheets.filter((name) => stored.has(name)), js2 = await on(two).jsbsim(), h2 = await two.evaluate(() => window.fsg.hawaii);
  check(resumed && line !== null && Number(line.match(/\d+/)[0]) >= Math.round(stored.size ? [...stored].reduce((sum, name) => sum + JSON.parse(oahuIndex).sheets[name].bytes, 0) / 1e6 : 0) && again.length === 0
    && new Set([...stored, ...sheets]).size === all.length && h2.have === h2.total,
    'the next visit carries on from where it was: its line starts there, nothing on the device is fetched again, and then all of Hawaii is there', `"${line}"; ${sheets.length} sheets fetched, ${again.length} of them already stored`);
  check(!js2.error && js2.build === 'weh' && js2.why === '' && Math.abs(h2.eightRFt - 10.7) <= 0.1, 'and JSBSim starts on the fast build, and reads 8R from the store', js2.error ?? js2.says);
  check(errs.length === 0, 'no page errors or console errors on the two visits', errs.join(' | '));
  await closing.close();
}

// 14. The whole of Hawaii, 173 MB, once (milestone 4, pull request 5), as GitHub Pages serves it: the download
//     finishes, every sheet fetched once and stored, and the Worker reads 8R from it.
if (part(14)) {
  whole = true;
  sheets.length = 0;
  const big = await f4cContext({ viewport: { width: 852, height: 393 }, serviceWorkers: 'block', permissions: MOTION });
  const errs = [];
  const b = await big.newPage();
  b.on('pageerror', (error) => errs.push(String(error)));
  b.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await b.addInitScript(() => { try { localStorage.setItem('fsg.dev', 'on'); } catch { /* not yet on the page's origin */ } });
  const from = Date.now();
  await b.goto(base);
  const line = await b.waitForFunction(() => { const l = document.getElementById('status-text'); return /^Hawaii/.test(l.textContent) && l.textContent; }, null, { timeout: 10000 }).then((h) => h.jsonValue(), () => null);
  const done = await b.waitForFunction(() => !document.getElementById('new-flight').disabled && window.fsg.hawaii.eightRFt !== null, null, { timeout: 600000 }).then(() => true, () => false);
  const seconds = (Date.now() - from) / 1000, h = await b.evaluate(() => window.fsg.hawaii);
  const kept = await b.evaluate(async () => (await (await caches.open('fsg-hawaii')).keys()).length);
  const box14 = await settledBox(b);
  const count = Object.keys(JSON.parse(fullIndex).sheets).length;
  check(new RegExp(`^Hawaii: \\d+ of ${wholeMB} MB$`).test(line ?? ''), `the whole of Hawaii: the line reads "of ${wholeMB} MB"`, `"${line}"`);
  check(done && h.have === h.total && Math.round(h.total / 1e6) === wholeMB && sheets.length === count && new Set(sheets).size === count && kept === count,
    'it all downloads: every sheet fetched once and stored', `${new Set(sheets).size} of ${count} sheets, ${kept} in the store, ${Math.round(h.have / 1e6)} MB in ${seconds.toFixed(0)} s`);
  check(overlaySays(box14, 'parked', NOT_OFFLINE) && Math.abs(h.eightRFt - 10.7) <= 0.1, 'the Worker reads 8R at 10.7 ft, and the overlay no longer waits for Hawaii', box14.replaceAll('\n', ' | '));
  check(done && (await on(b).fly()) && parked(await on(b).flight()), 'and it flies from 8R', where(await on(b).flight()));
  if (shots) await b.screenshot({ path: join(shots, 'overlay-hawaii.png') });
  check(errs.length === 0, 'no page errors or console errors on the whole download', errs.join(' | '));
  whole = false;
  await big.close();
}

// 15. Hawaii on screen (milestone 4, pull request 6; docs/milestones/4.md, PR 6). A visit of its own, on Oahu, offline
//     once Hawaii and the app are on the device. The plan's lines: offline, Fly puts the F-4C on the numbers of 8R,
//     200 ft in from the threshold within 1 ft, heading 090 true, its tyres within 1 in of the runway in the picture;
//     the owner's takeoff is off between 150 and 190 knots; over a minute's flight no frame's camera is below the page's
//     ground at the camera's own place (the least clearance reported), and the ground the page reads under the jet is
//     within 0.1 ft of JSBSim's; 0 console errors. Screenshots: on the numbers, climbing out over Honolulu, low along the
//     Koolau. (The pause menu with an update offered is part 10's last line.)
//     How it is flown (written before the first run): the owner's takeoff as the plan has it, half flaps, full
//     afterburner and full back tilt from 80 knots, steered down the centreline with the tilt (until 0.0.41; since then nothing steers it and it keeps the centreline; since 0.0.50 the copilot's feet hold its heading), eased once every wheel is
//     off to hold the nose 10 degrees up, wings level. At 1,000 ft above the ground the gear and flaps come up and the
//     throttle to MIL; a made-up pilot then flies the tilt by the numbers the page shows, as a pilot flies by the HUD:
//     to 3 km short of the Koolau's south-east end at 3,500 ft (the crest runs 325/145 from about 3.1 km north, 17.6 km
//     east of the threshold, 1,500 to 2,800 ft high: the tiles), and along it, 1.5 km to its south-west, at 3,000 ft. The made-up
//     pilot reads the page every 50 ms; in the air the tilt asks for a bank toward the heading wanted and a nose
//     attitude for the climb wanted. The ground is read every quarter second, from Fly to the end, beside the camera's own record.
//     Changed after the first runs (the lines above are as written): the made-up pilot, reading the HUD's one-frame-old
//     numbers, swung the nose 25 degrees either side and ran into the ridge's south-east end in its turn, so it reads the
//     newest state, damps the nose, and flies to 3,500 ft a little past half throttle, east over Honolulu to 11 km and then
//     straight for a point 1.5 km south-west of the crest's north-west end, turning onto the ridge from the leeward side.
if (part(15)) {
  const ctx = await f4cContext({ viewport: { width: 852, height: 393 }, permissions: MOTION });
  const errs = [];
  const h = await ctx.newPage();
  h.on('pageerror', (error) => errs.push(String(error)));
  h.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await h.addInitScript(() => { try { localStorage.setItem('fsg.dev', 'on'); } catch { /* not yet on the page's origin */ } });
  await h.goto(base);
  await on(h).ready();
  await h.waitForFunction(() => window.fsg.offline === 'yes', null, { timeout: 30000 });
  await ctx.setOffline(true);
  await h.reload();
  const offlineReady = await on(h).ready();
  check(offlineReady, 'Hawaii on screen: offline, the app opens and New flight is ready');
  await h.evaluate(madeUpDevice);
  // The made-up pilot. window.ap: null, hands off; { back } holds that tilt back; { nose } holds the nose that many degrees
  // up; { feet } holds that height above the sea. With { heading } or { to: [north, east] metres } it steers in the air,
  // by banking toward it (1.5 degrees a degree off, 45 at most). On the ground it holds the phone level in roll and
  // steers nothing: since 0.0.42 the tilt is the ailerons there and only the rudder slider steers, and hands off the
  // F-4C keeps the centreline to within a foot (tests/f4c-ground.test.js). Until then it steered with the tilt as
  // pedals (5 degrees a degree off, 20 at most). It reads the newest state, every 50 ms (the HUD's reading is a frame old, and this browser
  // draws a frame every 150 to 500 ms). The nose is held by tilt: a degree of tilt for each degree off, less 0.8 for each
  // degree a second the nose is already moving, on a slowly found trim, and 4.5 degrees more for each g a bank needs. A height is flown as a nose attitude: the climb
  // wanted, 2 ft/min for each foot off and 2,500 at most, as a flight path, plus 2 degrees.
  await h.evaluate(() => {
    const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
    let back = 0, trim = 0, mode = null, last = null;
    setInterval(() => {
      const ap = window.ap, p = window.fsg.picture;
      if (!ap || p.pitchDeg === undefined) return;
      if (ap !== mode) { if (mode?.back !== undefined) trim = 0; mode = ap; }
      const rate = last && p.time > last.time ? (p.pitchDeg - last.pitch) / (p.time - last.time) : 0;
      last = { time: p.time, pitch: p.pitchDeg };
      const wanted = ap.to ? (Math.atan2(ap.to[1] - p.eastFt * 0.3048, ap.to[0] - p.northFt * 0.3048) * 180 / Math.PI + 360) % 360 : ap.heading ?? p.headingDeg;
      const off = ((wanted - p.headingDeg + 540) % 360) - 180;
      const clockwise = p.wheelsDown > 0 ? 0 : clamp(0.4 * (clamp(1.5 * off, -45, 45) - p.rollDeg), -20, 20);
      let nose = ap.nose;
      if (ap.feet !== undefined) nose = clamp((Math.asin(clamp(clamp((ap.feet - p.heightFt) * 2, -2500, 2500) / (101.27 * Math.max(p.knots, 150)), -1, 1)) * 180) / Math.PI + 2, -8, 12);
      if (ap.back !== undefined) back = trim = ap.back;
      else {
        trim = clamp(trim + 0.01 * (nose - p.pitchDeg), -25, 27);
        back = clamp(trim + (nose - p.pitchDeg) - 0.8 * rate + 4.5 * (1 / Math.cos(Math.min(Math.abs(p.rollDeg), 60) * Math.PI / 180) - 1), -25, 27);
      }
      window.held = { back, clockwise };
    }, 50);
  });
  const ap = (set) => h.evaluate((a) => { window.ap = a; }, set);
  const now = () => h.evaluate(() => ({ ...window.fsg.picture, pilot: window.fsg.pilot, mode: window.fsg.mode }));
  const until = (test, arg, timeout = 90000) => h.waitForFunction(test, arg, { timeout, polling: 50 }).then(() => true, () => false);
  const throttleTo = async (place) => {   // the knob dragged to a place along its groove, 0 the bottom and 1 the top
    const knob = await h.locator('#throttle .thumb').boundingBox(), rail = await h.locator('#throttle .rail').boundingBox();
    await h.mouse.move(knob.x + knob.width / 2, knob.y + knob.height / 2);
    await h.mouse.down();
    await h.mouse.move(knob.x + knob.width / 2, rail.y + (1 - place) * rail.height, { steps: 10 });
    await h.mouse.up();
  };
  const cdp = await ctx.newCDPSession(h);
  const shot = async (name) => {   // the picture as the owner sees it, the debug overlay out of the way for the moment
    if (!shots) return;
    await h.evaluate(() => { document.getElementById('dev').style.visibility = 'hidden'; });
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 852, height: 393, deviceScaleFactor: 2, mobile: false });
    await h.waitForTimeout(1500);
    writeFileSync(join(shots, name), Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 852, height: 393, deviceScaleFactor: 1, mobile: false });
    await h.evaluate(() => { document.getElementById('dev').style.visibility = ''; });
  };

  check(await on(h).fly(), 'offline, New flight shows the flight within 3 s');
  await h.waitForTimeout(800);
  const numbers = await now();
  check(parked(numbers) && Math.abs(numbers.eastFt - START_EAST_FT) < 1 && Math.abs(numbers.northFt) < 1 && Math.abs(numbers.headingDeg - 90) < 0.1 && numbers.start?.headingDeg === 90,
    'offline, Fly puts the F-4C on the numbers of 8R: 200 ft in from the threshold within 1 ft, heading 090 true, its tyres within 1 in of the runway in the picture', where(numbers));
  // The ground the page reads, and the camera's clearance, sampled from here to the end of the flight.
  await h.evaluate(() => {
    window.groundLog = { worst: 0, samples: 0, unread: 0, where: null };
    window.groundTimer = setInterval(() => {
      const p = window.fsg.picture, g = p.groundFt;
      if (!g) return;
      if (g.page === null) { window.groundLog.unread++; return; }
      window.groundLog.samples++;
      const d = Math.abs(g.page - g.jsbsim);
      if (d > window.groundLog.worst) Object.assign(window.groundLog, { worst: d, where: `${Math.round(p.northFt)} ft N, ${Math.round(p.eastFt)} ft E, the ground ${g.jsbsim.toFixed(1)} ft` });
    }, 250);
  });
  await shot('hawaii-numbers.png');

  // The owner's takeoff.
  await h.click('#brake');
  await ap({ heading: 90, back: 0 });
  await throttleTo(1);
  await until(() => window.fsg.picture.knots >= 80, null, 60000);
  await ap({ heading: 90, back: 27 });
  const off = await until(() => window.fsg.picture.wheelsDown === 0, null, 60000);
  const liftoff = await now();
  await ap({ heading: 90, nose: 10 });
  check(off && liftoff.knots >= 150 && liftoff.knots <= 190 && liftoff.pilot.throttle === 1 && liftoff.surfaces.flaps === 0.5 && Math.abs(liftoff.northFt) < 100,
    'the owner\'s takeoff from 8R: half flaps, full afterburner, full back tilt from 80 knots: off between 150 and 190 knots, over the runway',
    `off at ${liftoff.knots.toFixed(1)} kt, ${Math.round(liftoff.eastFt - START_EAST_FT).toLocaleString('en-US')} ft down the runway, ${Math.abs(liftoff.northFt).toFixed(0)} ft from the centreline, the nose ${liftoff.reading.pitch.toFixed(1)} degrees up`);
  await until(() => window.fsg.picture.reading.aboveGround > 1000, null, 60000);
  await h.click('#gear');
  await h.click('#flaps-up');
  await throttleTo(0.4);
  await ap({ to: [0, 11000], feet: 3500 });
  await until(() => window.fsg.picture.reading.feet > 2000, null, 60000);
  const climbing = await now();
  await shot('hawaii-climbing-out.png');
  check(climbing.ended === null && climbing.wheelsDown === 0, 'climbing out over Honolulu', `${Math.round(climbing.reading.feet).toLocaleString('en-US')} ft, ${climbing.knots.toFixed(0)} kt, heading ${climbing.headingDeg.toFixed(0)}, ${(climbing.northFt * 0.3048 / 1000).toFixed(1)} km north and ${(climbing.eastFt * 0.3048 / 1000).toFixed(1)} km east of 8R`);
  // East over Honolulu, then north-west along the Koolau's leeward side, to a point 1.5 km south-west of the crest's
  // north-west end (metres north and east of 8R's start; the crest runs from about 3,100 N 17,640 E to 22,355 N 4,003 E).
  await until(() => { const p = window.fsg.picture; return Math.hypot(p.northFt * 0.3048, p.eastFt * 0.3048 - 11000) < 2000; }, null, 150000);
  await ap({ to: [21494, 2774], feet: 3500 });
  await h.waitForTimeout(30000);
  const ridge = await now();
  await shot('hawaii-koolau.png');
  await h.waitForTimeout(5000);
  const end = await now();
  const log = await h.evaluate(() => { clearInterval(window.groundTimer); return window.groundLog; });
  const flown = end.time - numbers.time, clear = end.cameraClearM;
  check(end.ended === null && flown >= 60, 'a minute\'s flight and more over Oahu, on to the Koolau', `${flown.toFixed(0)} s from Fly; along the ridge: ${Math.round(ridge.reading.feet).toLocaleString('en-US')} ft, ${Math.round(ridge.reading.aboveGround).toLocaleString('en-US')} ft above the ground, ${ridge.knots.toFixed(0)} kt, heading ${ridge.headingDeg.toFixed(0)}`);
  check(clear.least !== null && clear.least >= 0, 'no frame\'s camera is below the page\'s ground at the camera\'s own place',
    `least clearance ${clear.least?.toFixed(2)} m (the camera keeps ${clear.line} m), ${clear.unread} frames where the page had not read the ground under the camera`);
  check(log.samples > 200 && log.worst <= 0.1, 'the ground the page reads under the jet is within 0.1 ft of JSBSim\'s',
    `at most ${log.worst.toFixed(4)} ft off${log.where ? ` (${log.where})` : ''}, over ${log.samples} readings; ${log.unread} while its tile was not decoded`);
  check(end.waitedSeconds === 0 && end.tilesWaiting >= 0, 'the flight never waited for ground', `${end.waitedSeconds.toFixed(1)} s waited; ${end.tilesWaiting} tiles waiting for the picture; ${end.fps.toFixed(0)} frames a second (least ${end.leastFps.toFixed(0)})`);
  check(errs.length === 0, 'no page errors or console errors over Hawaii', errs.join(' | '));
  await ctx.close();
}

// 16. The map, and the VORTAC on the HUD (milestone 4, pull request 7; docs/milestones/4.md, PR 7). A visit of its own,
//     on Oahu. The plan's lines: the pause screen shows the map with the jet at Honolulu; a tap zooms in round it and
//     another goes back; the map keeps its shape after a turn of the device; the menu still fits 348 points; the
//     switches work as before; 0 console errors. Screenshots. Written before the first run: the jet is found on the map
//     by its colour, the HUD's green, and its place checked, within 4 px, against src/map.js's own sums for the index
//     this visit is served and the place the newest state has the jet; "at Honolulu" is the jet within 3 km of
//     Honolulu's dot. The map is looked at from Settings before the first flight, and from Pause in flight; the turn is
//     to portrait and back, paused. In flight the HUD's steerpoint is read: "0.9 > HNL", as tests/hud.test.js has it.
if (part(16)) {
  const { extent, wholeView, zoomView, toMap, airports } = await import('../../src/map.js');
  const served = JSON.parse(oahuIndex), chain = extent(served), honolulu = airports(served).find((f) => f.airport === 'PHNL');
  const ctx = await f4cContext({ viewport: { width: 852, height: 393 }, permissions: MOTION });
  const errs = [];
  const h = await ctx.newPage();
  h.on('pageerror', (error) => errs.push(String(error)));
  h.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await h.goto(base);
  check(await on(h).ready(), 'the map: the app opens and New flight is ready');
  // The jet on the map: the pixels of the HUD's green (#7cff4f), their middle in points, with where the map shows it.
  const looked = () => h.evaluate(() => {
    const c = document.getElementById('map'), ratio = c.width / c.clientWidth, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0, x = 0, y = 0;
    for (let k = 0; k < d.length; k += 4) {
      if (d[k + 1] > 225 && d[k] > 94 && d[k] < 154 && d[k + 2] < 110) { n++; x += (k / 4) % c.width; y += Math.floor(k / 4 / c.width); }
    }
    const p = window.fsg.picture;
    return { n, x: n ? x / n / ratio : null, y: n ? y / n / ratio : null, width: c.clientWidth, height: c.clientHeight, canvas: [c.width, c.height], ratio,
      label: document.getElementById('zoom').getAttribute('aria-label'), north: p.northFt * 0.3048, east: p.eastFt * 0.3048 };
  });
  const jetDrawn = () => h.waitForFunction(() => {
    const c = document.getElementById('map'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let k = 0; k < d.length; k += 4) if (d[k + 1] > 225 && d[k] > 94 && d[k] < 154 && d[k + 2] < 110) n++;
    return n > 20;
  }, null, { timeout: 10000, polling: 100 }).then(() => true, () => false);
  // Where src/map.js puts the jet on this map, zoomed or not, and how far the green is from it, in points.
  const placed = (m, zoomed) => {
    const view = zoomed ? zoomView(chain, m.width, m.height, m.north, m.east) : wholeView(chain, m.width, m.height);
    const want = toMap(view, m.width, m.height, m.north, m.east), dot = toMap(view, m.width, m.height, honolulu.north, honolulu.east);
    return { want, off: m.n ? Math.hypot(m.x - want.x, m.y - want.y) : Infinity, toDot: Math.hypot(m.north - honolulu.north, m.east - honolulu.east), dotPx: Math.hypot(want.x - dot.x, want.y - dot.y) };
  };
  const says = (m, at) => `${m.n} green pixels, their middle ${at.off.toFixed(1)} pt from where the map puts the jet (${at.want.x.toFixed(0)}, ${at.want.y.toFixed(0)} on a ${m.width} by ${m.height} map), ${(at.toDot / 1000).toFixed(2)} km and ${at.dotPx.toFixed(0)} pt from Honolulu's dot`;
  const shot = async (name) => { if (shots) { await h.waitForTimeout(2500); await h.screenshot({ path: join(shots, name) }); } };

  // The map tab, before the first flight.
  const drawn = await jetDrawn();
  let m = await looked(), at = placed(m, false);
  check(drawn && await h.locator('#map').isVisible() && m.label === 'Zoom in' && at.off <= 4 && at.toDot < 3000,
    'before the first flight: the menu shows the map, zoomed out, with the jet at Honolulu', says(m, at));
  await shot('map.png');
  await h.click('#map');
  m = await looked(); at = placed(m, true);
  check(m.label === 'Zoom out' && at.off <= 4, 'a tap on the map zooms in round the jet, and the button says so', `${says(m, at)}; the button reads "${m.label}"`);
  await shot('map-zoomed.png');
  await h.click('#zoom');
  m = await looked(); at = placed(m, false);
  check(m.label === 'Zoom in' && at.off <= 4, 'a tap on the round button goes back out', `${says(m, at)}; the button reads "${m.label}"`);

  // In flight: the HUD's steerpoint, and the map from Pause.
  await h.evaluate(madeUpDevice);
  check(await on(h).fly(), 'New flight');
  await h.waitForTimeout(1000);
  const steer = await h.evaluate(() => window.fsg.picture.reading?.steer ?? null);
  check(steer !== null && `${steer.range.toFixed(1)} > ${steer.name}` === '0.9 > HNL' && Math.abs(steer.bearing - 84) <= 2,
    'parked on 8R, the HUD\'s steerpoint is the HNL VORTAC: "0.9 > HNL", bearing 084 true within 2 degrees', steer ? `${steer.range.toFixed(3)} nm, ${steer.bearing.toFixed(2)} true` : 'no steerpoint');
  if (shots) { await h.waitForTimeout(1500); await h.screenshot({ path: join(shots, 'hud-steerpoint.png') }); }
  await h.click('#pause');
  const paused = await jetDrawn();
  m = await looked(); at = placed(m, false);
  check(paused && (await on(h).mode()) === 'paused' && m.label === 'Zoom in' && at.off <= 4 && at.toDot < 3000, 'Pause in flight: the map, zoomed out, with the jet at Honolulu', says(m, at));
  // A turn of the device, to portrait and back, paused.
  await h.setViewportSize({ width: 393, height: 852 });
  await h.waitForTimeout(500);
  await h.setViewportSize({ width: 852, height: 393 });
  await h.waitForTimeout(1000);
  m = await looked(); at = placed(m, false);
  check(m.canvas[0] === Math.round(m.width * m.ratio) && m.canvas[1] === Math.round(m.height * m.ratio) && at.off <= 4,
    'after a turn of the device the map keeps its shape: drawn for its own box, the jet where it was', `the canvas ${m.canvas.join(' by ')} for a ${m.width} by ${m.height} box at ${m.ratio}x; ${says(m, at)}`);
  // The switches work as before: each turns and turns back.
  const flips = await h.evaluate(async () => {
    const out = [];
    for (const id of ['override', 'hud-switch', 'dev-switch']) {
      const el = document.getElementById(id), was = el.getAttribute('aria-checked');
      el.click(); const flipped = el.getAttribute('aria-checked');
      el.click(); out.push(flipped !== was && el.getAttribute('aria-checked') === was);
    }
    return out;
  });
  check(flips.every(Boolean), 'the switches work as before, beside the map', flips.join(', '));
  check(errs.length === 0, 'no page errors or console errors with the map', errs.join(' | '));
  await ctx.close();
}

// 17. Random runway (milestone 4, pull request 8; docs/milestones/4.md, PR 8). A visit of its own, served the whole of
//     Hawaii, which downloads into the store first. The plan's lines: switch on, Fly: parked on a runway that is not 8R,
//     tyres within 1 in of it, the map's jet on that airport; Restart: another; switch off, Restart: 8R; the switch is
//     kept across a reload; the Airplane row is not shown (since 0.0.52 it is, in Settings: part 11); the menu fits 348 points; 0 console errors. Written before
//     the first run: "parked on a runway" is every wheel down, under 0.1 knot, within 1 ft of one of the 54 starts
//     (src/sim/world.js, runwayStart) and on its heading within 0.1 degree; "the map's jet on that airport" is the
//     jet's green within 4 pt of where src/map.js puts the jet, and the jet within 3 km of that airport's dot; "the
//     screen it was asked from stays up until the ground there is ready" is looked at every 20 ms from the tap until
//     the flight runs: some screen is up at every look. The made-up device is held level throughout.
if (part(17)) {
  whole = true;
  const { extent, wholeView, toMap, airports } = await import('../../src/map.js');
  const { runwayEnds, runwayStart } = await import('../../src/sim/world.js');
  const served = JSON.parse(fullIndex), chain = extent(served), dots = airports(served);
  const starts = runwayEnds(served.runways).map(({ way, from }) => runwayStart(way, from));
  const ctx = await f4cContext({ viewport: { width: 852, height: 393 }, permissions: MOTION });
  const errs = [];
  const r = await ctx.newPage();
  r.on('pageerror', (error) => errs.push(String(error)));
  r.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await r.goto(base);
  const ready = await r.waitForFunction(() => !document.getElementById('new-flight').disabled && window.fsg.hawaii.eightRFt !== null, null, { timeout: 600000 }).then(() => true, () => false);
  const all = await r.evaluate(() => window.fsg.hawaii);
  check(ready && all.have === all.total && Math.round(all.total / 1e6) === wholeMB, 'random runway: the whole of Hawaii is in the store, and New flight is ready', `${Math.round(all.have / 1e6)} of ${Math.round(all.total / 1e6)} MB`);
  await r.evaluate(madeUpDevice);

  // Which of the 54 starts a flight is parked on, and how well.
  const parkedOn = (f) => {
    let best = null, near = Infinity;
    for (const at of starts) { const d = Math.hypot(f.northFt * 0.3048 - at.north, f.eastFt * 0.3048 - at.east) / 0.3048; if (d < near) { near = d; best = at; } }
    const turn = Math.abs(((f.headingDeg - best.headingDeg + 540) % 360) - 180);
    return { at: best, name: `${best.runway.airport} ${best.runway.ident}`, ok: f.wheelsDown === 3 && f.groundKt < 0.1 && near < 1 && turn < 0.1 && f.wheelsIn.every((inches) => Math.abs(inches) <= 1),
      says: `${best.runway.airport} ${best.runway.ident} (${best.runway.name}): ${near.toFixed(2)} ft from its numbers, heading ${f.headingDeg.toFixed(2)} (its own ${best.headingDeg.toFixed(2)}), ${f.wheelsDown} wheels down (${f.wheelsIn.map((x) => x.toFixed(2)).join(', ')} in), ${f.groundKt.toFixed(2)} kt` };
  };
  // A tap, and every 20 ms until the new flight runs, whether a screen is up; then the flight. `before` is the flight shown before the tap.
  const tapAndWatch = async (button, before) => {
    await r.evaluate((n) => {
      window.screenWatch = { looks: 0, bare: 0, from: performance.now(), ms: null, before: n };
      const id = setInterval(() => {
        const p = window.fsg.picture;
        if (p.flying && p.flight > window.screenWatch.before && p.states > 0) { window.screenWatch.ms = performance.now() - window.screenWatch.from; clearInterval(id); return; }
        window.screenWatch.looks++;
        // (Under way, but its first state not here yet, is not a bare screen: a busy machine shows that moment, on 0.0.65 too.)
        if (document.getElementById('menu').hidden && !(p.flying && p.flight > window.screenWatch.before)) window.screenWatch.bare++;
      }, 20);
    }, before);
    await r.click(button);
    const flew = await r.waitForFunction(() => window.screenWatch.ms !== null && window.fsg.picture.withModel > 0, null, { timeout: 60000 }).then(() => true, () => false);
    await r.waitForTimeout(500);
    return { flew, watch: await r.evaluate(() => window.screenWatch), f: await on(r).flight() };
  };
  // The jet on the map, paused: its green, and where src/map.js puts it, zoomed out.
  const onMap = async (at) => {
    await r.click('#pause');
    await r.waitForFunction(() => {
      const c = document.getElementById('map'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let k = 0; k < d.length; k += 4) if (d[k + 1] > 225 && d[k] > 94 && d[k] < 154 && d[k + 2] < 110) n++;
      return n > 20;
    }, null, { timeout: 10000, polling: 100 }).catch(() => {});
    const m = await r.evaluate(() => {
      const c = document.getElementById('map'), ratio = c.width / c.clientWidth, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let n = 0, x = 0, y = 0;
      for (let k = 0; k < d.length; k += 4) if (d[k + 1] > 225 && d[k] > 94 && d[k] < 154 && d[k + 2] < 110) { n++; x += (k / 4) % c.width; y += Math.floor(k / 4 / c.width); }
      const p = window.fsg.picture;
      return { n, x: n ? x / n / ratio : null, y: n ? y / n / ratio : null, width: c.clientWidth, height: c.clientHeight, north: p.northFt * 0.3048, east: p.eastFt * 0.3048 };
    });
    const view = wholeView(chain, m.width, m.height), want = toMap(view, m.width, m.height, m.north, m.east), dot = dots.find((d) => d.airport === at.runway.airport);
    const off = m.n ? Math.hypot(m.x - want.x, m.y - want.y) : Infinity, toDot = Math.hypot(m.north - dot.north, m.east - dot.east);
    return { ok: off <= 4 && toDot < 3000, says: `${m.n} green pixels, ${off.toFixed(1)} pt from where the map puts the jet; ${(toDot / 1000).toFixed(2)} km from ${at.runway.airport}'s dot` };
  };
  const switchIs = () => r.evaluate(() => document.getElementById('random-switch').getAttribute('aria-checked'));
  const shot = async (name) => { if (shots) { await r.waitForTimeout(2500); await r.screenshot({ path: join(shots, name) }); } };

  // Settings: the switch, between HUD and Crash override, off.
  await r.click('#to-settings');
  const rows = await r.locator('#switches button').allTextContents(), savedAs = await r.evaluate(() => localStorage.getItem('fsg.randomRunway'));
  check(rows.join(', ') === 'HUD, Random runway, Crash override, Advanced trim, Debug overlay' && (await switchIs()) === 'false' && savedAs === 'off',
    'Settings: the Random runway switch, off, between HUD and Crash override', `${rows.join(', ')}; the switch ${await switchIs()}, saved ${savedAs}`);
  await r.click('#random-switch');
  check((await switchIs()) === 'true' && (await r.evaluate(() => localStorage.getItem('fsg.randomRunway'))) === 'on', 'a tap turns it on, and it is kept as fsg.randomRunway');
  await shot('random-settings.png');

  // Switch on, Fly: a runway end that is not 8R.
  let flight = (await on(r).flight()).flight;
  const first = await tapAndWatch('#new-flight', flight);
  const one = parkedOn(first.f);
  check(first.flew && one.ok && one.name !== 'PHNL 08R', 'switch on, New flight: parked on a runway end that is not 8R, tyres within 1 in of it', one.says);
  check(first.watch.bare === 0, 'the menu stays up until the ground there is ready', `${first.watch.looks} looks over ${first.watch.ms?.toFixed(0)} ms from the tap to the flight, ${first.watch.bare} with no screen up`);
  await shot('random-first.png');
  let map = await onMap(one.at);
  check(map.ok, 'the map\'s jet is on that airport', map.says);
  await shot('random-first-map.png');

  // Restart: another.
  flight = first.f.flight;
  const second = await tapAndWatch('#new-flight', flight);
  const two = parkedOn(second.f);
  check(second.flew && second.f.flight === flight + 1 && two.ok && two.name !== one.name, 'New flight again: another runway end, parked on it', two.says);
  check(second.watch.bare === 0, 'and the menu stays up until the ground there is ready', `${second.watch.looks} looks over ${second.watch.ms?.toFixed(0)} ms, ${second.watch.bare} with no screen up`);
  map = await onMap(two.at);
  check(map.ok, 'the map\'s jet is on that airport', map.says);

  // Switch off, New flight: 8R.
  await r.click('#to-settings');
  await r.click('#random-switch');
  flight = second.f.flight;
  const third = await tapAndWatch('#new-flight', flight);
  const three = parkedOn(third.f);
  check(third.flew && (await switchIs()) === 'false' && three.ok && three.name === 'PHNL 08R' && parked(third.f), 'switch off, New flight: 8R at Honolulu', `${three.says}; ${where(third.f)}`);

  // Kept across a reload: on, then reload.
  await r.click('#pause');
  await r.click('#to-settings');
  await r.click('#random-switch');
  await r.reload();
  check(await on(r).ready(), 'reloaded: New flight is ready');
  check((await switchIs()) === 'true', 'the switch is kept across a reload', `it reads ${await switchIs()}`);
  await r.evaluate(() => { document.getElementById('random-switch').click(); });   // left off, as it was found
  check(errs.length === 0, 'no page errors or console errors with random runway', errs.join(' | '));
  whole = false;
  await ctx.close();
}

// 18. Advanced Trim on screen (milestone 4.5, pull request 12; docs/milestones/4.5.md, PR 12). Visits of their own, on
//     Oahu, with the made-up device held level. The plan's lines, written before it was built:
//     - at 852 by 393 and at 667 by 375 with an iPhone's safe areas (an iPhone 16's, 59 points each side and 21 at the
//       foot; the smallest landscape iPhone's, none), Advanced Trim on: Pause, the button rows, the Trim button and the
//       slider are all inside the safe area and none overlap; every target is at least 44 points tall (the pause
//       screen with its fifth switch, 348 points or less, is part 10's line);
//     - the Trim button held with one thumb while the other moves the rudder slider or the throttle: both work; a drag
//       that starts on it presses nothing else;
//     - with the switch off there is no Trim button and the flight does not fly Advanced Trim; the switch is kept
//       between visits; changed on the pause screen in flight, it takes hold at the next Restart. (That last was
//       the line to 0.0.52. Since milestone 5's feel round 1 it takes hold at once, in flight and in Settings before
//       Fly: docs/milestones/5.md, "Feel round 1", line 12, checked below in its place.)
//     And the owner's place for it (8 December 2026): bottom left, inboard of the throttle, the word "Trim" alone, a
//     button the size of the others (64 by 44 points). Held on the runway, where the copilot does not trim, it does
//     not light. The debug overlay covers none of the controls, and says the speed the phone level holds.
if (part(18)) {
  const errs = [];
  const visit = async (size, inset, { trim = 'on' } = {}) => {
    const ctx = await f4cContext({ viewport: size, hasTouch: true, serviceWorkers: 'block', permissions: MOTION });
    await ctx.addInitScript((t) => { try { if (localStorage.getItem('fsg.copilotTrim') === null) localStorage.setItem('fsg.copilotTrim', t); localStorage.setItem('fsg.dev', 'on'); } catch { /* not yet on the page's origin */ } }, trim);
    await ctx.route('**/style.css', async (route) => {
      const res = await route.fetch();
      await route.fulfill({ response: res, body: (await res.text()).replace(/env\(safe-area-inset-(\w+), 0px\)/g, (_, side) => `${inset[side]}px`) });
    });
    const p = await ctx.newPage();
    p.on('pageerror', (error) => errs.push(String(error)));
    p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(base);
    await on(p).ready();
    await p.evaluate(madeUpDevice);
    return { ctx, p };
  };
  const copilotOf = (p) => p.evaluate(() => window.fsg.copilotTrim);
  for (const [size, inset, name] of [[{ width: 852, height: 393 }, { top: 0, right: 59, bottom: 21, left: 59 }, 'an iPhone 16'], [{ width: 667, height: 375 }, { top: 0, right: 0, bottom: 0, left: 0 }, 'the smallest landscape iPhone']]) {
    const { ctx, p } = await visit(size, inset);
    const flew = await on(p).fly();
    const laid = await p.evaluate(() => {
      const safe = document.getElementById('safe').getBoundingClientRect();
      const rows = ['pause', 'gear', 'flap-lever', 'speedbrake', 'brake', 'rudder', 'throttle', 'trim'].map((id) => { const b = document.getElementById(id).getBoundingClientRect(); return { id, left: b.left, right: b.right, top: b.top, bottom: b.bottom, width: b.width, height: b.height }; });
      const inside = rows.filter((b) => !(b.width > 0 && b.left >= safe.left && b.right <= safe.right && b.top >= safe.top && b.bottom <= safe.bottom)).map((b) => b.id);
      const over = [];
      rows.forEach((a, i) => rows.slice(i + 1).forEach((b) => { if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) over.push(`${a.id} and ${b.id}`); }));
      const targets = [...document.querySelectorAll('#pause, #toggles button, #rudder, #trim')].filter((e) => e.getClientRects().length > 0).map((e) => ({ id: e.id, tall: e.getBoundingClientRect().height }));
      const dev = document.getElementById('dev').getBoundingClientRect(), devOver = rows.filter((b) => b.id !== 'pause' && b.left < dev.right && dev.left < b.right && b.top < dev.bottom && dev.top < b.bottom).map((b) => b.id);
      const trim = rows.find((b) => b.id === 'trim'), throttle = rows.find((b) => b.id === 'throttle'), gear = rows.find((b) => b.id === 'gear');
      const knob = document.querySelector('#throttle .thumb').getBoundingClientRect();
      return { inside, over, short: targets.filter((t) => t.tall < 44).map((t) => `${t.id} ${t.tall}`), targets: targets.length, devOver, rows,
        word: document.getElementById('trim').textContent.trim(), clear: trim.left - throttle.right, sameSize: Math.abs(trim.width - gear.width) < 0.5 && Math.abs(trim.height - gear.height) < 0.5,
        lined: Math.abs((trim.top + trim.bottom) / 2 - (knob.top + knob.bottom) / 2), lowerHalf: trim.top > (safe.top + safe.bottom) / 2 };
    });
    const pt = (b) => `${b.id} ${Math.round(b.left)} to ${Math.round(b.right)} across, ${Math.round(b.top)} to ${Math.round(b.bottom)} down`;
    const c = await copilotOf(p);
    check(flew && c.on && c.flying && (await p.locator('#trim').isVisible()), `Advanced Trim on ${name}: the flight flies it, and the Trim button shows`, JSON.stringify(c));
    check(laid.inside.length === 0 && laid.over.length === 0, `on ${name}, Pause, the button rows, the Trim button, the slider and the throttle are all inside the safe area, and none is over another`, `${laid.inside.length ? `OUTSIDE: ${laid.inside.join(', ')}; ` : ''}${laid.over.length ? `OVERLAPPING: ${laid.over.join('; ')}; ` : ''}${laid.rows.map(pt).join('; ')}`);
    check(laid.short.length === 0 && laid.targets === 8, `on ${name}, every target is at least 44 points tall`, laid.short.join(', ') || `${laid.targets} targets`);
    check(laid.word === 'Trim' && laid.sameSize && laid.clear >= 20 && laid.lowerHalf && laid.lined < 0.5,
      `on ${name}, the owner's place: bottom left, 20 points clear inboard of the throttle, on the line of its knob at idle; the word "Trim" alone, the size of Gear`, `"${laid.word}", ${laid.clear.toFixed(0)} points clear, ${laid.lined.toFixed(1)} off the knob's line`);
    check(laid.devOver.length === 0, `on ${name}, the debug overlay covers none of the controls`, laid.devOver.join(', '));
    if (size.width === 852) {
      const box = await settledBox(p);
      check(/ {2}throttle [\d.]+ {2}level \d+ kt$/.test(box), 'the overlay says the speed the phone level holds', box.split('\n').find((l) => l.startsWith('tilt')));
      check(overlaySays(box, 'flying', NOT_OFFLINE), 'and it is still the three lines', box.replaceAll('\n', ' | '));
      if (shots) await p.screenshot({ path: join(shots, 'copilot-trim.png') });

      // Held with one thumb while the other works the rudder, then the throttle: touches, two at once.
      const cdp = await ctx.newCDPSession(p);
      const middle = async (q) => { const b = await p.locator(q).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
      const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map((t, k) => ({ x: t.x, y: t.y, id: t.id ?? k })) });
      const held = () => p.evaluate(() => ({ ...window.fsg.pilot, surface: window.fsg.picture.surfaces.rudder, lit: document.getElementById('trim').getAttribute('aria-pressed'), said: window.fsg.copilotTrim.said }));
      const before = await held();
      const t0 = { ...(await middle('#trim')), id: 1 }, r0 = { ...(await middle('#rudder')), id: 2 };
      await touch('touchStart', [t0]);
      const pressed = await held();
      await touch('touchStart', [t0, r0]);
      for (const dx of [10, 20, 30, 40, 50]) await touch('touchMove', [t0, { ...r0, x: r0.x + dx }]);
      await p.waitForTimeout(300);
      const both = await held();
      await touch('touchEnd', [t0]);   // the rudder thumb lifts
      const k0 = { ...(await middle('#throttle .thumb')), id: 3 }, rail = await p.locator('#throttle .rail').boundingBox();
      await touch('touchStart', [t0, k0]);
      for (const f of [0.2, 0.35, 0.5]) await touch('touchMove', [t0, { ...k0, y: rail.y + rail.height * (1 - f) }]);
      const throttled = await held();
      await touch('touchEnd', []);
      await p.waitForTimeout(200);
      const lifted = await held();
      check(pressed.trim && both.trim && both.rudder === 1 && Math.abs(both.surface - before.surface) > 0.4 && throttled.trim && throttled.throttle > 0.4 && !lifted.trim,
        'the Trim button held with one thumb while the other slides the rudder full right, then the throttle up: both work, and JSBSim\'s rudder moves',
        `pressed ${pressed.trim}; with the rudder: trim ${both.trim}, rudder ${both.rudder}, JSBSim's ${before.surface.toFixed(3)} to ${both.surface.toFixed(3)}; with the throttle: trim ${throttled.trim}, throttle ${throttled.throttle.toFixed(2)}; lifted: trim ${lifted.trim}`);
      check(both.lit === 'false' && both.said && both.said.has === false, 'held on the runway, where the copilot does not trim, it does not light', JSON.stringify(both.said));
      // A drag that starts on it, over the throttle and across to the buttons, lifted over Gear: it presses nothing else.
      const was = await held();
      await p.mouse.move(t0.x, t0.y);
      await p.mouse.down();
      const path = [await middle('#throttle'), await middle('#rudder'), await middle('#brake'), await middle('#speedbrake'), await middle('#gear')];
      for (const at of path) await p.mouse.move(at.x, at.y, { steps: 4 });
      const dragging = await held();
      await p.mouse.up();
      await p.waitForTimeout(200);
      const after = await held();
      check(dragging.trim && !after.trim && ['throttle', 'gear', 'flaps', 'speedbrake', 'brake', 'rudder'].every((k) => after[k] === was[k]) && (await on(p).mode()) === 'flying',
        'a drag that starts on the Trim button and wanders over the throttle, the slider and the buttons presses nothing else; lifted, it is let go',
        `throttle ${after.throttle}, gear ${after.gear}, flaps ${after.flaps}, boards ${after.speedbrake}, brakes ${after.brake}, rudder ${after.rudder}, trim ${after.trim}`);

      // The switch, changed on the pause screen in flight: it takes hold at once, with no Restart (milestone 5, feel round 1:
      // docs/milestones/5.md, line 12; the owner, 10 December 2026. To 0.0.52 it took hold at the next Restart), and is kept
      // across a reload.
      const flightOf = () => p.evaluate(() => window.fsg.picture.flight);
      const flightWas = await flightOf();
      await p.click('#pause');
      await p.click('#to-settings');
      await p.click('#copilot-trim');
      await p.waitForFunction(() => !window.fsg.copilotTrim.flying, null, { timeout: 5000 }).catch(() => {});
      const pausedOff = await copilotOf(p);
      await p.click('#resume');
      await p.waitForTimeout(300);
      const resumed = await copilotOf(p), offLine = await p.locator('#dev').textContent();
      check(!pausedOff.flying && !resumed.on && !resumed.flying && resumed.said === null && !(await p.locator('#trim').isVisible()) && (await p.evaluate(() => window.fsg.pilot.trim)) === false
        && (await on(p).mode()) === 'flying' && (await flightOf()) === flightWas && !/level (\d+|-) kt/.test(offLine),
        'switched off in Settings, paused in flight: on Resume there is no Trim button and the flight does not fly Advanced Trim, with no new flight; the overlay says no level speed',
        `${JSON.stringify(resumed)}; flight ${flightWas} to ${await flightOf()}; ${offLine.split('\n').find((l) => l.startsWith('tilt'))}`);
      await p.click('#pause');
      await p.click('#to-settings');
      await p.click('#copilot-trim');
      await p.waitForFunction(() => window.fsg.copilotTrim.flying, null, { timeout: 5000 }).catch(() => {});
      await p.click('#resume');
      await p.waitForFunction(() => window.fsg.mode === 'flying' && window.fsg.copilotTrim.said !== null, null, { timeout: 5000 }).catch(() => {});
      await p.waitForTimeout(300);
      const backOn = await copilotOf(p), onLine = await p.locator('#dev').textContent();
      check(backOn.on && backOn.flying && backOn.said && Math.abs(backOn.said.knots - 200) <= 5 && (await p.locator('#trim').isVisible()) && (await flightOf()) === flightWas && /level \d+ kt/.test(onLine),
        'turned on again in Settings: on Resume the Trim button is there and the same flight flies Advanced Trim, parked in takeoff trim; the overlay says the level speed',
        `${JSON.stringify(backOn)}; flight ${await flightOf()}; ${onLine.split('\n').find((l) => l.startsWith('tilt'))}`);
      // Off again, then a Restart: the new flight starts as the switch is.
      await p.click('#pause');
      await p.click('#to-settings');
      await p.click('#copilot-trim');
      await p.click('#new-flight');
      await p.waitForFunction((was) => window.fsg.mode === 'flying' && window.fsg.picture.flight !== was, flightWas, { timeout: 15000 }).catch(() => {});
      const restarted = await copilotOf(p);
      check(!restarted.on && !restarted.flying && restarted.said === null && !(await p.locator('#trim').isVisible()) && (await flightOf()) !== flightWas,
        'off, then New flight: the new flight starts on Simple Trim, with no Trim button', `${JSON.stringify(restarted)}; flight ${await flightOf()}`);
      await p.reload();
      await on(p).ready();
      check((await p.evaluate(() => localStorage.getItem('fsg.copilotTrim'))) === 'off' && (await p.locator('#copilot-trim').getAttribute('aria-checked')) === 'false', 'the switch is kept across a reload (fsg.copilotTrim): still off');
      // In Settings before Fly: the flight already parked is told, and Fly flies it (to 0.0.52 Fly made a new flight for it).
      const parkedWas = await flightOf();
      await p.click('#to-settings');
      await p.click('#copilot-trim');
      await p.waitForFunction(() => window.fsg.copilotTrim.flying, null, { timeout: 5000 }).catch(() => {});
      const told = await copilotOf(p);
      await on(p).fly();
      const flownOn = await copilotOf(p);
      check(told.flying && flownOn.on && flownOn.flying && (await p.locator('#trim').isVisible()) && (await flightOf()) === parkedWas,
        'turned on in Settings before New flight: the flight already parked is switched, and it is flown on Advanced Trim', `${JSON.stringify(flownOn)}; flight ${parkedWas} to ${await flightOf()}`);
    }
    await ctx.close();
  }
  // A visit with the switch as it comes: off.
  {
    const ctx = await f4cContext({ viewport: { width: 852, height: 393 }, serviceWorkers: 'block', permissions: MOTION });
    const p = await ctx.newPage();
    p.on('pageerror', (error) => errs.push(String(error)));
    await p.goto(base);
    await on(p).ready();
    check((await p.locator('#copilot-trim').getAttribute('aria-checked')) === 'false', 'on a first visit Copilot\'s Trim is off');
    await on(p).fly();
    const c = await copilotOf(p);
    check(!c.on && !c.flying && c.said === null && !(await p.locator('#trim').isVisible()), 'and there is no Trim button, and the flight does not fly it', JSON.stringify(c));
    await ctx.close();
  }
  check(errs.length === 0, 'no page errors or console errors with Copilot\'s Trim', errs.join(' | '));
}

// 19. The one menu screen (milestone 7.1, pull request 2; docs/milestones/7.1.md, PR 2), on an iPhone 16 with its safe
//     areas and on the smallest landscape iPhone, with an update offered: in every state that can be brought about here,
//     and on every tab, nothing overlaps or runs off, every target is 44 points or more, every status line fits its
//     place, and the page does not scroll. Its opening on Map, its buttons and its words are checked where parts 1 to 10
//     come to them. The checks of the layout are the mockup's (mockup/check.chromium.mjs, commit 0a34865). And the request for motion is
//     the first thing in the New flight tap.
if (part(19)) {
  // What is wrong with the screen as it stands. (The debug overlay is off: it lies over the map on purpose.)
  const faults = (inset) => {
    const out = [], shown = (el) => el.checkVisibility({ visibilityProperty: true });
    const name = (el) => el.id || el.getAttribute('aria-label') || el.textContent.trim();
    const inside = (r) => r.left >= inset.left - 0.5 && r.top >= inset.top - 0.5 && r.right <= innerWidth - inset.right + 0.5 && r.bottom <= innerHeight - inset.bottom + 0.5;
    const targets = [...document.querySelectorAll('button, select')].filter(shown).map((el) => [el, el.getBoundingClientRect()]);
    for (const [el, r] of targets) {
      if (r.width < 44 || r.height < 44) out.push(`${name(el)} is ${r.width.toFixed(0)} by ${r.height.toFixed(0)}`);
      if (!inside(r)) out.push(`${name(el)} is off the screen`);
      if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) out.push(`${name(el)}'s words are cut off`);
    }
    // Every run of words, as drawn, and every target: none on another, but for a target's own words.
    const words = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const el = walk.currentNode.parentElement;
      if (!walk.currentNode.data.trim() || !shown(el) || el.closest('button, script, style, select')) continue;
      const range = document.createRange();
      range.selectNodeContents(walk.currentNode);
      for (const r of range.getClientRects()) words.push([el, r]);
    }
    for (const [el, r] of words) if (!inside(r)) out.push(`"${el.textContent.slice(0, 20)}" is off the screen`);
    const over = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
    const isWords = (el) => words.some(([w]) => w === el), things = [...targets, ...words];
    things.forEach(([a, r], i) => { for (const [b, q] of things.slice(i + 1)) if (a !== b && over(r, q) && !(isWords(a) && isWords(b)) && !(a.closest('.choice') && a.closest('.choice') === b.closest('.choice'))) out.push(`${name(a)} is on ${name(b)}`); });
    const status = document.getElementById('status').getBoundingClientRect();
    for (const [el, r] of words) if (el.closest('#status') && (r.top < status.top - 1 || r.bottom > status.bottom + 1)) out.push(`the status "${el.textContent}" does not fit`);
    const card = document.getElementById('airplane').getBoundingClientRect();
    for (const [el, r] of words) if (el.closest('#airplane') && (r.top < card.top || r.bottom > card.bottom)) out.push(`"${el.textContent}" runs out of its card`);
    const page = document.scrollingElement;
    scrollTo(0, 50);
    if (page.scrollTop || page.scrollHeight > innerHeight || page.scrollWidth > innerWidth) out.push('the page scrolls');
    return [...new Set(out)];
  };
  const errs = [];
  for (const [size, inset, name] of [[{ width: 852, height: 393 }, { top: 0, right: 59, bottom: 21, left: 59 }, 'iPhone 16'], [{ width: 667, height: 375 }, { top: 0, right: 0, bottom: 0, left: 0 }, 'the smallest']]) {
    const visit = async (options = {}) => {
      const ctx = await f4cContext({ viewport: size, deviceScaleFactor: 2, hasTouch: true, serviceWorkers: 'block', permissions: MOTION, ...options });
      await ctx.route('**/style.css', async (route) => {
        const res = await route.fetch();
        await route.fulfill({ response: res, body: (await res.text()).replace(/env\(safe-area-inset-(\w+), 0px\)/g, (_, side) => `${inset[side]}px`) });
      });
      const p = await ctx.newPage();
      p.on('pageerror', (error) => errs.push(String(error)));
      return { ctx, p };
    };
    // Every tab as the screen stands, an update offered; and the status line 5% wider, since the phone's own type is not this machine's.
    const fits = async (p, state) => {
      const wrong = [], said = await statusOf(p);
      await p.evaluate(() => { document.getElementById('update').hidden = document.getElementById('dot').hidden = false; });
      for (const tab of ['map', 'airplane', 'settings']) {
        await p.click(`#to-${tab}`);
        for (const card of tab === 'airplane' ? Object.keys(CARDS) : ['']) {   // each airplane's card, and round to the first again
          for (const wider of [false, true]) {
            await p.evaluate((on) => { for (const id of ['status', 'airplane']) document.getElementById(id).style.letterSpacing = on ? '0.025em' : ''; }, wider);
            wrong.push(...(await p.evaluate(faults, inset)).map((what) => `${tab} ${card}${wider ? ', wider type' : ''}: ${what}`));
          }
          await p.evaluate(() => { for (const id of ['status', 'airplane']) document.getElementById(id).style.letterSpacing = ''; });
          if (card && (await checkedOf(p)).value !== card) wrong.push(`the card is ${(await checkedOf(p)).value}'s, not ${card}'s`);
          if (card) await p.click('#airplane-next');
        }
        if (shots) { await p.waitForTimeout(tab === 'map' ? 600 : 100); await p.screenshot({ path: join(shots, `menu-${name.replace(' ', '-')}-${state.replaceAll(' ', '-')}-${tab}.png`) }); }
      }
      check(!wrong.length, `the menu on ${name}, ${state}: nothing overlaps or runs off, every target is 44 points or more, and the status line fits`, wrong.join('; ') || `"${`${said.title} ${said.line}`.trim()}"`);
      await p.click('#to-map');
    };

    // Downloading, then stopped: six sheets come and the rest are held on their way, then fail.
    {
      const { ctx, p } = await visit();
      let came = 0, cut = null, back = false;
      const lost = new Promise((done) => { cut = done; });
      await ctx.route(/\/terrain\/hawaii\/.*\.bin/, async (route) => { if (back || came++ < 6) return route.continue(); await lost; return route.abort(); });
      await p.goto(base);
      await p.waitForFunction(() => /^Hawaii: [1-9]/.test(document.getElementById('status-text').textContent), null, { timeout: 20000 });
      await fits(p, 'downloading');
      cut();
      const stopped = await p.waitForFunction(() => /^Hawaii’s download stopped/.test(document.getElementById('status-text').textContent), null, { timeout: 20000 }).then(() => true, () => false);
      await p.waitForTimeout(1500);
      const said = await statusOf(p);
      check(stopped && said.line === 'Hawaii’s download stopped. It carries on when the device is back online.' && !(await menuOf(p)).newFlight, `${name}: the download stops, and the status line says so and goes on saying so`, `"${said.line}"`);
      await fits(p, 'download stopped');
      back = true;
      await p.evaluate(() => window.dispatchEvent(new Event('online')));
      check(await on(p).ready() && (await statusOf(p)).line === 'Hold the device like a steering wheel.', `${name}: back online it carries on, and New flight is ready`);
      await ctx.close();
    }
    // Ready, refused, then allowed: paused, and with each of the crashes' words. What the tap asks for is written down in order.
    {
      const { ctx, p } = await visit();
      await p.addInitScript(() => {
        window.asked = [];
        window.answer = 'denied';
        DeviceOrientationEvent.requestPermission = () => { window.asked.push('motion'); return Promise.resolve(window.answer); };
        if (navigator.wakeLock) navigator.wakeLock.request = () => { window.asked.push('wake lock'); return Promise.reject(new Error('none here')); };
      });
      await p.addInitScript(madeUpDevice);   // Recenter waits for the device's next reading
      await p.goto(base);
      await on(p).ready();
      await fits(p, 'ready');
      // Six rows since 0.0.76 (milestone 8.5, pull request 6): "the six rows fit and a seventh row still would".
      await p.click('#to-settings');
      const list = await p.evaluate((under) => { const rows = [...document.querySelectorAll('#switches > *')].map((el) => el.getBoundingClientRect()); return { rows: rows.length, least: Math.min(...rows.map((r) => r.height)), end: rows.at(-1).bottom, room: innerHeight - under }; }, inset.bottom);
      check(list.rows === 6 && list.least >= 50 && list.end + 50 <= list.room, `${name}: Settings has six rows, and a seventh would fit`, `they end ${list.end.toFixed(0)} points down, a seventh would at ${(list.end + 50).toFixed(0)}, of ${list.room}`);
      await p.click('#to-map');
      const islands = await p.evaluate(() => { const { clientWidth: w, clientHeight: h } = document.getElementById('map'), m = Math.max(491520 / w, 327680 / h); return [491520 / m, 327680 / m]; });
      const least = size.width === 852 ? [520, 345] : [455, 300];
      check(islands[0] >= least[0] && islands[1] >= least[1], `${name}: the islands are drawn ${least.join(' by ')} points or more`, islands.map((x) => x.toFixed(0)).join(' by '));
      const asked = await p.evaluate(() => { document.getElementById('new-flight').click(); return [...window.asked]; });
      check(asked[0] === 'motion', `${name}: the request for motion is the first thing in the New flight tap, before the tap is over`, asked.join(', '));
      await p.waitForFunction(() => /denied/.test(document.getElementById('status-title').textContent), null, { timeout: 5000 }).catch(() => {});
      await fits(p, 'motion denied');
      await p.evaluate(() => { window.answer = 'granted'; });
      check(await on(p).fly(), `${name}: allowed at the next tap, it flies`);
      await p.click('#pause');
      await fits(p, 'paused');
      // The four lines of 0.0.80 (the owner, 31 December 2026): the column's gaps, Recenter's green, the cards, and the small print.
      const gaps = await p.evaluate(() => { const r = (id) => document.getElementById(id).getBoundingClientRect(), [s, a, b, c, all] = ['status', 'recenter', 'resume', 'new-flight', 'column'].map(r); return [a.top - s.bottom, b.top - a.bottom, c.top - b.bottom, all.bottom - c.bottom]; });
      check(gaps.every((gap) => Math.abs(gap - 6) < 0.1), `${name}: over Recenter, Resume and New flight and under it, the gaps are all 6 points`, gaps.map((gap) => gap.toFixed(1)).join(', '));
      const button = () => p.evaluate(() => { const b = document.getElementById('recenter'); return { says: b.textContent, colour: getComputedStyle(b).backgroundColor, fits: b.scrollWidth <= b.clientWidth }; });
      const plain = await button(), GREEN = 'rgb(52, 199, 89)';
      // Each time its words are set, written down with the time and the colour: a tap, a second one while it is green, and grey again.
      // A 1.2 s timer of the test's own is set at the second: drawing in software holds up every timer here, and it as much as the app's.
      const sets = await p.evaluate(() => new Promise((done) => {
        const b = document.getElementById('recenter'), sets = [];
        const watch = new MutationObserver(() => {
          sets.push({ at: performance.now(), says: b.textContent, colour: getComputedStyle(b).backgroundColor });
          if (sets.length === 1) setTimeout(() => b.click(), 500);
          if (sets.length === 2) setTimeout(() => { watch.disconnect(); done(sets); }, 1200);
        });
        watch.observe(b, { childList: true });
        b.click();
      }));
      const [first, second, last] = sets, lasted = last?.at - second?.at;
      check(sets.length === 3 && [first, second].every((s) => s.says === 'Recentered ✓' && s.colour === GREEN) && last.colour === plain.colour && plain.says === 'Recenter' && lasted > 1150, `${name}: Recenter is green while it says "Recentered ✓", a second tap starts the time again, and it is grey 1.2 s after that`, `tapped again ${(second?.at - first.at).toFixed(0)} ms on, grey ${lasted.toFixed(0)} ms later`);
      await p.click('#recenter');
      const said = await p.waitForFunction(() => document.getElementById('recenter').textContent === 'Recentered ✓', null, { polling: 20 }).then(button, button);
      check(said.fits && said.colour === GREEN, `${name}: "Recentered ✓" fits its button`, said.colour);
      await p.click('#to-airplane');
      const cards = [];
      for (const model of Object.keys(CARDS)) {
        cards.push(await p.evaluate((model) => { const card = document.getElementById('airplane'), words = card.querySelector(':scope > div'), last = [...words.children].filter((el) => el.textContent).at(-1); return { model, tall: card.offsetHeight, words: last.getBoundingClientRect().bottom - card.getBoundingClientRect().top, cut: words.scrollHeight > words.clientHeight }; }, model));
        await p.click('#airplane-next');
      }
      check(cards.every((c) => c.words <= c.tall && !c.cut && c.tall >= 128) && cards.find((c) => c.model === 'random').tall === 128, `${name}: each card is as tall as its words, Random's 128 points as before`, cards.map((c) => `${c.model} ${c.words.toFixed(0)} of ${c.tall}`).join(', '));
      await p.click('#to-settings');
      for (const [offered, overlay] of [[false, false], [true, false], [false, true], [true, true]]) {
        const at = await p.evaluate(([offered, overlay]) => {
          document.getElementById('update').hidden = !offered;
          if ((document.getElementById('dev-switch').getAttribute('aria-checked') === 'true') !== overlay) document.getElementById('dev-switch').click();
          const r = (sel) => document.querySelector(sel).getBoundingClientRect(), print = r('#about .about'), list = r('#switches'), column = r('#column'), dev = r('#dev'), update = r('#update');
          return { under: r('#panel').bottom - print.bottom, off: (print.left + print.right) / 2 - (list.right + column.left) / 2, clear: Math.min(print.left - list.right, column.left - print.right), offer: offered ? print.top - update.bottom : null, offerTop: offered ? update.top : null, overlay: overlay ? dev.top - print.bottom : null };
        }, [offered, overlay]);
        check((overlay ? at.overlay > 0 : Math.abs(at.under) < 0.5) && Math.abs(at.off) < 0.5 && at.clear >= 0 && (!offered || at.offer > 0), `${name}: the small print is at the foot of Settings${overlay ? ', over the debug overlay' : ''}, centred between the switches and the column${offered ? ', an update offered over it' : ''}`, JSON.stringify(at));
        if (shots) await p.screenshot({ path: join(shots, `print-${name.replace(' ', '-')}-${offered}-${overlay}.png`) });
      }
      await p.click('#dev-switch');
      await p.click('#to-map');
      for (const ended of [{ reason: 'hard impact', closingFpm: 28888 }, { reason: 'water' }]) {
        await p.evaluate(async (why) => {
          const { status } = (await import('./src/ui/menu.js')).menuFor({ hawaii: {}, mode: 'crashed', ended: why });
          document.getElementById('status-title').textContent = status.title;
          document.getElementById('status-text').textContent = status.text;
        }, ended);
        await fits(p, `crashed ${ended.reason}`);
      }
      await ctx.close();
    }
    // Something went wrong: JSBSim's Worker does not load.
    {
      const { ctx, p } = await visit();
      await ctx.route('**/src/sim/worker.js', (route) => route.abort());
      await p.goto(base);
      await p.waitForFunction(() => window.fsg?.mode === 'crashed', null, { timeout: 30000 }).catch(() => {});
      await fits(p, 'something went wrong');
      await ctx.close();
    }
  }
  check(errs.length === 0, 'no page errors with the menu', errs.join(' | '));
}

// 20. The Airplane tab (milestone 7.1, pull request 4; docs/milestones/7.1.md, PR 4), on both screens as part 19 has them.
//     The plan's lines: the model drawn is the one named; the arrows step through the airplanes and Random and round again,
//     both ways; frames are drawn while the tab is open and none after it is left or the app is hidden; leaving the tab
//     with a flight paused, the flight's picture is back; after stepping twice round the list the renderer holds no more
//     geometries and textures than two airplanes'; a pick is kept between visits; each airplane is whole in the space over
//     the card at every heading looked at; the arrows are dead while a new flight is being made; New flight flies the
//     airplane shown; no console errors.
if (part(20)) {
  const ORDER = Object.keys(CARDS), errs = [];
  // The two screens side by side, each a visit of its own.
  await Promise.all([[{ width: 852, height: 393 }, { top: 0, right: 59, bottom: 21, left: 59 }, 'iPhone 16'], [{ width: 667, height: 375 }, { top: 0, right: 0, bottom: 0, left: 0 }, 'the smallest']].map(async ([size, inset, name]) => {
    const ctx = await f4cContext({ viewport: size, deviceScaleFactor: 1, hasTouch: true, serviceWorkers: 'block', permissions: MOTION });
    await ctx.route('**/style.css', async (route) => {
      const res = await route.fetch();
      await route.fulfill({ response: res, body: (await res.text()).replace(/env\(safe-area-inset-(\w+), 0px\)/g, (_, side) => `${inset[side]}px`) });
    });
    const p = await ctx.newPage();
    p.on('pageerror', (error) => errs.push(String(error)));
    p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    const tab = () => p.evaluate(() => ({ ...window.fsg.picture.turntable, open: window.fsg.picture.turntable !== undefined, frames: window.fsg.picture.frames, resting: window.fsg.picture.resting, held: window.fsg.picture.held }));
    // The airplane named is the one in the picture, or for Random none and the picture at rest.
    const settled = (model) => p.waitForFunction((m) => { const s = window.fsg.picture; return s.turntable && (m === 'random' ? s.turntable.model === null && s.resting : s.turntable.model === m); }, model, { timeout: 20000, polling: 50 }).then(() => true, () => false);
    // Where it falls, every 250 ms while it turns a quarter round and more: the least room to each side of its space, px.
    const room = async () => {
      const looks = [];
      for (let n = 0; n < 24; n++) {
        looks.push(await p.evaluate(() => { const f = window.fsg.framed, s = document.getElementById('airplane-space').getBoundingClientRect(); return f && { heading: window.fsg.picture.turntable.heading, behind: f.behind, least: Math.min(f.left - s.left, s.right - f.right, f.top - s.top, s.bottom - f.bottom) }; }));
        await p.waitForTimeout(250);
      }
      return { least: Math.min(...looks.map((l) => (l.behind ? -Infinity : l.least))), turned: Math.abs(((looks.at(-1).heading - looks[0].heading) + 2 * Math.PI) % (2 * Math.PI)) * 180 / Math.PI };
    };
    await p.goto(base);
    await p.click('#to-airplane');   // while Hawaii downloads
    check(await settled('f4c') && !(await p.evaluate(() => window.fsg.hawaii.ready)), `${name}: the F-4C turns on its tab while Hawaii is still downloading`);
    await p.click('#airplane-before');
    check(await settled('p51d') && await on(p).ready() && (await settled('p51d')) && (await p.evaluate(() => window.fsg.aircraft)) === 'f4c', `${name}: stepped to the P-51D, it goes on turning as JSBSim starts and parks the F-4C`);
    await p.click('#airplane-next');
    // Once round forward, each looked at; then back; then twice round, and what the renderer holds at each.
    const named = [], rooms = [], credits = [];
    for (const model of ORDER) {
      const drawn = await settled(model), card = await checkedOf(p);
      // No card has a credit since 0.0.86 (milestone 9, pull request 6: the F-35A's was the last), nor a gap where one was: the card's last thing is its line, the padding under it.
      credits.push(await p.evaluate(() => { const line = document.getElementById('airplane-line'), box = line.parentElement, r = line.getBoundingClientRect(), b = box.getBoundingClientRect(); return { none: !document.getElementById('airplane-credit') && !/Model:|CC BY|Yi Tsung/.test(box.textContent), last: box.lastElementChild === line, under: b.bottom - r.bottom }; }));
      named.push(drawn && card.value === model && card.reads === CARDS[model] && (await p.evaluate(() => localStorage.getItem('fsg.aircraft') ?? 'f4c')) === model);
      if (model !== 'random') rooms.push({ model, ...(await room()) });
      if (shots) await p.screenshot({ path: join(shots, `airplane-${name.replace(' ', '-')}-${model}.png`) });
      await p.click('#airplane-next');
    }
    check(named.every(Boolean), `${name}: the arrow steps through the five and Random, the model drawn is the one named, and each pick is kept`, ORDER.map((m, n) => `${m} ${named[n] ? 'drawn' : 'NOT'}`).join(', '));
    check(credits.every((c) => c.none && c.last) && credits[ORDER.indexOf('f35a')].under <= Math.max(...credits.map((c) => c.under)) && credits[ORDER.indexOf('f35a')].under === credits[ORDER.indexOf('f4c')].under,
      `${name}: no card has a credit line, the F-35A's neither, and no gap is left where its was: under its line is what is under the F-4C's`, ORDER.map((m, n) => `${m} ${credits[n].none && credits[n].last ? '' : 'HAS ONE, '}${credits[n].under.toFixed(1)} px`).join(', '));
    check(rooms.every((r) => r.least >= 0 && r.turned > 60), `${name}: each airplane is whole in the space over the card as it turns`, rooms.map((r) => `${r.model} ${r.least.toFixed(0)} px to spare over ${r.turned.toFixed(0)} degrees`).join('; '));
    const back = [];
    for (const model of ['f4c', ...ORDER.toReversed()]) { back.push(await settled(model) && (await checkedOf(p)).reads === CARDS[model]); if (back.length <= ORDER.length) await p.click('#airplane-before'); }
    check(back.every(Boolean), `${name}: and the other arrow goes round the other way`);
    // The one shown before is held on the F-4C (it is the flight's own), so a first look, come to by the other arrow, is not counted.
    const rounds = [];
    for (let n = 0; n <= 2 * ORDER.length; n++) { const model = ORDER[n % ORDER.length]; await settled(model); await p.waitForTimeout(300); rounds.push({ model, ...(await tab()).held }); if (n < 2 * ORDER.length) await p.click('#airplane-next'); }
    rounds.shift();
    const same = rounds.slice(0, ORDER.length).every((r, n) => rounds[n + ORDER.length].geometries <= r.geometries && rounds[n + ORDER.length].textures <= r.textures);
    check(same && rounds.length === 2 * ORDER.length && rounds[0].geometries > 0, `${name}: twice round, the renderer holds no more geometries and textures at each airplane than the first time, two airplanes' at the most`, rounds.map((r) => `${r.model} ${r.geometries} and ${r.textures}`).join(', '));

    // Drawn while it is open, and not after it is left or the app is hidden.
    await settled('f4c');
    const one = await tab(); await p.waitForTimeout(1000); const two = await tab();
    await p.click('#to-map');
    await p.waitForFunction(() => window.fsg.picture.resting, null, { timeout: 30000 }).catch(() => {});
    const left = await tab(); await p.waitForTimeout(500); const later = await tab();
    check(two.frames > one.frames + 5 && two.heading !== one.heading && !left.open && left.resting && later.frames === left.frames, `${name}: frames are drawn while the tab is open and none once it is left`, `${two.frames - one.frames} in a second; ${later.frames - left.frames} after it was left`);
    await p.click('#to-airplane'); await settled('f4c');
    const hide = (on) => p.evaluate((hidden) => { if (hidden) Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); else delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); }, on);
    await hide(true); const gone = await tab(); await p.waitForTimeout(500); const still = await tab();
    await hide(false); await p.waitForTimeout(500); const again = await tab();
    check(gone.frames === still.frames && again.frames > still.frames, `${name}: none while the app is hidden, and it turns again when it is back`, `${still.frames - gone.frames} hidden, ${again.frames - still.frames} in half a second back`);

    // A flight paused: its picture (seen behind Settings), then the tab with another airplane, then the picture again.
    await on(p).fly();
    await p.waitForTimeout(800);
    await p.click('#pause');
    const settings = async () => { await p.click('#to-settings'); await p.waitForFunction(() => window.fsg.picture.resting && window.fsg.picture.settled, null, { timeout: 60000 }).catch(() => {}); return p.screenshot(); };
    const picture = await settings();
    for (const model of ['f4c', 'kc135r']) {
      await pickOn(p, model); await settled(model);
      const back = await settings();
      check(picture.equals(back), `${name}: paused, the tab opened on the ${CARDS[model]} and left: the flight's picture is back, pixel for pixel`);
      if (shots && !picture.equals(back)) { writeFileSync(join(shots, 'picture-before.png'), picture); writeFileSync(join(shots, 'picture-after.png'), back); }
    }
    // New flight from the tab flies the airplane shown; its arrows are dead until it does.
    await p.click('#to-airplane'); await settled('kc135r');
    const dead = await p.evaluate(() => { document.getElementById('new-flight').click(); return ['airplane-before', 'airplane-next'].every((id) => document.getElementById(id).disabled); });
    const flew = await p.waitForFunction(() => window.fsg.mode === 'flying' && window.fsg.aircraft === 'kc135r' && window.fsg.picture.states > 0, null, { timeout: 10000 }).then(() => true, () => false);
    await p.waitForTimeout(500);
    const f = await on(p).flight();
    check(dead && flew && f.turntable === undefined && f.wheelsDown === 3 && f.wheelsIn.every((inches) => Math.abs(inches) <= 1), `${name}: New flight from the tab flies the KC-135R shown there, parked with its tyres on the runway; the arrows are dead while it is made`, f.wheelsIn.map((x) => x.toFixed(2)).join(', '));
    // How the turntable is running is in the app's own numbers. (To 0.0.73 it was also the debug overlay's first line there.)
    await p.click('#pause'); await p.click('#to-airplane'); await settled('kc135r');
    await p.waitForTimeout(3000);
    const turning = (await on(p).flight()).turntable;
    check(turning.model === 'kc135r' && turning.fps > 0, `${name}: the turntable counts its frames`, `${turning.fps.toFixed(0)} a second (least ${turning.leastFps.toFixed(0)})`);
    await p.reload(); await p.click('#to-airplane');
    check(await settled('kc135r') && (await checkedOf(p)).reads === CARDS.kc135r, `${name}: reopened, the tab is still on the KC-135R`);
    await ctx.close();
  }));
  check(errs.length === 0, 'no page errors or console errors with the Airplane tab', errs.join(' | '));
}

// 21. The debug overlay's faults (0.0.74, milestone 8.5, pull request 4, #181): each made, its line there, and gone once it
//     clears. Three more are made in parts 7 and 8: JSBSim not starting, the fallback build, and a flight stopped. The words
//     and the rules, with no page, are tests/overlay.test.js's.
if (part(21)) {
  const faulty = await f4cContext({ viewport: { width: 667, height: 375 }, permissions: MOTION });   // the smallest landscape iPhone
  const g = await faulty.newPage(), errs = [];
  g.on('pageerror', (error) => errs.push(String(error)));
  await g.addInitScript(() => { try { localStorage.setItem('fsg.dev', 'on'); localStorage.setItem('fsg.randomRunway', 'on'); } catch { /* not yet on the page's origin */ } });
  await keepsBoxes(g);
  const now = () => g.locator('#dev').textContent().then((said) => said.replaceAll('\n', ' | '));
  // The launch: Hawaii on its way, the app's files too, then JSBSim starting.
  slow = 100;
  await g.goto(base);
  await on(g).ready();
  slow = 0;
  const cleared = await boxSays(g, '^(JSBSim|not ready offline|tiles)', false, 60000), launch = await g.evaluate(() => window.boxes);
  const ever = (pattern) => launch.some((said) => pattern.test(said));
  check(ever(new RegExp(`^JSBSim: waits for Hawaii, \\d+ of ${oahuMB} MB$`, 'm')) && ever(/^JSBSim: starting$/m) && ever(/^not ready offline yet$/m) && cleared && overlaySays((await g.locator('#dev').textContent()), 'parked'),
    'at launch the overlay says JSBSim waits for Hawaii, then that it is starting, and that the app is not ready offline yet; each line goes, and three are left', `${[...new Set(launch.flatMap((said) => said.split('\n')).filter((line) => /^(JSBSim|not)/.test(line)))].join(' | ')}; then ${await now()}`);
  check(await on(g).fly(), 'and it flies');
  await g.waitForTimeout(1500);
  await boxSays(g, '^tiles still arriving', false, 60000);   // true for a while where the browser draws in software, and a fault while it is
  { const read = await g.locator('#dev').textContent(); check(overlaySays(read, 'flying'), 'nothing wrong: three lines', read.replaceAll('\n', ' | ')); }
  // Its foot stays where it is, and its three lines with it, as a fault comes; and its widest line keeps clear of the slider.
  const four = await overlayAt(g), slider = await g.evaluate(() => document.getElementById('rudder').getBoundingClientRect().left);
  // Steps lost: the Worker is kept busy for a second and a half, longer than it may catch up.
  const [worker] = g.workers();
  await worker.evaluate(() => { const from = Date.now(); while (Date.now() - from < 1500); });
  const lost = await boxSays(g, '^steps lost: \\d+\\.\\d+ s of this flight$', true, 3000), five = await overlayAt(g), lostSays = await now();
  if (shots) await g.screenshot({ path: join(shots, 'overlay-fault.png') });
  check(lost && (await boxSays(g, '^steps lost', false, 15000)), 'the Worker held up for 1.5 s: "steps lost", and gone again some seconds later', `${lostSays}; then ${await now()}`);
  check(Math.abs(five.fromBottom - four.fromBottom) < 0.5 && five.top < four.top - 10, 'the fault\'s line comes on top, and the three stay where they are', `its foot ${four.fromBottom.toFixed(1)} and ${five.fromBottom.toFixed(1)} px up, its top ${four.top.toFixed(0)} and ${five.top.toFixed(0)}`);
  // Ground waited for: what the Worker says when a tile of its ground is late. (The wait itself is tests/worker-hawaii.test.js's.)
  await worker.evaluate(() => { const post = self.postMessage; self.postMessage = (message, transfer) => { if (message?.type === 'state') message.waitedSeconds += 1.2; post.call(self, message, transfer); }; });
  const waited = await boxSays(g, '^waited for ground: 1\\.2 s of this flight$', true, 3000);
  check(waited && (await boxSays(g, '^waited for ground', false, 15000)), 'the Worker says it stood still 1.2 s for ground: "waited for ground", and gone again some seconds later', await now());
  // Tiles still arriving: the page's store answers three seconds late, and a new flight starts from another runway.
  await g.evaluate(() => { const match = Cache.prototype.match; Cache.prototype.match = async function late(...asked) { await new Promise((done) => setTimeout(done, 3000)); return match.apply(this, asked); }; });
  const from = await g.evaluate(() => window.fsg.picture.start);
  let to = from;
  for (let n = 0; n < 12 && Math.hypot(to.north - from.north, to.east - from.east) < 10000; n++) {
    const was = (await on(g).flight()).flight;
    await g.click('#pause');
    await g.click('#new-flight');
    await g.waitForFunction((flight) => window.fsg.mode === 'flying' && window.fsg.picture.flight > flight, was, { timeout: 60000 }).catch(() => {});
    to = await g.evaluate(() => window.fsg.picture.start);
  }
  const late = await boxSays(g, '^tiles still arriving: \\d+$', true, 20000), lateSays = await now();
  check(late && (await boxSays(g, '^tiles still arriving', false, 120000)), 'the picture\'s tiles held up: "tiles still arriving", and gone once they are in', `${(Math.hypot(to.north - from.north, to.east - from.east) / 1000).toFixed(0)} km away; ${lateSays}; then ${await now()}`);
  // The widest its readings can be, in the box as it is drawn, against the slider.
  const widest = await g.evaluate(() => { const dev = document.getElementById('dev'), says = dev.textContent; dev.textContent = '0'.repeat(59); const { right, height } = dev.getBoundingClientRect(); dev.textContent = says; return { right, height }; });
  check(widest.right <= slider && widest.height < 30, 'on the smallest landscape iPhone a line of 59 characters stays on one line, clear of the rudder slider', `it ends at ${widest.right.toFixed(0)}, the slider starts at ${slider.toFixed(0)}`);
  check(errs.length === 0, 'no page errors with the overlay\'s faults', errs.join(' | '));
  await faulty.close();
}

// 22. Start (0.0.76, milestone 8.5, pull request 6, #160; docs/milestones/8.5.md): the row, Random over 50 New flights, and each
//     start in the air in each airplane: in the air at the first frame, the slider and the buttons as the Worker's reply had
//     them, 20 s on with nothing touched the speed within 3 knots, and a pause, Recenter and Resume change nothing. The
//     rule and all 54 ends are tests/starts.test.js's.
if (part(22)) {
  const { positionFromThrottle } = await import(join(root, 'src/ui/throttle.js')), { LIST } = await import(join(root, 'src/sim/aircraft/list.js'));
  const errs = [];
  // Every reply to "fly", as it reaches the page, and the first picture of each flight once it runs.
  const visit = async () => {
    const ctx = await f4cContext({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 1, hasTouch: true, serviceWorkers: 'block', permissions: MOTION });
    await ctx.addInitScript(() => {
      window.replies = [];
      const Made = window.Worker;
      window.Worker = class extends Made { constructor(...how) { super(...how); this.addEventListener('message', ({ data }) => { if (data?.kind) window.replies.push({ kind: data.kind, flight: data.flight, controls: data.controls, throttle: data.throttle, start: data.start }); }); } };
      window.firsts = {};
      const look = () => { const s = window.fsg?.picture; if (window.fsg?.mode === 'flying' && s.reading && !window.firsts[s.flight]) window.firsts[s.flight] = { wheels: s.wheelsDown, above: s.aboveGroundFt, time: s.time, height: s.heightFt, knots: s.knots, pilot: window.fsg.pilot }; requestAnimationFrame(look); };
      requestAnimationFrame(look);
    });
    const p = await ctx.newPage();
    p.on('pageerror', (error) => errs.push(String(error)));
    p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(base);
    return { ctx, p };
  };
  const newFlight = async (p) => {
    // Tapped from the page: this tool's own click waits for frames, 6 s a flight in this browser's software drawing.
    const was = await p.evaluate(() => {
      if (window.fsg.mode === 'flying') document.getElementById('pause').click();
      const { flight } = window.fsg.picture, first = window.fsg.mode === 'start';
      document.getElementById('new-flight').click();
      return first ? null : flight;
    });
    return p.waitForFunction((flight) => window.fsg.mode === 'flying' && window.fsg.picture.flight !== flight && window.firsts[window.fsg.picture.flight], was, { timeout: 30000 }).then(() => true, () => false);
  };
  const choose = async (p, start) => { await p.click('#to-settings'); await p.selectOption('#start', start); };
  const after20 = (p) => p.waitForFunction(() => { const s = window.fsg.picture; return s.time - window.firsts[s.flight].time >= 20; }, null, { timeout: 90000, polling: 50 }).then(() => p.evaluate(() => window.fsg.picture));
  const controls = (p) => p.evaluate(() => ({ now: Number(document.getElementById('throttle').getAttribute('aria-valuenow')), knob: parseFloat(document.querySelector('#throttle .thumb').style.top), pilot: window.fsg.pilot, stick: window.fsg.stick, reads: document.getElementById('flap-lever').hidden ? null : document.getElementById('flaps-reads').textContent,
    gear: document.getElementById('gear').getAttribute('aria-pressed'), brake: document.getElementById('brake').getAttribute('aria-pressed'), faded: document.getElementById('brake').getAttribute('aria-disabled'), trim: document.getElementById('trim').checkVisibility(), said: window.fsg.copilotTrim.said, reply: window.replies.at(-1) }));

  const row = async () => {
    const { ctx, p } = await visit();
    await on(p).ready();
    await p.click('#to-settings');
    const reads = () => p.evaluate(() => ({ says: document.getElementById('start-reads').textContent, value: document.getElementById('start').value, saved: localStorage.getItem('fsg.start') }));
    const as = await reads();
    const under = await p.evaluate(() => { const r = document.querySelector('.choice').getBoundingClientRect(); return [8, r.width / 2, r.width - 8].every((x) => document.elementFromPoint(r.left + x, r.top + r.height / 2)?.id === 'start'); });
    check(as.says === 'Takeoff' && as.value === 'takeoff' && under, 'the Start row reads Takeoff, and the phone\'s own select is under a finger anywhere on it', JSON.stringify(as));
    if (shots) await p.screenshot({ path: join(shots, 'start-row.png') });
    const all = [];
    for (const [value, says] of [['cruise', 'Cruise'], ['final', 'Final'], ['random', 'Random']]) { await p.selectOption('#start', value); const r = await reads(); all.push(r.says === says && r.saved === value); }
    await p.reload();
    await on(p).ready();
    await p.click('#to-settings');
    const kept = await reads();
    check(all.every(Boolean) && kept.says === 'Random' && kept.value === 'random', 'it reads each choice made, and Random is still there after a reload', JSON.stringify(kept));
    const flown = [];
    let made = true;
    for (let n = 0; n < 50; n++) { made = (await newFlight(p)) && made; flown.push(await p.evaluate(() => window.replies.at(-1).kind)); }
    const counts = Object.fromEntries(['takeoff', 'cruise', 'final'].map((kind) => [kind, flown.filter((k) => k === kind).length]));
    check(made && flown.every((kind, n) => kind !== flown[n - 1]) && Object.values(counts).every((n) => n > 0), 'Random: over 50 New flights never the same start twice running, and each of the three comes up', JSON.stringify(counts));
    // Back to Takeoff: parked as ever, the throttle closed and the Brakes on, whatever was flown before.
    await p.click('#pause'); await choose(p, 'takeoff'); await newFlight(p);
    const f = await on(p).flight(), c = await controls(p);
    check(parked(f) && c.now === 0 && c.pilot.brake && c.brake === 'true' && c.gear === 'true' && c.reads === '1/2', 'Takeoff again: on the numbers, idle, gear down, flaps 1/2, Brakes on', where(f));
    await ctx.close();
  };
  const inTheAir = async (kind) => {
    const { ctx, p } = await visit();
    await on(p).ready();
    await choose(p, kind);
    for (const { aircraft, name } of LIST) {
      await pickOn(p, aircraft.model);
      const made = await newFlight(p), c = await controls(p), first = await p.evaluate(() => window.firsts[window.fsg.picture.flight]), { reply } = c;
      const cruise = kind === 'cruise', knots = cruise ? aircraft.starts.cruiseKt : aircraft.tab.approach, height = cruise ? 10000 : reply.start.heightFt;
      check(made && reply.kind === kind && first.wheels === 0 && first.time < 1 && Math.abs(first.knots - knots) < 1 && Math.abs(first.height - height) < 20, `${kind}, ${name}: in the air at the first frame`, `${first.knots.toFixed(1)} kt at ${first.height.toFixed(0)} ft, ${first.above.toFixed(0)} above the ground, ${first.time.toFixed(2)} s in`);
      const knob = (1 - positionFromThrottle(reply.throttle, aircraft.mil ?? null, aircraft.detent ?? null)) * 100;
      check(first.pilot.throttle === reply.throttle && c.pilot.throttle === reply.throttle && c.now === Math.round(reply.throttle * 100) && Math.abs(c.knob - knob) < 0.01, `${kind}, ${name}: the slider is where the reply said`, `${(reply.throttle * 100).toFixed(1)}%, the knob ${(100 - c.knob).toFixed(1)}% up${aircraft.detent ? `, its detent ${(aircraft.detent * 100).toFixed(1)}%` : ''}`);
      const flaps = aircraft.flaps ? aircraft.flaps.settings.at(cruise ? 0 : -1).reads : null;
      check(c.gear === String(!cruise) && c.reads === flaps && c.brake === 'false' && c.faded === 'true' && !c.pilot.speedbrake && !c.trim, `${kind}, ${name}: Gear ${cruise ? 'up' : 'down'}, flaps ${flaps ?? '(its FCS\'s)'}, Brakes off and faded`, `${c.gear}, ${c.reads}, ${c.brake}`);
      if (shots) { await p.waitForTimeout(1500); await p.screenshot({ path: join(shots, `start-${kind}-${aircraft.model}.png`) }); }
      if (name === 'F-4C') {
        // Paused, Recenter, Resume: the flight, its speed and the controls are as they were.
        await p.click('#pause');
        const still = () => p.evaluate(() => { const { flight, time, heightFt, knots } = window.fsg.picture; return JSON.stringify({ flight, time, heightFt, knots, pilot: window.fsg.pilot }); });
        await p.waitForTimeout(300);
        const held = await still();
        await p.click('#recenter');
        await p.waitForTimeout(500);
        const again = await still();
        await p.click('#resume');
        await p.waitForTimeout(500);
        const on1 = await p.evaluate(() => ({ flight: window.fsg.picture.flight, time: window.fsg.picture.time, pilot: window.fsg.pilot })), was = JSON.parse(held);
        check(held === again && on1.flight === was.flight && on1.time > was.time && JSON.stringify(on1.pilot) === JSON.stringify(was.pilot), `${kind}, ${name}: paused, Recenter and Resume leave the flight and its controls alone`, held);
      }
      const later = await after20(p);
      check(Math.abs(later.knots - knots) <= 3 && later.wheelsDown === 0 && !later.ended, `${kind}, ${name}: 20 s on with nothing touched, the speed is within 3 knots`, `${later.knots.toFixed(1)} kt of ${knots}, ${later.heightFt.toFixed(0)} ft, ${later.climbFpm.toFixed(0)} ft/min`);
      await p.click('#pause');
    }
    // On Advanced trim, one of them: the Trim button is there and live, and the phone level holds the speed.
    await pickOn(p, 'f4c');
    await newFlight(p);   // the switch is there once the F-4C is the airplane
    await p.click('#pause'); await p.click('#to-settings'); await p.click('#copilot-trim');
    await newFlight(p);
    const c = await controls(p), knots = kind === 'cruise' ? 350 : 150, later = await after20(p);
    check(c.trim && c.said?.can && Math.abs(later.knots - knots) <= 3, `${kind}, F-4C on Advanced trim: the Trim button is live, and 20 s on the speed is within 3 knots`, `${later.knots.toFixed(1)} kt; the phone level holds ${c.said?.knots?.toFixed(0)}`);
    // The first flight of a visit too: reopened, Start still in the air, New flight makes that start.
    await p.reload(); await on(p).ready(); await newFlight(p);
    const reopened = await p.evaluate(() => ({ kinds: window.replies.map((r) => r.kind), first: window.firsts[window.fsg.picture.flight] }));
    check(reopened.kinds.join() === `takeoff,${kind}` && reopened.first.wheels === 0, `${kind}: kept, the first New flight of the next visit starts there`, reopened.kinds.join());
    await ctx.close();
  };
  await Promise.all([row(), inTheAir('cruise'), inTheAir('final')]);
  check(errs.length === 0, 'no page errors or console errors with the starts', errs.join(' | '));
}

if (part(1) && part(7)) {
  const places = Object.entries(overlayPlaces), [, first] = places[0];
  check(places.length === 4 && places.every(([, at]) => Math.abs(at.left - first.left) < 1 && Math.abs(at.fromBottom - first.fromBottom) < 1), 'the debug overlay is in one place at launch, in flight, paused and after a failure',
    places.map(([name, at]) => `${name}: ${at.left.toFixed(0)} px from the left, ${at.fromBottom.toFixed(0)} from the bottom`).join('; '));
}
check(errors.length === 0, 'no console errors', errors.join(' | '));
console.log(`\nChromium ${browser.version()} (headless), FSG ${version}: ${failed ? `${failed} FAILED` : 'all passed'}`);
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
