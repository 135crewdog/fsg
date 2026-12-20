// The HUD, headless: what it writes, and the readings it is drawn from.
// After 135crewdog/wings, tests/hud.test.js, commit 6d689b7. Wings' tests are kept as they are for everything
// FSG's HUD keeps: the heading's text and the apex symbols, the magnetic tape, the tape over the horizon and
// following the view, the mirrored numbers, the bank scale, the steerpoint's (since milestone 4, pull request 7)
// and the VSI's text. Not kept: the two that flew Wings' own flight model. In their place the readings are taken from
// JSBSim's states (src/instruments.js), to the lines of docs/milestones/2.md, pull request 6. FSG's own: the bank
// scale drawn through the chase camera with the view dragged about (issue #55).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { apexFor, headingText, powerText, magnetic, tapeMarks, tapeX, focalLength, viewHeading, cueDirection, relativeBearing, steerText, vsiText, numberPlaces, bankTickAngle, BANK_TICKS, longBankTick } from '../src/hud.js';
import { VSI_SECONDS, createVsi, instrumentReader, steerpointOf } from '../src/instruments.js';
import { readouts } from '../src/readouts.js';
import { C172P } from '../src/sim/aircraft/c172p.js';
import { DT, Flight, STATE } from '../src/sim/game.js';
import { VARIANTS, loadVariant } from '../jsbsim/tests/lib/node.js';
import { three } from './three.js';
import { F4C } from '../src/sim/aircraft/f4c.js';
import { homeEnd, runwayStart } from '../src/sim/world.js';
import { moduleWith } from './checkride/files.js';
import { hawaii, index } from './tiles.js';

test('the HUD writes heading and the apex symbols as a fighter HUD does', () => {
  assert.equal(headingText(0), '000');
  assert.equal(headingText(-90), '270');
  assert.equal(headingText(359.6), '000');
  assert.equal(headingText(85), '085');
  assert.equal(apexFor(0), null);
  assert.equal(apexFor(80), 'zenith');
  assert.equal(apexFor(-80), 'nadir');
});

