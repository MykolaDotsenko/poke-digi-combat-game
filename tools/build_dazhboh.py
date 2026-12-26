"""Builds Dazhboh, the giver of sunlight, as rigged GLBs.  Needs: pip install bpy

Usage: python tools/build_dazhboh.py -- dazhboh|dazhboh3|prominchyk|dazhboh-horse
What is known of him is little: the chronicle calls him the Sun, son of Svaroh, and princes counted themselves his grandsons. The rest is our own drawing.
"""
import os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from god_kit import *

NAME = sys.argv[sys.argv.index('--') + 1]; NANO = NAME.endswith('3')
begin(); random.seed(11)
if NAME in ('prominchyk', 'dazhboh-horse'):
    import runpy; runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), {'prominchyk': 'dazhboh_idol.py', 'dazhboh-horse': 'dazhboh_horse.py'}[NAME])); finish(NAME); sys.exit()
frame(1.03)
SKIN, WARM, HAIR, HONEY, UMBRA = map(lin, ('f2c09a', 'e07a5c', 'ffd35c', 'e08a1e', 'a3560f'))
GOLD, OCHRE, SAFFRON, CORAL, ROSE, LINEN, SKY, DEEP, CALF = map(lin, ('f9b730', 'b0661a', 'f2992c', 'e4573f', 'a02a3c', 'fcf4e4', '3f9fdc', '1c5a9a', 'c98a4a'))
ENAMEL, SHADE, BRASS, ASHEN = map(lin, ('fff2dc', 'd9a86a', 'c07a22', '5a3a24'))
H = (.050, 0, 1.985); HEADS, TORSO = ['head', 'jaw'], ['hips', 'spine', 'chest']

# ---- skeleton of what hangs loose ----
BONES |= {'hair1': ('head', (-.085, 0, 2.00), (-.150, 0, 1.86)), 'hair2': ('hair1', (-.150, 0, 1.86), (-.205, 0, 1.70)), 'crest': ('head', (.03, 0, 2.16), (-.04, 0, 2.27)),
          'cloth1': ('hips', (-.17, 0, 1.12), (-.25, 0, .86)), 'cloth2': ('cloth1', (-.25, 0, .86), (-.33, 0, .56)),
          'sash1': ('hips', (.15, .15, 1.12), (.20, .175, .92)), 'sash2': ('sash1', (.20, .175, .92), (.215, .185, .68))}
for s, y in SIDES:
    BONES |= {'wisp' + s: ('head', (.085, .125 * y, 1.99), (.095, .150 * y, 1.86)), 'wake' + s: ('chest', (-.10, .20 * y, 1.70), (-.22, .30 * y, 1.86)),
              'spear' + s: ('hand' + s, (.05, .53 * y, .95), (.25, .53 * y, .95)), 'shield' + s: ('hand' + s, (.05, .53 * y, .95), (.15, .53 * y, .95))}
GIRTH.update({'cloth1': .14, 'cloth2': .14})

# ---- face: young, open, and quite sure that everybody is glad to see it ----
head, at = face(H, .985, ratio=.36, young=1)
def complexion(p, n):
    x, y, z = p.x - H[0], abs(p.y), p.z - H[2]; c = mix(SKIN * .82, SKIN, smooth(-.7, .5, n.z + .5 * n.x))
    c = mix(c, WARM, .50 * smooth(.050, .014, V((x - .104, y - .070, z + .046)).length) + .30 * smooth(.028, .008, V((x - .176, y, z + .034)).length) + .35 * smooth(.03, .01, abs(y - .122)) * smooth(.06, .02, abs(z + .01)))
    for fx, fy, fz in ((.128, .052, -.030), (.120, .068, -.026), (.124, .060, -.040), (.112, .078, -.036)): c = mix(c, HONEY * .62, .5 * smooth(.0052, .002, V((x - fx, y - fy, z - fz)).length))   # freckles, naturally
    return mix(c, SKIN * .66, .50 * smooth(.044, .02, V((x - .108, y - .050, z - .002)).length) + .45 * smooth(-.11, -.2, z))
