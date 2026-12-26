"""One of the seven who answer him: a wolf on four legs, light enough to be drawn many times at once. Run by build_siroman.py.
Only the skin is used; it is frozen in two moments of a gallop (src/render/herd.ts) and painted with night there. uv.y: 0 coat, 5 lock, 6 eye, 1 nose.
"""
from beast_kit import *
from fur_locks import grow

SIDES = (('L', 1), ('R', -1))
NIGHT, SLATE, GREY, MILK, EYE = map(lin, ('1b1f30', '3b4358', '7d879a', 'efe8dc', 'ffb43c'))
BONES.update({'hips': (None, (-.50, 0, .86), (-.18, 0, .88)), 'chest': ('hips', (-.18, 0, .88), (.32, 0, .90)), 'neck': ('chest', (.32, 0, .94), (.60, 0, 1.12)), 'head': ('neck', (.60, 0, 1.13), (1.02, 0, 1.06)), 'jaw': ('head', (.68, 0, 1.05), (.98, 0, .99)),
              'tail1': ('hips', (-.62, 0, .92), (-.90, 0, .80)), 'tail2': ('tail1', (-.90, 0, .80), (-1.20, 0, .66)), 'crest': ('head', (.56, 0, 1.24), (.52, 0, 1.42))})
for s, y in SIDES:
    BONES.update({'arm' + s: ('chest', (.30, .13 * y, .86), (.24, .15 * y, .54)), 'fore' + s: ('arm' + s, (.24, .15 * y, .54), (.29, .15 * y, .20)), 'paw' + s: ('fore' + s, (.29, .15 * y, .20), (.38, .15 * y, .04)),
                  'leg' + s: ('hips', (-.48, .13 * y, .82), (-.38, .16 * y, .54)), 'shin' + s: ('leg' + s, (-.38, .16 * y, .54), (-.62, .16 * y, .30)), 'foot' + s: ('shin' + s, (-.62, .16 * y, .30), (-.52, .16 * y, .04))})
GIRTH.update({'hips': .24, 'chest': .27, 'neck': .19, 'head': .14, 'jaw': .05, 'tail1': .09, 'tail2': .09})
for s in 'LR': GIRTH.update({'arm' + s: .11, 'fore' + s: .055, 'paw' + s: .06, 'leg' + s: .15, 'shin' + s: .07, 'foot' + s: .055})
TRUNK = ['hips', 'chest', 'neck', 'tail1']; LIMBS = [b + s for s in 'LR' for b in ('arm', 'fore', 'paw', 'leg', 'shin', 'foot')]
def coat(p, n):
    c = mix(mix(MILK, GREY, smooth(-.7, .1, n.z)), SLATE, smooth(.2, .9, n.z)); c = mix(c, NIGHT, smooth(.07, .02, abs(p.y)) * smooth(.6, .95, n.z) * .8)
    return mix(c, NIGHT, .6 * smooth(.30, .08, p.z))
body = limb([((-.50, 0, .86), (.21, .165, .19)), ((-.18, 0, .875), (.20, .160, .175)), ((.12, 0, .855), (.23, .185, .235)), ((.34, 0, .905), (.19, .175, .225)), ((.50, 0, 1.045), (.14, .140, .165)), ((.60, 0, 1.125), (.12, .125, .135))])
for _, y in SIDES:
    body += limb([((.30, .115 * y, .86), (.12, .085, .17)), ((.25, .145 * y, .56), (.066, .056, .07)), ((.285, .15 * y, .26), .042), ((.30, .15 * y, .12), .046)]) + [((.345, .15 * y, .060), (.095, .058, .052))]
    body += limb([((-.48, .11 * y, .82), (.17, .10, .19)), ((-.39, .155 * y, .56), (.090, .070, .09)), ((-.60, .16 * y, .32), (.044, .040, .05)), ((-.555, .16 * y, .12), .043)]) + [((-.505, .16 * y, .058), (.098, .056, .050))]
