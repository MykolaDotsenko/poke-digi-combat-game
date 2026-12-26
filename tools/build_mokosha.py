"""Builds Mokosha, who spins what is going to happen, as rigged GLBs.  Needs: pip install bpy

Usage: python tools/build_mokosha.py -- mokosha|mokosha3|nytochka|mokosha-ewe
What is known of her is little: the chronicle names her last among the idols on the hill, and village lore remembers someone who spins at night and looks after sheep. The rest is our own drawing.
"""
import os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from god_kit import *

NAME = sys.argv[sys.argv.index('--') + 1]; NANO = NAME.endswith('3')
begin(); random.seed(23)
if NAME in ('nytochka', 'mokosha-ewe'):
    import runpy; runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), {'nytochka': 'mokosha_idol.py', 'mokosha-ewe': 'mokosha_ewe.py'}[NAME])); finish(NAME); sys.exit()
T = .985; frame(.86, T)
SKIN, WARM, HAIR, UMBER = map(lin, ('f0c3a4', 'd9705c', '7a3a22', '35170f'))
LINEN, MADDER, WINE, TEAL, NIGHT, CORAL, WHEAT, STRAW, SILVER, ALDER = map(lin, ('faf3e6', 'c4283a', '6a1428', '1d6a72', '0e2f3c', 'e2453a', 'ffd57a', 'c98a2e', 'dfe5f0', 'a8683c'))
PEARL, DUSK, ROSE = map(lin, ('eef0fa', '8f93b8', 'd84a5e'))
H = (.048, 0, 1.985 * T); HEADS, TORSO = ['head', 'jaw'], ['hips', 'spine', 'chest']; Z = lambda v: v * T

# ---- skeleton of what hangs loose ----
BONES |= {'hair1': ('head', (-.10, 0, Z(1.99)), (-.17, 0, Z(1.80))), 'hair2': ('hair1', (-.17, 0, Z(1.80)), (-.22, 0, Z(1.58))), 'crest': ('head', (.02, 0, Z(2.13)), (-.02, 0, Z(2.24))),
          'cloth1': ('hair2', (-.22, 0, Z(1.58)), (-.27, 0, Z(1.28))), 'cloth2': ('cloth1', (-.27, 0, Z(1.28)), (-.32, 0, Z(.96))), 'cloth3': ('cloth2', (-.32, 0, Z(.96)), (-.36, 0, Z(.66))),
          'sash1': ('hips', (.165, .10, Z(1.10)), (.215, .11, Z(.90))), 'sash2': ('sash1', (.215, .11, Z(.90)), (.235, .115, Z(.68)))}
for s, y in SIDES:
    BONES |= {'wisp' + s: ('head', (.085, .115 * y, Z(1.985)), (.095, .135 * y, Z(1.85))), 'wake' + s: ('chest', (-.10, .18 * y, Z(1.70)), (-.22, .28 * y, Z(1.86))),
              'spindle' + s: ('hand' + s, (.05, .47 * y, Z(.95)), (.25, .47 * y, Z(.95))), 'clew' + s: ('hand' + s, (.05, .47 * y, Z(.95)), (.15, .47 * y, Z(.95)))}
GIRTH.update({'cloth1': .16, 'cloth2': .16, 'cloth3': .16, 'hair1': .13, 'hair2': .13, 'hips': .24, 'chest': .20, 'spine': .19})

# ---- face: calm, and it has noticed you already ----
head, at = face(H, .935, ratio=.36, young=1, nose=.72)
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
    eye(at(.1035, .0505 * y, -.004), y, .40, 1.10, '3fb0a0' if not NANO else 'ff7a8a')
    part(tube([at(.1205, .0230 * y, .024), at(.1235, .046 * y, .0385), at(.1085, .076 * y, .030), at(.0905, .0965 * y, .0135)], [.0018, .0046, .0056, .0010], 6), mat('dark', '1b1016'), 'head')   # lashes
    locks([[(at(.140, .021 * y, .067), .0032), (at(.131, .046 * y, .080), .0060), (at(.107, .078 * y, .077), .0046), (at(.087, .098 * y, .058), .0012)]], 'head', lambda p, n: mix(UMBER, HAIR, .4), .0036, 1, .75)
