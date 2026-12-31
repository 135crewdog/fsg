#!/usr/bin/env python3
"""Made the stand-in P-51D Mustang, models/p51d.glb from version 0.0.52 to 0.0.84, from FlightGear's P-51D.

Kept as the record of how it was made, and because models/convert-f35a.py uses parts of it. Since version 0.0.85 models/p51d.glb is
the owner's own model (milestone 9, pull request 5): do not run this, it would write over his.

New in FSG, milestone 5 (docs/milestones/5.md, pull request 6), after models/convert-c172p.py (milestone 2), whose
AC3D reader and glTF writer it uses. The owner's exception to "models are never built by Claude Code": a borrowed
model, converted by a script that is kept here.

The model is FlightGear's P-51D (https://github.com/zaretto/p51d): its exterior by Hal Van Engel (2010 to 2014), after
Jim Wilson's first (2003), with Jon Berndt and onox (p51d-jsbsim-set.xml's authors); licence GPL version 2, at the
commit named below. This script fetches its exterior model (AC3D), its
canopy and propeller, its "Delivery Day" paint and its animation files, checks each against the fingerprint on
record, and writes one binary glTF to docs/models.md:

  - only the outside: no cockpit, pilot, guns' fire or stores, and nothing that sits inside the fuselage;
  - the canopy as solid glass, as the Cessna's windows are (there is no cockpit behind it);
  - each part thinned by quadric edge collapse (Garland and Heckbert, 1997), with meshoptimizer's simplifier,
    from its npm package, fetched at the version below and checked against its fingerprint like the model;
  - the Delivery Day paint (the owner, 9 December 2026: bare metal, an olive anti-glare panel, stars and bars)
    on four sheets of 1,024 pixels: FlightGear's livery has six, and two of them are folded in (below);
  - turned to the handoff's axes (nose -Z, right wing +X, up +Y), its origin at the centre of gravity FlightGear
    flies it about, level as FlightGear draws it;
  - the gear drawn at its length with the airplane's weight on it: each leg pushed in, along FlightGear's own
    line for it, by as much as JSBSim presses aircraft/p51d/p51d.xml's wheel in when it stands;
  - the five motions the handoff asks of it (gear, flaps, elevator, aileron, rudder), each one second long with
    a key for every frame at 24 frames a second, about FlightGear's own hinge lines: the gear and its doors by
    FlightGear's own tables, the surfaces to the travel the game flies them to (aircraft/p51d/p51d.xml);
  - a `propeller` that the app turns, holding `propeller_blades` and `propeller_disc`;
  - the tyres as `wheel_tail`, `wheel_left` and `wheel_right`.

Two sheets folded in: FlightGear paints the right wing and its fittings (wheel wells, exhausts, lights) on two
sheets of one layout, and the livery's right wing ("DDwing1") is the fittings' sheet with the wing's markings
added: every part that wears either wears DDwing1 here. The blades' sheet ("DDspinner") has a corner the blades
and spinner do not use, and the disc's picture ("DDspinner2") is in that corner: here they are one sheet. The
spinner is part of the airframe, so it stays solid when the blades blur. The canopy's frame is painted one plain
colour per part, the average of FlightGear's frame sheet under it.

Run it from anywhere:  python3 models/convert-p51d.py
It needs Python 3 with Pillow, Node.js (for the simplifier) and the network (or --cache, a folder holding the
files). Run again it makes the same file byte for byte, on the same Pillow; tests/model.test.js checks the result.
"""
import argparse, hashlib, importlib.util, io, json, math, os, re, struct, subprocess, sys, tarfile, tempfile, urllib.request
import xml.etree.ElementTree as ET

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location('convert_c172p', os.path.join(HERE, 'convert-c172p.py'))
c172p = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(c172p)
read_ac, triangles_of, Glb = c172p.read_ac, c172p.triangles_of, c172p.Glb
sub, dot, unit, from_ac, from_fg = c172p.sub, c172p.dot, c172p.unit, c172p.from_ac, c172p.from_fg

