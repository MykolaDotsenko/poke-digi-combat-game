"""Builds Veles, the god of herds, roots and riddles, as rigged GLBs.  Needs: pip install bpy

Usage: python tools/build_veles.py -- veles|veles3|moshko|veles-bear
What is known of him is little: the chronicle calls him the god of cattle, the last sheaf of a field was tied for his beard. The rest is our own drawing.
"""
import os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from god_kit import *

NAME = sys.argv[sys.argv.index('--') + 1]; NANO = NAME.endswith('3')
begin(); random.seed(7)
if NAME in ('moshko', 'veles-bear'):
    import runpy; runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), {'moshko': 'veles_idol.py', 'veles-bear': 'veles_bear.py'}[NAME])); finish(NAME); sys.exit()
T = .97; frame(1.26, T)
SKIN, WARM, BEARD, ASH, MOSS, AMBER, FOREST, PINE, FLAX = map(lin, ('d8976f', 'b8604a', 'cdc8ba', '6c675c', '7f9a3c', 'f0a53a', '47592f', '1d2a1b', 'd8c391'))
PELT, UMBER, TAWNY, HIDE, BARK, OAK, BONE, CLAW = map(lin, ('5f3a22', '2b190e', '9a6a3c', '6b3f22', '4c3420', '8f6238', 'eadfbe', '2a2028'))
COPPER, RUST, PATINA, IRON, NIGHT = map(lin, ('d98a52', '8a4522', '4fae93', '4b4038', '231d1c'))
H = (.052, 0, 1.985 * T - .004); HEADS, TORSO = ['head', 'jaw'], ['hips', 'spine', 'chest']; r_ = lambda k: (random.random() - .5) * 2 * k

# ---- skeleton of what hangs loose ----
BONES |= {'beard1': ('head', (.135, 0, 1.800), (.205, 0, 1.655)), 'beard2': ('beard1', (.205, 0, 1.655), (.245, 0, 1.49)), 'beard3': ('beard2', (.245, 0, 1.49), (.255, 0, 1.28)), 'crest': ('head', (.03, 0, 2.15), (-.02, 0, 2.26)),
          'hair1': ('head', (-.09, 0, 1.92), (-.15, 0, 1.76)), 'hair2': ('hair1', (-.15, 0, 1.76), (-.20, 0, 1.58)),
          'cloth1': ('chest', (-.19, 0, 1.68), (-.27, 0, 1.30)), 'cloth2': ('cloth1', (-.27, 0, 1.30), (-.33, 0, .90)), 'cloth3': ('cloth2', (-.33, 0, .90), (-.40, 0, .45)),
          'sash1': ('hips', (.225, -.13, 1.07), (.26, -.14, .90)), 'sash2': ('sash1', (.26, -.14, .90), (.27, -.145, .74))}
for s, y in SIDES:
    BONES |= {'wisp' + s: ('chest', (.165, .20 * y, 1.60), (.235, .165 * y, 1.36)), 'wake' + s: ('chest', (-.10, .22 * y, 1.70), (-.22, .32 * y, 1.86)), 'staff' + s: ('hand' + s, (.05, .56 * y, .95), (.25, .56 * y, .95))}
GIRTH.update({'cloth1': .16, 'cloth2': .16, 'cloth3': .16, 'beard1': .06, 'beard2': .06, 'beard3': .05})

def scute(q, way, across, long, wide, bone, colour, up=.02, rows=7):
    """A tongue of beaten copper: like `pinion`, but plain metal."""
    q, d, e = V(q), V(way).normalized(), V(across); e = (e - d * e.dot(d)).normalized(); o = d.cross(e)
    def at(u, v): w = wide * (.86 + .3 * v) * (1 if v < .55 else max(.03, 1 - ((v - .55) / .45) ** 1.7)); return tuple(q + d * long * v + e * (u - .5) * 2 * w + o * up * math.sin(math.pi * u))
    sheet(rows, 4, at, .011, bone, colour, lambda u, v, side: 5.45, lambda u, v, side: .5, 0)

# ---- face: older than anybody, and amused by it ----
head, at = face(H, ratio=.36)
def complexion(p, n):
    x, y, z = p.x - H[0], abs(p.y), p.z - H[2]; c = mix(SKIN * .78, SKIN, smooth(-.7, .5, n.z + .5 * n.x))
    c = mix(c, WARM, .6 * smooth(.055, .015, V((x - .104, y - .070, z + .046)).length) + .7 * smooth(.036, .010, V((x - .176, y, z + .032)).length))
    for k in range(3): c = mix(c, SKIN * .55, .5 * smooth(.0045, .001, abs(z + .010 + (y - .098) * (k - 1) * .75)) * smooth(.088, .096, y) * smooth(.125, .112, y) * smooth(.03, .05, x))   # he has laughed a lot: lines at the corners
    return mix(c, SKIN * .60, .55 * smooth(.046, .02, V((x - .108, y - .050, z - .002)).length))
