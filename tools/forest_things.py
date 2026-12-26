"""What stands and lives in the walking forest of the adventure. Run through tools/build_steppe.py -- forest [names of things].
Faces +X, Z is up, every part has its joint at zero; the kinds of surface are those of build_steppe.py."""
import math, random
rnd = random.Random(17)
BARKD, BARKL, LICHEN, FERN, LEAFD, LEAFL, NEEDLE, NEEDLEL = map(lin, ('3a2a26', '8a6a4c', '9ab48a', '5c8a34', '2c4a24', '8cae3c', '1e3c30', '5c8c56'))
CAPR, CAPD, GILL, FLESH, GLOW, AMBER, HORN, FURD = map(lin, ('d8432c', '8a1c24', 'f2dcb4', 'e6c89a', '6affd8', 'ffb43c', 'e8d8b0', '4a3a34'))
grooves = lambda p, f=26: abs(math.sin(math.atan2(p.y, p.x) * 5 + 2.2 * math.sin(p.z * 2.3) + .8 * math.sin(p.z * f * .3)))


def bark(p, n, moss=.6):
    c = mix(BARKD, BARKL, .18 + .62 * grooves(p) * (.6 + .4 * noise(p, 15)))
    return mix(c, MOSS * 1.05, moss * smooth(.05, .75, n.z + .55 * noise(p, 3.1) - .35))


def soft(k, kind):
    for i in range(len(kit.UV)): kit.UV[i] = (kit.UV[i][0] * k, kind if kind is not None else kit.UV[i][1])


def dabs(many, colour, kind=0):
    """Leaves and needles for whole trees: flat, five points each. Each is (root, way, long, wide, droop); `colour(v, i)` runs from root to tip."""
    for i, (q, d, long, wide, droop) in enumerate(many):
        q, d = V(q), V(d).normalized(); side = d.cross(V((rnd.uniform(-.5, .5), rnd.uniform(-.5, .5), 1))).normalized(); up = side.cross(d).normalized(); up = up if up.z > 0 else -up; at = len(kit.P); m = q + d * long * .45 - V((0, 0, droop * long * .2)); tip = q + d * long - V((0, 0, droop * long))
        for p, v, n in ((q, 0, up), (m - side * wide, .5, up - side * .5), (m + side * wide, .5, up + side * .5), (tip, 1, up + d * .4)):
            kit.P.append(p); kit.NR.append((n + d * .5).normalized()); kit.UV.append((v, kind)); kit.C.append(colour(v, i)); kit.W.append(((0, 1.0),))
        kit.F += [(at, at + 1, at + 2), (at + 1, at + 3, at + 2)]


def leaves(at, n, size, spread, tone=(LEAFD, LEAFL), flat_=.5, wide=.30):
    """A cloud of leaves round a point, lighter where they look up."""
    many = []; c = V(at)
    for i in range(n):
        d = V((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1) * flat_)).normalized(); q = c + V((d.x * spread, d.y * spread, d.z * spread * flat_ * 1.5)) * rnd.uniform(.72, 1.05)
        many.append((q, d + V((rnd.uniform(-.6, .6), rnd.uniform(-.6, .6), .25)), size * rnd.uniform(.7, 1.3), size * wide, .3))
    up = [q[1].z for q in many]; dabs(many, lambda v, i: mix(tone[0], tone[1], min(1, max(0, .22 + .42 * up[i] + .35 * v))))


def eyes(at, y, r, tint='ffb43c'):
    for s in (1, -1): part(ball((at[0], y * s, at[1]), (r * .8, r * 1.25, r * 1.2), seg=14), mat('dark', '120c10'), 'x'); part(ball((at[0] + r * .52, y * s, at[1]), (r * .5, r * .78, r * .78), seg=12), mat('iris', tint), 'x')