COMMIT = 'bf94556c1be8941e21e6828b980737bb143efd5e'
BASE = f'https://raw.githubusercontent.com/zaretto/p51d/{COMMIT}/'
# What is fetched, and the SHA-256 each must have.
SOURCES = {
    'COPYING': '8177f97513213526df2cf6184d8ff986c675afb514d4e68a404010521b880643',
    'p51d-jsbsim.xml': '33026bbbe0e65459b2ccb68b764b81911f0ec030fdfa36664b8eeb325299201c',
    'Models/P-51D-25NA.ac': '6916728244227f7596188643c4acd630dfcb6e9d669f9db22a28388f274d8109',
    'Models/P-51D-25-NA.xml': '1929190cb96d1f5fc1682689f8ff9eb0e910521b7ce6b067a9f40d7a50d46364',
    'Models/prop.ac': '1a6711f9cc76ebb0c5c46c07e1885349c7cb9c1e1835209509d37ef2dcf92b92',
    'Models/propDisk.ac': '3e3abdbb377c8d71e18a0b94ed9fc3bd9bd9d8bb2761d7055da8e1412b93d11b',
    'Models/Cockpit/canopy.ac': '4088d662e59e0592ab4e33da2ac1c5923fdd1086d4de820ce0f2f2f2c7a11f0b',
    'Models/Cockpit/enclosure.xml': '07f187b35749f247c93e792837d6cff01c6b760681a9985866fd0b324b836a44',
    'Models/Liveries/DD.xml': '76f2063372d9ac37197d113c2877886a10d55e126f36422d75eeff5e15a16cbb',
    'Models/Liveries/DDfuselage.png': 'b8155121bb6683cb2d35ba96410d98187eaf856dc10c00f6b284aec7151ab657',
    'Models/Liveries/DDwing1.png': 'd6efd3b86e1c73012d20d9c7bd46a15985ceb93353972548dd5d2babe0e5abaf',
    'Models/Liveries/DDwing2.png': '08e6a6064930a9b53c4a1848cb7e6de69224afb38f0f7e1d89ce371fc87a598d',
    'Models/Liveries/DDspinner.png': 'fe765725266f1b8c3719ef7ddd38c94db7f51ced690fb0d4ce7ce7d83c6958b7',
    'Models/Liveries/DDspinner2.png': 'e3da77751bb20bc5266975c90e773b6ef84527d54ca620066e0ab71b1b231b14',
    'Models/Liveries/DDenclosure.png': '40b1bd8c66175488656e9232eff173023a0e5d2da6f99433b418bd84c9ee3263',
}
# The simplifier: meshoptimizer by Arseny Kapoulkine (MIT), https://github.com/zeux/meshoptimizer, its npm package.
MESHOPT = ('https://registry.npmjs.org/meshoptimizer/-/meshoptimizer-1.3.0.tgz',
           '6c3e8d653702333ce392cfa377065a9e38531285b74721d7ceffea53e025252b')

# ---- Where the airplane is. FlightGear's model is in its JSBSim file's structural frame (x aft, y right, z up),
# in metres, its origin the file's VRP. Its centre of gravity, as FlightGear loads it by default (p51d-jsbsim.xml):
# 7,125 lb empty at (98, 0, -9) in, the pilot's 180 lb at (98, 0, 15) and 396 lb of fuel in each wing tank at
# (106, +-80, -9.675). Each number is looked for in the fetched file.
LOAD = [(7125, (98, 0, -9)), (180, (98, 0, 15)), (396, (106, -80, -9.675)), (396, (106, 80, -9.675))]
LOAD_QUOTED = ['<emptywt unit="LBS"> 7125 </emptywt>', '<x> 98 </x>', '<z> -9 </z>', '<weight unit="LBS"> 180 </weight>', '<z> 15 </z>',
               '<x> 106 </x>', '<y> -80 </y>', '<y> 80 </y>', '<z> -9.675 </z>', '<contents unit="LBS"> 396 </contents>']
IN, FT = 0.0254, 0.3048
CG_IN = tuple(sum(w * p[k] for w, p in LOAD) / sum(w for w, _ in LOAD) for k in range(3))

# ---- How far JSBSim presses each wheel's leg in when aircraft/p51d/p51d.xml stands (gear/unit[n]/compression-ft,
# read back from a parked flight; tests/model.test.js reads them back again and holds the model to them). The
# gear is drawn pushed in by that much. Tailwheel, left main, right main.
COMPRESSION_FT = (0.4262, 0.3736, 0.3736)

# ---- What is kept: the outside, by FlightGear's object names. The rest is the cockpit and what is inside.
KEEP = {
    'Models/P-51D-25NA.ac': None,   # everything but DROP
    'Models/prop.ac': {'propBlade1', 'propBlade2', 'propBlade3', 'propBlade4', 'spinner'},
    'Models/propDisk.ac': {'PropellerDisk'},
    'Models/Cockpit/canopy.ac': {'canopy', 'windshield', 'windshieldLeft', 'windshieldRight', 'exteriorWindshieldBow', 'canopyLowerSkin'},
}
DROP = {'fugelageInside', 'instrumentShroud', 'panel', 'windshieldFrame', 'amorGlassLowerFrame', 'frontCanopySeal',
        'canopyreleaseCableCover', 'baffleAsssyFusSta176and27slash32', 'hydraulicLine1Left', 'hydraulicLine1Right',
        'HydraulicLine2Left', 'HydraulicLine2Right', 'GearDoorHydralicBodyLeft', 'GearDoorHydralicBodyRight',
        'GearDoorHydralicArmLeft', 'GearDoorHydralicArmRight', 'mainGearRetractStrutLeft', 'mainGearRetractStrutRight',
        'mainGearRetractPistonLeft', 'mainGearRetractPistonRight'}