test('power: a jet with no gauge reads IDLE, percent, MIL and AB as in Wings; the Cessna reads percent of throttle to the top; an airplane with a gauge reads it, "N1 60%", IDLE at its idle and MIL at its MIL', () => {
  assert.equal(powerText(0), 'IDLE');
  assert.equal(powerText(0.62), '62%');
  assert.equal(powerText(1), 'MIL');
  assert.equal(powerText(1.5), 'AB 50%');
  assert.equal(powerText(2), 'AB 100%');
  assert.equal(powerText(0, false), 'IDLE');
  assert.equal(powerText(0.62, false), '62%');
  assert.equal(powerText(1, false), '100%', 'no MIL on an airplane that has none');
  assert.notEqual(C172P.jet, true, 'the Cessna is not a jet');
  // Milestone 6.5, pull request 1 (#137): an airplane whose settings name its engine's own gauge reads the gauge, a label, a whole number and a per cent sign,
  // whatever the throttle; with any afterburner lit a jet reads AB as before. The KC-135R's N1 (milestone 6's "N1 60", restated "N1 60%"), the F-4C's and the P-51D's RPM.
  // Pull request 6 (#166): IDLE once the gauge is at its idle reading, within a twentieth of a per cent, the per cent until then; MIL the same at a MIL reading, the F-4C's
  // alone; an airplane with no MIL setting reads its per cent at full power. Pull request 1's "the F-4C at idle: no IDLE", "at MIL: no MIL" and "the P-51D at idle: no IDLE"
  // are restated at the owner's word.
  const gauge = (label, idle, mil) => (percent) => ({ label, idle, mil, percent });
  const n1 = gauge('N1', 27), f4c = gauge('RPM', 53, 100), p51d = gauge('RPM', 22);
  assert.equal(powerText(0.5, false, n1(60)), 'N1 60%');
  assert.equal(powerText(0, false, n1(26.987)), 'IDLE', 'the KC-135R settled at idle: its N1 rule gives 26.99');
  assert.equal(powerText(0, false, n1(27.04)), 'IDLE');
  assert.equal(powerText(0, false, n1(27.06)), 'N1 27%', 'still spooling down: the per cent');
  assert.equal(powerText(0, false, n1(31.2)), 'N1 31%');
  assert.equal(powerText(1, false, n1(101.6)), 'N1 102%', 'no MIL setting: the per cent at full power');
  assert.equal(powerText(1, false, n1(102)), 'N1 102%');
  assert.equal(powerText(0, true, f4c(53)), 'IDLE', 'the F-4C at idle');
  assert.equal(powerText(0, true, f4c(53.06)), 'RPM 53%', 'the F-4C spooling down, nearly there');
  assert.equal(powerText(0, true, f4c(71.4)), 'RPM 71%');
  assert.equal(powerText(1, true, f4c(99.4)), 'RPM 99%', 'spooling up to MIL');
  assert.equal(powerText(1, true, f4c(99.94)), 'RPM 100%', 'nearly there');
  assert.equal(powerText(1, true, f4c(99.97)), 'MIL', 'the F-4C at MIL');
  assert.equal(powerText(1, true, f4c(100)), 'MIL');
  assert.equal(powerText(1.004, true, f4c(100)), 'MIL', 'not lit');
  assert.equal(powerText(1.5, true, f4c(100)), 'AB 50%', 'with the afterburner lit, AB as before');
  assert.equal(powerText(2, true, f4c(100)), 'AB 100%');
  assert.equal(powerText(0, false, p51d(22)), 'IDLE', 'the P-51D at idle');
  assert.equal(powerText(0, false, p51d(22.3)), 'RPM 22%', 'spooling down');
  assert.equal(powerText(1, false, p51d(100)), 'RPM 100%', 'no MIL setting: the per cent at full power');
  assert.equal(powerText(1.5, false, p51d(100)), 'RPM 100%', 'no AB on an airplane that is not a jet');
  assert.equal(powerText(1, true, { label: 'RPM', percent: 100 }), 'RPM 100%', 'a gauge that names no idle or MIL reading: the per cent, as pull request 1 had it');
  assert.equal(powerText(0, true, { label: 'RPM', percent: 53 }), 'RPM 53%');
  assert.equal(powerText(0.62, false, null), '62%', 'with no gauge, as before');
  assert.equal(powerText(0.62, true, { label: 'RPM', idle: 53, mil: 100, percent: null }), '62%', 'a gauge with no reading yet, as before');
});

test('the heading tape reads magnetic, War Wagon style', () => {
  // 8R at Honolulu points 090 true; with Hawaii's 9.6 degrees east it reads 080.
  assert.equal(headingText(magnetic(90)), '080');
  assert.equal(headingText(magnetic(5)), '355');
  const marks = tapeMarks(80.4, 802, 190);
  assert.ok(marks.every((m) => Math.abs(m.x) >= 8 && Math.abs(m.x) <= 190), 'nothing under the pointer, nothing past the tape');
  assert.ok(marks.every((m) => !m.label || Math.abs(m.x) > 30), 'no number under the readout');
  assert.deepEqual(marks.filter((m) => m.label).map((m) => m.label), ['07', '09'], 'the tens either side, the 08 under the readout left out');
});

// iPhone 16 in landscape, 852 by 393 points, the chase camera's 55-degree
// view: the tape reaches 22% of the width either side of the middle.
const IPHONE = { w: 852, h: 393 }, FOCAL = focalLength(55, IPHONE.h), REACH = IPHONE.w * 0.22;

test('each heading on the tape sits over its own direction on the horizon', async () => {
  // Three.js's own camera, as the view is drawn: a direction on the horizon
  // some degrees right of where the camera looks lands where tapeX puts it.
  const THREE = await import('../vendor/three/build/three.module.js');
  const camera = new THREE.PerspectiveCamera(55, IPHONE.w / IPHONE.h, 1, 1000);
  camera.updateMatrixWorld();
  for (const right of [-40, -25, -10, 5, 20, 35]) {
    const r = right * Math.PI / 180, p = new THREE.Vector3(Math.sin(r), 0, -Math.cos(r)).project(camera);
    const x = (p.x * IPHONE.w) / 2;
    assert.ok(Math.abs(x - tapeX(right, FOCAL)) < 0.01, `${right} deg right: ${x.toFixed(2)} px on the view, ${tapeX(right, FOCAL).toFixed(2)} on the tape`);
  }
  assert.equal(tapeX(100, FOCAL), null, 'nothing for a heading behind the view');
});