o = solid(body, .0170, 5, .7)
tip = lambda c, t, sa, p: mix(c * (.6 + .4 * smooth(0, .4, t)), mix(c, MILK, .4), smooth(.4, 1, t))
ruff = lambda p, n: (.21 * smooth(.02, .30, p.x) * smooth(.62, .72, p.z) + .11 * smooth(.62, .74, p.z) * smooth(.3, 0, p.x) + .10 * smooth(-.30, -.45, p.x) * smooth(.50, .60, p.z)) * smooth(.70, .60, p.x)
grow(o, 260, ruff, lambda p, n: V((-1, .25 * (1 if p.y > 0 else -1), -.45)), coat, TRUNK + LIMBS, near=tip, seed=3, lift=.46, wide=.30, gap=.27, bend=.5, rings=4, sides=5)
take(o, TRUNK + LIMBS, coat, 0, 6, lambda p, n: .6, 2)
hd = [((.66, 0, 1.165), (.125, .125, .110)), ((.60, 0, 1.13), (.13, .130, .125))] + limb([((.76, 0, 1.130), (.080, .072, .062)), ((.92, 0, 1.085), (.060, .046, .042)), ((1.00, 0, 1.070), (.034, .036, .032))])
for _, y in SIDES: hd += [((.72, .058 * y, 1.195), (.055, .036, .026)), ((.68, .085 * y, 1.10), (.08, .050, .060))]
def mask(p, n): c = coat(p, n); return mix(c, MILK, smooth(1.10, 1.04, p.z - max(0, .9 - p.x) * .25) * .9)
take(solid(hd, .0110, 4, .7), ['head', 'neck'], mask, 0, 6, lambda p, n: .3)
take(solid(limb([((.70, 0, 1.045), (.060, .058, .034)), ((.84, 0, 1.010), (.052, .040, .024)), ((.96, 0, 1.005), (.026, .026, .017))]), .0100, 3, .7), 'jaw', lambda p, n: MILK * .9, 0, mark=lambda p, n: .2)
take(solid([((1.030, 0, 1.092), (.024, .028, .020))], .008, 2, .7), 'head', lambda p, n: NIGHT * .4, 1)
for s, y in SIDES:
    take(solid(limb([((.585, .070 * y, 1.235), (.030, .046, .040)), ((.565, .088 * y, 1.315), (.022, .034, .040)), ((.545, .098 * y, 1.405), .006)]), .0090, 2, .7), 'crest', lambda p, n: mix(SLATE, NIGHT, smooth(1.28, 1.38, p.z)), 0, mark=lambda p, n: .2)
    take(ball((.775, .072 * y, 1.168), (.030, .014, .014), (0, .25, .55 * y), 10), 'head', lambda p, n: EYE, 6)
    for x, l, b, z in ((.965, .055, 'head', 1.052), (.90, .030, 'head', 1.050), (.945, -.045, 'jaw', 1.012)): take(tube([(x, .030 * y, z), (x + .004, .030 * y, z - l)], [.0085, .001], 5), b, lambda p, n: MILK, 0, mark=lambda p, n: 0)
TB = ['hips', 'tail1', 'tail2']; t = solid(limb([((-.62, 0, .92), (.07, .06, .07)), ((-.84, 0, .83), .085), ((-1.06, 0, .72), .080), ((-1.22, 0, .65), .030)]), .0150, 3, .7); tail = lambda p, n: mix(coat(p, n), NIGHT, smooth(-1.05, -1.2, p.x))
grow(t, 46, lambda p, n: .20 * smooth(-.66, -.8, p.x), lambda p, n: V((-1, .1 * (1 if p.y > 0 else -1), -.4)), tail, TB, near=tip, seed=8, lift=.34, wide=.26, gap=.30, rings=4, sides=5, power=5); take(t, TB, tail, 0, 5, lambda p, n: .6, 2)
