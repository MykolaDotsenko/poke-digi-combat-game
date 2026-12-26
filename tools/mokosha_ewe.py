"""The ewe Mokosha turns into: as high as a man's chest, and every curl of its fleece is thread that nobody has spun yet. Run by build_mokosha.py."""
import random
from god_kit import *

random.seed(5); r_ = lambda k: (random.random() - .5) * 2 * k
FLEECE, DEEP, PALE, HIDE, SHADE, NOSE, HOOF, HORN, MADDER, LINEN, SILVER = map(lin, ('f9ab22', '9c4c10', 'ffdf86', 'f3dcc0', 'b98a68', 'c9807a', '4a2a24', 'e9c98a', 'd0303e', 'faf3e6', 'e8eef8'))
BONES.update({'hips': (None, (-.46, 0, .98), (-.12, 0, .98)), 'chest': ('hips', (-.12, 0, .98), (.36, 0, 1.02)), 'neck': ('chest', (.36, 0, 1.08), (.52, 0, 1.30)), 'neck2': ('neck', (.52, 0, 1.30), (.60, 0, 1.46)), 'head': ('neck2', (.60, 0, 1.47), (.92, 0, 1.30)), 'jaw': ('head', (.70, 0, 1.36), (.90, 0, 1.245)), 'eyes': ('head', (.74, 0, 1.465), (.86, 0, 1.465)),
              'tail1': ('hips', (-.76, 0, 1.06), (-.94, 0, .92)), 'crest': ('head', (.60, 0, 1.62), (.58, 0, 1.74)), 'sash1': ('chest', (.50, 0, 1.06), (.54, 0, .90))})
for s, y in SIDES:
    BONES.update({'arm' + s: ('chest', (.28, .16 * y, .84), (.24, .17 * y, .54)), 'fore' + s: ('arm' + s, (.24, .17 * y, .54), (.26, .17 * y, .22)), 'paw' + s: ('fore' + s, (.26, .17 * y, .22), (.32, .17 * y, .05)),
                  'leg' + s: ('hips', (-.46, .15 * y, .88), (-.38, .17 * y, .60)), 'shin' + s: ('leg' + s, (-.38, .17 * y, .60), (-.55, .17 * y, .34)), 'foot' + s: ('shin' + s, (-.55, .17 * y, .34), (-.48, .17 * y, .05)),
                  'ear' + s: ('head', (.60, .115 * y, 1.50), (.55, .28 * y, 1.45))})
GIRTH.update({'hips': .34, 'chest': .34, 'neck': .20, 'neck2': .15, 'head': .13, 'jaw': .06, 'tail1': .1})
for s in 'LR': GIRTH.update({'arm' + s: .11, 'fore' + s: .06, 'paw' + s: .06, 'leg' + s: .14, 'shin' + s: .07, 'foot' + s: .06, 'ear' + s: .06})
LIMBS = [b + s for s in 'LR' for b in ('arm', 'fore', 'paw', 'leg', 'shin', 'foot')]
hide = lambda p, n: mix(mix(SHADE, HIDE, smooth(-.7, .5, n.z + .3 * n.x)), HOOF, .85 * smooth(.19, .12, p.z))
sleek = kind(9, lambda p: (abs(math.atan2(p.y, p.z - 1.0)) * 1.3) % 1)
# ---- legs and face are short-haired ----
for s, y in SIDES:
    for pts, bones in ((limb([((.28, .150 * y, .86), (.10, .085, .12)), ((.245, .168 * y, .56), (.055, .052, .06)), ((.255, .17 * y, .40), (.038, .036, .05)), ((.262, .17 * y, .22), (.041, .039, .04)), ((.288, .17 * y, .12), .036), ((.304, .17 * y, .070), .034)]), ('arm', 'fore', 'paw')),
                       (limb([((-.44, .140 * y, .88), (.14, .10, .15)), ((-.40, .168 * y, .62), (.070, .062, .07)), ((-.53, .17 * y, .37), (.044, .040, .05)), ((-.535, .17 * y, .24), (.036, .034, .05)), ((-.510, .17 * y, .13), .037), ((-.496, .17 * y, .070), .035)]), ('leg', 'shin', 'foot'))):
        take(solid(pts, .0110, 5, .5), ['hips', 'chest'] + [b + s for b in bones], hide, sleek, 6, lambda p, n: 2.4, 2)
    for x, b in ((.310, 'paw'), (-.490, 'foot')):   # cloven hoofs, shod with silver
        for k in (1, -1): take(solid(limb([((x - .020, (.17 * y) + .021 * k, .075), (.024, .017, .02)), ((x + .012, (.17 * y) + .023 * k, .026), (.040, .020, .026))]), .0068, 2, .6), b + s, flat(SILVER), kind(5))