test('the tape follows the view, and the pointer stays with the nose', () => {
  const labels = (marks) => marks.filter((m) => m.label).map((m) => `${m.label}${m.x > 0 ? ' right' : ' left'}`);
  // Not swung, flying 080: the pointer in the middle, the tens either side, as before.
  assert.equal(tapeX(0, FOCAL), 0);
  assert.deepEqual(labels(tapeMarks(80, FOCAL, REACH, 0)), ['06 left', '07 left', '09 right', '10 right']);
  // Flying north, the view swung 70 degrees right: the tape is centred on 070
  // and 090 is over the right side of the view. The nose is 70 degrees left,
  // off the tape, so the pointer has gone with it.
  const yaw = -70, pointer = tapeX(yaw, FOCAL);
  assert.ok(Math.abs(pointer) > REACH + 30, 'the pointer is off the end of the tape');
  const swung = tapeMarks(0 - yaw, FOCAL, REACH, null);
  assert.deepEqual(labels(swung), ['05 left', '06 left', '07 left', '08 right', '09 right']);
  const nine = swung.find((m) => m.label === '09');
  assert.ok(Math.abs(nine.x - tapeX(20, FOCAL)) < 1e-9, '090 sits 20 degrees right of the middle, where the horizon has it');
  // Swung 15 degrees right: the pointer and readout have moved left with the
  // nose, still on the tape, and the numbers under the readout are left out there.
  const near = tapeX(-15, FOCAL), marks = tapeMarks(15, FOCAL, REACH, near);
  assert.ok(near < -90 && near > -REACH, `the pointer ${near.toFixed(0)} px left of the middle`);
  assert.ok(marks.every((m) => Math.abs(m.x - near) >= 8 && (!m.label || Math.abs(m.x - near) > 30)), 'clear of the pointer and readout wherever they are');
  assert.ok(labels(marks).includes('02 right'), 'the middle and right of the tape read on as usual');
});

test('the airspeed and altitude mirror each other, and the horizon line stops short of both', () => {
  // iPhone 16 in landscape: 852 points wide, a 59-point safe-area inset each
  // side, the HUD's edges 84 in from the left (the throttle) and 170 in from
  // the right (the buttons).
  const cx = 426, left = 59 + 84, right = 852 - 59 - 170;
  const at = numberPlaces(cx, left, right);
  assert.equal(cx - at.airspeed, at.altitude - cx, 'the same distance either side of the middle');
  assert.equal(at.altitude, right - 42, 'the altitude stays where the buttons let it, 155 points out');
  assert.ok(at.horizon < at.out && at.horizon > at.out - 30, `the horizon line ends a little short of the numbers (${at.horizon} of ${at.out})`);
  // A screen where the throttle is the tighter side: the airspeed decides.
  const tight = numberPlaces(300, 120, 560);
  assert.equal(tight.airspeed, 120 + 42, 'the airspeed never goes under the throttle');
  assert.equal(300 - tight.airspeed, tight.altitude - 300);
});

test('the bank scale reads the Boeing way, on the banked side', () => {
  assert.deepEqual(BANK_TICKS, [-90, -60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60, 90], '0, 10, 20, 30, 45, 60 and 90 each side');
  assert.deepEqual(BANK_TICKS.filter(longBankTick), [-90, -60, -45, -30, 0, 30, 45, 60, 90], 'long at 0, 30, 45, 60 and 90; short at 10 and 20');
  assert.equal(bankTickAngle(0, 0), 0, 'level: the zero tick under the pointer');
  // In a 30-degree right bank the horizon turns 30 degrees anticlockwise on
  // the glass, and so does the arc: the right-hand 30 tick comes under the
  // pointer, which stays straight up with the jet.
  assert.equal(bankTickAngle(30, -30), 0);
  assert.equal(bankTickAngle(0, -30), -30, 'the zero tick has gone 30 degrees to the left');
  assert.equal(bankTickAngle(-45, 45), 0, 'a 45-degree left bank: the left-hand 45 tick under the pointer');
});

