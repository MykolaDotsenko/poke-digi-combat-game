"""Moshko, the first stage of Veles: a mossy stump of a god with a mushroom for a hat. Run by build_veles.py."""
import random
from god_kit import *

random.seed(3)
LIME, HEART, BARK, MOSS, DEEP, CAP, RIND, CREAM, GOLD, OCHRE = map(lin, ('a97c4c', '7a5230', '4a3322', '8fb042', '4a6a26', 'a2562a', '6a3016', 'f0dfba', 'd98a3a', 'c87a2a'))
BONES.update({'hips': (None, (0, 0, .16), (0, 0, .30)), 'head': ('hips', (.01, 0, .39), (.03, 0, .60)), 'eyes': ('head', (.14, 0, .55), (.24, 0, .55)), 'jaw': ('head', (.10, 0, .455), (.19, 0, .445)),
              'crest': ('head', (0, 0, .72), (-.02, 0, .88)), 'tail1': ('hips', (-.16, 0, .22), (-.27, 0, .26))})
for s, y in SIDES: BONES.update({'leg' + s: ('hips', (.0, .085 * y, .16), (.01, .092 * y, .04)), 'wing' + s: ('hips', (.0, .180 * y, .345), (.02, .262 * y, .19))})
def ringed(p, n): c = mix(HEART, LIME, smooth(-.5, .6, n.z * .6 + n.x * .6)); c = mix(c, BARK, .8 * smooth(.02, -.10, p.x) * smooth(.3, -.5, n.x)); return mix(c, DEEP, .55 * smooth(.3, .9, n.z) * smooth(.0, -.1, p.x))
wood = lambda bone, balls, vox=.0095, sm=3, ratio=.6, col=ringed: take(solid(balls, vox, sm, ratio), bone, col, kind(7), mark=lambda p, n: .5)
wood('hips', limb([((0, 0, .15), (.170, .180, .05)), ((.0, 0, .27), (.160, .170, .06)), ((0, 0, .38), (.138, .148, .045))]))
at = lambda x, y, z: (x, y, .555 + z); hd = limb([((.005, 0, .445), (.136, .144, .045)), ((.0, 0, .56), (.154, .164, .07)), ((-.005, 0, .67), (.140, .148, .055))])
for y in (1, -1): hd += limb([(at(.112, .110 * y, .050), .024), (at(.148, .056 * y, .064), .028), (at(.156, .010 * y, .050), .025)]) + [(at(.116, .080 * y, -.046), (.046, .044, .034))]
hd += limb([(at(.152, 0, .046), .021), (at(.172, 0, .006), .024), (at(.182, 0, -.018), .033)])
wood('head', hd, .0085, 3, .6)
# the hat: a mushroom that found the place dry enough
cap = lambda p, n: mix(CREAM * .9, mix(RIND, CAP, smooth(-.2, .8, n.z)), smooth(-.35, .0, n.z))
wood('head', [((-.010, 0, .735), (.236, .244, .040)), ((-.018, 0, .775), (.190, .196, .058)), ((-.030, 0, .815), (.120, .124, .040))], .0095, 5, .5, cap)
for a, r, k in ((.5, .150, .020), (-.7, .165, .015), (1.7, .155, .018), (2.9, .12, .022), (-1.9, .165, .019), (.1, .06, .017)): part(ball((-.018 + r * math.cos(a), r * math.sin(a), .832 - r * r * 2.1), (k, k, k * .5), (r * math.sin(a) * -3, r * math.cos(a) * 3, 0)), mat('teeth', 'f4e6c4'), 'head')
for y in (1, -1): wood('head', limb([((.020, .165 * y, .735), .022), ((.030, .232 * y, .790), .017), ((.055, .252 * y, .865), .011), ((.078, .240 * y, .915), .003)]) + limb([((.032, .236 * y, .800), .013), ((.0, .275 * y, .835), .008), ((-.01, .285 * y, .865), .002)]), .006, 2, .6, lambda p, n: mix(BARK, HEART, smooth(-.4, .8, n.z)))   # twigs, or horns
wood('crest', limb([((-.03, 0, .84), .010), ((-.034, .004, .885), .007)]), .005, 2, .7); pinion((-.034, 0, .88), (-.3, .5, .8), (1, 0, 0), .085, .026, 'crest', lambda u, v, side: mix(DEEP, MOSS, .3 + .7 * v), .010, 6)
moss = lambda p, n: mix(DEEP, MOSS, smooth(-.8, .5, n.z + .35 * n.x))
for y in (1, -1): locks([[(at(.182, .006 * y, -.050), .013), (at(.176, .042 * y, -.058), .024), (at(.146, .090 * y, -.086), .024), (at(.124, .124 * y, -.120), .015), (at(.118, .140 * y, -.160), .003)]], 'head', moss, .0062, 2, .75); locks([[(at(.178, .020 * y, .070), .010), (at(.166, .062 * y, .086), .019), (at(.126, .112 * y, .078), .015), (at(.112, .140 * y, .044), .003)]], 'head', moss, .0062, 2, .75); eye(at(.136, .066 * y, .008), y, .42, 1.12, '7fcf3a')
beard = []
for i in range(7): a = (i - 3) / 3; l = .19 * (1 - .45 * abs(a)) + (.03 if i % 2 else 0); beard.append([(at(.130 - .04 * abs(a), .105 * a, -.105 + .03 * abs(a)), .026), (at(.172 - .05 * abs(a), .115 * a, -.105 - l * .45), .034), (at(.186 - .05 * abs(a), .105 * a, -.105 - l * .8), .022), (at(.192 - .05 * abs(a), .10 * a, -.12 - l), .003)])
locks(beard, 'jaw', moss, .0085, 2, .55); part(ball(at(.153, 0, -.090), (.012, .028, .011)), mat('mouth', '5a1a1c'), 'jaw')
# a rope of straw for a belt, with one amber drop
part(tube([((.176 + .006 * math.sin(t * 40)) * math.cos(t * math.tau), (.186 + .006 * math.sin(t * 40)) * math.sin(t * math.tau), .222 + .008 * math.cos(t * 40)) for t in (i / 90 for i in range(91))], .017, 7), mat('cloth', 'd0a04a'), 'hips'); part(ball((.196, 0, .218), (.020, .026, .030)), mat('gem', 'ffb648'), 'hips')
for q, w, r in (((-.10, .11, .335), (-.6, .7, .5), .036), ((-.13, -.08, .29), (-.9, -.5, .3), .042), ((-.135, .02, .36), (-1, 0, .6), .030)):   # shelves of fungus on his back
    d = V(w).normalized(); c = V(q) + d * .035; take(solid([(c, (r, r, r * .42))], .006, 2, .7), 'hips', lambda p, n: mix(CREAM, CAP, smooth(-.1, .7, n.z)), kind(7), mark=lambda p, n: .5)