lip = lambda t, up: at(.1385 - .012 * (t * 2 - 1) ** 2 * 1.4, .027 * (t * 2 - 1), -.0880 + up + .0035 * (t * 2 - 1) ** 2)
part(tube([lip(i / 10, 0) for i in range(11)], [.0022 + .0046 * math.sin(math.pi * i / 10) for i in range(11)], 7), mat('mouth', 'b03a44'), 'jaw')

# ---- hair, as much of it as a married woman shows ----
dark = lambda p, n: mix(UMBER, HAIR, smooth(-.7, .6, n.z + .4 * n.x))
strands = []
for y in (1, -1):
    strands += [[(at(.106, .006 * y, .098), .010), (at(.114, .040 * y, .092), .019), (at(.098, .080 * y, .082), .024), (at(.058, .110 * y, .044), .023), (at(.020, .122 * y, .000), .012)],
                [(at(.100, .020 * y, .096), .010), (at(.096, .064 * y, .096), .020), (at(.062, .102 * y, .082), .024), (at(.010, .124 * y, .050), .020), (at(-.020, .126 * y, .010), .006)]]
locks(strands, 'head', dark, .0076, 2, .5)
for s, y in SIDES: locks([[(at(.066, .116 * y, .030), .010), (at(.062, .134 * y, -.030), .013), (at(.050, .138 * y, -.090), .011), (at(.064, .144 * y, -.140), .007), (at(.084, .142 * y, -.158), .002)]], ['head', 'wisp' + s], dark, .0062, 2, .55, 6)

# ---- namitka: a long white cloth, wound round the head and left to fall down the back ----
clothy = lambda c, side=1: c * (.80 if side < 0 else 1)
if not NANO:
    wrap = [(at(-.050, 0, .070), (.150, .140, .130)), (at(-.085, 0, .000), (.120, .130, .130)), (at(-.095, 0, -.070), (.090, .105, .090))]
    take(solid(wrap, .0105, 4, .45), 'head', lambda p, n: LINEN * (.86 + .14 * smooth(-.6, .5, n.z)), kind(0, lambda p: abs(math.atan2(p.y, p.x - H[0])) / math.pi), mark=lambda p, n: 1)
    for j, (tilt, r, off) in enumerate(((.34, .026, .092), (.12, .029, .120), (-.12, .025, .146))):   # three turns, one over another
        pts = []
        for i in range(41): a = i / 40 * math.tau; k = 1 - .06 * j; pts.append(V(at(-.040 + .165 * k * math.cos(a), .150 * k * math.sin(a), off + tilt * .060 * math.cos(a) * (1 if j else -1) + .014 * math.sin(a * 2 + j))))
        take(tube(pts, [r * (.82 + .18 * math.sin(i * .9 + j)) for i in range(41)], 12), 'head', lambda p, n: LINEN * (.84 + .16 * smooth(-.5, .6, n.z)), kind(0, lambda p: abs(math.atan2(p.y, p.x - H[0])) / math.pi), mark=lambda p, n: 1)
    def brow(u, v): a = (u - .5) * 3.5; return tuple(V(at(-.036 + .178 * math.cos(a), .160 * math.sin(a), .118 - .040 * v + .012 * math.cos(a))))
    sheet(4, 48, brow, .008, 'head', lambda u, v, side: LINEN, lambda u, v, side: .9 * u, lambda u, v, side: v * .11, 0)
    for i in range(9): a = (i - 4) * .30; gilt(ball(at(-.034 + .184 * math.cos(a), .166 * math.sin(a), .068 + .012 * math.cos(a)), (.0075, .0075, .010), seg=9), 'head', 'e8eef8')
    # the turn that goes under the chin and lies on the breast
    def scarf(u, v): a = (u - .5) * math.tau; k = v; return (.004 + math.cos(a) * (.088 + .060 * k), math.sin(a) * (.092 + .078 * k), Z(1.858) - .108 * k - .040 * k * math.cos(a) - .012 * math.cos(a) + .010 * math.sin(a * 5 + k * 4))
    sheet(8, 52, scarf, .013, ['chest', 'head'], lambda u, v, side: clothy(LINEN, side), lambda u, v, side: .9 * min(.999, abs(u - .5) * 2), lambda u, v, side: 1, 2)