def stump():
    """Somebody has cut it, and it has not forgotten. The lid is its upper jaw."""
    b = limb([((0, 0, .02), (.46, .46, .10)), ((0, 0, .22), (.37, .38, .20)), ((0, 0, .44), (.35, .36, .16))])
    for i in range(7): a = i / 7 * math.tau + .2; b += limb([((.28 * math.cos(a), .28 * math.sin(a), .20), .12), ((.50 * math.cos(a), .50 * math.sin(a), .06), .085), ((.70 * math.cos(a + .2), .70 * math.sin(a + .2), -.02), .045)])
    take(solid(b, .026, 3, .3), 'x', bark, 0, mark=TIGHT)
    for i in range(13): a = (i - 6) * .27; part(ball((.325 * math.cos(a), .335 * math.sin(a), .60), (.034, .034, .085), seg=7), mat('teeth', 'f0e2bc'), 'x')
    take(ball((.06, 0, .565), (.28, .29, .03), seg=20), 'x', flat(lin('5a1420')), 1); pack('stump_body')
    o = solid(limb([((0, 0, .10), (.37, .38, .10)), ((-.01, 0, .20), (.36, .36, .08))]) + [((.30, .15 * s, .20), (.08, .09, .07)) for s in (1, -1)], .024, 3, .35)
    def top(p, n):
        r = math.hypot(p.x + .01, p.y); c = mix(FLESH * .62, FLESH, .5 + .5 * math.sin(r * 74 + .6 * math.sin(math.atan2(p.y, p.x) * 3))); return mix(bark(p, n, .3), c, smooth(.7, .9, n.z) * smooth(.36, .31, r))
    take(o, 'x', top, 0, mark=TIGHT); eyes((.375, .165), .15, .050)
    for i in range(11): a = (i - 5) * .29; part(ball((.32 * math.cos(a), .33 * math.sin(a), .02), (.030, .030, .075), seg=7), mat('teeth', 'f0e2bc'), 'x')
    for x, y, s in ((-.14, .12, 1), (-.22, -.02, .7), (-.06, .22, .55)): take(tube([(x, y, .24), (x, y, .24 + .15 * s)], [.030 * s, .026 * s], 8), 'x', flat(GILL), 0, mark=TIGHT); take(lathe((x, y, .24 + .13 * s), (0, 0, 1), [(-.02, .10 * s), (.02, .105 * s), (.06 * s, .07 * s), (.085 * s, .01)], 16, .006), 'x', lambda p, n: mix(CAPD, CAPR, smooth(-.2, .8, n.z)), 1, mark=TIGHT)
    pack('stump_lid', (-.30, 0, .04))


def wisp():
    """A flame in a cage of dry leaves."""
    take(solid([((0, 0, .06), (.175, .175, .18)), ((-.03, 0, .25), (.105, .105, .16)), ((-.09, 0, .43), (.042, .042, .13)), ((-.02, .12, .22), (.035, .035, .10)), ((-.02, -.12, .20), (.030, .030, .09))], .012, 3), 'x', lambda p, n: mix(lin('2ad8ff'), lin('e8fff6'), smooth(-.4, .8, n.x + n.z)), 3); eyes((.155, .09), .068, .036, 'ffffff'); pack('wisp')
    for i in range(6): a = i / 6 * math.tau; pinion((.05 * math.cos(a), .05 * math.sin(a), -.14), (1.0 * math.cos(a), 1.0 * math.sin(a), .75), (-math.sin(a), math.cos(a), 0), .38, .10, 'x', lambda u, v, side: mix(lin('6a3a1c'), lin('d88a34'), v * .8 + .2 * abs(math.sin(u * 14))), .01, 9)
    soft(.35, 0); pack('wisp_leaf')


def weaver():
    """A spindle with eight needles. It has unpicked half of the dead network and knits it anew between the trees."""
    def coat(p, n): return mix(mix(lin('241c30'), lin('6a4c7a'), smooth(-.5, .9, n.z)), TIN, .7 * smooth(.88, .97, abs(math.sin(p.x * 21 + 1.4 * p.z))))
    take(solid([((-.26, 0, .10), (.34, .29, .28)), ((-.50, 0, .12), (.16, .15, .15)), ((.12, 0, 0), (.21, .20, .16)), ((.28, 0, .0), (.13, .14, .11))], .018, 4, .5), 'x', coat, 1); eyes((.375, .05), .062, .042, '9affdc'); eyes((.33, .12), .115, .024, '9affdc')
    for s in (1, -1): take(tube([(.36, .05 * s, -.06), (.44, .06 * s, -.15), (.40, .025 * s, -.24)], [.030, .022, .003], 7), 'x', flat(HORN), 1)
    ring = lambda q: V(((q.x + .28) * 1.0, q.y, 0)); take(ball((-.27, 0, .335), (.10, .10, .035), seg=16), 'x', flat(GLOW), 3); pack('weaver_body')
    pts = [(0, 0, 0), (0, .30, .27), (0, .62, .12), (0, .86, -.34)]; take(tube(pts, [.036, .030, .022, .004], 7), 'x', lambda p, n: mix(lin('2c2438'), TIN, .75 * smooth(.45, .8, p.y)), 2)
    for q in pts[1:3]: take(ball(q, .040, seg=9), 'x', flat(RUST), 2)
    pack('weaver_leg')


