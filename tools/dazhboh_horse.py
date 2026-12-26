"""The horse Dazhboh turns into: a metre and a half at the shoulder, with a mane that is mostly light. Run by build_dazhboh.py."""
import random
from god_kit import *

random.seed(9); r_ = lambda k: (random.random() - .5) * 2 * k
COAT, SHADE, CREAM, MANE, HONEY, HOOF, GOLD, CORAL, ROSE = map(lin, ('f0ab3e', 'a35a18', 'fff0cc', 'fff0b4', 'ffb52e', '6a3a1c', 'f9b730', 'e4573f', 'a02a3c'))
BONES.update({'hips': (None, (-.62, 0, 1.30), (-.20, 0, 1.30)), 'chest': ('hips', (-.20, 0, 1.30), (.42, 0, 1.34)), 'neck': ('chest', (.42, 0, 1.38), (.66, 0, 1.70)), 'neck2': ('neck', (.66, 0, 1.70), (.82, 0, 2.00)), 'head': ('neck2', (.82, 0, 2.00), (1.24, 0, 1.76)), 'jaw': ('head', (.92, 0, 1.86), (1.18, 0, 1.70)), 'eyes': ('head', (.98, 0, 1.97), (1.1, 0, 1.97)),
              'tail1': ('hips', (-.84, 0, 1.40), (-1.04, 0, 1.34)), 'tail2': ('tail1', (-1.04, 0, 1.34), (-1.20, 0, 1.08)), 'tail3': ('tail2', (-1.20, 0, 1.08), (-1.44, 0, .66)), 'mane1': ('neck', (.40, 0, 1.66), (.20, 0, 1.58)), 'mane2': ('neck2', (.66, 0, 1.98), (.44, 0, 1.92)), 'mane3': ('head', (.84, 0, 2.14), (.66, 0, 2.20))})
for s, y in SIDES:
    BONES.update({'arm' + s: ('chest', (.36, .17 * y, 1.16), (.30, .17 * y, .72)), 'fore' + s: ('arm' + s, (.30, .17 * y, .72), (.33, .17 * y, .28)), 'paw' + s: ('fore' + s, (.33, .17 * y, .28), (.41, .17 * y, .06)),
                  'leg' + s: ('hips', (-.60, .16 * y, 1.18), (-.50, .18 * y, .80)), 'shin' + s: ('leg' + s, (-.50, .18 * y, .80), (-.74, .18 * y, .46)), 'foot' + s: ('shin' + s, (-.74, .18 * y, .46), (-.64, .18 * y, .06))})
GIRTH.update({'hips': .30, 'chest': .32, 'neck': .20, 'neck2': .15, 'head': .13, 'jaw': .06, 'tail1': .10, 'tail2': .12, 'tail3': .16, 'mane1': .1, 'mane2': .1, 'mane3': .07})
for s in 'LR': GIRTH.update({'arm' + s: .13, 'fore' + s: .075, 'paw' + s: .07, 'leg' + s: .17, 'shin' + s: .09, 'foot' + s: .07})
def hide(p, n):
    low = smooth(1.42, .98, p.z) * smooth(.62, .80, p.z) * smooth(.62, .40, abs(p.x + .1)); c = mix(COAT, SHADE, .10 + .42 * low + .30 * smooth(.2, 1.4, -n.z)); c = mix(c, HONEY, .55 * smooth(.2, 1, n.z)); c = mix(c, SHADE, .35 * smooth(.95, .62, p.z)); c = mix(c, CREAM, .92 * smooth(.50, .34, p.z + .02 * math.sin(p.x * 60)))   # white stockings
    c = mix(c, CREAM, .95 * smooth(.030, .014, abs(p.y) + .05 * smooth(1.93, 2.06, p.z)) * smooth(.95, 1.0, p.x) * smooth(.1, .5, n.z + n.x))   # a blaze down the face
    return mix(c, SHADE * .8, .7 * smooth(1.19, 1.26, p.x))
