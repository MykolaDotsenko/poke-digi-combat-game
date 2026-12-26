"""Builds Morana, who sits up with everything that sleeps, as rigged GLBs.  Needs: pip install bpy

Usage: python tools/build_morana.py -- morana|morana3|spliushka|morana-owl
Of her the villages kept a straw doll carried out at the end of winter, and a name. The rest is our own drawing:
a tall pale woman with hair the colour of hoarfrost, a wreath of dry poppy heads, a mantle of owl feathers and a silver sickle.
"""
import os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from god_kit import *

NAME = sys.argv[sys.argv.index('--') + 1]; NANO = NAME.endswith('3')
begin(); random.seed(31)
if NAME in ('spliushka', 'morana-owl'):
    import runpy; runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), {'spliushka': 'morana_idol.py', 'morana-owl': 'morana_owl.py'}[NAME])); finish(NAME); sys.exit()
T = .985; frame(.86, T)
SKIN, WARM, HAIR, UMBER = map(lin, ('f1e1e2', 'c98a9c', 'eef0fb', '9aa0c6'))
LINEN, POPPY, WINE, BLACK, NIGHT, INDIGO, SILVER, STRAW, HUSK = map(lin, ('f6f4fb', 'c2202e', '6a1428', '0e0c16', '0a0c22', '191d4a', 'dfe5f0', 'c9b27a', '8a7f8e'))
PEARL, DUSK, VIOLET, SNOW, BAR = map(lin, ('eef0fa', '7f84b4', 'a996ff', 'fbfbff', '5d5a78'))
clothy = lambda c, side=1: c * (.80 if side < 0 else 1)
H = (.048, 0, 1.985 * T); HEADS, TORSO = ['head', 'jaw'], ['hips', 'spine', 'chest']; Z = lambda v: v * T

# ---- skeleton of what hangs loose ----
BONES |= {'hair1': ('head', (-.10, 0, Z(1.99)), (-.17, 0, Z(1.80))), 'hair2': ('hair1', (-.17, 0, Z(1.80)), (-.22, 0, Z(1.58))), 'crest': ('head', (.02, 0, Z(2.13)), (-.02, 0, Z(2.24))),
          'cloth1': ('hair2', (-.22, 0, Z(1.58)), (-.27, 0, Z(1.28))), 'cloth2': ('cloth1', (-.27, 0, Z(1.28)), (-.32, 0, Z(.96))), 'cloth3': ('cloth2', (-.32, 0, Z(.96)), (-.36, 0, Z(.66))),
          'sash1': ('hips', (.165, .10, Z(1.10)), (.215, .11, Z(.90))), 'sash2': ('sash1', (.215, .11, Z(.90)), (.235, .115, Z(.68)))}
for s, y in SIDES:
    BONES |= {'wisp' + s: ('head', (.085, .115 * y, Z(1.985)), (.095, .135 * y, Z(1.85))), 'wake' + s: ('chest', (-.10, .18 * y, Z(1.70)), (-.22, .28 * y, Z(1.86))),
              'sickle' + s: ('hand' + s, (.05, .47 * y, Z(.95)), (.25, .47 * y, Z(.95))), 'rattle' + s: ('hand' + s, (.05, .47 * y, Z(.95)), (.15, .47 * y, Z(.95)))}
GIRTH.update({'cloth1': .16, 'cloth2': .16, 'cloth3': .16, 'hair1': .13, 'hair2': .13, 'hips': .24, 'chest': .20, 'spine': .19})

# ---- face: calm, long, and tired past the point of looking it ----
head, at = face(H, .935, ratio=.36, young=1, nose=.74)
for v in head.data.vertices: t = smooth(.01, -.13, v.co.z - H[2]); v.co.y *= 1 - .15 * t; v.co.x -= .010 * t   # a narrower chin
me = head.data; near = [[] for _ in me.vertices]   # the hollows beside the mouth are filled: she is calm, not stern
for q in me.edges: i, j = q.vertices; near[i].append(j); near[j].append(i)
for _ in range(44):
    was = [v.co.copy() for v in me.vertices]
    for v in me.vertices:
        d = v.co - V(H); w = .62 * smooth(.012, -.018, d.z) * smooth(.020, .046, abs(d.y) + .35 * max(0, -.05 - d.z)) * smooth(-.02, .03, d.x)
        if w > .01 and near[v.index]: v.co = was[v.index].lerp(sum((was[i] for i in near[v.index]), V((0, 0, 0))) / len(near[v.index]), w)
