"""The Noon Lady: a tall woman in white who walks the fields when the sun stands still. Run through tools/build_steppe.py -- lady.
The villages said she asks riddles of whoever works through midday. The drawing is our own: linen, straw-coloured hair to the
knees, a wreath of wheat and poppies, a thin gold hoop of the sun behind her head, and a sickle as long as her arm.
"""
from god_kit import *
import beast_kit as kit

frame(.84, 1.0); T = 1.0
SKIN, WARM, HAIR, UMBER, GOLD = map(lin, ('f2c69c', 'd9785a', 'f3cf74', 'a8742c', 'ffd257'))
LINEN, SHADE, RED, STITCH, WHEAT, POPPY, HEART, LEAF = map(lin, ('fffaf0', 'd9c9bc', 'c62a30', 'e0902c', 'eec15c', 'd8262c', '241420', '7c8c3a'))
H = (.048, 0, 1.985); Z = lambda v: v
for n in ('handL',): BONES[n] = ('x', (0, 0, -.300), (0, 0, -.455))
cloth = lambda c: (lambda p, n: mix(c * .72, c, smooth(-.7, .6, n.z + n.x * .4)))


def tag(at, loose=None, kind=None):
    """Everything taken since `at` hangs this loosely and is made of this."""
    for i in range(at, len(kit.UV)):
        u, k = kit.UV[i]; kit.UV[i] = (loose(kit.P[i]) if callable(loose) else u if loose is None else loose, k if kind is None else kind)


# ---- head ----
head, at = face(H, .915, ratio=.42, young=1, nose=.72)
for v in head.data.vertices: t = smooth(.01, -.13, v.co.z - H[2]); v.co.y *= 1 - .13 * t; v.co.x -= .008 * t
me = head.data; near = [[] for _ in me.vertices]
for q in me.edges: i, j = q.vertices; near[i].append(j); near[j].append(i)
for _ in range(40):
    was = [v.co.copy() for v in me.vertices]
    for v in me.vertices:
        d = v.co - V(H); w = .62 * max(smooth(.012, -.018, d.z) * smooth(.020, .046, abs(d.y) + .35 * max(0, -.05 - d.z)) * smooth(-.02, .03, d.x), smooth(.016, .034, d.z) * smooth(.110, .085, d.z) * smooth(.062, .036, abs(d.y)) * smooth(.04, .08, d.x))
        if w > .01 and near[v.index]: v.co = was[v.index].lerp(sum((was[i] for i in near[v.index]), V((0, 0, 0))) / len(near[v.index]), w)
me.update()
def complexion(p, n):
    x, y, z = p.x - H[0], abs(p.y), p.z - H[2]; c = mix(SKIN * .84, SKIN, smooth(-.7, .5, n.z + .5 * n.x))
    c = mix(c, WARM, .30 * smooth(.050, .012, V((x - .098, y - .064, z + .046)).length)); return mix(c, SKIN * .62, .4 * smooth(.040, .02, V((x - .101, y - .047, z - .002)).length) + .45 * smooth(-.11, -.2, z))
take(head, 'x', complexion, 0, mark=lambda p, n: 0)
take(solid(limb([((-.004, 0, 1.70), (.066, .070, .05)), ((-.002, 0, 1.79), (.053, .052, .05)), ((.018, 0, 1.89), (.060, .058, .05))]), .010, 4, .5), 'x', lambda p, n: SKIN * .74, 0, mark=lambda p, n: 0)
for y in (1, -1):
    eye(at(.0950, .0490 * y, -.003), y, .40, .98, 'ffab1c', 'x')
    # heavy lids: she has been looking into the sun since the first harvest
    take(solid([(at(.1010, .0500 * y, .0265), (.0235, .0475, .0205))], .0042, 3, .5, 30), 'x', lambda p, n: SKIN * .84, 0, mark=lambda p, n: 0)
    part(tube([at(.1225, .0130 * y, .0035), at(.1300, .0290 * y, .0090), at(.1290, .0500 * y, .0105), at(.1175, .0730 * y, .0085), at(.0960, .0940 * y, .0120), at(.0830, .1030 * y, .0195)], [.0014, .0040, .0052, .0056, .0040, .0008], 6), mat('dark', '4a2414'), 'x')
    n0 = len(kit.UV); locks([[(at(.139, .021 * y, .066), .0032), (at(.131, .046 * y, .080), .0064), (at(.107, .078 * y, .076), .0050), (at(.087, .098 * y, .056), .0012)]], 'x', lambda p, n: UMBER, .0036, 1, .75); tag(n0, 0, 0)
