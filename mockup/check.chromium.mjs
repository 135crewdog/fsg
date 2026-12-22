// The mockup's own check (milestone 7.1, pull request 1: docs/milestones/7.1.md): the page in headless Chromium, on an
// iPhone 16 with its safe areas and on the smallest landscape iPhone, in every state and on every tab.
//   node mockup/check.chromium.mjs [folder for pictures]
// Not part of `npm test`: it needs Playwright, as tests/browser/app.chromium.mjs does.
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const { chromium } = createRequire(import.meta.url)('playwright');
const shots = process.argv[2];
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.glb': 'model/gltf-binary' };
const SIZES = [
  { name: 'iPhone 16', viewport: { width: 852, height: 393 }, insets: { top: 0, right: 59, bottom: 21, left: 59 }, islands: [520, 345] },
  { name: 'smallest', viewport: { width: 667, height: 375 }, insets: { top: 0, right: 0, bottom: 0, left: 0 }, islands: [455, 300] },
];
// Chromium has no safe areas, so an iPhone 16's in landscape are written into the stylesheets as they are served.
// The two sizes run side by side, each served under its own folder: /0/ and /1/.
const server = createServer((req, res) => {
  const [, which, path] = new URL(req.url, 'http://localhost').pathname.match(/^\/(\d)\/(.*)$/) ?? [];
  if (path === undefined) { res.writeHead(404).end(); return; }
  const file = normalize(join(root, path.endsWith('/') ? `${path}index.html` : path));
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404).end(); return; }
  let body = readFileSync(file);
  if (file.endsWith('.css')) body = body.toString().replace(/env\(safe-area-inset-(\w+), 0px\)/g, (_, side) => `${SIZES[which].insets[side]}px`);
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body);
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${server.address().port}`;

let failed = 0;
const check = (ok, what, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? `: ${detail}` : ''}`); };

// What is wrong with the screen as it stands: things off the screen or cut off, targets under 44 points or on top of
// one another, and words that do not fit their place.
const faults = (inset) => {
  const out = [], shown = (el) => el.checkVisibility({ visibilityProperty: true });
  const name = (el) => el.id || el.getAttribute('aria-label') || el.textContent.trim();
  const { top, right, bottom, left } = inset;
  const inside = (r) => r.left >= left - 0.5 && r.top >= top - 0.5 && r.right <= innerWidth - right + 0.5 && r.bottom <= innerHeight - bottom + 0.5;
  const targets = [...document.querySelectorAll('button, a')].filter(shown).map((el) => [el, el.getBoundingClientRect()]);
  for (const [el, r] of targets) {
    if (r.width < 44 || r.height < 44) out.push(`${name(el)} is ${r.width.toFixed(0)} by ${r.height.toFixed(0)}`);
    if (!inside(r)) out.push(`${name(el)} is off the screen`);
    if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) out.push(`${name(el)}'s words are cut off`);
  }
  // Every run of words, as drawn, and every target: none on another, but for a target's own words.
  const words = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const el = walk.currentNode.parentElement;
    if (!walk.currentNode.data.trim() || !shown(el) || el.closest('button, a, script, style')) continue;
    const range = document.createRange();
    range.selectNodeContents(walk.currentNode);
    for (const r of range.getClientRects()) words.push([el, r]);
  }
  for (const [el, r] of words) if (!inside(r)) out.push(`"${el.textContent.slice(0, 20)}" is off the screen`);
  const over = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
  const strip = document.getElementById('strip'), open = shown(strip);   // open, the strip lies over the tab on purpose
  const things = [...targets, ...words].filter(([el]) => !open || strip.contains(el) || !el.closest('#panel > section'));
  things.forEach(([a, r], i) => { for (const [b, q] of things.slice(i + 1)) if (a !== b && over(r, q) && !(words.some(([w]) => w === a) && words.some(([w]) => w === b))) out.push(`${name(a)} is on ${name(b)}`); });
  // The status line in its place between the tabs and Recenter; the airplane's words in its card.
  const status = document.getElementById('status').getBoundingClientRect(), card = document.getElementById('airplane').getBoundingClientRect();
  for (const [el, r] of words) {
    if (el.closest('#status') && (r.top < status.top - 1 || r.bottom > status.bottom + 1)) out.push(`the status "${el.textContent}" does not fit`);
    if (el.closest('#airplane') && (r.bottom > card.bottom || r.top < card.top)) out.push(`"${el.textContent}" runs out of its card`);
  }
  const page = document.scrollingElement;
  scrollTo(0, 50);
  if (page.scrollTop || page.scrollHeight > innerHeight || page.scrollWidth > innerWidth) out.push('the page scrolls');
  return [...new Set(out)];
};

