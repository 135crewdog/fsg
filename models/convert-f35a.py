#!/usr/bin/env python3
"""Made the stand-in F-35A Lightning II, models/f35a.glb from version 0.0.69 to 0.0.85, from Yi Tsung Lee's "Low poly 1:1 USAF F35A".

Kept as the record of how it was made. Since version 0.0.86 models/f35a.glb is the owner's own model (milestone 9, pull request 6):
do not run this, it would write over his.

New in FSG, milestone 8 (docs/milestones/8.md, pull request 2), after models/convert-c172p.py (milestone 2) and
models/convert-p51d.py (milestone 5), whose glTF writer and turns it uses. The owner's exception to "models are never
built by Claude Code": a borrowed model, converted by a script that is kept here.

The model is Yi Tsung Lee's (https://sketchfab.com/WTigerTw), made for Cities: Skylines:
https://sketchfab.com/3d-models/low-poly-11-usaf-f35a-dc727cb5c1404f26b3a29a7e2d50bb2b, licence CC BY 4.0. Sketchfab
gives a download only to someone signed in, so this script does not fetch it: the owner downloaded the GLB on 23
December 2026, and the script is given that file and checks it against the fingerprint on record. It has three meshes
and no motions: the airframe with its gear down, all one mesh; the weapons with their bays and the bays' doors, open;
and the canopy's glass. The script writes one binary glTF to docs/models.md:

  - no weapons: of that mesh only the outsides of the bays' four doors are kept, swung shut, as part of
    the airframe;
  - the airframe's one mesh taken apart into its pieces. The author built it of separate pieces, so nearly all come
    free as they are: faces that share no corner. Two kinds were lying against the body: the doors' outer skins, found
    by the inner skins they lie against, and the two tails, which come off along the ring of edges at their root (each
    side of the ring is then closed with a flat cap). No face is cut;
  - turned to the handoff's axes (nose -Z, right wing +X, up +Y), at the size it was made (its span and length are
    each within 1% of the real airplane's), its origin a quarter of the way back on the wing's mean chord, measured
    from the model, and at the height of the engine's exit;
  - the five motions the handoff asks of it (gear, flaps, elevator, aileron, rudder), each one second long with a key
    for every frame at 24 frames a second. The author swung the doors open from the belly, so each is swung back by
    the angle that lays its corners on the opening they came from;
  - the tyres as `wheel_nose`, `wheel_left` and `wheel_right`;
  - the author's paint, made lighter (the owner, 23 December 2026, on side-by-side pictures: "lighter grey half sheen").
    The author's grey is nearly black (43, 45, 41 of 255 on bare skin) and mostly metal, and under the game's light it
    was drawn black. The skin's and the bay doors' pictures are made lighter all over by one factor for each colour,
    which puts the bare skin at 112, 117, 122 (about the real jet's grey, FS 36170, as far as a chart on a screen
    gives it: an approximation), and keeps the author's panel lines and markings; and the two are 0.43 metal with a
    roughness of 0.55, where the author's were 0.66 and 0.5. The canopy is as it was. The bay doors take the skin's
    sheen;
  - the nozzle, burnt metal (the owner, 25 December 2026, after flying 0.0.70: "Nozzle too bright"; he chose it from four
    on side-by-side pictures, the mid titanium grey). The author painted his nozzle copper, with a red-brown inside.
    It is on the skin's picture, so the step above made it lighter with the skin: the petals white and pink, most of
    them on a screen's last number with his shading gone, and the inside orange, the brightest thing on the airplane
    from behind. So the nozzle's place on the picture is painted again from the AUTHOR's pixels: each one's light,
    over his petals' mean light, times a grey, 95, 92, 90. His petals, lines, rivets and shading stay, his colour goes,
    and the inside stays as dark beside the petals as he had it. And the nozzle's 140 triangles leave the skin's
    primitive for one of their own, with a fourth material, `nozzle`, the skin's picture at 0.2 metal and 0.8 rough:
    burnt metal is matte, and in the game's light a dark metal is drawn as the blue sky it mirrors, nearly black.

Run it from anywhere:  python3 models/convert-f35a.py --source low_poly_11_usaf_f35a.glb
It needs Python 3 with Pillow (which the two scripts it borrows from import) and the download. Run again it makes the
same file byte for byte; tests/model.test.js checks the result.

The paint is the script's last two steps, the skin and then the nozzle, on the file it has built with the author's
paint, whose fingerprint is on record below (it is models/f35a.glb as milestone 8's pull request 2 committed it,
commit 91c1b5e on its branch, 2180af3 on main). So the paint alone can be done again without the download:
  git show 2180af3:models/f35a.glb > built.glb;  python3 models/convert-f35a.py --built built.glb
Both ways check the fingerprint first and then do the same steps, so both make the same file.
"""
import argparse, collections, hashlib, importlib.util, json, math, os, struct, sys

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location('convert_p51d', os.path.join(HERE, 'convert-p51d.py'))
p51d = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(p51d)
Glb, sub, cross, dot, unit = p51d.c172p.Glb, p51d.sub, p51d.c172p.cross, p51d.dot, p51d.unit
about, apply, qmul = p51d.about, p51d.apply, p51d.qmul