take(head, HEADS, complexion, kind(1), 6)
take(solid(limb([((-.01, 0, 1.70), (.092, .096, .06)), ((.0, 0, 1.80), (.072, .070, .05)), ((.02, 0, 1.90), (.076, .074, .05))]), .011, 4, .5), ['chest', 'head'], lambda p, n: SKIN * .80, kind(1))
for y in (1, -1): eye(at(.1035, .0500 * y, -.002), y, .40, 1.05, 'ffb02e' if not NANO else 'ffd76a')
part(tube([at(.1385 - .012 * (t * 2 - 1) ** 2 * 1.6, .034 * (t * 2 - 1), -.0895 + .0085 * (t * 2 - 1) ** 2) for t in (i / 10 for i in range(11))], [.0035 + .0032 * math.sin(math.pi * i / 10) for i in range(11)], 6), mat('mouth', '8a2a2c'), 'jaw')   # a smile that stays
wheat = lambda p, n: mix(UMBRA, mix(HONEY, HAIR, smooth(-.25, .55, n.z + .35 * n.x)), smooth(-1.0, .1, n.z + .3 * n.x))
for y in (1, -1): locks([[(at(.147, .018 * y, .040), .0055), (at(.138, .044 * y, .058), .0098), (at(.110, .078 * y, .070), .0085), (at(.080, .104 * y, .062), .002)]], 'head', lambda p, n: mix(UMBRA, HONEY, .5), .0043, 1, .75)
# hair: the wind of a gallop never leaves it; every lock ends like a small flame
mane = []
for i in range(11):
    a = (i - 5) / 5; w = math.sin(a * 1.42); t = 1 - abs(a); f = (0, 1)[i % 2]; l = .05 * f + .02 * t
    mane.append([(at(.104 - .080 * abs(a) ** 1.7, .104 * w, .100 + .040 * t), .020), (at(.052 - .07 * abs(a), .126 * w, .172 + .030 * t - .05 * abs(a)), .038), (at(-.050 - .02 * t, .142 * w, .176 - .060 * abs(a) + .02 * f), .049), (at(-.140 - .03 * t, .150 * w, .080 - .02 * abs(a)), .047),
                 (at(-.172 - .03 * t, .158 * w, -.028), .040), (at(-.188 - .04 * t - l * .4, .172 * w, -.118 - l * .4), .029), (at(-.232 - .05 * t - l * .6, .196 * w, -.168 - l * .5), .016), (at(-.290 - .05 * t - l * .8, .214 * w, -.170 - l * .3), .002)])
for i, (a, h, r) in enumerate(((-.55, .10, .030), (-.18, .145, .036), (.20, .130, .035), (.58, .095, .029), (.0, .10, .032))):   # tongues that stand up over the brow
    x0 = .070 - .055 * (i == 4) - .02 * abs(a); mane.append([(at(x0, .120 * a, .150), r), (at(x0 - .010, .135 * a, .150 + h * .55), r * .92), (at(x0 - .060, .165 * a, .150 + h * .95), r * .55), (at(x0 - .118, .185 * a, .150 + h * 1.05), .002)])
def tint(p, n): return mix(wheat(p, n), HAIR * 1.05, .4 * smooth(2.10, 2.24, p.z))
locks(mane, ['head', 'hair1', 'hair2', 'crest'], tint, .0112, 2, .45, 5)
for s, y in SIDES:   # two curls beside the ears
    locks([[(at(.070, .108 * y, .072), .017), (at(.046, .134 * y, .018), .024), (at(.026, .142 * y, -.052), .023), (at(.044, .150 * y, -.110), .016), (at(.076, .152 * y, -.128), .009), (at(.090, .150 * y, -.110), .002)],
           [(at(.020, .126 * y, .066), .022), (at(-.030, .146 * y, -.030), .030), (at(-.050, .154 * y, -.112), .025), (at(-.030, .166 * y, -.168), .015), (at(.004, .172 * y, -.180), .002)]], ['head', 'wisp' + s], tint, .0092, 2, .5, 6)

