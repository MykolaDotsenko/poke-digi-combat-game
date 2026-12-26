"""Nytochka, the first stage of Mokosha: a wooden spool that has grown a head, a kerchief and opinions. Run by build_mokosha.py."""
from god_kit import *

BIRCH, HEART, BARK, MADDER, WINE, LINEN, WHEAT, STRAW, TEAL, NIGHT, CORAL, SILVER, HAIR, UMBER = map(lin, ('ecc899', 'c08a58', '744a30', 'd0303e', '7a1a2c', 'faf3e6', 'ffd57a', 'c98a2e', '2a8a90', '0e3a48', 'e2453a', 'e8eef8', '7a3a22', '35170f'))
BONES.update({'hips': (None, (0, 0, .16), (0, 0, .30)), 'head': ('hips', (.01, 0, .40), (.03, 0, .60)), 'eyes': ('head', (.14, 0, .565), (.24, 0, .565)), 'jaw': ('head', (.10, 0, .475), (.19, 0, .465)),
              'crest': ('head', (-.02, 0, .745), (-.06, 0, .90)), 'tail1': ('head', (-.15, 0, .52), (-.24, 0, .36))})
for s, y in SIDES: BONES.update({'leg' + s: ('hips', (.0, .075 * y, .16), (.01, .080 * y, .04)), 'wing' + s: ('hips', (.0, .140 * y, .350), (.03, .225 * y, .19))})
def ringed(p, n): c = mix(HEART, BIRCH, smooth(-.5, .6, n.z * .6 + n.x * .6)); return mix(c, BARK, .45 * smooth(-.02, -.12, p.x) * smooth(.2, -.5, n.x))
wood = lambda bone, o, col=ringed: take(o, bone, col, kind(7), mark=lambda p, n: .5)
# ---- the spool: a disc below, a disc above, and thread between them ----
for z, r in ((.150, .168), (.352, .150)): wood('hips', lathe((0, 0, z), (0, 0, 1), [(-.004, .02), (-.004, r - .012), (.006, r), (.032, r), (.042, r - .012), (.042, .02)], 48, .02))
yarn = [(.186 + i * .0128, .128 + .020 * math.sin(math.pi * (i + .5) / 13)) for i in range(13)]
for i, (z, r) in enumerate(yarn):
    c = (MADDER, MADDER, TEAL, WHEAT, WHEAT, MADDER, LINEN, MADDER, WHEAT, WHEAT, TEAL, MADDER, MADDER)[i]
    take(tube([(r * math.cos(a), r * math.sin(a) * 1.04, z + .0064 * a / math.tau) for a in (k / 40 * math.tau for k in range(41))], .0092, 7), 'hips', lambda p, n, c=c: c * (.72 + .28 * smooth(-.6, .5, n.z)), kind(3, lambda p: (p.z * 60) % 1), mark=lambda p, n: .4)
for i in range(8): a = (i - 3.5) * .30; gilt(ball((.166 * math.cos(a), .166 * math.sin(a), .169), (.006, .010, .010), (0, 0, a), 8), 'hips', 'e4574a', 0)
wood('hips', solid(limb([((0, 0, .380), (.060, .060, .03)), ((.008, 0, .450), (.052, .052, .03))]), .0085, 2, .5))
# ---- head: a ball of birch with rosy cheeks ----
at = lambda x, y, z: (x, y, .575 + z)   # the head sits low: it was carved from the same log
def cheeks(p, n): return mix(ringed(p, n), CORAL, .6 * smooth(.048, .016, V((p.x - .138, abs(p.y) - .090, p.z - .528)).length))
hd = [((.0, 0, .585), (.158, .168, .160)), ((.03, 0, .515), (.118, .126, .080))]
for y in (1, -1): hd += limb([(at(.120, .098 * y, .060), .016), (at(.148, .055 * y, .072), .018), (at(.154, .012 * y, .064), .016)]) + [(at(.108, .080 * y, -.042), (.050, .052, .044))]
hd += [(at(.170, 0, .002), (.018, .017, .016))]
take(solid(hd, .0085, 4, .6), 'head', cheeks, kind(7), mark=lambda p, n: .5)
for y in (1, -1):
    eye(at(.138, .063 * y, .004), y, .42, 1.20, '3fb0a0')
    part(tube([at(.158, .030 * y, .042), at(.150, .064 * y, .056), at(.124, .098 * y, .044), at(.108, .118 * y, .030)], [.0018, .0052, .0062, .0012], 6), mat('dark', '1b1016'), 'head')
    locks([[(at(.162, .026 * y, .078), .005), (at(.152, .060 * y, .092), .0085), (at(.122, .098 * y, .084), .006), (at(.108, .114 * y, .070), .0015)]], 'head', lambda p, n: mix(UMBER, HAIR, .5), .0050, 1, .75)