lip = lambda t: at(.1385 - .017 * (t * 2 - 1) ** 2, .029 * (t * 2 - 1), -.0880 + .0045 * (t * 2 - 1) ** 2); part(tube([lip(i / 10) for i in range(11)], [.0024 + .0056 * math.sin(math.pi * i / 10) for i in range(11)], 7), mat('mouth', 'b03a3c'), 'x')

# ---- hair the colour of ripe straw, never quite still ----
strand = lambda p, n: mix(UMBER, HAIR, smooth(-.75, .45, n.z + .4 * n.x)) * (.90 + .16 * math.sin(p.y * 150 + p.x * 90)); n0 = len(kit.UV); rows = []
for y in (1, -1):
    rows += [[(at(.106, .006 * y, .102), .010), (at(.118, .042 * y, .094), .021), (at(.100, .084 * y, .076), .027), (at(.062, .116 * y, .034), .026), (at(.030, .130 * y, -.030), .020), (at(.024, .134 * y, -.110), .008)],
             [(at(.098, .020 * y, .102), .010), (at(.092, .066 * y, .102), .023), (at(.056, .106 * y, .086), .027), (at(.002, .130 * y, .050), .023), (at(-.034, .132 * y, -.010), .012)]]
locks(rows, 'x', strand, .0076, 2, .5); take(solid([(at(-.040, 0, .060), (.142, .134, .120)), (at(-.078, 0, .000), (.114, .126, .124)), (at(-.085, 0, -.060), (.088, .104, .09))], .0105, 4, .45), 'x', strand, 0, mark=lambda p, n: 0); tag(n0, 0, 4)
for y, long, wd in ((1.35, 1.12, .8), (-1.35, 1.18, .8), (.45, 1.42, 1.15), (-.45, 1.36, 1.15)):
    def fall(u, v, y=y, long=long, wd=wd): w = (.050 + .075 * v ** .7) * wd * (1 - .75 * max(0, v - .66) / .34); return (-.135 - .22 * v ** .9 + .016 * math.sin(u * 8 + v * 5 + y) * (.3 + v) - .02 * (abs(y) < 1), y * .072 * (1 + .75 * v) + (u - .5) * 2 * w, 2.03 - long * v + .015 * math.sin(u * 5 + y))
    sheet(18, 7, fall, .011, 'x', lambda u, v, side: mix(HAIR, UMBER, .10 + .42 * abs(math.sin(u * 14 + v * 2)) * .8 + (.22 if side < 0 else 0)), lambda u, v, side: 4, lambda u, v, side: v ** 1.3)
for y in (1, -1):   # two plaits in front, tied with red
    line = [V(at(.052, .122 * y, .010)), V(at(.080, .138 * y, -.10)), V(at(.104, .142 * y, -.25)), V(at(.128, .132 * y, -.42)), V(at(.130, .124 * y, -.58))]
    for i in range(19):
        t = i / 18 * 4; k = min(3, int(t)); q = line[k].lerp(line[k + 1], t - k); r = .029 - .010 * i / 18; n0 = len(kit.UV); take(ball(q + V((0, (.009 if i % 2 else -.009), 0)), (r * .9, r, r * 1.05), (.5 if i % 2 else -.5, 0, 0), 9), 'x', strand, 4); tag(n0, i / 18 * .55, 4)
    n0 = len(kit.UV); take(tube([line[4] + V((.026 * math.cos(a), .026 * math.sin(a), .0)) for a in (i / 10 * math.tau for i in range(11))], .010, 6), 'x', flat(RED), 0); straws(tuple(line[4]), (.1, 0, -1), 14, .16, .22, .010, .1, lambda v, i: mix(UMBER, HAIR, .3 + .7 * v)); tag(n0, .58)
    for s in (1, -1): n0 = len(kit.UV); q = line[4]; sheet(6, 2, lambda u, v, s=s: (q.x + .012 + .02 * v, q.y + s * (.05 * v + .004) + (u - .5) * .030, q.z - .19 * v), .005, 'x', lambda u, v, side: RED if v < .8 else WHEAT, lambda u, v, side: 0, lambda u, v, side: v); tag(n0, lambda p, z=q.z: .58 + (z - p.z) * 1.6)

