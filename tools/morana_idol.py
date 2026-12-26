"""Spliushka, what Morana is when she sleeps at last: a small owl carved from pale aspen, eyes shut, a dry poppy head under one wing. Run by build_morana.py."""
from god_kit import *

ASPEN, HEART, BARK, FROST, HUSK, STRAW, POPPY, SOOT = map(lin, ('d8d2c4', 'a89a8a', '5a5266', 'f6f7ff', '8a7f8e', 'c9b27a', 'c2202e', '2c2838'))
BONES.update({'hips': (None, (0, 0, .16), (0, 0, .30)), 'head': ('hips', (.01, 0, .40), (.03, 0, .60)), 'eyes': ('head', (.14, 0, .56), (.24, 0, .56)), 'jaw': ('head', (.10, 0, .465), (.19, 0, .455)),
              'crest': ('head', (0, 0, .74), (-.02, 0, .90)), 'tail1': ('hips', (-.16, 0, .22), (-.27, 0, .24))})
for s, y in SIDES: BONES.update({'leg' + s: ('hips', (.0, .090 * y, .16), (.01, .097 * y, .04)), 'wing' + s: ('hips', (.0, .200 * y, .350), (.02, .285 * y, .19))})
def ringed(p, n): c = mix(HEART, ASPEN, smooth(-.5, .6, n.z * .6 + n.x * .6)); return mix(c, BARK, .35 * smooth(.42, .5, abs(((p.z * 11 + p.x * 3) % 1) - .5) * 2) * smooth(.1, .5, n.x))
wood = lambda bone, balls, vox=.0095, sm=3, ratio=.6, col=ringed: take(solid(balls, vox, sm, ratio), bone, col, kind(7), mark=lambda p, n: .5)
wood('hips', limb([((0, 0, .15), (.172, .186, .05)), ((.01, 0, .27), (.182, .196, .07)), ((0, 0, .385), (.150, .166, .045))]))
at = lambda x, y, z: (x, y, .560 + z); hd = limb([((.005, 0, .450), (.150, .160, .045)), ((.0, 0, .56), (.166, .178, .08)), ((-.005, 0, .66), (.146, .158, .055))])
for y in (1, -1): hd += [(at(.110, .070 * y, .020), (.060, .072, .070))] + limb([(at(-.01, .115 * y, .135), .034), (at(-.03, .140 * y, .200), .012)])   # the disc of the face, and ears
def faced(p, n): r = math.hypot(abs(p.y) - .070, p.z - .580); return mix(ringed(p, n), FROST, .55 * smooth(.085, .04, r) * smooth(.06, .12, p.x))
wood('head', hd, .0085, 3, .6, faced)
for y in (1, -1):
    eye(at(.150, .068 * y, .020), y, .42, 1.05, 'b9a8ff')
    part(tube([at(.168, (.068 + .040 * math.cos(a)) * y, .020 - .014 * math.sin(a)) for a in (i / 10 * math.pi for i in range(11))], .0042, 5), mat('dark', '2a2440'), 'head')   # lashes of a closed eye
take(solid(limb([(at(.168, 0, -.010), .020), (at(.186, 0, -.034), .013), (at(.184, 0, -.054), .005)]), .005, 2, .7), 'jaw', lambda p, n: mix(STRAW, HUSK, .5), kind(5))
for i in range(5):   # a wreath that has slipped over one ear
    a = (i - 2) * .5 + .3; q = V((-.01 + .150 * math.cos(a), .160 * math.sin(a), .725 - .03 * math.sin(a))); r = .024
    take(solid([(q, (r, r, r * 1.1))], .006, 2, .6), 'crest', lambda p, n: mix(HUSK * .7, mix(HUSK, STRAW, .5), smooth(-.5, .7, n.z)), kind(7), mark=lambda p, n: .5)
    take(lathe(q + V((0, 0, r)), (0, 0, 1), [(-.004, .006), (.0, .016), (.006, r * .9)][::-1], 12, .004), 'crest', flat(HUSK * .5), kind(7), mark=lambda p, n: .5)
feath = lambda u, v, side: mix(mix(ASPEN, FROST, .5), BARK, .5 * smooth(.42, .5, abs(((v * 3) % 1) - .5) * 2))
for row in range(3):   # the breast, carved in rows
    for i in range(5 + row): t = (i - (4 + row) / 2) / 3; pinion((.150 - .03 * abs(t) - .004 * row, .075 * t, .40 - .075 * row), (.25, .12 * t, -1), (0, 1, 0), .105, .040, 'hips', feath, .010, 6)
for s, y in SIDES:
    wood('leg' + s, limb([((.0, .090 * y, .155), (.070, .066, .05)), ((.005, .097 * y, .070), (.060, .058, .05))]) + limb([((.0, .099 * y, .036), (.060, .058, .034)), ((.070, .106 * y, .032), (.062, .060, .032))]), .0085, 3, .6)
    wood('wing' + s, limb([((.0, .186 * y, .360), (.060, .050, .060)), ((.012, .226 * y, .270), (.062, .044, .070)), ((.030, .236 * y, .190), (.050, .036, .050))]), .0085, 3, .6)
    for i in range(5): pinion((.035 - .012 * i, .246 * y, .330 - .030 * i), (-.10, .10 * y, -1), (1, 0, 0), .15 + .012 * i, .040, 'wing' + s, feath, .010, 6)
# what she would not let go of
take(solid(limb([((.150, -.200, .200), .008), ((.200, -.215, .300), .008)]), .005, 2, .5), 'wingR', flat(HUSK * .7), kind(7), mark=lambda p, n: .5)
take(solid([((.210, -.218, .335), (.036, .034, .038))], .006, 2, .6), 'wingR', lambda p, n: mix(HUSK * .7, mix(HUSK, STRAW, .5), smooth(-.5, .7, n.z)), kind(7), mark=lambda p, n: .5)
part(ball((.188, -.211, .286), .010, seg=8), mat('gem', 'd8263a'), 'wingR')
for i in range(5): a = (i - 2) / 2; pinion((-.15, .05 * a, .215), (-1, .35 * a, .05), (0, 1, 0), .13, .040, 'tail1', feath, .010, 6)
