"""Prominchyk, the first stage of Dazhboh: a boy of linden wood with a wooden sunrise around his head. Run by build_dazhboh.py."""
from god_kit import *

LINDEN, HEART, BARK, GOLD, OCHRE, CORAL, ROSE, CREAM, STRAW, HONEY, LEAF, MOSS = map(lin, ('e2b578', 'b47c44', '6e4628', 'fbbb34', 'c87a1e', 'e4573f', 'a02a3c', 'fff0d0', 'f3cf6a', 'e08a1e', '8fbf45', '4f8a3a'))
BONES.update({'hips': (None, (0, 0, .16), (0, 0, .30)), 'head': ('hips', (.01, 0, .39), (.03, 0, .60)), 'eyes': ('head', (.14, 0, .56), (.24, 0, .56)), 'jaw': ('head', (.10, 0, .465), (.19, 0, .455)),
              'crest': ('head', (0, 0, .76), (-.02, 0, .90)), 'tail1': ('hips', (-.13, 0, .24), (-.24, 0, .30))})
for s, y in SIDES: BONES.update({'leg' + s: ('hips', (.0, .075 * y, .16), (.01, .080 * y, .04)), 'wing' + s: ('hips', (.0, .142 * y, .350), (.005, .220 * y, .242)), 'palm' + s: ('wing' + s, (.005, .220 * y, .242), (.022, .246 * y, .098)), 'fing' + s: ('palm' + s, (.022, .246 * y, .098), (.024, .252 * y, .02))})
def ringed(p, n): c = mix(HEART, LINDEN, smooth(-.5, .6, n.z * .6 + n.x * .6)); return mix(c, BARK, .55 * smooth(-.02, -.12, p.x) * smooth(.2, -.5, n.x))
wood = lambda bone, balls, vox=.0095, sm=3, ratio=.6, col=ringed: take(solid(balls, vox, sm, ratio), bone, col, kind(7), mark=lambda p, n: .5)
wood('hips', limb([((0, 0, .17), (.128, .136, .05)), ((.0, 0, .28), (.134, .142, .06)), ((0, 0, .385), (.112, .120, .045))]))
at = lambda x, y, z: (x, y, .565 + z)
def cheeks(p, n): return mix(ringed(p, n), CORAL, .55 * smooth(.050, .018, V((p.x - .142, abs(p.y) - .092, p.z - .520)).length))
hd = [((.0, 0, .575), (.160, .172, .165)), ((.03, 0, .50), (.120, .130, .080))]
for y in (1, -1): hd += limb([(at(.118, .100 * y, .058), .020), (at(.148, .055 * y, .072), .022), (at(.156, .010 * y, .060), .019)]) + [(at(.112, .082 * y, -.042), (.050, .050, .044))]
hd += limb([(at(.156, 0, .040), .016), (at(.172, 0, .006), .019), (at(.180, 0, -.012), .024)])
wood('head', hd, .0085, 4, .6, cheeks)
# a wooden sunrise: two rows of rays, the front one gilded by somebody who had only a little gold
ctr = V((-.045, 0, .585)); lean = V((-.10, 0, 1)).normalized()
for ly, n, r, l, w in ((0, 14, .150, .155, .043), (1, 14, .150, .115, .034)):
    for i in range(n):
        a = (i + .5 * ly) / n * math.tau
        if math.cos(a) < -.80: continue
        d = V((0, 1, 0)) * math.sin(a) + lean * math.cos(a); e = V((0, 1, 0)) * math.cos(a) - lean * math.sin(a)
        def ray(u, v, d=d, e=e, l=l, w=w, r=r, ly=ly): k = w * (1 - .10 * v) * (1 if v < .55 else max(.03, 1 - ((v - .55) / .45) ** 1.6)); return tuple(ctr + d * (r + l * v) + e * (u - .5) * 2 * k + V((1, 0, 0)) * ((.034 if ly else .0) - .030 * v + .010 * math.sin(math.pi * u)))
        sheet(7, 4, ray, .020 if not ly else .014, 'head' if math.cos(a) < .8 else ['head', 'crest'], (lambda u, v, side: mix(HONEY, GOLD, .3 + .7 * v)) if ly else (lambda u, v, side: mix(HEART, LINDEN, .4 + .6 * v)), (lambda u, v, side: 5.45) if ly else (lambda u, v, side: 7.45), lambda u, v, side: .5, 0)