take(head, HEADS, complexion, kind(1), 6)
take(solid([((.166 + H[0], 0, H[2] - .030), (.030, .030, .026)), ((.158 + H[0], .021, H[2] - .042), (.020, .016, .015)), ((.158 + H[0], -.021, H[2] - .042), (.020, .016, .015))], .0055, 3, .6), 'head', lambda p, n: mix(WARM * .85, SKIN, smooth(-.3, .8, n.z)), kind(1))   # a nose like a potato
take(solid(limb([((-.01, 0, 1.65), (.11, .125, .06)), ((.0, 0, 1.745), (.088, .088, .05)), ((.02, 0, 1.84), (.086, .084, .05))]), .011, 4, .5), ['chest', 'head'], lambda p, n: SKIN * .74, kind(1))
for y in (1, -1): eye(at(.1035, .0500 * y, -.002), y, .40, .98, '7fcf3a' if not NANO else 'ffc25a')
part(ball(at(.1290, 0, -.0905), (.010, .024, .0065)), mat('mouth', '6e1f2a'), 'jaw')
grey = lambda p, n: mix(ASH, BEARD, smooth(-.75, .55, n.z + .45 * n.x))
def aged(p, n): return mix(grey(p, n), MOSS, .85 * smooth(1.50, 1.32, p.z))   # the end of the beard has been green for a long time
for y in (1, -1):   # brows that need combing
    locks([[(at(.151, .014 * y, .038), .009), (at(.146, .042 * y, .058), .0165), (at(.122, .080 * y, .068), .0155), (at(.092, .118 * y, .048), .003)], [(at(.146, .034 * y, .060), .010), (at(.128, .072 * y, .082), .011), (at(.104, .108 * y, .084), .002)]], 'head', grey, .0048, 1, .7)
for y in (1, -1):   # moustache flows into the beard
    locks([[(at(.166, .006 * y, -.062), .0125), (at(.160, .034 * y, -.076), .0225), (at(.136, .070 * y, -.112), .0235), (at(.120, .098 * y, -.172), .018), (at(.128, .112 * y, -.232), .010), (at(.146, .118 * y, -.272), .002)]], ['head', 'beard1'], grey, .0056, 2, .75, 6)
rope = []
for i in range(9):   # nine locks, the middle ones to the belt
    a = (i - 4) / 4; k = 1 - abs(a) ** 1.5; l = .16 + .40 * k + (.05 if i % 2 else 0)
    x0, y0, z0 = at(.100 - .070 * abs(a) ** 1.8, .112 * math.sin(a * 1.35), -.118 + .075 * abs(a) ** 1.6)
    rope.append([((x0, y0, z0), .026), ((x0 + .040 + .02 * k, y0 * 1.12, z0 - .26 * l), .039), ((.205 + .022 * k, y0 * (1.18 - .15 * k), z0 - .52 * l), .040), ((.232 + .022 * k, y0 * (1.05 - .4 * k), z0 - .78 * l), .030), ((.246 + .018 * k, y0 * (.95 - .55 * k), z0 - l), .016), ((.262, y0 * .7, z0 - l - .045), .003)])
locks(rope, ['jaw', 'beard1', 'beard2', 'beard3'], aged, .0105, 2, .5, 5)
gilt(tube([(.243 + .036 * math.cos(b), .040 * math.sin(b), 1.372) for b in (i / 22 * math.tau for i in range(23))], .012, 8), 'beard2', 'd98a3a'); part(ball((.286, 0, 1.372), .0135), mat('gem', 'c8f07a'), 'beard2')   # the beard is bound with a ring, as the last sheaf is
hair = []
for y in (1, -1):
    for i, (yy, l) in enumerate(((.128, .30), (.150, .36), (.140, .42))): hair.append([(at(.030 - .05 * i, yy * y, .035), .022), (at(.000 - .055 * i, (yy + .014) * y, -.07), .031), (at(-.020 - .055 * i, (yy + .022) * y, -.17), .032), (at(-.010 - .05 * i, (yy + .040) * y, -.17 - l * .4), .020), (at(.010 - .05 * i, (yy + .052) * y, -.17 - l * .56), .003)])
locks(hair, ['head', 'hair1'], grey, .0095, 2, .5, 5)