def boar():
    """Bark for a hide, moss along the spine, and tusks that have grown like boughs."""
    b = [((-.10, 0, .78), (.62, .40, .40)), ((.34, 0, .88), (.42, .42, .44)), ((-.62, 0, .70), (.34, .34, .34)), ((.10, 0, 1.12), (.38, .22, .18))] + [((rnd.uniform(-.7, .5), rnd.choice((1, -1)) * rnd.uniform(.26, .36), rnd.uniform(.6, 1.0)), rnd.uniform(.08, .14)) for _ in range(12)]
    o = solid(b, .032, 3, .3); skin = [(v.co.copy(), v.normal.copy()) for v in o.data.vertices]; take(o, 'x', lambda p, n: bark(p, n, .7) * .85, 0, mark=TIGHT); coat = []
    for i in range(900):
        q, n = rnd.choice(skin)
        if n.z > -.3: coat.append((q, n * .55 + V((-1, 0, -.25)), rnd.uniform(.10, .19), .020, .2))
    take_tufts(coat, lambda v, i: mix(mix(BARKD, FURD, (i * .31) % 1), (BARKL, MOSS, lin('b08a5a'))[i % 3], .15 + .75 * v)); many = []
    for i in range(240): x = rnd.uniform(-.8, .62); many.append((V((x, rnd.gauss(0, .10), 1.10 + .16 * math.cos((x - .1) * 1.6))), V((-.7, rnd.uniform(-.5, .5), 1)), rnd.uniform(.16, .34), .022, .3))
    take_tufts(many, lambda v, i: mix(MOSS * .5, LEAFL if i % 5 else AMBER, v * .85)); take(tube([(-.92, 0, .82), (-1.08, .04, .98), (-1.02, .10, 1.14)], [.05, .035, .012], 7), 'x', flat(FURD), 0); pack('boar_body')
    take(solid([((.10, 0, .02), (.30, .27, .29)), ((.40, 0, -.10), (.24, .17, .17)), ((.60, 0, -.14), (.12, .135, .13)), ((.18, .16, .15), (.12, .09, .08)), ((.18, -.16, .15), (.12, .09, .08))], .022, 4, .4), 'x', lambda p, n: mix(bark(p, n, .3), lin('6a4440'), smooth(.62, .70, p.x)), 0, mark=TIGHT)
    eyes((.335, .11), .155, .040, 'ff7a2c')
    for s in (1, -1):
        part(ball((.715, .050 * s, -.12), (.012, .026, .034), seg=9), mat('dark', '120c10'), 'x'); take(tube([(.44, .15 * s, -.20), (.60, .27 * s, -.18), (.72, .29 * s, .02), (.70, .24 * s, .24)], [.062, .054, .038, .004], 9), 'x', lambda p, n: mix(lin('8a6a40'), HORN, smooth(-.2, .15, p.z)), 1)
        pinion((.0, .17 * s, .22), (-.35, .45 * s, 1), (0, 1, 0), .30, .11, 'x', lambda u, v, side: mix(FURD, lin('b07860') if side > 0 else FURD, .7 * v), .02, 7)
    pack('boar_head')
    take(solid(limb([((0, 0, 0), .15), ((.03, 0, -.26), .105), ((-.01, 0, -.50), .075), ((.03, 0, -.66), .085)]), .02, 3, .5), 'x', lambda p, n: mix(bark(p, n, .1), SOOT * .6, smooth(-.56, -.62, p.z)), 0, mark=TIGHT); pack('boar_leg')