hd = limb([((.60, 0, 1.485), (.100, .096, .100)), ((.69, 0, 1.455), (.096, .086, .090)), ((.79, 0, 1.390), (.076, .064, .072)), ((.875, 0, 1.325), (.062, .054, .056)), ((.905, 0, 1.302), (.050, .048, .046))]) + [((.66, 0, 1.40), (.10, .075, .075))]
for y in (1, -1): hd += [((.72, .062 * y, 1.475), (.044, .030, .026), (0, .45, 0)), ((.68, .054 * y, 1.395), (.076, .038, .066))]
def mask(p, n): c = hide(p, n); return mix(c, NOSE, .8 * smooth(.030, .016, V((p.x - .945, p.y * .6, p.z - 1.300)).length) + .30 * smooth(.05, .02, V((p.x - .74, abs(p.y) - .075, p.z - 1.385)).length))
take(solid(hd, .0080, 6, .5, 30), ['head', 'neck2'], mask, sleek, 6, lambda p, n: 2.4)
take(solid(limb([((.70, 0, 1.352), (.052, .050, .036)), ((.80, 0, 1.300), (.044, .042, .030)), ((.885, 0, 1.254), (.034, .038, .026))]), .0072, 3, .5), 'jaw', hide, sleek, mark=lambda p, n: 2.4)
part(ball((.815, 0, 1.312), (.080, .034, .008), (0, .57, 0)), mat('mouth', 'a33a3a'), 'jaw')
for y in (1, -1):
    eye((.728, .0800 * y, 1.470), y, .92, 1.22, '3fb0a0'); part(ball((.948, .022 * y, 1.312), (.008, .010, .007), (0, .3, .5 * y)), mat('dark', '3a1c14'), 'head')
    part(tube([(.768, .070 * y, 1.500), (.742, .092 * y, 1.516), (.706, .098 * y, 1.506), (.684, .098 * y, 1.492)], [.002, .006, .006, .001], 6), mat('dark', '1b1016'), 'head')   # lashes
    take(solid(limb([((.60, .100 * y, 1.500), (.026, .024, .024)), ((.575, .170 * y, 1.500), (.036, .034, .018)), ((.560, .235 * y, 1.480), (.030, .030, .013)), ((.552, .285 * y, 1.458), .005)]), .0066, 2, .6), 'ear' + s if False else 'ear' + ('L' if y > 0 else 'R'), hide, sleek, mark=lambda p, n: 2.4)
    part(ball((.582, .180 * y, 1.488), (.018, .050, .008), (.22 * -y, .35, 0)), mat('mouth', 'd98a80'), 'ear' + ('L' if y > 0 else 'R'))
    # horns: one turn and a half, thin at the end like a spindle
    pts, rad = [], []
    for i in range(37): t = i / 36; a = -.5 + t * 7.4; r = .098 * (1 - .52 * t); pts.append((.560 - r * math.cos(a) * 1.0 + .010, (.070 + .095 * t) * y, 1.555 + r * math.sin(a) - .045 * 0 + .02)); rad.append(.0285 * (1 - .88 * t) * (1 + .10 * math.sin(i * 2.6)))
    take(tube(pts, rad, 11), 'head', lambda p, n: mix(HORN * .62, HORN, smooth(-.5, .6, n.z)), kind(5))
# ---- the fleece: curl over curl ----
core = [((-.40, 0, .98), (.33, .285, .275)), ((-.05, 0, .97), (.33, .30, .285)), ((.24, 0, 1.00), (.25, .255, .270)), ((.40, 0, 1.13), (.165, .180, .190)), ((.50, 0, 1.30), (.125, .130, .135)), ((.565, 0, 1.45), (.085, .115, .115))]
take(solid(limb([(c, tuple(v * .93 for v in r)) for c, r in core]), .022, 3, .5), ['hips', 'chest', 'neck', 'neck2'], lambda p, n: DEEP, kind(9), 4, lambda p, n: .3, 2)
def curl(c, n, r, bones, turns=1.35, tone=0.):
    """One lock of wool: a flat snail lying on the hide, its middle standing out."""
    c, n = V(c), V(n).normalized(); u = n.orthogonal().normalized(); a0 = random.random() * math.tau; w = n.cross(u) * (1 if random.random() < .5 else -1); pts, rad = [], []; m = 15
    for i in range(m): t = i / (m - 1); a = a0 + t * turns * math.tau; q = r * (1 - .80 * t); pts.append(c + u * math.cos(a) * q + w * math.sin(a) * q + n * (r * (.10 + .55 * t))); rad.append(r * (.18 + .27 * math.sin(math.pi * min(1, .15 + t * .75))))
    h0 = c.dot(n); take(tube(pts, rad, 7), bones, lambda p, nn: mix(mix(DEEP, FLEECE, smooth(-.25, .75, (p.dot(n) - h0) / r + .3 * nn.z)), PALE, (.42 + tone) * smooth(.35, 1.15, (p.dot(n) - h0) / r + .55 * nn.z)), lambda p, nn: 9 + .20 * min(1, (p - c).length / r * .6), 4, lambda p, nn: .8)