# The paint: each of FlightGear's sheets, and the livery's sheet that is drawn in its place.
SHEETS = {'fus-texture.png': 'fuselage', 'wing-texture.png': 'wing2', 'invariant-texture.png': 'wing1',
          'p51d-jw-01.png': 'propeller', '..\\..\\Models\\propDiskSpinner.png': 'propeller', 'enclosure.png': 'enclosure',
          'glass.png': 'glass'}
LIVERY = {'fuselage': 'DDfuselage.png', 'wing1': 'DDwing1.png', 'wing2': 'DDwing2.png'}
GLASS = (0.10, 0.13, 0.17)       # the canopy, solid: there is no cockpit behind it
DISC_CORNER = (480, 0, 1024, 528)   # pixels of the propeller sheet (left, top, right, bottom) that hold the disc's picture

# ---- The parts, by FlightGear's object names. Everything not named is the airframe.
PARTS = {
    'flap_left': ['flapsLeft'], 'flap_right': ['flapsRight'],
    'elevator': ['elevator', 'elevatorTrimTabLeft', 'elevatorTrimTabRight', 'elevatorTrimTabRodleft', 'elevatorTrimTabRodRight'],
    'aileron_left': ['aileronLeft', 'aileronTrimTabLeft', 'aileronTrimTabLinkageLeft'],
    'aileron_right': ['aileronRight', 'aileronTrimTabRight', 'aileronTrimTabLinkageRight'],
    'rudder': ['rudder', 'tailLightfixture', 'tailLight', 'rudderTrimTab', 'rudderTrimLinkageFairing', 'rudderTrimTabRod'],
    'propeller_blades': ['propBlade1', 'propBlade2', 'propBlade3', 'propBlade4'], 'propeller_disc': ['PropellerDisk'],
}
# The tyres, by FlightGear's names: each moves with its leg, a node of its own.
WHEELS = {'tailWheel': 'wheel_tail', 'mainWheelLeft': 'wheel_left', 'mainWheelRight': 'wheel_right'}
# The surfaces' travel, as aircraft/p51d/p51d.xml flies them (simple/elevator-up-deg and -down-deg, simple/aileron-deg,
# simple/rudder-deg; the flaps' 47 degrees, the handbook's and FlightGear's). Their hinge lines are FlightGear's.
ELEVATOR_UP, ELEVATOR_DOWN, AILERON, RUDDER, FLAPS = 25, 10, 15, 30, 47
# The propeller: its hub, where the spin axis meets the blades' plane (FlightGear's "center of mass spinner").
HUB = (-0.40511, 0.0, -0.06897)
SPIN = ((-0.2125359, -0.0004501, -0.0631098), (-0.828942, 0.00081717, -0.0816373))   # FlightGear's spin axis, Models/prop.xml

# How far a part may be thinned: the most a surface may move, metres, and how much its paint and shading count.
ERROR_M = 0.004
WEIGHTS = [0.05, 0.05, 0.05, 2.0, 2.0]   # normal x, y, z; u, v
KEYS = 25                                # a key for every frame at 24 frames a second


def fetch(cache):
    out = {}
    for name, want in [*SOURCES.items(), ('meshoptimizer.tgz', MESHOPT[1])]:
        path = os.path.join(cache, name.replace('/', '_'))
        if not os.path.exists(path):
            print(f'fetching {name}')
            with urllib.request.urlopen(MESHOPT[0] if name == 'meshoptimizer.tgz' else BASE + name) as response:
                data = response.read()
            with open(path, 'wb') as f:
                f.write(data)
        data = open(path, 'rb').read()
        got = hashlib.sha256(data).hexdigest()
        if want is None:
            print(f"    '{name}': '{got}',")
        elif got != want:
            sys.exit(f'{name}: SHA-256 {got}, expected {want}')
        out[name] = data
    return out


# ---- FlightGear's animations ----
def number(text):
    """A number as FlightGear reads one: its leading digits (a few of the P-51D's have stray letters after them)."""
    return float(re.match(r'\s*[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?', text).group(0))


def animations(xml):
    """FlightGear's rotate and translate animations, in the order of the file: {objects, kind, property, table or
    factor, p1, p2} with the axis's two points in FlightGear's axes, metres."""
    out = []
    for a in ET.fromstring(xml).iter('animation'):
        kind = (a.findtext('type') or '').strip()
        if kind not in ('rotate', 'translate'):
            continue
        prop = a.find('property')
        prop = (prop.text or prop.get('alias', '')).strip() if prop is not None else ''
        axis = a.find('axis')
        if axis.find('x1-m') is not None:
            p1 = tuple(number(axis.findtext(k)) for k in ('x1-m', 'y1-m', 'z1-m'))
            p2 = tuple(number(axis.findtext(k)) for k in ('x2-m', 'y2-m', 'z2-m'))
        else:
            d = tuple(number(axis.findtext(k) or '0') for k in ('x', 'y', 'z'))
            centre = a.find('center')
            p1 = tuple(number(centre.findtext(k)) for k in ('x-m', 'y-m', 'z-m')) if centre is not None else (0.0, 0.0, 0.0)
            p2 = tuple(p1[k] + d[k] for k in range(3))
        table = a.find('interpolation')
        # FlightGear reads only the table's own entries, each its own `ind` and `dep`.
        table = [(number(e.findtext('ind')), number(e.findtext('dep'))) for e in table.findall('entry')] if table is not None else None
        factor = number(a.findtext('factor')) if a.find('factor') is not None else 1.0
        out.append({'objects': [o.text.strip() for o in a.findall('object-name')], 'kind': kind, 'property': prop,
                    'table': table, 'factor': factor, 'p1': p1, 'p2': p2})
    return out