# ---- pelt: the bear lies on his head and shoulders with its eyes shut ----
def pelt(p, n): return mix(mix(UMBER, PELT, smooth(-.6, .5, n.z + .3 * n.x)), TAWNY, .35 * smooth(.3, 1, n.z))
def coat(v, i): return mix(mix(UMBER, PELT, .35 + .3 * ((i * .37) % 1)), TAWNY, (.10 + .55 * ((i * .71) % 1) ** 2) * v ** 1.5)
CAPE = ['cloth1', 'cloth2', 'cloth3']
if not NANO:
    skull = [(at(-.045, 0, .135), (.190, .178, .135)), (at(-.110, 0, .02), (.135, .180, .20)), (at(-.135, 0, -.16), (.115, .190, .13))]
    skull += limb([(at(.055, 0, .200), (.105, .100, .070)), (at(.150, 0, .190), (.075, .070, .055)), (at(.245, 0, .176), (.055, .052, .038)), (at(.280, 0, .170), (.034, .044, .030))])
    for y in (1, -1): skull += [(at(.090, .066 * y, .232), (.055, .036, .032)), (at(-.050, .132 * y, .262), (.034, .055, .058)), (at(-.035, .148 * y, .285), (.026, .040, .042))]
    take(solid(skull, .0105, 4, .5), ['head', 'hair1'], lambda p, n: mix(pelt(p, n), TAWNY, .7 * smooth(at(.13, 0, 0)[0], at(.26, 0, 0)[0], p.x)), kind(9, lambda p: (p.y * 3 + p.x * 2) % 1), mark=lambda p, n: .35)
    part(ball(at(.312, 0, .186), (.022, .032, .021)), mat('dark', '1b1420'), 'head')
    for y in (1, -1):
        part(tube([at(.128 + .010 * math.sin(math.pi * t), (.082 - .032 * t) * y, .226 - .012 * math.sin(math.pi * t)) for t in (i / 8 for i in range(9))], .0055, 6), mat('dark', '1b1420'), 'head')   # shut eyes
        part(ball(at(-.028, .150 * y, .282), (.014, .028, .030)), mat('mouth', '9a5a44'), 'head')
        for x, l in ((.262, .050), (.222, .030), (.188, .026)): take(solid(limb([(at(x, (.040 + .2 * (.262 - x)) * y, .152), .0105), (at(x + .004, (.041 + .2 * (.262 - x)) * y, .152 - l * .6), .0075), (at(x + .001, (.040 + .2 * (.262 - x)) * y, .152 - l), .002)]), .0045, 1, .7), 'head', lambda p, n: BONE, kind(7), mark=lambda p, n: .5)
    fur = []
    for i in range(64):   # the rim around his face, then the nape
        a = (i / 63 - .5) * math.tau * .80; y, z = math.sin(a), math.cos(a); fur.append((at(.035 - .05 * (1 - z), .150 * y, .095 + .115 * z), (-.35, .8 * y, .45 * z - .25), .085 + r_(.02), .0115, .25))
    for i in range(170): a = r_(2.4); h = random.random(); fur.append((at(-.10 - .10 * math.cos(a), .172 * math.sin(a), .16 - .40 * h), (-.75 * math.cos(a), .75 * math.sin(a), -.85), .125 + r_(.03), .0135, .15))
    for i in range(60): y = r_(.13); fur.append((at(-.02 - .10 * random.random(), y, .262 - abs(y) * .35), (-1, y * 2, .28), .080 + r_(.02), .0115, .3))
    tufts(fur, ['head', 'hair1'], coat)

def cloak(u, v):
    a = (u - .5) * 2; k = v ** .8; w = .36 + .20 * k; fold = math.sin(a * 6 + .6) * (.004 + .024 * k)
    x = -.190 - .19 * k - .05 * k * k + (.175 - .02 * k) * abs(a) ** 2.4 * (1 - .30 * k) - fold; return (x, a * w * (1 - .05 * k), 1.735 - .075 * abs(a) ** 2 - (1.17 - .10 * abs(a)) * v)
if NANO:   # living copper in the shape of a hide: long shaggy plates, green in the hollows
    for r in range(6):
        m = 9 - r % 2
        for i in range(m):
            u0 = (i + .5) / m; v0 = .01 + r * .150; a0 = V(cloak(u0, v0)); a1 = V(cloak(u0, min(1, v0 + .29 + .03 * (i % 2)))); d = a1 - a0; out = d.cross(V((0, 1, 0))).normalized(); out = out if out.x < 0 else -out
            def shag(u, v, a0=a0, d=d, out=out, r=r): w = (.062 + .004 * r) * (1 - .1 * v) * (1 if v < .5 else max(.03, 1 - ((v - .5) / .5) ** 1.5)); return tuple(a0 + d * v + V((0, (u - .5) * 2 * w, 0)) + out * (.012 + .022 * math.sin(math.pi * u) + .035 * v * v))
            sheet(8, 4, shag, .010, ['chest'] + CAPE if r == 0 else CAPE, lambda u, v, side, r=r, i=i: mix(mix(RUST, PATINA, .75 * smooth(.55, .0, v)), COPPER, .15 + .85 * v ** 1.4), lambda u, v, side: 5.45, lambda u, v, side: .5, 1)
