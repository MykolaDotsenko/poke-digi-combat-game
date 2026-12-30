"""Builds Tykhovii, the ice crane, feather by feather, as a rigged GLB.  Needs: pip install bpy

Usage: python tools/build_crane.py -- tykhovii|tykhovii3|viiko
Faces +X, Z is up, +Y is his left side; units are game metres.
Every feather is real geometry. Its uv runs across (0..1) and along (0 root .. 1 tip); bare skin has uv.x = 2 and uv.y = kind:
0 down, 1 horn and scale, 2 nanotech plate, 3 crystal.
Feathers of the living bird are plain strips whose outline the shader cuts barb by barb: across + 4 on the body, + 8 on wings, tail and crest.
"""
import gzip, json, math, os, struct, sys
import bpy
import numpy as np
from mathutils import Vector as V, noise
from mathutils.bvhtree import BVHTree

NAME = sys.argv[sys.argv.index('--') + 1]
NANO = NAME.endswith('3')
CHICK = NAME == 'viiko'
HERE = os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = np.random.default_rng(7)
lin = lambda h: np.array([pow(int(h[i:i + 2], 16) / 255, 2.2) for i in (0, 2, 4)])
PEARL, SNOW, ROSE, SLATE, INK, ICE, DUSK = map(lin, ('ece8ef', 'fbfaff', 'ffb7a8', '4b5872', '1d2333', '8fe2ff', '9aa6c4'))
STEEL, NIGHT, FROST, EDGE = map(lin, ('5d6f92', '141a2b', 'a9ecff', 'e9fbff'))
mix = lambda a, b, t: a + (b - a) * np.clip(t, 0, 1)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))

BONES = {  # parent, head, tail
    'hips': (None, (0, 0, 1.42), (0, 0, 1.54)), 'spine': ('hips', (.01, 0, 1.54), (.02, 0, 1.70)), 'chest': ('spine', (.02, 0, 1.70), (.05, 0, 1.96)),
    'neck1': ('chest', (.055, 0, 1.98), (.15, 0, 2.17)), 'neck2': ('neck1', (.15, 0, 2.17), (.09, 0, 2.40)), 'head': ('neck2', (.09, 0, 2.40), (.13, 0, 2.62)),
    'jaw': ('head', (.21, 0, 2.505), (.5, 0, 2.45)), 'eyes': ('head', (.17, 0, 2.565), (.27, 0, 2.565)), 'crest': ('head', (.06, 0, 2.62), (-.2, 0, 2.72)),
    'tail1': ('hips', (-.2, 0, 1.40), (-.36, 0, 1.30)), 'tail2': ('tail1', (-.36, 0, 1.30), (-.52, 0, 1.18)), 'tail3': ('tail2', (-.52, 0, 1.18), (-.7, 0, 1.04)),
    'wake1': ('chest', (-.08, 0, 1.92), (-.3, 0, 2.05)), 'wake2': ('head', (.06, 0, 2.62), (0, 0, 2.8)),
    'cloth1': ('shinL', (-.045, .17, .33), (-.16, .19, .28)), 'cloth2': ('cloth1', (-.16, .19, .28), (-.3, .2, .24)),
}
for s, y in (('L', 1), ('R', -1)):
    BONES |= {
        'arm' + s: ('chest', (0, .2 * y, 1.90), (.01, .25 * y, 1.48)), 'fore' + s: ('arm' + s, (.01, .25 * y, 1.48), (.055, .268 * y, 1.07)), 'hand' + s: ('fore' + s, (.055, .268 * y, 1.07), (.08, .272 * y, .9)),
        'vane' + s: ('fore' + s, (-.02, .26 * y, 1.30), (-.3, .28 * y, 1.1)), 'fan' + s: ('hand' + s, (.03, .27 * y, 1.02), (-.1, .29 * y, .6)),
        'leg' + s: ('hips', (0, .115 * y, 1.38), (.07, .165 * y, .78)), 'shin' + s: ('leg' + s, (.07, .165 * y, .78), (-.045, .17 * y, .145)), 'foot' + s: ('shin' + s, (-.045, .17 * y, .145), (.12, .18 * y, .03)),
    }

P, NR, UV, C, W, F = [], [], [], [], [], []   # the skin: positions, normals, uv, colour, weights, faces


def limb(pts):
    out = []
    for (a, ra), (b, rb) in zip(pts, pts[1:]):
        a, b = V(a), V(b); n = max(2, int((b - a).length / (min(ra, rb) * .35 + .004)))
        out += [(a.lerp(b, i / n), (ra + (rb - ra) * i / n,) * 3) for i in range(n + 1)]
    return out