tufts([((.158 * math.cos(a), .168 * math.sin(a), .150 + .04 * random.random()), (math.cos(a), math.sin(a), -.6), .060, .014, .6) for a in (i / 60 * math.tau for i in range(60)) if math.cos(a) < .6], 'hips', lambda v, i: mix(DEEP, MOSS, v))
for s, y in SIDES:
    wood('leg' + s, limb([((.0, .085 * y, .155), (.070, .066, .05)), ((.005, .092 * y, .070), (.060, .058, .05))]) + limb([((.0, .094 * y, .036), (.062, .058, .034)), ((.060, .102 * y, .032), (.062, .056, .032))]) + limb([((.10, .125 * y, .03), .020), ((.145, .150 * y, .012), .005)]) + limb([((-.03, .115 * y, .03), .020), ((-.080, .150 * y, .010), .005)]), .0085, 3, .6)
    wood('wing' + s, limb([((.0, .172 * y, .345), .048), ((.008, .220 * y, .268), .040), ((.026, .252 * y, .208), .037)]) + [((.040, .260 * y, .172), (.052, .048, .048)), ((.080, .240 * y, .188), (.020, .018, .020))], .0085, 3, .6)
    tufts([((.0 + .05 * math.cos(a), (.178 + .03 * math.sin(a)) * y, .375), (math.cos(a), .9 * y, -.2), .070, .014, .7) for a in (i / 16 * math.tau for i in range(16))], 'wing' + s, lambda v, i: mix(DEEP, MOSS, v))
wood('tail1', limb([((-.14, 0, .205), .022), ((-.215, .010, .215), .015), ((-.265, .004, .260), .009), ((-.262, -.004, .305), .003)]), .006, 2, .7)