else:   # the forged one: links of pearl instead of linen, and a fan of needles
    take(lathe(at(-.045, 0, .030), (-.12, 0, 1), [(-.09, .150), (-.04, .164), (.02, .166), (.07, .150), (.115, .108), (.135, .05), (.140, .004)], 52, .012, .94), 'head', lambda p, n: mix(DUSK, PEARL, .3 + .7 * smooth(-.4, .6, n.z + n.x * .4)), kind(2, lambda p: abs(math.atan2(p.y, p.x - H[0])) / math.pi), mark=lambda p, n: (p.z - H[2] + .1) / .30)
    def brow(u, v): a = (u - .5) * 3.4; return tuple(V(at(-.036 + .186 * math.cos(a), .168 * math.sin(a), .124 - .046 * v + .012 * math.cos(a))))
    sheet(3, 40, brow, .010, 'head', lambda u, v, side: SILVER, lambda u, v, side: 5.45, lambda u, v, side: .5, 0)
    for i in range(7): a = (i - 3) * .33; part(ball(at(-.030 + .196 * math.cos(a), .176 * math.sin(a), .102 + .012 * math.cos(a)), (.010, .010, .014 if i != 3 else .022), seg=10), mat('gem', 'ff6a7c'), 'head')
    for i in range(15):   # needles, long and short, round the back of the head like rays round an icon
        a = (i - 7) * .235; l = (.255 if i % 2 else .345) - .010 * abs(i - 7); d = V((-.16, math.sin(a), math.cos(a))).normalized(); q = V(at(-.075, .120 * math.sin(a), .045 + .135 * math.cos(a)))
        gilt(tube([q, q + d * l * .72, q + d * l], [.0075, .0062, .0012], 7), 'head', 'e4eaf6'); c_ = q + d * l * .76
        gilt(tube([c_ + V((0, math.cos(b) * .5, 0)) * .030 + d * math.sin(b) * .034 for b in (k / 14 * math.tau for k in range(15))], .0042, 6), 'head', 'e4eaf6')   # the eye of the needle
    th = [V(at(-.105, math.sin((i / 40 - .5) * 3.3) * (.345 + .035 * math.cos(i * math.pi)), .045 + math.cos((i / 40 - .5) * 3.3) * (.345 + .035 * math.cos(i * math.pi)))) for i in range(41)]; part(tube(th, .0036, 5), mat('gem', 'ff8a96'), 'head')
VEIL = ['head', 'hair1', 'hair2', 'cloth1', 'cloth2', 'cloth3']
for y, long in ((1, 1.36), (-1, 1.24)):   # two ends of the cloth
    def tail(u, v, y=y, long=long):
        w = .070 + .095 * v ** .8; fold = .016 * math.sin(u * 11 + v * 3) * (.3 + v); return (-.150 - .20 * v ** .8 + fold - .02 * math.cos((u - .5) * 2), y * .058 * (1 + .75 * v) + (u - .5) * 2 * w, Z(2.02) - long * v + .02 * math.sin(u * 3))
    sheet(34, 14, tail, .008, VEIL, (lambda u, v, side: mix(DUSK, PEARL, .5 + .5 * math.sin(v * 60))) if NANO else (lambda u, v, side: clothy(LINEN, side)), (lambda u, v, side: 4 + .9 * abs(u - .5) * 1.9) if NANO else (lambda u, v, side: .9 * u), (lambda u, v, side: v * 2.0) if NANO else (lambda u, v, side: (1 - v) * 1.36 / 1.6), 1, 4)