else:
    sheet(26, 34, cloak, .022, ['chest'] + CAPE, lambda u, v, side: mix(UMBER, PELT, .2 if side < 0 else .7), lambda u, v, side: 9 + .9 * ((u * 7) % 1) * .99, lambda u, v, side: .3, 4, 3)
    fur = []
    for r in range(21):
        for i in range(29):
            u, v = (i + .5 * (r % 2) + r_(.45)) / 28.5, r / 20.4 + r_(.022)
            if not 0 <= u <= 1: continue
            p = V(cloak(u, max(0, v))); q = V(cloak(u, max(0, v) + .05)); d = (q - p).normalized(); a = (u - .5) * 2; out = V((-1 + .9 * abs(a) ** 2, .9 * a, 0)).normalized(); fur.append((p + out * .008, d + out * (.30 + r_(.14)) + V((0, r_(.30), 0)), .175 + r_(.05), .0165 + r_(.004), .02))
    for y in (1, -1):   # its side edges come round to the front
        for i in range(44): v = i / 43; p = V(cloak(.5 + .5 * y, v)); fur.append((p, (.42 + r_(.2), .35 * y, -.9), .135 + r_(.03), .0165, .0))
    tufts(fur, ['chest'] + CAPE, coat)

# ---- trunk: broad, with a belly he is proud of ----
trunk = limb([((.008, 0, 1.03), (.190, .228, .09)), ((.034, 0, 1.15), (.206, .232, .10)), ((.030, 0, 1.31), (.206, .246, .10)), ((.014, 0, 1.47), (.202, .290, .11)), ((-.005, 0, 1.60), (.160, .265, .075))])[::2]
for y in (1, -1): trunk += [((.070, .12 * y, 1.50), (.110, .135, .085)), ((-.01, .325 * y, 1.605), (.118, .110, .102)), ((-.03, .16 * y, 1.665), (.095, .14, .060))]
deg = around()
if NANO: take(solid(trunk, .0135, 7, .42), TORSO + ['armL', 'armR'], lambda p, n: mix(NIGHT, mix(IRON, RUST, .5), .35 + .5 * smooth(-.3, .8, n.x + n.z * .5)), kind(2, deg), 5, lambda p, n: (p.z - 1.10) / .62, 3)
else: take(solid(trunk, .0135, 7, .42), TORSO + ['armL', 'armR'], lambda p, n: mix(PINE, FOREST, .25 + .75 * smooth(-.6, .7, n.z * .6 + n.x * .5)), kind(0, deg), 5, lambda p, n: 1, 3)
for s, y in SIDES:   # mantle over the shoulders
    c = V((-.02, .335 * y, 1.640))
    if NANO:
        for i in range(6): t = i / 5; scute(c + V((.085 - .19 * t, .02 * y, .075)), (.30 - .75 * t, .95 * y, -.55), (1, .1 * y, 0), .235, .046, 'arm' + s, lambda u, v, side: mix(mix(RUST, PATINA, .7 * smooth(.5, 0, v)), COPPER, .2 + .8 * v), .022)
        for i in range(5): t = i / 4; scute(c + V((.075 - .16 * t, -.045 * y, .098)), (.25 - .6 * t, .95 * y, .02), (1, .1 * y, 0), .175, .042, 'arm' + s, lambda u, v, side: mix(COPPER, AMBER, v * .6), .020)
    else:
        take(solid([(c + V((0, -.02 * y, .015)), (.150, .135, .092)), (c + V((-.03, -.14 * y, .055)), (.130, .120, .062)), (c + V((.045, -.15 * y, .010)), (.095, .090, .075))], .0125, 4, .5), ['chest', 'arm' + s], pelt, kind(9, lambda p: (p.y * 5) % 1), 5, lambda p, n: .35, 2)
        fur = []
        for i in range(190): a, b = r_(math.pi), .20 + random.random() * 1.15; o = V((math.cos(a) * math.sin(b), math.sin(a) * math.sin(b), math.cos(b))); fur.append((c + V((0, -.03 * y, .015)) + V((o.x * .140, o.y * .125, o.z * .088)), o * .75 + V((0, .15 * y, -.75)), .125 + r_(.03), .0155, .1))
        tufts(fur, ['chest', 'arm' + s], coat)
        # a paw of the pelt over each side of his chest
        line = [((.085, .235 * y, 1.640), (.055, .062, .05)), ((.165, .215 * y, 1.555), (.030, .058, .05)), ((.222, .190 * y, 1.450), (.026, .052, .05)), ((.248, .172 * y, 1.355), (.030, .056, .045))]
        take(solid(limb(line), .0095, 3, .55), ['chest', 'wisp' + s], pelt, kind(9, lambda p: (p.y * 6) % 1), 5, lambda p, n: .35)
        for i in range(4): yy = (.172 + (i - 1.5) * .026) * y; take(solid(limb([((.252, yy, 1.335), .015), ((.268, yy, 1.306), .0105), ((.264, yy * .99, 1.268), .002)]), .0048, 1, .7), 'wisp' + s, lambda p, n: mix(CLAW, BONE, .55 * smooth(1.34, 1.27, p.z)), kind(7), mark=lambda p, n: .5)
        tufts([(V(line[1 + j % 2][0]).lerp(V(line[2 + j % 2][0]), random.random()) + V((.018, r_(.040), 0)), (.32, r_(.3), -1), .080 + r_(.02), .0115, 0) for j in range(60)], ['chest', 'wisp' + s], coat)