def solid(balls, vox, passes=6, ratio=1.0, limit=None):
    """Merges ellipsoids into one smooth volume; returns the object."""
    objs = []
    for p, s in balls:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=14, location=p); o = bpy.context.object; o.scale = s if hasattr(s, '__len__') else (s,) * 3; objs.append(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = vox; bpy.ops.object.modifier_apply(modifier='r')
    m = o.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = passes; bpy.ops.object.modifier_apply(modifier='s')
    if ratio < 1: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = ratio; bpy.ops.object.modifier_apply(modifier='d')
    return o


def weigh(p, bones, power=5):
    """Soft share of the nearest bones."""
    raw = {}
    for n in bones:
        a, b = V(BONES[n][1]), V(BONES[n][2]); ab = b - a; t = max(0, min(1, (p - a).dot(ab) / ab.length_squared)); raw[n] = 1 / max(.015, (p - (a + ab * t)).length) ** power
    top = sorted(raw.items(), key=lambda kv: -kv[1])[:3]; top = [(n, x) for n, x in top if x > top[0][1] * .05]; s = sum(x for _, x in top)
    return [(n, x / s) for n, x in top]


def take(o, bones, colour, kind=0, power=5):
    """Moves a finished volume into the skin; returns its surface for planting feathers."""
    me = o.data; base = len(P); me.calc_loop_triangles()
    for v in me.vertices:
        P.append(v.co.copy()); NR.append(v.normal.copy()); UV.append((2, kind)); C.append(colour(v.co, v.normal)); W.append(weigh(v.co, bones, power) if isinstance(bones, (list, tuple)) else [(bones, 1)])
    for t in me.loop_triangles: F.append(tuple(base + i for i in t.vertices))
    surf = [(me.vertices[t.vertices[0]].co.copy(), me.vertices[t.vertices[1]].co.copy(), me.vertices[t.vertices[2]].co.copy(), me.vertices[t.vertices[0]].normal.copy(), t.area) for t in me.loop_triangles]
    bpy.data.objects.remove(o); return surf


def feather(root, along, up, length, width, colour, tip, w, rows=4, curl=.12, blunt=.6, sweep=0, lie=.55, soft=None, camber=.12, skin=None, lift=.02):
    """One feather. `up` is the side that shows; `blunt` 1 = round tip, 0 = blade."""
    """With `skin` given the quill follows that surface and only its tip stands `lift` away."""
    along = along.normalized(); up = (up - along * up.dot(along)).normalized(); side = up.cross(along); base = len(P)
    cut = blunt > .15 and not NANO; shift = (8 if rows > 4 else 4) if cut else 0
    for i in range(rows + 1):
        t = i / rows; c = root + along * (length * t) + up * (length * (lie * .06 - curl * t * t)) + side * (sweep * length * t * t)
        if skin:
            q, m, _, _ = skin.find_nearest(root + along * (length * t))
            if q is not None and (q - root).length < length * 1.6:
                h = .004 + lift * t; c = q + m * h if t < .75 else P[-2] + (P[-2] - P[-5]) * .9 + m * .002
        prof = (.42 + .58 * smooth(0, .3, t)) * (1 - smooth(blunt * .75 + .1, 1.02, t) ** (1.2 + blunt)) if blunt > .15 else (.55 + .45 * smooth(0, .25, t)) * (1 - max(0, (t - .35) / .65) ** 1.6)
        if cut: prof = .46 + .54 * smooth(0, .3, t)
        n = (up + along * (2 * curl * t)).normalized()
        for u in (-1, 0, 1):
            P.append(c + side * (u * width * .5 * max(.02, prof)) - up * (abs(u) * width * camber)); q = (n + side * (u * .45)).normalized(); NR.append((q * (1 - lie * .7) + (soft or up) * lie * .7).normalized())
            UV.append((u * .5 + .5 + shift, t)); C.append(mix(colour, tip, smooth(.45, 1, t))); W.append(w)
    for i in range(rows):
        for j in (0, 1): a = base + i * 3 + j; F.extend([(a, a + 4, a + 1), (a, a + 3, a + 4)])


def plant(surf, step, flow, size, colour, bones, keep=lambda p, n: True, power=5, rows=3, blunt=.75, curl=.16, lift=.022):
    """Covers a surface with overlapping feathers, like tiles: evenly spaced, lying along the flow."""
    areas = np.array([s[4] for s in surf]); total = areas.sum(); cand = rng.choice(len(surf), size=int(total / (step * step) * 14), p=areas / total); got = []
    tris = [(k * 3, k * 3 + 1, k * 3 + 2) for k in range(len(surf))]; tree = BVHTree.FromPolygons([v for t in surf for v in t[:3]], tris); pts = []
    for k in cand:
        a, b, c, n, _ = surf[k]; r1, r2 = math.sqrt(rng.random()), rng.random(); p = a * (1 - r1) + b * (r1 * (1 - r2)) + c * (r1 * r2)
        if keep(p, n): pts.append((p, n))
    grid = {}
    for p, n in pts:
        s = step * size(p)[2]; key = tuple(int(math.floor(x / step)) for x in p); near = False
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for dz in (-1, 0, 1):
                    for q in grid.get((key[0] + dx, key[1] + dy, key[2] + dz), ()):
                        if (q - p).length < s: near = True; break
        if near: continue
        grid.setdefault(key, []).append(p); got.append((p, n))
    for p, n in got:
        f = flow(p); f = f - n * f.dot(n)
        if f.length < 1e-3: continue
        L, B, _ = size(p); j = lambda k: 1 + (rng.random() - .5) * k; col, tip = colour(p, n); shade = j(.10)
        f = (f.normalized() + V(rng.normal(0, .045, 3))).normalized()
        feather(p - n * .006, f, n, L * j(.25), B * j(.2), col * shade, tip * shade, weigh(p, bones, power), rows, curl, blunt, soft=n, skin=tree, lift=lift, camber=.05)
    return len(got)


if not CHICK:
    # ---- volumes ----
    torso = solid([((0, 0, 1.42), (.19, .185, .16)), ((.03, 0, 1.55), (.19, .165, .21)), ((.085, 0, 1.76), (.235, .21, .235)), ((-.05, 0, 1.86), (.16, .185, .16)), ((-.17, 0, 1.43), (.16, .115, .10)),
                   ((0, .165, 1.895), .105), ((0, -.165, 1.895), .105), ((.05, 0, 1.99), (.125, .115, .10))], .022, 8, .3)
    neck = solid(limb([((.05, 0, 1.94), .125), ((.13, 0, 2.08), .098), ((.15, 0, 2.2), .08), ((.105, 0, 2.34), .074), ((.09, 0, 2.44), .082)])
                 + [((.12, 0, 2.545), (.155, .118, .112)), ((.215, 0, 2.525), (.09, .075, .07)), ((.04, 0, 2.52), (.1, .095, .095))], .016, 5, .3)
    legs, arms = [], []
    for y in (1, -1):
        legs.append(solid(limb([((0, .11 * y, 1.40), .152), ((.028, .138 * y, 1.20), .114), ((.058, .160 * y, .98), .066), ((.07, .165 * y, .8), .044)]), .02, 5, .3))
        arms.append(solid(limb([((0, .185 * y, 1.90), .095), ((.005, .225 * y, 1.68), .075), ((.01, .25 * y, 1.48), .058), ((.03, .26 * y, 1.28), .052), ((.055, .268 * y, 1.08), .042), ((.075, .27 * y, .98), .05)]), .017, 5, .35))

    # ---- colour of the living bird: pearl, a rosy breast like first light, ink at the ends ----
    def coat(p, n):
        x, y, z = p; c = mix(PEARL, DUSK, smooth(-.02, -.2, x) * .55 * smooth(1.35, 1.6, z)); c = mix(c, SNOW, smooth(1.95, 2.2, z))
        c = mix(c, ROSE, smooth(.08, .24, x) * smooth(1.45, 1.7, z) * smooth(2.12, 1.86, z) * .95)
        return c * (.95 + .08 * noise.noise(V(p) * 5))
    def neckcoat(p, n):
        x, y, z = p; c = coat(p, n)
        c = mix(c, INK, smooth(.085, .05, abs(y)) * smooth(2.04, 2.16, z) * smooth(2.44, 2.3, z) * smooth(.0, .5, n.x) * .9)     # a stroke of ink down the throat
        mask = smooth(.09, .17, x) * smooth(2.46, 2.52, z) * smooth(2.61, 2.55, z); return mix(c, INK, mask)
    def armcoat(p, n):
        return mix(coat(p, n) * .95, SLATE, smooth(1.62, 1.42, p.z)) if p.z > 1.3 else mix(SLATE, INK, smooth(1.3, 1.08, p.z))
    def legcoat(p, n): return mix(mix(PEARL, DUSK, .3), SLATE, smooth(1.0, .84, p.z))
    metal = lambda p, n: mix(NIGHT, STEEL, .35 + .3 * noise.noise(V(p) * 4))
    TORSO, NECK = ['hips', 'spine', 'chest'], ['chest', 'neck1', 'neck2', 'head']
    down = 2 if NANO else 0
    st = take(torso, TORSO, metal if NANO else lambda p, n: coat(p, n) * .72, down, 4)
    sn = take(neck, NECK, metal if NANO else lambda p, n: neckcoat(p, n) * .85, down, 6)
    sl = [take(o, ['hips', 'leg' + s, 'shin' + s], metal if NANO else lambda p, n: legcoat(p, n) * .8, down, 5) for o, s in zip(legs, 'LR')]
    sa = [take(o, ['chest', 'arm' + s, 'fore' + s, 'hand' + s], metal if NANO else lambda p, n: armcoat(p, n) * .8, down, 6) for o, s in zip(arms, 'LR')]

    # ---- horn: shins, toes, fingers, beak ----
    horn = (lambda p, n: mix(NIGHT, STEEL, .5)) if NANO else (lambda p, n: mix(INK, SLATE, .35 + .5 * noise.noise(V(p) * 14)))
    nail = (lambda p, n: FROST) if NANO else (lambda p, n: mix(ICE, SNOW, .35))
    K = 3 if NANO else 1
    for s, y in (('L', 1), ('R', -1)):
        take(solid(limb([((.07, .165 * y, .84), .040), ((.074, .166 * y, .77), .054), ((.060, .167 * y, .69), .036), ((.03, .168 * y, .55), .028), ((-.02, .17 * y, .3), .027), ((-.042, .17 * y, .16), .041)]), .014, 3, .3), ['leg' + s, 'shin' + s, 'foot' + s], horn, 1, 6)
        toes = [((.27, .17 * y), .03), ((.235, .29 * y), .027), ((.235, .055 * y), .027), ((-.19, .17 * y), .024)]
        for (tx, ty), r in toes:
            mid = (-.045 + (tx + .045) * .55, .17 * y + (ty - .17 * y) * .55)
            take(solid(limb([((-.045, .17 * y, .115), .034), (tuple(V((-.045, .17 * y, .115)).lerp(V((*mid, .066)), .55)), r * .74), ((*mid, .062), r * 1.10), (tuple(V((*mid, .062)).lerp(V((tx, ty, .034)), .5)), r * .72), ((tx, ty, .034), r * .98)]), .012, 2, .22), 'foot' + s, horn, 1)
            d = V((tx - mid[0], ty - mid[1], 0)).normalized(); take(solid(limb([((tx, ty, .035), r * .7), (tuple(V((tx, ty, .034)) + d * .050), r * .52), (tuple(V((tx, ty, .004)) + d * .118), .003)]), .007, 1, .2), 'foot' + s, nail, K)
        for i, (dy, dx, l) in enumerate(((.03, .03, .15), (0, .045, .175), (-.03, .03, .15), (-.045 * 1, .0, .1))):
            a = V((.075, (.27 + dy) * y, .96)); b = a + V((dx * .7, dy * .5 * y, -l * .55)); c = b + V((dx * .9, 0, -l * .5))
            take(solid(limb([(a, .027), (a.lerp(b, .55), .018), (b, .0245), (b.lerp(c, .55), .0155), (c, .0185)]), .009, 2, .22), 'hand' + s, horn, 1); take(solid(limb([(c, .015), (c + V((.012, 0, -.045)), .009), (c + V((.035, 0, -.085)), .003)]), .006, 1, .2), 'hand' + s, nail, K)
    beak = (lambda p, n: mix(STEEL, FROST, smooth(.35, .62, p.x))) if NANO else (lambda p, n: mix(mix(INK, SLATE, .6), mix(ICE, SNOW, .3), smooth(.36, .62, p.x)))
    take(solid(limb([((.235, 0, 2.54), .062), ((.33, 0, 2.532), .043), ((.47, 0, 2.505), .026), ((.6, 0, 2.47), .012), ((.68, 0, 2.442), .004)]), .009, 3, .3), 'head', beak, 1)
    take(solid(limb([((.23, 0, 2.495), .046), ((.33, 0, 2.492), .03), ((.46, 0, 2.472), .019), ((.63, 0, 2.436), .004)]), .009, 3, .3), 'jaw', beak, 1)

    DOWN, BACK = V((0, 0, -1)), V((-1, 0, 0))
    count = 0
    if not NANO:
        count += plant(st, .058, lambda p: V((-.55 - .9 * smooth(1.6, 1.42, p.z), 0, -1)), lambda p: (.23, .066, .9) if p.z > 1.88 else (.185, .096, 1.0) if p.x > .05 else (.20, .108, 1.05), lambda p, n: (coat(p, n), mix(coat(p, n) * 1.08, SNOW, .4)), TORSO, power=4, lift=.03)
        count += plant(sn, .040, lambda p: V((-1, 0, -.35)) if p.z > 2.46 else V((-.25, 0, -1)), lambda p: (.058, .034, .66) if p.z > 2.46 else (.104, .056, .95), lambda p, n: (neckcoat(p, n), mix(neckcoat(p, n) * 1.1, SNOW, .12)), NECK, lambda p, n: p.x < .2 and not (p.x > .13 and p.z > 2.5), power=6)
        for i, s in enumerate('LR'):
            count += plant(sl[i], .054, lambda p: V((-.35, 0, -1)), lambda p: (.205 - .095 * smooth(1.15, .88, p.z), .092 - .022 * smooth(1.1, .88, p.z), 1.0), lambda p, n: (legcoat(p, n), mix(legcoat(p, n), SNOW, .25)), ['hips', 'leg' + s, 'shin' + s], lambda p, n: p.z > .84)
            count += plant(sa[i], .046, lambda p: V((-.6, 0, -1)), lambda p: (.158, .076, 1.0), lambda p, n: (armcoat(p, n), mix(armcoat(p, n), SNOW, .22)), ['chest', 'arm' + s, 'fore' + s, 'hand' + s], lambda p, n: p.z > 1.03, power=6)
    else:
        # Living ice: long plates run down the body in ordered rows, edges first.
        glow = lambda p, n: (mix(STEEL, NIGHT, .3 + .3 * rng.random()), FROST)
        count += plant(st, .085, lambda p: V((-.6 - .9 * smooth(1.6, 1.42, p.z), 0, -1)), lambda p: (.23, .11, 1), glow, TORSO, power=4, blunt=.1, curl=.05)
        count += plant(sn, .06, lambda p: V((-1, 0, -.35)) if p.z > 2.46 else V((-.3, 0, -1)), lambda p: (.09, .05, .7) if p.z > 2.46 else (.15, .07, 1), glow, NECK, lambda p, n: p.x < .16, power=6, blunt=.1, curl=.05)
        for i, s in enumerate('LR'):
            count += plant(sl[i], .075, lambda p: V((-.35, 0, -1)), lambda p: (.2, .09, 1), glow, ['hips', 'leg' + s, 'shin' + s], lambda p, n: p.z > .84, blunt=.1, curl=.05)
            count += plant(sa[i], .065, lambda p: V((-.6, 0, -1)), lambda p: (.17, .075, 1), glow, ['chest', 'arm' + s, 'fore' + s, 'hand' + s], lambda p, n: p.z > 1.03, power=6, blunt=.1, curl=.05)

    # ---- the great feathers: hands, forearms, shoulders, tail, crest ----
    for s, y in (('L', 1), ('R', -1)):
        out = V((0, y, 0)); q = (.08 if NANO else .5)
        a, b, c = V((-.01, .262 * y, 1.50)), V((.02, .27 * y, 1.10)), V((.05, .275 * y, .97))
        for i in range(9):   # primaries, from the wrist to the fingertip, folding like a fan
            t = i / 8; r = b.lerp(c, t) + V((-.03, 0, 0)); ang = math.radians(52 - 50 * t); L = (.56 + .20 * math.sin(math.pi * (.25 + t * .6))) * (1.12 if NANO else 1)
            feather(r + out * (.004 * i), V((-math.sin(ang), .05 * y, -math.cos(ang))), out, L, .088 if NANO else .094, mix(STEEL, NIGHT, .4) if NANO else mix(SLATE, INK, .35 + .5 * t), EDGE if NANO else mix(INK, ICE, .75), [('fan' + s, 1)], 8, .05, q, .1, .1)
        for i in range(9):   # secondaries along the forearm
            t = i / 8; r = a.lerp(b, t) + V((-.03, 0, 0)); ang = math.radians(76 - 22 * t); L = (.40 + .20 * t) * (1.1 if NANO else 1)
            feather(r + out * (.012 + .003 * i), V((-math.sin(ang), .05 * y, -math.cos(ang))), out, L, .1, mix(STEEL, NIGHT, .2) if NANO else mix(PEARL, SLATE, .25 + .55 * t), FROST if NANO else mix(INK, SLATE, .4), [('vane' + s, 1)], 7, .06, q, .06, .15)
        for row in range(2):  # coverts lie over their roots
            for i in range(10):
                t = i / 9; r = a.lerp(c, t) + V((-.012 + .02 * row, .012 * y * (1 + row), .02)); ang = math.radians(74 - 40 * t); L = (.24 if row == 0 else .15) * (1.15 if NANO else 1)
                feather(r + out * .018, V((-math.sin(ang), .1 * y, -math.cos(ang))), out, L, .075, mix(STEEL, NIGHT, .5 * row) if NANO else mix(mix(PEARL, ROSE, .25 * row), SLATE, .15 + .6 * t), FROST if NANO else mix(SNOW, DUSK, t), [('vane' + s, 1 - smooth(.7, .9, t)), ('fan' + s, smooth(.7, .9, t))] if .7 < t < .9 else [('vane' + s if t <= .7 else 'fan' + s, 1)], 5, .1, q, .04, .3)
        for i in range(7 if NANO else 9):  # shoulder cape
            t = i / (6 if NANO else 8); r = V((.10 - .24 * t, (.19 + .03 * math.sin(t * 3.1)) * y, 1.985 - .05 * t)); d = V((-.18 - .42 * t, .20 * y, -1))
            feather(r, d, V((.25 - .5 * t, y, .55)), .36 if NANO else .30, .13 if NANO else .11, mix(STEEL, NIGHT, .15) if NANO else mix(PEARL, DUSK, .35 + .3 * t), EDGE if NANO else SNOW, [('chest', .45), ('arm' + s, .55)], 6, .16 if not NANO else .02, q, 0, .3)
    for i in range(11):   # tail: a train that opens a little to both sides
        u = i / 5 - 1; long = 1 - .35 * abs(u); r = V((-.20 + .02 * abs(u), .075 * u, 1.41 - .02 * abs(u))); d = V((-.86, .34 * u, -.62))
        base = len(P); feather(r, d, V((-.35, .25 * u, 1)), .86 * long, .125, mix(STEEL, NIGHT, .3) if NANO else mix(PEARL, SNOW, .5), EDGE if NANO else mix(INK, SLATE, .3) if i % 2 else mix(ROSE, SNOW, .2), [('tail1', 1)], 9, .16, q, 0, .25)
        for k in range(base, len(P)):
            t = UV[k][1]; W[k] = [('tail1', 1 - t * 2), ('tail2', t * 2)] if t < .5 else [('tail2', 2 - t * 2), ('tail3', t * 2 - 1)]
            W[k] = [(n, x) for n, x in W[k] if x > 0]
    for i in range(9):    # crest: ink at the root, ice in the middle, the dawn at the tips
        u = i / 4 - 1; L = (.44 - .16 * abs(u)) * (1.05 if NANO else 1); r = V((.10 - .05 * abs(u), .062 * u, 2.64 - .035 * abs(u)))
        feather(r, V((-1, .30 * u, .50 - .42 * abs(u))), V((.45, .5 * u, 1)), L, .06, mix(STEEL, FROST, .3) if NANO else mix(INK, SLATE, .3) if i % 2 else ICE, EDGE if NANO else ROSE, [('crest', 1)], 7, .30 if not NANO else -.10, q, 0, .2)
    for y in (1, -1):     # two long brows behind the eyes
        feather(V((.12, .1 * y, 2.585)), V((-1, .28 * y, .06)), V((.1, y, .5)), .30, .042, INK if not NANO else FROST, ICE if not NANO else EDGE, [('head', 1)], 5, .1, .1, 0, .2)
        if not NANO: feather(V((.265, .052 * y, 2.598)), V((-1, .52 * y, .12)), V((.15, .55 * y, 1)), .17, .062, INK, SLATE, [('head', 1)], 4, .16, .5, 0, .3)   # a stern lid
    if NANO:              # plates on brow, shins and forearms
        for y in (1, -1):
            for i in range(4): feather(V((.075 - .03 * i, .172 * y, .80 - .13 * i)), V((-.18, 0, -1)), V((1, .35 * y, .1)), .19, .085, mix(STEEL, NIGHT, .2), FROST, [('shinL' if y > 0 else 'shinR', 1)], 4, -.04, .1, 0, .3)
            feather(V((.27, .055 * y, 2.60)), V((-1, .35 * y, .28)), V((.2, .6 * y, 1)), .3, .1, mix(STEEL, NIGHT, .1), EDGE, [('head', 1)], 5, .06, .1, 0, .3)

else:
    # First stage: a ball of down on feet that are far too big for him.
    BONES = {'hips': (None, (-.05, 0, .2), (0, 0, .34)), 'head': ('hips', (.05, 0, .5), (.09, 0, .7)), 'eyes': ('head', (.2, 0, .73), (.3, 0, .73)), 'jaw': ('head', (.28, 0, .665), (.4, 0, .65)),
             'crest': ('head', (.04, 0, .86), (-.04, 0, .98)), 'tail1': ('hips', (-.27, 0, .36), (-.4, 0, .42))}
    for s, y in (('L', 1), ('R', -1)): BONES |= {'leg' + s: ('hips', (-.04, .1 * y, .22), (-.03, .11 * y, .05)), 'wing' + s: ('hips', (.045, .185 * y, .455), (.0, .262 * y, .355)), 'palm' + s: ('wing' + s, (.0, .262 * y, .355), (-.045, .292 * y, .250)), 'fing' + s: ('palm' + s, (-.045, .292 * y, .250), (-.09, .31 * y, .14))}
    def fluff(p, n):
        c = mix(mix(DUSK, PEARL, .45), SNOW, smooth(.25, .75, p.z)); c = mix(c, ROSE, smooth(.05, .2, p.x) * smooth(.2, .32, p.z) * smooth(.5, .4, p.z) * .7); return c
    def face(p, n): return mix(fluff(p, n), INK, smooth(.2, .27, p.x) * smooth(.6, .68, p.z) * smooth(.8, .74, p.z) * .8)
    b = take(solid([((-.04, 0, .33), (.25, .22, .21)), ((.07, 0, .38), (.17, .17, .17)), ((-.24, 0, .36), (.1, .08, .07))], .025, 5, .5), 'hips', lambda p, n: fluff(p, n) * .8)
    h = take(solid([((.08, 0, .70), (.215, .205, .19)), ((.17, 0, .66), (.12, .13, .1))], .022, 5, .5), 'head', lambda p, n: face(p, n) * .85)
    count = plant(b, .036, lambda p: V((-.7, 0, -.7)), lambda p: (.085, .035, .9), lambda p, n: (fluff(p, n), mix(fluff(p, n), SNOW, .4)), ['hips'], lift=.045, blunt=.3)
    count += plant(h, .032, lambda p: V((-1, 0, -.25)), lambda p: (.07, .03, .9), lambda p, n: (face(p, n), mix(face(p, n), SNOW, .3)), ['head'], lambda p, n: p.x < .24 or p.z > .82, lift=.036, blunt=.3)
    horn = lambda p, n: mix(SLATE, DUSK, .35); nail = lambda p, n: mix(ICE, SNOW, .3)
    for s, y in (('L', 1), ('R', -1)):
        take(solid(limb([((-.04, .1 * y, .2), .04), ((-.03, .11 * y, .06), .03)]), .012, 2, .4), 'leg' + s, horn, 1)
        for tx, ty in ((.17, .115 * y), (.13, .2 * y), (.13, .03 * y), (-.12, .11 * y)): take(solid(limb([((-.03, .11 * y, .045), .032), ((tx, ty, .024), .024)]), .011, 2, .35), 'leg' + s, horn, 1)
        # a real little wing: an arm of down, two rows of short feathers, and under them the first ones that mean it
        arm = ['wing' + s, 'palm' + s, 'fing' + s]; at = lambda t: V((.045, .185 * y, .455)).lerp(V((.0, .262 * y, .355)), t * 2) if t < .5 else V((.0, .262 * y, .355)).lerp(V((-.052, .296 * y, .235)), t * 2 - 1)
        dusk = lambda p, n: mix(fluff(p, n), mix(SLATE, DUSK, .45), smooth(.42, .26, p.z))
        w = take(solid(limb([((.045, .180 * y, .455), .058), ((.0, .252 * y, .360), .056), ((-.045, .286 * y, .255), .040), ((-.062, .296 * y, .215), .022)]), .013, 4, .5), arm, lambda p, n: dusk(p, n) * .85)
        count += plant(w, .030, lambda p: V((-.45, .15 * y, -1)), lambda p: (.075, .034, .9), lambda p, n: (dusk(p, n), mix(dusk(p, n), SNOW, .35)), arm, lift=.030, blunt=.35)
        for row, (n_, L0, L1, B, c0, c1, off) in enumerate(((8, .150, .235, .070, mix(INK, SLATE, .45), ICE, .012), (7, .100, .140, .062, mix(SLATE, DUSK, .35), SNOW, .030))):
            for i in range(n_):
                t = i / (n_ - 1); q = at(.34 + .66 * t); d = V((-1, .10 * y, -.42)).lerp(V((-.34, .26 * y, -1)), smooth(0, 1, t)); up = V((-.12, y, .22))
                feather(q + up.normalized() * off, d, up, L0 + (L1 - L0) * math.sin(math.pi * (.22 + .62 * t)), B, c0, c1, [('palm' + s, 1)] if t < .45 else [('palm' + s, 1 - smooth(.45, .8, t)), ('fing' + s, smooth(.45, .8, t))], 6, .07, .55, 0, .25)
    take(solid(limb([((.25, 0, .70), .058), ((.33, 0, .69), .036), ((.44, 0, .665), .008)]), .011, 3, .5), 'head', lambda p, n: mix(SLATE, ICE, smooth(.34, .44, p.x)), 1)
    take(solid(limb([((.25, 0, .662), .042), ((.32, 0, .658), .026), ((.40, 0, .65), .006)]), .011, 3, .5), 'jaw', lambda p, n: mix(SLATE, ICE, smooth(.34, .42, p.x)), 1)
    for i in range(5): u = i / 2 - 1; feather(V((.05, .035 * u, .87 - .01 * abs(u))), V((-.45, .5 * u, 1)), V((1, .2 * u, .3)), .17 - .04 * abs(u), .034, ICE, ROSE, [('crest', 1)], 6, .35, .4, 0, .2)
    for i in range(5): u = i / 2 - 1; feather(V((-.29, .04 * u, .38)), V((-1, .5 * u, .35)), V((-.3, 0, 1)), .15, .05, PEARL, SLATE, [('tail1', 1)], 5, .1, .6, 0, .3)

skin = bpy.data.meshes.new('skin'); skin.from_pydata([tuple(p) for p in P], [], F); body = bpy.data.objects.new(NAME, skin); bpy.context.collection.objects.link(body)
uv = skin.uv_layers.new(name='UVMap'); col = skin.color_attributes.new('Col', 'BYTE_COLOR', 'POINT')
li = np.empty(len(skin.loops), int); skin.loops.foreach_get('vertex_index', li); uv.data.foreach_set('uv', np.array(UV, float)[li].ravel()); col.data.foreach_set('color', np.c_[np.clip(np.array(C, float), 0, 1), np.ones(len(C))].ravel())
skin.color_attributes.active_color = col; skin.polygons.foreach_set('use_smooth', [True] * len(skin.polygons)); skin.normals_split_custom_set_from_vertices([tuple(n) for n in NR])


def mat(name, hexcol):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = [*lin(hexcol), 1]; m.use_backface_culling = name != 'skin'; return m


sm = mat('skin', 'ffffff'); vc = sm.node_tree.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; sm.node_tree.links.new(vc.outputs[0], sm.node_tree.nodes['Principled BSDF'].inputs['Base Color']); skin.materials.append(sm)
PARTS = [(body, None)]
sys.path.insert(0, HERE); import beast_kit; from beast_kit import orb; beast_kit.PARTS = PARTS   # the eye of every beast is drawn the same way


def part(o, m, bone): o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); PARTS.append((o, bone)); return o
def ball(p, s, rot=(0, 0, 0), seg=18):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg * 2 // 3, location=p, rotation=rot); o = bpy.context.object; o.scale = s; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return o
def shard(p, d, length, r, bone, name='gem', col='8fe2ff', sides=6):
    """A six-sided crystal with an uneven point."""
    d = V(d).normalized(); bpy.ops.mesh.primitive_cylinder_add(vertices=sides, radius=r, depth=1); o = bpy.context.object
    for v in o.data.vertices: top = v.co.z > 0; k = .3 if top else .8; v.co = V((v.co.x * k + (.3 * r if top else 0), v.co.y * k, (v.co.z + .5) * length * .8))
    bm = o.data; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y'); o.location = p; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    part(o, mat(name, col), bone); o.data.polygons.foreach_set('use_smooth', [False] * len(o.data.polygons)); return o