SOURCE = '6b1c5f998375f9344d536b39ba19241cca7a08ff63fe2bb28b02249a8aac2e56'   # the download's SHA-256
AUTHOR = 'Yi Tsung Lee (https://sketchfab.com/WTigerTw)'
LICENCE = 'CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)'
BUILT = '2620ff3b6d09a5e4517ca981c58f8849906e9b1205c270f9b12076dca573d27f'    # this script's build with the author's paint, SHA-256

# ---- The paint (the owner, 23 December 2026). The author's bare skin, the grey it becomes, each of 255 as a screen
# has them; and how much of a metal the skin and the bay doors are, and how rough.
BARE, GREY = (43, 45, 41), (112, 117, 122)
PAINTED = ('skin', 'bay_doors')
METAL, ROUGH = 0.43, 0.55

# ---- The nozzle (the owner, 25 December 2026). Its place on the skin's picture (1,024 pixels square, x right, y down)
# is in two boxes: the petals' fan with the lip and its teeth, and above it the inside wall's arc and the disc at the
# nozzle's front end. The boxes cannot be painted whole: the author laid other parts (the left tail, the left aileron)
# over the bare skin in them, 4 pixels from the nozzle at the nearest. So the nozzle is every pixel in the boxes that is
# not bare skin, and every pixel within NEAR of one: all that the nozzle's triangles reach, and nothing any other
# triangle reaches (checked by drawing every triangle onto the picture; one pixel further and it would).
NOZZLE = ((748, 288, 1024, 412), (856, 122, 1024, 290))
NEAR = 3
PETALS = 0.1253                      # the author's petals' light, their mean: a grey of 99 of 255 (a screen's curve taken as 2.2)
LIGHT = (0.2126, 0.7152, 0.0722)     # how much of a pixel's light each colour is (Rec. 709)
BURNT = (95, 92, 90)                 # the grey his petals' mean becomes: titanium, heat-darkened
BURNT_METAL, BURNT_ROUGH = 0.2, 0.8  # matte. More of a metal is drawn blue-black: 0.9 metal put a grey of 60 on screen as 42, 43, 55

# ---- The surfaces' travel, degrees. No public source gives the F-35's. These are estimates: the tails' up, the
# ailerons' and the rudders' are near the F-16's (JSBSim's own f16, after NASA TP-1538), the rest is ours. Pull request 3
# flies them; if its file (aircraft/f35a/f35a.xml) needs others, they change here and the script is run again.
TAIL_UP, TAIL_DOWN = 25, 15       # the all-moving tails: back stick, forward stick
AILERON, RUDDER = 20, 30          # the flaperons as ailerons, each way; the rudders, each way
FLAPERON, LEADING = 20, 25        # with the flaps down: the flaperons' droop, and the leading-edge flaps
KEYS = 25                         # a key for every frame at 24 frames a second

# ---- The pieces. Points are in the handoff's axes, metres, from the author's own origin (on the ground under the
# airplane's middle); the origin moves at the end. A piece is found by the two far corners of the box it fills, the
# right-hand one of a pair; the left-hand one is its mirror image.
PIECES = {   # the airframe's mesh
    'wheel_nose': ((-0.09, -0.02, -3.84), (0.09, 0.47, -3.35)),
    'leg_nose': ((-0.29, 0.18, -3.74), (0.13, 1.64, -3.44)),
    'light_nose': ((-0.12, 1.01, -3.86), (0.12, 1.30, -3.69)),
    'link_lower': ((-0.02, 0.50, -3.52), (0.02, 0.69, -3.19)),
    'link_upper': ((-0.02, 0.64, -3.62), (0.02, 1.07, -3.18)),
    'wheel_right': ((1.87, -0.02, 2.09), (2.07, 0.80, 2.90)),
    'leg_right': ((1.62, 0.35, 2.39), (1.87, 2.09, 2.60)),
    'brace_right': ((1.50, 0.91, 2.32), (1.75, 2.11, 2.40)),
    'door_nose_right': ((0.34, 0.97, -5.73), (0.58, 1.67, -3.23)),     # a door's inner skin; its outer lies against it
    'door_main_right': ((2.11, 1.30, 1.78), (2.32, 2.12, 3.23)),
    'aileron_right': ((1.60, 1.89, 3.40), (5.03, 2.37, 4.81)),
    'leflap_right': ((2.16, 2.19, 0.09), (5.38, 2.36, 2.70)),
    'rudder_right': ((1.33, 2.34, 5.50), (2.52, 4.71, 7.45)),
}
BAY_DOORS = {   # the weapons' mesh: the two doors of the right-hand bay
    'bay_in_right': ((0.10, 0.55, -1.51), (0.40, 1.17, 2.72)),
    'bay_out_right': ((1.25, 0.71, -1.54), (1.50, 1.49, 2.71)),
}
FOUND = 0.02      # m: how near a box's corners must be to those above
WELD = 1e-4       # m: corners closer than this are one
AGAINST = 0.045   # m: a door's outer skin lies this close to its inner
TAIL_PAST = 3.0   # m: a tail is the faces that reach further out than this, behind the wing's trailing edge