# ---- the disc behind his shoulders: a sunrise he never takes off ----
D = V((-.300, 0, 1.800)); out = V((1, 0, .10)).normalized(); up_ = V((-.10, 0, 1)).normalized(); wh = lambda a, r, d=0: D + V((0, 1, 0)) * math.sin(a) * r + up_ * math.cos(a) * r + out * d
R0 = .300 if not NANO else .335
for r, w, c in ((R0, .017, 'ffc23e'), (R0 - .055, .0085, 'e8932a'), (R0 - .20, .010, 'ffc23e')): gilt(tube([wh(i / 56 * math.tau, r) for i in range(57)], w, 9), 'chest', c)
for i in range(16):
    a = i / 16 * math.tau; long = (.115 if i % 2 == 0 else .066) * (1.25 if NANO else 1); w = .034 if i % 2 == 0 else .024
    def ray(u, v, a=a, long=long, w=w): return tuple(wh(a, R0 + .008 + long * v) + (wh(a + math.pi / 2, 1) - D) * (u - .5) * 2 * w * (1 - v) ** .8 + out * .012 * math.sin(math.pi * u))
    sheet(6, 4, ray, .010, 'chest', lambda u, v, side: mix(GOLD, HAIR, v), lambda u, v, side: 5.45, lambda u, v, side: .5, 0)
    if i % 2 == 0: part(ball(wh(a, R0 - .027, .006), .0125, seg=8), mat('gem', 'ffe08a'), 'chest')
    if i % 2: gilt(tube([wh(a, R0 - .196), wh(a, R0 - .06)], .0062, 6), 'chest', 'e8932a')
for y in (1, -1): gilt(tube([(-.285, .07 * y, 1.70), (-.20, .11 * y, 1.70), (-.13, .13 * y, 1.68)], .012, 7), 'chest', 'b0661a')

# ---- trunk: a shirt of small golden scales ----
trunk = limb([((0, 0, 1.06), (.138, .168, .09)), ((.0, 0, 1.18), (.126, .152, .10)), ((.005, 0, 1.34), (.144, .184, .10)), ((.010, 0, 1.52), (.168, .238, .11)), ((-.005, 0, 1.65), (.140, .222, .075))])[::2]
for y in (1, -1): trunk += [((.066, .105 * y, 1.55), (.100, .118, .082)), ((-.01, .270 * y, 1.655), (.098, .092, .090)), ((-.03, .14 * y, 1.710), (.082, .12, .055))]
deg, row = around(), lambda p, n: (p.z - 1.10) / .66
if NANO: take(solid(trunk, .0135, 7, .42), TORSO + ['armL', 'armR'], lambda p, n: mix(SHADE, ENAMEL, .25 + .75 * smooth(-.4, .7, n.x + n.z * .5)), kind(2, deg), 5, row, 3)
else: take(solid(trunk, .0135, 7, .42), TORSO + ['armL', 'armR'], lambda p, n: mix(GOLD, HAIR, .2 + .8 * smooth(-.6, .8, n.z * .6 + n.x * .5)), kind(4, deg), 5, row, 3)
ring = lambda cx, cz, rx, ry, tilt=0, n=44: [V((cx + rx * math.cos(a), ry * math.sin(a), cz - tilt * math.cos(a))) for a in (i / n * math.tau for i in range(n + 1))]
if not NANO:   # a wide collar of coral cloth, sewn with gold
    def bib(u, v): a = (u - .5) * math.tau * .995; r = .5 + .5 * v; return (.004 + math.cos(a) * (.098 + .118 * v), math.sin(a) * (.104 + .185 * v), 1.782 - .030 * math.cos(a) - .115 * v ** 1.7 - .020 * math.cos(a) * v)
    sheet(9, 56, bib, .013, ['chest', 'armL', 'armR'], lambda u, v, side: mix(ROSE, CORAL, .3 if side < 0 else .95), lambda u, v, side: .9 * min(.999, abs(u - .5) * 2), lambda u, v, side: (1 - v) * .17, 2)
gilt(tube(ring(.004, 1.768, .104, .110, .030), .016, 9), 'chest', 'ffc23e')
C_, N_ = V((.192, 0, 1.560)), V((1, 0, .10)); gilt(ball(C_, (.026, .066, .066), (0, -.10, 0), 28), 'chest', 'ffc23e'); part(ball(C_ + N_ * .020, (.018, .042, .042), (0, -.10, 0), 22), mat('gem', 'ffcf5a'), 'chest')
for i in range(12): a = i / 12 * math.tau; d = V((0, math.sin(a), math.cos(a))); gilt(ball(C_ + d * .084 - N_ * .004, (.008, .010, .024 if i % 2 == 0 else .016), (-a, 0, 0), 10), 'chest', 'ffd05a')