me.update()
def complexion(p, n):
    x, y, z = p.x - H[0], abs(p.y), p.z - H[2]; c = mix(SKIN * .97, SKIN, smooth(-.7, .5, n.z + .5 * n.x))
    c = mix(c, WARM, .09 * smooth(.064, .010, V((x - .098, y - .066, z + .046)).length) + .14 * smooth(.026, .008, V((x - .150, y, z + .034)).length))
    return mix(c, SKIN * .70, .34 * smooth(.042, .02, V((x - .101, y - .047, z - .002)).length) + .45 * smooth(-.11, -.2, z))
take(head, HEADS, complexion, kind(1), 6)
take(solid(limb([((-.012, 0, Z(1.69)), (.078, .084, .06)), ((-.002, 0, Z(1.79)), (.058, .056, .05)), ((.018, 0, Z(1.89)), (.064, .062, .05))]), .010, 4, .5), ['chest', 'head'], lambda p, n: SKIN * .82, kind(1))
for y in (1, -1):
    eye(at(.1035, .0505 * y, -.004), y, .40, 1.10, 'a99cf0' if not NANO else 'ff5a6c')
    part(tube([at(.1205, .0230 * y, .024), at(.1235, .046 * y, .0385), at(.1085, .076 * y, .030), at(.0905, .0965 * y, .0135)], [.0018, .0046, .0056, .0010], 6), mat('dark', '2a2440'), 'head')   # lashes
    locks([[(at(.140, .021 * y, .067), .0032), (at(.131, .046 * y, .080), .0060), (at(.107, .078 * y, .077), .0046), (at(.087, .098 * y, .058), .0012)]], 'head', lambda p, n: mix(UMBER, HAIR, .55), .0036, 1, .75)
lip = lambda t, up: at(.1385 - .012 * (t * 2 - 1) ** 2 * 1.4, .027 * (t * 2 - 1), -.0880 + up + .0035 * (t * 2 - 1) ** 2)
part(tube([lip(i / 10, 0) for i in range(11)], [.0022 + .0046 * math.sin(math.pi * i / 10) for i in range(11)], 7), mat('mouth', '8f3a52'), 'jaw')

# ---- hair: hoarfrost, parted in the middle and let down to the knees ----
pale = lambda p, n: mix(UMBER, HAIR, smooth(-.8, .5, n.z + .4 * n.x))
strands = []
for y in (1, -1):
    strands += [[(at(.108, .006 * y, .100), .010), (at(.118, .040 * y, .094), .020), (at(.102, .082 * y, .080), .026), (at(.064, .114 * y, .040), .025), (at(.030, .128 * y, -.020), .020), (at(.020, .132 * y, -.090), .010)],
                [(at(.100, .020 * y, .100), .010), (at(.094, .064 * y, .102), .022), (at(.058, .104 * y, .088), .026), (at(.004, .128 * y, .052), .022), (at(-.030, .130 * y, .000), .012)]]
locks(strands, 'head', pale, .0076, 2, .5)
cap = [(at(-.040, 0, .060), (.142, .132, .118)), (at(-.078, 0, .000), (.112, .124, .120)), (at(-.085, 0, -.060), (.085, .100, .085))]
take(solid(cap, .0105, 4, .45), 'head', pale, kind(3, lambda p: abs(math.atan2(p.y, p.x - H[0])) / math.pi), mark=lambda p, n: .15)
for s, y in SIDES:   # two long locks over the shoulders, in front
    locks([[(at(.060, .118 * y, .030), .016), (at(.066, .140 * y, -.050), .020), (at(.080, .150 * y, -.150), .020), (at(.105, .150 * y, -.270), .017), (at(.125, .140 * y, -.390), .012), (at(.130, .132 * y, -.480), .003)]], ['head', 'wisp' + s, 'chest'], pale, .0066, 2, .55, 6)
VEIL = ['head', 'hair1', 'hair2', 'cloth1', 'cloth2', 'cloth3']
for y, long, wd in ((1, 1.30, 1.0), (-1, 1.22, 1.0), (0, 1.40, 1.25)):   # down the back, three falls of it
    def fall(u, v, y=y, long=long, wd=wd):
        w = (.062 + .060 * v ** .7) * wd * (1 - .55 * max(0, v - .72) / .28); wave = .014 * math.sin(u * 9 + v * 5 + y) * (.3 + v); return (-.140 - .19 * v ** .8 + wave - .03 * math.cos((u - .5) * 2) - (.02 if y == 0 else 0), y * .070 * (1 + .55 * v) + (u - .5) * 2 * w, Z(2.03) - long * v + .015 * math.sin(u * 4 + y))
    sheet(34, 12, fall, .010, VEIL, lambda u, v, side: mix(HAIR, UMBER, .12 + .35 * abs(u - .5) + (.25 if side < 0 else 0)), lambda u, v, side: 3 + .9 * u, lambda u, v, side: .15 + .85 * v, 1, 4)