if NANO: gilt(ball(at(-.185, 0, .030), (.030, .055, .055), seg=20), 'head', 'e4eaf6'); part(ball(at(-.212, 0, .030), (.014, .032, .032)), mat('gem', 'ff6a7c'), 'head')
else: take(solid([(at(-.180, 0, .020), (.045, .075, .050)), (at(-.190, .040, .000), (.036, .045, .040)), (at(-.190, -.040, .000), (.036, .045, .040))], .008, 3, .6), ['head', 'hair1'], lambda p, n: LINEN * (.8 + .2 * smooth(-.4, .7, n.z)), kind(0), mark=lambda p, n: 1)

# ---- trunk: linen, and over it a bodice the colour of a deep well ----
trunk = limb([((0, 0, Z(1.05)), (.140, .172, .09)), ((.0, 0, Z(1.16)), (.112, .136, .10)), ((.004, 0, Z(1.30)), (.102, .122, .09)), ((.006, 0, Z(1.46)), (.122, .162, .10)), ((-.006, 0, Z(1.63)), (.106, .176, .075))])[::2]
for y in (1, -1): trunk += [((.070, .066 * y, Z(1.485)), (.078, .076, .078)), ((-.01, .205 * y, Z(1.655)), (.078, .072, .070)), ((-.02, .10 * y, Z(1.700)), (.064, .09, .045))]
deg = around(); opening_ = lambda p: abs(p.y) < .052 + .24 * max(0, p.z - Z(1.42)) and p.x > 0
def bodice(p, n):
    if NANO: return mix(DUSK, PEARL, .3 + .7 * smooth(-.4, .7, n.x + n.z * .5))
    if p.z > Z(1.655) - .10 * abs(p.y) or opening_(p) or abs(p.y) > .185: return LINEN * (.84 + .16 * smooth(-.6, .5, n.z + n.x * .3))
    return mix(NIGHT, TEAL, .35 + .65 * smooth(-.6, .7, n.x + n.z * .4))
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
        z = Z(1.17) + .055 * i; x = max((q.x for q in P[-60000:] if abs(q.z - z) < .012 and abs(q.y) < .02 and q.z < 1.7), default=.12); gilt(tube([(x + .004, -.050, z), (x + .010, 0, z + .022 * (1 if i % 2 else -1)), (x + .004, .050, z)], .0036, 6), ['chest', 'spine', 'hips'], 'c4283a', 0)
ring = lambda cx, cz, rx, ry, tilt=0, n=44: [V((cx + rx * math.cos(a), ry * math.sin(a), cz - tilt * math.cos(a))) for a in (i / n * math.tau for i in range(n + 1))]
# four strings of coral, and a silver coin
for j in range(4 if not NANO else 2):
    rx, ry, z0, dip = .112 + .012 * j, .112 + .011 * j, Z(1.735) - .010 * j, .060 + .044 * j; n_ = 26 + 3 * j
    for i in range(n_):
        a = (i / (n_ - 1) - .5) * 3.5; q = V((.012 + rx * math.cos(a), ry * math.sin(a), z0 - dip * max(0, math.cos(a)) ** 1.6)); c = (ROSE if NANO else CORAL) if (i + j) % 7 else SILVER; r = .0105 + .0035 * max(0, math.cos(a))
        take(ball(q, (r, r, r * 1.1), seg=9), 'chest', flat(c), kind(1 if (i + j) % 7 else 5))
D_ = V((.168, 0, Z(1.735) - .235)); gilt(ball(D_, (.012, .038, .038), (0, -.12, 0), 24), 'chest', 'e8eef8'); part(ball(D_ + V((.010, 0, 0)), (.009, .018, .018)), mat('gem', 'ff5a62'), 'chest')
for i in range(8): a = i / 8 * math.tau; gilt(ball(D_ + V((.004, .040 * math.sin(a), .040 * math.cos(a))), .0062, seg=8), 'chest', 'e8eef8')

# ---- skirt: linen below, a checked plakhta wrapped round it, an apron in front ----
LEGS = ['hips', 'legL', 'legR']; LOW = LEGS + ['shinL', 'shinR']
def under(u, v):
    a = (u - .5) * math.tau * .985; k = v ** .85; fold = .015 * math.sin(a * 11) * k; rx, ry = .138 + .142 * k + fold, .162 + .144 * k + fold; return (math.cos(a) * rx + .004, -math.sin(a) * ry, Z(1.12) - .66 * v)