const browser = await chromium.launch();
await Promise.all(SIZES.map(async (size, k) => {
  const base = `${origin}/${k}/mockup/`;
  const context = await browser.newContext({ viewport: size.viewport, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage(), errors = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  const shot = async (what) => { if (shots) await page.screenshot({ path: join(shots, `${size.name.replace(' ', '-')}-${what}.jpg`), quality: 80, type: 'jpeg' }); };
  const settled = () => page.waitForFunction(() => window.mockup && (mockup.wanted === null || mockup.plane === mockup.wanted) && (mockup.still || document.getElementById('menu').dataset.tab === 'airplane'));
  const fine = async (what) => { const wrong = await page.evaluate(faults, size.insets); check(!wrong.length, `${size.name}, ${what}`, wrong.join('; ')); };
  await page.goto(base);
  await settled();
  await page.waitForLoadState('networkidle');

  const states = await page.evaluate(() => mockup.states);
  for (const state of states) {
    await page.goto(`${base}#${state}`);
    for (const tab of ['map', 'airplane', 'settings']) {
      await page.click(`#tabs [data-tab="${tab}"]`);
      await settled();
      await fine(`${state}, ${tab}`);
      await shot(`${state}-${tab}`);
    }
    // And the words 5% longer, since the phone's own type is not this machine's.
    const longer = await page.addStyleTag({ content: '#status { letter-spacing: 0.025em; }' });
    await fine(`${state}, the status line in wider type`);
    await longer.evaluate((el) => el.remove());
  }

  // The map's box: the islands fill it one way or the other, 491.5 by 327.7 km.
  const islands = await page.evaluate(() => { document.querySelector('#tabs [data-tab="map"]').click(); const { clientWidth: w, clientHeight: h } = document.getElementById('map'); const m = Math.max(491520 / w, 327680 / h); return [491520 / m, 327680 / m]; });
  check(islands[0] >= size.islands[0] && islands[1] >= size.islands[1], `${size.name}: the islands are at least ${size.islands.join(' by ')}`, islands.map((x) => x.toFixed(0)).join(' by '));

  await page.goto(`${base}#ready`);
  await page.click('#states');
  await fine('the strip open');
  await shot('strip');
  check(await page.locator('#strip a').count() === states.length, `${size.name}: a link for every state`);
  await page.locator('#strip a', { hasText: 'Paused' }).click();
  check(await page.textContent('#status-title') === 'Paused' && await page.isEnabled('#resume') && !(await page.isVisible('#strip')), `${size.name}: a link puts the screen in its state`);

  await page.click('#zoom');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(500);
  check(await page.getAttribute('#zoom', 'aria-label') === 'Zoom out', `${size.name}: the map zooms`);
  await fine('zoomed in');
  await shot('zoomed');

  // Every airplane, on and round again, with the F-4C paused; then New flight flies the one picked, and Pause comes back.
  await page.click('#tabs [data-tab="airplane"]');
  const names = [];
  for (let k = 0; k < 5; k++) {
    names.push(await page.textContent('#airplane-name'));
    await settled();
    await page.waitForTimeout(400);
    await fine(`the Airplane tab, ${names.at(-1)}`);
    await shot(`airplane-${k + 1}`);
    await page.click('#next');
  }
  check(new Set(names).size === 5 && names[4] === 'Random' && await page.textContent('#airplane-name') === names[0], `${size.name}: the arrows go round the four and Random`, names.join(', '));
  await page.waitForTimeout(2500);
  check(/\d+ frames\/s/.test(await page.textContent('#fps')), `${size.name}: frames a second show`, await page.textContent('#fps'));
  await page.click('#next');
  check(await page.textContent('#status-text') === 'F-4C', `${size.name}: the paused flight is still the F-4C's`);
  await page.click('#new-flight');
  await settled();
  await fine('the still of a flight');
  await shot('flight');
  await page.click('#pause');
  check(await page.textContent('#status-text') === 'P-51D' && await page.getAttribute('#menu', 'data-tab') === 'map', `${size.name}: Pause comes back to the screen, paused, on the map`);
  await page.click('#tabs [data-tab="settings"]');
  const flips = await page.locator('#switches button').evaluateAll((all) => all.every((el) => { const was = el.ariaChecked; el.click(); return el.ariaChecked !== was; }));
  check(flips, `${size.name}: every switch flips`);

  // Nothing kept on the phone, and no service worker.
  const kept = await page.evaluate(async () => [localStorage.length, sessionStorage.length, (await caches.keys()).length, (await navigator.serviceWorker.getRegistrations()).length]);
  check(kept.every((n) => n === 0), `${size.name}: nothing is kept`, kept.join(', '));
  await page.setViewportSize({ width: size.viewport.height, height: size.viewport.width });
  check(await page.isVisible('#rotate'), `${size.name}: upright, the rotate screen`);
  check(!errors.length, `${size.name}: no errors`, errors.join('; '));
  await context.close();
}));
await browser.close();
server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exitCode = failed ? 1 : 0;