# ---- the wreath: dry poppy heads and ears that the frost has got to ----
if not NANO:
    def band(a, up=0, out=0): return V(at(-.036 + (.170 + out) * math.cos(a), (.158 + out) * math.sin(a), .106 + up + .018 * math.cos(a)))
    take(tube([band(i / 48 * math.tau) for i in range(49)], [.013 + .003 * math.sin(i * 1.7) for i in range(49)], 8), 'head', lambda p, n: mix(HUSK * .55, STRAW, smooth(-.5, .6, n.z)), kind(7), mark=lambda p, n: .5)
    for i in range(11):   # poppy heads: a pot with a little crown on it
        a = (i - 5) * .50 + (.06 if i % 2 else -.04); o = band(a, .004, .012); up = V((.25 * math.cos(a), .25 * math.sin(a), 1)).normalized(); r = .026 if i % 2 else .032; c = o + up * (.020 + r)
        take(solid([(c, (r, r, r * 1.12))], .0062, 2, .6), 'head', lambda p, n: mix(HUSK * .7, mix(HUSK, STRAW, .55), smooth(-.5, .7, n.z + .3 * n.x)), kind(7), mark=lambda p, n: .5)
        take(lathe(c + up * r * 1.02, up, [(-.004, .006), (.0, .020), (.006, r * .92), (.010, r * .96)][::-1], 14, .004), 'head', flat(HUSK * .5), kind(7), mark=lambda p, n: .5)
        take(tube([o, o + up * .02], .0045, 5), 'head', flat(HUSK * .6), kind(7), mark=lambda p, n: .5)
    for i in range(12):   # ears of rye between them, white with frost at the tips
        a = (i - 5.5) * .47; o = band(a, .0, .006); way = V((.55 * math.cos(a) - .25, .55 * math.sin(a), 1)).normalized(); side = V((-math.sin(a), math.cos(a), 0))
        pinion(o, way, side, .15 + .05 * (i % 3), .024, 'head', lambda u, v, side: mix(STRAW, SNOW, v ** .7), .010, 7)
    for i in range(3): a = (i - 1) * .34; part(ball(band(a, -.010, .020), (.011, .011, .013), seg=9), mat('gem', 'd8263a'), 'head')   # three seeds of red left in it
else:   # the one who has stopped pretending to rest: a horned moon behind the head, and frost standing up round it
    def brow(u, v): a = (u - .5) * 3.4; return tuple(V(at(-.036 + .186 * math.cos(a), .168 * math.sin(a), .124 - .046 * v + .012 * math.cos(a))))
    sheet(3, 40, brow, .010, 'head', lambda u, v, side: SILVER, lambda u, v, side: 5.45, lambda u, v, side: .5, 0)
    part(ball(at(.150, 0, .108), (.012, .020, .026), seg=12), mat('gem', 'c8b8ff'), 'head')
    def moon(u, v): a = (v - .5) * 4.3; R = .235; w = .060 * math.cos((v - .5) * math.pi) ** .8 + .002; r = R + (u - .5) * 2 * w - w; return tuple(V(at(-.120, r * math.sin(a), .085 - r * math.cos(a) + R * .55)))
    sheet(5, 44, moon, .012, 'head', lambda u, v, side: mix(DUSK, PEARL, .35 + .65 * u), lambda u, v, side: 5.45, lambda u, v, side: .5, 0)
    for i in range(13):
        a = (i - 6) * .27; l = (.16 if i % 2 else .25) - .008 * abs(i - 6); d = V((-.16, math.sin(a), math.cos(a))).normalized(); q = V(at(-.075, .120 * math.sin(a), .045 + .135 * math.cos(a)))
        gilt(tube([q, q + d * l * .72, q + d * l], [.0085, .0062, .0010], 6), 'head', 'e4eaf6')
        if i % 2 == 0: part(ball(q + d * l * .55, .010, seg=8), mat('gem', 'c8b8ff'), 'head')