# ---- open coat below the belt, shirt under it ----
def coat(u, v):
    a = (u - .5) * math.tau * .80 + math.pi; k = v ** .85; fold = .013 * math.sin(a * 7) * k + .008 * math.sin(a * 4 + 1) * k; rx, ry = .168 + .150 * k + fold, .190 + .125 * k + fold; return (math.cos(a) * rx * (1.10 if math.cos(a) < 0 else 1) + .005, math.sin(a) * ry, 1.135 - (.62 + .05 * math.cos(a) ** 2) * v)
def shirt(u, v):
    a = (u - .5) * math.tau * .985; k = v ** .9; fold = .010 * math.sin(a * 9) * k; rx, ry = .158 + .070 * k + fold, .178 + .078 * k + fold; return (math.cos(a) * rx + .012, -math.sin(a) * ry, 1.13 - .36 * v - .02 * math.cos(a) * k)
LEGS = ['hips', 'legL', 'legR']
if NANO:
    take(lathe((0, 0, 0), (0, 0, 1), [(1.13, .165), (1.08, .184), (1.0, .200)], 48, .014, 1.12), 'hips', lambda p, n: SHADE, kind(2, deg))
    for ly, n_, l_ in ((0, 11, .44), (1, 10, .30)):   # two rows of petals, like a sunflower upside down
        for i in range(n_):
            a = (i + .5 * ly) / n_ * math.tau; d = V((math.cos(a) * (.180 + .02 * ly), math.sin(a) * (.205 + .02 * ly), 0)); u = d.normalized(); q = V((-u.y, u.x, 0)); top = V((0, 0, 1.075)) + d; low = V((0, 0, 1.075 - l_)) + d * (1.46 + .05 * ly)
            def petal(u_, v_, top=top, low=low, q=q, u=u): w = .074 * math.sin(math.pi * min(1, .28 + v_ * .5)) * (1 if v_ < .55 else max(.03, 1 - ((v_ - .55) / .45) ** 2)); return tuple(top.lerp(low, v_) + q * (u_ - .5) * 2 * w + u * (.03 * math.sin(math.pi * u_) + .03 * v_ * v_))
            sheet(10, 6, petal, .012, ['hips', 'leg' + ('L' if u.y > 0 else 'R')], (lambda u_, v_, side: mix(BRASS, GOLD, .3 + .7 * v_)) if ly else (lambda u_, v_, side: mix(SHADE, ENAMEL, .3 + .7 * v_)), (lambda u_, v_, side: 5.45) if ly else (lambda u_, v_, side: 2 + .9 * abs(u_ - .5) * 1.99), (lambda u_, v_, side: .5) if ly else (lambda u_, v_, side: 2 + v_))
else:
    sheet(12, 64, shirt, .009, LEGS, lambda u, v, side: LINEN * (.82 if side < 0 else 1), lambda u, v, side: .9 * min(.999, abs(u - .5) * 2), lambda u, v, side: 1 - v, 4, 4)
    sheet(20, 64, coat, .013, LEGS + ['cloth1', 'cloth2'], lambda u, v, side: mix(ROSE, CORAL, .5) if side < 0 else mix(HONEY, SAFFRON, .85), lambda u, v, side: .9 * min(.999, abs(u - .5) * 2), lambda u, v, side: min(1 - v, 1.9 * min(u, 1 - u)), 5, 4)
take(lathe((0, 0, 0), (0, 0, 1), [(1.090, .166), (1.095, .178), (1.135, .182), (1.175, .177), (1.18, .166)], 60, .012, 1.12), 'hips', flat(CORAL if not NANO else GOLD), kind(5 if NANO else 0, deg), mark=lambda p, n: (p.z - 1.085) / .10 * .16)
gilt(ball((.190, 0, 1.135), (.020, .050, .050), (0, 0, 0), 24), 'hips', 'ffc23e'); part(ball((.205, 0, 1.135), (.013, .030, .030)), mat('gem', 'ffcf5a'), 'hips')
if not NANO:
    def ribbon(u, v): w = .036 + .010 * v; return (.165 + .055 * v + .008 * math.sin(v * 7), .150 + .035 * v + (u - .5) * 2 * w, 1.12 - .48 * v)
    sheet(24, 8, ribbon, .010, ['hips', 'sash1', 'sash2'], lambda u, v, side: CORAL, lambda u, v, side: .9 * u, lambda u, v, side: 1 - v)