# ---- long shirt, belt with everything on it ----
def skirt(u, v):
    a = (u - .5) * math.tau * .985; k = v ** .9; fold = .014 * math.sin(a * 8) * k + .008 * math.sin(a * 5 + 1) * k
    rx, ry = .218 + .080 * k + fold, .240 + .088 * k + fold; return (math.cos(a) * rx + .018, -math.sin(a) * ry, 1.09 - .56 * v - .02 * math.cos(a) * k)
if NANO:
    take(lathe((.008, 0, 0), (0, 0, 1), [(1.09, .222), (1.04, .236), (.96, .250)], 48, .014, 1.10), 'hips', lambda p, n: RUST, kind(2, deg))
    for i in range(10):
        a = (i + .5) / 10 * math.tau; d = V((math.cos(a) * .230, math.sin(a) * .250, 0)); u = d.normalized(); q = V((-u.y, u.x, 0)); top = V((0, 0, 1.02)) + d; low = V((0, 0, .60 + .05 * (i % 2))) + d * 1.42
        def plate(u_, v_, top=top, low=low, q=q, u=u): w = (.084 + .02 * v_) * (1 if v_ < .72 else 1 - ((v_ - .72) / .28) ** 1.6 * .96); return tuple(top.lerp(low, v_) + q * (u_ - .5) * 2 * w + u * .03 * math.sin(math.pi * u_))
        sheet(10, 6, plate, .013, ['hips', 'leg' + ('L' if u.y > 0 else 'R')], lambda u_, v_, side: mix(mix(RUST, PATINA, .6 * (1 - v_)), COPPER, .3 + .7 * v_), lambda u_, v_, side: 5.45, lambda u_, v_, side: .5)
else: sheet(16, 72, skirt, .010, ['hips', 'legL', 'legR'], lambda u, v, side: mix(PINE, FOREST, .2 if side < 0 else .9), lambda u, v, side: 0 + .9 * min(.999, abs(u - .5) * 2), lambda u, v, side: 1 - v, 6, 4)
take(lathe((.022, 0, 0), (0, 0, 1), [(1.035, .222), (1.04, .233), (1.085, .237), (1.13, .233), (1.135, .222)], 60, .013, 1.06), 'hips', flat(HIDE if not NANO else COPPER), kind(6 if not NANO else 5, deg), mark=lambda p, n: (p.z - 1.035) / .10)
B_ = V((.262, 0, 1.085)); gilt(ball(B_, (.022, .066, .058), (0, 0, 0), 24), 'hips', 'c8843c'); part(ball(B_ + V((.016, 0, -.010)), (.013, .032, .025)), mat('gem', 'c8f07a'), 'hips')   # the print of a paw
for yy, zz in ((-.036, .018), (-.013, .032), (.013, .032), (.036, .018)): part(ball(B_ + V((.017, yy, zz)), (.010, .0095, .0125)), mat('gem', 'c8f07a'), 'hips')
if not NANO:
    take(solid(limb([((.218, .155, 1.03), (.040, .045, .04)), ((.238, .167, .965), (.052, .062, .055))]), .009, 3, .5), 'hips', lambda p, n: mix(HIDE * .7, HIDE, smooth(-.5, .7, n.z + n.x)), kind(6, around()), mark=lambda p, n: .5); part(tube([(.237 + .042 * math.cos(b), .163 + .046 * math.sin(b), 1.005) for b in (i / 18 * math.tau for i in range(19))], .006, 6), mat('cloth', 'c87a2a'), 'hips')   # a pouch with riddles
    for dz, yy, l in ((0, -.120, .20), (.0, -.150, .26), (.0, -.180, .18)):   # things on thongs: a key, a claw, an acorn of amber
        part(tube([(.231, yy, 1.05), (.262, yy, .97), (.269, yy, 1.05 - l)], .0045, 5), mat('dark', '3a2418'), lambda p: [('sash1', smooth(.80, .95, p.z)), ('sash2', 1 - smooth(.80, .95, p.z))])
    gilt(tube([(.271, -.150 + .022 * math.cos(b), .770 + .022 * math.sin(b)) for b in (i / 16 * math.tau for i in range(17))], .006, 6), 'sash2'); gilt(tube([(.271, -.150, .75), (.273, -.150, .665)], .006, 6), 'sash2'); gilt(tube([(.273, -.150, .672), (.273, -.122, .672)], .006, 6), 'sash2'); gilt(tube([(.273, -.150, .694), (.273, -.128, .694)], .0055, 6), 'sash2')
    take(solid(limb([((.269, -.120, .855), .013), ((.276, -.118, .82), .010), ((.269, -.114, .785), .002)]), .0045, 1, .7), 'sash2', lambda p, n: BONE, kind(7), mark=lambda p, n: .5); part(ball((.270, -.180, .855), (.017, .017, .023)), mat('gem', 'ffb648'), 'sash2')
    for i in range(17):   # amber beads across the chest, under the beard
        a = (i / 16 - .5) * 2.5; part(ball((.085 + .148 * math.cos(a) - .02 * abs(a), .205 * math.sin(a), 1.560 - .105 * math.cos(a) ** 2 * 1.0), .0165 if i % 2 else .021, seg=12), mat('gem' if i % 4 == 0 else 'cloth', 'ffb648' if i % 4 == 0 else 'c8662a'), 'chest')