# ---- trunk: linen, and over it a bodice black as a ploughed field under snow ----
trunk = limb([((0, 0, Z(1.05)), (.140, .172, .09)), ((.0, 0, Z(1.16)), (.112, .136, .10)), ((.004, 0, Z(1.30)), (.102, .122, .09)), ((.006, 0, Z(1.46)), (.122, .162, .10)), ((-.006, 0, Z(1.63)), (.106, .176, .075))])[::2]
for y in (1, -1): trunk += [((.070, .066 * y, Z(1.485)), (.078, .076, .078)), ((-.01, .205 * y, Z(1.655)), (.078, .072, .070)), ((-.02, .10 * y, Z(1.700)), (.064, .09, .045))]
deg = around(); opening_ = lambda p: abs(p.y) < .052 + .24 * max(0, p.z - Z(1.42)) and p.x > 0
def bodice(p, n):
    if NANO: return mix(DUSK, PEARL, .3 + .7 * smooth(-.4, .7, n.x + n.z * .5))
    if p.z > Z(1.655) - .10 * abs(p.y) or opening_(p) or abs(p.y) > .185: return LINEN * (.84 + .16 * smooth(-.6, .5, n.z + n.x * .3))
    return mix(BLACK, INDIGO, .25 + .5 * smooth(-.6, .7, n.x + n.z * .4))
take(solid(trunk, .0100, 6, .62), TORSO + ['armL', 'armR'], bodice, kind(2 if NANO else 0, deg), 5, (lambda p, n: (p.z - Z(1.05)) / .66) if NANO else (lambda p, n: 1), 3)
if not NANO:
    for y in (1, -1):   # silver braid down both edges, and the lacing between them
        def edge(z, d=.0): w = .052 + .24 * max(0, z - Z(1.42)); return w
        line = []
        for i in range(15):
            z = Z(1.13) + (Z(1.63) - Z(1.13)) * i / 14; w = edge(z); hit = None; best = -1
            for q, nn in zip(P[-1:0:-1], NR[-1:0:-1]):
                if abs(q.z - z) < .012 and abs(q.y - w * y) < .012 and q.x > best: best, hit = q.x, q
                if q.z > 3: break
            if hit is not None: line.append(V((best + .003, w * y, z)))
        if len(line) > 3: gilt(tube(line, .0062, 7), ['chest', 'spine', 'hips'], 'dfe5f0', 5)
    for i in range(5):
        z = Z(1.17) + .055 * i; x = max((q.x for q in P[-60000:] if abs(q.z - z) < .012 and abs(q.y) < .02 and q.z < 1.7), default=.12); gilt(tube([(x + .004, -.050, z), (x + .010, 0, z + .022 * (1 if i % 2 else -1)), (x + .004, .050, z)], .0036, 6), ['chest', 'spine', 'hips'], 'c2202e', 0)
# ---- skirt: linen below, a wrap the colour of the sky after midnight, a white apron in front ----
LEGS = ['hips', 'legL', 'legR']; LOW = LEGS + ['shinL', 'shinR']
def under(u, v):
    a = (u - .5) * math.tau * .985; k = v ** .85; fold = .015 * math.sin(a * 11) * k; rx, ry = .138 + .142 * k + fold, .162 + .144 * k + fold; return (math.cos(a) * rx + .004, -math.sin(a) * ry, Z(1.12) - .66 * v)
def plakhta(u, v):
    a = (u - .5) * math.tau * .86 + math.pi; k = v ** .9; fold = .010 * math.sin(a * 8) * k; rx, ry = .146 + .150 * k + fold, .172 + .150 * k + fold; return (math.cos(a) * rx + .002, math.sin(a) * ry, Z(1.115) - (.54 + .02 * math.cos(a)) * v)
def apron(u, v): a = (u - .5) * 1.15; k = v ** .9; r = .156 + .150 * k + .006 * math.sin(u * 14) * k; return (math.cos(a) * r + .010, math.sin(a) * (r + .016), Z(1.115) - .47 * v)
if NANO:
    take(lathe((0, 0, 0), (0, 0, 1), [(Z(1.12), .160), (Z(1.07), .186), (Z(1.0), .205)], 48, .014, 1.10), 'hips', lambda p, n: DUSK, kind(2, deg))
    for ly, n_, l_, c1, c2 in ((0, 14, .60, DUSK, PEARL), (1, 13, .46, NIGHT, VIOLET), (2, 12, .31, DUSK, PEARL)):   # three rows of long blades, each like the shuttle of a loom
        for i in range(n_):
            a = (i + .5 * ly) / n_ * math.tau; d = V((math.cos(a) * (.182 + .012 * ly), math.sin(a) * (.202 + .012 * ly), 0)); u = d.normalized(); q = V((-u.y, u.x, 0)); top = V((0, 0, Z(1.075))) + d; low = V((0, 0, Z(1.075) - l_)) + d * (1.62 + .04 * ly)
            def petal(u_, v_, top=top, low=low, q=q, u=u): w = .060 * math.sin(math.pi * min(1, .28 + v_ * .5)) * (1 if v_ < .5 else max(.03, 1 - ((v_ - .5) / .5) ** 2)); return tuple(top.lerp(low, v_) + q * (u_ - .5) * 2 * w + u * (.022 * math.sin(math.pi * u_) + .03 * v_ * v_))
            sheet(11, 6, petal, .011, ['hips', 'leg' + ('L' if u.y > 0 else 'R')], lambda u_, v_, side, c1=c1, c2=c2: mix(c1, c2, .3 + .7 * v_), lambda u_, v_, side: 2 + .9 * abs(u_ - .5) * 1.99, lambda u_, v_, side: 2 + v_)