// ---- the bank scale as it is drawn, through the chase camera, with the view dragged about (issue #55) ----
// The HUD draws on a made-up canvas that keeps every line it strokes; the camera is the game's own chase camera
// (src/render/camera.js) and the view's directions are put on the glass as src/flight.js does.
async function bankScale() {
  const THREE = await three();
  const { createHud } = await import('../src/hud.js');
  const { createChaseCamera } = await import('../src/render/camera.js');
  const { attitude, toPicture } = await import('../src/render/frames.js');
  globalThis.window ??= { devicePixelRatio: 1 };
  const D = Math.PI / 180, { w: W, h: H } = IPHONE;
  let paths = [], path = [];
  const ctx = new Proxy({
    beginPath() { path = []; }, moveTo(x, y) { path.push([x, y]); }, lineTo(x, y) { path.push([x, y]); },
    closePath() { path.closed = true; }, stroke() { paths.push(path); },
  }, { get: (t, k) => (k in t ? t[k] : () => {}), set: () => true });
  const hud = createHud({ clientWidth: W, clientHeight: H, width: 0, height: 0, getContext: () => ctx }, () => ({ left: 0, right: W, top: 0, bottom: H }));
  const chase = createChaseCamera(20000);
  chase.camera.aspect = W / H;
  chase.camera.updateProjectionMatrix();
  const v = new THREE.Vector3();
  const project = (ned) => {
    const [x, y, z] = toPicture(ned), from = chase.camera.position;
    v.set(from.x + x * 10000, from.y + y * 10000, from.z + z * 10000).project(chase.camera);
    return { x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H, visible: v.z < 1 };
  };
  const glass = (from, to) => Math.atan2(to.x - from.x, -(to.y - from.y)) / D;   // clockwise from screen-up
  /**
   * One frame: the jet at a heading, pitch and bank; the view dragged `yaw` and `look` (degrees, left and up);
   * the camera still trailing by `trail` (degrees of heading, pitch and bank it has yet to catch up); `parked`
   * on the ground, where the camera is held clear of it. Returns null when the scale is not drawn or falls
   * wholly off the screen (the nose beside the view), else the
   * pointer's and the zero tick's angles on the glass, the bank read under the pointer, and, for comparison,
   * the horizon's and the jet's own up's angles on the glass as the camera sees them.
   */
  return ({ heading = 90, pitch = 0, roll = 0, yaw = 0, look = 0, trail = [0, 0, 0], parked = false }) => {
    const height = parked ? 3 : 1000;
    chase.reset();
    chase.update(new THREE.Vector3(0, height, 0), new THREE.Quaternion(...attitude((heading + trail[0]) * D, (pitch + trail[1]) * D, (roll + trail[2]) * D)), 0, 0, 0, { yaw, pitch: look });
    chase.update(new THREE.Vector3(0, height, 0), new THREE.Quaternion(...attitude(heading * D, pitch * D, roll * D)), 0, 0, 0, { yaw, pitch: look });
    chase.camera.updateMatrixWorld();
    const f = roll * D, t = pitch * D, h = heading * D;
    const nose = [Math.cos(t) * Math.cos(h), Math.cos(t) * Math.sin(h), -Math.sin(t)];
    const up = [-(Math.cos(f) * Math.sin(t) * Math.cos(h) + Math.sin(f) * Math.sin(h)), -(Math.cos(f) * Math.sin(t) * Math.sin(h) - Math.sin(f) * Math.cos(h)), -Math.cos(f) * Math.cos(t)];
    paths = [];
    hud.draw({ airspeed: '0', altitude: '0', heading, pitch, roll, g: 1, alpha: 0, mach: 0, vsi: 0, power: 0, velocity: nose, nose, up },
      project, { looking: yaw !== 0 || look !== 0, yaw, pitch: look, focal: FOCAL });
    const n = project(nose);
    const radius0 = Math.min(140, H / 2 - 8 - 60) + 12;
    if (!n.visible || n.x < -radius0 || n.x > W + radius0 || n.y < -radius0 || n.y > H + radius0) return null;   // not drawn, or nowhere a tick could show
    const radius = Math.min(140, H / 2 - 8 - 60), onArc = (p, out = 0) => Math.abs(Math.hypot(p[0] - n.x, p[1] - n.y) - radius - out) < 1e-6;
    const ticks = paths.filter((p) => p.length === 2 && !p.closed && onArc(p[0]) && (onArc(p[1], 6) || onArc(p[1], 12)));
    const pointer = paths.find((p) => p.length === 3 && p.closed && onArc(p[0]));
    if (!ticks.length) return null;
    assert.equal(ticks.length, 2 * BANK_TICKS.length, 'every tick drawn, outline and green');
    const at = (p) => glass(n, { x: p[0], y: p[1] });
    const zero = at(ticks[2 * BANK_TICKS.indexOf(0)][0]), pointed = at(pointer[0]);
    const wrap = (a) => ((a % 360) + 540) % 360 - 180;
    const lift = project(nose.map((x, k) => x + 0.05 * up[k]));
    const e = 0.03, side = [nose[0] - e * Math.sin(h), nose[1] + e * Math.cos(h), nose[2]], right = project(side);
    return { pointer: pointed, zero, read: wrap(pointed - zero), horizon: Math.atan2(right.y - n.y, right.x - n.x) / D, up: glass(n, lift) };
  };
}