def hidden(xml):
    """FlightGear's select animations on the gear's position: {object: the position at or below which it is not drawn}.
    It hides the main legs, their links and the main wheels with the gear up, where its tables leave them poking out."""
    out = {}
    for a in ET.fromstring(xml).iter('animation'):
        test = a.find('condition/greater-than')
        if (a.findtext('type') or '').strip() == 'select' and test is not None and gear_property((test.findtext('property') or '').strip()):
            for o in a.findall('object-name'):
                out[o.text.strip()] = number(test.findtext('value'))
    return out


def lookup(table, x):
    if x <= table[0][0]:
        return table[0][1]
    for (x0, y0), (x1, y1) in zip(table, table[1:]):
        if x <= x1:
            return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
    return table[-1][1]


# ---- rigid transforms in the handoff's axes: (quaternion [x, y, z, w], translation) ----
def qmul(a, b):
    ax, ay, az, aw = a
    bx, by, bz, bw = b
    return [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx,
            aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz]
def qrot(q, v):
    x, y, z, w = q
    t = (2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0]))
    return (v[0] + w * t[0] + y * t[2] - z * t[1], v[1] + w * t[1] + z * t[0] - x * t[2], v[2] + w * t[2] + x * t[1] - y * t[0])
IDENTITY = ([0.0, 0.0, 0.0, 1.0], (0.0, 0.0, 0.0))
def then(first, second):   # `first`, then `second`
    (q1, d1), (q2, d2) = first, second
    r = qrot(q2, d1)
    return qmul(q2, q1), (r[0] + d2[0], r[1] + d2[1], r[2] + d2[2])
def about(p1, p2, degrees):   # a turn about the line through two points, by the right-hand rule along p1 to p2 (FlightGear's)
    axis = unit(sub(p2, p1))
    q = c172p.quaternion(axis, degrees)
    r = qrot(q, p1)
    return q, (p1[0] - r[0], p1[1] - r[1], p1[2] - r[2])
def along(p1, p2, metres):
    axis = unit(sub(p2, p1))
    return [0.0, 0.0, 0.0, 1.0], (axis[0] * metres, axis[1] * metres, axis[2] * metres)
def apply(t, p):
    q, d = t
    r = qrot(q, p)
    return (r[0] + d[0], r[1] + d[1], r[2] + d[2])


def gear_property(prop):
    """Which of the gear's two clocks an animation runs on, as a function of the gear's position (0 up, 1 down)."""
    if re.fullmatch(r'gear/gear\[\d\]/position-norm', prop):
        return lambda g: g
    if prop == 'sim/multiplay/generic/float[0]':
        # The main wheels' inner doors (FlightGear's Nasal/gear-doors.nas, engine running): opening over the first
        # third of the gear's travel, open over the second, closing over the last.
        return lambda g: g * 3 if g < 1 / 3 else (1.0 if g < 2 / 3 else (1 - g) * 3)
    return None


def simplify(groups, cache, files):
    """Thins every group's mesh by quadric edge collapse (meshoptimizer's simplifyWithAttributes), keeping its
    paint and shading. groups: [(positions, attributes, indices)]; returns the new indices of each."""
    folder = os.path.join(cache, 'meshoptimizer')
    if not os.path.exists(os.path.join(folder, 'package', 'meshopt_simplifier.js')):
        with tarfile.open(fileobj=io.BytesIO(files['meshoptimizer.tgz'])) as tar:
            tar.extractall(folder, filter='data')
    blob = bytearray(struct.pack('<I', len(groups)))
    for positions, attributes, indices in groups:
        blob += struct.pack('<II', len(positions), len(indices))
        blob += struct.pack(f'<{3 * len(positions)}f', *[x for p in positions for x in p])
        blob += struct.pack(f'<{5 * len(attributes)}f', *[x for a in attributes for x in a])
        blob += struct.pack(f'<{len(indices)}I', *indices)
    script = """
import { MeshoptSimplifier as S } from %s;
import { readFileSync, writeFileSync } from 'node:fs';
await S.ready;
const [input, output, error, ...weights] = process.argv.slice(2);
const data = readFileSync(input), view = new DataView(data.buffer, data.byteOffset, data.byteLength);
let at = 0;
const u32 = () => { const v = view.getUint32(at, true); at += 4; return v; };
const floats = (n) => { const a = new Float32Array(data.buffer.slice(data.byteOffset + at, data.byteOffset + at + 4 * n)); at += 4 * n; return a; };
const out = [];
for (let groups = u32(), g = 0; g < groups; g++) {
  const nv = u32(), ni = u32(), positions = floats(3 * nv), attributes = floats(5 * nv);
  const indices = new Uint32Array(data.buffer.slice(data.byteOffset + at, data.byteOffset + at + 4 * ni)); at += 4 * ni;
  const [kept] = S.simplifyWithAttributes(indices, positions, 3, attributes, 5, weights.map(Number), null, 0, Number(error), ['ErrorAbsolute']);
  out.push(Uint32Array.of(kept.length), kept);
}
writeFileSync(output, Buffer.concat(out.map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength))));
""" % json.dumps('file://' + os.path.join(folder, 'package', 'meshopt_simplifier.js'))
    with tempfile.TemporaryDirectory() as work:
        paths = [os.path.join(work, name) for name in ('simplify.mjs', 'in.bin', 'out.bin')]
        open(paths[0], 'w').write(script)
        open(paths[1], 'wb').write(blob)
        subprocess.run(['node', paths[0], paths[1], paths[2], repr(ERROR_M), *map(repr, WEIGHTS)], check=True)
        data = open(paths[2], 'rb').read()
    out, at = [], 0
    for _ in groups:
        (n,) = struct.unpack_from('<I', data, at)
        out.append(list(struct.unpack_from(f'<{n}I', data, at + 4)))
        at += 4 + 4 * n
    return out