# ---- The doors: each one's hinge, two points on it, and corners of it as drawn, open, with where each lies shut: the
# corners of the opening it was swung out of.
SHUT = {
    'door_nose_right': (((0.363, 1.378, -3.616), (0.390, 1.674, -5.516)),
                        [((0.564, 1.538, -5.621), (0.266, 1.487, -5.632)), ((0.604, 1.479, -5.681), (0.207, 1.445, -5.690)),
                         ((0.588, 1.359, -5.612), (0.096, 1.428, -5.607)), ((0.587, 1.277, -5.726), (0.000, 1.429, -5.709))]),
    'door_main_right': (((2.136, 2.120, 2.268), (2.130, 2.111, 2.846)),
                        [((2.343, 1.301, 2.013), (1.435, 1.648, 2.014)), ((2.315, 1.862, 1.784), (1.951, 1.868, 1.783)),
                         ((2.276, 1.439, 1.934), (1.542, 1.758, 1.935)), ((2.287, 1.833, 3.228), (1.927, 1.871, 3.227)),
                         ((2.292, 1.302, 2.894), (1.427, 1.688, 2.895)), ((2.310, 1.315, 2.714), (1.443, 1.677, 2.715))]),
    'bay_in_right': (((0.242, 1.166, -0.672), (0.263, 1.162, 1.390)),
                     [((0.203, 0.977, -1.513), (0.428, 1.186, -1.515)), ((0.155, 0.762, -1.360), (0.649, 1.173, -1.364)),
                      ((0.211, 1.034, -1.442), (0.371, 1.183, -1.444)), ((0.395, 0.547, 2.714), (0.860, 1.356, 2.714)),
                      ((0.393, 0.633, 2.652), (0.777, 1.341, 2.653)), ((0.380, 0.714, 2.714), (0.702, 1.313, 2.715))]),
    'bay_out_right': (((1.287, 1.375, -0.666), (1.353, 1.462, 1.390)),
                      [((1.338, 0.865, -1.537), (0.809, 1.177, -1.531)), ((1.326, 0.707, -1.368), (0.649, 1.173, -1.364)),
                       ((1.414, 1.117, -1.385), (1.068, 1.157, -1.373)), ((1.464, 0.964, 2.709), (0.860, 1.356, 2.714)),
                       ((1.475, 1.064, 2.643), (0.962, 1.359, 2.649)), ((1.476, 1.193, 2.706), (1.088, 1.385, 2.712))]),
}
SHUTS_WITHIN = 0.03   # m: how near every corner must come to its place

# ---- The legs. The nose leg swings straight forward into its bay. A main leg swings forward, inward and turns about
# its own length so that its wheel lies in the thickest of the shoulder: the angles that leave its tyre, leg and brace
# the most room inside the skin, found by trying them all (8 in). The doors open over the first quarter of the gear's
# second, the legs come down over the rest. The nose leg's scissor links fold flat against it as it goes up.
NOSE_PIVOT, NOSE_SWING = (0.0, 1.72, -3.60), 90
MAIN_PIVOT, MAIN_SWING, MAIN_IN, MAIN_TURN = (1.711, 2.10, 2.496), 85, 24, 60
LINK_UPPER, LINK_LOWER = ((0.0, 1.053, -3.604), 41), ((0.0, 0.519, -3.517), -26)   # each link's own pin, and how far it folds
DOORS_OPEN = 0.25

# ---- The surfaces' hinge lines, right-hand side: along the middle of the edge each turns about.
HINGES = {
    'aileron_right': ((2.105, 2.244, 4.103), (5.0325, 2.230, 3.400)),   # its front edge
    'leflap_right': ((2.160, 2.285, 0.6675), (5.379, 2.2285, 2.697)),   # its rear edge
    'rudder_right': ((1.3995, 2.376, 5.502), (2.476, 4.6925, 7.100)),   # its front edge
    'tail_right': ((1.60, 2.225, 6.30), (3.62, 2.225, 6.30)),           # straight across, a third of the way back on its mean chord: an estimate
}
# ---- The wing, to put the origin by: its leading and trailing edges, and its tip, carried straight in to the centreline.
LEADING_EDGE, TRAILING_EDGE, TIP = ((2.156, 0.0885), (5.379, 2.293)), ((2.077, 4.721), (5.0215, 4.006)), 5.379
EXIT_HEIGHT = 2.168               # the middle of the engine's exit
PLAIN = (600 / 1024, 960 / 1024)  # a spot of the airframe's picture that is bare paint, for the caps