else:
    sheet(20, 84, under, .010, LOW, lambda u, v, side: clothy(LINEN, side), lambda u, v, side: .9 * min(.999, abs(u - .5) * 2), lambda u, v, side: (1 - v) * .80, 5, 4)
    sheet(24, 84, plakhta, .012, LOW, lambda u, v, side: mix(NIGHT, INDIGO, .25 + .2 * math.sin(u * 40)) if side > 0 else INDIGO, lambda u, v, side: .9 * u, lambda u, v, side: (1 - v) * .54, 5, 4)
    sheet(18, 26, apron, .010, LEGS + ['sash1', 'sash2'], lambda u, v, side: clothy(LINEN, side), lambda u, v, side: .9 * u, lambda u, v, side: min((1 - v) * .55, 1.6 * min(u, 1 - u) + .02), 4, 4)
take(lathe((0, 0, 0), (0, 0, 1), [(Z(1.085), .146), (Z(1.09), .157), (Z(1.125), .148), (Z(1.165), .132), (Z(1.18), .127), (Z(1.183), .118)], 60, .012, 1.17), 'hips', flat(POPPY if not NANO else SILVER), kind(5 if NANO else 0, deg), mark=lambda p, n: 1)
if not NANO:
    for k in (0, 1):
        def ribbon(u, v, k=k): w = .022 + .006 * v; return (.138 + .090 * v + .006 * math.sin(v * 7 + k), -.128 - .05 * k - .020 * v + (u - .5) * 2 * w, Z(1.10) - (.46 - .09 * k) * v)
        sheet(20, 5, ribbon, .009, ['hips', 'legR'], lambda u, v, side: POPPY, lambda u, v, side: .9 * u, lambda u, v, side: 1)
        for j in range(3): gilt(ball((.221, -.198 - .05 * k + .014 * (j - 1) + .05 * 1, Z(1.10) - (.47 - .09 * k)), (.010, .010, .024), seg=8), 'legR', 'e8eef8', 5)
else: gilt(ball((.178, 0, Z(1.128)), (.020, .046, .046), seg=24), 'hips', 'e8eef8'); part(ball((.194, 0, Z(1.128)), (.013, .028, .028)), mat('gem', 'c8b8ff'), 'hips')

