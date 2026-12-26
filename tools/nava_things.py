"""What lives and grows under the roots of the Oak: run by tools/build_steppe.py -- nava, inside its own names.
Wood that has never seen the sun is pale; whatever remembers light glows a little, and whatever has forgotten it is only an outline.
"""
import runpy
WOODS = runpy.run_path(os.path.join(HERE, 'forest_things.py'), {**{k: v for k, v in globals().items() if not k.startswith('__')}, 'WANT': ['x', 'common']})
leaves, dabs, soft = WOODS['leaves'], WOODS['dabs'], WOODS['soft']
ROOTD, ROOT, ROOTL, SOULC, SOULV, AMBERC, INK, ASH, BONEC, SILT = map(lin, ('2a2230', '6a5560', 'c4a898', '8affea', 'b49aff', 'ffb84a', '0c0a16', '8d8798', 'e6dfd2', '35404a'))
for o in list(OUT):
    if o.name == 'eyes': OUT.remove(o); bpy.data.objects.remove(o)
rnd.seed(17)
flat = lambda c: lambda p, n: c


def root(p, n, wet=.0):
    """Bark of a root: long furrows that wind round it, pale on the ridges."""
    a = math.atan2(p.y, p.x); g = .5 + .5 * math.sin(a * 7 + p.z * 2.3 + 2.2 * noise(p, 2.4)); c = mix(ROOTD, mix(ROOT, ROOTL, smooth(.1, .95, n.z * .6 + n.x * .3 + .2)), .22 + .78 * g ** 1.4); return mix(c * (.82 + .3 * noise(p, 11)), SILT, wet)


def lying(p, n):
    g = .5 + .5 * math.sin(p.y * 19 + 3 * math.sin(p.x * 1.7) + p.z * 9); return mix(ROOTD, mix(ROOT, ROOTL, smooth(.0, .95, n.z)), .25 + .75 * g ** 1.3) * (.84 + .28 * noise(p, 9))


def veins(f=1.6, k=.9, w=.055):
    """Lichen that has drunk soul-light: soft spots of it in the furrows."""
    return lambda p, n: k * .42 * smooth(.62, 1.0, noise(p, f)) * smooth(.40, .75, noise(V((p.z, p.x, p.y)), f * 1.9))


def curve(pts, n=5):
    """A smooth way through a few points."""
    q = [V(p) for p in pts]; q = [q[0] * 2 - q[1]] + q + [q[-1] * 2 - q[-2]]; out = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1:i + 3]
        for k in range(n): t = k / n; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [q[-2]]


def thin(rs, n=5): return [rs[i] + (rs[i + 1] - rs[i]) * k / n for i in range(len(rs) - 1) for k in range(n)] + [rs[-1]]