if CHICK:
    for y in (1, -1):
        r = (0, 0, y * .72); e = V((.232, .115 * y, .735)); f = V((math.cos(.72), math.sin(.72) * y, 0))
        orb(e + f * .010, y, .72, (.036, .062, .070), '4fcaf6', pupil=(.32, .42), rim='12141f', inn=.003)
else:
    # ---- eyes, the splinter of the Core, frost that grows when he wakes, the red thread ----
    for y in (1, -1):
        r = (0, 0, y * 1.12); e = V((.195, .092 * y, 2.572))
        if not NANO:
            f = V((math.cos(1.12), math.sin(1.12) * y, 0)); orb(e + f * .008, y, 1.12, (.036, .054, .048), '4fcaf6', iris=(.80, .82), pupil=(.30, .42), rim='12141f', inn=.004)
        else: part(ball(e + V((.01, 0, 0)), (.022, .066, .017), r), mat('iris', '9df0ff'), 'eyes')
    core = V((.335, 0, 1.80)); shard(core + V((0, 0, -.13)), (-.02, 0, 1), .27, .058, 'chest'); shard(core + V((-.02, .06, -.09)), (-.02, .30, 1), .16, .032, 'chest'); shard(core + V((-.02, -.06, -.07)), (-.02, -.34, 1), .13, .028, 'chest')
    for y in (1, -1):
        for i, (x, h, l) in enumerate(((-.02, .1, .30), (-.10, .05, .24), (.05, .06, .2))): shard((x, (.19 + .02 * i) * y, 1.95), (x * 1.2 - .15, .75 * y, 1.1 - .2 * i), l, .042, 'wake1', 'gem', 'bdf0ff')
    shard((.08, 0, 2.63), (-.35, 0, 1), .2, .03, 'wake2', 'gem', 'bdf0ff')
    for y in (.05, -.05): shard((.07, y, 2.62), (-.5, y * 8, 1), .14, .022, 'wake2', 'gem', 'bdf0ff')
    red = mat('cloth', 'd3263a')
    for z in (.345, .325, .305): bpy.ops.mesh.primitive_torus_add(major_radius=.042, minor_radius=.011, major_segments=16, minor_segments=6, location=(-.012 - (.345 - z) * .1, .17, z)); part(bpy.context.object, red, 'shinL')
    for k, (dz, dy, bone) in enumerate(((0, .02, 1), (-.05, -.015, 1))):
        pts = [V((-.05, .17 + dy, .325)), V((-.13, .18 + dy * 2, .31 + dz * .5)), V((-.21, .19 + dy * 2, .27 + dz)), V((-.29, .195 + dy * 3, .25 + dz)), V((-.36, .2 + dy * 3, .2 + dz))]; vs, fs = [], []
        for i, p in enumerate(pts): h = .017 * (1.25 - i * .14); vs += [p + V((0, .003, h)), p + V((0, -.003, -h))]
        for i in range(len(pts) - 1): a = i * 2; fs += [(a, a + 2, a + 3, a + 1), (a, a + 1, a + 3, a + 2)]
        me = bpy.data.meshes.new('t'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(o); part(o, red, 'thread')

# ---- skeleton and weights ----
bpy.ops.object.armature_add(); arm = bpy.context.object; arm.name = 'Rig'; bpy.ops.object.mode_set(mode='EDIT'); eb = arm.data.edit_bones; eb.remove(eb[0])
for n in BONES: b = eb.new(n); b.head, b.tail = BONES[n][1], BONES[n][2]
for n, (q, *_ ) in BONES.items():
    if q: eb[n].parent = eb[q]
bpy.ops.object.mode_set(mode='OBJECT')
for o, bone in PARTS:
    groups = {}
    for v in o.data.vertices:
        ws = W[v.index] if bone is None else ([('shinL', 1)] if v.co.x > -.06 else [('cloth1', 1)] if v.co.x > -.2 else [('cloth2', 1)]) if bone == 'thread' else [(bone, 1)]
        for n, x in ws: (groups.get(n) or groups.setdefault(n, o.vertex_groups.new(name=n))).add([v.index], float(x), 'REPLACE')
    o.parent = arm; o.modifiers.new('Armature', 'ARMATURE').object = arm
tmp = os.path.join(HERE, '..', 'node_modules', '.' + NAME + '.glb')
bpy.ops.export_scene.gltf(filepath=tmp, export_yup=True, export_animations=False, export_vertex_color='MATERIAL')
d = bytearray(open(tmp, 'rb').read()); os.remove(tmp); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); at = 28 + n
for a in j['accessors']:   # fewer distinct numbers pack better: 1/8192 m is far below a pixel
    if a['componentType'] != 5126 or a['type'] == 'MAT4': continue
    v = j['bufferViews'][a['bufferView']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; o = at + v.get('byteOffset', 0) + a.get('byteOffset', 0); x = np.frombuffer(d, '<f4', a['count'] * k, o).copy()
    if a['type'] in ('VEC2', 'VEC4'): q = np.round(x * 255) / 255 if a['type'] == 'VEC4' else np.round(x * 512) / 512
    else: q = np.round(x * 4096) / 4096 if abs(np.linalg.norm(x[:3]) - 1) > 1e-3 else np.round(x * 256) / 256
    d[o:o + len(x) * 4] = q.astype('<f4').tobytes()
dst = os.path.join(HERE, '..', 'src', 'assets', 'models', NAME + '.glb.gz'); open(dst, 'wb').write(gzip.compress(bytes(d), 9, mtime=0))
print('BUILT', NAME, 'feathers', count, 'skin', len(P), 'verts', len(F), 'tris', 'raw', len(d) // 1024, 'KB gz', os.path.getsize(dst) // 1024, 'KB', [p['material'] for m in j['meshes'] for p in m['primitives']].__len__(), 'parts')