def leshy():
    """The master. Everything on him grows: a beard of lichen, a crown of branches, a coat of bark that buttons from right to left."""
    b = limb([((0, 0, .95), (.30, .36, .22)), ((.02, 0, 1.35), (.34, .43, .34)), ((-.02, 0, 1.78), (.30, .50, .26)), ((.02, 0, 2.02), (.18, .24, .14))]) + [((.02, .44 * s, 1.86), (.21, .20, .17)) for s in (1, -1)]
    take(solid(b, .034, 3, .3), 'x', lambda p, n: bark(p, n, .55), 5, mark=lambda p, n: .8 * smooth(.05, .02, abs(p.y - .12 - .03 * math.sin(p.z * 9))) * (p.x > .1) * smooth(.1, .0, abs((p.z * 5) % 1 - .5) - .16))
    def coat(u, v): a = (u - .5) * 5.4 + math.pi; r = .30 + .10 * smooth(0, .16, v) + .20 * v + .035 * math.sin(u * 31) * v; return (math.cos(a) * r * .9, math.sin(a) * (r + .10 + .05 * smooth(.4, 0, v)), 1.98 - 1.38 * v - .16 * abs(math.sin(u * 23)) * (v > .88))
    sheet(18, 44, coat, .03, 'x', lambda u, v, side: mix(LEAFD, mix(FERN, AMBER * .8, .5 + .5 * math.sin(u * 40)), .3 + .5 * abs(math.sin(v * 17 + 3 * math.sin(u * 30)))) * (.5 if side < 0 else 1), lambda u, v, side: 0, lambda u, v, side: v * .7); many = []
    for i in range(760): u, v = rnd.random(), rnd.random() ** .8; q = V(coat(u, v)); many.append((q, V((q.x, q.y, -.55)) + V((rnd.uniform(-.2, .2), rnd.uniform(-.2, .2), 0)), rnd.uniform(.14, .26), .045, .3))
    take_tufts(many, lambda v, i: mix(LEAFD, (LEAFL, FERN, AMBER, FERN)[i % 4], .25 + .7 * v))
    for s in (1, -1): leaves((-.04, .46 * s, 1.98), 90, .15, .22)
    pack('leshy_body')
    # the head: a long face of wood, brows like shelves of fungus, eyes deep under them
    h = [((0, 0, .20), (.21, .20, .25)), ((.05, 0, .02), (.17, .16, .16)), ((-.05, 0, .34), (.19, .19, .16)), ((.18, .085, .25), (.07, .085, .035)), ((.18, -.085, .25), (.07, .085, .035))] + limb([((.19, 0, .22), .035), ((.29, 0, .10), .050), ((.27, 0, .05), .045)]) + [((.17, .11 * s, .09), (.07, .06, .06)) for s in (1, -1)]
    take(solid(h, .018, 4, .4), 'x', lambda p, n: mix(mix(BARKD * 1.25, lin('b98d62'), smooth(-.5, .8, n.x + .4 * n.z)) * (.62 + .46 * abs(math.sin(p.y * 46 + 3 * math.sin(p.z * 9) + 2 * noise(p, 6)))), MOSS, .8 * smooth(.30, .75, n.z + .3 * noise(p, 7)) * smooth(.24, .34, p.z)), 0, mark=TIGHT); eyes((.205, .185), .086, .044, 'ffd45a')
    # brows: shelves of fungus with lichen under them; hair of moss and fern
    for s in (1, -1):
        for k, (y, r_) in enumerate(((.050, .058), (.105, .066), (.155, .050))): take(ball((.225 - .022 * k, y * s, .262 + .010 * k), (r_, r_, .020), (0, .25, 0), 14), 'x', lambda p, n: mix(lin('8a4a22'), lin('ffcf8a'), smooth(-.3, .7, n.x + .3 * n.z)), 1, mark=TIGHT)
        take_tufts([(V((.24 - .02 * i, (.04 + .026 * i) * s, .250)), V((.8, .5 * s, -.25 - .1 * i)), .10, .020, .4) for i in range(6)], lambda v, i: mix(LICHEN * .7, PALE, v))
    hair = []
    for i in range(330): a = rnd.uniform(.75, 2 * math.pi - .75); e = rnd.random() * 1.4; d = V((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))); hair.append((V((-.02 + d.x * .19, d.y * .19, .30 + d.z * .17)), V((d.x - .25, d.y, -.55 + .9 * d.z)), rnd.uniform(.14, .30), .024, .3))
    take_tufts(hair, lambda v, i: mix(MOSS * .55, (LEAFL, FERN, MOSS * 1.3, LICHEN)[i % 4], .15 + .8 * v))
    beard = [(V((.14 + .07 * math.cos(a), .155 * math.sin(a), .03 - .03 * abs(math.sin(a)))), V((.45 * math.cos(a), .30 * math.sin(a), -1)), rnd.uniform(.46, .86) * (.6 + .4 * math.cos(a)), .030, .25) for a in (rnd.uniform(-1.6, 1.6) for _ in range(150))]; take_tufts(beard, lambda v, i: mix(LICHEN * .55, mix(LICHEN, PALE, (i * .37) % 1), .25 + .75 * v))
    pack('leshy_head')
    for s in (1, -1):
        for pts, r in ((((-.04, .11, .40), (-.08, .30, .62), (-.02, .42, .92), (-.10, .62, 1.18)), .050), (((-.06, .27, .58), (.10, .40, .74), (.20, .44, .98)), .032), (((-.04, .38, .84), (-.22, .46, 1.02), (-.26, .42, 1.24)), .028)): take(tube([(x, y * s, z) for x, y, z in pts], [r * (1 - .8 * i / (len(pts) - 1)) + .004 for i in range(len(pts))], 8), 'x', lambda p, n: bark(p * 3, n, .3), 0, mark=TIGHT)
        for q in ((-.10, .62, 1.16), (.20, .44, .96), (-.26, .42, 1.22), (-.02, .42, .90)): leaves((q[0], q[1] * s, q[2]), 26, .11, .10)
    pack('leshy_crown')
    arm = limb([((0, 0, 0), .135), ((.02, 0, -.32), .105), ((0, 0, -.62), .090)]); take(solid(arm, .02, 3, .4), 'x', lambda p, n: bark(p * 1.6, n, .4), 0, mark=TIGHT); leaves((-.05, 0, -.06), 40, .12, .13); pack('leshy_arm')
    fore = limb([((0, 0, 0), .095), ((.03, 0, -.30), .105), ((.02, 0, -.56), .080), ((.04, 0, -.70), (.085, .075, .10))])
    for i in range(4): y = (i - 1.5) * .052; fore += limb([((.06, y, -.76), .030), ((.13, y * 1.2, -.90), .026), ((.10, y * 1.2, -1.04), .013)])
    take(solid(fore + limb([((.05, .06, -.68), .030), ((.14, .10, -.80), .022), ((.17, .07, -.90), .012)]), .016, 3, .4), 'x', lambda p, n: bark(p * 1.6, n, .3), 0, mark=TIGHT); pack('leshy_fore')
    leg = limb([((0, 0, 0), .19), ((.05, 0, -.42), .145), ((-.02, 0, -.80), .15)]) + [((.10, 0, -.90), (.27, .20, .11))]
    for i in range(5): a = (i - 2) * .5; leg += limb([((.20 * math.cos(a), .14 * math.sin(a), -.88), .075), ((.42 * math.cos(a), .32 * math.sin(a), -.95), .045), ((.56 * math.cos(a), .44 * math.sin(a), -1.0), .018)])
    take(solid(leg, .026, 3, .3), 'x', lambda p, n: bark(p, n, .5), 0, mark=TIGHT); pack('leshy_leg')
    staff = [(0, 0, -1.15), (.03, .02, -.5), (-.03, 0, .1), (.04, -.02, .7), (0, 0, 1.25)]; take(tube(staff, [.030, .046, .044, .050, .060], 9), 'x', lambda p, n: bark(p * 2.4, n, .3), 0, mark=TIGHT)
    for i in range(5): a = i / 5 * math.tau; take(tube([(0, 0, 1.2), (.17 * math.cos(a), .17 * math.sin(a), 1.36), (.15 * math.cos(a + .4), .15 * math.sin(a + .4), 1.60), (.03 * math.cos(a), .03 * math.sin(a), 1.74)], [.034, .028, .020, .008], 7), 'x', lambda p, n: bark(p * 2.4, n, .2), 0, mark=TIGHT)
    take(ball((0, 0, 1.45), (.10, .10, .125), seg=16), 'x', lambda p, n: mix(AMBER, lin('fff0b0'), smooth(-.2, .9, n.z)), 3); pack('leshy_staff')