test('the bank pointer reads the jet\'s true bank on the arc, however the view is dragged or trails (issue #55)', async () => {
  const { YAW_MAX, PITCH_MAX } = await import('../src/input/look.js');
  const frame = await bankScale();
  const wrap = (a) => ((a % 360) + 540) % 360 - 180;
  let drawn = 0, worst = { off: 0 };
  for (const pitch of [0, 10]) {
    for (const roll of [0, 10, -10, 30, -30, 45, -45, 60, -60]) {
      for (const trail of [[0, 0, 0], [5, -3, -15], [-5, 3, 15]]) {
        for (let yaw = -YAW_MAX; yaw <= YAW_MAX; yaw += 10) {
          for (let look = -PITCH_MAX; look <= PITCH_MAX; look += 10) {
            for (const parked of roll === 0 && pitch === 0 ? [false, true] : [false]) {
              const x = frame({ pitch, roll, yaw, look, trail, parked });
              if (!x) continue;
              drawn++;
              const off = Math.abs(wrap(x.read - roll));
              if (off > worst.off) worst = { off, pitch, roll, yaw, look, trail, read: x.read };
            }
          }
        }
      }
    }
  }
  assert.ok(drawn > 1000, `the scale was drawn in ${drawn} of the views tried`);
  assert.ok(worst.off < 1, `the pointer reads within 1 degree of the bank wherever the scale is drawn: worst ${worst.off.toFixed(3)} (${JSON.stringify(worst)})`);
  // Parked wings level, the view dragged well to the side and up (before the fix it read 13 degrees of bank here):
  // the pointer on the 0 tick.
  const parked = frame({ parked: true, yaw: -40, look: 20 });
  assert.ok(Math.abs(parked.read) < 1, `parked, dragged 40 degrees right and 20 up: ${parked.read.toFixed(2)} degrees from the 0 tick`);
  console.log(`  the scale drawn in ${drawn} views; the pointer at worst ${worst.off.toFixed(4)} degrees off the bank`);
});

test('seen from straight behind, the bank scale sits where it always did: the arc with the horizon, the pointer with the jet', async () => {
  const frame = await bankScale();
  const wrap = (a) => ((a % 360) + 540) % 360 - 180;
  for (const pitch of [0, 10]) {
    for (const roll of [0, 10, -10, 30, -30, 45, -45, 60, -60]) {
      for (const parked of roll === 0 && pitch === 0 ? [false, true] : [false]) {
        const x = frame({ pitch, roll, parked });
        // As before the fix: the zero tick square to the horizon through the nose, the pointer along the jet's own up.
        assert.ok(Math.abs(wrap(x.zero - x.horizon)) < 0.1, `pitch ${pitch}, bank ${roll}: the arc ${x.zero.toFixed(3)}, the horizon ${x.horizon.toFixed(3)}`);
        assert.ok(Math.abs(wrap(x.pointer - x.up)) < 0.1, `pitch ${pitch}, bank ${roll}: the pointer ${x.pointer.toFixed(3)}, the jet's up ${x.up.toFixed(3)}`);
      }
    }
  }
});