# ---- arms ----
for s, y in SIDES:
    A, B, C = (V(BONES[b + s][1]) for b in ('arm', 'fore', 'hand')); ax = (C - B).normalized(); up = (B - A).normalized()
    turn = lambda p, B=B, ax=ax, y=y: abs(math.atan2((p - B).dot(ax.cross(V((1, 0, 0))).normalized()), (p - B).dot((V((1, 0, 0)) - ax * ax.x).normalized()))) / math.pi
    deep = lambda p, n, B=B, ax=ax, L=(C - B).length: (p - B).dot(ax) / L
    if NANO: take(solid(limb([(A + V((0, .0, .01)), .108), (A.lerp(B, .45), (.098, .094, .09)), (B, .078), (B.lerp(C, .3), (.086, .080, .08)), (C, .054)]), .0115, 6, .55), ['chest', 'arm' + s, 'fore' + s], lambda p, n: mix(NIGHT, IRON, .3 + .6 * smooth(-.4, .8, n.z + n.x * .5)), kind(2, turn), 6, deep, 2)
    else: take(solid(limb([(A + V((0, .0, .012)), .122), (A.lerp(B, .5), (.122, .115, .10)), (B + V((-.005, 0, 0)), (.110, .105, .09)), (B.lerp(C, .24), (.120, .114, .09)), (B.lerp(C, .42), (.092, .088, .06))]), .0135, 5, .38), ['chest', 'arm' + s, 'fore' + s], lambda p, n: mix(PINE, FOREST, .2 + .8 * smooth(-.6, .5, n.z + n.x * .4)), kind(0, turn), 6, lambda p, n, A=A, up=up: .11 * ((p - A).dot(up) - .185) / .075, 2)
    br = lathe(C, B - C, [(-.005, .056), (.0, .064), (.06, .071), (.13, .081), (.175, .092), (.19, .092)], 34, .012, .96); take(br, 'fore' + s, flat(HIDE if not NANO else COPPER), kind(6 if not NANO else 2, turn), mark=lambda p, n, C=C, B=B: (p - C).dot((B - C).normalized()) / .19)
    e1 = (V((1, 0, 0)) - ax * ax.x).normalized(); e2 = ax.cross(V((1, 0, 0))).normalized(); w_ = (B - C).normalized()
    if NANO:
        for h, r in ((.0, .0675), (.187, .095)): gilt(tube([C + w_ * h + e1 * math.cos(a) * r + e2 * math.sin(a) * r * .97 for a in (i / 28 * math.tau for i in range(29))], .009, 7), 'fore' + s, 'd98a3a')
        for i in range(4): scute(C.lerp(B, .18 + .2 * i) + V((-.045, .040 * y, 0)), V((-.75, .35 * y, 0)) + w_ * .8, (0, 1, 0), .19 - .015 * i, .034, 'fore' + s, lambda u, v, side: mix(mix(RUST, PATINA, .6 * (1 - v)), COPPER, v), .018)
    else:
        part(tube([C + w_ * (.018 + .150 * i / 60) + e1 * math.cos(i * .62) * (.0665 + .019 * i / 60) + e2 * math.sin(i * .62) * (.0645 + .019 * i / 60) for i in range(61)], .0045, 5), mat('cloth', 'c87a2a'), 'fore' + s)   # laced
        tufts([(C + w_ * .185 + (e1 * math.cos(a) + e2 * math.sin(a)) * .084, (e1 * math.cos(a) + e2 * math.sin(a)) * .6 + w_ * .35 - ax * .0, .062 + r_(.015), .0125, .3) for a in (i / 40 * math.tau for i in range(40))], 'fore' + s, coat)
    fist(s, y, (lambda p, n: mix(RUST, COPPER, .5 + .5 * smooth(-.3, .7, n.x))) if NANO else (lambda p, n: mix(SKIN * .70, SKIN, smooth(-.7, .5, n.x * .7 + n.z * .3 + n.y * y * .5))), 1.20, kind(2) if NANO else None)