part(tube([(.163 - .012 * (t * 2 - 1) ** 2, .032 * (t * 2 - 1), .490 + .010 * (t * 2 - 1) ** 2) for t in (i / 10 for i in range(11))], [.0035 + .0055 * math.sin(math.pi * i / 10) for i in range(11)], 7), mat('mouth', 'a83040'), 'jaw')
dark = lambda p, n: mix(UMBER, HAIR, smooth(-.7, .6, n.z + .4 * n.x))
locks([[(at(.118, .006 * y, .132), .013), (at(.140, .046 * y, .112), .022), (at(.118, .096 * y, .080), .021), (at(.074, .132 * y, .040), .013), (at(.052, .142 * y, .012), .002)] for y in (1, -1)], 'head', dark, .0066, 2, .6)
# ---- kerchief: tied behind, two ends that cannot agree ----
def shawl(p, n): return mix(WINE, MADDER, smooth(-.7, .4, n.z + .2 * n.x))
def hood(u, v):
    a = (u - .5) * 2 * 3.10; e = .16 + 1.62 * v   # from the crown down to the edge
    k = .5 + .5 * math.cos(a); e *= 1 - .34 * k ** 1.5
    return (-.012 + .186 * math.sin(e) * math.cos(a) + .012 * (1 - v), .192 * math.sin(e) * math.sin(a), .588 + .182 * math.cos(e))
sheet(16, 60, hood, .013, 'head', lambda u, v, side: mix(WINE, MADDER, .35 if side < 0 else 1), lambda u, v, side: .9 * u, lambda u, v, side: (1 - v) * .52, 0)
take(solid([((-.012, 0, .660), (.120, .124, .118))], .010, 2, .5), 'head', shawl, kind(0), mark=lambda p, n: 1)
take(solid([((-.176, 0, .565), (.036, .046, .036))], .007, 2, .7), 'head', shawl, kind(0), mark=lambda p, n: 1)
for y in (1, -1):
    def end(u, v, y=y): w = .020 + .038 * v; return (-.180 - .095 * v + .010 * math.sin(v * 5 + y), y * (.026 + .070 * v) + (u - .5) * 2 * w, .560 - .165 * v + .02 * math.sin(v * 3 + y))
    sheet(12, 6, end, .009, ['head', 'tail1'], lambda u, v, side: MADDER, lambda u, v, side: .9 * u, lambda u, v, side: (1 - v) * .5, 0)
# the loose end of her thread stands up like a question
curl = [(-.012, 0, .768), (-.020, .004, .812), (-.044, .010, .850), (-.084, .010, .866), (-.112, .004, .842), (-.104, 0, .812), (-.080, 0, .812)]
fine = [V(curl[0])]
for a, b in zip(curl, curl[1:]): fine += [V(a).lerp(V(b), k / 4) for k in range(1, 5)]
for _ in range(2): fine = [fine[0]] + [(fine[i - 1] + fine[i] * 2 + fine[i + 1]) / 4 for i in range(1, len(fine) - 1)] + [fine[-1]]
take(tube(fine, .0095, 8), 'crest', flat(WHEAT), kind(3, lambda p: (p.z * 40) % 1), mark=lambda p, n: .4); part(ball((-.078, 0, .812), .014), mat('gem', 'ffdf9a'), 'crest')
# ---- limbs, red boots, a bracelet of thread ----
for s, y in SIDES:
    wood('leg' + s, solid(limb([((.0, .073 * y, .160), (.046, .043, .04)), ((.005, .080 * y, .075), (.040, .038, .05))]), .0085, 3, .6))
    take(solid(limb([((.0, .082 * y, .038), (.048, .044, .035)), ((.050, .088 * y, .032), (.050, .044, .030)), ((.090, .090 * y, .038), (.020, .020, .018))]), .0085, 3, .6), 'leg' + s, lambda p, n: mix(WINE, MADDER, smooth(-.5, .6, n.z + n.x * .5)), kind(7), mark=lambda p, n: .5)
    take(solid(limb([((.0, .138 * y, .352), .046), ((.010, .184 * y, .276), .046), ((.024, .210 * y, .226), .034)]), .0085, 3, .6), 'wing' + s, lambda p, n: LINEN * (.84 + .16 * smooth(-.6, .4, n.z)), kind(0, lambda p: (abs(p.x) * 6) % 1), mark=lambda p, n: .11 * (p.z - .250) / .05)
    wood('wing' + s, solid([((.040, .224 * y, .180), (.042, .040, .040)), ((.072, .208 * y, .196), (.017, .015, .017))], .0085, 3, .6))
    gilt(tube([(.028 + .036 * math.cos(a), .216 * y + .034 * math.sin(a), .214 + .012 * math.sin(a) * y) for a in (i / 22 * math.tau for i in range(23))], .0085, 7), 'wing' + s, 'd0303e', 3)
# beads: three berries are quite enough
for i in range(9): a = (i - 4) * .27; r = .0135 if i % 2 == 0 else .0105; take(ball((.006 + .140 * math.cos(a), .140 * math.sin(a), .418 - .016 * math.cos(a)), r, seg=10), 'hips', flat(CORAL if i % 2 == 0 else SILVER), kind(1 if i % 2 == 0 else 5))