def cap(at, r, h, tone=(CAPD, CAPR), spots=1, glow=0):
    x, y, z = at; take(tube([(x, y, z - h), (x + r * .06, y, z - h * .5), (x, y, z - r * .05)], [r * .34, r * .24, r * .30], 14), 'x', lambda p, n: mix(GILL * .7, GILL, .5 + .5 * math.sin(math.atan2(p.y - y, p.x - x) * 14)), 0, mark=TIGHT)
    take(lathe((x, y, z - r * .30), (0, 0, 1), [(.02 * r, r * .32), (-.02 * r, r * .72), (-.10 * r, r * .97), (-.04 * r, r * 1.02), (.10 * r, r * .93), (.21 * r, r * .68), (.28 * r, r * .36), (.30 * r, .01)], 44, .012), 'x', lambda p, n: (GLOW if glow else mix(GILL * .55, GILL, .5 + .5 * math.sin(math.atan2(p.y - y, p.x - x) * 46))) if n.z < -.25 else mix(tone[0], tone[1], smooth(-.1, .85, n.z)) * (.9 + .16 * noise(p, 8)), 1, mark=TIGHT)
    for i in range(16 * spots): a = i * 2.4; q = .14 + .74 * math.sqrt((i + .5) / 16); k = math.cos(q * 1.5); take(ball((x + r * q * math.cos(a), y + r * q * math.sin(a), z - r * .30 + .29 * r * k ** .72), (r * .075 * (1.25 - .5 * q),) * 2 + (r * .035,), seg=9), 'x', flat(PALE), 0)