sleek = kind(9, lambda p: (abs(math.atan2(p.y, p.z - 1.2)) * 1.3) % 1)
body = limb([((-.62, 0, 1.28), (.23, .235, .24)), ((-.34, 0, 1.26), (.25, .235, .25)), ((-.02, 0, 1.25), (.27, .245, .275)), ((.24, 0, 1.28), (.23, .225, .265)), ((.42, 0, 1.36), (.17, .165, .22))]) + [((-.70, 0, 1.36), (.16, .17, .16)), ((.10, 0, 1.44), (.20, .10, .09))]
body += limb([((.42, 0, 1.42), (.20, .150, .22)), ((.53, 0, 1.62), (.165, .112, .165)), ((.655, 0, 1.83), (.138, .092, .138)), ((.765, 0, 1.985), (.115, .084, .110)), ((.83, 0, 2.03), (.095, .078, .085))])
for y in (1, -1):
    body += limb([((.36, .13 * y, 1.18), (.135, .100, .17)), ((.32, .165 * y, .92), (.090, .075, .10)), ((.30, .17 * y, .73), (.062, .058, .06)), ((.315, .17 * y, .55), (.043, .040, .06)), ((.33, .17 * y, .30), (.048, .046, .04)), ((.375, .17 * y, .165), .040)])
    body += limb([((-.60, .12 * y, 1.18), (.20, .125, .22)), ((-.53, .165 * y, .93), (.135, .095, .13)), ((-.53, .18 * y, .80), (.095, .072, .08)), ((-.72, .18 * y, .50), (.054, .046, .06)), ((-.735, .18 * y, .42), (.050, .044, .06)), ((-.70, .18 * y, .24), (.040, .038, .05)), ((-.665, .18 * y, .15), .041)])
    body += [((.45, .105 * y, 1.24), (.135, .11, .155)), ((.28, .165 * y, 1.30), (.13, .085, .19), (0, .35, 0)), ((-.60, .165 * y, 1.18), (.20, .105, .23)), ((-.46, .16 * y, 1.02), (.12, .085, .15)), ((.315, .175 * y, .90), (.080, .062, .12))]
take(solid(body, .0165, 9, .5, 48), ['hips', 'chest', 'neck', 'neck2', 'tail1'] + [b + s for s in 'LR' for b in ('arm', 'fore', 'paw', 'leg', 'shin', 'foot')], hide, sleek, 5, lambda p, n: 2.4, 2)
# a dry, long head with wide nostrils
hd = limb([((.84, 0, 2.02), (.110, .092, .108)), ((.93, 0, 1.970), (.108, .088, .102)), ((1.05, 0, 1.895), (.088, .068, .084)), ((1.16, 0, 1.822), (.074, .062, .072)), ((1.215, 0, 1.788), (.060, .064, .062))]) + [((.895, 0, 1.900), (.120, .080, .112))]
for y in (1, -1): hd += [((.965, .062 * y, 1.985), (.050, .032, .030), (0, .5, 0)), ((.915, .056 * y, 1.900), (.098, .042, .094)), ((1.228, .038 * y, 1.806), (.036, .026, .028)), ((1.06, .050 * y, 1.90), (.080, .022, .022), (0, .56, 0))]
take(solid(hd, .0092, 6, .5, 32), ['head', 'neck2'], hide, sleek, 6, lambda p, n: 2.4)
take(solid(limb([((.95, 0, 1.850), (.064, .060, .044)), ((1.08, 0, 1.790), (.050, .050, .036)), ((1.185, 0, 1.733), (.040, .050, .034))]), .0080, 3, .5), 'jaw', hide, sleek, mark=lambda p, n: 2.4)
part(ball((1.10, 0, 1.800), (.090, .040, .010), (0, .52, 0)), mat('mouth', 'a33a3a'), 'jaw')
for y in (1, -1):
    eye((.972, .0800 * y, 1.985), y, .98, 1.32, 'ff9a2e'); part(ball((1.257, .046 * y, 1.812), (.013, .010, .016)), mat('dark', '3a1c14'), 'head')
    take(solid(limb([((.80, .052 * y, 2.080), (.030, .026, .03)), ((.795, .066 * y, 2.150), (.026, .030, .03)), ((.815, .074 * y, 2.225), (.012, .016, .02)), ((.824, .074 * y, 2.262), .004)]), .0065, 2, .6), 'head', hide, sleek, mark=lambda p, n: 2.4); part(ball((.822, .068 * y, 2.155), (.012, .017, .040)), mat('mouth', 'c86a4a'), 'head')