# ---- arms ----
for s, y in SIDES:
    A, B, C = (V(BONES[b + s][1]) for b in ('arm', 'fore', 'hand')); ax = (C - B).normalized(); up = (B - A).normalized()
    turn = lambda p, B=B, ax=ax, y=y: abs(math.atan2((p - B).dot(ax.cross(V((1, 0, 0))).normalized()), (p - B).dot((V((1, 0, 0)) - ax * ax.x).normalized()))) / math.pi
    deep = lambda p, n, B=B, ax=ax, L=(C - B).length: (p - B).dot(ax) / L
    if NANO: take(solid(limb([(A + V((0, .0, .01)), .092), (A.lerp(B, .45), (.080, .076, .09)), (B, .062), (B.lerp(C, .3), (.068, .064, .08)), (C, .044)]), .0115, 6, .55), ['chest', 'arm' + s, 'fore' + s], lambda p, n: mix(SHADE, ENAMEL, .2 + .8 * smooth(-.4, .7, n.z + n.x * .5)), kind(2, turn), 6, deep, 2)
    else: take(solid(limb([(A + V((0, .0, .010)), .106), (A.lerp(B, .5), (.100, .095, .10)), (B + V((-.005, 0, 0)), (.088, .084, .09)), (B.lerp(C, .24), (.096, .092, .09)), (B.lerp(C, .40), (.074, .070, .06))]), .0135, 5, .38), ['chest', 'arm' + s, 'fore' + s], lambda p, n: LINEN * (.86 + .14 * smooth(-.6, .4, n.z)), kind(0, turn), 6, lambda p, n, A=A, up=up: .11 * ((p - A).dot(up) - .195) / .075, 2)
    w_ = (B - C).normalized(); e1 = (V((1, 0, 0)) - ax * ax.x).normalized(); e2 = ax.cross(V((1, 0, 0))).normalized()
    take(lathe(C, B - C, [(-.005, .047), (.0, .054), (.06, .059), (.13, .068), (.185, .078), (.20, .078)], 34, .012, .96), 'fore' + s, flat(GOLD), kind(5, turn))
    for h, r in ((.0, .0575), (.100, .067), (.197, .081)): gilt(tube([C + w_ * h + e1 * math.cos(a) * r + e2 * math.sin(a) * r * .97 for a in (i / 28 * math.tau for i in range(29))], .0085, 7), 'fore' + s, 'ffd05a')
    # shoulder: three petals of gold, one on another
    o_ = V((-.05, .70 * y, .55)).normalized(); c_ = A + V((-.004, .010 * y, .010))
    for j in range(3 if not NANO else 4):
        for i in range(5 - (j == 0)):
            m = 5 - (j == 0); a = ((i + .5) / m - .5) * 2.6; q = V((math.sin(a), 0, 0)) + V((0, .50 * y, .55)) * math.cos(a) * .6; b0 = c_ + o_ * (.098 - .010 * j) + V((math.sin(a) * .050, 0, 0)) + V((0, .5 * y, -.60)) * (.030 * j); way = V((math.sin(a) * .75, .72 * y, -.42 - .22 * j)); long = .118 + .012 * j
            def pet(u, v, b0=b0, way=way.normalized(), long=long, o_=o_): e = way.cross(o_).normalized(); wd = .042 * math.sin(math.pi * min(1, .30 + v * .52)) * (1 if v < .5 else max(.03, 1 - ((v - .5) / .5) ** 2)); return tuple(b0 + way * long * v + e * (u - .5) * 2 * wd + o_ * (.016 * math.sin(math.pi * u) + .012 * math.sin(math.pi * v)))
            sheet(7, 4, pet, .009, 'arm' + s, lambda u, v, side, j=j: mix(OCHRE, GOLD, .35 + .65 * v), lambda u, v, side: 5.45, lambda u, v, side: .5, 0)
    gilt(ball(c_ + o_ * .096, (.040, .040, .024), tuple(o_.to_track_quat('Z', 'Y').to_euler()), 18), 'arm' + s, 'ffc23e'); part(ball(c_ + o_ * .115, .017), mat('gem', 'ffcf5a'), 'arm' + s)
    fist(s, y, (lambda p, n: mix(BRASS, GOLD, .5 + .5 * smooth(-.3, .7, n.x))) if NANO else (lambda p, n: mix(SKIN * .76, SKIN, smooth(-.7, .5, n.x * .7 + n.z * .3 + n.y * y * .5))), 1.06, kind(2) if NANO else None)