def ways():
    """What carries the wolf: a bough, a cap that throws him up, and the back of a tree on its way."""
    b = []; w = 3.2
    for i in range(15): x = -w / 2 + .1 + (w - .2) * i / 14; b += [((x, .10 * math.sin(x * 2.1), -.30), (.22, .40 + .05 * math.sin(x * 3), .27)), ((x, .26 * math.cos(x * 1.7), -.17), (.20, .44, .13))]
    b += limb([((1.1, -.3, -.4), .16), ((1.75, -.7, -.65), .10), ((2.1, -1.2, -.6), .04)]) + limb([((-1.0, .3, -.4), .17), ((-1.7, .5, -.75), .11), ((-2.0, .3, -1.3), .05)]) + limb([((.2, -.3, -.5), .13), ((.4, -.6, -1.0), .08), ((.3, -.5, -1.5), .03)])
    o = solid(b, .036, 3, .25)
    for v in o.data.vertices: v.co.z = min(v.co.z, .012 * math.sin(v.co.x * 8) * math.cos(v.co.y * 7))
    along = lambda p, n: mix(mix(BARKD, BARKL, .2 + .6 * abs(math.sin(p.y * 17 + 3 * math.sin(p.x * 1.6) + p.z * 9))), MOSS * 1.1, .85 * smooth(.25, .85, n.z + .3 * noise(p, 5)))
    take(o, 'x', along, 0, mark=TIGHT); many = []
    for i in range(150): x = rnd.uniform(-1.5, 1.5); s = rnd.choice((1, -1)); many.append((V((x, s * rnd.uniform(.36, .50), -.05)), V((rnd.uniform(-.5, .5), s * .9, .7 if i % 3 else -1)), rnd.uniform(.12, .30), .018, .5))
    take_tufts(many, lambda v, i: mix(MOSS * .5, LEAFL, v * .85)); pack('root')
    cap((0, 0, 0), 1.0, 1.5, (lin('7a3a18'), lin('e89a34')), 0)
    for q in (.42, .74): k = math.cos(q * 1.5); take(lathe((0, 0, -.30 + .29 * k ** .72 + .012), (0, 0, 1), [(-.012, q - .035), (.012, q), (-.012, q + .035)], 44, .012), 'x', flat(AMBER), 3)
    take(lathe((0, 0, -.62), (0, 0, 1), [(.16, .26), (.10, .36), (.0, .47)], 30, .012), 'x', lambda p, n: mix(GILL * .7, PALE, noise(p, 9)), 0, mark=TIGHT)
    take_tufts([(V((.97 * math.cos(a), .97 * math.sin(a), -.34)), V((.25 * math.cos(a), .25 * math.sin(a), -1)), rnd.uniform(.08, .20), .030, .2) for a in (i / 60 * math.tau for i in range(60))], lambda v, i: mix(GILL, AMBER, v)); pack('cap')
    # the strider: a crooked trunk lying along x on four roots, its young crown behind
    b = []; w = 2.6
    for i in range(13): x = -w / 2 + .1 + (w - .2) * i / 12; b += [((x, 0, -.34), (.24, .46, .30)), ((x, .1 * math.sin(x * 3), -.16), (.20, .46, .13))]
    b += [((1.38, 0, -.36), (.30, .36, .30)), ((1.60, 0, -.38), (.18, .22, .18))]; o = solid(b, .036, 3, .25)
    for v in o.data.vertices: v.co.z = min(v.co.z, .012 * math.sin(v.co.x * 8) * math.cos(v.co.y * 7))
    take(o, 'x', along, 0, mark=TIGHT)
    many = []
    for i in range(190): x = rnd.uniform(-1.3, 1.5); s = rnd.choice((1, -1)); many.append((V((x, s * rnd.uniform(.40, .50), -.06)), V((rnd.uniform(-.5, .5), s * .9, .7 if i % 3 else -1)), rnd.uniform(.12, .32), .020, .5))
    take_tufts(many, lambda v, i: mix(MOSS * .5, (LEAFL, FERN)[i % 2], v * .85))
    for x, y, q in ((-.7, .44, .10), (-.45, .47, .07), (.8, .45, .08)): take(ball((x, y, -.26), (q, q, q * .3), seg=12), 'x', lambda p, n: mix(lin('a85a24'), lin('ffd89a'), smooth(-.2, .8, n.z)), 1)
    for s in (1, -1): part(ball((1.66, .13 * s, -.27), (.045, .07, .055), seg=12), mat('dark', '120c10'), 'x'); part(ball((1.695, .13 * s, -.27), (.022, .042, .034), seg=10), mat('iris', '8affa8'), 'x')
    take(tube([(-1.1, -.25, -.2), (-1.35, -.5, .5), (-1.2, -.6, 1.2), (-1.5, -.7, 1.9)], [.13, .10, .07, .03], 8), 'x', bark, 0, mark=TIGHT)
    for q in ((-1.5, -.7, 2.0), (-1.1, -.75, 1.5), (-1.75, -.6, 1.4)): leaves(q, 90, .22, .42)
    pack('strider')
    leg = limb([((0, 0, 0), .16), ((.12, .10, -.55), .11), ((-.04, .06, -1.15), .085), ((.04, .05, -1.55), .09)]) + limb([((.04, .05, -1.5), .07), ((.30, .02, -1.66), .03)]) + limb([((.04, .05, -1.5), .07), ((-.20, .16, -1.66), .03)]); take(solid(leg, .024, 2, .3), 'x', bark, 0, mark=TIGHT); pack('strider_leg')


def idol():
    """An old man cut out of a lime tree: four faces, one for each side of the forest, and a bowl for whoever remembers him."""
    b = limb([((0, 0, -.1), (.26, .26, .3)), ((0, 0, .8), (.23, .24, .4)), ((0, 0, 1.35), (.21, .23, .25))]) + limb([((0, 0, 1.60), (.23, .22, .2)), ((0, 0, 1.92), (.21, .20, .14))]) + limb([((.20, 0, 1.78), .035), ((.27, 0, 1.64), .045)]) + [((.18, .085 * s, 1.83), (.06, .08, .028)) for s in (1, -1)] + [((.18, 0, 1.48), (.10, .13, .12))] + limb([((.12, .22, 1.2), .07), ((.24, .13, .98), .06), ((.27, 0, .94), .06), ((.24, -.13, .98), .06), ((.12, -.22, 1.2), .07)])
    grain = lambda p, n: mix(lin('6a4a30'), lin('c89a62'), smooth(-.5, .8, n.x + n.z * .5) * (.7 + .3 * math.sin(p.z * 50 + 9 * math.sin(p.y * 7)))); eye = [V((.215, .085 * s, 1.775)) for s in (1, -1)]
    def glow(p, n):
        band = max(0, 1 - abs(abs((p.y * 9 + 60) % 2 - 1) * .10 + .50 - p.z % 2) / .018) * (p.z < .75) * (p.z > .35); return max(max(smooth(.045, .022, V(((p - e).x * .5, (p - e).y, (p - e).z * 1.7)).length) for e in eye), band)
    take(solid(b, .022, 3, .35), 'x', lambda p, n: mix(grain(p, n), MOSS, .7 * smooth(.5, .9, n.z + .2 * noise(p, 4))), 5, mark=glow); take(lathe((0, 0, 2.0), (0, 0, 1), [(-.04, .30), (.02, .31), (.05, .27), (.20, .16), (.30, .02)], 26, .014), 'x', lambda p, n: mix(lin('5a3a26'), lin('9a6a3e'), noise(p, 20)), 0, mark=TIGHT)
    leaves((0, 0, .02), 50, .16, .36, (LEAFD, FERN), .3); pack('idol')


