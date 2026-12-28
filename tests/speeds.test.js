// The speed cards (docs/speeds.md): each airplane's speeds in one public place, every number held to the file it
// lives in. New in FSG, milestone 6.5, pull request 5 (docs/milestones/6.5.md, "The speed cards"; issue #161; the
// owner, 19 December 2026: "I'd definitely like to keep other important speeds for each airplane in a public place").
//
// The plan's "done" lines, written before anything was built, and how each is judged here:
//   "Every airplane in the app's list has a card; the test fails if one is missing."
//                     a "## " heading that starts with the name the app's list gives it, and a table under it.
//   "Every number a file holds (an aircraft file, an airplane's settings, a checkride book) is written on the card
//    exactly as the file has it, and the test reads the file and compares. Nothing is rounded."
//                     an aircraft file's number is compared as text with its <property value="...">; a settings or
//                     book number with the number's own text in JavaScript. The one worked-out number, corner
//                     speed, is worked out here as the shared physics does, and the card writes it to a tenth of a knot.
//   "Every flown number (liftoff, top speed) says "flown", the version and the test that flies it; the test checks
//    that test file is there."   and that the version is not newer than the app's.
//   "Every number says where it came from: the owner and the date, a book and the place, or flown."
//                     every row's last cell is filled; a book's number names the book's own source; the owner's word
//                     that is in no file names him and a date.
//   "What is not known is blank and listed under "Not known yet"; the test fails on a blank that is not listed."
//                     and on a listed one that is not blank.
//   "The page is linked from README.md and CLAUDE.md."
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { LIST } from '../src/sim/aircraft/list.js';
import { APP_VERSION } from '../src/version.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (file) => readFileSync(join(root, file), 'utf8');
const page = read('docs/speeds.md');
const lines = page.split('\n');
const COLUMNS = ['What', 'Value', 'Where it lives', 'Where it came from'];

const cells = (line) => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
/** An airplane's card: the table under the "## " heading that starts with its name, as rows of named cells. */
const cardFor = (name) => {
  const at = lines.findIndex((l) => l === `## ${name}` || l.startsWith(`## ${name} `));
  if (at < 0) return null;
  const head = lines.findIndex((l, i) => i > at && l.startsWith('|'));
  const next = lines.findIndex((l, i) => i > at && l.startsWith('## '));
  if (head < 0 || (next >= 0 && head > next)) return null;
  assert.deepEqual(cells(lines[head]), COLUMNS, `${name}'s card has the columns ${COLUMNS.join(', ')}`);
  const rows = [];
  for (let i = head + 2; i < lines.length && lines[i].startsWith('|'); i++) {
    const c = cells(lines[i]);
    assert.equal(c.length, COLUMNS.length, `${name}: the row "${c[0]}" has a cell for every column`);
    rows.push({ what: c[0], value: c[1], lives: c[2], from: c[3] });
  }
  return rows;
};
/** The value's number as written: the first number in the cell ("203.3 kt", "Mach 2.242"). */
const numberText = (value) => value.match(/-?\d+(?:\.\d+)?/)?.[0];
/** The places a row names: its code spans, in order. */
const spans = (cell) => [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
/** A value at a path in an object: "limits.high.knots", "TRIM_SPEEDS.value[1]". */
const at = (object, path) => path.split(/\.|\[(\d+)\]/).filter((p) => p !== undefined && p !== '').reduce((o, p) => o?.[p], object);
const declaredText = (xml, name) => xml.match(new RegExp(`<property value="([^"]+)"> ${name.replace(/[[\]]/g, '\\$&')} </property>`))?.[1];
/** "0.0.59" before "0.0.63". */
const notNewer = (a, b) => { const [x, y] = [a, b].map((v) => v.split('.').map(Number)); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i]; return true; };

const notKnown = (() => {
  const from = lines.indexOf('## Not known yet');
  assert.ok(from >= 0, 'the page has a "Not known yet" list');
  return lines.slice(from + 1).filter((l) => l.startsWith('- '));
})();

test('every airplane in the app\'s list has a card', () => {
  assert.ok(LIST.length > 0);
  for (const { name } of LIST) {
    const card = cardFor(name);
    assert.ok(card && card.length > 0, `docs/speeds.md has a card for ${name}`);
  }
});