# hoofs of gold
for s, y in SIDES:
    for (x, z, b) in ((.395, .0, 'paw'), (-.650, .0, 'foot')): take(lathe((x, (.17 if b == 'paw' else .18) * y, 0), (-.16, 0, 1), [(.0, .078), (.012, .080), (.06, .066), (.105, .052), (.115, .040)], 26, .012), b + s, flat(GOLD), kind(5))
    for (x, z, b) in ((.355, .15, 'paw'), (-.690, .14, 'foot')):   # long hair over the hoofs
        locks([[((x + .035 * math.cos(a), (.17 if b == 'paw' else .18) * y + .036 * math.sin(a), z + .050), .018), ((x + .060 * math.cos(a) - .02, (.17 if b == 'paw' else .18) * y + .060 * math.sin(a), z - .010), .023), ((x + .080 * math.cos(a) - .05, (.17 if b == 'paw' else .18) * y + .072 * math.sin(a), z - .060), .003)] for a in (i / 6 * math.tau for i in range(6))], b + s, lambda p, n: mix(HONEY, MANE, smooth(-.6, .5, n.z)), .0085, 1, .5)
# ---- mane and tail: long tongues, the wind already in them ----
def blaze(p, n): return mix(mix(HONEY, MANE, smooth(-.5, .5, n.z + .3 * n.x)), CORAL, .0)
mane = []
for i in range(19):
    t = i / 18; root = V((.31, 0, 1.58)).lerp(V((.76, 0, 2.110)), t) + V((-.03 * math.sin(t * math.pi), 0, .026 * math.sin(t * math.pi))); side = (1, -1, .3)[i % 3] * .8; l = .46 - .10 * abs(t - .45) + (.08 if i % 2 else 0)
    mane.append([(tuple(root), .030), (tuple(root + V((-.22 * l, side * .10, .12 * l))), .046), (tuple(root + V((-.55 * l, side * .17, .10 * l))), .044), (tuple(root + V((-.86 * l, side * .20, -.06 * l))), .028), (tuple(root + V((-1.15 * l, side * .19, -.05 * l))), .012), (tuple(root + V((-1.34 * l, side * .16, .04 * l))), .002)])
locks(mane, ['neck', 'neck2', 'mane1', 'mane2', 'mane3'], blaze, .0118, 2, .45, 4)
locks([[((.82, y * .5, 2.10), .024), ((.90, y, 2.105), .030), ((.985, y * 1.5, 2.055), .020), ((1.04, y * 1.8, 1.99), .003)] for y in (.018, -.022)], ['head', 'mane3'], blaze, .0088, 2, .5)
tail = []
for i in range(9):
    a = i / 9 * math.tau; k = .7 + .3 * (i % 2); o = V((0, math.cos(a), math.sin(a))); q = lambda x, z, w: tuple(V((x, 0, z)) + o * w)
    tail.append([(q(-.82, 1.42, .012), .032), (q(-.98, 1.43, .042), .048), (q(-1.13, 1.27, .076), .058), (q(-1.24 - .04 * k, 1.05, .098), .055), (q(-1.32 - .06 * k, .82, .108), .040), (q(-1.44 - .08 * k, .66 - .06 * k, .080), .013), (q(-1.56 - .10 * k, .62 - .04 * k, .070), .002)])
locks(tail, ['hips', 'tail1', 'tail2', 'tail3'], blaze, .0125, 2, .45, 5)
# ---- what stayed of the prince: a collar with his sun and a strip of red cloth ----
c, ax_ = V((.470, 0, 1.42)), V((.72, 0, .58)).normalized(); e_ = ax_.cross(V((0, 1, 0))).normalized()
band = lambda k, r=1: [c + e_ * math.cos(a) * .242 * r + V((0, 1, 0)) * math.sin(a) * .188 * r + ax_ * k for a in (i / 44 * math.tau for i in range(45))]
gilt(tube(band(-.045), .012, 8), 'chest', 'ffc23e'); gilt(tube(band(.045, .96), .012, 8), 'chest', 'ffc23e')
def strap(u, v): a = u * math.tau; k = (v - .5) * .09; return tuple(c + e_ * math.cos(a) * .241 * (1.0 - .02 * v) + V((0, 1, 0)) * math.sin(a) * .187 + ax_ * k)
sheet(4, 60, strap, .012, 'chest', lambda u, v, side: CORAL, lambda u, v, side: .9 * u, lambda u, v, side: v * .11, 0)
S0 = c + V((.220, 0, -.160)); N0 = V((.95, 0, -.28)).normalized(); gilt(ball(S0, (.030, .072, .072), (0, .3, 0), 24), 'chest', 'ffc23e'); part(ball(S0 + N0 * .018, (.022, .046, .046), (0, .3, 0), 18), mat('gem', 'ffcf5a'), 'chest')