def trees():
    """Those who walk at night and stand by day."""
    # a pine: a bare tall trunk, a crown like a cloud
    trunk = [(0, 0, -.3), (.06, 0, 1.2), (-.05, .05, 3), (.08, .02, 5.2), (.02, 0, 7.4), (.12, 0, 9)]; take(tube(trunk, [.34, .25, .22, .19, .14, .05], 14), 'x', lambda p, n: mix(bark(p, n, .3), lin('b8683a') * (.6 + .5 * noise(p, 9)), smooth(3, 5.5, p.z)), 0, mark=TIGHT)
    for i in range(6): a = i / 6 * math.tau; take(tube([(.18 * math.cos(a), .18 * math.sin(a), .25), (.42 * math.cos(a), .42 * math.sin(a), .02), (.75 * math.cos(a + .2), .75 * math.sin(a + .2), -.12)], [.13, .09, .03], 7), 'x', bark, 0, mark=TIGHT)
    for i in range(13): z = 5.4 + i * .29; a = i * 2.4; r = 1.75 - .11 * i; q = (r * math.cos(a), r * math.sin(a), z + .35); take(tube([(.04, 0, z), (q[0] * .5, q[1] * .5, z + .10), q], [.06, .04, .012], 6), 'x', bark, 0, mark=TIGHT); leaves(q, 330, .34, .66, (NEEDLE, NEEDLEL), .45, .11); leaves((q[0] * .5, q[1] * .5, z + .3), 90, .32, .48, (NEEDLE, NEEDLEL), .45, .11)
    soft(.10, None); pack('pine')
    # a spruce: skirts down to the ground; the shy one that stands across the way is of the same kind
    take(tube([(0, 0, -.2), (.03, 0, 3), (0, 0, 6.6)], [.22, .13, .02], 10), 'x', bark, 0, mark=TIGHT); many = []
    for t in range(15):
        z = .75 + t * .40; r = 1.62 * (1 - t / 16.5)
        for i in range(int(210 * (1 - t / 22))): a = rnd.random() * math.tau; u = rnd.uniform(.25, 1); many.append((V((math.cos(a) * r * u, math.sin(a) * r * u, z - .26 * u * r + rnd.uniform(-.08, .1))), V((math.cos(a), math.sin(a), -.42)), .44 * rnd.uniform(.7, 1.2), .036, .35))
    dabs(many, lambda v, i: mix(NEEDLE, NEEDLEL, .42 + .9 * v * (.6 + .4 * ((i * .37) % 1)))); soft(.14, None); pack('spruce')
    # an old oak with a hollow, for the heart
    b = limb([((0, 0, -.2), (.95, .90, .5)), ((.05, 0, 1.0), (.62, .60, .6)), ((-.05, 0, 2.6), (.52, .52, .8)), ((.05, 0, 4.2), (.60, .55, .6))])
    for i in range(8): a = i / 8 * math.tau + .3; b += limb([((.55 * math.cos(a), .55 * math.sin(a), .5), .24), ((1.1 * math.cos(a), 1.1 * math.sin(a), .10), .17), ((1.8 * math.cos(a + .25), 1.8 * math.sin(a + .25), -.10), .07)])
    for i in range(5): a = i / 5 * math.tau; b += limb([((.2 * math.cos(a), .2 * math.sin(a), 4.2), .30), ((1.2 * math.cos(a), 1.2 * math.sin(a), 5.4), .20), ((2.4 * math.cos(a + .3), 2.4 * math.sin(a + .3), 6.0), .09)])
    hollow = lambda p: smooth(.42, .30, V(((p.y - .05) * 1.25, (p.z - 1.75) * .72)).length) * (p.x > .1); take(solid(b, .06, 3, .3), 'x', lambda p, n: mix(bark(p, n, .75), SOOT * .2, hollow(p)), 0, mark=TIGHT)
    for i in range(5):
        a = i / 5 * math.tau
        for u, z in ((1.0, 6.4), (2.0, 6.7), (2.8, 6.2)): leaves((u * math.cos(a + .2), u * math.sin(a + .2), z), 170, .34, .98)
    soft(.10, None); pack('oak')