for (const { aircraft, name } of LIST) {
  test(`${name}'s card: every number a file holds is the file's, exactly; every flown number names its version and its test; every number says where it came from`, async () => {
    const card = cardFor(name);
    assert.ok(card, `${name} has a card`);
    const xmlPath = `aircraft/${aircraft.model}/${aircraft.model}.xml`;
    const xml = read(xmlPath);
    const fbw = !aircraft.assists;   // no copilot: a fly-by-wire airplane (the F-35A, milestone 8)
    for (const row of card) {
      const why = `${name}, "${row.what}"`;
      assert.ok(row.from, `${why} says where it came from`);
      if (row.value === '') {
        assert.equal(row.lives, '—', `${why}: a blank lives nowhere`);
        assert.ok(notKnown.some((l) => l.startsWith(`- ${name}, ${row.what}:`)), `${why} is blank, and listed under "Not known yet"`);
        continue;
      }
      const written = numberText(row.value);
      assert.ok(written, `${why} has a number: "${row.value}"`);
      const [file, number] = spans(row.lives);
      if (row.lives.startsWith('flown, ')) {
        const m = row.lives.match(/^flown, (\d+\.\d+\.\d+), `(tests\/[^`]+\.test\.js)`$/);
        assert.ok(m, `${why}: "flown, <version>, <the test that flies it>": ${row.lives}`);
        assert.ok(existsSync(join(root, m[2])), `${why}: ${m[2]} is there`);
        assert.ok(notNewer(m[1], APP_VERSION), `${why}: flown on ${m[1]}, not newer than the app's ${APP_VERSION}`);
        assert.match(row.from, /^Flown/, `${why}: its source says it was flown`);
      } else if (row.lives.startsWith('worked out, ')) {
        // Corner speed, the one number worked out (aircraft/simple/aero.xml): the clean stall times the square root of the g limit.
        // On a fly-by-wire airplane the g limit is its FCS's (fbw/g-limit): the file's simple/g-limit is what the stick asks of the bare airframe.
        const g = fbw ? 'fbw/g-limit' : 'simple/g-limit';
        assert.deepEqual([file, number], fbw ? [xmlPath, g] : ['aircraft/simple/aero.xml', 'simple/corner-speed-kt'], `${why}: the one worked-out number is corner speed`);
        assert.ok(row.what.startsWith('Corner speed'), why);
        assert.match(read('aircraft/simple/aero.xml'), /<function name="simple\/corner-speed-kt">\s*<product> <property> simple\/stall-clean-kt <\/property> <pow> <property> simple\/g-limit <\/property> <value> 0\.5 <\/value> <\/pow> <\/product>/, 'aero.xml works corner speed out as the stall times the square root of the g limit');
        const corner = Number(declaredText(xml, 'simple/stall-clean-kt')) * Math.sqrt(Number(declaredText(xml, g)));
        assert.equal(written, corner.toFixed(1), `${why}: the card writes ${written}, worked out to a tenth of a knot ${corner.toFixed(1)} (${corner})`);
      } else if (row.lives === 'Not in a file') {
        assert.match(row.from, /^The owner, \d{1,2} [A-Z][a-z]+ 20\d\d/, `${why}: the owner's word, with its date`);
      } else {
        assert.ok(file && number && spans(row.lives).length === 2, `${why}: lives in a file and a number's name: "${row.lives}"`);
        if (file.endsWith('.xml')) {
          assert.equal(file, xmlPath, `${why}: ${name}'s own aircraft file`);
          const text = declaredText(xml, number);
          assert.ok(text !== undefined, `${why}: ${file} declares ${number}`);
          assert.equal(written, text, `${why}: the card writes ${written}, ${file} has ${text}`);
        } else if (file.startsWith('src/sim/aircraft/') || file.startsWith('tests/checkride/')) {
          if (file.startsWith('src/sim/aircraft/')) assert.equal(file, `src/sim/aircraft/${aircraft.model}.js`, `${why}: ${name}'s own settings`);
          else assert.equal(file, `tests/checkride/${aircraft.model}-book.js`, `${why}: ${name}'s own book`);
          const module = await import(pathToFileURL(join(root, file)));
          const value = file.startsWith('src/') ? at(Object.values(module).find((o) => o?.model === aircraft.model), number) : at(module, number);
          assert.equal(typeof value, 'number', `${why}: ${file} has a number at ${number}`);
          assert.equal(written, String(value), `${why}: the card writes ${written}, ${file} has ${value}`);
          if (file.startsWith('tests/')) {
            const entry = module[number.split('.')[0]];
            assert.ok(row.from.includes(entry.source), `${why}: names the book's source, "${entry.source}"`);
          }
        } else {
          assert.fail(`${why}: "${row.lives}" is not a place the test can read`);
        }
      }
    }
    // Advanced Trim: the takeoff trim is the number the settings name, and every slowest trim the copilot reads is on the card.
    const copilot = aircraft.assists?.copilotTrim;
    if (copilot) {
      const takeoff = card.find((r) => r.what.startsWith('Advanced Trim, takeoff trim'));
      assert.ok(takeoff, `${name}'s card has its takeoff trim`);
      assert.equal(spans(takeoff.lives)[1], copilot.takeoff.knots, `${name}: the takeoff trim is the one the settings name`);
      for (const [, slowest] of copilot.slowest) assert.ok(card.some((r) => spans(r.lives)[1] === slowest), `${name}'s card has ${slowest}`);
    }
    // A fly-by-wire airplane has no trim, so its card gives no trim speed (its file's two are the tests' own, for the bare airframe).
    if (fbw) {
      assert.ok(!card.some((r) => /trim/i.test(r.what) || /trim-speed/.test(r.lives)), `${name}'s card has no trim speed`);
      return;
    }
    // The file's trim speed for every flap setting is on the card.
    const trims = [...xml.matchAll(/<property value="[^"]+"> (simple\/trim-speed[^ ]*-kt) <\/property>/g)].map((m) => m[1]);
    assert.ok(trims.length >= 3, `${xmlPath} has its trim speeds`);
    for (const trim of trims) assert.ok(card.some((r) => spans(r.lives)[1] === trim), `${name}'s card has ${trim}`);
  });
}