def surface(k, n_):
    """Points spread evenly over one ellipsoid of the core, those that stick out of all the others."""
    (cx, cy, cz), (rx, ry, rz) = core[k]; out = []
    for i in range(n_):
        z = 1 - 2 * (i + .5) / n_; a = i * 2.399963; s_ = math.sqrt(1 - z * z); d = V((s_ * math.cos(a), s_ * math.sin(a), z)); q = V((cx + d.x * rx, cy + d.y * ry, cz + d.z * rz))
        if any(j != k and sum(((q[t] - core[j][0][t]) / core[j][1][t]) ** 2 for t in range(3)) < .90 for j in range(len(core))): continue
        out.append((q, V((d.x / rx, d.y / ry, d.z / rz)).normalized()))
    return out
for k, n_, r in ((0, 150, .068), (1, 150, .068), (2, 120, .064), (3, 80, .054), (4, 62, .046), (5, 60, .040)):
    for q, n in surface(k, n_):
        if k == 5 and q.x > .60 and q.z < 1.56: continue
        curl(q + V((r_(.010), r_(.010), r_(.010))), n, r * (1 + r_(.14)), ['hips', 'chest', 'neck', 'neck2'] if k < 5 else ['neck2', 'head'])
for i in range(7): a = i / 7 * math.tau; curl((.655 + .030 * math.cos(a), .042 * math.sin(a), 1.585 - .02 * math.cos(a)), (.35 + .5 * math.cos(a), .8 * math.sin(a), 1), .036, 'crest', tone=.2)   # a fringe
for s, y in SIDES:   # trousers of wool
    for i in range(12): a = i / 12 * math.tau; curl((-.43 + .118 * math.cos(a), (.150 + .085 * math.sin(a)) * y, .74 + .02 * math.sin(a * 3)), (math.cos(a), math.sin(a) * y, .0), .054, ['hips', 'leg' + s]); curl((.275 + .092 * math.cos(a), (.150 + .080 * math.sin(a)) * y, .74 + .02 * math.sin(a * 3)), (math.cos(a), math.sin(a) * y, .0), .050, ['chest', 'arm' + s])
for i in range(16): t = i / 15; a = i * 2.4; c = V((-.76, 0, 1.06)).lerp(V((-.95, 0, .90)), t); curl(c + V((.03 * math.cos(a), .050 * math.sin(a), .04 * math.cos(a))), (math.cos(a) - .4, math.sin(a), math.cos(a)), .050 * (1 - .4 * t), ['hips', 'tail1'])
# ---- what stayed of the goddess: a woven collar, coral, a bell, and a thread that nobody can find the end of ----
c, ax_ = V((.435, 0, 1.175)), V((.58, 0, .74)).normalized(); e_ = ax_.cross(V((0, 1, 0))).normalized()
band = lambda k, r=1: [c + e_ * math.cos(a) * .228 * r + V((0, 1, 0)) * math.sin(a) * .216 * r + ax_ * k for a in (i / 44 * math.tau for i in range(45))]
for k in (-.044, .044): gilt(tube(band(k, 1.01), .0095, 8), 'neck', 'd0303e', 0)
def strap(u, v): a = u * math.tau; k = (v - .5) * .086; return tuple(c + e_ * math.cos(a) * .230 + V((0, 1, 0)) * math.sin(a) * .218 + ax_ * k)
sheet(4, 60, strap, .012, 'neck', lambda u, v, side: LINEN, lambda u, v, side: .9 * u, lambda u, v, side: v * .11, 0)
front = c - e_ * .236 if (c - e_ * .2).z < c.z else c + e_ * .236
for i in range(13): a = (i - 6) * .17; d = (front - c).normalized(); take(ball(c + d * .250 * math.cos(a) + V((0, 1, 0)) * math.sin(a) * .240 - ax_ * (.066 + .022 * math.cos(a * 1.6)), .0165 if i % 3 else .020, seg=10), 'neck', flat(MADDER if i % 3 else SILVER), kind(1 if i % 3 else 5))
B0 = front - ax_ * .10 + V((.012, 0, -.035)); take(lathe(B0, (-.1, 0, 1), [(-.050, .052), (-.040, .046), (-.005, .036), (.026, .026), (.040, .006)], 28, .008), 'sash1', flat(SILVER), kind(5)); part(ball(B0 + V((0, 0, -.052)), .015), mat('gem', 'ffdf9a'), 'sash1')
