"""Hromyk, the first stage of Perun: a knee-high oak idol that has come alive. Run by build_perun.py."""
from god_kit import *

OAK, HEART, BARK, SILVER, GOLD, OCHRE, RED, LEAF, MOSS, CREAM = map(lin, ('b87a42', '8a5228', '5b3a22', 'e9eef6', 'f3a02a', 'a85a14', 'c4222c', '6fae3a', '3f7a34', 'f1d9ac'))
BONES.update({'hips': (None, (0, 0, .16), (0, 0, .30)), 'head': ('hips', (.01, 0, .40), (.03, 0, .62)), 'eyes': ('head', (.14, 0, .57), (.24, 0, .57)), 'jaw': ('head', (.10, 0, .475), (.19, 0, .465)),
              'crest': ('head', (0, 0, .80), (-.02, 0, .92)), 'tail1': ('hips', (-.15, 0, .24), (-.25, 0, .32))})
for s, y in SIDES: BONES.update({'leg' + s: ('hips', (.0, .080 * y, .16), (.01, .085 * y, .04)), 'wing' + s: ('hips', (.0, .158 * y, .356), (.005, .240 * y, .244)), 'palm' + s: ('wing' + s, (.005, .240 * y, .244), (.030, .264 * y, .092)), 'fing' + s: ('palm' + s, (.030, .264 * y, .092), (.034, .268 * y, .02))})
def ringed(p, n):   # wood: lighter where the knife went, darker in the bark behind
    c = mix(HEART, OAK, smooth(-.5, .6, n.z * .6 + n.x * .6)); return mix(c, BARK, .75 * smooth(-.02, -.12, p.x) * smooth(.2, -.5, n.x))
wood = lambda bone, balls, vox=.0095, sm=3, ratio=.6, col=ringed: take(solid(balls, vox, sm, ratio), bone, col, kind(7), mark=lambda p, n: .5)
# a short thick log, a belt cut into it
wood('hips', limb([((0, 0, .17), (.142, .150, .05)), ((.0, 0, .30), (.150, .158, .06)), ((0, 0, .395), (.128, .136, .045))]))
# head: a square jaw, a brow and a nose cut out of one piece
at = lambda x, y, z: (x, y, .575 + z); hd = limb([((.005, 0, .465), (.128, .134, .045)), ((.0, 0, .58), (.150, .158, .07)), ((-.005, 0, .70), (.142, .148, .055))])
for y in (1, -1): hd += limb([(at(.110, .108 * y, .052), .024), (at(.148, .055 * y, .070), .028), (at(.158, .010 * y, .055), .025)]) + [(at(.110, .080 * y, -.052), (.045, .042, .034))]
hd += limb([(at(.150, 0, .055), .021), (at(.172, 0, .010), .022), (at(.184, 0, -.018), .026)])
wood('head', hd, .0085, 3, .6)
# the hat of a stone idol, with a red band, and an oak sprout on top: proof that he is alive
wood('head', [((-.005, 0, .738), (.200, .206, .026)), ((-.008, 0, .775), (.138, .142, .050)), ((-.010, 0, .805), (.098, .100, .030))], .0095, 3, .55, lambda p, n: mix(HEART, OAK, smooth(-.4, .8, n.z)))
take(lathe((-.007, 0, .752), (0, 0, 1), [(.0, .146), (.012, .150), (.024, .146)], 40, .010, 1.03), 'head', flat(RED), kind(0, around()), mark=lambda p, n: (p.z - .75) / .026 * .11)
take(solid(limb([((-.01, 0, .80), .011), ((-.012, .004, .87), .008), ((-.004, .0, .905), .006)]), .005, 2, .7), 'crest', lambda p, n: MOSS, kind(7), mark=lambda p, n: .5)
for a, l in ((.9, .135), (-2.2, .120), (2.7, .085)):
    d = V((math.cos(a) * .8, math.sin(a), .62)); pinion((-.006, 0, .895), d, V((-math.sin(a), math.cos(a), 0)), l, .036, 'crest', lambda u, v, side: mix(MOSS, LEAF, .3 + .7 * v), .012, 8)