# ---- the wreath: ears of wheat standing up like rays, poppies between them ----
band = lambda a, up=0, out=0: V(at(-.034 + (.168 + out) * math.cos(a), (.156 + out) * math.sin(a), .108 + up + .016 * math.cos(a)))
take(tube([band(i / 48 * math.tau) for i in range(49)], [.014 + .003 * math.sin(i * 1.7) for i in range(49)], 8), 'x', lambda p, n: mix(LEAF * .6, LEAF, smooth(-.5, .6, n.z)), 4, mark=lambda p, n: 0)
for i in range(23):
    a = (i - 11) * .268; o = band(a, .004, .004); way = V((.42 * math.cos(a) - .12, .50 * math.sin(a), 1)).normalized(); long = .17 + .07 * math.cos(a * .5) + .03 * (i % 2); tip = o + way * long; side = V((-math.sin(a), math.cos(a), 0)); out = way.cross(side)
    take(tube([o, tip], [.0034, .002], 5), 'x', flat(WHEAT * .8), 4, mark=lambda p, n: 0)
    for k in range(7):
        q = o + way * long * (.42 + .085 * k); g = (.0062 + .0030 * math.sin(math.pi * (k + 1) / 8))
        for s in (1, -1): c = q + side * s * g * 1.0 + out * .002; n0 = len(kit.UV); take(ball(c, (g * .8, g * .8, g * 2.0), way.to_track_quat('Z', 'Y').to_euler(), 6), 'x', lambda p, n: mix(UMBER, WHEAT, smooth(-.5, .7, n.z + n.x * .5)), 4); tag(n0, 0)
    for s in (-1, 0, 1): take(tube([tip, tip + (way + side * .30 * s) * .085], [.0014, .0004], 4), 'x', flat(WHEAT), 4, mark=lambda p, n: 0)
for i, a in enumerate((0.0, .62, -.62, 1.28, -1.28, 2.05, -2.05, 2.8)):   # poppies
    c = band(a, .006, .020); n = V((math.cos(a), math.sin(a), .45)).normalized(); u = n.orthogonal().normalized(); v = n.cross(u); r = .052 if i < 3 else .044
    for k in range(4):
        b = k * math.pi / 2 + i; d = u * math.cos(b) + v * math.sin(b); e = n.cross(d)
        sheet(5, 5, lambda s, t, d=d, e=e, c=c, n=n, r=r, k=k: tuple(c + d * r * t + e * (s - .5) * 2 * r * .92 * math.sin(math.pi * min(1, .12 + t * .62)) + n * (.026 * t * t + .010 * math.sin(s * 9) * t + .003 * (k % 2))), .003, 'x', lambda s, t, side: mix(HEART, POPPY, smooth(.12, .34, t)) * (1.12 if side > 0 else .85), lambda s, t, side: 0, lambda s, t, side: 0, 0)
    take(ball(c + n * .010, (.012, .012, .012), seg=8), 'x', flat(HEART), 0, mark=lambda p, n: 0); take(tube([c + n * .014 + (u * math.cos(b) + v * math.sin(b)) * .017 for b in (j / 10 * math.tau for j in range(11))], .0035, 4), 'x', flat(GOLD), 0, mark=lambda p, n: 0)
pack('lady_head', (.0, 0, 1.775))
ring = [V((0, .30 * math.sin(i / 60 * math.tau), .30 * math.cos(i / 60 * math.tau))) for i in range(61)]; take(tube(ring, .0085, 7), 'x', flat(GOLD), 3, mark=lambda p, n: 0)
for i in range(24): a = i / 24 * math.tau; d = V((0, math.sin(a), math.cos(a))); l = .13 if i % 2 == 0 else .07; take(tube([d * .315, d * (.315 + l * .5), d * (.315 + l)], [.011, .008, .001], 5), 'x', flat(GOLD), 3, mark=lambda p, n: 0)
pack('lady_sun')

