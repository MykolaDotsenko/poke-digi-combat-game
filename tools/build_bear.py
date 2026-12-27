"""Builds Medobir, the bear who keeps the wild hives of the old wood, as a rigged GLB.  Needs: pip install bpy

Usage: python tools/build_bear.py -- medobir|medobir3|burmyk
Colour comes with each point. uv.y = what the skin is: 0 fur, 1 nose, pads and bare skin, 2 plate, 3 blade, 4 claw, 5 lock. uv.x = length of the fur (0..1), or how far along the blade or lock.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beast_kit import *
from fur_locks import grow
from beast_style import comb as brush_out, cuff, ear, lock, paw as toes

NAME = sys.argv[sys.argv.index('--') + 1]; NANO = NAME.endswith('3'); CUB = NAME == 'burmyk'
begin()
# chestnut with honey at the tips of the hair, a chest the colour of wax
UMBER, CHEST, RUST, HONEY, WAX, CREAM, SKIN = map(lin, ('2c1712', '6e3a20', '9a5626', 'd98f34', 'f0c878', 'f6e3bd', '2a1a1c'))
IRON, BRONZE, GOLD, GLOW = map(lin, ('24140f', '8a4c1c', 'f0b450', 'ffcf6a'))
BIRCH, SCAR, LINDEN, HOOP = 'efe6d6', '2b2327', 'c98a4a', '6b3d22'
SIDES = (('L', 1), ('R', -1))
tipped = lambda c, t, ridge, p: mix(c, mix(c, HONEY, .42), smooth(.45, 1, t)) * (1 - .24 * smooth(.25, .0, ridge) * smooth(.1, .5, t))


def eye(e, y, turn, k, bone, tilt=.22, tall=.036):
    """Small, round and calm, deep under the brow."""
    f = V((math.cos(turn), math.sin(turn) * y, 0)); r = (tilt * -y, 0, turn * y); e = V(e)
    part(ball(e - f * .004 * k, (.024 * k, .052 * k, (tall + .003) * k), r), mat('dark', '160e12'), bone)
    orb(e + f * .003 * k, y, turn, (.024, .044, tall), 'f0a22c', bone, k, tilt, (.86, .92), (.32, .46), '160e12', .003)


def hexagon(at, out, r, thick, m, bone, up=(0, 0, 1)):
    """A cell of the comb: six straight walls."""
    at, out = V(at), V(out).normalized(); side = V(up).cross(out).normalized(); top = out.cross(side)
    pts = [at + side * r * math.cos(a) + top * r * math.sin(a) for a in (math.pi / 6 + k * math.pi / 3 for k in range(7))]
    for a, b in zip(pts, pts[1:]): part(tube([a, b], thick, 7), m, bone); part(ball(a, thick, seg=8), m, bone)


if not CUB:
    BONES |= {
        'hips': (None, (-.03, 0, 1.08), (-.02, 0, 1.24)), 'spine': ('hips', (-.02, 0, 1.24), (.0, 0, 1.48)), 'chest': ('spine', (.0, 0, 1.48), (.04, 0, 1.82)), 'head': ('chest', (.08, 0, 1.90), (.19, 0, 2.16)),
        'jaw': ('head', (.18, 0, 2.005), (.46, 0, 1.955)), 'eyes': ('head', (.24, 0, 2.15), (.34, 0, 2.15)), 'crest': ('head', (.05, 0, 2.24), (.03, 0, 2.36)),
        'tail1': ('hips', (-.28, 0, 1.06), (-.40, 0, 1.00)),
        'cloth1': ('hips', (-.02, .335, 1.12), (-.02, .385, .98)), 'cloth2': ('cloth1', (-.02, .385, .98), (-.02, .395, .80)),
    }
    for s, y in SIDES:
        BONES |= {'arm' + s: ('chest', (.01, .335 * y, 1.74), (-.02, .490 * y, 1.40)), 'fore' + s: ('arm' + s, (-.02, .490 * y, 1.40), (.08, .575 * y, 1.045)), 'hand' + s: ('fore' + s, (.08, .575 * y, 1.045), (.12, .610 * y, .84)),
                  'leg' + s: ('hips', (.0, .185 * y, 1.04), (.105, .235 * y, .62)), 'shin' + s: ('leg' + s, (.105, .235 * y, .62), (-.055, .245 * y, .225)), 'foot' + s: ('shin' + s, (-.055, .245 * y, .225), (.15, .265 * y, .04))}
    GIRTH |= {'hips': .30, 'spine': .31, 'chest': .34, 'head': .24, 'jaw': .07, 'crest': .07, 'tail1': .09}
    for s in 'LR': GIRTH |= {'arm' + s: .145, 'fore' + s: .135, 'hand' + s: .11, 'leg' + s: .185, 'shin' + s: .115, 'foot' + s: .10}

    # a barrel: the belly goes ahead of everything, the hump lies between the shoulders
    trunk = [((-.04, 0, 1.06), (.225, .270, .16)), ((.010, 0, 1.20), (.262, .288, .15)), ((.040, 0, 1.36), (.290, .306, .16)), ((.040, 0, 1.53), (.292, .336, .17)), ((.015, 0, 1.69), (.278, .366, .15)), ((.0, 0, 1.82), (.235, .290, .13)), ((.055, 0, 1.96), (.205, .215, .13))]
    body = limb(trunk)[::2] + [((-.135, 0, 1.76), (.150, .235, .150))] + [((.150, .115 * y, 1.60), (.125, .140, .125)) for y in (1, -1)]
    HEAD = [((.115, 0, 2.140), (.215, .236, .186)), ((.205, 0, 2.165), (.130, .165, .120)), ((.215, 0, 2.225), (.085, .130, .055))]
    for y in (1, -1): HEAD += [((.115, .158 * y, 2.055), (.130, .100, .104)), ((.268, .082 * y, 2.208), (.052, .066, .026), (.16 * y, .40, .30 * y))]
    snout = limb([((.255, 0, 2.082), (.125, .136, .096)), ((.335, 0, 2.068), (.090, .112, .076)), ((.392, 0, 2.060), (.058, .092, .066))]) + [((.390, .046 * y, 2.034), (.054, .050, .044)) for y in (1, -1)]
    for s, y in SIDES:
        body += limb([((.0, .325 * y, 1.735), (.170, .150, .165)), ((-.005, .420 * y, 1.57), (.132, .122, .14)), ((-.02, .492 * y, 1.41), (.096, .092, .10)), ((.015, .525 * y, 1.27), (.126, .116, .14)), ((.075, .572 * y, 1.075), (.088, .086, .08))])
        body += limb([((-.02, .175 * y, 1.02), (.212, .165, .18)), ((.035, .208 * y, .82), (.168, .138, .15)), ((.092, .232 * y, .64), (.106, .100, .10)), ((.030, .240 * y, .47), (.102, .090, .11)), ((-.030, .244 * y, .33), (.076, .072, .08)), ((-.050, .246 * y, .23), (.066, .062, .06))])
    ALL = ['hips', 'spine', 'chest', 'head'] + [b + s for s in 'LR' for b in ('arm', 'fore', 'leg', 'shin')]
    HEADZ = 1.95

    def fur(p, n):
        x, y, z = p; ay = abs(y); s = 1 if y > 0 else -1; arm = ay > .36 and .95 < z < 1.80; c = mix(CHEST, UMBER, smooth(.10, -.16, x) * .55)
        if arm:
            c = mix(CHEST, RUST, smooth(.1, .8, n.y * s) * .35 + .25 * smooth(-.2, .8, n.z)); c = mix(c, UMBER, smooth(1.36, 1.10, z) * .82)
        elif z > HEADZ and ay < .36:
            c = mix(CHEST, RUST, .45 * smooth(2.10, 2.26, z)); c = mix(c, UMBER, smooth(.075, .02, ay) * smooth(2.17, 2.27, z) * .5)
            muzzle = smooth(.200, .285, x + .35 * (2.12 - z) - .25 * ay) * smooth(2.175, 2.120, z); c = mix(c, WAX, muzzle * .92)                                        # a muzzle of wax
            c = mix(c, UMBER, smooth(.056, .020, ay) * smooth(.27, .33, x) * smooth(2.10, 2.14, z) * .55)                                                              # bridge of the nose
            c = mix(c, UMBER, smooth(.060, .026, V(((x - .290) * .7, (ay - .118) * .8, z - 2.148)).length) * .85)                                                      # shade round the eye
            c = mix(c, WAX, smooth(.034, .016, V(((x - .290) * .5, (ay - .090) * .8, z - 2.232)).length) * .85)                                                        # a pale brow
        else:
            belly = smooth(.10, .24, x - ay * .55) * smooth(.98, 1.12, z) * smooth(1.62, 1.44, z); c = mix(c, RUST, belly * .75)
            run = 1.70 - .115 * math.exp(-((y + .150) / .036) ** 2) - .185 * math.exp(-((y - .015) / .042) ** 2) - .085 * math.exp(-((y - .165) / .034) ** 2) - .10 * ay
            c = mix(c, WAX, smooth(run - .010, run + .010, z) * smooth(.06, .14, x) * smooth(.30, .22, ay))                                                          # honey that once ran down his chest and bleached it
            if z < .95: c = mix(c, UMBER, smooth(.66, .30, z) * .85)
        return c
    def length(p, n):
        x, y, z = p; ay = abs(y)
        if z > HEADZ and ay < .36: return .05 + .45 * smooth(.20, .02, x) * smooth(2.30, 2.08, z)
        if ay > .36 and z > .95: return .50
        if abs(z - 1.13) < .075: return .10                      # flat under the rope
        return .80 if z > 1.0 else .55
    plate = lambda p, n: mix(IRON, BRONZE, .15 + .45 * smooth(-.2, .8, n.x) + .25 * smooth(0, 1, n.z))
    skin = plate if NANO else fur; K = 2 if NANO else 0

    def comb(p, n):
        """The way the coat lies: back from the nose, over the hump, down the belly and along every limb."""
        x, y, z = p; s = 1 if y > 0 else -1; ay = abs(y)
        if z > HEADZ and ay < .36: return V((-1, .62 * s * smooth(.02, .1, ay), -.60 if z < 2.10 else .06))
        if ay > .36 and z > .95: return V((-.34, .16 * s, -1)) if z > 1.40 else V((-.50, .16 * s, -.85))
        if z > 1.74: return V((-.50 if x < .05 else .30, .75 * s * smooth(.0, .10, ay), -.85))
        if z < 1.02: return V((-.50, .08 * s, -.9))
        return V((-.22 if x < .05 else .10, .30 * s * smooth(.0, .12, ay), -1))
    def longs(p, n):
        x, y, z = p; ay = abs(y); out = n.y * (1 if y > 0 else -1); back = -n.x
        if z > HEADZ and ay < .36:
            if x > .20 or z > 2.27: return 0
            return max(.21 * smooth(2.18, 2.08, z) * smooth(.24, .12, x) * smooth(.07, .13, ay), .15 * smooth(.02, -.06, x))
        if ay > .36 and z > .95:
            if z > 1.50: return .21 * smooth(.0, .6, out + .5 * back)
            if z > 1.12: return .185 * smooth(.15, .8, .7 * back + .5 * out)
            return 0
        if z > 1.60: return .24 * smooth(1.90, 1.82, z) * max(smooth(.24, .31, ay), smooth(.05, -.05, x))
        if z > 1.22: return .19 * smooth(.25, .8, back) + .17 * smooth(.30, .8, n.x) * smooth(1.54, 1.44, z) + .15 * smooth(.4, .9, out)
        if z > .98: return .16 * smooth(.35, .85, back) * smooth(1.04, .99, z)
        if z > .34: return .165 * smooth(.25, .8, .8 * back + .4 * out) * smooth(.34, .48, z)
        return 0

    o = solid(body, .0145, 9, .5); h = solid(HEAD + snout, .0095, 5, .55)
    if not NANO:
        SIDE = dict(near=tipped, wide=.40, gap=.30)
        brush_out(o, 260, longs, comb, fur, ALL, seed=3, lift=lambda p, n: .14 if n.x > .3 else .26, fall=.5, **SIDE)
        brush_out(o, 60, lambda p, n: .30 * smooth(1.78, 1.84, p.z) * smooth(2.06, 2.0, p.z) * (1 if abs(p.y) < .33 else 0) * (1 - .45 * smooth(.05, .15, p.x)), comb, fur, ['chest', 'head'], near=tipped, seed=11, lift=.38, wide=.36, gap=.25, fall=.55)
        brush_out(h, 48, longs, comb, fur, ['head', 'chest'], near=tipped, seed=5, lift=.34, wide=.38, gap=.28, power=9)
    take(o, ALL, skin, K, 6, length, 5); skull = len(P); take(h, ['head', 'chest'], skin, K, 9, length, 2)
    for i in range(skull, len(P)):   # only the nape may follow the chest
        q = P[i]; nape = smooth(2.06, 1.96, q.z) * smooth(.18, .06, q.x); w = {n: x * (nape if n == 'chest' else 1) for n, x in W[i]}; w['head'] = w.get('head', 0) + 1e-4; t = sum(w.values()); W[i] = [(n, x / t) for n, x in w.items() if x > .004 * t]
    # ---- nose and jaw ----
    take(solid([((.448, 0, 2.102), (.038, .070, .038)), ((.463, .030, 2.088), (.022, .029, .026)), ((.463, -.030, 2.088), (.022, .029, .026)), ((.453, 0, 2.054), (.012, .009, .026))], .0070, 3, .7), 'head', lambda p, n: IRON if NANO else SKIN * .55, 1, mark=lambda p, n: 0)
    take(solid(limb([((.185, 0, 1.988), (.105, .124, .058)), ((.290, 0, 1.970), (.080, .092, .042)), ((.374, 0, 1.978), (.040, .060, .029))]), .0090, 4, .6), 'jaw', plate if NANO else lambda p, n: mix(WAX, RUST, .20), K, mark=lambda p, n: .10)
    part(ball((.306, 0, 2.000), (.106, .076, .013)), mat('mouth', '6a2430'), 'jaw'); part(ball((.324, 0, 2.010), (.076, .046, .010)), mat('tongue', 'd9707e'), 'jaw')
    for y in (1, -1):
        for x, w, l in ((.402, .058, .044),): part(tube([(x, w * y, 2.022), (x + .002, w * y, 2.022 - l * .6), (x - .003, w * .96 * y, 2.022 - l)], [.0105, .0080, .0015], 7), mat('teeth', 'fff6e2'), 'head')
        for x, w, l in ((.376, .050, .030),): part(tube([(x, w * y, 1.990), (x + .002, w * y, 1.990 + l * .6), (x - .002, w * y, 1.990 + l)], [.0095, .0070, .0015], 7), mat('teeth', 'fff6e2'), 'jaw')
    # ---- round ears, one of them nicked by a bee that was never forgiven ----
    for s, y in SIDES:
        E = V((.040, .212 * y, 2.312)); face_ = V((.86, .46 * y, .10)).normalized()
        def shell(p, n):
            d = (p - E); r = (d - face_ * d.dot(face_)).length
            return plate(p, n) if NANO else mix(mix(CHEST, UMBER, smooth(.03, .075, r)), WAX * .82, smooth(.25, .6, n.dot(face_)) * smooth(.062, .048, r))
        o = solid([(E, (.030, .084, .080), (0, -.10, .49 * y)), (E - V((.004, .050 * y, .050)), (.036, .062, .050), (0, 0, .49 * y))], .0085, 4, .6)
        for v in o.data.vertices:   # a cup: the middle is pressed in
            d = v.co - E; r = (d - face_ * d.dot(face_)).length
            if d.dot(face_) > 0: v.co -= face_ * .026 * smooth(.066, .020, r)
        take(o, 'crest', shell, K, mark=lambda p, n: .12)
        line = (E - V((-.012, .02 * y, .062)),)
        if not NANO:
            for u, l in ((-.30, .034), (.05, .046), (.36, .034)):
                q = line[0] + V((.014, u * .080 * y, .012)); lock((q, q + V((.034, .004 * y, l * .4)), q + V((.034, .012 * y, l * .75)), q + V((.012, .020 * y, l))), (1, 0, .2), .020, lambda t, r: mix(RUST, WAX, t), [('crest', 1)], rings=5)
    # ---- a tail nobody is allowed to mention ----
    t = solid([((-.285, 0, 1.055), (.085, .080, .075)), ((-.345, 0, 1.035), (.060, .058, .055))], .012, 5, .55)
    if not NANO: brush_out(t, 16, lambda p, n: .12, lambda p, n: V((-1, .2 * (1 if p.y > 0 else -1), -.5)), fur, ['hips', 'tail1'], near=tipped, seed=9, lift=.3, wide=.42, gap=.28, fall=.3)
    take(t, ['hips', 'tail1'], skin, K, 5, lambda p, n: .8, 2)
    # ---- paws: shovels ----
    for s, y in SIDES:
        sock = plate if NANO else lambda p, n: mix(UMBER, CHEST, smooth(-.5, .9, n.z if p.z < .4 else n.x) * .5)
        nail = (lambda p, n: GLOW) if NANO else (lambda p, n: mix(lin('3a2a24'), lin('d8c39a'), .55 * smooth(-.2, .9, n.x + n.z))); own = dict(nail=nail, kind=K, pad=None if NANO else mat('nose', '3a2226'))
        toes((.080, .575 * y, 1.055), (.16, .15 * y, -1), (1, 0, .16), (0, 1 * y, .12), 1.46, 'hand' + s, sock, [(-.66, .080), (-.33, .100), (.0, .106), (.33, .100), (.66, .080)], r=.0300, palm=.066, spread=.090, thumb=0, claw=(1.25, .62), **own)
        take(solid(limb([((-.055, .245 * y, .235), (.064, .060, .056)), ((-.015, .250 * y, .135), (.068, .066, .056)), ((.060, .256 * y, .080), (.078, .080, .052))]), .011, 4, .6), 'foot' + s, sock, K, mark=lambda p, n: .30)
        toes((.035, .254 * y, .064), (1, .12 * y, -.02), (0, 1, 0), (0, 0, 1), 1.52, 'foot' + s, sock, [(-.62, .066), (-.31, .084), (.0, .090), (.31, .084), (.62, .066)], r=.0275, rise=.012, palm=.060, spread=.088, claw=(.8, .35), foot=True, **own)
        if not NANO:
            sleeve = lambda t, r: mix(mix(UMBER, CHEST, .35), HONEY, .42 * smooth(.35, 1, t)) * (.84 + .16 * r)
            cuff((-.045, .246 * y, .262), (.16, .02 * y, -1), (1, 0, 0), .066, 11, .135, .036, sleeve, [('shin' + s, .6), ('foot' + s, .4)], seed=4)
            cuff((.078, .572 * y, 1.085), (.1, .1 * y, -1), (0, y, 0), .080, 11, .115, .034, sleeve, [('fore' + s, .55), ('hand' + s, .45)], seed=3)
    # ---- eyes ----
    for y in (1, -1):
        if NANO: part(ball((.300, .116 * y, 2.150), (.022, .048, .018), (.30 * -y, 0, .64 * y)), mat('iris', 'ffcf5a'), 'eyes')
        else: eye((.290, .116 * y, 2.150), y, .64, 1.10, 'eyes')
    CORE = V((.330, 0, 1.560))
    if not NANO:
        # ---- birch bark round both forearms, tied with a red thread ----
        for s, y in SIDES:
            a, b = V((-.010, .505 * y, 1.355)), V((.066, .566 * y, 1.125)); d = b - a; q = d.normalized().to_track_quat('Z', 'Y')
            part(lathe(a, d, [(0, .118), (.02, .134), (.12, .138), (.21, .118), (.235, .124), (.242, .122)], 34, .013), mat('linen', BIRCH), 'fore' + s)
            for k in range(13):   # the dashes every birch writes on itself
                h, w, ang = .030 + .018 * (k % 11), .016 + .020 * ((k * .37) % 1), k * 2.4; r = .1375 - .30 * max(0, h - .13)
                pts = [a + d.normalized() * h + q @ V((math.cos(ang + u) * r, math.sin(ang + u) * r, 0)) for u in (-w * 6, -w * 2, w * 2, w * 6)]; part(tube(pts, [.0012, .0046, .0046, .0012], 5), mat('dark', SCAR), 'fore' + s)
            for h in (.050, .185):
                r = .141 - .30 * max(0, h - .13); part(tube([a + d.normalized() * h + q @ V((math.cos(u) * r, math.sin(u) * r, 0)) for u in (i / 28 * math.tau for i in range(29))], .0070, 6), mat('cloth', 'c22f2a'), 'fore' + s)
        # ---- a rope of bast, and the little linden tub that hangs on it ----
        ring = lambda dz, w: [V((.018 + (.288 + w) * math.cos(a), (.302 + w) * math.sin(a), 1.128 + dz - .016 * math.cos(a))) for a in (i / 44 * math.tau for i in range(45))]
        for k in (0, 1): part(tube([V((.018 + (.290 + .013 * math.cos(17 * a + k * math.pi)) * math.cos(a), (.304 + .013 * math.cos(17 * a + k * math.pi)) * math.sin(a), 1.128 + .017 * math.sin(17 * a + k * math.pi) - .016 * math.cos(a))) for a in (i / 170 * math.tau for i in range(171))], .0175, 6), mat('line', 'd2a468'), 'hips')
        tub = lathe((-.02, .398, 1.040), (0, .10, -1), [(0, .070), (.012, .086), (.075, .098), (.150, .096), (.215, .080), (.222, .010)], 30, .012); part(tub, mat('wood', LINDEN), 'cloth1')
        for h, r in ((.030, .094), (.185, .092)): part(tube([V((-.02, .398, 1.040)) + V((0, .10, -1)).normalized() * h + V((math.cos(a) * r, math.sin(a) * r, math.sin(a) * r * .10)) for a in (i / 26 * math.tau for i in range(27))], .0080, 6), mat('hoop', HOOP), 'cloth1')
        part(ball((-.02, .396, 1.044), (.083, .083, .026)), mat('gem', 'ffb52e'), 'cloth1')                       # it is full
        for x, l, w in ((.055, .115, .015), (.018, .070, .012), (-.075, .090, .013)): part(tube([(x, .396 + .082 * math.sqrt(max(.1, 1 - ((x + .02) / .083) ** 2)), 1.050), (x, .412 + .085 * math.sqrt(max(.1, 1 - ((x + .02) / .083) ** 2)), 1.030), (x, .414 + .098 * math.sqrt(max(.1, 1 - ((x + .02) / .1) ** 2)), 1.03 - l * .7), (x, .412 + .098 * math.sqrt(max(.1, 1 - ((x + .02) / .1) ** 2)), 1.03 - l)], [.010, w, w * .8, w * 1.05], 8), mat('gem', 'ffb52e'), 'cloth1')
        part(tube([(-.02, .322, 1.135), (-.02, .372, 1.110), (-.02, .390, 1.060)], .011, 6), mat('line', 'd2a468'), 'cloth1')
        # ---- on the chest one cell of the first comb ----
        hexagon(CORE, (1, 0, .10), .066, .0125, mat('wood', LINDEN), 'chest'); part(ball(CORE - V((.012, 0, 0)), (.022, .054, .054)), mat('gem', 'ffb52e'), 'chest')
        for y in (1, -1):   # and the cord that holds it goes over both shoulders
            part(tube([CORE + V((.0, .050 * y, .050)), (.300, .125 * y, 1.690), (.215, .200 * y, 1.800), (.080, .235 * y, 1.885), (-.090, .180 * y, 1.905), (-.200, .0, 1.880)], .0105, 7), mat('cloth', 'c22f2a'), 'chest')
    else:
        # ---- Stalesot: plates that close like a comb, thick where a bear is thick already ----
        cast = lambda p, n: mix(BRONZE, GOLD, .22 + .55 * smooth(-.4, .8, n.z)); edge = lambda c, t, sa, p: mix(BRONZE, GOLD, .2 + .8 * t); B = dict(near=edge, kind=3, flat=.30)
        o = solid(body, .022, 7, .5); h = solid(HEAD, .017, 4, .5)
        grow(o, 34, lambda p, n: .25 * smooth(1.80, 1.86, p.z) * smooth(2.06, 2.0, p.z) * (1 if abs(p.y) < .33 and p.x < .12 else 0), comb, cast, ['chest'], seed=11, lift=.60, wide=.30, gap=.24, bend=.5, droop=.5, **B)
        grow(o, 80, lambda p, n: longs(p, n) * 1.05 if p.z < 1.75 and (abs(p.y) > .36 or p.x < .02) else 0, comb, cast, ALL, seed=4, lift=.38, wide=.28, gap=.36, bend=.4, droop=.4, **B)
        grow(h, 18, lambda p, n: .20 * smooth(2.16, 2.08, p.z) * smooth(.18, .10, p.x) * smooth(.07, .13, abs(p.y)), comb, cast, ['head'], seed=6, lift=.5, wide=.28, gap=.24, bend=.4, droop=.35, power=9, **B)
        for q in (o, h): bpy.data.objects.remove(q)
        for s, y in SIDES:
            for d0, lay in (((-.05, -.50 * y, .85), 0), ((-.03, -.70 * y, .60), .100)):   # a hive's roof on each shoulder
                take(lathe((-.004, (.345 + lay) * y, 1.800 - lay * 1.10), d0, [(.110, .004), (.100, .08), (.060, .155), (-.02, .200), (-.085, .212), (-.100, .212)], 6, .018), 'arm' + s, cast, 2, mark=None)
            d = V((.10, .085 * y, -.355)); take(lathe(V((-.02, .490 * y, 1.40)) + d * .10, d, [(0, .140), (.02, .162), (.14, .166), (.25, .142), (.275, .152), (.29, .152)], 6, .018), 'fore' + s, cast, 2)
            d = V((-.16, .01 * y, -.395)); take(lathe(V((.105, .235 * y, .62)) + d * .06, d, [(0, .138), (.02, .150), (.14, .146), (.26, .118), (.29, .128), (.30, .128)], 6, .018), 'shin' + s, cast, 2)
            hexagon((.030, .668 * y, 1.255), (0, y, .15), .040, .008, mat('gem', 'ffb52e'), 'fore' + s); hexagon((.0, .535 * y, 1.845), (0, .6 * y, .8), .052, .010, mat('gem', 'ffb52e'), 'arm' + s, (1, 0, 0))
        take(solid([((.120, 0, 1.660), (.215, .320, .155)), ((.150, 0, 1.560), (.190, .270, .120)), ((.020, 0, 1.790), (.200, .285, .070))], .0135, 2, .5), ['chest'], cast, 2, 5)
        # belly: lames of the hive, each wider than the one above it
        for z, q in ((1.470, .318), (1.375, .326), (1.280, .322), (1.185, .312)): take(lathe((.040, 0, z), (.03, 0, -1), [(-.030, q - .020), (.0, q), (.066, q - .004), (.082, q + .008)], 44, .014, 1.05), ['spine', 'chest'] if z > 1.44 else ['spine', 'hips'] if z < 1.3 else ['spine'], cast, 2, 4)
        take(solid(limb([((.060, 0, 2.300), (.075, .075, .036)), ((.180, 0, 2.300), (.070, .085, .032)), ((.275, 0, 2.235), (.056, .062, .026)), ((.350, 0, 2.160), (.056, .048, .022)), ((.430, 0, 2.130), (.036, .036, .018))])[::2], .0085, 2, .55), 'head', cast, 2)
        for y in (1, -1):
            take(solid(limb([((.262, .074 * y, 2.222), (.034, .036, .020)), ((.200, .150 * y, 2.235), (.036, .032, .020)), ((.095, .205 * y, 2.235), (.032, .024, .018))]), .0085, 2, .55), 'head', cast, 2)
            take(solid([((.150, .200 * y, 2.055), (.090, .034, .062), (0, 0, -.25 * y))], .0085, 2, .55), 'head', cast, 2)
        C0 = V((.352, 0, 1.600))
        for dy, dz, r in ((0, 0, .058), (.104, .060, .050), (-.104, .060, .050), (.104, -.062, .050), (-.104, -.062, .050)):
            q = C0 + V((-.35 * abs(dy) - .05 * abs(dz), dy, dz)); hexagon(q, (1, dy * 2.4, .10), r, .0095, mat('gem', 'ffb52e'), 'chest')
        part(ball(C0 - V((.010, 0, 0)), (.022, .042, .042)), mat('gem', 'ffb52e'), 'chest')
else:
    # First stage: a ball with ears.
    BONES |= {
        'hips': (None, (-.17, 0, .22), (-.03, 0, .24)), 'chest': ('hips', (-.03, 0, .24), (.10, 0, .27)), 'head': ('chest', (.11, 0, .31), (.16, 0, .53)), 'eyes': ('head', (.27, 0, .49), (.37, 0, .49)), 'jaw': ('head', (.24, 0, .385), (.39, 0, .365)),
        'crest': ('head', (.12, 0, .64), (.08, 0, .72)), 'tail1': ('hips', (-.31, 0, .25), (-.37, 0, .27)), 'tail2': ('tail1', (-.37, 0, .27), (-.40, 0, .29)), 'tail3': ('tail2', (-.40, 0, .29), (-.42, 0, .31))}
    for s, y in SIDES: BONES |= {'legF' + s: ('chest', (.10, .130 * y, .19), (.115, .140 * y, .04)), 'legB' + s: ('hips', (-.17, .130 * y, .18), (-.15, .145 * y, .04)), 'ear' + s: ('head', (.10, .13 * y, .60), (.09, .18 * y, .70))}
    GIRTH |= {'hips': .19, 'chest': .19, 'head': .23, 'tail1': .05, 'tail2': .04, 'tail3': .04}
    for s in 'LR': GIRTH |= {'legF' + s: .072, 'legB' + s: .078, 'ear' + s: .05}
    body = [((-.14, 0, .250), (.185, .178, .165)), ((.0, 0, .255), (.175, .165, .155)), ((.10, 0, .290), (.150, .152, .15))]
    for _, y in SIDES: body += limb([((.095, .115 * y, .20), .082), ((.11, .135 * y, .07), .064)]) + limb([((-.17, .118 * y, .19), (.10, .080, .09)), ((-.165, .140 * y, .07), .066)])
    head = [((.155, 0, .490), (.190, .196, .168)), ((.225, .092, .415), (.100, .092, .085)), ((.225, -.092, .415), (.100, .092, .085))] + limb([((.28, 0, .425), (.085, .084, .064)), ((.365, 0, .418), (.050, .058, .046))])
    CB = ['hips', 'chest'] + [b + s for s in 'LR' for b in ('legF', 'legB')]
    def pup(p, n):
        x, y, z = p; ay = abs(y)
        if z > .365 and x > -.02:
            c = mix(CHEST * 1.15, RUST, .55 * smooth(.50, .64, z)); c = mix(c, WAX, smooth(.235, .300, x + .35 * (.47 - z) - .2 * ay) * smooth(.500, .455, z) * .95)
            c = mix(c, UMBER, smooth(.064, .030, V(((x - .290) * .6, (ay - .108) * .8, z - .490)).length) * .6); return mix(c, WAX, smooth(.036, .016, V(((x - .31) * .5, ay - .080, z - .590)).length) * .9)
        c = mix(CHEST * 1.15, RUST, smooth(.05, .9, n.z) * .5); run = .285 - .045 * math.exp(-((y - .01) / .020) ** 2) - .025 * math.exp(-((y + .06) / .016) ** 2) - .03 * math.exp(-((y - .075) / .016) ** 2); c = mix(c, WAX, smooth(run - .006, run + .006, z) * smooth(.12, .17, x)); return mix(c, UMBER, smooth(.15, .05, z) * .8)
    def pull(p, n):
        s = 1 if p.y > 0 else -1; return V((-1, .8 * s * smooth(.02, .1, abs(p.y)), -.55)) if p.z > .365 and p.x > -.02 else V((-.65, .3 * s, -.7))
    o = solid(body, .0110, 6, .7); h = solid(head, .0105, 5, .7)
    brush_out(o, 90, lambda p, n: (.105 if p.x > .03 else .095) * smooth(.12, .18, p.z), pull, pup, CB, near=tipped, seed=2, lift=.34, wide=.46, gap=.32)
    brush_out(h, 50, lambda p, n: .105 * smooth(.17, .08, p.x) * smooth(.62, .52, p.z) + .10 * smooth(.055, .02, abs(p.y)) * smooth(.60, .64, p.z), pull, pup, ['head'], near=tipped, seed=4, lift=.40, wide=.42, gap=.30)
    take(o, CB, pup, 0, 6, lambda p, n: .9, 4); take(h, 'head', pup, 0, 6, lambda p, n: .20 + .6 * smooth(.26, .10, p.x))
    take(solid([((.408, 0, .446), (.026, .042, .026)), ((.418, .017, .437), .017), ((.418, -.017, .437), .017)], .006, 3, .7), 'head', lambda p, n: SKIN * .5, 1, mark=lambda p, n: 0)
    take(solid(limb([((.24, 0, .378), (.060, .068, .028)), ((.34, 0, .370), (.040, .042, .020))]), .0075, 4, .6), 'jaw', lambda p, n: mix(WAX, RUST, .15), 0, mark=lambda p, n: .1)
    part(ball((.310, 0, .386), (.064, .036, .009)), mat('mouth', '6a2430'), 'jaw'); part(ball((.330, 0, .392), (.050, .024, .007)), mat('tongue', 'e0808c'), 'jaw')
    for y in (1, -1): part(tube([(.366, .026 * y, .396), (.367, .026 * y, .386), (.365, .025 * y, .378)], [.0065, .005, .001], 7), mat('teeth', 'fff6e2'), 'head')
    for s, y in SIDES:
        E = V((.090, .175 * y, .655)); face_ = V((.86, .46 * y, .10)).normalized()
        def shell(p, n):
            d = (p - E); r = (d - face_ * d.dot(face_)).length
            return mix(mix(CHEST, UMBER, smooth(.02, .062, r)), WAX * .85, smooth(.25, .6, n.dot(face_)) * smooth(.050, .038, r))
        o = solid([(E, (.025, .070, .068), (0, -.10, .49 * y)), (E - V((.0, .040 * y, .045)), (.030, .050, .042), (0, 0, .49 * y))], .0075, 4, .6)
        for v in o.data.vertices:
            d = v.co - E; r = (d - face_ * d.dot(face_)).length
            if d.dot(face_) > 0: v.co -= face_ * .020 * smooth(.054, .016, r)
        take(o, 'ear' + s, shell, 0, mark=lambda p, n: .12)
        for b_, x, w in (('legF', .110, .142), ('legB', -.150, .148)): toes((x - .02, w * y, .046), (1, .12 * y, -.02), (0, 1, 0), (0, 0, 1), .84, b_ + s, lambda p, n: mix(UMBER, CHEST, smooth(-.3, .9, n.z) * .55), [(-.60, .050), (-.2, .064), (.2, .064), (.60, .050)], r=.032, rise=.012, palm=.064, spread=.074, nail=lambda p, n: lin('4a3830'), claw=(.55, .35), foot=True)
    t = solid([((-.315, 0, .255), .048), ((-.365, 0, .272), .044), ((-.40, 0, .29), .030)], .0100, 4, .7); brush_out(t, 16, lambda p, n: .070, lambda p, n: V((-1, .2 * (1 if p.y > 0 else -1), .3)), pup, ['hips', 'tail1', 'tail2', 'tail3'], near=tipped, seed=8, lift=.34, wide=.5, gap=.30, power=5); take(t, ['hips', 'tail1', 'tail2', 'tail3'], pup, 0, 5, lambda p, n: .8, 2)
    for y in (1, -1): eye((.300, .106 * y, .490), y, .58, 1.22, 'eyes', .10, .050)
    # a collar of bast with one cell of the comb
    part(tube([V((.110 + .170 * math.cos(a), .172 * math.sin(a), .345 - .055 * math.cos(a))) for a in (i / 32 * math.tau for i in range(33))], .015, 8), mat('cloth', 'c22f2a'), 'chest')
    hexagon((.292, 0, .262), (1, 0, .1), .030, .0070, mat('line', 'd2a468'), 'chest'); part(ball((.286, 0, .262), (.013, .025, .025)), mat('gem', 'ffb52e'), 'chest')
if not CUB:
    squat = lambda z: z if z < .26 else .26 + (z - .26) * .765 if z < 1.02 else z - .1786
    for i, q in enumerate(P):
        out = 1 + .07 * smooth(.35, .8, q.z) * smooth(1.10, .95, q.z) * (abs(q.y) < .45); P[i] = V((q.x * out, q.y * (1 + (out - 1) * .8), squat(q.z)))
    for o, _ in PARTS:
        for v in o.data.vertices: v.co.z = squat(v.co.z)
    for n, (q, a, b) in list(BONES.items()): BONES[n] = (q, (*a[:2], squat(a[2])), (*b[:2], squat(b[2])))
finish(NAME)