for a, l in ((.6, .100), (-2.5, .085)): pinion((-.050, .010, .885), (math.cos(a) * .8, math.sin(a), .55), (-math.sin(a), math.cos(a), 0), l, .028, 'crest', lambda u, v, side: mix(MOSS, LEAF, .3 + .7 * v), .010, 7)
take(solid(limb([((-.050, 0, .80), .010), ((-.052, .006, .890), .006)]), .005, 2, .7), 'crest', lambda p, n: MOSS, kind(7), mark=lambda p, n: .5)
curls = lambda p, n: mix(HONEY, STRAW, smooth(-.7, .5, n.z + .3 * n.x))
locks([[(at(.128, .030 * y, .128), .020), (at(.156, .058 * y, .104), .022), (at(.142, .096 * y, .092), .014), (at(.120, .118 * y, .104), .002)] for y in (1, -1)] + [[(at(.120, -.010, .140), .022), (at(.160, .004, .134), .021), (at(.176, .024, .106), .011), (at(.170, .036, .090), .002)]], 'head', curls, .0064, 2, .7)   # a forelock of straw
for y in (1, -1): locks([[(at(.170, .024 * y, .078), .007), (at(.160, .060 * y, .096), .012), (at(.126, .100 * y, .090), .009), (at(.112, .118 * y, .076), .002)]], 'head', lambda p, n: mix(HONEY, OCHRE, .4), .0055, 2, .75); eye(at(.138, .064 * y, .008), y, .42, 1.18, 'ffb02e')
part(tube([(.166 - .014 * (t * 2 - 1) ** 2, .042 * (t * 2 - 1), .478 + .014 * (t * 2 - 1) ** 2) for t in (i / 10 for i in range(11))], [.004 + .006 * math.sin(math.pi * i / 10) for i in range(11)], 7), mat('mouth', '7a2020'), 'jaw')
# a belt of red cloth and a round button of gold: his whole armour so far
take(lathe((0, 0, .222), (0, 0, 1), [(.0, .140), (.004, .148), (.028, .152), (.052, .148), (.056, .140)], 44, .010, 1.05), 'hips', flat(CORAL), kind(0, around()), mark=lambda p, n: (p.z - .219) / .062 * .115)
gilt(ball((.142, 0, .335), (.016, .042, .042), (0, 0, 0), 22), 'hips', 'ffc23e'); part(ball((.153, 0, .335), (.011, .024, .024)), mat('gem', 'ffcf5a'), 'hips')
for i in range(8): a = i / 8 * math.tau; gilt(ball((.138, .056 * math.sin(a), .335 + .056 * math.cos(a)), (.007, .007, .015), (-a, 0, 0), 8), 'hips', 'ffd05a')
def tail(u, v): return (.150 + .014 * math.sin(v * 5), -.050 - .012 * v + (u - .5) * (.050 + .014 * v), .238 - .120 * v)
sheet(12, 5, tail, .008, 'hips', lambda u, v, side: CORAL, lambda u, v, side: .9 * u, lambda u, v, side: 1 - v, 0)
for s, y in SIDES:
    wood('leg' + s, limb([((.0, .073 * y, .165), (.054, .050, .05)), ((.005, .080 * y, .075), (.045, .043, .05))]), .0085, 3, .6)
    wood('leg' + s, limb([((.0, .082 * y, .040), (.050, .046, .036)), ((.052, .088 * y, .034), (.052, .046, .032)), ((.094, .090 * y, .046), (.020, .020, .018))]), .0085, 3, .6, lambda p, n: mix(ROSE, CORAL, smooth(-.5, .6, n.z + n.x * .5)))   # red boots, painted on
    # thin arms and very large hands: five fingers like the rays around his head, dipped in the same gold
    wood('wing' + s, limb([((.0, .142 * y, .350), .042), ((.002, .186 * y, .298), .033), ((.004, .212 * y, .258), .029)]), .0085, 3, .6)
    take(ball((.005, .220 * y, .242), .032, seg=18), 'palm' + s, flat(HEART), kind(7), mark=lambda p, n: .5)
    wood('palm' + s, limb([((.007, .226 * y, .226), .030), ((.014, .238 * y, .172), .038), ((.018, .242 * y, .140), .032)]), .0085, 3, .6)
    sleeve = lambda p, n: mix(ROSE, CORAL, smooth(-.5, .6, n.z + n.x * .5))
    take(lathe((.012, .234 * y, .190), (-.10, -.16 * y, 1), [(-.040, .050), (-.036, .056), (.010, .046), (.030, .038), (.034, .034)], 28, .008), 'palm' + s, sleeve, kind(0, around((.012, .234 * y))), mark=lambda p, n: (p.z - .150) / .074 * .5)
    wood('palm' + s, [((.022, .246 * y, .104), (.050, .028, .044))], .0075, 3, .6)
    gilded = lambda p, n: mix(ringed(p, n), GOLD, smooth(.082, .052, p.z + .55 * max(0, p.x - .055)))
    for i, a in enumerate((-.52, -.17, .18, .54)):
        q = V((.022 + .036 * math.sin(a), .247 * y, .092)); d = V((math.sin(a), .10 * y, -math.cos(a))); wood('fing' + s, limb([(q, .0165), (q + d * .036, .0185), (q + d * .066, .0135), (q + d * .084, .006)]), .0062, 2, .6, gilded)
    wood('palm' + s, limb([((.058, .236 * y, .118), .0175), ((.088, .228 * y, .112), .0185), ((.114, .222 * y, .106), .0130), ((.128, .218 * y, .104), .006)]), .0062, 2, .6, lambda p, n: mix(ringed(p, n), GOLD, smooth(.076, .100, p.x)))
# a small sheaf tied behind: something for the horse
for i in range(9): a = i * 2.4; part(tube([(-.125, .012 * math.cos(a), .225 + .012 * math.sin(a)), (-.185 - .01 * math.cos(a), .020 * math.cos(a), .262 + .018 * math.sin(a)), (-.255, .050 * math.cos(a), .310 + .045 * math.sin(a))], [.007, .006, .011], 6), mat('cloth', 'f0c860'), 'tail1')
gilt(tube([(-.182 + .010 * math.sin(a), .029 * math.cos(a), .260 + .028 * math.sin(a)) for a in (i / 16 * math.tau for i in range(17))], .006, 6), 'tail1', 'e4573f', 0)
