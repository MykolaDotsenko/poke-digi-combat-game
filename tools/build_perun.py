"""Builds Perun, the thunder god, as rigged GLBs.  Needs: pip install bpy

Usage: python tools/build_perun.py -- perun|perun3|hromyk|perun-eagle
What is known of him is old: a head of silver, a moustache of gold, an axe of stone, an oak and an eagle. The rest is our own drawing.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from god_kit import *

NAME = sys.argv[sys.argv.index('--') + 1]; NANO = NAME.endswith('3')
begin()
if NAME in ('hromyk', 'perun-eagle'):
    import runpy; runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), {'hromyk': 'perun_idol.py', 'perun-eagle': 'perun_eagle.py'}[NAME])); finish(NAME); sys.exit()
frame(1.12)
SKIN, WARM, SILVER, ASH, GOLD, OCHRE, LINEN, RED, WINE = map(lin, ('e9b48e', 'd07f62', 'eef1f8', '9aa3ba', 'f3a02a', 'a85a14', 'f7efdf', 'c81f2c', '6f1220'))
STEEL, SLATE, INDIGO, NIGHT, HIDE, STONE, OAK = map(lin, ('8d9bb8', '465273', '2f3a63', '1a2140', '6b3a24', '77808f', '8a5a32'))
if NANO: SILVER, ASH, STEEL, SLATE, NIGHT = map(lin, ('f4f8ff', '8fa4c8', 'a3acc2', '4a5068', '23263a'))
UMBER, TAWNY = lin('4a2c18'), lin('e8a03c')
H = (.050, 0, 1.985)
HEADS, TORSO = ['head', 'jaw'], ['hips', 'spine', 'chest']

# ---- skeleton of what hangs loose ----
BONES |= {'hair1': ('head', (-.075, 0, 2.02), (-.135, 0, 1.86)), 'hair2': ('hair1', (-.135, 0, 1.86), (-.165, 0, 1.66)), 'crest': ('head', (.03, 0, 2.15), (-.06, 0, 2.24)),
          'cloth1': ('chest', (-.175, 0, 1.70), (-.24, 0, 1.33)), 'cloth2': ('cloth1', (-.215, 0, 1.33), (-.285, 0, .92)), 'cloth3': ('cloth2', (-.285, 0, .92), (-.36, 0, .42)),
          'sash1': ('hips', (.165, .10, 1.13), (.205, .115, .93)), 'sash2': ('sash1', (.205, .115, .93), (.215, .12, .72))}
for s, y in SIDES:
    BONES |= {'wisp' + s: ('head', (.165, .060 * y, 1.925), (.160, .118 * y, 1.815)), 'wake' + s: ('chest', (-.10, .20 * y, 1.70), (-.22, .30 * y, 1.86)),
              'axe' + s: ('hand' + s, (.05, .53 * y, .95), (.25, .53 * y, .95))}

# ---- face ----
head, at = face(H, ratio=.36)
def complexion(p, n):
    x, y, z = p.x - H[0], abs(p.y), p.z - H[2]; c = mix(SKIN * .80, SKIN, smooth(-.7, .5, n.z + .5 * n.x))
    c = mix(c, WARM, .55 * smooth(.055, .015, V((x - .104, y - .070, z + .046)).length) + .5 * smooth(.03, .008, V((x - .178, y, z + .034)).length) + .4 * smooth(.03, .01, abs(y - .125)) * smooth(.06, .02, abs(z + .01)))   # cheeks, tip of the nose, ears
    return mix(c, SKIN * .62, .55 * smooth(.046, .02, V((x - .108, y - .050, z - .002)).length) + .5 * smooth(-.10, -.2, z))
take(head, HEADS, complexion, kind(1), 6)
take(solid(limb([((-.01, 0, 1.70), (.100, .105, .06)), ((.0, 0, 1.80), (.080, .080, .05)), ((.02, 0, 1.90), (.082, .080, .05))]), .011, 4, .5), ['chest', 'head'], lambda p, n: SKIN * .78, kind(1))
for y in (1, -1): eye(at(.1035, .0500 * y, -.002), y, .40, 1.0, '4fa8ff' if not NANO else '8fe0ff')
part(ball(at(.1290, 0, -.0905), (.010, .024, .0065)), mat('mouth', '6e1f2a'), 'jaw')
# brows: two strokes of silver that meet the bridge of the nose like a bird's wings
for y in (1, -1):
    locks([[(at(.149, .015 * y, .036), .0075), (at(.140, .040 * y, .056), .0130), (at(.114, .076 * y, .070), .0120), (at(.070, .110 * y, .062), .003)]], 'head', lambda p, n: SILVER, .0045, 1, .7)
# moustache: gold, long, and heavy enough to move by itself
for s, y in SIDES:
    root = [[(at(.164, .005 * y, -.060), .0120), (at(.160, .030 * y, -.069), .0205), (at(.138, .062 * y, -.094), .0215), (at(.116, .090 * y, -.142), .0175), (at(.110, .110 * y, -.196), .0125), (at(.124, .130 * y, -.238), .0075), (at(.146, .142 * y, -.258), .002)],
            [(at(.156, .010 * y, -.068), .010), (at(.147, .038 * y, -.088), .0175), (at(.122, .064 * y, -.132), .0150), (at(.108, .080 * y, -.184), .0080), (at(.110, .090 * y, -.214), .002)]]
    locks(root, ['head', 'wisp' + s], lambda p, n: mix(OCHRE, GOLD, smooth(-.8, .5, n.z + .3 * n.x)), .0055, 2, .75, 6)
# hair: a silver mane combed back from the brow, to the shoulders
mane = []
for i in range(9):   # combed back from the brow; every other lock is longer, and all of them turn outwards at the end
    a = (i - 4) / 4; w = math.sin(a * 1.45); t = 1 - abs(a); l = (.0, .055)[i % 2] + .03 * t
    mane.append([(at(.092 - .085 * abs(a) ** 1.6, .108 * w, .108 + .034 * t), .024), (at(.030 - .07 * abs(a), .132 * w, .176 + .012 * t - .05 * abs(a)), .041), (at(-.085 - .02 * t, .145 * w, .128 - .055 * abs(a)), .049), (at(-.152 - .02 * t, .150 * w, .012), .048),
                 (at(-.150 - .02 * t, .150 * w, -.100), .043), (at(-.125 - .030 * t, .152 * w, -.200 - l * .5), .034), (at(-.135 - .035 * t, .172 * w, -.250 - l * .8), .022), (at(-.175 - .04 * t, .200 * w, -.285 - l * .8), .003)])
for y in (1, -1):
    mane.append([(at(.064, .106 * y, .076), .016), (at(.018, .132 * y, .036), .023), (at(-.040, .141 * y, -.040), .030), (at(-.062, .148 * y, -.135), .029), (at(-.040, .156 * y, -.225), .021), (at(-.010, .176 * y, -.290), .003)])
    mane.append([(at(-.030, .128 * y, .06), .024), (at(-.095, .148 * y, -.05), .034), (at(-.110, .160 * y, -.170), .030), (at(-.085, .182 * y, -.255), .016), (at(-.070, .210 * y, -.300), .003)])
def silver(p, n): return mix(ASH, SILVER, smooth(-.7, .55, n.z + .35 * n.x))
locks(mane, ['head', 'hair1', 'hair2'], silver, .0115, 2, .45, 5)
# hoop on the brow with the thunder sign
if not NANO:
    hoop = [V(at(-.028 + .166 * math.cos(a), .150 * math.sin(a), .094 + .010 * math.cos(a))) for a in ((i / 28 - .5) * 3.5 for i in range(29))]
    gilt(tube(hoop, .0105, 8), 'head', 'f0a028'); gilt(ball(at(.140, 0, .106), (.010, .030, .030)), 'head', 'e89a2a'); rosette(at(.151, 0, .106), (1, 0, .12), .030, 'head')

# ---- trunk ----
trunk = limb([((0, 0, 1.06), (.150, .185, .09)), ((.0, 0, 1.18), (.140, .172, .10)), ((.005, 0, 1.34), (.158, .205, .10)), ((.010, 0, 1.52), (.182, .262, .11)), ((-.005, 0, 1.65), (.150, .240, .075))])[::2]
for y in (1, -1): trunk += [((.075, .115 * y, 1.55), (.108, .130, .085)), ((-.01, .295 * y, 1.655), (.108, .100, .095)), ((-.03, .15 * y, 1.715), (.09, .13, .060))]
deg = around()
row = lambda p, n: (p.z - 1.10) / .66
if NANO: take(solid(trunk, .0135, 7, .42), TORSO + ['armL', 'armR'], lambda p, n: mix(NIGHT, SLATE, .35 + .5 * smooth(-.3, .8, n.x + n.z * .5)), kind(2, deg), 5, row, 3)
else: take(solid(trunk, .0135, 7, .42), TORSO + ['armL', 'armR'], lambda p, n: mix(SLATE, STEEL, .3 + .7 * smooth(-.6, .8, n.z * .6 + n.x * .5)), kind(4, deg), 5, row, 3)
# collar and breastplate
ring = lambda cx, cz, rx, ry, r, tilt=0, n=44: [V((cx + rx * math.cos(a), ry * math.sin(a), cz - tilt * math.cos(a))) for a in (i / n * math.tau for i in range(n + 1))]
gilt(tube(ring(.004, 1.765, .112, .122, .02, .030), .020, 9), 'chest', 'f0a028')
c, n = V((.196, 0, 1.545)), V((1, 0, .10))
gilt(ball(c, (.030, .100, .100), (0, -.10, 0), 28), 'chest', 'ffb52e'); gilt(ball(c + n * .014, (.026, .082, .082), (0, -.10, 0), 28), 'chest', '27356e'); rosette(c + n * .036, n, .080, 'chest')
for s, y in SIDES:   # straps
    gilt(tube([(.183, .070 * y, 1.60), (.160, .135 * y, 1.70), (.05, .165 * y, 1.765), (-.08, .150 * y, 1.745)], .014, 7), 'chest', '8a4a2a', 6)

# ---- shirt below the belt, belt, sash ----
def skirt(u, v):
    a = (u - .5) * math.tau * .985; k = v ** .9; fold = .012 * math.sin(a * 9) * k + .008 * math.sin(a * 5 + 1) * k
    rx, ry = .172 + .090 * k + fold, .196 + .100 * k + fold; return (math.cos(a) * rx + .01, -math.sin(a) * ry, 1.14 - .50 * v - .02 * math.cos(a) * k)
LEGS = ['hips', 'legL', 'legR']
lap = lambda u, v, side: abs(u - .5) * 2
if NANO:
    take(o := lathe((0, 0, 0), (0, 0, 1), [(1.13, .175), (1.08, .195), (1.0, .212)], 48, .014, 1.12), 'hips', lambda p, n: SLATE, kind(2, deg))
    for i in range(10):   # plates that hang from the belt
        a = (i + .5) / 10 * math.tau; d = V((math.cos(a) * .19, math.sin(a) * .215, 0)); u = d.normalized(); q = V((-u.y, u.x, 0)); top = V((0, 0, 1.06)) + d; low = V((0, 0, .70 + .05 * (i % 2))) + d * 1.42
        b = 'leg' + ('L' if u.y > 0 else 'R'); share = .62 * max(0, abs(u.y)) + .2
        def plate(u_, v_, top=top, low=low, q=q, u=u): w = (.078 + .02 * v_) * (1 if v_ < .72 else 1 - ((v_ - .72) / .28) ** 1.6 * .96); return tuple(top.lerp(low, v_) + q * (u_ - .5) * 2 * w + u * .03 * math.sin(math.pi * u_))
        sheet(10, 6, plate, .013, ['hips', b], lambda u_, v_, side: mix(SLATE, STEEL, .5 + .5 * v_), lambda u_, v_, side: 2 + .9 * abs(u_ - .5) * 1.99, lambda u_, v_, side: 2 + v_)
else: sheet(16, 72, skirt, .010, LEGS, lambda u, v, side: LINEN * (.80 if side < 0 else 1), lambda u, v, side: 0 + .9 * min(.999, lap(u, v, side)), lambda u, v, side: 1 - v, 6, 4)
belt = lathe((0, 0, 0), (0, 0, 1), [(1.095, .176), (1.10, .186), (1.135, .190), (1.17, .186), (1.175, .176)], 60, .012, 1.13)
take(belt, 'hips', flat(RED if not NANO else GOLD), kind(5 if NANO else 0, deg), mark=lambda p, n: (p.z - 1.09) / .09 * .16)
gilt(ball((.196, 0, 1.135), (.022, .056, .050), (0, 0, 0), 24), 'hips', 'f0a028'); part(ball((.212, 0, 1.135), (.014, .034, .030)), mat('gem', 'ffe9a0'), 'hips')
if not NANO:
    def tail(u, v): w = .042 + .012 * v; return (.192 + .040 * v + .006 * math.sin(v * 7), .10 + .03 * v + (u - .5) * 2 * w, 1.12 - .44 * v)
    sheet(26, 8, tail, .010, ['hips', 'sash1', 'sash2'], lambda u, v, side: RED, lambda u, v, side: 0 + .9 * u, lambda u, v, side: 1 - v)

# ---- arms ----
for s, y in SIDES:
    A, B, C = (V(BONES[b + s][1]) for b in ('arm', 'fore', 'hand')); ax = (C - B).normalized(); up = (B - A).normalized()
    turn = lambda p, B=B, ax=ax, y=y: abs(math.atan2((p - B).dot(ax.cross(V((1, 0, 0))).normalized()), (p - B).dot((V((1, 0, 0)) - ax * ax.x).normalized()))) / math.pi
    deep = lambda p, n, B=B, ax=ax, L=(C - B).length: (p - B).dot(ax) / L
    if NANO:
        take(solid(limb([(A + V((0, .0, .01)), .100), (A.lerp(B, .45), (.088, .084, .09)), (B, .068), (B.lerp(C, .3), (.074, .070, .08)), (C, .046)]), .0115, 6, .55), ['chest', 'arm' + s, 'fore' + s], lambda p, n: mix(NIGHT, SLATE, .3 + .5 * smooth(-.4, .8, n.z + n.x * .5)), kind(2, turn), 6, deep, 2)
    else:
        arm = limb([(A + V((0, .0, .012)), .116), (A.lerp(B, .5), (.112, .106, .10)), (B + V((-.005, 0, 0)), (.098, .094, .09)), (B.lerp(C, .24), (.108, .104, .09)), (B.lerp(C, .40), (.082, .078, .06))])
        take(solid(arm, .0135, 5, .38), ['chest', 'arm' + s, 'fore' + s], lambda p, n: LINEN * (.84 + .16 * smooth(-.6, .4, n.z)), kind(0, turn), 6, lambda p, n, A=A, up=up: .11 * ((p - A).dot(up) - .185) / .075, 2)   # a woven band above the elbow
    # bracer: leather with a golden lip at both ends; living metal with a wing of blades later
    prof = [(-.005, .050), (.0, .058), (.06, .064), (.13, .073), (.175, .083), (.19, .083)]
    br = lathe(C, B - C, prof, 34, .012, .96); take(br, 'fore' + s, flat(mix(HIDE, RED, .25)) if not NANO else flat(STEEL), kind(6 if not NANO else 2, turn), mark=lambda p, n, C=C, B=B: (p - C).dot((B - C).normalized()) / .19)
    for h, r in ((.0, .0615), (.187, .086)): o = tube([C + (B - C).normalized() * h + (V((1, 0, 0)) - ax * ax.x).normalized() * math.cos(a) * r + ax.cross(V((1, 0, 0))).normalized() * math.sin(a) * r * .97 for a in (i / 28 * math.tau for i in range(29))], .0085, 7); gilt(o, 'fore' + s)
    # shoulder: a small round shield on each, with the sign again
    o_ = V((-.05, .62 * y, .62)).normalized(); c_ = A + V((-.004, .012 * y, .012))
    dome = lathe(c_ + o_ * .035, o_, [(.105, .004), (.100, .045), (.082, .083), (.05, .114), (.008, .132), (-.012, .138), (-.012, .132)], 40, .012)
    take(dome, 'arm' + s, flat(GOLD if NANO else mix(STEEL, SILVER, .2)), kind(5 if NANO else 2, lambda p: 0), mark=lambda p, n, c_=c_, o_=o_: 1 - (p - c_).dot(o_) / .15)
    lip = o_.cross(V((1, 0, 0))).normalized(); lup = lip.cross(o_); gilt(tube([c_ + o_ * .026 + lip * math.cos(a) * .137 + lup * math.sin(a) * .137 for a in (i / 34 * math.tau for i in range(35))], .0095, 7), 'arm' + s, 'f0a028')
    rosette(c_ + o_ * .139, o_, .046, 'arm' + s)
    if NANO:   # pinions of living metal over the shoulder and along the forearm
        for i in range(5):
            t = i / 4; pinion(c_ + V((-.05 - .012 * i, .02 * y, .07 - .022 * i)), (-.62 - .25 * t, (.34 + .12 * t) * y, .74 - .95 * t), (.5, 0, .6), .30 - .055 * t, .034, 'arm' + s, lambda u, v, side: mix(UMBER, TAWNY, v ** 1.6))
        for i in range(4): pinion(C.lerp(B, .20 + .2 * i) + V((-.045, .035 * y, 0)), V((-.75, .30 * y, 0)) + (B - C).normalized() * .9, (0, 1, 0), .20 - .02 * i, .026, 'fore' + s, lambda u, v, side: mix(UMBER, TAWNY, v ** 1.6))
    fist(s, y, (lambda p, n: mix(SLATE, STEEL, .5 + .4 * smooth(-.3, .7, n.x))) if NANO else (lambda p, n: mix(SKIN * .72, SKIN, smooth(-.7, .5, n.x * .7 + n.z * .3 + n.y * y * .5))), 1.12, kind(2) if NANO else None)

# ---- legs ----
for s, y in SIDES:
    A, B, C, D = (V(BONES[b + s][1]) for b in ('leg', 'shin', 'foot', 'foot')); D = V(BONES['foot' + s][2])
    legs = limb([((0, .095 * y, 1.02), (.112, .098, .10)), ((.02, .140 * y, .78), (.108, .098, .10)), ((.035, .165 * y, .56), (.106, .100, .10)), ((.018, .169 * y, .45), (.088, .083, .06)), ((.005, .172 * y, .37), (.070, .066, .05))])
    if NANO: take(solid(legs, .0125, 6, .4), ['hips', 'leg' + s, 'shin' + s], lambda p, n: mix(NIGHT, SLATE, .3 + .5 * smooth(-.4, .8, n.x)), kind(2, around((0, .16 * y))), 6, lambda p, n: p.z, 2)
    else: take(solid(legs, .0125, 6, .4), ['hips', 'leg' + s, 'shin' + s], lambda p, n: mix(NIGHT, INDIGO, .35 + .65 * smooth(-.7, .6, n.x + n.z * .4)), kind(0, around((0, .16 * y))), 6, lambda p, n: 1, 2)
    boot = limb([((.012, .170 * y, .42), (.090, .085, .03)), ((-.008, .176 * y, .27), (.070, .066, .06)), ((-.018, .180 * y, .13), (.062, .058, .05)), ((-.012, .181 * y, .07), (.075, .060, .06))]) + limb([((.0, .183 * y, .060), (.075, .058, .052)), ((.09, .192 * y, .052), (.075, .062, .045)), ((.17, .200 * y, .045), (.060, .054, .038)), ((.232, .206 * y, .058), (.022, .024, .022)), ((.262, .209 * y, .082), (.010, .012, .012))])
    take(solid(boot, .0105, 5, .42), ['shin' + s, 'foot' + s], (lambda p, n: mix(SLATE, STEEL, .3 + .6 * smooth(-.5, .7, n.x + n.z))) if NANO else (lambda p, n: mix(WINE, mix(HIDE, RED, .55), smooth(-.7, .6, n.x + n.z * .5))), kind(2 if NANO else 6, around((-.01, .176 * y))), 6, lambda p, n: p.z / .42, 2)
    gilt(tube([(.012 + .098 * math.cos(a), .170 * y + .093 * math.sin(a), .432 + .018 * math.cos(a)) for a in (i / 30 * math.tau for i in range(31))], .012, 8), 'shin' + s, 'f0a028')
    if NANO:
        k = lathe((.075, .164 * y, .545), (1, .08 * y, .25), [(.088, .004), (.082, .04), (.055, .078), (.0, .104), (-.012, .104)], 30, .012); take(k, 'shin' + s, flat(GOLD), kind(5))
        for i in range(3): pinion((-.055, .185 * y, .40 - .09 * i), (-.75, .25 * y, .55), (0, 1, 0), .17 - .02 * i, .024, 'shin' + s, lambda u, v, side: mix(UMBER, TAWNY, v ** 1.6))

# ---- cloak, clasped on the right shoulder as princes wore it ----
def cloak(u, v):
    a = (u - .5) * 2; k = v ** .8; w = .305 + .215 * k; fold = math.sin(a * 8.5 + .6) * (.004 + .030 * k) + math.sin(a * 4 - 1) * .018 * k
    x = -.168 - .18 * k - .05 * k * k + (.135 - .02 * k) * abs(a) ** 2.6 * (1 - .35 * k) - fold; return (x, a * w * (1 - .06 * k), 1.752 - .055 * abs(a) ** 2 - 1.28 * v + .02 * math.cos(a * 8.5) * v)
CAPE = ['cloth1', 'cloth2', 'cloth3']
if NANO:   # rows of long blades: the cloak has become the back of an eagle
    for r in range(6):
        for i in range(9 - r % 2):
            m = 9 - r % 2; u0 = (i + .5) / m; v0 = .02 + r * .145; a0 = V(cloak(u0, v0)); a1 = V(cloak(u0 + (u0 - .5) * .03, min(1, v0 + .27 + .02 * r))); d = (a1 - a0); side_ = V((0, 1, 0)); out = d.cross(side_).normalized(); out = out if out.x < 0 else -out; w0 = .052 + .006 * r
            def blade(u, v, a0=a0, d=d, out=out, w0=w0, r=r): w = w0 * math.sin(math.pi * min(1, .30 + v * .52)) * (1 if v < .55 else max(.03, 1 - ((v - .55) / .45) ** 2)); return tuple(a0 + d * v + V((0, (u - .5) * 2 * w, 0)) + out * (.010 + .016 * math.sin(math.pi * u) + .02 * v))
            sheet(9, 4, blade, .008, ['chest'] + CAPE if r == 0 else CAPE, lambda u, v, side, r=r: mix(mix(UMBER, SLATE, .35 - .06 * r), TAWNY, (.25 + .11 * r) * v ** 1.8), lambda u, v, side: 2 + .9 * abs(u - .5) * 1.99, lambda u, v, side: 2 + v, 1)
else: sheet(36, 56, cloak, .012, ['chest'] + CAPE, lambda u, v, side: mix(WINE, RED, .15 if side < 0 else .92), lambda u, v, side: 0 + .9 * min(.999, abs(u - .5) * 2), lambda u, v, side: min(1 - v, 2.2 * min(u, 1 - u) + .0), 4, 3)
for y in (1, -1): part(tube([V(cloak(.5 + y * (.5 - .12 * t), .0)) + V((-.0, 0, .012)) for t in (i / 10 for i in range(11))], [.030 - .008 * abs(t - .5) for t in (i / 10 for i in range(11))], 9), mat('cloth', 'c01f2b'), 'chest')
gilt(ball((.085, -.205, 1.725), (.020, .042, .042), (.0, -.5, -.6), 24), 'chest', 'f0a028'); part(ball((.103, -.215, 1.736), (.012, .024, .024), (.0, -.5, -.6), 18), mat('gem', 'ffe9a0'), 'chest')

# ---- the axe of stone, one in each hand: only the nearer one is ever shown ----
for s, y in SIDES:
    d_ = (V(BONES['hand' + s][2]) - V(BONES['hand' + s][1])).normalized(); f_ = (V((1, 0, 0)) - d_ * d_.x).normalized(); inn = d_.cross(f_).normalized(); inn = inn if inn.y * y < 0 else -inn; G = V(BONES['hand' + s][1]) + d_ * .118 + inn * .036; bone = 'axe' + s
    line = [G - f_ * .20 - d_ * .012, G - f_ * .05, G + f_ * .16 + d_ * .004, G + f_ * .36, G + f_ * .50 - d_ * .010]
    take(solid(limb(list(zip(line, (.024, .0175, .0165, .018, .021)))), .0075, 2, .4), bone, (lambda p, n: mix(SLATE, STEEL, .5)) if NANO else (lambda p, n: mix(OAK * .6, OAK, smooth(-.6, .6, n.z))), kind(2 if NANO else 7), mark=lambda p, n: .5)
    h = G + f_ * .425 - d_ * .004; blade = [((h - d_ * .085), (.032, .034, .030)), ((h - d_ * .05), (.040, .038, .035)), (h, (.052, .044, .045)), ((h + d_ * .05), (.055, .036, .035)), ((h + d_ * .10), (.074, .025, .03)), ((h + d_ * .145), (.098, .0135, .026)), ((h + d_ * .168), (.108, .0055, .014))]
    take(solid(limb(blade), .0078, 3, .5), bone, (lambda p, n: mix(STEEL, SILVER, .4)) if NANO else (lambda p, n, h=h: mix(STONE * .72, STONE * 1.15, smooth(.02, .16, (p - h).length))), kind(7 if not NANO else 2), mark=lambda p, n, h=h, d_=d_: min(1, max(0, ((p - h).dot(d_) + .09) / .26)))
    for k in (-.052, -.034, .034, .052): part(tube([h + f_ * k + (d_ * math.cos(a) * .050 + inn * math.sin(a) * .047) for a in (i / 18 * math.tau for i in range(19))], .0062, 6), mat('cloth', 'c01f2b'), bone)
    for sg in (1, -1): rosette(h + d_ * .085 + inn * sg * .031, inn * sg, .030, bone, up=tuple(-d_))
    part(tube([line[0] + d_ * .0, line[0] - f_ * .02 + d_ * .05, line[0] - f_ * .005 + d_ * .11], [.006, .006, .003], 6), mat('cloth', 'c01f2b'), bone)

# ---- helm of the forged one: tall, with a guard for the nose and an eagle's wings ----
if NANO:
    dome = lathe(at(-.02, 0, .062), (-.10, 0, 1), [(.330, .003), (.300, .010), (.255, .022), (.215, .052), (.17, .092), (.11, .134), (.05, .158), (.0, .166), (-.012, .172), (-.022, .172)], 52, .012, .94); take(dome, 'head', flat(mix(STEEL, SILVER, .35)), kind(2, lambda p: abs(math.atan2(p.y, p.x - H[0] + .02)) / math.pi), mark=lambda p, n: (p.z - H[2] - .04) / .36)
    gilt(tube([at(-.02 + .172 * math.cos(a), .160 * math.sin(a), .052 + .016 * math.cos(a)) for a in (i / 44 * math.tau for i in range(45))], .0135, 8), 'head', 'f0a028'); part(ball(at(-.055, 0, .400), .018), mat('gem', 'ffe9a0'), 'crest')
    take(solid(limb([(at(.156, 0, .075), (.010, .022, .02)), (at(.178, 0, .020), (.009, .012, .02)), (at(.198, 0, -.030), (.008, .017, .012))]), .005, 1, .7), 'head', flat(GOLD), kind(5)); rosette(at(.168, 0, .108), (1, 0, .35), .036, 'head')
    def mail(u, v): a = math.pi + (u - .5) * 3.9; r_ = 1.03 + .10 * v + .02 * math.sin(a * 7) * v + .20 * max(0, -math.cos(a)) * min(1, v * 3); return tuple(V(at(-.028 + .172 * r_ * math.cos(a) - .03 * v * v, .164 * r_ * math.sin(a), .046 - .235 * v)))
    sheet(14, 40, mail, .010, ['head', 'hair1'], lambda u, v, side: mix(SLATE, STEEL, .75), lambda u, v, side: 4 + .9 * u, lambda u, v, side: v * .85, 1)
    for y in (1, -1):   # oak leaves of gold along the rim
        for i in range(5):
            a = .30 + i * .27; q = V(at(-.02 + .180 * math.cos(a), .168 * math.sin(a) * y, .062)); d = V((-math.sin(a) * .9, math.cos(a) * y * .9, .62)); pinion(q, d, (math.cos(a) * .2, math.sin(a) * y * .2, 1), .085, .021, 'head', lambda u, v, side: mix(GOLD * .8, GOLD, v), .010, 6)

# ---- small stars that stand over his shoulders when the Core wakes ----
for s, y in SIDES:
    for x, w, z, r in ((-.10, .20, 1.80, .018), (-.15, .27, 1.86, .013), (-.19, .22, 1.90, .010)): part(ball((x, w * y, z), r), mat('gem', 'ffe9a0'), 'wake' + s)
finish(NAME)