def plakhta(u, v):
    a = (u - .5) * math.tau * .86 + math.pi; k = v ** .9; fold = .010 * math.sin(a * 8) * k; rx, ry = .146 + .150 * k + fold, .172 + .150 * k + fold; return (math.cos(a) * rx + .002, math.sin(a) * ry, Z(1.115) - (.54 + .02 * math.cos(a)) * v)
def apron(u, v): a = (u - .5) * 1.15; k = v ** .9; r = .156 + .150 * k + .006 * math.sin(u * 14) * k; return (math.cos(a) * r + .010, math.sin(a) * (r + .016), Z(1.115) - .47 * v)
if NANO:
    take(lathe((0, 0, 0), (0, 0, 1), [(Z(1.12), .160), (Z(1.07), .186), (Z(1.0), .205)], 48, .014, 1.10), 'hips', lambda p, n: DUSK, kind(2, deg))
    for ly, n_, l_, c1, c2 in ((0, 14, .60, DUSK, PEARL), (1, 13, .46, WINE, ROSE), (2, 12, .31, DUSK, PEARL)):   # three rows of long blades, each like the shuttle of a loom
        for i in range(n_):
            a = (i + .5 * ly) / n_ * math.tau; d = V((math.cos(a) * (.182 + .012 * ly), math.sin(a) * (.202 + .012 * ly), 0)); u = d.normalized(); q = V((-u.y, u.x, 0)); top = V((0, 0, Z(1.075))) + d; low = V((0, 0, Z(1.075) - l_)) + d * (1.62 + .04 * ly)
            def petal(u_, v_, top=top, low=low, q=q, u=u): w = .060 * math.sin(math.pi * min(1, .28 + v_ * .5)) * (1 if v_ < .5 else max(.03, 1 - ((v_ - .5) / .5) ** 2)); return tuple(top.lerp(low, v_) + q * (u_ - .5) * 2 * w + u * (.022 * math.sin(math.pi * u_) + .03 * v_ * v_))
            sheet(11, 6, petal, .011, ['hips', 'leg' + ('L' if u.y > 0 else 'R')], lambda u_, v_, side, c1=c1, c2=c2: mix(c1, c2, .3 + .7 * v_), lambda u_, v_, side: 2 + .9 * abs(u_ - .5) * 1.99, lambda u_, v_, side: 2 + v_)
else:
    sheet(20, 84, under, .010, LOW, lambda u, v, side: clothy(LINEN, side), lambda u, v, side: .9 * min(.999, abs(u - .5) * 2), lambda u, v, side: (1 - v) * .80, 5, 4)
    sheet(24, 84, plakhta, .012, LOW, lambda u, v, side: WINE if side > 0 else MADDER, lambda u, v, side: .9 * u, lambda u, v, side: 1.02 + .96 * (1 - v), 5, 4)
    sheet(18, 26, apron, .010, LEGS + ['sash1', 'sash2'], lambda u, v, side: mix(NIGHT, TEAL, .92), lambda u, v, side: .9 * u, lambda u, v, side: min((1 - v) * .55, 1.6 * min(u, 1 - u) + .02), 4, 4)
take(lathe((0, 0, 0), (0, 0, 1), [(Z(1.085), .146), (Z(1.09), .157), (Z(1.125), .148), (Z(1.165), .132), (Z(1.18), .127), (Z(1.183), .118)], 60, .012, 1.17), 'hips', flat(MADDER if not NANO else SILVER), kind(5 if NANO else 0, deg), mark=lambda p, n: (p.z - Z(1.08)) / .10 * .13)
if not NANO:
    for k in (0, 1):
        def ribbon(u, v, k=k): w = .022 + .006 * v; return (.138 + .090 * v + .006 * math.sin(v * 7 + k), -.128 - .05 * k - .020 * v + (u - .5) * 2 * w, Z(1.10) - (.46 - .09 * k) * v)
        sheet(20, 5, ribbon, .009, ['hips', 'legR'], lambda u, v, side: MADDER, lambda u, v, side: .9 * u, lambda u, v, side: 1 - v)
        for j in range(3): gilt(ball((.221, -.198 - .05 * k + .014 * (j - 1) + .05 * 1, Z(1.10) - (.47 - .09 * k)), (.010, .010, .024), seg=8), 'legR', 'e2453a', 3)