# ---- arms: wide sleeves gathered at the wrist, black work from the shoulder down ----
for s, y in SIDES:
    A, B, C = (V(BONES[b + s][1]) for b in ('arm', 'fore', 'hand')); ax = (C - B).normalized(); up = (B - A).normalized()
    turn = lambda p, B=B, ax=ax: abs(math.atan2((p - B).dot(ax.cross(V((1, 0, 0))).normalized()), (p - B).dot((V((1, 0, 0)) - ax * ax.x).normalized()))) / math.pi
    deep = lambda p, n, B=B, ax=ax, L=(C - B).length: (p - B).dot(ax) / L
    if NANO: take(solid(limb([(A + V((0, .0, .01)), .076), (A.lerp(B, .45), (.064, .061, .08)), (B, .050), (B.lerp(C, .3), (.056, .053, .07)), (C, .037)]), .0100, 6, .55), ['chest', 'arm' + s, 'fore' + s], lambda p, n: mix(DUSK, PEARL, .2 + .8 * smooth(-.4, .7, n.z + n.x * .5)), kind(2, turn), 6, deep, 2)
    else:
        def sleeve(p, n, A=A, up=up):
            h = (p - A).dot(up); c = LINEN * (.85 + .15 * smooth(-.6, .4, n.z + n.x * .2)); return c
        take(solid(limb([(A + V((0, .0, .012)), .088), (A.lerp(B, .35), (.092, .088, .09)), (A.lerp(B, .8), (.104, .100, .09)), (B.lerp(C, .12), (.108, .104, .09)), (B.lerp(C, .42), (.098, .094, .08)), (B.lerp(C, .62), (.066, .063, .05))]), .0125, 5, .42), ['chest', 'arm' + s, 'fore' + s], sleeve, kind(0, turn), 6, lambda p, n, A=A, up=up: .11 * ((p - A).dot(up) - .055) / .115, 2)
        for h in (.040, .185): gilt(tube([A + up * h + (V((1, 0, 0)) - up * up.x).normalized() * math.cos(a) * .100 + up.cross(V((1, 0, 0))).normalized() * math.sin(a) * .097 for a in (i / 30 * math.tau for i in range(31))], .0058, 6), 'arm' + s, '15131c', 0)
    w_ = (B - C).normalized(); e1 = (V((1, 0, 0)) - ax * ax.x).normalized(); e2 = ax.cross(V((1, 0, 0))).normalized()
    take(lathe(C, B - C, [(-.004, .040), (.0, .046), (.05, .049), (.10, .055), (.115, .057)] if not NANO else [(-.004, .040), (.0, .046), (.07, .052), (.15, .066), (.20, .072)], 32, .010, .96), 'fore' + s, flat(BLACK if not NANO else SILVER), kind(5 if NANO else 0, turn), mark=(lambda p, n, C=C, w_=w_: (p - C).dot(w_) / .115 * .11) if not NANO else None)
    for h, r in ((.0, .0480), (.118, .0590)) if not NANO else ((.0, .048), (.10, .0575), (.202, .074)): gilt(tube([C + w_ * h + e1 * math.cos(a) * r + e2 * math.sin(a) * r * .97 for a in (i / 28 * math.tau for i in range(29))], .0070, 7), 'fore' + s, 'e8eef8')
    if NANO:   # shuttles on the shoulders
        o_ = V((-.05, .70 * y, .55)).normalized(); c_ = A + V((-.004, .006 * y, .010))
        for j in range(3):
            for i in range(3): a = (i - 1) * .62; pinion(c_ + o_ * (.080 - .006 * j) + V((math.sin(a) * .040, 0, 0)) + V((0, .5 * y, -.60)) * (.030 * j), (math.sin(a) * .8, .74 * y, -.34 - .22 * j), (1, 0, 0) if abs(a) < .1 else (.8, 0, .3), .155 + .012 * j, .036, 'arm' + s, (lambda u, v, side: mix(DUSK, PEARL, v)) if j != 1 else (lambda u, v, side: mix(NIGHT, VIOLET, v)), .016, 7)
        part(ball(c_ + o_ * .086, .018), mat('gem', 'c8b8ff'), 'arm' + s)
    fist(s, y, (lambda p, n: mix(DUSK, SILVER, .5 + .5 * smooth(-.3, .7, n.x))) if NANO else (lambda p, n: mix(SKIN * .80, SKIN, smooth(-.7, .5, n.x * .7 + n.z * .3 + n.y * y * .5))), .90, kind(2) if NANO else None)

