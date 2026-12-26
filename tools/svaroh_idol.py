"""Kovalyk, the first stage of Svaroh: a stubby ash idol under an upturned iron pot, with a hammer made of a horseshoe nail. Run by build_svaroh.py."""
from god_kit import *

ASH, HEART, BARK, IRON, STEEL, EMBER, FLAME, HIDE, TAN, SOOT = map(lin, ('c79a68', '94643a', '53341f', '3c3a46', '7d7f8e', 'e8501a', 'ffb030', '7a4526', 'a8683a', '2e2220'))
BONES.update({'hips': (None, (0, 0, .16), (0, 0, .30)), 'head': ('hips', (.01, 0, .40), (.03, 0, .60)), 'eyes': ('head', (.14, 0, .56), (.24, 0, .56)), 'jaw': ('head', (.10, 0, .465), (.19, 0, .455)),
              'crest': ('head', (0, 0, .74), (-.02, 0, .90)), 'tail1': ('hips', (-.16, 0, .22), (-.27, 0, .24))})
for s, y in SIDES: BONES.update({'leg' + s: ('hips', (.0, .090 * y, .16), (.01, .097 * y, .04)), 'wing' + s: ('hips', (.0, .200 * y, .350), (.02, .285 * y, .19))})
def ringed(p, n): c = mix(HEART, ASH, smooth(-.5, .6, n.z * .6 + n.x * .6)); return mix(c, SOOT, .55 * smooth(.30, .14, p.z) + .3 * smooth(.02, -.12, p.x))
wood = lambda bone, balls, vox=.0095, sm=3, ratio=.6, col=ringed: take(solid(balls, vox, sm, ratio), bone, col, kind(7), mark=lambda p, n: .5)
wood('hips', limb([((0, 0, .15), (.182, .196, .05)), ((.0, 0, .27), (.176, .192, .06)), ((0, 0, .385), (.150, .166, .045))]))
at = lambda x, y, z: (x, y, .560 + z); hd = limb([((.005, 0, .450), (.142, .152, .045)), ((.0, 0, .56), (.160, .172, .07)), ((-.005, 0, .66), (.150, .160, .055))])
for y in (1, -1): hd += limb([(at(.116, .114 * y, .052), .026), (at(.154, .058 * y, .058), .032), (at(.160, .012 * y, .046), .027)]) + [(at(.120, .084 * y, -.046), (.050, .048, .036))]
hd += limb([(at(.156, 0, .040), .022), (at(.178, 0, .004), .027), (at(.188, 0, -.018), .037)])
def blushed(p, n): return mix(ringed(p, n), EMBER, .42 * smooth(.050, .012, V((p.x - .150, abs(p.y) - .092, p.z - .512)).length))
wood('head', hd, .0085, 3, .6, blushed)
# the pot: upside down, one ear bent, a coal somebody has forgotten on top
pot = lathe((-.012, 0, .640), (-.10, 0, 1), [(-.010, .206), (.0, .200), (.012, .192), (.06, .196), (.12, .186), (.17, .150), (.198, .090), (.204, .004)][::-1], 52, .013, 1.03)
take(pot, 'head', lambda p, n: mix(IRON, STEEL, .25 + .5 * smooth(-.2, .8, n.z + .3 * n.x)), kind(5), mark=lambda p, n: .5)
gilt(tube([(-.012 + .206 * math.cos(a), .212 * math.sin(a), .640 + .020 * math.cos(a)) for a in (i / 44 * math.tau for i in range(45))], .0135, 8), 'head', '6d6f7e')
for y in (1, -1): gilt(tube([(-.03 + .045 * math.cos(a), (.205 + .050 * math.sin(a)) * y, .735) for a in (i / 12 * math.pi for i in range(13))], .012, 7), 'head', '6d6f7e')
for a, z in ((.35, .70), (-.55, .72), (2.4, .71)): gilt(ball((-.02 + .200 * math.cos(a), .206 * math.sin(a), z), .013), 'head', 'c9803a')
part(ball((-.034, .004, .858), (.036, .034, .026)), mat('gem', 'ff9a40'), 'crest')
for i in range(4): a = i / 4 * math.tau + .5; pinion((-.034 + .012 * math.cos(a), .012 * math.sin(a), .866), (.35 * math.cos(a) - .25, .35 * math.sin(a), 1), (-math.sin(a), math.cos(a), 0), .105 - .02 * (i % 2), .020, 'crest', lambda u, v, side: mix(EMBER, FLAME, v), .008, 6)
coal = lambda p, n: mix(SOOT * .8, IRON, smooth(-.6, .7, n.z + .35 * n.x))
for y in (1, -1):
    locks([[(at(.188, .008 * y, -.054), .014), (at(.180, .048 * y, -.060), .026), (at(.150, .096 * y, -.082), .023), (at(.130, .126 * y, -.112), .003)]], 'head', coal, .0062, 2, .75)
    locks([[(at(.184, .016 * y, .056), .012), (at(.172, .062 * y, .076), .023), (at(.130, .116 * y, .066), .018), (at(.116, .142 * y, .034), .003)]], 'head', coal, .0062, 2, .75); eye(at(.140, .068 * y, .004), y, .42, 1.12, 'f08a2a')