test('the steerpoint: which way to turn, and how far', () => {
  assert.equal(relativeBearing(80, 100), 20);
  assert.equal(relativeBearing(350, 10), 20, 'across north');
  assert.equal(relativeBearing(10, 350), -20);
  assert.deepEqual(cueDirection({ visible: false }, { x: 0, y: 0 }, -90), { x: -1, y: 0 }, 'behind and to the left: the tail points left');
  const up = cueDirection({ visible: true, x: 100, y: 0 }, { x: 100, y: 100 }, 0);
  assert.ok(Math.abs(up.y + 1) < 1e-9, 'in view: the tail points at it');
  assert.equal(steerText(12.44, 'HNL'), '12.4 > HNL');
});

// Milestone 4, pull request 7 (docs/milestones/4.md): the HNL VORTAC as the HUD's steerpoint, read from JSBSim's
// state with the F-4C parked on the numbers of 8R over Hawaii, where every flight starts. The sum: 0.87 nm, 084.1 true.
test('the steerpoint parked on 8R reads "0.9 > HNL" and bears 084 true within 2 degrees', async () => {
  const at = runwayStart(homeEnd(index).way, homeEnd(index).from), source = hawaii();
  await source.near(at.north, at.east);
  const flight = Flight.start(await moduleWith(F4C, 'weh'), F4C, { at, terrain: source });
  const steer = instrumentReader(flight.stateNames, F4C.standingFt, steerpointOf(index))(flight.state).steer;
  console.log(`  parked on 8R: "${steerText(steer.range, steer.name)}", ${steer.range.toFixed(3)} nm, bearing ${steer.bearing.toFixed(2)} true`);
  assert.equal(steerText(steer.range, steer.name), '0.9 > HNL');
  assert.ok(Math.abs(steer.bearing - 84) <= 2, `bears 084 within 2 degrees (${steer.bearing.toFixed(2)})`);
  assert.ok(Math.abs(Math.hypot(...steer.dir) - 1) < 1e-9 && steer.dir[2] > 0 === (flight.value('position/h-sl-ft') > 10), 'the way to it is a unit direction, down to the station below the jet');
  flight.dispose();
});

test('the VSI reads feet per minute to the nearest 50, signed, with a true minus sign and "0" near level', () => {
  assert.equal(vsiText(750), '+750');
  assert.equal(vsiText(-1200), '−1200');
  assert.equal(vsiText(-1200)[0], '\u2212', 'a true minus sign, not a hyphen');
  assert.equal(vsiText(0), '0');
  assert.equal(vsiText(24), '0');
  assert.equal(vsiText(-24), '0');
  assert.equal(vsiText(-0.001), '0', 'never "-0"');
  assert.equal(vsiText(26), '+50');
  assert.equal(vsiText(-26), '−50');
  assert.equal(vsiText(774), '+750');
  assert.equal(vsiText(776), '+800');
  assert.equal(vsiText(-12345), '−12350');
});

test('in a bank, the tape follows where the swung view really looks', async () => {
  const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.05, `${what}: ${a.toFixed(2)}, expected ${b.toFixed(2)}`);
  near(viewHeading(0, 0, 0), 0, 'not swung');
  near(viewHeading(0, 0, -15), 15, 'wings level, swung 15 degrees right: 15 degrees of heading');
  near(viewHeading(0, 0, 40, -20), -40, 'wings level, swung left and down: 40 left');
  near(viewHeading(0, 90, -30), 0, 'in a 90-degree right bank, swinging right looks down, not round');
  // Against three.js's own rotations, as the chase camera turns the view:
  // the jet's attitude, then the swing about its own axes (src/render/camera.js).
  const THREE = await import('../vendor/three/build/three.module.js');
  const D = Math.PI / 180;
  for (const [pitch, roll, yaw, look] of [[0, 60, -15, 0], [10, -45, 30, 10], [-20, 120, -60, -25], [35, 30, 90, 0]]) {
    const jet = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch * D, 0, -roll * D, 'YXZ'));   // heading north: three's axes, x east, y up, -z north
    const swing = new THREE.Quaternion().setFromEuler(new THREE.Euler(look * D, yaw * D, 0, 'YXZ'));
    const ahead = new THREE.Vector3(0, 0, -1).applyQuaternion(jet.multiply(swing));
    near(viewHeading(pitch, roll, yaw, look), Math.atan2(ahead.x, -ahead.z) / D, `pitch ${pitch}, bank ${roll}, swung ${yaw}/${look}`);
  }
});