// Milestone 7.1, pull request 4 (docs/milestones/7.1.md): the two speeds the menu's Airplane tab gives, from the settings,
// against the card's rows: rotate, the owner's rotation speed; a taildragger's takeoff, its liftoff as flown, in whole
// knots; and approach, the owner's speed with gear and full flaps, the last of his Simple Trim rows, or on a fly-by-wire
// airplane, which has no trim, his approach speed's own row.
test('the Airplane tab\'s two speeds are the card\'s', () => {
  for (const { aircraft, name } of LIST) {
    const card = cardFor(name), row = (what) => Number(numberText(card.find((r) => r.what.startsWith(what))?.value ?? ''));
    const { rotate, takeoff, approach } = aircraft.tab;
    assert.ok((rotate === undefined) === Boolean(aircraft.startsNoseUp) && (takeoff === undefined) !== Boolean(aircraft.startsNoseUp), `${name}: a rotate speed, or a taildragger's takeoff speed`);
    if (takeoff === undefined) assert.equal(rotate, row('Rotation: the owner\'s speed'), `${name}, rotate`);
    else assert.equal(takeoff, Math.round(row('Takeoff speed')), `${name}, takeoff`);
    if (!aircraft.assists) { assert.equal(approach, row('Approach, gear down: the owner\'s speed'), `${name}, approach`); continue; }
    const landing = card.filter((r) => /^Simple Trim, .*: the owner's speed$/.test(r.what)).at(-1);
    assert.match(landing.what, /gear and (full flaps|flaps \d+)/, `${name}: the last is with gear and full flaps`);
    assert.equal(approach, Number(numberText(landing.value)), `${name}, approach`);
  }
});

// Milestone 8.5, pull request 5 (docs/milestones/8.5.md; src/sim/starts.js): the speed a flight started in cruise has,
// from the settings, is on the card; on an analog airplane it is the owner's clean Simple Trim speed. A flight started
// on final has the Airplane tab's approach speed, held to the card above.
test('the cruise start\'s speed is on every card, and is the clean Simple Trim speed', () => {
  for (const { aircraft, name } of LIST) {
    const card = cardFor(name), row = card.find((r) => r.what === 'Cruise start: the owner\'s speed');
    assert.ok(row, `${name}'s card has its cruise start`);
    assert.deepEqual(spans(row.lives), [`src/sim/aircraft/${aircraft.model}.js`, 'starts.cruiseKt'], name);
    assert.equal(Number(numberText(row.value)), aircraft.starts.cruiseKt, name);
    if (!aircraft.assists) continue;
    const clean = card.find((r) => r.what === 'Simple Trim, clean: the owner\'s speed');
    assert.equal(aircraft.starts.cruiseKt, Number(numberText(clean.value)), `${name}: the clean speed the phone level holds`);
  }
});

test('every "Not known yet" line is a blank on a card', () => {
  for (const line of notKnown) {
    const airplane = LIST.find(({ name }) => line.startsWith(`- ${name}, `));
    assert.ok(airplane, `"${line}" names an airplane in the app's list`);
    const row = cardFor(airplane.name).find((r) => line.startsWith(`- ${airplane.name}, ${r.what}:`));
    assert.ok(row, `"${line}" is a row of ${airplane.name}'s card`);
    assert.equal(row.value, '', `"${line}": the row is blank`);
  }
});

test('the page is linked from README.md and CLAUDE.md', () => {
  for (const file of ['README.md', 'CLAUDE.md']) assert.ok(read(file).includes('docs/speeds.md'), `${file} links docs/speeds.md`);
});