def wind(pts, rs, k, colour, kind, mark=None, n=5):
    """A bent root. Its rings are carried along the way, so that it never twists where it turns upwards."""
    q, r = curve(pts, n), thin(rs, n); vs, fs = [], []; way = [(q[min(i + 1, len(q) - 1)] - q[max(0, i - 1)]).normalized() for i in range(len(q))]; side = way[0].orthogonal().normalized()
    for p, d, w in zip(q, way, r): side = (side - d * side.dot(d)).normalized(); up = d.cross(side); vs += [tuple(p + (side * math.cos(a) + up * math.sin(a)) * w) for a in (i / k * math.tau for i in range(k))]
    for i in range(len(q) - 1): fs += [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for j in range(k)]
    fs += [tuple(reversed(range(k))), tuple(range(len(vs) - k, len(vs)))]; me = bpy.data.meshes.new('w'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('w', me); bpy.context.collection.objects.link(o); take(o, 'x', colour, kind, mark=mark or TIGHT)


def turned(*a):
    """A lathe that forgets how far along each point lies, so that it can carry marks."""
    o = lathe(*a); del o['along']; return o


def threads(at, n, spread, long, wide=.014, down=-1, tone=(ROOTD, ROOTL)):
    take_tufts([(V(at) + V((rnd.uniform(-1, 1) * spread[0], rnd.uniform(-1, 1) * spread[1], 0)), V((rnd.uniform(-.35, .35), rnd.uniform(-.3, .3), down)), long * rnd.uniform(.5, 1.2), wide, .15) for _ in range(n)], lambda v, i: mix(tone[1], tone[0], v), 0)


def mare():
    """A mare's head without the mare. The mane goes on galloping by itself."""
    # forward +X, joint in the middle of the jowl
    h = [((-.10, 0, .10), (.33, .21, .33)), ((.20, 0, .06), (.30, .165, .22)), ((.50, 0, -.04), (.25, .125, .150)), ((.70, 0, -.09), (.135, .120, .120)), ((-.20, 0, .30), (.18, .15, .16)), ((.04, 0, .26), (.24, .13, .10))] + [((.10, .135 * s, .20), (.12, .065, .075)) for s in (1, -1)]
    def hide(p, n):
        c = mix(lin('7a7f9c'), lin('eef0fa'), smooth(-.55, .75, n.z + .25 * n.x)); c = mix(c, lin('4a4668'), smooth(.60, .76, p.x) * .75); return mix(c, lin('ffffff'), .8 * smooth(.055, .03, abs(p.y)) * smooth(.12, .3, p.x) * (n.z > .2))
    crack = lambda p, n: .8 * smooth(.030, .010, abs(math.sin(p.x * 7 + 2 * math.sin(p.z * 9)) * .4 + p.y * 1.2 - .11)) * smooth(-.2, .15, p.x) * (n.z > .1)
    take(solid(h, .018, 4, .45), 'x', hide, 5, mark=lambda p, n: crack(p, n) * .7)
    for s in (1, -1):
        part(ball((.165, .165 * s, .185), (.060, .034, .058), seg=18), mat('dark', '0c0a16'), 'x'); part(ball((.185, .185 * s, .188), (.036, .020, .038), seg=14), mat('iris', '9af4ff'), 'x'); part(ball((.795, .058 * s, -.045), (.026, .022, .030), seg=10), mat('dark', '14101e'), 'x')
        pinion((-.12, .10 * s, .42), (.10, .30 * s, 1), (0, 1, 0), .27, .075, 'x', lambda u, v, side: mix(lin('8a8fb0'), lin('5a5478') if side > 0 else lin('e8ecfa'), .7), .02, 8)
        take_tufts([(V((.09 + .035 * i, .185 * s, .225)), V((.3, .6 * s, .5)), .07, .012, .3) for i in range(5)], lambda v, i: lin('2a2640'), 1)
    pack('mare_head', (-.10, 0, .02))
    jaw = limb([((-.10, 0, -.08), (.17, .15, .13)), ((.22, 0, -.16), (.16, .095, .075)), ((.54, 0, -.20), (.12, .080, .060))]); take(solid(jaw, .018, 3, .45), 'x', hide, 1); [part(ball((.60 + .02 * abs(i), .024 * i, -.155), (.016, .012, .026), seg=6), mat('teeth', 'e6dfd2'), 'x') for i in range(-2, 3)]; pack('mare_jaw', (-.10, 0, .02))
    many = []
    for i in range(420):
        u = rnd.random(); q = V((-.02 - .38 * u, rnd.uniform(-.05, .05), .47 - .62 * u * u)); many.append((q, V((-1, rnd.uniform(-.45, .45), .55 - .8 * u + rnd.uniform(-.2, .3))), rnd.uniform(.35, .85), .030, .25))
    for i in range(70): many.append((V((.03 + .06 * rnd.random(), rnd.uniform(-.05, .05), .42)), V((.75, rnd.uniform(-.5, .5), .25)), rnd.uniform(.14, .30), .024, .5))
    take_tufts(many, lambda v, i: mix(mix(lin('3a3766'), lin('6a78c8'), (i * .37) % 1), lin('b8f4ff'), v ** 1.6), 0)
    take_tufts([(V((-.30 + .1 * rnd.random(), rnd.uniform(-.16, .16), rnd.uniform(-.22, .16))), V((-1, rnd.uniform(-.3, .3), rnd.uniform(-.7, .1))), rnd.uniform(.3, .7), .040, .2) for _ in range(130)], lambda v, i: mix(lin('565a86'), lin('9af4ff'), v), 0); pack('mare_mane', (-.10, 0, .02))


def moth():
    """It is made of ash, and it is very fond of light."""
    fur = lambda p, n: mix(lin('4a4458'), lin('d8d0dc'), smooth(-.5, .9, n.z)) * (.8 + .3 * abs(math.sin(p.x * 40)))
    take(solid(limb([((.20, 0, .02), .085), ((.06, 0, .03), .115), ((-.16, 0, -.02), .085), ((-.40, 0, -.09), .030)]), .012, 3, .5), 'x', fur, 1)
    take_tufts([(V((.13 + .05 * math.cos(a), .09 * math.sin(a), .03 + .09 * math.cos(a))), V((.25, math.sin(a), math.cos(a))), rnd.uniform(.05, .10), .018, .3) for a in (rnd.uniform(0, math.tau) for _ in range(90))], lambda v, i: mix(lin('6a6078'), lin('f2ecf0'), v), 0)
    for s in (1, -1):
        part(ball((.265, .055 * s, .045), (.036, .040, .044), seg=14), mat('iris', 'ffb84a'), 'x')
        pts = [(.25, .03 * s, .09), (.36, .11 * s, .20), (.44, .23 * s, .25), (.46, .32 * s, .22)]; take(tube(pts, [.010, .008, .006, .003], 6), 'x', flat(lin('b8b0c0')), 1); take_tufts([(V(pts[1]).lerp(V(pts[3]), i / 12), V((.4 * k, .2 * s, .9 * k)), .055, .009, .2) for i in range(13) for k in (1, -1)], lambda v, i: lin('d8d0dc'), 0)
        for i in range(3): take(tube([(.10 - .07 * i, .05 * s, -.05), (.13 - .10 * i, .11 * s, -.14), (.10 - .13 * i, .10 * s, -.22)], [.012, .009, .003], 5), 'x', flat(lin('4a4458')), 1)
    pack('moth_body')
    # one wing along +Y, two leaves of it, with an eye that looks at whoever has a light
    def tone(cx, cy, r):
        def c(u, v, side, p):
            d = math.hypot((p[0] - cx), (p[1] - cy)); w = mix(lin('5a5268'), lin('c2b8c8'), .5 + .5 * math.sin(v * 26 + 4 * math.sin(u * 7))); w = mix(w, lin('2a2438'), smooth(.80, .95, v)); return mix(mix(w, lin('1a1428'), smooth(r * 1.25, r, d)), AMBERC, smooth(r * .80, r * .60, d) * smooth(r * .26, r * .4, d) + smooth(r * .2, r * .1, d))
        return c
    for (a0, a1, long, cx, cy, r, z) in ((.55, 1.75, .74, .10, .46, .115, .012), (1.70, 2.75, .52, -.18, .27, .075, -.012)):
        place = lambda u, v, a0=a0, a1=a1, long=long, z=z: ((lambda a, l: (math.cos(a) * l, .03 + math.sin(a) * l, z + .05 * math.sin(v * 3) + .012 * math.sin(u * 22) * v))(a0 + (a1 - a0) * u, long * v * (.80 + .22 * math.sin(math.pi * u) + .035 * math.cos(u * 25) * (v > .8))))
        t = tone(cx, cy, r); sheet(16, 14, place, .006, 'x', lambda u, v, side, t=t, place=place: t(u, v, side, place(u, v)), lambda u, v, side: 0, lambda u, v, side: .12 * v)
        for i in range(len(kit.UV)):
            p = kit.P[i]; d = math.hypot(p.x - cx, p.y - cy)
            if d < r * .62 and kit.UV[i][1] == 0: kit.UV[i] = (0, 3)
    pack('moth_wing')


def hand():
    """A root with fingers. It holds on to whatever comes, and has long forgotten what for."""
    b = limb([((0, 0, -1.0), (.36, .34, .4)), ((.03, 0, -.35), (.23, .22, .3)), ((-.02, 0, .15), (.20, .22, .24)), ((.02, 0, .52), (.21, .31, .22)), ((.05, 0, .74), (.17, .33, .14))])
    for i in range(6): a = i * 1.05; b += limb([((.20 * math.cos(a), .20 * math.sin(a), -.5), .11), ((.48 * math.cos(a + .3), .48 * math.sin(a + .3), -.80), .09), ((.72 * math.cos(a + .5), .72 * math.sin(a + .5), -1.1), .05)])
    mark = lambda p, n: max(.9 * smooth(.055, .02, abs(V((p.x - .17, p.y, p.z - .55)).length - .115)) * (n.x > .1), .75 * smooth(.05, .015, abs(math.sin(p.z * 5 + math.atan2(p.y, p.x) * 2))) * smooth(-.6, .3, p.z) * smooth(.75, .5, p.z))
    take(solid(b, .026, 3, .35), 'x', lambda p, n: root(p, n), 7, mark=mark); take_tufts([(V((.2 * math.cos(a), .2 * math.sin(a), rnd.uniform(-.5, .2))), V((math.cos(a), math.sin(a), -.8)), rnd.uniform(.12, .3), .012, .4) for a in (rnd.uniform(0, math.tau) for _ in range(50))], lambda v, i: mix(ROOT, ROOTD, v), 0); pack('hand_palm')
    take(solid(limb([((0, 0, 0), .105), ((.02, 0, .22), .085), ((-.01, 0, .44), .095)]), .015, 3, .4), 'x', lambda p, n: root(p * 1.8, n), 7, mark=TIGHT); pack('hand_finger')
    take(solid(limb([((0, 0, 0), .092), ((.01, 0, .20), .070), ((.05, 0, .40), .040), ((.12, 0, .54), .010)]), .012, 3, .4), 'x', lambda p, n: mix(root(p * 1.8, n), BONEC, smooth(.34, .5, p.z)), 7, mark=TIGHT); pack('hand_tip')


def ways():
    """What carries the wolf here: a root, a piece of darkness, a husk that will not hold, a cradle, a boat."""
    w = 3.2; b = []
    for i in range(15): x = -w / 2 + .1 + (w - .2) * i / 14; b += [((x, .16 * math.sin(x * 1.9), -.28), (.22, .42, .26)), ((x, -.30 + .12 * math.cos(x * 2.3), -.18), (.20, .30, .15)), ((x, .34 * math.cos(x * 1.4), -.20), (.20, .26, .15))]
    b += limb([((1.2, .3, -.3), .15), ((1.8, .7, -.25), .10), ((2.4, 1.0, .1), .03)]) + limb([((-1.1, -.3, -.4), .17), ((-1.7, -.5, -.8), .10), ((-1.9, -.3, -1.4), .03)]) + limb([((.3, .2, -.4), .14), ((.5, .5, -1.0), .08), ((.3, .4, -1.7), .02)])
    o = solid(b, .036, 3, .25)
    for v in o.data.vertices: v.co.z = min(v.co.z, .012 * math.sin(v.co.x * 8) * math.cos(v.co.y * 7))
    take(o, 'x', lying, 8, mark=lambda p, n: veins(2.1, .55, .05)(p, n) * (n.z < .75)); threads((0, 0, -.35), 150, (1.4, .4), .8, .012); pack('rootway')
    # a slab of dark: flat above, torn beneath
    b = []
    for i in range(17): x = -1.32 + 2.64 * i / 16; k = 1 - (x / 1.55) ** 2; b += [((x, 0, -.13), (.20, .55 + .28 * k, .12)), ((x, rnd.uniform(-.3, .3), -.26 - .22 * k * rnd.random()), (.16, .30, .16 + .20 * k))]
    o = solid(b, .036, 3, .2)
    for v in o.data.vertices: v.co.z = min(v.co.z, .008 * math.sin(v.co.x * 9))
    take(o, 'x', lambda p, n: INK, 0, mark=TIGHT)
    take_tufts([(V((rnd.uniform(-1.4, 1.4), rnd.choice((-1, 1)) * rnd.uniform(.2, .75), -.10)), V((rnd.uniform(-.4, .4), rnd.uniform(-.3, .3), -1)), rnd.uniform(.3, .95), .055, .1) for _ in range(170)], lambda v, i: INK, 0); pack('shade')
    # a husk: dry skin of a root with nothing in it
    b = []
    for i in range(10): x = -.86 + 1.72 * i / 9; b += [((x, rnd.uniform(-.06, .06), -.13), (.20, .62, .13)), ((x, rnd.uniform(-.3, .3), -.24), (.18, .30, .10))]
    o = solid(b, .03, 3, .25)
    for v in o.data.vertices: v.co.z = min(v.co.z, .012 * math.sin(v.co.x * 11) * math.cos(v.co.y * 9))
    cr = lambda p: smooth(.030, .010, min(abs(p.x - x0 - .10 * math.sin(p.y * 8 + x0 * 9)) for x0 in (-.52, .02, .50)))
    take(o, 'x', lambda p, n: mix(mix(lin('5a4a44'), lin('d8c0a0'), smooth(-.1, .9, n.z) * (.55 + .45 * abs(math.sin(p.y * 24 + p.x * 3)))), INK, cr(p)), 5, mark=lambda p, n: .7 * cr(p) * (n.z > .3)); threads((0, 0, -.18), 70, (.8, .5), .4, .014, -1, (ROOTD, lin('bba488'))); pack('husk')
    # a cradle woven of rootlets
    rim = lambda k, z: [(1.34 * k * math.cos(a), .80 * k * math.sin(a), z + .05 * math.cos(a * 2)) for a in (i / 40 * math.tau for i in range(41))]
    for k, z, r in ((1.0, -.02, .055), (.97, -.13, .05), (.90, -.24, .05), (.78, -.34, .05), (.60, -.41, .05), (.36, -.45, .05)): take(tube(rim(k, z), r, 7), 'x', lying, 0, mark=TIGHT)
    for i in range(26): a = i / 26 * math.tau; take(tube([(1.36 * math.cos(a), .82 * math.sin(a), .02), (1.05 * math.cos(a + .1), .64 * math.sin(a + .1), -.24), (.30 * math.cos(a + .25), .2 * math.sin(a + .25), -.46)], [.030, .032, .024], 6), 'x', lying, 0, mark=TIGHT)
    take(ball((0, 0, -.09), (1.26, .74, .085), seg=30), 'x', lambda p, n: mix(lin('4a5a52'), lin('b8d4b0'), noise(p, 13) * smooth(-.1, .9, n.z)), 0, mark=TIGHT); pack('cradle')
    for s in (0, 1): take(tube([(.045 * math.cos(z * 9 + s * math.pi), .045 * math.sin(z * 9 + s * math.pi), z) for z in (i * .1 for i in range(21))], .034, 6), 'x', lying, 0, mark=TIGHT)
    pack('cord')   # two metres, upwards
    # a boat without a ferryman; it knows the way
    wood = lambda p, n: mix(lin('2a2434'), lin('a8949c'), smooth(-.5, .9, n.z + .5 * abs(n.y)) * (.55 + .45 * abs(math.sin(p.z * 24 + 1.5 * math.sin(p.x * 2)))))
    lip = lambda x: .10 + .30 * abs(x) ** 3.2; half = lambda x: .05 + .64 * max(0, 1 - abs(x) ** 2.6)
    def hull(u, v): x = 2 * u - 1; a = (v - .5) * math.pi; d = (.52 - .20 * abs(x) ** 3) ; return (1.62 * x * (1 - .06 * abs(math.sin(a) - 1) * 0), half(x) * math.sin(a), lip(x) - d * math.cos(a) ** .8 * (1 if abs(x) < .98 else .6))
    sheet(48, 22, hull, .05, 'x', lambda u, v, side: wood(V((3.2 * u, 0, 1.4 * v)), V((0, .8, .1))) * (.55 if side < 0 else 1), lambda u, v, side: 8, lambda u, v, side: .85 * smooth(.035, .012, abs(abs(v - .5) - .33 - .018 * math.sin(u * 60))) * (side > 0))
    take(ball((0, 0, -.045), (1.40, .60, .045), seg=34), 'x', lambda p, n: mix(lin('3a3040'), lin('b8a4a4'), .4 + .6 * abs(math.sin(p.y * 21))), 8, mark=TIGHT)
    for s in (1, -1):
        wind([(1.60 * x, s * half(x) * 1.04, lip(x) + .02) for x in (-1, -.8, -.4, 0, .4, .8, 1)], [.045] * 7, 8, lambda p, n: mix(lin('5a4c5e'), lin('d8c8c8'), smooth(-.2, .9, n.z)), 1)
        c = 1.62 * s; wind([(c * .94, 0, .22), (c * 1.07, 0, .52), (c * 1.10, 0, .88), (c * .98, 0, 1.10), (c * .84, 0, 1.02), (c * .85, 0, .88), (c * .92, 0, .90)], [.095, .080, .062, .050, .040, .028, .012], 10, wood, 8, lambda p, n: .8 * smooth(.35, .1, abs(math.sin(p.z * 11))) * (p.z > .5))
    take(ball((1.40, 0, .80), (.085, .085, .11), seg=16), 'x', flat(lin('ffe0a0')), 3); take(turned((1.40, 0, .90), (0, 0, 1), [(-.02, .10), (.02, .10), (.06, .05), (.10, .01)], 18, .01), 'x', lying, 1, mark=TIGHT); pack('lift')
    # a crest of the dark, for whatever the great shadow sends along the ground
    b = [];
    for i in range(12): u = i / 11; b += [((-.75 + 1.05 * u + .30 * u ** 3, y * .42, .05 + .95 * u ** 1.7), (.26 * (1 - .75 * u), .30, .20 * (1 - .7 * u))) for y in (-1, 0, 1)]
    take(solid(b, .04, 3, .2), 'x', lambda p, n: INK, 0, mark=TIGHT)
    take_tufts([(V((-.6 + .9 * u, rnd.uniform(-.6, .6), .15 + .9 * u ** 1.7)), V((-1, rnd.uniform(-.3, .3), .9 - u)), rnd.uniform(.25, .6), .05, .1) for u in (rnd.random() for _ in range(110))], lambda v, i: INK, 0); pack('crest')


def fires():
    """Little fires somebody has left for whoever comes after: each in an acorn, on a stalk of root."""
    def nut(at, k, name):
        x, y, z = at; shell = turned((x, y, z), (0, 0, 1), [((-.52 + .82 * i / 26) * k, max(.02, (.02 if i == 0 else .375 * math.sin(math.pi * .5 * min(1, (i / 26 / .66)) ** .72) if i < 18 else .375 - .045 * ((i - 17) / 9) ** 2)) * k) for i in range(27)], 70, .02 * k)
        def hole(p):
            a = math.atan2(p.y - y, p.x - x); h = (p.z - z) / k; f = (a * 5 / math.tau * 2 + 40) % 2 - 1; d = math.hypot(f * .24, (h + .02) * .8); return max(smooth(.115, .09, d - .05 * max(0, -h)), smooth(.03, .012, abs(h - .20 - .03 * math.sin(a * 10))), smooth(.05, .03, math.hypot(((a * 5 / math.tau * 2 + 41) % 2 - 1) * .24, h + .24)))
        take(shell, 'x', lambda p, n: mix(mix(lin('3a2620'), lin('a87848'), smooth(-.6, .9, n.z + .6 * n.x)), lin('2a1a14'), hole(p) * .7), 5, mark=lambda p, n: max(.16, hole(p)))
        take(turned((x, y, z + .26 * k), (0, 0, 1), [(-.02 * k, .38 * k), (.03 * k, .43 * k), (.14 * k, .38 * k), (.25 * k, .22 * k), (.30 * k, .06 * k), (.44 * k, .035 * k)], 34, .02 * k), 'x', lambda p, n: mix(lin('3a2c2a'), lin('a08468'), (.5 + .5 * math.sin(math.atan2(p.y - y, p.x - x) * 14 + p.z * 40 / k) * math.sin(p.z * 60 / k)) * .8 + .1), 0, mark=TIGHT)
    for i in range(5): a = i / 5 * math.tau + .3; wind([(.80 * math.cos(a), .80 * math.sin(a), -.10), (.42 * math.cos(a + .3), .42 * math.sin(a + .3), .07), (.13 * math.cos(a + .8), .13 * math.sin(a + .8), .34), (.05, 0, .72)], [.035, .075, .080, .055], 9, lambda p, n: root(p * 1.5, n), 7)
    for s in (1, -1): wind([(.02 - .10 * s, .04 * s, .60), (.02 - .22 * s, .30 * s, .74), (.02 - .30 * s, .34 * s, 1.10), (.02 - .20 * s, .22 * s, 1.52), (0, .02 * s, 1.74)], [.060, .052, .046, .040, .030], 9, lambda p, n: root(p * 1.5, n), 7)
    nut((.02, 0, 1.18), .80, 'fire')
    for i in range(5): a = i * 1.4; pinion((.6 * math.cos(a), .6 * math.sin(a), .0), (math.cos(a), math.sin(a), 1.1), (-math.sin(a), math.cos(a), 0), .28, .07, 'x', lambda u, v, side: mix(lin('2a5a52'), lin('a8f0c8'), v), .02, 6)
    pack('fire')
    nut((0, 0, 0), .95, 'lamp'); wind([(0, 0, .60), (.10, 0, .95), (-.06, .25, 1.6), (.02, .8, 2.3)], [.030, .040, .055, .075], 8, lambda p, n: root(p * 1.5, n), 7); pack('lamp')


def growth():
    """The country itself."""
    # a pillar: three strands that hold the world up. It goes on above whatever one can see
    rnd.seed(23); b = []
    for j in range(3):
        ph = j * 2.09
        b += limb([((.62 * (1 + 1.1 * max(0, 1 - z / 2.2) ** 2) * math.cos(ph + z * .34), .62 * (1 + 1.1 * max(0, 1 - z / 2.2) ** 2) * math.sin(ph + z * .34), z), .50 + .10 * math.sin(z * .9 + j) + .02 * z) for z in (-.6, .4, 1.4, 2.6, 4, 5.6, 7.4, 9.4, 11.6, 14)])
    for i in range(7): a = i * .9 + .3; b += limb([((.9 * math.cos(a), .9 * math.sin(a), .75), .24), ((1.75 * math.cos(a + .15), 1.75 * math.sin(a + .15), .18), .18), ((2.7 * math.cos(a + .35), 2.7 * math.sin(a + .35), -.15), .08)])
    take(solid(b, .085, 2, .35), 'x', lambda p, n: root(p * .55, n), 7, mark=lambda p, n: veins(.9, .8, .045)(p, n) * smooth(9, 5, p.z)); pack('pillar')
    # an arch: a root that comes out of the ground and goes back
    b = limb([((-3.1 + .1 * math.sin(i), .25 * math.sin(i * 1.3), -.5) if i == 0 else (-3.0 * math.cos(i / 10 * math.pi), .30 * math.sin(i * 1.1), 3.3 * math.sin(i / 10 * math.pi) - .2), .42 - .16 * math.sin(i / 10 * math.pi)) for i in range(11)])
    b += limb([((-1.9, .1, 2.4), .20), ((-2.6, .3, 3.3), .13), ((-2.5, .4, 4.3), .04)]) + limb([((1.2, .1, 2.9), .18), ((2.0, -.2, 3.6), .11), ((2.9, -.3, 3.7), .03)])
    take(solid(b, .055, 3, .3), 'x', lambda p, n: lying(p * .8, n), 8, mark=lambda p, n: veins(1.3, .7, .05)(p, n)); threads((0, .05, 2.95), 60, (1.5, .1), 1.1, .016); pack('arch')
    # a knot: a heap of roots that has eyes in the holes of it, or so one thinks
    rnd.seed(31); b = [((0, 0, .1), (.75, .62, .45))]
    for i in range(9): a = i * .7; b += limb([((.35 * math.cos(a), .32 * math.sin(a), .35 + .2 * rnd.random()), .19), ((.85 * math.cos(a + .2), .75 * math.sin(a + .2), .30), .15), ((1.30 * math.cos(a + .5), 1.1 * math.sin(a + .5), -.06), .07)])
    take(solid(b, .036, 3, .35), 'x', lambda p, n: root(p, n), 7, mark=veins(2.2, .7, .05)); pack('knot')
    # curls: young roots that look for something to hold
    for i in range(7):
        a = i * 2.4; r = .10 + .32 * rnd.random(); h = rnd.uniform(.6, 1.5); x, y = r * math.cos(a), r * math.sin(a); d = V((math.cos(a), math.sin(a), 0)); c = V((x, y, h)) + d * .16; pts = [V((x, y, -.1)), V((x, y, h * .5)) - d * .06, V((x, y, h * .9))] + [c + d * (-.16 * (1 - k / 13) * math.cos(k * .55)) + V((0, 0, .16 * (1 - k / 13) * math.sin(k * .55))) for k in range(1, 12)]
        wind(pts, [.045 * (1 - .85 * k / (len(pts) - 1)) + .004 for k in range(len(pts))], 7, lambda p, n, h=h: mix(mix(ROOTD, ROOTL, smooth(-.4, .9, n.z + n.x * .4)), SOULC, .55 * smooth(h * .85, h * 1.1, p.z)), 7, lambda p, n, h=h: .5 * smooth(h * .9, h * 1.12, p.z), 2)
    pack('curl')
    # caps with light under them
    for i, (x, y, r, h) in enumerate(((0, 0, .26, .62), (.32, .10, .17, .40), (-.27, .12, .15, .34), (.10, -.26, .12, .22), (-.16, -.20, .09, .15))):
        take(tube([(x, y, -.05), (x + .03, y, h * .5), (x, y, h)], [r * .24, r * .15, r * .18], 10), 'x', lambda p, n: mix(lin('6a6a8a'), lin('e0e6f4'), smooth(-.4, .8, n.z + n.x)), 0, mark=TIGHT)
        take(turned((x, y, h), (0, 0, 1), [(-.02 * r, r * .20), (-.10 * r, r * .75), (-.22 * r, r), (-.12 * r, r * 1.04), (.30 * r, r * .78), (.62 * r, r * .36), (.72 * r, .01)], 30, .01), 'x', lambda p, n: mix(lin('3a3a78'), lin('b8a8f0'), smooth(-.2, .9, n.z)), 5, mark=lambda p, n, x=x, y=y, h=h, r=r: max(smooth(-.2, -.5, n.z), .8 * smooth(.8, .92, abs(math.sin(math.atan2(p.y - y, p.x - x) * 4) * math.sin((p.z - h) / r * 9)))))
    pack('caps')
    # bells: flowers that ring when a soul goes by
    for i in range(6):
        a = i * 2.4 + .4; r = .16 + .22 * rnd.random(); h = rnd.uniform(.65, 1.2); x, y = r * math.cos(a), r * math.sin(a); e = V((x * 2.5, y * 2.5, h * .86)); wind([(x * .4, y * .4, -.05), (x, y, h * .6), (x * 1.8, y * 1.8, h), e], [.016, .014, .011, .008], 6, lambda p, n: mix(lin('1c4a48'), lin('7ac8a8'), smooth(-.2, .9, p.z)), 0)
        o = turned(e, (0, 0, -1), [(0, .02), (.03, .055), (.09, .075), (.15, .085), (.19, .125)], 18, .006); take(o, 'x', lambda p, n, e=e: mix(SOULV, lin('f4f0ff'), smooth(0, -.18, (p - e).z)), 3); 
        for k in range(3): b_ = a + k * 2.1; pinion((x * .4, y * .4, 0), (math.cos(b_), math.sin(b_), 1.0), (-math.sin(b_), math.cos(b_), 0), .42, .045, 'x', lambda u, v, side: mix(lin('123a3a'), lin('5ab098'), v), .02, 7)
    pack('bells')
    # stones the river has turned over for a very long time
    for i in range(7):
        a = i * 2.4; r = .55 * math.sqrt(i / 7); s = .34 - .03 * i; take(solid([((r * math.cos(a), r * .8 * math.sin(a), s * .35), (s * 1.25, s, s * .72))], .03, 1), 'x', lambda p, n: mix(lin('2c3240'), lin('a8b0c0'), smooth(-.3, .95, n.z)), 5, mark=lambda p, n, i=i: .8 * (i in (0, 2)) * smooth(.022, .009, abs(math.sin(V((p.x, p.y, 0)).length * 13)) * .1) * (n.z > .4))
    pack('stones')
    # a tress that hangs from above: three metres down from its joint
    for i in range(9): x = (i - 4) * .22 + rnd.uniform(-.08, .08); l = rnd.uniform(1.4, 3.4); y = rnd.uniform(-.25, .25); wind([(x, y, .4), (x + .08, y, -l * .35), (x - .05, y + .05, -l * .7), (x + .03, y, -l)], [.055, .040, .026, .005], 7, lambda p, n: root(p * 1.6, n), 0)
    threads((0, 0, .1), 70, (1.0, .25), 1.9, .013)
    for i in range(len(kit.UV)):
        if kit.UV[i][1] == 0: kit.UV[i] = (min(.75, max(0, -kit.P[i].z) * .24), 0)
    for i in range(8): part(ball((rnd.uniform(-.9, .9), rnd.uniform(-.2, .2), -rnd.uniform(.5, 2.4)), (.030, .030, .045), seg=8), mat('iris', '8affea'), 'x')
    pack('tress')
    # reeds of silver by the water
    dabs([(V((rnd.gauss(0, .22), rnd.gauss(0, .18), -.05)), V((rnd.uniform(-.28, .28), rnd.uniform(-.25, .25), 1)), rnd.uniform(.7, 1.6), .020, .25) for _ in range(46)], lambda v, i: mix(lin('1c2c3c'), lin('b8d0dc'), v))
    for i in range(7): x, y, h = rnd.gauss(0, .2), rnd.gauss(0, .15), rnd.uniform(1.0, 1.5); take(tube([(x, y, 0), (x, y, h)], [.010, .008], 5), 'x', flat(lin('5a7480')), 0, mark=TIGHT); take(ball((x, y, h), (.032, .032, .12), seg=10), 'x', flat(lin('d8c8ff')), 3)
    for i in range(len(kit.UV)):
        if kit.UV[i][1] == 0: kit.UV[i] = (min(.6, max(0, kit.P[i].z) * .35), 0)
    pack('reeds')


def bars():
    """What stands across the way: nine pines that grow downwards from the world above, and roots that have folded their fingers."""
    rnd.seed(47); trunk = [(0, 0, -.3), (.05, 0, 1.4), (-.06, .04, 3.4), (.05, .02, 5.4), (0, 0, 7.6), (.05, 0, 9.4)]; take(tube(trunk, [.30, .22, .20, .17, .13, .05], 14), 'x', lambda p, n: mix(lin('4a4458'), lin('d8d2de'), (.5 + .5 * abs(math.sin(math.atan2(p.y, p.x) * 6 + 2 * math.sin(p.z * 1.5)))) * smooth(-.6, .8, n.x + .3)) * (.7 + .3 * noise(p, 7)), 7, mark=lambda p, n: .9 * max(smooth(.05, .02, abs(V((p.x * 0, p.y * 1.5, p.z - 1.62)).length - .11)), smooth(.035, .015, abs(p.z - 1.22 - .03 * math.sin(math.atan2(p.y, p.x) * 8)))) * (n.x > .15))
    for i in range(6): a = i / 6 * math.tau; take(tube([(.16 * math.cos(a), .16 * math.sin(a), .25), (.40 * math.cos(a), .40 * math.sin(a), .02), (.72 * math.cos(a + .2), .72 * math.sin(a + .2), -.12)], [.11, .08, .03], 7), 'x', lambda p, n: root(p, n), 0, mark=TIGHT)
    for i in range(12): z = 4.6 + i * .40; a = i * 2.4; r = 1.5 - .09 * i; q = (r * math.cos(a), r * math.sin(a), z + .3); take(tube([(.02, 0, z), (q[0] * .5, q[1] * .5, z + .08), q], [.05, .035, .010], 6), 'x', flat(lin('8a8094')), 0, mark=TIGHT); leaves(q, 260, .34, .62, (lin('1a4a5a'), lin('a8e8e0')), .45, .11); leaves((q[0] * .5, q[1] * .5, z + .25), 80, .30, .45, (lin('1a4a5a'), lin('a8e8e0')), .45, .11)
    soft(.08, None); pack('pine')
    rnd.seed(12); b = []
    for i in range(9): y = (i - 4) * .30; k = (-1) ** i; b += limb([((.12 * k, y, -.4), .20), ((.16 * k, y + .18 * k, 1.0), .15), ((-.14 * k, y - .20 * k, 2.3), .14), ((.12 * k, y + .22 * k, 3.6), .13), ((-.10 * k, y - .12 * k, 5.0), .15), ((0, y, 6.4), .19)])
    b += limb([((.10, -1.4, 1.5), .11), ((.24, 0, 1.75), .13), ((.10, 1.4, 1.5), .11)]) + limb([((.10, -1.4, 3.0), .10), ((.24, 0, 2.8), .12), ((.10, 1.4, 3.0), .10)])
    take(solid(b, .045, 3, .3), 'x', lambda p, n: root(p * 1.2, n), 7, mark=lambda p, n: max(veins(1.7, .8, .06)(p, n), .9 * smooth(.045, .02, abs(V((0, p.y, p.z - 2.28)).length - .30)) * (n.x > 0))); pack('bars')


def key():
    """The fourth one. An oak leaf for a bow, and teeth like the roots of a tooth."""
    gold = lin('ffce6a'); wind([(.0, .11 * math.cos(a) * (1 + .16 * math.cos(6 * a)), .30 + .12 * math.sin(a) * (1 + .16 * math.cos(6 * a))) for a in (i / 24 * math.tau for i in range(25))], [.022] * 25, 7, flat(gold), 3, None, 2)
    take(tube([(0, 0, .18), (0, 0, -.28)], .026, 8), 'x', flat(gold), 3)
    for z, l in ((-.26, .13), (-.18, .08), (-.10, .11)): wind([(0, 0, z), (0, l * .6, z - .01), (0, l, z - .05)], [.024, .018, .006], 7, flat(gold), 3)
    pack('key')


ALL = {'mare': mare, 'moth': moth, 'hand': hand, 'ways': ways, 'fires': fires, 'growth': growth, 'bars': bars, 'key': key}
for n in (WANT[1:] or ALL): ALL[n]()