# ---- legs: breeches the colour of noon, boots with toes that look up ----
for s, y in SIDES:
    legs = limb([((0, .092 * y, 1.02), (.104, .092, .10)), ((.02, .138 * y, .78), (.106, .096, .10)), ((.035, .165 * y, .56), (.104, .098, .10)), ((.018, .169 * y, .45), (.082, .077, .06)), ((.005, .172 * y, .37), (.064, .060, .05))])
    if NANO: take(solid(legs, .0125, 6, .4), ['hips', 'leg' + s, 'shin' + s], lambda p, n: mix(SHADE, ENAMEL, .2 + .8 * smooth(-.4, .7, n.x)), kind(2, around((0, .16 * y))), 6, lambda p, n: p.z, 2)
    else: take(solid(legs, .0125, 6, .4), ['hips', 'leg' + s, 'shin' + s], lambda p, n: mix(DEEP, SKY, .15 + .85 * smooth(-.7, .6, n.x + n.z * .4)), kind(0, around((0, .16 * y))), 6, lambda p, n: 1, 2)
    boot = limb([((.012, .170 * y, .42), (.083, .078, .03)), ((-.008, .176 * y, .27), (.064, .060, .06)), ((-.018, .180 * y, .13), (.056, .053, .05)), ((-.012, .181 * y, .07), (.070, .056, .06))]) + limb([((.0, .183 * y, .058), (.070, .054, .050)), ((.09, .192 * y, .050), (.070, .058, .043)), ((.17, .200 * y, .044), (.055, .050, .036)), ((.236, .206 * y, .060), (.022, .023, .021)), ((.272, .209 * y, .096), (.011, .012, .013)), ((.268, .209 * y, .122), (.004, .005, .006))])
    take(solid(boot, .0105, 5, .42), ['shin' + s, 'foot' + s], (lambda p, n: mix(BRASS, GOLD, .3 + .7 * smooth(-.5, .7, n.x + n.z))) if NANO else (lambda p, n: mix(ROSE, CORAL, smooth(-.7, .5, n.x + n.z * .5))), kind(2 if NANO else 6, around((-.01, .176 * y))), 6, lambda p, n: p.z / .42, 2)
    gilt(tube([(.012 + .090 * math.cos(a), .170 * y + .085 * math.sin(a), .432 + .018 * math.cos(a)) for a in (i / 30 * math.tau for i in range(31))], .012, 8), 'shin' + s, 'ffc23e')
    if NANO:
        take(lathe((.072, .164 * y, .545), (1, .08 * y, .25), [(.092, .004), (.084, .04), (.055, .076), (.0, .100), (-.012, .100)], 30, .012), 'shin' + s, flat(GOLD), kind(5))
        for i in range(7): a = (i / 6 - .5) * 2.7; pinion(V((.078, .168 * y, .55)) + V((0, math.sin(a), math.cos(a))) * .088, V((.10, math.sin(a), math.cos(a))), (0, math.cos(a), -math.sin(a)), .075, .022, 'shin' + s, lambda u, v, side: mix(BRASS, GOLD, v), .008, 5)
    else: gilt(ball((.090, .171 * y, .425), (.016, .024, .030)), 'shin' + s, 'ffc23e')