def floor():
    """Ferns, caps, a fallen trunk, a heap of moss."""
    many = []
    for i in range(11):
        a = i / 11 * math.tau; d = V((math.cos(a), math.sin(a), 0)); L_ = rnd.uniform(.75, 1.05)
        for k in range(17):
            u = (k + 1) / 18; q = d * (L_ * u * .85) + V((0, 0, L_ * (1.25 * u - 1.05 * u * u))); w = .23 * math.sin(math.pi * min(1, .12 + u * .95)); side = V((-d.y, d.x, 0))
            for s in (1, -1): many.append((q, side * s + d * .35 + V((0, 0, -.12)), w * rnd.uniform(.85, 1.1), .040, .25))
    dabs(many, lambda v, i: mix(LEAFD, FERN * 1.25, .25 + .7 * v)); soft(.3, None); pack('fern')
    for x, y, r, h in ((0, 0, .20, .42), (.24, .14, .13, .26), (-.20, .12, .10, .20), (.06, -.22, .085, .15)): cap((x, y, h), r, h + .05, (lin('1c6a78'), lin('6adcd0')), 0, 1)
    pack('shrooms')
    for x, y, r, h in ((0, 0, .22, .38), (.27, .12, .14, .24), (-.18, .18, .10, .17)): cap((x, y, h), r, h + .05)
    pack('agaric')
    take(tube([(-1.7, 0, .24), (-.6, .06, .30), (.5, -.03, .28), (1.6, .05, .34)], [.30, .28, .25, .22], 14), 'x', lambda p, n: mix(mix(BARKD, BARKL, .2 + .6 * abs(math.sin(math.atan2(p.z - .28, p.y) * 6 + 2 * math.sin(p.x * 3)))), MOSS * 1.1, .9 * smooth(.3, .8, n.z + .2 * noise(p, 4))), 0, mark=TIGHT)
    for x in (-1.70, 1.60): take(ball((x, 0 if x < 0 else .05, .24 if x < 0 else .34), (.02, .27 if x < 0 else .20, .27 if x < 0 else .20), seg=18), 'x', lambda p, n: mix(FLESH * .55, FLESH, .5 + .5 * math.sin(math.hypot(p.y, p.z - .27) * 80)), 0)
    for i in range(7): x = -1.2 + i * .4; take(ball((x, .26, .34 + .03 * math.sin(i * 2)), (.10, .11, .028), seg=12), 'x', lambda p, n: mix(lin('a85a24'), lin('ffd89a'), smooth(-.2, .8, n.z)), 1)
    pack('log')
    take(solid([((0, 0, .18), (.52, .50, .34)), ((.22, .16, .12), (.36, .34, .26)), ((-.26, -.12, .10), (.34, .34, .24)), ((0, 0, .42), (.30, .30, .22))], .03, 4, .4), 'x', lambda p, n: mix(MOSS * .55, mix(MOSS, LEAFL, .5), smooth(-.2, .9, n.z)) * (.75 + .4 * noise(p, 14)), 0, mark=TIGHT); many = []
    for i in range(420): a = rnd.random() * math.tau; e = rnd.random() ** .6 * 1.5; d = V((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))); many.append((V((d.x * .56, d.y * .54, .10 + d.z * .50)), d + V((0, 0, .3)), rnd.uniform(.07, .16), .020, .4))
    take_tufts(many, lambda v, i: mix(MOSS * .6, (LEAFL, FERN, LICHEN)[i % 3], v)); part(ball((.44, .09, .30), .035, seg=10), mat('iris', '8affa8'), 'x'); part(ball((.44, -.09, .30), .035, seg=10), mat('iris', '8affa8'), 'x'); pack('heap')
    take(solid(limb([((0, 0, .42), (.20, .20, .32)), ((0, 0, .08), (.11, .11, .16))]), .02, 3, .4), 'x', lambda p, n: mix(lin('4a2c1a'), lin('b0743c'), smooth(-.2, .7, n.z) * (.5 + .5 * abs(math.sin(p.z * 34) * math.sin(math.atan2(p.y, p.x) * 6)))), 0, mark=TIGHT); many = []
    for t in range(9):
        for i in range(10): a = (i + .5 * (t % 2)) / 10 * math.tau; z = .10 + t * .075; r = .205 * math.sin(math.pi * min(1, .25 + t / 11)); many.append((V((r * math.cos(a), r * math.sin(a), z)), V((math.cos(a), math.sin(a), .75)), .13, .055, .2))
    take_tufts(many, lambda v, i: mix(lin('5a3820'), lin('d09a58'), v)); soft(0, None); pack('cone')


def common():
    """What is found in every country: grains, feathers, a slab of moonlight, a turf that crumbles, thorns."""
    small(); works(); keep = {'grain', 'feather', 'slab', 'crumb'}
    for o in list(OUT):
        if o.name not in keep: OUT.remove(o); bpy.data.objects.remove(o)
    for s in (1, -1): part(ball((.10, .24 * s, 0), (.10, .17, .19), seg=16), mat('dark', '120c10'), 'x'); part(ball((.17, .24 * s, .0), (.05, .11, .13), seg=14), mat('iris', 'ffe08a'), 'x')
    pack('eyes')


ALL = {'common': common, 'stump': stump, 'wisp': wisp, 'weaver': weaver, 'boar': boar, 'leshy': leshy, 'ways': ways, 'idol': idol, 'trees': trees, 'floor': floor}
for n in (WANT[1:] or ALL): ALL[n]()