else: gilt(ball((.178, 0, Z(1.128)), (.020, .046, .046), seg=24), 'hips', 'e8eef8'); part(ball((.194, 0, Z(1.128)), (.013, .028, .028)), mat('gem', 'ff6a7c'), 'hips')

# ---- arms: wide sleeves gathered at the wrist, red work from the shoulder down ----
for s, y in SIDES:
    A, B, C = (V(BONES[b + s][1]) for b in ('arm', 'fore', 'hand')); ax = (C - B).normalized(); up = (B - A).normalized()
    turn = lambda p, B=B, ax=ax: abs(math.atan2((p - B).dot(ax.cross(V((1, 0, 0))).normalized()), (p - B).dot((V((1, 0, 0)) - ax * ax.x).normalized()))) / math.pi
    deep = lambda p, n, B=B, ax=ax, L=(C - B).length: (p - B).dot(ax) / L
    if NANO: take(solid(limb([(A + V((0, .0, .01)), .076), (A.lerp(B, .45), (.064, .061, .08)), (B, .050), (B.lerp(C, .3), (.056, .053, .07)), (C, .037)]), .0100, 6, .55), ['chest', 'arm' + s, 'fore' + s], lambda p, n: mix(DUSK, PEARL, .2 + .8 * smooth(-.4, .7, n.z + n.x * .5)), kind(2, turn), 6, deep, 2)
    else:
        def sleeve(p, n, A=A, up=up):
            h = (p - A).dot(up); c = LINEN * (.85 + .15 * smooth(-.6, .4, n.z + n.x * .2)); return c
        take(solid(limb([(A + V((0, .0, .012)), .088), (A.lerp(B, .35), (.092, .088, .09)), (A.lerp(B, .8), (.104, .100, .09)), (B.lerp(C, .12), (.108, .104, .09)), (B.lerp(C, .42), (.098, .094, .08)), (B.lerp(C, .62), (.066, .063, .05))]), .0125, 5, .42), ['chest', 'arm' + s, 'fore' + s], sleeve, kind(0, turn), 6, lambda p, n, A=A, up=up: .11 * ((p - A).dot(up) - .055) / .115, 2)
        for h in (.040, .185): gilt(tube([A + up * h + (V((1, 0, 0)) - up * up.x).normalized() * math.cos(a) * .100 + up.cross(V((1, 0, 0))).normalized() * math.sin(a) * .097 for a in (i / 30 * math.tau for i in range(31))], .0058, 6), 'arm' + s, 'c4283a', 0)
    w_ = (B - C).normalized(); e1 = (V((1, 0, 0)) - ax * ax.x).normalized(); e2 = ax.cross(V((1, 0, 0))).normalized()
    take(lathe(C, B - C, [(-.004, .040), (.0, .046), (.05, .049), (.10, .055), (.115, .057)] if not NANO else [(-.004, .040), (.0, .046), (.07, .052), (.15, .066), (.20, .072)], 32, .010, .96), 'fore' + s, flat(MADDER if not NANO else SILVER), kind(5 if NANO else 0, turn), mark=(lambda p, n, C=C, w_=w_: (p - C).dot(w_) / .115 * .11) if not NANO else None)
    for h, r in ((.0, .0480), (.118, .0590)) if not NANO else ((.0, .048), (.10, .0575), (.202, .074)): gilt(tube([C + w_ * h + e1 * math.cos(a) * r + e2 * math.sin(a) * r * .97 for a in (i / 28 * math.tau for i in range(29))], .0070, 7), 'fore' + s, 'e8eef8')
    if NANO:   # shuttles on the shoulders
        o_ = V((-.05, .70 * y, .55)).normalized(); c_ = A + V((-.004, .006 * y, .010))
        for j in range(3):
            for i in range(3): a = (i - 1) * .62; pinion(c_ + o_ * (.080 - .006 * j) + V((math.sin(a) * .040, 0, 0)) + V((0, .5 * y, -.60)) * (.030 * j), (math.sin(a) * .8, .74 * y, -.34 - .22 * j), (1, 0, 0) if abs(a) < .1 else (.8, 0, .3), .155 + .012 * j, .036, 'arm' + s, (lambda u, v, side: mix(DUSK, PEARL, v)) if j != 1 else (lambda u, v, side: mix(WINE, ROSE, v)), .016, 7)
        part(ball(c_ + o_ * .086, .018), mat('gem', 'ff6a7c'), 'arm' + s)
    fist(s, y, (lambda p, n: mix(DUSK, SILVER, .5 + .5 * smooth(-.3, .7, n.x))) if NANO else (lambda p, n: mix(SKIN * .80, SKIN, smooth(-.7, .5, n.x * .7 + n.z * .3 + n.y * y * .5))), .90, kind(2) if NANO else None)