# ---- spear and shield, one of each in either hand: the nearer hand shows the spear, the farther one the shield ----
for s, y in SIDES:
    d_ = (V(BONES['hand' + s][2]) - V(BONES['hand' + s][1])).normalized(); f_ = (V((1, 0, 0)) - d_ * d_.x).normalized(); inn = d_.cross(f_).normalized(); inn = inn if inn.y * y < 0 else -inn; G = V(BONES['hand' + s][1]) + d_ * .112 + inn * .034; bone = 'spear' + s
    pt = lambda f, d=0, i=0: G + f_ * f + d_ * d + inn * i
    take(solid(limb([(pt(-.80), .0125), (pt(-.40), .0155), (pt(0), .0160), (pt(.45), .0160), (pt(.80), .0145)]), .0072, 2, .4), bone, (lambda p, n: mix(SHADE, ENAMEL, .6)) if NANO else (lambda p, n: mix(CALF * .6, CALF, smooth(-.6, .6, n.z))), kind(2 if NANO else 7), mark=lambda p, n: .5)
    def leaf(u, v): w = (.012 + .058 * math.sin(math.pi * min(1, v * 1.25) ** .8) if v < .8 else .055 * ((1 - v) / .2) ** .8 * .72 + .001); return tuple(pt(.83 + .34 * v, (u - .5) * 2 * w, .013 * (1 - abs(u - .5) * 2) * (1 - v) ** .4))
    def leafb(u, v): w = (.012 + .058 * math.sin(math.pi * min(1, v * 1.25) ** .8) if v < .8 else .055 * ((1 - v) / .2) ** .8 * .72 + .001); return tuple(pt(.83 + .34 * v, (.5 - u) * 2 * w, -.013 * (1 - abs(u - .5) * 2) * (1 - v) ** .4))
    for q in (leaf, leafb): sheet(14, 6, q, .005, bone, lambda u, v, side: mix(HAIR, LINEN, .25 + .6 * abs(u - .5) * 2), lambda u, v, side: 5.45, lambda u, v, side: .5, 0)
    gilt(tube([pt(.76), pt(.80), pt(.86)], [.021, .026, .015], 10), bone, 'ffc23e'); part(ball(pt(.80), (.030, .030, .030)), mat('gem', 'ffcf5a'), bone); gilt(ball(pt(-.82), .022), bone, 'ffc23e')
    for k in (1, -1): gilt(tube([pt(.80, .02 * k), pt(.835, .070 * k), pt(.89, .088 * k)], [.011, .009, .002], 7), bone, 'ffc23e')   # two small rays under the blade
    if not NANO:   # a red ribbon under the head
        def streamer(u, v): return tuple(pt(.745 - .22 * v, .022 + .050 * v + .012 * math.sin(v * 8), (u - .5) * .045))
        sheet(10, 3, streamer, .006, bone, lambda u, v, side: CORAL, lambda u, v, side: .45, lambda u, v, side: 1, 0)
    # shield: round, a face of light on it; the bone looks out of its middle
    c0 = V(BONES['hand' + s][1]) + d_ * .10; n_, u_ = f_, -d_; v_ = n_.cross(u_).normalized(); bone = 'shield' + s; SR = .335; sh = lambda a, r, d=0: c0 + n_ * (.085 + d) + u_ * math.cos(a) * r + v_ * math.sin(a) * r
    bowl = lathe(c0 + n_ * .085, n_, [(.078, .004), (.074, .08), (.062, .15), (.040, .22), (.012, .29), (-.004, SR), (-.016, SR)], 56, .014)
    def face_(p, n, c0=c0, u_=u_, v_=v_):
        q = p - c0; r = math.hypot(q.dot(u_), q.dot(v_)) / SR; a = math.atan2(q.dot(v_), q.dot(u_)); k = abs((a / math.tau * 16) % 1 - .5) * 2; edge = .52 + .36 * k ** 1.2
        return mix(HAIR, mix(CORAL, ROSE, .5 * r) if not NANO else ENAMEL, smooth(edge - .02, edge + .02, r)) if r > .40 else GOLD
    take(bowl, bone, face_, kind(5 if NANO else 0), mark=lambda p, n: 1)
    gilt(tube([sh(i / 60 * math.tau, SR, -.004) for i in range(61)], .0165, 9), bone, 'ffc23e'); gilt(tube([sh(i / 44 * math.tau, SR * .40, .064) for i in range(45)], .009, 8), bone, 'ffd05a')
    for i in range(16): gilt(ball(sh((i + .5) / 16 * math.tau, SR * .90, .010), .0115, seg=8), bone, 'ffd05a')
    take(solid([(sh(0, 0, .074), (.062, .062, .062))], .0075, 3, .5), bone, lambda p, n: HAIR, kind(5)); part(ball(sh(0, 0, .118), (.026, .026, .026)), mat('gem', 'fff0b0'), bone)
    if NANO:
        for i in range(8):   # it has grown teeth of light
            a = i / 8 * math.tau; pinion(sh(a, SR * .97), V(sh(a, 1) - sh(a, 0)) + n_ * .10, V(sh(a + math.pi / 2, 1) - sh(0, 0, 0)), .115, .040, bone, lambda u, v, side: mix(BRASS, GOLD, v), .010, 6)