# ---- legs: wide breeches, windings, shoes of bark ----
for s, y in SIDES:
    legs = limb([((0, .10 * y, .99), (.125, .108, .10)), ((.02, .148 * y, .76), (.122, .110, .10)), ((.035, .172 * y, .545), (.118, .112, .10)), ((.018, .175 * y, .43), (.094, .090, .06)), ((.005, .177 * y, .36), (.072, .068, .05))])
    turnY = around((-.01, .180 * y))
    if NANO: take(solid(legs, .0125, 6, .4), ['hips', 'leg' + s, 'shin' + s], lambda p, n: mix(NIGHT, IRON, .3 + .6 * smooth(-.4, .8, n.x)), kind(2, around((0, .165 * y))), 6, lambda p, n: p.z, 2)
    else: take(solid(legs, .0125, 6, .4), ['hips', 'leg' + s, 'shin' + s], lambda p, n: mix(BARK * .6, HIDE, .25 + .65 * smooth(-.7, .6, n.x + n.z * .4)), kind(0, around((0, .165 * y))), 6, lambda p, n: 1, 2)
    calf = limb([((.010, .174 * y, .40), (.086, .082, .03)), ((-.008, .180 * y, .26), (.076, .072, .06)), ((-.018, .184 * y, .13), (.066, .062, .05)), ((-.012, .185 * y, .07), (.078, .064, .06))])
    shoe = limb([((-.02, .186 * y, .055), (.080, .066, .050)), ((.09, .195 * y, .048), (.084, .073, .044)), ((.175, .203 * y, .045), (.066, .066, .040))])
    if NANO: take(solid(calf + shoe, .0105, 5, .42), ['shin' + s, 'foot' + s], lambda p, n: mix(RUST, COPPER, .3 + .6 * smooth(-.5, .7, n.x + n.z)), kind(2, turnY), 6, lambda p, n: p.z / .42, 2)
    else:
        take(solid(calf, .0105, 4, .42), ['shin' + s, 'foot' + s], lambda p, n: mix(FLAX * .62, FLAX, smooth(-.7, .6, n.x + n.z * .5)), kind(0, turnY), 6, lambda p, n: 1, 2)
        take(solid(shoe, .0100, 4, .42), 'foot' + s, lambda p, n: mix(BARK, OAK, smooth(-.5, .8, n.z + n.x * .3)), kind(7), mark=lambda p, n: .5)
        for sg in (1, -1): part(tube([(-.010 + (.078 + .013 * t) * math.cos(sg * t * 9 + .4), .181 * y + (.074 + .013 * t) * math.sin(sg * t * 9 + .4), .115 + .27 * t) for t in (i / 44 for i in range(45))], .0055, 5), mat('dark', '3a2418'), 'shin' + s)
        tufts([(((.010 + .084 * math.cos(a)), .174 * y + .080 * math.sin(a), .405), (math.cos(a) * .8, math.sin(a) * .8, .15), .064 + r_(.015), .0125, .5) for a in (i / 40 * math.tau for i in range(40))], 'shin' + s, coat)
    if NANO:
        gilt(tube([(.012 + .098 * math.cos(a), .174 * y + .093 * math.sin(a), .418 + .018 * math.cos(a)) for a in (i / 30 * math.tau for i in range(31))], .012, 8), 'shin' + s, 'd98a3a')
        take(lathe((.075, .170 * y, .530), (1, .08 * y, .25), [(.092, .004), (.086, .04), (.058, .082), (.0, .110), (-.012, .110)], 30, .012), 'shin' + s, flat(COPPER), kind(5))
        for i in range(4): take(solid(limb([((.205, (.203 + (i - 1.5) * .030) * y, .050), .020), ((.262, (.205 + (i - 1.5) * .034) * y, .040), .014), ((.300, (.206 + (i - 1.5) * .036) * y, .014), .003)]), .006, 1, .6), 'foot' + s, lambda p, n: AMBER, kind(5))   # claws