def main():
    args = argparse.ArgumentParser()
    args.add_argument('--cache', default=os.path.join(tempfile.gettempdir(), 'fsg-p51d-' + COMMIT[:8]))
    args.add_argument('--out', default=os.path.join(HERE, 'p51d.glb'))
    args = args.parse_args()
    os.makedirs(args.cache, exist_ok=True)
    files = fetch(args.cache)
    if None in SOURCES.values() or MESHOPT[1] is None:
        sys.exit('put those fingerprints into SOURCES and MESHOPT')
    fdm = files['p51d-jsbsim.xml'].decode()
    for quoted in LOAD_QUOTED:
        if quoted not in fdm:
            sys.exit(f'{quoted} is no longer in FlightGear\'s p51d-jsbsim.xml: its load has changed')
    cg = from_fg(tuple(x * IN for x in CG_IN))
    print(f'centre of gravity: ({CG_IN[0]:.2f}, {CG_IN[1]:.2f}, {CG_IN[2]:.2f}) in, FlightGear\'s frame')

    anims = animations(files['Models/P-51D-25-NA.xml'].decode('utf-8', 'replace')) + animations(files['Models/Cockpit/enclosure.xml'].decode())
    unseen = hidden(files['Models/P-51D-25-NA.xml'].decode('utf-8', 'replace'))

    # ---- the objects kept, in the handoff's axes ----
    objects = []
    for source, keep in KEEP.items():
        materials, found = read_ac(files[source].decode('latin-1'))
        for o in found:
            if not o['surfs'] or (keep is None and o['name'] in DROP) or (keep is not None and o['name'] not in keep):
                continue
            o['materials'], o['source'] = materials, source
            objects.append(o)
    names = [o['name'] for o in objects]
    for want in [*{n for s in KEEP.values() if s for n in s}, *(n for p in PARTS.values() for n in p), *WHEELS]:
        if want not in names:
            sys.exit(f'not found in the model: {want}')

    # ---- the gear at its loaded length: each leg pushed up FlightGear's line for it until its tyre has risen by
    # the leg's compression, and its scissors folded by FlightGear's own share of the push ----
    legs = {'gear/gear[2]/compression-norm': 0, 'gear/gear[0]/compression-norm': 1, 'gear/gear[1]/compression-norm': 2}
    pushed = {}
    for a in anims:
        if a['property'] not in legs or a['kind'] != 'translate':
            continue
        p1, p2 = from_fg(a['p1']), from_fg(a['p2'])
        axis = unit(sub(p2, p1))
        metres = COMPRESSION_FT[legs[a['property']]] * FT / abs(axis[1])
        step = along(p1, p2, -metres if axis[1] < 0 else metres)
        for name in a['objects']:
            pushed[name] = then(pushed.get(name, IDENTITY), step)
        for b in anims:   # FlightGear turns each scissor `factor` degrees for as much compression as moves the leg `factor` metres
            if b['property'] == a['property'] and b['kind'] == 'rotate':
                for name in b['objects']:
                    pushed[name] = then(pushed.get(name, IDENTITY), about(from_fg(b['p1']), from_fg(b['p2']), b['factor'] * metres / abs(a['factor'])))
    for o in objects:
        if o['name'] in pushed:
            o['verts'] = [to_ac(apply(pushed[o['name']], from_ac(v))) for v in o['verts']]

    # ---- the paint ----
    def sheet(name):
        image = Image.open(io.BytesIO(files['Models/Liveries/' + name]))
        return image
    enclosure = sheet('DDenclosure.png').convert('RGB').resize((256, 256), Image.BILINEAR)
    def average(o):   # the frame sheet's colour under a canopy part
        px = enclosure.load()
        total, n = [0, 0, 0], 0
        for flags, _, refs in o['surfs']:
            for _, u, v in refs:
                c = px[min(255, max(0, int(u % 1 * 256))), min(255, max(0, int((1 - v % 1) * 256)))]
                total = [t + x for t, x in zip(total, c)]
                n += 1
        return tuple(round(t / n / 255, 3) for t in total)

    part_of = {name: part for part, ns in PARTS.items() for name in ns}
    gear_objects = {name for a in anims if gear_property(a['property']) for name in a['objects']}
    kept = {}   # part -> [(material key, corners)]
    for o in objects:
        part = part_of.get(o['name'], 'gear:' + o['name'] if o['name'] in gear_objects else 'airframe')
        if o['texture'] not in SHEETS and o['texture']:
            sys.exit(f'{o["name"]}: unexpected texture {o["texture"]}')
        what = SHEETS.get(o['texture'])
        for material, two_sided, corners in triangles_of(o):
            if what == 'glass' or 'glas' in o['materials'][material]['name'].lower():
                key = ('glass', False)
            elif what == 'enclosure':
                key = (average(o), two_sided)
            elif what:
                key = (what, two_sided or part == 'propeller_disc')
            else:
                key = (o['materials'][material]['rgb'], two_sided)
            corners = [(sub(p, cg), n, uv) for p, n, uv in corners]
            kept.setdefault(part, []).append((key, o['name'], corners))

    # ---- thinning: each object's triangles of one paint, one mesh at a time ----
    groups, order = [], []
    for part in kept:
        by = {}
        for key, name, corners in kept[part]:
            by.setdefault((name, key), []).append(corners)
        for (name, key), tris in sorted(by.items(), key=lambda item: (item[0][0], str(item[0][1]))):
            seen, positions, attributes, indices = {}, [], [], []
            for corners in tris:
                for p, n, uv in corners:
                    corner = struct.pack('<8f', *p, *n, *uv)
                    if corner not in seen:
                        seen[corner] = len(positions)
                        positions.append(p); attributes.append((*n, *uv))
                    indices.append(seen[corner])
            groups.append((positions, attributes, indices))
            order.append((part, key))
    before = sum(len(g[2]) // 3 for g in groups)
    thinned = simplify(groups, args.cache, files)
    meshes = {}   # part -> key -> [(positions, attributes, indices)]
    for (part, key), (positions, attributes, _), indices in zip(order, groups, thinned):
        meshes.setdefault(part, {}).setdefault(key, []).append((positions, attributes, indices))
    after = sum(len(i) // 3 for i in thinned)
    print(f'thinned from {before:,} triangles to {after:,}')

    # ---- the file ----
    glb = Glb()
    j = glb.json
    j['asset'].update(generator='FSG models/convert-p51d.py', copyright='Hal Van Engel, Jim Wilson, Jon Berndt, onox and the FlightGear contributors; GPL-2.0')
    j['nodes'].append({'name': 'p51d', 'children': []})
    material_index, texture_index = {}, {}

    def texture(name):
        if name not in texture_index:
            if name == 'propeller':
                image = sheet('DDspinner.png').convert('RGBA')
                disc = sheet('DDspinner2.png').convert('RGBA')
                image.paste(disc.crop(DISC_CORNER), DISC_CORNER[:2])
                buffer = io.BytesIO()
                image.save(buffer, 'PNG', optimize=True)
                data, mime = buffer.getvalue(), 'image/png'   # its see-through disc needs its alpha
            else:
                image = sheet(LIVERY[name]).convert('RGB')
                if max(image.size) > 1024:
                    image = image.resize((1024, 1024), Image.LANCZOS)
                buffer = io.BytesIO()
                image.save(buffer, 'JPEG', quality=85)
                data, mime = buffer.getvalue(), 'image/jpeg'
            j['images'].append({'name': name, 'mimeType': mime, 'bufferView': glb.view(data)})
            j['textures'].append({'sampler': 0, 'source': len(j['images']) - 1})
            texture_index[name] = len(j['textures']) - 1
        return texture_index[name]

    def material(key):
        if key not in material_index:
            what, two_sided = key
            m = {'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': 0.6}}
            if what == 'glass':
                m['name'] = 'glass'
                m['pbrMetallicRoughness'].update(baseColorFactor=[*GLASS, 1], roughnessFactor=0.2)
            elif isinstance(what, str):
                m['name'] = what
                m['pbrMetallicRoughness']['baseColorTexture'] = {'index': texture(what)}
                if two_sided and what == 'propeller':
                    m['name'] = 'propeller_disc'
                    m['alphaMode'] = 'BLEND'
            else:
                m['name'] = 'plain_%02x%02x%02x' % tuple(round(c * 255) for c in what)
                m['pbrMetallicRoughness']['baseColorFactor'] = [*what, 1]
            if two_sided:
                m['doubleSided'] = True
                m['name'] += '_2'
            j['materials'].append(m)
            material_index[key] = len(j['materials']) - 1
        return material_index[key]

    def mesh(part, origin, turned=None):
        """A part's mesh, laid out about `origin`, and in a node turned by `turned` (a quaternion) if it is."""
        back = [-turned[0], -turned[1], -turned[2], turned[3]] if turned else None
        primitives = []
        for key in sorted(meshes[part], key=str):
            positions, normals, uvs, indices, at = [], [], [], [], {}
            for ps, attrs, idx in meshes[part][key]:
                for i in idx:
                    if (id(ps), i) not in at:
                        at[(id(ps), i)] = len(positions)
                        p, n = sub(ps[i], origin), attrs[i][:3]
                        positions.append(qrot(back, p) if back else p); normals.append(qrot(back, n) if back else n); uvs.append(attrs[i][3:])
                    indices.append(at[(id(ps), i)])
            if not indices:
                continue
            attributes = {'POSITION': glb.accessor(positions, 'VEC3', target=34962, bounds=True), 'NORMAL': glb.accessor(normals, 'VEC3', target=34962)}
            if isinstance(key[0], str) and key[0] != 'glass':
                attributes['TEXCOORD_0'] = glb.accessor(uvs, 'VEC2', target=34962)
            primitives.append({'attributes': attributes, 'material': material(key),
                               'indices': glb.accessor(indices, 'SCALAR', 'H' if len(positions) < 65536 else 'I', target=34963)})
        j['meshes'].append({'name': part, 'primitives': primitives})
        return len(j['meshes']) - 1

    def node(name, part=None, origin=(0.0, 0.0, 0.0), parent=0, about_=None, turned=None, rotation=None):
        n = {'name': name}
        if part:
            n['mesh'] = mesh(part, about_ if about_ is not None else origin, turned)
        if any(origin):
            n['translation'] = list(origin)
        if rotation:
            n['rotation'] = rotation
        j['nodes'].append(n)
        j['nodes'][parent].setdefault('children', []).append(len(j['nodes']) - 1)
        return len(j['nodes']) - 1

    node('airframe', 'airframe')

    # ---- the motions: each part a node whose own origin is on its first hinge; at each key, where FlightGear's
    # tables put it ----
    times = glb.accessor([k / (KEYS - 1) for k in range(KEYS)], 'SCALAR')
    j['accessors'][times].update(min=[0.0], max=[1.0])
    def moving(name, part, stack, origin, below=None):
        """A node turned and moved by `stack` (functions of the motion's time, innermost first), and not drawn (shrunk
        to nothing on its hinge) at times at or below `below`."""
        index = node(name, part, origin)
        rotations, translations, scales = [], [], []
        for k in range(KEYS):
            scales.append([0.0] * 3 if below is not None and k / (KEYS - 1) <= below else [1.0] * 3)
            t = IDENTITY
            for step in stack:
                t = then(t, step(k / (KEYS - 1)))
            q, _ = t
            rotations.append(q)
            translations.append(apply(t, origin))
        return index, rotations, translations, scales if below is not None else None
    def motion(name, entries):
        channels, samplers = [], []
        for index, rotations, translations, scales in entries:
            samplers.append({'input': times, 'output': glb.accessor(rotations, 'VEC4'), 'interpolation': 'LINEAR'})
            channels.append({'sampler': len(samplers) - 1, 'target': {'node': index, 'path': 'rotation'}})
            samplers.append({'input': times, 'output': glb.accessor(translations, 'VEC3'), 'interpolation': 'LINEAR'})
            channels.append({'sampler': len(samplers) - 1, 'target': {'node': index, 'path': 'translation'}})
            if scales:
                samplers.append({'input': times, 'output': glb.accessor(scales, 'VEC3'), 'interpolation': 'LINEAR'})
                channels.append({'sampler': len(samplers) - 1, 'target': {'node': index, 'path': 'scale'}})
        j['animations'].append({'name': name, 'channels': channels, 'samplers': samplers})

    def stack_of(objects_):
        """FlightGear's gear animations of these objects, innermost first, each a function of the gear's position."""
        steps = []
        for a in anims:
            clock = gear_property(a['property'])
            if not clock or not set(objects_) & set(a['objects']):
                continue
            if not set(objects_) <= set(a['objects']):
                sys.exit(f'{objects_}: not all moved by one animation')
            p1, p2 = sub(from_fg(a['p1']), cg), sub(from_fg(a['p2']), cg)   # moved by the centre of gravity, as the meshes are
            value = (lambda a, clock: lambda g: lookup(a['table'], clock(g)) if a['table'] else a['factor'] * clock(g))(a, clock)
            if a['kind'] == 'rotate':
                steps.append((lambda p1, p2, value: lambda g: about(p1, p2, value(g)))(p1, p2, value))
            else:
                steps.append((lambda p1, p2, value: lambda g: along(p1, p2, value(g)))(p1, p2, value))
        return steps, sub(from_fg(next(a for a in anims if gear_property(a['property']) and set(objects_) <= set(a['objects']))['p1']), cg)

    # The gear: the objects FlightGear moves alike are one node.
    gear_parts = {}
    for part in kept:
        if part.startswith('gear:'):
            name = part[5:]
            signature = json.dumps([WHEELS.get(name), unseen.get(name), *(anims.index(a) for a in anims if gear_property(a['property']) and name in a['objects'])])
            gear_parts.setdefault(signature, []).append(name)
    entries = []
    for signature, objects_ in sorted(gear_parts.items(), key=lambda item: item[1]):
        merged, joined = 'gear:' + '+'.join(objects_), {}
        for o in objects_:
            for key, lists in meshes.pop('gear:' + o).items():
                joined.setdefault(key, []).extend(lists)
        meshes[merged] = joined
        name = WHEELS.get(objects_[0]) or gear_name(objects_)
        steps, hinge = stack_of(objects_)
        entries.append(moving(name, merged, steps, hinge, unseen.get(objects_[0])))
    motion('gear', entries)
    print('gear:', ', '.join(j['nodes'][e[0]]['name'] for e in entries))

    def hinged(name, part, p1, p2, degrees):
        """A surface: turned about its hinge line by `degrees` of the motion's time (trailing edge up, or right, positive)."""
        p1, p2 = sub(from_fg(p1), cg), sub(from_fg(p2), cg)
        points = [sub(p, p1) for _, lists in meshes[part].items() for ps, _, idx in lists for p in (ps[i] for i in idx)]
        edge = max(points, key=lambda p: p[2])
        moved = apply(about((0, 0, 0), sub(p2, p1), 5), edge)
        sign = (1 if moved[0] > edge[0] else -1) if name == 'rudder' else (1 if moved[1] > edge[1] else -1)
        return moving(name, part, [lambda g: about(p1, p2, sign * degrees(g))], p1)
    def ends(at0, at1):   # from at0 at 0 s through nothing at 0.5 s to at1 at 1 s
        return lambda g: at0 * (1 - 2 * g) if g < 0.5 else at1 * (2 * g - 1)

    def axis_of(objects_, kinds=('rotate',)):
        a = next(a for a in anims if set(objects_) <= set(a['objects']) and a['kind'] in kinds and not gear_property(a['property']) and 'trim' not in a['property'] and 'compression' not in a['property'])
        return a['p1'], a['p2']
    motion('flaps', [hinged(part, part, *axis_of(PARTS[part][:1]), lambda g: -FLAPS * g) for part in ('flap_left', 'flap_right')])
    motion('elevator', [hinged('elevator', 'elevator', *axis_of(['elevator']), ends(-ELEVATOR_DOWN, ELEVATOR_UP))])
    motion('aileron', [hinged('aileron_left', 'aileron_left', *axis_of(['aileronLeft']), ends(AILERON, -AILERON)),
                       hinged('aileron_right', 'aileron_right', *axis_of(['aileronRight']), ends(-AILERON, AILERON))])
    motion('rudder', [hinged('rudder', 'rudder', *axis_of(['rudder']), ends(-RUDDER, RUDDER))])

    # The propeller: a node on the hub whose own Z axis lies along FlightGear's spin axis, pointing aft (it is
    # tilted 1.7 degrees from the body's), as the app turns it.
    hub = sub(from_fg(HUB), cg)
    spin = unit(sub(from_fg(SPIN[0]), from_fg(SPIN[1])))
    q = c172p.quaternion(unit(c172p.cross((0, 0, 1), spin)), math.degrees(math.acos(spin[2])))
    propeller = node('propeller', origin=hub, rotation=q)
    node('propeller_blades', 'propeller_blades', parent=propeller, about_=hub, turned=q)
    node('propeller_disc', 'propeller_disc', parent=propeller, about_=hub, turned=q)

    total = glb.write(args.out)
    count = sum(len(i) // 3 for part in meshes.values() for lists in part.values() for _, _, i in lists)
    print(f'{args.out}: {total:,} bytes, {count:,} triangles, {len(j["materials"])} materials, {len(j["images"])} textures')


def to_ac(h):   # the handoff's axes back to AC3D's
    return (h[2], h[1], -h[0])


def gear_name(objects_):
    """A name for a node of gear parts, from FlightGear's names of them."""
    first = objects_[0]
    side = 'left' if first.endswith('Left') or first.endswith('left') else ('right' if first.endswith('Right') else '')
    if first.startswith('tailWheelDoor'):
        return f'door_tail_{side}'
    if first.startswith('tailWheel'):
        return 'leg_tail'
    if first.startswith('outerDoor'):
        return f'door_outer_{side}'
    if first.startswith('innerGearDoor'):
        return f'door_inner_{side}'
    if first.startswith('landingLight'):
        return 'landing_light'
    if 'Link' in first or 'EyeBolt' in first:
        return f'links_{side}'
    return f'leg_{side}'


if __name__ == '__main__':
    main()