# ---- body: a shirt with embroidery, a red girdle, a skirt that ends in the air ----
def stitch(u, v, rows):
    """Cross-stitch: small diamonds and steps, the kind grandmothers put on towels."""
    for lo, hi, n, c in rows:
        if lo < v < hi:
            t = (v - lo) / (hi - lo); s = abs((u * n) % 1 - .5) * 2; d = abs(t - .5) * 2
            if abs(s + d - .8) < .22 or s + d < .24: return c
            if d > .90: return c
    return None
trunk = limb([((0, 0, 1.06), (.128, .158, .09)), ((0, 0, 1.17), (.104, .126, .10)), ((.004, 0, 1.30), (.098, .118, .09)), ((.006, 0, 1.46), (.120, .152, .10)), ((-.004, 0, 1.62), (.100, .160, .075))])[::2]
for y in (1, -1): trunk += [((.064, .064 * y, 1.485), (.074, .074, .076)), ((-.004, .185 * y, 1.640), (.070, .066, .066))]
def shirt(p, n):
    c = mix(SHADE, LINEN, smooth(-.8, .4, n.z + n.x * .5))
    if p.x > .02 and abs(p.y) < .052 and p.z > 1.22: return stitch(p.z * 5 + 0, (p.y + .052) / .104, [(.02, .98, 3.2, RED)]) if stitch(p.z * 5, (p.y + .052) / .104, [(.02, .98, 3.2, RED)]) is not None else c
    if abs(p.z - 1.695 + .05 * (p.x > 0)) < .016: return RED
    return c
take(solid(trunk, .0095, 6, .75), 'x', shirt, 0, mark=lambda p, n: 0)
def girdle(u, v): a = u * math.tau; return (math.cos(a) * (.118 + .008 * math.sin(v * math.pi)), math.sin(a) * (.140 + .008 * math.sin(v * math.pi)), 1.215 - .085 * v)
sheet(6, 60, girdle, .012, 'x', lambda u, v, side: next((c for c in [stitch(u, v, [(.12, .88, 26, WHEAT)])] if c is not None), RED), lambda u, v, side: 0, lambda u, v, side: 0, 0)
BANDS = [(.70, .745, 46, STITCH), (.765, .865, 23, RED), (.885, .925, 46, STITCH)]
def skirt(k):
    def f(u, v):
        a = u * math.tau; fold = math.sin(a * 11 + k) * .030 * v + math.sin(a * 5 + 2 * k) * .035 * v; r = .125 + (.40 - .05 * k) * v ** 1.15 + fold; back = .26 * v ** 1.7 * max(0, -math.cos(a)); return (math.cos(a) * r * .92 - back, math.sin(a) * r, 1.17 - (1.10 + .16 * k) * v + .03 * math.sin(a * 11 + k) * v + .05 * k * v * math.sin(a * 3))
    return f
for k in (0, 1): sheet(24, 88, skirt(k), .009, 'x', lambda u, v, side, k=k: mix(LINEN, SHADE, (.30 if k else .0) + .30 * abs(math.sin(u * math.tau * 5.5 + k * .5)) ** 6) * (1 if k == 0 else .92), lambda u, v, side: 0, lambda u, v, side: v ** 1.4, 1)
for y in (.05, -.03):   # ends of the girdle
    n0 = len(kit.UV); sheet(18, 4, lambda u, v, y=y: (.128 + .16 * v, y + .05 * v * (1 if y > 0 else -1) + (u - .5) * .062, 1.17 - (.66 if y > 0 else .54) * v), .008, 'x', lambda u, v, side: next((c for c in [stitch(v * 3, u, [(.08, .92, 4.5, WHEAT)])] if c is not None), RED), lambda u, v, side: 0, lambda u, v, side: v ** 1.2 * .9, 0)
pack('lady_body')