# ---- the crooked staff: a root pulled out of the ground, with one drop of light in its bend ----
for s, y in SIDES:
    d_ = (V(BONES['hand' + s][2]) - V(BONES['hand' + s][1])).normalized(); f_ = (V((1, 0, 0)) - d_ * d_.x).normalized(); inn = d_.cross(f_).normalized(); inn = inn if inn.y * y < 0 else -inn; G = V(BONES['hand' + s][1]) + d_ * .126 + inn * .038; bone = 'staff' + s
    pt = lambda f, d, i=0: G + f_ * f + d_ * d + inn * i
    line = [(pt(-.93, .016, .006), .017), (pt(-.72, -.016, -.006), .021), (pt(-.45, .012, .006), .021), (pt(-.18, -.004), .0205), (pt(0, 0), .0195), (pt(.20, .004), .021), (pt(.46, -.014, .010), .025), (pt(.66, .010, -.006), .030)]
    crook = [(pt(.80 + .150 * math.sin(t * 4.5), .010 + .135 * (1 - math.cos(t * 4.5)) - .02, 0), .031 - .021 * t) for t in (i / 9 for i in range(10))]
    wood = limb(line + crook) + limb([(pt(.60, .0), .020), (pt(.70, -.070, .02), .015), (pt(.80, -.085, .03), .008), (pt(.86, -.070, .02), .003)]) + limb([(pt(.42, -.01), .016), (pt(.47, .055, -.02), .010), (pt(.53, .075, -.02), .003)]) + limb([(pt(-.80, 0), .016), (pt(-.90, .045, .02), .010), (pt(-.96, .060, .02), .003)]) + limb([(pt(-.80, 0), .016), (pt(-.91, -.045, -.02), .010), (pt(-.97, -.055, -.02), .003)])
    take(solid(wood, .0088, 2, .5), bone, (lambda p, n: mix(IRON, COPPER, .35 + .4 * smooth(-.4, .8, n.z))) if NANO else (lambda p, n: mix(BARK, OAK, smooth(-.6, .7, n.z + n.x * .3))), kind(2 if NANO else 7), mark=lambda p, n: .5)
    q = pt(.815, .125); part(ball(q, (.052, .046, .052)), mat('gem', 'b6f45e' if not NANO else 'ffc25a'), bone); part(ball(q, .030), mat('white', 'f4ffd8'), bone)
    if not NANO:
        for i in range(5): a = i * 1.3; pinion(pt(.70 + .03 * i, .0 + .02 * math.sin(a)), f_ * .5 + d_ * math.cos(a) + inn * math.sin(a), inn.cross(d_), .085, .021, bone, lambda u, v, side: mix(FOREST, MOSS, .3 + .7 * v), .010, 5)
        part(tube([pt(.06 * math.sin(0) + .10 + .085 * t, .024 * math.cos(t * 30), .024 * math.sin(t * 30)) for t in (i / 40 for i in range(41))], .006, 5), mat('cloth', 'c87a2a'), bone)
    else:
        for h in (.12, .20, -.14, -.22): gilt(tube([pt(h, .027 * math.cos(a), .027 * math.sin(a)) for a in (i / 16 * math.tau for i in range(17))], .006, 6), bone, 'd98a3a')

# ---- helm of the forged one: the brow of a bull ----
if NANO:
    dome = lathe(at(-.02, 0, .062), (-.08, 0, 1), [(.200, .004), (.192, .04), (.165, .088), (.11, .136), (.05, .160), (.0, .168), (-.022, .174)], 52, .012, .94); take(dome, 'head', flat(mix(RUST, COPPER, .7)), kind(2, lambda p: abs(math.atan2(p.y, p.x - H[0] + .02)) / math.pi), mark=lambda p, n: (p.z - H[2] - .04) / .30)
    gilt(tube([at(-.02 + .175 * math.cos(a), .163 * math.sin(a), .052 + .016 * math.cos(a)) for a in (i / 44 * math.tau for i in range(45))], .0145, 8), 'head', 'd98a3a')
    take(solid(limb([(at(.156, 0, .080), (.012, .040, .024)), (at(.172, 0, .036), (.010, .018, .02)), (at(.192, 0, -.018), (.009, .015, .012))]), .005, 1, .7), 'head', flat(AMBER), kind(5)); part(ball(at(.170, 0, .092), (.012, .020, .026)), mat('gem', 'ffc25a'), 'head')
    for y in (1, -1):
        horn = [(at(-.010, .140 * y, .130), .050), (at(-.005, .225 * y, .165), .046), (at(.015, .300 * y, .235), .037), (at(.045, .325 * y, .325), .026), (at(.080, .300 * y, .400), .013), (at(.098, .280 * y, .432), .003)]
        take(solid(limb(horn), .0095, 3, .5), 'head', lambda p, n: mix(IRON, AMBER, smooth(H[2] + .18, H[2] + .42, p.z)), kind(5)); gilt(tube([at(.0 + .049 * math.cos(a), .190 * y, .150 + .052 * math.sin(a)) for a in (i / 22 * math.tau for i in range(23))], .010, 7), 'head', 'd98a3a')
    for i in range(9): a = math.pi + (i - 4) * .34; scute(at(-.02 + .170 * math.cos(a), .160 * math.sin(a), .040), (math.cos(a) * .45, math.sin(a) * .45, -1), (-math.sin(a), math.cos(a), 0), .24, .042, 'hair1' if abs(i - 4) < 3 else 'head', lambda u, v, side: mix(mix(RUST, PATINA, .7 * (1 - v)), COPPER, v), .016)

for s, y in SIDES:   # fireflies that wake with the Core
    for x, w, z, r in ((-.10, .22, 1.80, .018), (-.15, .29, 1.86, .013), (-.19, .24, 1.90, .010)): part(ball((x, w * y, z), r), mat('gem', 'c8f07a'), 'wake' + s)
finish(NAME)