# ---- circlet with rays; the forged one wears a helm that is a sunrise ----
hoop = lambda f=1, z=.094: [V(at(-.022 + .166 * f * math.cos(a), .148 * f * math.sin(a), z + .012 * math.cos(a))) for a in ((i / 32 - .5) * 3.7 for i in range(33))]
if not NANO:
    gilt(tube(hoop(), .0105, 8), 'head', 'ffc23e')
    for i in range(7):
        a = (i - 3) * .30; q = V(at(-.022 + .168 * math.cos(a), .150 * math.sin(a), .100 + .010 * math.cos(a))); l = (.085, .052)[i % 2 if i != 3 else 0] + (.022 if i == 3 else 0); gilt(tube([q, q + V((.018 * math.cos(a), .014 * math.sin(a), l * .5)), q + V((.026 * math.cos(a), .024 * math.sin(a), l))], [.0115, .0085, .0015], 7), 'head', 'ffd05a')
    part(ball(at(.150, 0, .108), (.011, .017, .019)), mat('gem', 'ff8a5a'), 'head')
else:
    take(lathe(at(-.02, 0, .062), (-.08, 0, 1), [(.196, .004), (.188, .04), (.160, .088), (.108, .134), (.05, .156), (.0, .164), (-.022, .170)], 52, .012, .94), 'head', flat(ENAMEL), kind(2, lambda p: abs(math.atan2(p.y, p.x - H[0] + .02)) / math.pi), mark=lambda p, n: (p.z - H[2] - .04) / .30)
    gilt(tube([at(-.02 + .171 * math.cos(a), .159 * math.sin(a), .052 + .016 * math.cos(a)) for a in (i / 44 * math.tau for i in range(45))], .0140, 8), 'head', 'ffc23e'); part(ball(at(.158, 0, .096), (.013, .024, .026)), mat('gem', 'ff9a6a'), 'head')
    take(solid(limb([(at(.156, 0, .070), (.010, .020, .02)), (at(.176, 0, .020), (.009, .012, .02)), (at(.194, 0, -.024), (.008, .013, .010))]), .005, 1, .7), 'head', flat(GOLD), kind(5))
    for i in range(11):   # the crest: a fan of blades from ear to ear
        a = (i - 5) * .255; l = .250 - .020 * abs(i - 5) - (.055 if i % 2 else 0); d = V((-.16, math.sin(a), math.cos(a))); q = V(at(-.030, .150 * math.sin(a), .070 + .165 * math.cos(a))); pinion(q, d, (0, math.cos(a), -math.sin(a)), l, .034, 'head', lambda u, v, side: mix(BRASS, HAIR, .2 + .8 * v), .012, 8)
    for y in (1, -1):
        for i in range(3): pinion(at(.050 - .055 * i, .152 * y, .040), (-.30 - .1 * i, .20 * y, -1), (1, 0, 0), .165 - .02 * i, .032, 'head', lambda u, v, side: mix(BRASS, GOLD, v), .012, 6)   # cheek guards

for s, y in SIDES:   # sparks that wake with the Core
    for x, w, z, r in ((-.10, .20, 1.80, .018), (-.15, .27, 1.86, .013), (-.19, .22, 1.90, .010)): part(ball((x, w * y, z), r), mat('gem', 'ffe08a'), 'wake' + s)
finish(NAME)