rosette((.196, 0, .744), (1, 0, 0), .030, 'head')
# moustache: laid on in gold by whoever carved him
for y in (1, -1): locks([[(at(.180, .006 * y, -.046), .013), (at(.176, .040 * y, -.054), .021), (at(.146, .082 * y, -.072), .020), (at(.118, .118 * y, -.052), .014), (at(.108, .142 * y, -.018), .003)]], 'head', lambda p, n: mix(OCHRE, GOLD, smooth(-.8, .4, n.z + .3 * n.x)), .0062, 2, .75)
for y in (1, -1):
    locks([[(at(.180, .018 * y, .078), .009), (at(.168, .058 * y, .098), .0165), (at(.128, .104 * y, .096), .013), (at(.105, .128 * y, .080), .003)]], 'head', lambda p, n: SILVER, .0062, 2, .75)
    eye(at(.136, .064 * y, .012), y, .42, 1.12, '4fa8ff')
part(ball(at(.151, 0, -.092), (.012, .030, .012)), mat('mouth', '5a1a1c'), 'jaw')
wood('jaw', limb([(at(.135, .034, -.112), .017), (at(.146, 0, -.116), .019), (at(.135, -.034, -.112), .017)]), .007, 2, .7)
# belt and a shirt tail of cloth, tied on by somebody who was fond of him
take(lathe((0, 0, .245), (0, 0, 1), [(.0, .158), (.004, .166), (.030, .170), (.056, .166), (.060, .158)], 44, .010, 1.05), 'hips', flat(RED), kind(0, around()), mark=lambda p, n: (p.z - .242) / .066 * .115)
def tail(u, v): return (.170 + .012 * math.sin(v * 5), .055 + .012 * v + (u - .5) * (.052 + .014 * v), .262 - .130 * v)
sheet(12, 5, tail, .008, 'hips', lambda u, v, side: RED, lambda u, v, side: .9 * u, lambda u, v, side: 1 - v, 0)
rosette((.158, 0, .345), (1, 0, .12), .042, 'hips')
for s, y in SIDES:
    wood('leg' + s, limb([((.0, .078 * y, .165), (.062, .058, .05)), ((.005, .084 * y, .075), (.052, .050, .05))]) + limb([((.0, .086 * y, .038), (.056, .052, .034)), ((.055, .092 * y, .034), (.056, .050, .032))]), .0085, 3, .6)
    # an arm like a jointed toy: two pieces of oak, a dark ball between them, and a hand that is mostly fingers
    wood('wing' + s, limb([((.0, .158 * y, .356), .052), ((.002, .205 * y, .300), .043), ((.004, .232 * y, .262), .038)]), .0085, 3, .6)
    pale = lambda p, n: mix(ringed(p, n), CREAM, .42 * smooth(.20, .12, p.z))
    take(ball((.005, .240 * y, .244), .040, seg=20), 'palm' + s, flat(BARK), kind(7), mark=lambda p, n: .5)
    wood('palm' + s, limb([((.008, .246 * y, .226), .040), ((.018, .258 * y, .176), .052), ((.026, .262 * y, .146), .046)]), .0085, 3, .6, pale)
    take(lathe((.020, .259 * y, .164), (-.15, -.12 * y, 1), [(-.016, .050), (-.012, .057), (.014, .059), (.018, .052)], 28, .009), 'palm' + s, flat(RED), kind(0, around((.020, .259 * y))), mark=lambda p, n: (p.z - .146) / .040 * .11)
    wood('palm' + s, [((.030, .264 * y, .104), (.052, .040, .046))], .0080, 3, .6, pale)
    for i, x in enumerate((.066, .030, -.006)):
        wood('fing' + s, limb([((x, .266 * y, .084), .0215), ((x + .006 * (1 - i), .270 * y, .052), .0225), ((x + .010 * (1 - i), .266 * y, .024), .0190)]), .0072, 2, .6, pale)
    wood('palm' + s, limb([((.066, .246 * y, .118), .0215), ((.096, .230 * y, .100), .0215), ((.112, .222 * y, .074), .0175)]), .0072, 2, .6, pale)
    rosette((.030, .303 * y, .106), (0, y, .05), .030, 'palm' + s)
take(solid(limb([((-.13, 0, .235), .020), ((-.19, .008, .275), .014), ((-.235, 0, .325), .009)]), .006, 2, .7), 'tail1', lambda p, n: BARK, kind(7), mark=lambda p, n: .5)   # a twig nobody has cut off
for a, l in ((.5, .085), (-.6, .080)): pinion((-.228, 0, .315), (-.55, a, .75), (.3, 1, 0), l, .027, 'tail1', lambda u, v, side: mix(MOSS, LEAF, .3 + .7 * v), .010, 7)