beard = []
for i in range(7): a = (i - 3) / 3; l = .13 * (1 - .4 * abs(a)) + (.02 if i % 2 else 0); beard.append([(at(.134 - .04 * abs(a), .112 * a, -.105 + .03 * abs(a)), .028), (at(.172 - .05 * abs(a), .122 * a, -.110 - l * .4), .034), (at(.184 - .05 * abs(a), .110 * a, -.110 - l * .8), .022), (at(.194 - .05 * abs(a), .108 * a, -.12 - l), .003)])
locks(beard, 'jaw', lambda p, n: mix(mix(coal(p, n), EMBER, smooth(.405, .350, p.z)), FLAME, smooth(.350, .300, p.z)), .0085, 2, .55); part(ball(at(.158, 0, -.092), (.012, .028, .011)), mat('mouth', '5a1a1c'), 'jaw')
# an apron cut from somebody's old boot
def apron(u, v): a = (u - .5) * 2; th = a * (.62 + .22 * v); return ((.186 + .024 * v) * math.cos(th) + .006, -(.202 + .024 * v) * math.sin(th), .372 - .275 * v)
sheet(12, 16, apron, .013, 'hips', lambda u, v, side: mix(mix(HIDE, TAN, .5 + .2 * math.sin(u * 9 + v * 4)), SOOT, .8 * smooth(.8, 1, v + .05 * math.sin(u * 19))), lambda u, v, side: 6 + .9 * v, lambda u, v, side: .5 + (u - .5) * .74, 0)
c_ = SOOT * 1.3; take(tube([(.190 * math.cos(a), .206 * math.sin(a), .250) for a in (i / 40 * math.tau for i in range(41))], .013, 7), 'hips', lambda p, n: c_, kind(6, lambda p: .5), mark=lambda p, n: .5); gilt(ball((.204, 0, .250), (.014, .030, .026)), 'hips', 'c9803a')
for s, y in SIDES:
    wood('leg' + s, limb([((.0, .090 * y, .155), (.076, .072, .05)), ((.005, .097 * y, .070), (.066, .064, .05))]) + limb([((.0, .099 * y, .038), (.068, .064, .036)), ((.066, .106 * y, .036), (.070, .066, .036))]), .0085, 3, .6)
    gilt(tube([(.066 + .062 * math.cos(a), .106 * y + .058 * math.sin(a), .030) for a in ((i / 16 - .5) * 4.4 for i in range(17))], .011, 6), 'leg' + s, '8a8c9a')   # shod, like a horse
    wood('wing' + s, limb([((.0, .190 * y, .355), .054), ((.010, .242 * y, .272), .046), ((.030, .274 * y, .210), .043)]) + [((.046, .282 * y, .172), (.060, .054, .054)), ((.092, .262 * y, .190), (.022, .020, .022))], .0085, 3, .6)
    c_ = TAN; take(tube([(.024 + .056 * math.cos(a), .268 * y + .052 * math.sin(a), .222 + .012 * math.sin(a) * y) for a in (i / 22 * math.tau for i in range(23))], .012, 7), 'wing' + s, lambda p, n: c_, kind(6, lambda p: .5), mark=lambda p, n: .5)
    # a hammer no longer than his arm
    wood('wing' + s, limb([((-.02, .290 * y, .160), .015), ((.21, .300 * y, .180), .014)]), .006, 2, .6)
    take(solid(limb([((.215, .300 * y, .120), (.036, .036, .030)), ((.215, .300 * y, .240), (.036, .036, .030))]), .007, 1, .6), 'wing' + s, lambda p, n: mix(mix(IRON, STEEL, .5), EMBER, smooth(.245, .262, p.z) + smooth(.115, .098, p.z)), kind(5))
wood('tail1', limb([((-.15, 0, .205), .024), ((-.225, .010, .215), .017), ((-.270, .004, .255), .008)]), .006, 2, .7)