def read(path):
    """The download's three meshes: each a list of (corner, normal, uv) and its triangles, in the handoff's axes, and its pictures."""
    data = open(path, 'rb').read()
    if hashlib.sha256(data).hexdigest() != SOURCE:
        sys.exit(f'{path} is not the download on record (SHA-256 {SOURCE})')
    size = struct.unpack_from('<I', data, 12)[0]
    j, body = json.loads(data[20:20 + size]), data[28 + size:]
    if j['asset']['extras']['license'] != LICENCE or j['asset']['extras']['author'] != AUTHOR:
        sys.exit('the download does not say it is Yi Tsung Lee\'s, CC BY 4.0')

    def accessor(index):
        a = j['accessors'][index]
        v, width = j['bufferViews'][a['bufferView']], {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
        code = {5126: 'f', 5125: 'I', 5123: 'H'}[a['componentType']]
        step, at = v.get('byteStride', width * struct.calcsize(code)), v.get('byteOffset', 0) + a.get('byteOffset', 0)
        return [struct.unpack_from(f'<{width}{code}', body, at + k * step) for k in range(a['count'])]

    def matrices(index, above):   # every mesh's own node, turned by the nodes over it (column by column, as glTF writes them)
        n = j['nodes'][index]
        m = n.get('matrix', [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])
        world = [sum(above[k * 4 + r] * m[c * 4 + k] for k in range(4)) for c in range(4) for r in range(4)]
        if 'mesh' in n:
            yield n['mesh'], world
        for child in n.get('children', []):
            yield from matrices(child, world)

    out = {}
    identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
    for index, m in (pair for root in j['scenes'][0]['nodes'] for pair in matrices(root, identity)):
        # The author's nose is along +Z, up +Y: half a turn about +Y is the handoff.
        turn = lambda p, w: tuple(s * sum(m[c * 4 + r] * p[c] for c in range(3)) + s * w * m[12 + r] for r, s in ((0, -1), (1, 1), (2, -1)))
        p = j['meshes'][index]['primitives'][0]
        corners = list(zip((turn(x, 1) for x in accessor(p['attributes']['POSITION'])), (unit(turn(x, 0)) for x in accessor(p['attributes']['NORMAL'])),
                           accessor(p['attributes']['TEXCOORD_0'])))
        flat = [i for (i,) in accessor(p['indices'])]
        image = j['images'][j['textures'][j['materials'][p['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]
        v = j['bufferViews'][image['bufferView']]
        out[('weapons', 'airframe', 'canopy')[index]] = ([[corners[i] for i in flat[k:k + 3]] for k in range(0, len(flat), 3)],
                                                       body[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']],
                                                       j['materials'][p['material']])
    return out


def pieces_of(triangles):
    """The triangles in pieces: those that share a corner, however far round, are one piece."""
    parent = {}
    def top(x):
        while parent.setdefault(x, x) != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    key = lambda corner: tuple(round(v / WELD) for v in corner[0])
    for t in triangles:
        a, b, c = (top(key(corner)) for corner in t)
        parent[a] = top(b)
        parent[top(b)] = top(c)
    pieces = {}
    for t in triangles:
        pieces.setdefault(top(key(t[0])), []).append(t)
    return list(pieces.values())


def box(triangles):
    points = [corner[0] for t in triangles for corner in t]
    return [min(p[k] for p in points) for k in range(3)], [max(p[k] for p in points) for k in range(3)]


def mirror(p): return (-p[0], *p[1:])
def left(name): return name.replace('_right', '_left')


def find(pieces, wanted):
    """Takes the named pieces out of `pieces`: {name: triangles}, each right-hand one's mirror image with it."""
    out = {}
    for name, (low, high) in wanted.items():
        for side, a, b in ((name, low, high), (left(name), (-high[0], *low[1:]), (-low[0], *high[1:]))):
            if side in out:
                continue
            at = [k for k, piece in enumerate(pieces) if all(abs(x - y) < FOUND for got, want in zip(box(piece), (a, b)) for x, y in zip(got, want))]
            if len(at) != 1:
                sys.exit(f'{side}: {len(at)} pieces fill its box')
            out[side] = pieces.pop(at[0])
    return out


def swing(name):
    """How far a door swings, degrees about its hinge, from as drawn (open) to shut: the angle its corners say."""
    (p, q), corners = SHUT[name.replace('_left', '_right')]
    axis, sines, cosines = unit(sub(q, p)), 0, 0
    for was, shut in corners:
        a, b = (sub(v, tuple(x * dot(v, axis) for x in axis)) for v in (sub(was, p), sub(shut, p)))   # square to the hinge
        sines += dot(axis, cross(a, b))
        cosines += dot(a, b)
    degrees = math.degrees(math.atan2(sines, cosines))
    worst = max(math.dist(apply(about(p, q, degrees), was), shut) for was, shut in corners)
    if worst > SHUTS_WITHIN:
        sys.exit(f'{name}: shut, a corner is {worst * 100:.1f} cm from its place')
    return (mirror(p), mirror(q), -degrees, worst) if '_left' in name else (p, q, degrees, worst)


def moved(triangles, t):
    turned = lambda n: sub(apply(t, n), apply(t, (0.0, 0.0, 0.0)))
    return [[(apply(t, p), turned(n), uv) for p, n, uv in tri] for tri in triangles]


def cap(triangles):
    """Flat faces over the one open ring of these triangles (the tail's root), facing out of them; and the same ring's faces for the other side."""
    sides, at = collections.Counter(), {}
    key = lambda corner: tuple(round(v / WELD) for v in corner[0])
    for t in triangles:
        for a, b in ((0, 1), (1, 2), (2, 0)):
            sides[(key(t[a]), key(t[b]))] += 1
            at[key(t[a])] = t[a][0]
    following = {b: a for (a, b) in sides if (b, a) not in sides}   # against each open edge's own way round, so the cap faces out
    start = min(following)
    ring, k = [start], following[start]
    while k != start:
        ring.append(k)
        k = following[k]
    if len(ring) != len(following):
        sys.exit(f'the tail\'s root is not one ring: {len(ring)} of {len(following)} corners')
    points = [at[k] for k in ring]
    middle = tuple(sum(p[k] for p in points) / len(points) for k in range(3))
    faces, other = [], []
    for a, b in zip(points, points[1:] + points[:1]):
        n = cross(sub(a, middle), sub(b, middle))
        if dot(n, n) < 1e-14:
            continue
        n = unit(n)
        faces.append([(p, n, PLAIN) for p in (middle, a, b)])
        other.append([(p, tuple(-x for x in n), PLAIN) for p in (middle, b, a)])
    return faces, other


def lighter(built):
    """The file as built with the author's paint, its skin's and bay doors' pictures made lighter and less of a metal."""
    import io
    from PIL import Image
    j, held = opened(built)
    # Light adds up as light, not as a screen's numbers: each colour is scaled there (a screen's curve taken as 2.2).
    table = [round(255 * min(1.0, (v / 255) ** 2.2 * (grey / bare) ** 2.2) ** (1 / 2.2)) for bare, grey in zip(BARE, GREY) for v in range(256)]
    for material in j['materials']:
        if material['name'] not in PAINTED:
            continue
        view = j['images'][j['textures'][material['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]['bufferView']
        out = io.BytesIO()
        Image.open(io.BytesIO(held[view])).convert('RGB').point(table).save(out, 'PNG')
        held[view] = out.getvalue()
        material['pbrMetallicRoughness'].update(metallicFactor=METAL, roughnessFactor=ROUGH)
    return packed(j, held)


def burnt(built, painted):
    """`lighter`'s file with the nozzle burnt metal: painted from the author's own pixels, which `built` still has, and on a material of its own."""
    import io
    from PIL import Image, ImageFilter
    (was, old), (j, held) = opened(built), opened(painted)
    skin = next(k for k, m in enumerate(j['materials']) if m['name'] == 'skin')
    view = j['images'][j['textures'][j['materials'][skin]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]['bufferView']
    author, picture = (Image.open(io.BytesIO(data)).convert('RGB') for data in (old[view], held[view]))
    # The nozzle's place: what is not bare skin in the boxes, and what is NEAR it.
    place = Image.new('L', author.size, 0)
    seen, put, mark = author.load(), picture.load(), place.load()
    for x0, y0, x1, y1 in NOZZLE:
        for y in range(y0, y1):
            for x in range(x0, x1):
                if seen[x, y] != BARE:
                    mark[x, y] = 255
    place = place.filter(ImageFilter.MaxFilter(2 * NEAR + 1))
    # Each pixel of it: the author's light there over his petals' mean, times the grey. As light, as the skin's is. Only
    # his light is read, so his copper and red-brown go and his petals, lines and shading stay; the inside wall and the
    # disc come out at 0.43 and 0.24 of the grey, as dark beside the petals as he had them.
    mark = place.load()
    left, top, right, bottom = place.getbbox()
    for y in range(top, bottom):
        for x in range(left, right):
            if mark[x, y]:
                light = sum(w * (c / 255) ** 2.2 for w, c in zip(LIGHT, seen[x, y])) / PETALS
                put[x, y] = tuple(round(255 * min(1.0, (grey / 255) ** 2.2 * light) ** (1 / 2.2)) for grey in BURNT)
    out = io.BytesIO()
    picture.save(out, 'PNG')
    held[view] = out.getvalue()
    # The nozzle's triangles: the airframe's whose three corners are all in the boxes on the picture. They leave the skin's
    # primitive for one of their own, last in the mesh, with the same corners and picture and the fourth material. No
    # corner moves, so what models/measure.mjs finds (the exit among it) is what it found.
    airframe = j['meshes'][next(n for n in j['nodes'] if n['name'] == 'airframe')['mesh']]
    primitive = next(p for p in airframe['primitives'] if p['material'] == skin)
    corners, uvs = j['accessors'][primitive['indices']], j['accessors'][primitive['attributes']['TEXCOORD_0']]
    code = {5125: 'I', 5123: 'H'}[corners['componentType']]
    if corners.get('byteOffset', 0) or uvs['componentType'] != 5126 or sum(a.get('bufferView') == corners['bufferView'] for a in j['accessors']) != 1:
        sys.exit('the airframe\'s triangles are not written as this script writes them')
    index = struct.unpack(f'<{corners["count"]}{code}', held[corners['bufferView']])
    step = j['bufferViews'][uvs['bufferView']].get('byteStride', 8)
    uv = [struct.unpack_from('<2f', held[uvs['bufferView']], uvs.get('byteOffset', 0) + k * step) for k in range(uvs['count'])]
    inside = lambda k: any(x0 <= uv[k][0] * 1024 <= x1 and y0 <= uv[k][1] * 1024 <= y1 for x0, y0, x1, y1 in NOZZLE)
    stays, goes = [], []
    for k in range(0, len(index), 3):
        (goes if all(inside(i) for i in index[k:k + 3]) else stays).extend(index[k:k + 3])
    if len(goes) != 3 * 140:
        sys.exit(f'the nozzle is 140 triangles, and {len(goes) // 3} are in its place on the picture')
    held[corners['bufferView']] = struct.pack(f'<{len(stays)}{code}', *stays)
    corners['count'] = len(stays)
    j['bufferViews'].append({'buffer': 0, 'byteOffset': 0, 'byteLength': 0, 'target': 34963})
    held.append(struct.pack(f'<{len(goes)}{code}', *goes))
    j['accessors'].append({'bufferView': len(j['bufferViews']) - 1, 'componentType': corners['componentType'], 'count': len(goes), 'type': 'SCALAR'})
    material = json.loads(json.dumps(j['materials'][skin]))
    material['name'] = 'nozzle'
    material['pbrMetallicRoughness'].update(metallicFactor=BURNT_METAL, roughnessFactor=BURNT_ROUGH)
    j['materials'].append(material)
    airframe['primitives'].append({**primitive, 'indices': len(j['accessors']) - 1, 'material': len(j['materials']) - 1})
    return packed(j, held)


def opened(file):
    """A binary glTF's description and what each of its views holds."""
    size, = struct.unpack('<I', file[12:16])
    j, binary = json.loads(file[20:20 + size]), file[20 + size + 8:]
    return j, [binary[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in j['bufferViews']]


def packed(j, held):
    """The file again: the views in their order, each on a multiple of four, new contents in the old ones' places."""
    binary = bytearray()
    for view, data in zip(j['bufferViews'], held):
        binary += b'\0' * (-len(binary) % 4)
        view.update(byteOffset=len(binary), byteLength=len(data))
        binary += data
    binary += b'\0' * (-len(binary) % 4)
    j['buffers'][0]['byteLength'] = len(binary)
    text = json.dumps(j, separators=(',', ':')).encode()
    text += b' ' * (-len(text) % 4)
    return b'glTF' + struct.pack('<II', 2, 28 + len(text) + len(binary)) + struct.pack('<I', len(text)) + b'JSON' + text + struct.pack('<I', len(binary)) + b'BIN\0' + bytes(binary)


def repaint(path, out):
    """The last steps: the file built with the author's paint, checked against its fingerprint, then painted: the skin lighter, the nozzle burnt."""
    built = open(path, 'rb').read()
    if hashlib.sha256(built).hexdigest() != BUILT:
        sys.exit(f'{path} is not the build with the author\'s paint on record ({BUILT[:12]}...): {hashlib.sha256(built).hexdigest()[:12]}...')
    painted = burnt(built, lighter(built))
    open(out, 'wb').write(painted)
    print(f'{out}: painted lighter, its nozzle burnt, {len(painted):,} bytes, SHA-256 {hashlib.sha256(painted).hexdigest()[:12]}...')


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('--source', help='the GLB downloaded from Sketchfab')
    parser.add_argument('--built', help='in the download\'s place: this script\'s own build with the author\'s paint, to paint again')
    parser.add_argument('--out', default=os.path.join(HERE, 'f35a.glb'))
    args = parser.parse_args()
    if bool(args.source) == bool(args.built):
        sys.exit('give --source (the download) or --built (the build with the author\'s paint), one of them')
    if args.built:
        return repaint(args.built, args.out)
    source = read(args.source)
    (skin, paint, look), (stores, stores_paint, _), (glass, glass_paint, glass_look) = source['airframe'], source['weapons'], source['canopy']

    # ---- the pieces ----
    pieces = pieces_of(skin)
    parts = find(pieces, PIECES)
    pieces.sort(key=len)
    body = pieces.pop()   # the biggest is the body; what is left over is fixed to it
    fixed = [t for piece in pieces for t in piece]
    for name in ('door_nose_right', 'door_nose_left', 'door_main_right', 'door_main_left'):
        inner = [corner[0] for t in parts[name] for corner in t]
        outer = [t for t in body if all(min(math.dist(p, q) for q in inner) < AGAINST for p, _, _ in t)]
        if len(outer) != len(parts[name]):
            sys.exit(f'{name}: {len(outer)} faces outside, {len(parts[name])} inside')
        body = [t for t in body if not any(t is o for o in outer)]
        parts[name] += outer
    caps = []
    for name, side in (('tail_right', 1), ('tail_left', -1)):
        tail = [t for t in body if any(p[0] * side > TAIL_PAST and p[2] > 5 for p, _, _ in t)]
        body = [t for t in body if not any(t is o for o in tail)]
        closing, facing = cap(tail)
        parts[name] = tail + closing
        caps += facing
    bay = find(pieces_of(stores), BAY_DOORS)
    shut = []
    for name in sorted(bay):
        p, q, degrees, worst = swing(name)
        # Shut, a door's outside is the faces that look down. Its pale inside and its edges are not seen again.
        shut += [t for t in moved(bay[name], about(p, q, degrees)) if cross(sub(t[1][0], t[0][0]), sub(t[2][0], t[0][0]))[1] < 0]
        print(f'{name}: shut by {degrees:.1f} degrees, its corners within {worst * 100:.1f} cm of the opening\'s')

    # ---- the origin: a quarter of the way back on the wing's mean chord, at the height of the engine's exit ----
    line = lambda edge, x: edge[0][1] + (edge[1][1] - edge[0][1]) * (x - edge[0][0]) / (edge[1][0] - edge[0][0])
    chord = lambda x: line(TRAILING_EDGE, x) - line(LEADING_EDGE, x)
    root, taper = chord(0), chord(TIP) / chord(0)
    mean, out = root * 2 / 3 * (1 + taper + taper ** 2) / (1 + taper), TIP / 3 * (1 + 2 * taper) / (1 + taper)
    origin = (0.0, EXIT_HEIGHT, line(LEADING_EDGE, out) + mean / 4)
    print(f'the wing: {TIP * (root + chord(TIP)):.1f} m2, its mean chord {mean:.2f} m; the origin {origin[2]:.3f} m behind the author\'s and {origin[1]:.3f} m up')

    # ---- the file ----
    glb = Glb()
    j = glb.json
    j['asset'].update(generator='FSG models/convert-f35a.py', copyright='Yi Tsung Lee; CC BY 4.0; changed for FSG (models/CREDITS.md)')
    j['nodes'].append({'name': 'f35a', 'children': []})
    for name, picture, seen in (('skin', paint, look), ('bay_doors', stores_paint, look), ('canopy', glass_paint, glass_look)):
        j['images'].append({'name': name, 'mimeType': 'image/png', 'bufferView': glb.view(picture)})
        j['textures'].append({'sampler': 0, 'source': len(j['images']) - 1})
        m = {k: v for k, v in seen.items() if k in ('alphaMode', 'doubleSided')}
        rough = {k: v for k, v in seen['pbrMetallicRoughness'].items() if k != 'baseColorTexture'}
        j['materials'].append({'name': name, **m, 'pbrMetallicRoughness': {'baseColorTexture': {'index': len(j['textures']) - 1}, **rough}})

    placed = lambda p: sub(p, origin)
    def node(name, groups=(), at=None, parent=0):
        """A part: its triangles by material, laid out about `at` (the author's axes), which is where its own origin is."""
        n, primitives = {'name': name}, []
        about_ = at or origin
        for material, triangles in groups:
            seen, corners, indices = {}, [], []
            for corner in (c for t in triangles for c in t):
                if corner not in seen:
                    seen[corner] = len(corners)
                    corners.append(corner)
                indices.append(seen[corner])
            primitives.append({'attributes': {'POSITION': glb.accessor([sub(p, about_) for p, _, _ in corners], 'VEC3', target=34962, bounds=True),
                                              'NORMAL': glb.accessor([n_ for _, n_, _ in corners], 'VEC3', target=34962),
                                              'TEXCOORD_0': glb.accessor([uv for _, _, uv in corners], 'VEC2', target=34962)},
                               'indices': glb.accessor(indices, 'SCALAR', 'H', target=34963), 'material': material})
        if primitives:
            j['meshes'].append({'name': name, 'primitives': primitives})
            n['mesh'] = len(j['meshes']) - 1
        above = j['nodes'][parent].get('extras_at', origin)
        if at and any(sub(at, above)):
            n['translation'] = list(sub(at, above))
        n['extras_at'] = about_
        j['nodes'].append(n)
        j['nodes'][parent].setdefault('children', []).append(len(j['nodes']) - 1)
        return len(j['nodes']) - 1

    node('airframe', [(0, body + fixed + caps), (1, shut)])
    node('canopy', [(2, glass)])

    times = glb.accessor([k / (KEYS - 1) for k in range(KEYS)], 'SCALAR')
    j['accessors'][times].update(min=[0.0], max=[1.0])
    def motion(name, turns):
        """Each part's node and how it is turned (a quaternion) at each moment of the motion."""
        channels, samplers = [], []
        for index, turned in turns:
            samplers.append({'input': times, 'output': glb.accessor([turned(k / (KEYS - 1)) for k in range(KEYS)], 'VEC4'), 'interpolation': 'LINEAR'})
            channels.append({'sampler': len(samplers) - 1, 'target': {'node': index, 'path': 'rotation'}})
        j['animations'].append({'name': name, 'channels': channels, 'samplers': samplers})
    def turn(axis, degrees):   # by the right-hand rule along `axis`
        return about((0.0, 0.0, 0.0), axis, degrees)[0]

    # The gear.
    opening = lambda t: min(1, t / DOORS_OPEN)                       # the doors: 0 shut, 1 open
    folded = lambda t: 1 - max(0, (t - DOORS_OPEN) / (1 - DOORS_OPEN))   # the legs: 1 up, 0 down
    X, Y = (1.0, 0.0, 0.0), (0.0, 1.0, 0.0)
    gear = []
    leg = node('leg_nose', [(0, parts['leg_nose'] + parts['light_nose'])], NOSE_PIVOT)
    gear.append((leg, lambda t: turn(X, NOSE_SWING * folded(t))))
    for name, (pin, degrees) in (('link_upper', LINK_UPPER), ('link_lower', LINK_LOWER)):
        gear.append((node(name, [(0, parts[name])], pin, leg), (lambda degrees: lambda t: turn(X, degrees * folded(t)))(degrees)))
    node('wheel_nose', [(0, parts['wheel_nose'])], NOSE_PIVOT, leg)
    for side, sign in (('right', 1), ('left', -1)):
        pivot = (sign * MAIN_PIVOT[0], *MAIN_PIVOT[1:])
        leg = node(f'leg_{side}', [(0, parts[f'leg_{side}'] + parts[f'brace_{side}'])], pivot)
        node(f'wheel_{side}', [(0, parts[f'wheel_{side}'])], pivot, leg)
        gear.append((leg, (lambda sign: lambda t: qmul(turn(Y, sign * MAIN_IN * folded(t)), qmul(turn(X, MAIN_SWING * folded(t)), turn(Y, sign * MAIN_TURN * folded(t)))))(sign)))
    for name in ('door_nose_right', 'door_nose_left', 'door_main_right', 'door_main_left'):
        p, q, degrees, worst = swing(name)
        gear.append((node(name, [(0, parts[name])], p), (lambda axis, degrees: lambda t: turn(axis, degrees * (1 - opening(t))))(sub(q, p), degrees)))
        print(f'{name}: shut by {degrees:.1f} degrees, its corners within {worst * 100:.1f} cm of the opening\'s')
    motion('gear', gear)

    def surface(name, piece, degrees, parent=0, edge=2):
        """A surface about its hinge: `degrees` of the motion's time, its trailing edge up (a rudder's: right) positive."""
        p, q = HINGES[name.replace('_left', '_right').replace('flaperon', 'aileron')]
        axis = sub(q, p)                       # outward along the hinge, so a turn by the right-hand rule along +X takes the trailing edge down
        if '_left' in name:
            p, axis = mirror(p), (axis[0], -axis[1], -axis[2])   # the mirror image's hinge, still pointing to the right
        sign = 1 if name.startswith('rudder') else -1            # a rudder's points up: right-handed about it, the trailing edge goes right
        if name == 'rudder_left':
            axis = tuple(-x for x in axis)                      # and so must the left one's
        return node(name, piece, p, parent), lambda t: turn(axis, sign * degrees(t))
    ends = lambda at0, at1: lambda t: at0 * (1 - 2 * t) if t < 0.5 else at1 * (2 * t - 1)   # through nothing at 0.5 s
    # The flaperons are flaps and ailerons in one. A part belongs to one motion, so each is two: `flaperon` droops with
    # the flaps and carries `aileron`, which has the skin and rolls the airplane from wherever the droop has put it.
    flaps, ailerons = [], []
    for side, sign in (('left', 1), ('right', -1)):
        flaps.append(surface(f'flaperon_{side}', (), lambda t: -FLAPERON * t))
        ailerons.append(surface(f'aileron_{side}', [(0, parts[f'aileron_{side}'])], ends(sign * AILERON, -sign * AILERON), flaps[-1][0]))
        flaps.append(surface(f'leflap_{side}', [(0, parts[f'leflap_{side}'])], lambda t: LEADING * t))   # its leading edge down: the turn of a trailing edge up
    motion('flaps', flaps)
    motion('elevator', [surface(f'tail_{side}', [(0, parts[f'tail_{side}'])], ends(-TAIL_DOWN, TAIL_UP)) for side in ('left', 'right')])
    motion('aileron', ailerons)
    motion('rudder', [surface(f'rudder_{side}', [(0, parts[f'rudder_{side}'])], ends(-RUDDER, RUDDER)) for side in ('left', 'right')])

    for n in j['nodes']:
        n.pop('extras_at', None)
    total = glb.write(args.out)
    count = sum(j['accessors'][p['indices']]['count'] // 3 for m in j['meshes'] for p in m['primitives'])
    print(f'{args.out}: {total:,} bytes, {count:,} triangles, {len(j["materials"])} materials, {len(j["images"])} textures')
    repaint(args.out, args.out)


if __name__ == '__main__':
    main()