# ---- an arm: the sleeve is as wide as a bell ----
take(solid(limb([((0, 0, .01), .066), ((0, 0, -.16), .052), ((0, 0, -.31), .043)]), .009, 3, .7), 'x', cloth(LINEN), 0, mark=lambda p, n: 0)
def puff(u, v): a = u * math.tau; r = .066 + .050 * math.sin(math.pi * v ** .8) + .008 * math.sin(a * 9) * v; return (math.cos(a) * r, math.sin(a) * r, .03 - .34 * v)
sheet(12, 36, puff, .008, 'x', lambda u, v, side: next((c for c in [stitch(u, v, [(.28, .44, 11, RED), (.48, .53, 22, STITCH)])] if c is not None), mix(LINEN, SHADE, .25 * abs(math.sin(u * math.tau * 4.5)) ** 4)), lambda u, v, side: 0, lambda u, v, side: 0, 1); pack('lady_arm')
take(solid(limb([((0, 0, .01), .040), ((0, 0, -.13), .037), ((0, 0, -.27), .028), ((0, 0, -.31), .027)]), .007, 3, .7), 'x', lambda p, n: SKIN * (.82 + .18 * smooth(-.4, .6, n.x)), 0, mark=lambda p, n: 0); n0 = len(kit.UV); GRIP = fist('L', 1, flat(SKIN), .86, 0)[0]; tag(n0, 0, 0)
def bell(u, v): a = u * math.tau; r = .055 + .125 * v ** 1.4 + .010 * math.sin(a * 7) * v; return (math.cos(a) * r - .06 * v * v, math.sin(a) * r, .02 - .22 * v - .22 * v * v * max(0, -math.cos(a)))
sheet(16, 44, bell, .008, 'x', lambda u, v, side: next((c for c in [stitch(u, v, [(.70, .92, 13, RED)])] if c is not None), LINEN * (.86 if side < 0 else 1)), lambda u, v, side: 0, lambda u, v, side: v ** 1.3 * .8, 1)
for i in range(3): take(tube([V((.034 * math.cos(a), .034 * math.sin(a), -.268 - i * .012)) for a in (j / 14 * math.tau for j in range(15))], .005, 5), 'x', flat(GOLD if i != 1 else RED), 2, mark=lambda p, n: 0)
print('GRIP', [round(x, 3) for x in GRIP]); pack('lady_fore')

# ---- the sickle: noon itself bent into a blade ----
arc = [V((.50 - .44 * math.cos(a), 0, .40 * math.sin(a) + .05)) for a in (i / 40 * 4.0 - .35 for i in range(41))]; arc = [V((q.x - .02, q.y, q.z + .10)) for q in arc]
def blade(u, v): i = v * 40; k = min(39, int(i)); c = arc[k].lerp(arc[k + 1], i - k); t = (arc[k + 1] - arc[k]).normalized(); w = .105 * math.sin(math.pi * min(1, .20 + .80 * (1 - v) ** .8)) * (1 - v * .15) + .002; o = V((t.z, 0, -t.x)); return tuple(c + o * u * w + V((0, .008 * math.sin(math.pi * u), 0)))
sheet(80, 6, blade, .010, 'x', lambda u, v, side: mix(lin('c98a2a'), lin('fff2c0'), smooth(.25, .85, u)), lambda u, v, side: 3 if u > .55 else 2, lambda u, v, side: 0, 0)
take(tube([(0, 0, -.20), (0, 0, -.08), (0, 0, .02), (.01, 0, .10), tuple(arc[0])], [.026, .021, .022, .020, .016], 10), 'x', lambda p, n: mix(lin('6a3a1c'), lin('b8743a'), smooth(-.5, .7, n.x)), 1, mark=lambda p, n: 0)
for z in (-.17, .06): take(tube([V((.024 * math.cos(a), .024 * math.sin(a), z)) for a in (j / 14 * math.tau for j in range(15))], .008, 6), 'x', flat(GOLD), 2, mark=lambda p, n: 0)
for s in (1, -1): n0 = len(kit.UV); sheet(12, 2, lambda u, v, s=s: (-.02 - .10 * v, s * .03 * v + (u - .5) * .030, -.17 - .34 * v), .005, 'x', lambda u, v, side: RED if v < .85 else WHEAT, lambda u, v, side: 0, lambda u, v, side: v, 0)
pack('lady_sickle')