# ---- legs: white wool, red boots, laces ----
for s, y in SIDES:
    legs = limb([((0, .088 * y, Z(1.02)), (.100, .090, .10)), ((.02, .134 * y, Z(.78)), (.090, .082, .10)), ((.032, .163 * y, Z(.555)), (.062, .058, .07)), ((.012, .170 * y, Z(.42)), (.066, .062, .07)), ((-.004, .175 * y, Z(.26)), (.050, .047, .05)), ((-.012, .179 * y, Z(.15)), (.042, .040, .05))])
    if NANO: take(solid(legs, .0110, 6, .45), ['hips', 'leg' + s, 'shin' + s], lambda p, n: mix(DUSK, PEARL, .2 + .8 * smooth(-.4, .7, n.x)), kind(2, around((0, .16 * y))), 6, lambda p, n: p.z, 2)
    else: take(solid(legs, .0110, 6, .45), ['hips', 'leg' + s, 'shin' + s], lambda p, n: LINEN * (.80 + .2 * smooth(-.7, .6, n.x + n.z * .4)), kind(0, around((0, .16 * y))), 6, lambda p, n: 1, 2)
    boot = limb([((.004, .172 * y, .345), (.064, .060, .03)), ((-.008, .176 * y, .24), (.055, .052, .06)), ((-.016, .180 * y, .12), (.048, .045, .05)), ((-.012, .181 * y, .07), (.058, .048, .055))]) + limb([((.0, .183 * y, .054), (.058, .046, .046)), ((.08, .192 * y, .046), (.058, .049, .039)), ((.155, .200 * y, .040), (.044, .041, .032)), ((.210, .205 * y, .046), (.018, .019, .018))])
    take(solid(boot, .0092, 5, .45), ['shin' + s, 'foot' + s], (lambda p, n: mix(DUSK, SILVER, .3 + .7 * smooth(-.5, .7, n.x + n.z))) if NANO else (lambda p, n: mix(WINE, MADDER, smooth(-.7, .5, n.x + n.z * .5))), kind(2 if NANO else 6, around((-.01, .176 * y))), 6, lambda p, n: p.z / .36, 2)
    gilt(tube([(.004 + .069 * math.cos(a), .172 * y + .065 * math.sin(a), .355 + .012 * math.cos(a)) for a in (i / 30 * math.tau for i in range(31))], .0095, 8), 'shin' + s, 'e8eef8' if NANO else 'faf3e6', 5 if NANO else 0)
    if NANO:
        take(lathe((.066, .163 * y, Z(.555)), (1, .08 * y, .25), [(.074, .004), (.068, .035), (.045, .062), (.0, .078), (-.010, .078)], 28, .010), 'shin' + s, flat(SILVER), kind(5)); part(ball((.142, .170 * y, Z(.575)), (.012, .018, .018)), mat('gem', 'ff6a7c'), 'shin' + s)

