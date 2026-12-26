"""Builds Svaroh, the smith of the sky, as rigged GLBs.  Needs: pip install bpy

Usage: python tools/build_svaroh.py -- svaroh|svaroh3|kovalyk|svaroh-falcon
The old books say only that he forged and that fire is his son. The apron, the soot and the embers in the beard are our own drawing.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from god_kit import *

NAME = sys.argv[sys.argv.index('--') + 1]; NANO = NAME.endswith('3')
begin()
if NAME in ('kovalyk', 'svaroh-falcon'):
    import runpy; runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), {'kovalyk': 'svaroh_idol.py', 'svaroh-falcon': 'svaroh_falcon.py'}[NAME])); finish(NAME); sys.exit()
frame(1.26, .985)
SKIN, WARM, COAL, IRON, EMBER, FLAME, LINEN, HIDE, TAN = map(lin, ('d99a70', 'b8583c', '221c28', '463f50', 'e8501a', 'ffb030', 'e9dcc0', '7a4526', 'a8683a'))
STEEL, SLATE, NIGHT, SOOT, WOOD, WOOL, BRASS = map(lin, ('8b8f9e', '4a4c5a', '23222c', '2e2220', '7c5030', '3c3a4e', 'c88a3a'))
if NANO: STEEL, SLATE, NIGHT = map(lin, ('a9a4ac', '56505c', '221e28'))
H = (.066, 0, 1.955); HEADS, TORSO = ['head', 'jaw'], ['hips', 'spine', 'chest']

# ---- what hangs loose: the beard in two joints, a tail of hair, the apron, tongs at the belt ----
BONES |= {'hair1': ('head', (-.095, 0, 2.02), (-.165, 0, 1.92)), 'hair2': ('hair1', (-.165, 0, 1.92), (-.185, 0, 1.70)), 'crest': ('head', (.03, 0, 2.12), (-.05, 0, 2.20)),
          'wisp1': ('jaw', (.165, 0, 1.80), (.205, 0, 1.64)), 'wisp2': ('wisp1', (.205, 0, 1.64), (.215, 0, 1.44)),
          'sash1': ('hips', (.215, 0, 1.08), (.245, 0, .84)), 'sash2': ('sash1', (.245, 0, .84), (.255, 0, .55)), 'cloth1': ('hips', (-.10, .245, 1.08), (-.10, .275, .80))}
for s, y in SIDES:
    BONES |= {'wake' + s: ('chest', (-.12, .24 * y, 1.70), (-.24, .34 * y, 1.86)), 'hammer' + s: ('hand' + s, (.05, .58 * y, .93), (.25, .58 * y, .93)), 'tongs' + s: ('hand' + s, (.05, .58 * y, .93), (.25, .58 * y, .93))}
GIRTH.update({'hips': .25, 'spine': .25, 'chest': .28})

# ---- face: broad, sooty, kind around the eyes when he forgets himself ----
head, at = face(H, 1.03, ratio=.36, nose=1.08)
def complexion(p, n):
    x, y, z = p.x - H[0], abs(p.y), p.z - H[2]; c = mix(SKIN * .80, SKIN, smooth(-.7, .5, n.z + .5 * n.x))
    c = mix(c, WARM, .50 * smooth(.060, .015, V((x - .106, y - .072, z + .046)).length) + .55 * smooth(.034, .008, V((x - .185, y, z + .034)).length) + .4 * smooth(.03, .01, abs(y - .128)) * smooth(.06, .02, abs(z + .01)))
    c = mix(c, SOOT, .42 * smooth(.030, .010, abs(z + .020 + (p.y - .07) * .35)) * smooth(.030, .055, p.y) * smooth(.125, .095, p.y))   # one stroke of soot, where he has wiped his cheek
    return mix(c, SKIN * .62, .5 * smooth(.046, .02, V((x - .110, y - .051, z - .002)).length) + .5 * smooth(-.10, -.2, z))
take(head, HEADS, complexion, kind(1), 6)
take(solid(limb([((-.02, 0, 1.69), (.125, .140, .07)), ((.0, 0, 1.78), (.100, .108, .05)), ((.03, 0, 1.87), (.090, .092, .05))]), .011, 4, .5), ['chest', 'head'], lambda p, n: SKIN * .80, kind(1))
for y in (1, -1): eye(at(.1035, .0500 * y, -.002), y, .40, 1.0, 'f08a2a' if not NANO else 'ffc860')
part(ball(at(.1290, 0, -.0905), (.010, .024, .0065)), mat('mouth', '6e1f2a'), 'jaw')
coal = lambda p, n: mix(COAL * .75, IRON, smooth(-.5, .8, n.z + .35 * n.x))
for y in (1, -1):
    locks([[(at(.150, .013 * y, .034), .0095), (at(.144, .040 * y, .050), .0170), (at(.118, .078 * y, .062), .0155), (at(.074, .114 * y, .050), .004)]], 'head', coal, .0045, 1, .7)
# the beard: iron at the root, live coals at the ends; three locks held by rings
glow = lambda lo, hi: lambda p, n: mix(mix(coal(p, n), EMBER, smooth(lo, (lo + hi) / 2, p.z)), FLAME, smooth((lo + hi) / 2, hi, p.z))
beard = []
for i in range(9):
    a = (i - 4) / 4; w = abs(a); l = .30 * (1 - .42 * w ** 1.5) + (.0, .035)[i % 2]
    beard.append([(at(.118 - .070 * w, .112 * a, -.095 + .060 * w), .026), (at(.160 - .085 * w, .118 * a, -.150 + .02 * w), .040), (at(.176 - .080 * w, .110 * a, -.150 - l * .45), .040), (at(.176 - .070 * w, .092 * a, -.150 - l * .78), .027), (at(.194 - .06 * w, .092 * a, -.155 - l), .003)])
locks(beard, ['jaw', 'wisp1', 'wisp2'], glow(1.745, 1.50), .0085, 2, .5, 6)
for y in (1, -1):   # moustache, short and thick, running into the beard; and whiskers up to the ears
    locks([[(at(.170, .005 * y, -.060), .012), (at(.166, .034 * y, -.072), .021), (at(.146, .068 * y, -.100), .021), (at(.128, .090 * y, -.150), .014), (at(.130, .100 * y, -.190), .003)]], HEADS, coal, .0055, 2, .75, 6)
    locks([[(at(.004, .122 * y, .060), .014), (at(.012, .126 * y, -.010), .022), (at(.024, .120 * y, -.075), .028), (at(.050, .104 * y, -.120), .024)]], HEADS, coal, .0065, 2, .6, 6)
for q, r in (((.180, 0, -.330), .034), ((.160, .050, -.262), .030), ((.160, -.050, -.262), .030)): c = V(at(*q)); gilt(tube([c + V((math.cos(a) * r, math.sin(a) * r, 0)) for a in (i / 18 * math.tau for i in range(19))], .0085, 6), 'wisp1', 'c9803a')
# hair: cropped by sparks on top, tied behind in one thick tail, whose end smoulders too
if not NANO:
    mane = []
    for i in range(11):
        a = (i - 5) / 5; w = math.sin(a * 1.5); t = 1 - abs(a); mane.append([(at(.098 - .090 * abs(a) ** 1.6, .106 * w, .104 + .036 * t), .020), (at(.044 - .07 * abs(a), .128 * w, .160 + .016 * t - .05 * abs(a)), .034), (at(-.060, .134 * w, .140 - .040 * abs(a)), .042), (at(-.128, .096 * w, .066), .040), (at(-.158, .040 * w, .036), .026)])
    for i in range(9):   # the nape: short locks that gather into the tail
        a = (i - 4) / 4; w = math.sin(a * 1.45); mane.append([(at(-.066 + .05 * abs(a), .138 * w, .085), .036), (at(-.118 + .07 * abs(a), .138 * w, .010), .036), (at(-.112 + .07 * abs(a), .124 * w, -.070), .032), (at(-.084 + .05 * abs(a), .100 * w, -.128), .020), (at(-.090 + .05 * abs(a), .092 * w, -.160), .003)])
    locks(mane, 'head', coal, .0100, 2, .42, 5)
    band = [V(at(-.026 + .166 * math.cos(a), .152 * math.sin(a), .088 + .012 * math.cos(a))) for a in (i / 40 * math.tau for i in range(41))]
    c_ = TAN; take(tube(band, .0150, 8), 'head', lambda p, n: c_, kind(6, lambda p: .5), mark=lambda p, n: .5); gilt(ball(at(.146, 0, .101), (.012, .026, .024)), 'head', 'c9803a')
tail = [[(at(-.150, .012 * k, .040), .026), (at(-.195, .024 * k, -.02), .037), (at(-.215, .026 * k, -.12), .034), (at(-.212, .018 * k, -.21), .022), (at(-.235, .030 * k, -.29), .003)] for k in (-1, 0, 1)]
locks(tail, ['head', 'hair1', 'hair2'], glow(1.86, 1.70), .0085, 2, .5, 6); gilt(tube([V(at(-.168 + .010 * math.sin(a), .040 * math.cos(a), .030 + .038 * math.sin(a))) for a in (i / 20 * math.tau for i in range(21))], .0095, 7), 'head', 'c9803a')

# ---- trunk: as broad as a door ----
trunk = limb([((0, 0, 1.04), (.180, .215, .09)), ((.012, 0, 1.18), (.188, .212, .10)), ((.016, 0, 1.34), (.190, .235, .10)), ((.012, 0, 1.52), (.205, .300, .11)), ((-.010, 0, 1.64), (.168, .275, .080))])[::2]
for y in (1, -1): trunk += [((.082, .125 * y, 1.54), (.122, .150, .095)), ((-.012, .345 * y, 1.630), (.122, .115, .108)), ((-.045, .165 * y, 1.705), (.105, .150, .075))]
deg = around(); row = lambda p, n: (p.z - 1.10) / .66
if NANO: take(solid(trunk, .0140, 7, .42), TORSO + ['armL', 'armR'], lambda p, n: mix(NIGHT, SLATE, .35 + .5 * smooth(-.3, .8, n.x + n.z * .5)), kind(2, deg), 5, row, 3)
else: take(solid(trunk, .0140, 7, .42), TORSO + ['armL', 'armR'], lambda p, n: LINEN * (.80 + .20 * smooth(-.6, .5, n.z + .4 * n.x)), kind(0, lambda p: abs(p.y) * 1.2 % 1), 5, lambda p, n: .11 * (1.70 - p.z) / .065 if p.z > 1.62 and p.x > .02 else 1, 3)

# ---- the apron: one hide from the collar bones to the shins, scorched along the bottom ----
def scorch(u, v, side): c = mix(HIDE, TAN, .35 + .3 * math.sin(u * 9 + v * 5)); return mix(c, SOOT, .85 * smooth(.80, 1.0, v + .06 * math.sin(u * 23)) + .35 * smooth(.42, .5, abs(u - .5))) * (.7 if side < 0 else 1)
def bib(u, v):
    a = (u - .5) * 2; w = .150 + .110 * smooth(.0, .8, v); th = a * w / .30; rx = .212 + .036 * math.sin(math.pi * min(1, .15 + .75 * (1 - v))) + .010 * v; return (rx * math.cos(th * .92) + .012, -math.sin(th) * .315, 1.640 - .52 * v)
def lap(u, v):
    a = (u - .5) * 2; k = v ** .9; w = .255 + .050 * k; th = a * w / .27; r = .232 + .060 * k; fold = .010 * math.sin(a * 7) * k; return (r * math.cos(th) + .006 + fold, -math.sin(th) * (.262 + .055 * k), 1.125 - .60 * v)
if not NANO:
    sheet(16, 20, bib, .016, TORSO, lambda u, v, s: scorch(u, v * .5, s), lambda u, v, side: 6 + .9 * u, lambda u, v, side: .5 + (u - .5) * .74, 3)
    sheet(22, 22, lap, .015, ['hips', 'sash1', 'sash2', 'legL', 'legR'], scorch, lambda u, v, side: 6 + .9 * v, lambda u, v, side: .5 + (u - .5) * .74, 3)
    for y in (1, -1):   # straps cross behind the neck
        c_ = HIDE * .8; take(tube([V(bib(.5 - y * .45, .02)) + V((.004, 0, 0)), (.160, .165 * y, 1.70), (.03, .185 * y, 1.762), (-.115, .10 * y, 1.738), (-.192, -.02 * y, 1.62), (-.186, -.10 * y, 1.48), (-.176, -.16 * y, 1.33), (-.176, -.19 * y, 1.16)], .0165, 8), 'chest', lambda p, n: c_, kind(6, lambda p: .5), mark=lambda p, n: .5); gilt(ball(V(bib(.5 - y * .42, .05)) + V((.012, 0, 0)), (.012, .025, .025)), 'chest', 'c9803a')
    p0 = [V(lap(.5 + k, .16 + d)) + V((.012, 0, 0)) for k, d in ((-.20, 0), (-.18, .14), (0, .18), (.18, .14), (.20, 0))]; gilt(tube(p0, .006, 5), 'sash1', 'c9803a')   # a pocket
    # shirt tails behind
    def skirt(u, v): a = math.pi + (u - .5) * 3.7; k = v ** .9; f = .012 * math.sin(a * 9) * k; return (math.cos(a) * (.196 + .075 * k + f), -math.sin(a) * (.228 + .080 * k + f), 1.12 - .36 * v)
    sheet(12, 44, skirt, .010, ['hips', 'legL', 'legR'], lambda u, v, side: LINEN * (.78 if side < 0 else .95), lambda u, v, side: 0 + .9 * min(.999, abs(u - .5) * 2), lambda u, v, side: 1 - v, 5, 4)
else:
    take(solid(limb([((.200, 0, 1.56), (.050, .190, .080)), ((.228, 0, 1.40), (.040, .150, .080)), ((.222, 0, 1.24), (.034, .115, .060))]), .0105, 4, .45), 'chest', lambda p, n: mix(SLATE, STEEL, .75), kind(2, lambda p: min(.99, abs(p.y) * 4)), mark=lambda p, n: (p.z - 1.15) / .5)   # breastplate: the face of an anvil
    for r in range(4):   # the apron again, of long iron leaves
        for i in range(5 - r % 2):
            m = 5 - r % 2; u0 = (i + .5) / m; a0, a1 = V(lap(u0, .02 + r * .20)), V(lap(u0, min(1, .34 + r * .22))); d = a1 - a0; q = V((0, 1, 0)); w0 = .064
            def leaf(u, v, a0=a0, d=d, w0=w0): w = w0 * (1 if v < .7 else 1 - ((v - .7) / .3) ** 1.5 * .97); return tuple(a0 + d * v + V((.010 + .02 * math.sin(math.pi * u) + .012 * v, (u - .5) * 2 * w, 0)))
            sheet(8, 4, leaf, .011, ['hips', 'sash1', 'sash2'], lambda u, v, side, r=r: mix(mix(SLATE, STEEL, .5), EMBER, .55 * v ** 3), lambda u, v, side: 2 + .9 * abs(u - .5) * 1.99, lambda u, v, side: 2 + v, 1)
    for i in range(8):
        a = math.pi + (i - 3.5) * .47; u_ = V((math.cos(a), math.sin(a), 0)); q = V((-u_.y, u_.x, 0)); top = V((u_.x * .20, u_.y * .235, 1.08)); low = V((u_.x * .29, u_.y * .33, .74 + .05 * (i % 2)))
        def plate(u, v, top=top, low=low, q=q, o=u_): w = (.078 + .014 * v) * (1 if v < .72 else 1 - ((v - .72) / .28) ** 1.6 * .96); return tuple(top.lerp(low, v) + q * (u - .5) * 2 * w + o * .028 * math.sin(math.pi * u))
        sheet(9, 5, plate, .013, ['hips', 'legL' if u_.y > 0 else 'legR'], lambda u, v, side: mix(SLATE, STEEL, .3 + .5 * v), lambda u, v, side: 2 + .9 * abs(u - .5) * 1.99, lambda u, v, side: 2 + v)
belt = lathe((0, 0, 0), (0, 0, 1), [(1.075, .212), (1.08, .238), (1.115, .244), (1.155, .238), (1.16, .212)], 60, .014, 1.12)
take(belt, 'hips', (lambda p, n: SOOT * 1.4) if not NANO else (lambda p, n: BRASS), kind(5 if NANO else 6, deg), mark=lambda p, n: (p.z - 1.075) / .085)
gilt(ball((.250, 0, 1.118), (.022, .060, .046), (0, 0, 0), 24), 'hips', 'c9803a'); part(ball((.268, 0, 1.118), (.012, .034, .024)), mat('gem', 'ffb060'), 'hips')
if not NANO:   # a small hammer and a punch on the left hip
    for x, l in ((-.085, .20), (-.135, .16)): take(tube([(x, .268, 1.10), (x - .004, .290, 1.10 - l * .5), (x, .300, 1.10 - l)], .0105, 7), 'cloth1', lambda p, n: WOOD, kind(7), mark=lambda p, n: .5)
    take(solid(limb([((-.130, .300, .905), (.024, .024, .022)), ((-.040, .300, .905), (.022, .022, .020))]), .007, 1, .6), 'cloth1', lambda p, n: IRON, kind(5))

# ---- arms: bare from the shoulder, long gauntlets ----
for s, y in SIDES:
    A, B, C = (V(BONES[b + s][1]) for b in ('arm', 'fore', 'hand')); ax = (C - B).normalized(); up = (B - A).normalized()
    turn = lambda p, B=B, ax=ax: abs(math.atan2((p - B).dot(ax.cross(V((1, 0, 0))).normalized()), (p - B).dot((V((1, 0, 0)) - ax * ax.x).normalized()))) / math.pi
    deep = lambda p, n, B=B, ax=ax, L=(C - B).length: (p - B).dot(ax) / L
    arm = limb([(A + V((0, 0, .008)), .122), (A.lerp(B, .30), (.118, .110, .10)), (A.lerp(B, .58), (.112, .104, .10)), (A.lerp(B, .86), .086), (B, .080), (B.lerp(C, .28), (.094, .088, .09)), (B.lerp(C, .62), (.078, .074, .08)), (C, .054)]) + [(A.lerp(B, .48) + V((.034, 0, 0)), (.084, .080, .100)), (A.lerp(B, .5) + V((-.030, .012 * y, 0)), (.080, .080, .105))]
    if NANO: take(solid(arm, .0120, 5, .5), ['chest', 'arm' + s, 'fore' + s], lambda p, n: mix(NIGHT, SLATE, .3 + .5 * smooth(-.4, .8, n.z + n.x * .5)), kind(2, turn), 6, deep, 2)
    else:
        take(solid(arm, .0120, 5, .42), ['chest', 'arm' + s, 'fore' + s], lambda p, n: mix(SKIN * .74, SKIN, smooth(-.7, .5, n.x * .6 + n.z * .5 + n.y * y * .4)), kind(1), 6, deep, 2)
        sleeve = lathe(A - up * .135, up, [(.0, .020), (.018, .078), (.050, .118), (.10, .142), (.17, .150), (.225, .148), (.24, .140)], 40, .012, .96); take(sleeve, ['chest', 'arm' + s], lambda p, n: LINEN * (.82 + .18 * smooth(-.6, .4, n.z)), kind(0, turn), 5, lambda p, n, A=A, up=up: .11 * (1 - ((p - A).dot(up) - .015) / .090))
        c_ = SOOT; take(tube([A + up * .235 + V((.003, 0, 0)) + V((1, 0, 0)) * math.cos(a) * .110 + up.cross(V((1, 0, 0))).normalized() * math.sin(a) * .102 for a in (i / 26 * math.tau for i in range(27))], .013, 7), 'arm' + s, lambda p, n: c_, kind(6, lambda p: .5), mark=lambda p, n: .5)   # a cord round the arm
    prof = [(-.030, .054), (-.02, .066), (.05, .074), (.13, .092), (.215, .112), (.235, .118), (.245, .112)]
    br = lathe(C, B - C, prof, 36, .013, .97); take(br, 'fore' + s, (lambda p, n: mix(HIDE, TAN, .2 + .3 * smooth(-.4, .6, n.x))) if not NANO else (lambda p, n: STEEL), kind(6 if not NANO else 2, turn), mark=lambda p, n, C=C, B=B: ((p - C).dot((B - C).normalized()) + .03) / .275)
    for h, r in ((-.022, .068), (.236, .118)): gilt(tube([C + (B - C).normalized() * h + (V((1, 0, 0)) - ax * ax.x).normalized() * math.cos(a) * r + ax.cross(V((1, 0, 0))).normalized() * math.sin(a) * r * .97 for a in (i / 28 * math.tau for i in range(29))], .0085, 7), 'fore' + s, 'c9803a')
    if NANO:   # shoulders: three plates like the pile of shoes under his anvil, and a chimney that breathes
        o_ = V((-.05, .70 * y, .62)).normalized(); c0 = A + V((-.004, .012 * y, .010))
        for i in range(3):
            c1 = c0 + V((0, .040 * y * i, -.055 * i)); take(lathe(c1 + o_ * .035, o_, [(.098, .004), (.094, .06), (.072, .108), (.03, .146), (-.02, .164 - .006 * i), (-.032, .160 - .006 * i)], 40, .013), 'arm' + s if i else ['chest', 'arm' + s], lambda p, n, i=i: mix(SLATE, STEEL, .85 - .2 * i), kind(2, lambda p: 0), mark=lambda p, n, c1=c1, o_=o_: 1 - (p - c1).dot(o_) / .15)
        for k, h in ((0, .19), (1, .15)): t0 = A + V((-.115, (-.045 + .075 * k) * y, .045)); take(lathe(t0, (-.42, .10 * y, 1), [(0, .030), (h * .8, .027), (h * .82, .036), (h, .036)], 22, .010), 'chest', lambda p, n: mix(SLATE, STEEL, .4), kind(2, lambda p: 0), mark=lambda p, n: .4); part(ball(t0 + V((-.42, .10 * y, 1)).normalized() * h * .94, (.024, .024, .010)), mat('gem', 'ffb060'), 'chest')
    fist(s, y, (lambda p, n: mix(SLATE, STEEL, .5 + .4 * smooth(-.3, .7, n.x))) if NANO else (lambda p, n: mix(HIDE * .6, TAN * .8, smooth(-.7, .5, n.x * .7 + n.z * .3 + n.y * y * .5))), 1.24, kind(2 if NANO else 6, lambda p: .5))

# ---- legs: short for such a man, and planted ----
for s, y in SIDES:
    legs = limb([((0, .110 * y, 1.01), (.130, .112, .10)), ((.02, .148 * y, .78), (.126, .114, .10)), ((.035, .167 * y, .55), (.116, .110, .10)), ((.018, .170 * y, .44), (.098, .092, .06)), ((.005, .173 * y, .36), (.078, .074, .05))])
    if NANO: take(solid(legs, .0130, 6, .4), ['hips', 'leg' + s, 'shin' + s], lambda p, n: mix(NIGHT, SLATE, .3 + .5 * smooth(-.4, .8, n.x)), kind(2, around((0, .16 * y))), 6, lambda p, n: p.z, 2)
    else: take(solid(legs, .0130, 6, .4), ['hips', 'leg' + s, 'shin' + s], lambda p, n: mix(NIGHT, WOOL, .35 + .65 * smooth(-.7, .6, n.x + n.z * .4)), kind(0, around((0, .16 * y))), 6, lambda p, n: 1, 2)
    boot = limb([((.012, .171 * y, .41), (.098, .094, .03)), ((-.008, .177 * y, .26), (.080, .076, .06)), ((-.018, .181 * y, .13), (.072, .068, .05)), ((-.012, .182 * y, .07), (.084, .068, .06))]) + limb([((.0, .184 * y, .062), (.084, .068, .054)), ((.09, .192 * y, .056), (.084, .074, .050)), ((.175, .200 * y, .054), (.070, .068, .050)), ((.215, .204 * y, .052), (.050, .054, .044))])
    take(solid(boot, .0110, 5, .42), ['shin' + s, 'foot' + s], (lambda p, n: mix(SLATE, STEEL, .3 + .6 * smooth(-.5, .7, n.x + n.z))) if NANO else (lambda p, n: mix(mix(SOOT, HIDE, .5 + .5 * smooth(-.7, .6, n.x + n.z * .5)), STEEL * .8, smooth(.165, .180, p.x) * smooth(.14, .10, p.z))), kind(2 if NANO else 6, around((-.01, .176 * y))), 6, lambda p, n: p.z / .42, 2)
    if not NANO:
        for i in range(4):   # cords round the shins
            z = .35 - .065 * i; r = .0815 - .0035 * i; c_ = LINEN * .7; take(tube([(.004 + r * math.cos(a) * 1.05, .1735 * y + r * math.sin(a), z + .014 * math.sin(a * 1 + i * 2)) for a in (k / 24 * math.tau for k in range(25))], .0085, 6), 'shin' + s, lambda p, n: c_, kind(6, lambda p: .5), mark=lambda p, n: .5)
    gilt(tube([(.012 + .106 * math.cos(a), .171 * y + .102 * math.sin(a), .420 + .016 * math.cos(a)) for a in (i / 30 * math.tau for i in range(31))], .012, 8), 'shin' + s, 'c9803a')
    if NANO: take(lathe((.080, .165 * y, .54), (1, .08 * y, .25), [(.092, .004), (.088, .05), (.060, .088), (.0, .114), (-.012, .114)], 30, .013), 'shin' + s, lambda p, n: BRASS, kind(5))

# ---- hammer and tongs: the nearer hand strikes, the farther one holds what is being struck ----
def slab(o, n, u, v, a, b, c, r=.18):
    """A block with worn edges."""
    bpy.ops.mesh.primitive_cube_add(size=2); q = bpy.context.object; m = q.modifiers.new('b', 'BEVEL'); m.width = r; m.segments = 3; bpy.ops.object.modifier_apply(modifier='b')
    for w in q.data.vertices: p = w.co.copy(); w.co = V(o) + n * p.x * a + u * p.y * b + v * p.z * c
    q.data.polygons.foreach_set('use_smooth', [False] * len(q.data.polygons)); return q
for s, y in SIDES:
    d_ = (V(BONES['hand' + s][2]) - V(BONES['hand' + s][1])).normalized(); f_ = (V((1, 0, 0)) - d_ * d_.x).normalized(); inn = d_.cross(f_).normalized(); inn = inn if inn.y * y < 0 else -inn; G = V(BONES['hand' + s][1]) + d_ * .128 + inn * .040; bone = 'hammer' + s
    line = [G - f_ * .24, G - f_ * .05, G + f_ * .18, G + f_ * .42]
    take(solid(limb(list(zip(line, (.030, .022, .021, .025)))), .0078, 2, .4), bone, (lambda p, n: mix(SLATE, STEEL, .4)) if NANO else (lambda p, n: mix(WOOD * .6, WOOD, smooth(-.6, .6, n.z))), kind(2 if NANO else 7), mark=lambda p, n: .5)
    h = G + f_ * .45; iron = (lambda p, n, h=h, d_=d_: mix(mix(SLATE, STEEL, .5), EMBER, .85 * smooth(.095, .165, abs((p - h).dot(d_))))) if not NANO else (lambda p, n: mix(SLATE, STEEL, .9))
    take(slab(h, d_, f_, inn, .125, .078, .074, .2), bone, iron, kind(5), mark=lambda p, n: .5)
    for sg in (1, -1): take(slab(h + d_ * sg * .142, d_, f_, inn, .034, .094, .090, .28), bone, (lambda p, n: mix(EMBER, FLAME, .25)) if not NANO else (lambda p, n: BRASS), kind(5), mark=lambda p, n: .5); part(slab(h + d_ * sg * .172, d_, f_, inn, .008, .070, .066, .3), mat('gem', 'ffb060'), bone)   # both faces are hot
    for k in (-.080, .080): gilt(tube([h + f_ * k + d_ * math.cos(a) * .040 + inn * math.sin(a) * .040 for a in (i / 16 * math.tau for i in range(17))], .010, 6), bone, 'c9803a')
    for sg in (1, -1):   # his sign: a spark with eight rays, cut into the cheek of the head
        c = h + inn * sg * .076
        for i in range(8): a = i * math.pi / 4; w = d_ * math.cos(a) + f_ * math.sin(a); part(tube([c + w * .014, c + w * (.056 if i % 2 == 0 else .036)], [.0065, .002], 5), mat('gem', 'ffb060'), bone)
    part(tube([line[0] + d_ * .0, line[0] - f_ * .03 + d_ * .06, line[0] - f_ * .01 + d_ * .13], [.008, .008, .004], 6), mat('cloth', '6b3a24'), bone)
    bone = 'tongs' + s
    for sg in (1, -1): gilt(tube([G - f_ * .10 + d_ * sg * .030, G + f_ * .06 + d_ * sg * .018, G + f_ * .20, G + f_ * .27 - d_ * sg * .040, G + f_ * .36 - d_ * sg * .032, G + f_ * .41 - d_ * sg * .010], [.011, .011, .012, .012, .011, .008], 7), bone, '6a6672')
    gilt(ball(G + f_ * .20, (.022, .018, .022)), bone, 'c9803a')
    c = G + f_ * .53; shoe = [c + f_ * -math.cos(a) * .105 + d_ * math.sin(a) * .092 for a in ((i / 22 - .5) * 4.7 for i in range(23))]; part(tube(shoe, [.021] * 23, 8), mat('gem', 'ff9a40'), bone)   # a shoe, white-hot, waiting

# ---- helm of the forged one: a furnace with a slit for the eyes left open ----
if NANO:
    take(lathe(at(-.02, 0, .062), (-.08, 0, 1), [(.200, .004), (.190, .050), (.160, .105), (.11, .146), (.05, .166), (.0, .172), (-.022, .176)], 52, .013, .95), 'head', lambda p, n: mix(SLATE, STEEL, .75), kind(2, lambda p: abs(math.atan2(p.y, p.x - H[0] + .02)) / math.pi), mark=lambda p, n: (p.z - H[2] - .04) / .30)
    gilt(tube([at(-.02 + .176 * math.cos(a), .166 * math.sin(a), .050 + .014 * math.cos(a)) for a in (i / 44 * math.tau for i in range(45))], .0150, 8), 'head', 'c9803a')
    for i in range(5): a = (i - 2) / 2; q = V(at(-.03 - .02 * abs(a), .105 * a, .235 - .050 * a * a)); pinion(q, (-.75, .30 * a, .75), (0, 1, 0), .26 - .06 * abs(a), .034, 'crest', lambda u, v, side: mix(EMBER, FLAME, v), .014, 7)   # a crest of flame
    def guard(u, v): a = math.pi + (u - .5) * 3.9; r_ = 1.03 + .10 * v + .16 * max(0, -math.cos(a)) * min(1, v * 3); return tuple(V(at(-.028 + .176 * r_ * math.cos(a) - .03 * v * v, .168 * r_ * math.sin(a), .044 - .19 * v)))
    sheet(10, 40, guard, .011, ['head', 'hair1'], lambda u, v, side: mix(SLATE, STEEL, .6), lambda u, v, side: 4 + .9 * u, lambda u, v, side: v * .7, 1)
for s, y in SIDES:   # sparks over the shoulders when the Core wakes
    for x, w, z, r in ((-.10, .24, 1.80, .018), (-.16, .31, 1.86, .013), (-.20, .26, 1.91, .010)): part(ball((x, w * y, z), r), mat('gem', 'ffb060'), 'wake' + s)
finish(NAME)