test('the pause screen has the HUD and debug overlay switches, kept as fsg.hud and fsg.dev', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const pause = page.slice(page.indexOf('id="screen-pause"'), page.indexOf('id="screen-crashed"'));
  assert.ok(pause.includes('id="hud-switch"') && pause.includes('id="dev-switch"'), 'both switches are on the pause screen');
  assert.ok(main.includes("'fsg.hud'") && main.includes("'fsg.dev'"), 'the choices are kept under fsg. keys');
});

// ---- the readings, from JSBSim's states ----
const data = (file) => readFileSync(new URL(`../jsbsim/jsbsim-data/${file}`, import.meta.url));
async function cessna() {
  const module = await loadVariant(VARIANTS[0]);
  for (const file of C172P.files) module.writeFile(`/data/${file}`, data(file));
  return module;
}
const read = instrumentReader(STATE.map(([name]) => name), C172P.standingFt);
const DEG = 180 / Math.PI;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
/** Flies for some seconds; `each(t)` before every step; the VSI's needle follows as it does on screen. */
function run(flight, seconds, each, vsi) {
  for (let k = 0; k < Math.round(seconds / DT); k++) {
    each?.(k * DT);
    assert.equal(flight.step(1), 0, 'JSBSim stepped');
    vsi?.toward(read(flight.state).climb, DT);
  }
}

test('parked on the runway it reads heading 080, 0 knots, R 0, VSI 0, and the bank pointer stands on the 0 tick', async () => {
  const flight = Flight.start(await cessna(), C172P);
  const r = read(flight.state), text = readouts(r.knots, r.feet, r.aboveGround);
  assert.equal(headingText(magnetic(r.heading)), '080', '090 true reads 080 magnetic');
  assert.equal(text.airspeed, '0');
  assert.equal(text.radar, 'R 0', `the wheels are on the ground (${r.aboveGround.toFixed(2)} ft)`);
  assert.equal(vsiText(r.climb), '0');
  assert.ok(Math.abs(bankTickAngle(0, -r.roll)) < 1, `the 0 tick is under the pointer (${r.roll.toFixed(2)} deg of bank)`);
  assert.deepEqual(r.velocity, r.nose, 'standing still, the flight path marker is on the nose');
  assert.ok(r.up[2] < -0.99, 'its own up is straight up');
  flight.dispose();
});

test('trimmed at 100 knots and 2,000 ft it reads 100, 2,000, 1.0 g, JSBSim\'s angle of attack, the flight path on the horizon, VSI 0', async () => {
  const flight = Flight.start(await cessna(), C172P, { airborne: { heightFt: 2000, knots: 100 } });
  const r = read(flight.state), text = readouts(r.knots, r.feet, r.aboveGround);
  assert.ok(Math.abs(Number(text.airspeed) - 100) <= 1, `${text.airspeed} kt`);
  assert.ok(Math.abs(Number(text.altitude.replace(',', '')) - 2000) <= 10, `${text.altitude} ft`);
  assert.ok(Math.abs(r.g - 1) < 0.05, `${r.g.toFixed(3)} g`);
  assert.ok(Math.abs(r.alpha - flight.get('aero/alpha-deg')) < 0.1, `angle of attack ${r.alpha.toFixed(2)}, JSBSim's ${flight.get('aero/alpha-deg').toFixed(2)}`);
  const path = Math.asin(-r.velocity[2]) * DEG;
  assert.ok(Math.abs(path) < 0.2, `the flight path marker is ${path.toFixed(2)} deg off the horizon`);
  assert.ok(Math.abs(r.pitch - r.alpha) < 0.2 && r.nose[2] < 0 === r.pitch > 0, 'level, the nose is off the flight path by the angle of attack');
  assert.equal(vsiText(r.climb), '0');
  console.log(`  trimmed: ${r.knots.toFixed(1)} kt, ${text.altitude} ft (wheels at ${r.feet.toFixed(0)}), ${r.g.toFixed(3)} g, alpha ${r.alpha.toFixed(2)}, path ${path.toFixed(2)} deg`);
  flight.dispose();
});