# ---- legs: white wool, black boots with silver at the top ----
for s, y in SIDES:
    legs = limb([((0, .088 * y, Z(1.02)), (.100, .090, .10)), ((.02, .134 * y, Z(.78)), (.090, .082, .10)), ((.032, .163 * y, Z(.555)), (.062, .058, .07)), ((.012, .170 * y, Z(.42)), (.066, .062, .07)), ((-.004, .175 * y, Z(.26)), (.050, .047, .05)), ((-.012, .179 * y, Z(.15)), (.042, .040, .05))])
    if NANO: take(solid(legs, .0110, 6, .45), ['hips', 'leg' + s, 'shin' + s], lambda p, n: mix(DUSK, PEARL, .2 + .8 * smooth(-.4, .7, n.x)), kind(2, around((0, .16 * y))), 6, lambda p, n: p.z, 2)
    else: take(solid(legs, .0110, 6, .45), ['hips', 'leg' + s, 'shin' + s], lambda p, n: LINEN * (.80 + .2 * smooth(-.7, .6, n.x + n.z * .4)), kind(0, around((0, .16 * y))), 6, lambda p, n: 1, 2)
    boot = limb([((.004, .172 * y, .345), (.064, .060, .03)), ((-.008, .176 * y, .24), (.055, .052, .06)), ((-.016, .180 * y, .12), (.048, .045, .05)), ((-.012, .181 * y, .07), (.058, .048, .055))]) + limb([((.0, .183 * y, .054), (.058, .046, .046)), ((.08, .192 * y, .046), (.058, .049, .039)), ((.155, .200 * y, .040), (.044, .041, .032)), ((.210, .205 * y, .046), (.018, .019, .018))])
    take(solid(boot, .0092, 5, .45), ['shin' + s, 'foot' + s], (lambda p, n: mix(DUSK, SILVER, .3 + .7 * smooth(-.5, .7, n.x + n.z))) if NANO else (lambda p, n: mix(BLACK, INDIGO, .5 * smooth(-.7, .5, n.x + n.z * .5))), kind(2 if NANO else 6, around((-.01, .176 * y))), 6, lambda p, n: p.z / .36, 2)
    gilt(tube([(.004 + .069 * math.cos(a), .172 * y + .065 * math.sin(a), .355 + .012 * math.cos(a)) for a in (i / 30 * math.tau for i in range(31))], .0095, 8), 'shin' + s, 'e8eef8', 5)
    if NANO:
        take(lathe((.066, .163 * y, Z(.555)), (1, .08 * y, .25), [(.074, .004), (.068, .035), (.045, .062), (.0, .078), (-.010, .078)], 28, .010), 'shin' + s, flat(SILVER), kind(5)); part(ball((.142, .170 * y, Z(.575)), (.012, .018, .018)), mat('gem', 'c8b8ff'), 'shin' + s)

# ---- owl feathers over the shoulders and down the back: white, barred, the longest ones last ----
barred = lambda u, v, side: mix(mix(SNOW, PEARL, .5 * (side < 0)), BAR, .62 * smooth(.42, .5, abs(((v * 3.4) % 1) - .5) * 2) * smooth(.12, .3, v))
def feather(q, way, across, long, wide, bone): pinion(q, way, across, long, wide, bone, (lambda u, v, side: mix(DUSK, PEARL, v)) if NANO else barred, .018, 8)
for s, y in SIDES:
    A = V(BONES['arm' + s][1])
    for row, (n_, long, drop, out) in enumerate(((7, .21, .00, .0), (8, .27, .06, .014), (9, .34, .12, .026))):
        for i in range(n_):
            t = i / (n_ - 1); a = -.9 + 2.9 * t   # from the breast round the shoulder to the back
            o = V((math.cos(a) * (.112 + out) - .010, (.150 + .085 * math.sin(max(0, a)) * .5 + out) * y + .060 * math.sin(a) * y * 0, Z(1.735) - drop * .55 - .030 * (1 - math.cos(a))))
            o.y = (.105 + (.125 + out) * abs(math.sin(a * .5 + .45))) * y
            way = V((math.cos(a) * .55, .50 * y * (.4 + abs(math.sin(a))), -1)); across = V((-math.sin(a), math.cos(a) * y, 0))
            feather(o, way, across, long * (.86 + .14 * math.sin(i * 2.1 + row)), .050 + .006 * row, 'arm' + s if abs(math.sin(a * .5 + .45)) > .8 else 'chest')
for i in range(9):   # the back
    t = (i - 4) / 4; feather((-.118 - .01 * abs(t), .15 * t, Z(1.70) - .03 * abs(t)), (-.5, .22 * t, -1), (0, 1, 0), .40 - .08 * abs(t), .060, 'chest')
ring = lambda cx, cz, rx, ry, tilt=0, n=44: [V((cx + rx * math.cos(a), ry * math.sin(a), cz - tilt * math.cos(a))) for a in (i / n * math.tau for i in range(n + 1))]
gilt(tube(ring(.006, Z(1.752), .118, .150, .020), .0075, 7), 'chest', 'e8eef8')   # the clasp that keeps it on
# a string of poppy seeds gone red, and the horned moon on it
n_ = 25
for i in range(n_):
    a = (i / (n_ - 1) - .5) * 3.3; q = V((.012 + .122 * math.cos(a), .120 * math.sin(a), Z(1.725) - .105 * max(0, math.cos(a)) ** 1.6)); r = .0095 + .003 * max(0, math.cos(a))
    take(ball(q, (r, r, r * 1.1), seg=9), 'chest', flat(POPPY if not NANO else VIOLET), kind(1))
D_ = V((.150, 0, Z(1.725) - .150))
def sign(u, v): a = (v - .5) * 4.0; R = .040; w = .014 * math.cos((v - .5) * math.pi) + .0015; r = R + (u - .5) * 2 * w - w; return (D_.x + .004, D_.y + r * math.sin(a), D_.z + r * math.cos(a) - .02)
sheet(4, 22, sign, .007, 'chest', lambda u, v, side: SILVER, lambda u, v, side: 5.45, lambda u, v, side: .5, 0)