# ---- spindle and clew: the nearer hand shows the spindle, the farther one the ball of thread ----
spun = lambda p, n: mix(STRAW, WHEAT, smooth(-.7, .4, n.z + .3 * n.x))
for s, y in SIDES:
    d_ = (V(BONES['hand' + s][2]) - V(BONES['hand' + s][1])).normalized(); f_ = (V((1, 0, 0)) - d_ * d_.x).normalized(); inn = d_.cross(f_).normalized(); inn = inn if inn.y * y < 0 else -inn; G = V(BONES['hand' + s][1]) + d_ * .097 + inn * .030; bone = 'spindle' + s
    pt = lambda f, d=0, i=0: G + f_ * f + d_ * d + inn * i
    take(solid(limb([(pt(-.42), .006), (pt(-.30), .013), (pt(-.06), .0165), (pt(.10), .0165), (pt(.50), .0155), (pt(.74), .012), (pt(.86), .0045)]), .0062, 2, .5), bone, (lambda p, n: mix(DUSK, SILVER, .7)) if NANO else (lambda p, n: mix(ALDER * .55, ALDER, smooth(-.6, .6, n.z))), kind(2 if NANO else 7), mark=lambda p, n: .5)
    coil = [((pt(.15), .018)), ((pt(.22), .046)), ((pt(.30), .064)), ((pt(.38), .058)), ((pt(.47), .034)), ((pt(.54), .017))]   # the yarn, thick in the middle
    ln = V(f_); take(solid(limb(coil), .0072, 2, .5), bone, spun, (lambda p, n, G=G, ln=ln: 3 + .9 * ((abs((p - G).dot(ln)) * 9 + .12 * math.atan2((p - G).z, (p - G).y)) % 1) * .99), mark=lambda p, n: .4)
    part(tube([pt(.17 + .35 * i / 90, math.cos(i * .9) * r, math.sin(i * .9) * r) for i in range(91) for r in (.012 + .056 * math.sin(math.pi * min(1, (i + 4) / 94)) ** .8,)], .0030, 5), mat('gem', 'ffdf9a' if not NANO else 'ff9aa4'), bone)
    take(lathe(pt(.10), f_, [(-.012, .018), (-.012, .056), (.0, .066), (.014, .058), (.016, .018)], 34, .012), bone, flat(MADDER if not NANO else SILVER), kind(5 if NANO else 7), mark=lambda p, n: .5)   # whorl
    for i in range(8): a = i / 8 * math.tau; gilt(ball(pt(.0, math.cos(a) * .046, math.sin(a) * .046) + f_ * .088, .0062, seg=7), bone, 'e8eef8')
    gilt(tube([pt(.80), pt(.86), pt(.925)], [.011, .008, .0012], 8), bone, 'e8eef8'); gilt(tube([pt(.76), pt(.80)], [.014, .014], 9), bone, 'e8eef8')
    c0 = V(BONES['hand' + s][1]) + d_ * .185 + f_ * .055; bone = 'clew' + s; R = .098   # a ball as big as an apple for a giant
    take(solid([(c0, (R, R, R))], .0088, 2, .6, 30), bone, spun, lambda p, n, c0=c0: 3 + .9 * ((abs((p - c0).normalized().dot(V((.3, .8, .5)).normalized())) * 3) % 1) * .99, mark=lambda p, n: .4)
    for j in range(7):   # thread crossing thread
        n0 = V((math.sin(j * 2.4), math.cos(j * 1.7), math.sin(j * 1.1 + 1))).normalized(); a1 = n0.orthogonal().normalized(); a2 = n0.cross(a1)
        for o in (-.012, 0, .012): rr = math.sqrt(R * R - o * o) + .0015; take(tube([c0 + n0 * o + a1 * math.cos(a) * rr + a2 * math.sin(a) * rr for a in (i / 26 * math.tau for i in range(27))], .0046, 5), bone, flat(WHEAT if j % 3 else CORAL), kind(3), mark=lambda p, n: .4)

for s, y in SIDES:   # sparks that wake with the Core
    for x, w, z, r in ((-.10, .18, 1.78, .017), (-.15, .25, 1.84, .012), (-.19, .20, 1.88, .010)): part(ball((x, w * y, Z(z)), r), mat('gem', 'ffd0a0'), 'wake' + s)
finish(NAME)