test('in a steady climb and a steady descent the VSI is within 50 ft/min of JSBSim\'s own climb rate', async () => {
  // Flown by holding a pitch attitude, wings level: 8 degrees up at full power, 4 down at idle. (Held by speed
  // instead, this Cessna's climb rate wanders for minutes, and a wandering rate is not a steady climb.)
  for (const [what, throttle, pitchDeg] of [['climb', 1, 8], ['descent', 0, -4]]) {
    const flight = Flight.start(await cessna(), C172P, { airborne: { heightFt: 3000, knots: 80 } });
    const vsi = createVsi();
    vsi.set(read(flight.state).climb);
    const hold = () => flight.fly({ throttle, roll: clamp(-2 * flight.value('attitude/phi-rad') - 0.5 * flight.value('velocities/p-rad_sec'), -1, 1),
      pitch: clamp(flight.trimmed.pitch + 3 * (pitchDeg / DEG - flight.value('attitude/theta-rad')) - 0.5 * flight.value('velocities/q-rad_sec'), -1, 1) });
    run(flight, 38, hold, vsi);
    const before = flight.get('velocities/h-dot-fps') * 60;
    run(flight, 2, hold, vsi);
    assert.ok(Math.abs(flight.get('velocities/h-dot-fps') * 60 - before) < 20, `steady: ${before.toFixed(0)} ft/min two seconds ago`);
    const own = flight.get('velocities/h-dot-fps') * 60;
    assert.ok(what === 'climb' ? own > 300 : own < -300, `a ${what}: ${own.toFixed(0)} ft/min`);
    assert.ok(Math.abs(vsi.value - own) < 50, `${what}: the VSI ${vsi.value.toFixed(0)}, JSBSim ${own.toFixed(0)} ft/min`);
    console.log(`  ${what}: VSI ${vsiText(vsi.value)} (${vsi.value.toFixed(0)}), JSBSim's own ${own.toFixed(0)} ft/min at ${flight.value('velocities/vc-kts').toFixed(0)} kt`);
    flight.dispose();
  }
});

test('the VSI has no lag to speak of: a 1,000 ft/min change is about 370 short at half a second and true by two', () => {
  const vsi = createVsi();
  vsi.set(0);
  assert.equal(vsi.value, 0);
  for (let k = 0; k < Math.round(VSI_SECONDS / DT); k++) vsi.toward(1000, DT);
  const left = 1000 - vsi.value;
  assert.ok(left > 330 && left < 410, `half a second after a 1,000 ft/min change, ${Math.round(left)} ft/min is still to come (about 370)`);
  for (let k = 0; k < Math.round(1.5 / DT); k++) vsi.toward(1000, DT);
  assert.ok(Math.abs(1000 - vsi.value) < 25, `two seconds on it reads true (${vsi.value.toFixed(0)})`);
  vsi.set(-600);
  assert.equal(vsi.value, -600, 'a new flight reads its climb rate at once');
  // The same whatever the frame rate: thirty frames a second, as in Low Power Mode.
  const slow = createVsi();
  for (let k = 0; k < 15; k++) slow.toward(1000, 1 / 30);
  assert.ok(Math.abs((1000 - slow.value) - left) < 5, 'and at 30 frames a second it moves the same');
});

test('banked 30 degrees right, the pointer stands on the right-hand 30 tick', async () => {
  const flight = Flight.start(await cessna(), C172P, { airborne: { heightFt: 3000, knots: 100 } });
  const want = 30 / DEG;
  run(flight, 15, () => flight.fly({ roll: clamp(flight.trimmed.roll - 3 * (flight.value('attitude/phi-rad') - want) - 0.5 * flight.value('velocities/p-rad_sec'), -1, 1) }));
  const r = read(flight.state);
  assert.ok(Math.abs(r.roll - flight.value('attitude/phi-rad') * DEG) < 1e-9 && r.roll > 0, 'a right bank is a positive roll');
  assert.ok(Math.abs(bankTickAngle(30, -r.roll)) < 1, `the right-hand 30 tick is ${bankTickAngle(30, -r.roll).toFixed(2)} deg from the pointer (bank ${r.roll.toFixed(2)})`);
  assert.ok(Math.abs(bankTickAngle(-30, -r.roll)) > 55, 'and the left-hand one is far from it');
  // Its own up leans toward the right wing: to the right of where it is heading.
  const h = r.heading / DEG, right = [-Math.sin(h), Math.cos(h), 0];
  assert.ok(r.up[0] * right[0] + r.up[1] * right[1] > 0.4, 'its own up leans to the right');
  flight.dispose();
});