# ---- sickle and rattle: the nearer hand shows the sickle, the farther one a dry poppy head on its stalk ----
for s, y in SIDES:
    d_ = (V(BONES['hand' + s][2]) - V(BONES['hand' + s][1])).normalized(); f_ = (V((1, 0, 0)) - d_ * d_.x).normalized(); inn = d_.cross(f_).normalized(); inn = inn if inn.y * y < 0 else -inn; G = V(BONES['hand' + s][1]) + d_ * .097 + inn * .030; bone = 'sickle' + s
    pt = lambda f, d=0, i=0: G + f_ * f + d_ * d + inn * i
    take(solid(limb([(pt(-.14), .020), (pt(-.10), .016), (pt(.04), .0175), (pt(.15), .0165), (pt(.19), .013)]), .0062, 2, .5), bone, (lambda p, n: mix(DUSK, SILVER, .7)) if NANO else (lambda p, n: mix(BLACK, HUSK, .25 + .5 * smooth(-.6, .6, n.z))), kind(2 if NANO else 7), mark=lambda p, n: .5)
    for f in (-.10, .15): gilt(tube([pt(f, math.cos(a) * .020, math.sin(a) * .020) for a in (i / 14 * math.tau for i in range(15))], .0052, 6), bone, 'e8eef8')
    R = .215; C0 = pt(.185, -R)   # the blade: a horned moon standing on the handle, its horn coming back over the hand
    def blade(u, v, C0=C0, R=R, f_=f_, d_=d_, inn=inn):
        a = -.05 + 4.25 * v; w = .058 * math.sin(math.pi * min(1, v * 1.25 + .06)) ** .7 * (1 if v < .8 else max(.02, 1 - ((v - .8) / .2) ** 1.6)) + .003; r = R + .012 - (1 - u) * 2 * w
        return tuple(C0 + f_ * (math.sin(a) * r) + d_ * (math.cos(a) * r) + inn * (.004 * math.sin(u * math.pi)))
    sheet(5, 46, blade, .007, bone, (lambda u, v, side: mix(VIOLET, PEARL, .2 + .8 * u)) if NANO else (lambda u, v, side: mix(SILVER * .62, SNOW, u ** 1.5)), lambda u, v, side: 5.45, lambda u, v, side: .5, 0)
    part(ball(pt(.185), (.016, .016, .016), seg=10), mat('gem', 'c8b8ff' if NANO else 'd8263a'), bone)
    bone = 'rattle' + s; dry = (lambda p, n: mix(DUSK, SILVER, .6)) if NANO else (lambda p, n: mix(HUSK * .6, mix(HUSK, STRAW, .6), smooth(-.6, .7, n.z + .3 * n.x)))
    take(solid(limb([(pt(-.16), .009), (pt(.05), .011), (pt(.30), .010)]), .0055, 2, .5), bone, dry, kind(2 if NANO else 7), mark=lambda p, n: .5)
    c0 = pt(.375); take(solid([(c0, (.074, .070, .070))], .0075, 2, .6, 26), bone, dry, kind(2 if NANO else 7), mark=lambda p, n: .5)
    take(lathe(c0 + f_ * .070, f_, [(-.006, .010), (.0, .030), (.010, .064), (.016, .068)][::-1], 18, .006), bone, (lambda p, n: SILVER) if NANO else flat(HUSK * .5), kind(5 if NANO else 7), mark=lambda p, n: .5)
    for i in range(8): a = i / 8 * math.tau; part(ball(c0 + f_ * .030 + (d_ * math.cos(a) + inn * math.sin(a)) * .064, .0075, seg=7), mat('gem', 'c8b8ff' if NANO else '2a2440'), bone)
    for j in range(2): take(tube([pt(.20 + .03 * j, math.cos(a) * .014, math.sin(a) * .014) for a in (i / 12 * math.tau for i in range(13))], .0055, 5), bone, flat(POPPY if not NANO else VIOLET), kind(0), mark=lambda p, n: 1)   # a red thread tied under the head

for s, y in SIDES:   # sparks that wake with the Core
    for x, w, z, r in ((-.10, .18, 1.78, .017), (-.15, .25, 1.84, .012), (-.19, .20, 1.88, .010)): part(ball((x, w * y, Z(z)), r), mat('gem', 'd8d0ff'), 'wake' + s)
finish(NAME)
