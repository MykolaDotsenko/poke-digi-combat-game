"""What stands and lives in the crown of the Oak: run by tools/build_steppe.py -- vyrii, inside its own names.
Everything up here is lit from two sides: gold from the sun, blue from the clouds. Whoever has no light of his own is made of night.
"""
import runpy
WOODS = runpy.run_path(os.path.join(HERE, 'forest_things.py'), {**{k: v for k, v in globals().items() if not k.startswith('__')}, 'WANT': ['x', 'common']})
leaves, dabs, soft = WOODS['leaves'], WOODS['dabs'], WOODS['soft']
for o in list(OUT):
    if o.name not in ('grain', 'feather'): OUT.remove(o); bpy.data.objects.remove(o)
rnd.seed(29)
flat = lambda c: lambda p, n: c
BARKD, BARKM, BARKL, MOSSY, GOLDD, GOLD, HONEY, LEAFG, LEAFY, NIGHT, DUSK, ASHY, CHAR = map(lin, ('3a2a2c', '7c5c48', 'd2ab7c', '8ea24a', '8a5418', 'e8a83a', 'ffdc84', '3f7a3a', 'c8d060', '080a18', '2a3160', '6d6a78', '1e1a20'))
AUTUMN = ((lin('7a3a14'), lin('f0a83c')), (lin('4a6a24'), lin('d8d860')), (lin('8a2e18'), lin('f08a4a')))


def bark(p, n, lie=False):
    """Old oak: deep furrows, moss on whatever looks up."""
    a = p.y * 13 + 2 * math.sin(p.x * 1.6) + p.z * 6 if lie else math.atan2(p.y, p.x) * 6 + p.z * 1.6 + 1.8 * noise(p, 2.1); g = .5 + .5 * math.sin(a)
    c = mix(BARKD, mix(BARKM, BARKL, smooth(.0, .95, n.z * .6 + n.x * .3 + .2)), .2 + .8 * g ** 1.3) * (.84 + .28 * noise(p, 10)); return mix(c, MOSSY * (.75 + .4 * noise(p, 21)), .85 * smooth(.35, .9, n.z + .35 * noise(p, 3.3) - .15))


along = lambda p, n: bark(p, n, True)
CARVE = lambda p, n: 0


def curve(pts, n=5):
    q = [V(p) for p in pts]; q = [q[0] * 2 - q[1]] + q + [q[-1] * 2 - q[-2]]; out = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1:i + 3]
        for k in range(n): t = k / n; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [q[-2]]


def wind(pts, rs, k, colour, kind, mark=None, n=5):
    """A bent bough whose rings never twist."""
    q = curve(pts, n); r = [rs[min(len(rs) - 1, i // n)] + (rs[min(len(rs) - 1, i // n + 1)] - rs[min(len(rs) - 1, i // n)]) * (i % n) / n for i in range(len(q))]; vs, fs = [], []
    way = [(q[min(i + 1, len(q) - 1)] - q[max(0, i - 1)]).normalized() for i in range(len(q))]; side = way[0].orthogonal().normalized()
    for p, d, w in zip(q, way, r): side = (side - d * side.dot(d)).normalized(); up = d.cross(side); vs += [tuple(p + (side * math.cos(a) + up * math.sin(a)) * w) for a in (i / k * math.tau for i in range(k))]
    for i in range(len(q) - 1): fs += [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for j in range(k)]
    fs += [tuple(reversed(range(k))), tuple(range(len(vs) - k, len(vs)))]; me = bpy.data.meshes.new('w'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('w', me); bpy.context.collection.objects.link(o); take(o, 'x', colour, kind, mark=mark or TIGHT)


def turned(*a, **k):
    o = lathe(*a, **k); del o['along']; return o


def spray(at, n, size, spread, tone=None, f=.5): leaves(at, n, size, spread, tone or AUTUMN[rnd.randrange(3)], f, .24)


def places():
    """Where one rests, stands and swings: a nest, a bough, a dry twig, a cradle of willow, a leaf that rises."""
    # the nest: woven, with three eggs that glow and two who look over the rim
    for i in range(120):
        a = rnd.uniform(0, math.tau); h = rnd.random(); r = .52 + .24 * h + rnd.uniform(-.05, .05); l = rnd.uniform(.5, 1.2); z = .74 + .34 * h
        take(tube([(r * math.cos(a + l * t), r * math.sin(a + l * t), z + .06 * math.sin(t * 5 + i)) for t in (0, .33, .66, 1)], [.020, .026, .022, .006], 5), 'x', (lambda p, n, s=rnd.random(): mix(BARKD, mix(BARKM, HONEY, s * .7), smooth(-.5, .8, n.z + .3))), 4, mark=lambda p, n: 0)
    take(ball((0, 0, .84), (.56, .56, .14), seg=24), 'x', lambda p, n: mix(BARKD, GOLDD, noise(p, 17)), 0, mark=TIGHT)
    for x, y in ((.12, -.18), (-.18, -.02), (.10, .2)): take(ball((x, y, 1.02), (.13, .13, .17), (.2, .3, 0), seg=16), 'x', lambda p, n: mix(lin('cfe6e0'), lin('ffffff'), noise(p, 30)), 5, mark=lambda p, n: 1)
    take(tube([(0, 0, -.3), (.03, 0, .2), (0, 0, .7)], [.26, .17, .24], 12), 'x', bark, 7, mark=TIGHT)
    for i in range(5): a = i / 5 * math.tau + .4; wind([(0, 0, .25), (.35 * math.cos(a), .35 * math.sin(a), .45), (.66 * math.cos(a), .66 * math.sin(a), .80), (.78 * math.cos(a + .2), .78 * math.sin(a + .2), 1.18)], [.10, .075, .055, .012], 8, bark, 7)
    for i in range(7): a = i * .9; spray((.78 * math.cos(a), .78 * math.sin(a), .82), 16, .22, .16)
    for s in (1, -1):   # two of last summer's young ones
        c = V((.40, .34 * s, 1.10)); tint = lin('4a8ac8') if s > 0 else lin('d8884a')
        take(solid([(c, (.13, .11, .13)), (c + V((.05, 0, .13)), (.095, .09, .09))], .012, 3, .7), 'x', lambda p, n, c=c, tint=tint: mix(tint * (.7 + .5 * smooth(-.5, .9, n.z)), lin('fff2dc'), smooth(.03, .10, p.x - c.x) * smooth(.12, .02, p.z - c.z)), 0, mark=TIGHT); take(tube([tuple(c + V((.13, 0, .13))), tuple(c + V((.21, 0, .115)))], [.026, .003], 7), 'x', flat(lin('f0a838')), 1)
        for k in (1, -1): part(ball(c + V((.115, .055 * k, .155)), (.020, .016, .022), seg=10), mat('dark', '101018'), 'x')
    pack('nest')
    # a bough to stand on: flat above, living below
    w = 3.2; b = []
    for i in range(15): x = -w / 2 + .1 + (w - .2) * i / 14; b += [((x, .10 * math.sin(x * 1.9), -.30), (.22, .46, .28)), ((x, -.28 + .1 * math.cos(x * 2.3), -.18), (.20, .32, .15)), ((x, .30 * math.cos(x * 1.4), -.20), (.20, .28, .15))]
    b += limb([((1.1, -.2, -.35), .17), ((1.8, -.7, -.5), .10), ((2.3, -1.3, -.3), .03)]) + limb([((-1.0, .2, -.4), .18), ((-1.7, .6, -.7), .11), ((-2.2, 1.1, -.7), .03)])
    o = solid(b, .036, 3, .25)
    for v in o.data.vertices: v.co.z = min(v.co.z, .012 * math.sin(v.co.x * 8) * math.cos(v.co.y * 7))
    take(o, 'x', along, 8, mark=TIGHT)
    for x, y, z in ((2.1, -1.1, -.3), (1.7, -.8, -.55), (-1.9, .9, -.7), (-.6, -.6, -.45), (.5, -.62, -.5), (-1.5, -.55, -.35), (1.2, .6, -.4)): spray((x, y, z), 60, .34, .36)
    pack('limb')
    b = []
    for i in range(9): x = -.86 + 1.72 * i / 8; b += [((x, rnd.uniform(-.06, .06), -.12), (.20, .48, .12)), ((x, rnd.uniform(-.2, .2), -.2), (.18, .26, .10))]
    o = solid(b, .03, 3, .25); cr = lambda p: smooth(.030, .010, min(abs(p.x - x0 - .10 * math.sin(p.y * 8 + x0 * 9)) for x0 in (-.52, .02, .50)))
    for v in o.data.vertices: v.co.z = min(v.co.z, .012 * math.sin(v.co.x * 11) * math.cos(v.co.y * 9))
    take(o, 'x', lambda p, n: mix(mix(lin('6a625e'), lin('e4dccb'), smooth(-.1, .9, n.z) * (.55 + .45 * abs(math.sin(p.y * 22 + p.x * 2)))), CHAR, cr(p)), 5, mark=lambda p, n: .5 * cr(p) * (n.z > .3))
    for s in (1, -1): take(tube([(.8 * s, 0, -.12), (1.15 * s, .12, -.02), (1.45 * s, .05, .16)], [.08, .045, .008], 7), 'x', flat(lin('a89e92')), 5, mark=lambda p, n: 0)
    pack('twig')
    rim = lambda k, z: [(1.32 * k * math.cos(a), .78 * k * math.sin(a), z + .05 * math.cos(a * 2)) for a in (i / 40 * math.tau for i in range(41))]
    for k, z in ((1.0, -.02), (.97, -.12), (.90, -.22), (.78, -.31), (.58, -.38)): take(tube(rim(k, z), .05, 7), 'x', along, 0, mark=TIGHT)
    take(ball((0, 0, -.10), (1.24, .72, .095), seg=30), 'x', lambda p, n: mix(GOLDD, HONEY, noise(p, 13) * smooth(-.1, .9, n.z)), 4, mark=TIGHT)
    for i in range(9): a = i * .7; spray((1.3 * math.cos(a), .78 * math.sin(a), -.12), 26, .22, .2)
    pack('cradle')
    for s in (0, 1): take(tube([(.04 * math.cos(z * 8 + s * math.pi), .04 * math.sin(z * 8 + s * math.pi), z) for z in (i * .1 for i in range(21))], .03, 6), 'x', along, 0, mark=TIGHT)
    for i in range(5): spray((.05, 0, .2 + i * .4), 7, .15, .08)
    pack('cord')
    # a great oak leaf that a warm breath carries up and down
    edge = lambda u: .15 + .62 * math.sin(math.pi * min(1, .06 + .94 * u)) ** .75 * (1 + .24 * math.cos(u * 25))
    def blade(u, v): x = v; w = edge(x) * (1 if 0 < v < 1 else .1); s = (u - .5) * 2; return (-1.45 + 2.9 * x, s * w, -.03 + .16 * abs(s) ** 2.4 - .10 * math.sin(math.pi * x) + .20 * max(0, abs(x - .5) * 2 - .8))
    vein = lambda u, v: max(smooth(.045, .015, abs(u - .5)), .8 * smooth(.10, .04, abs(((v * 9 - abs(u - .5) * 5) % 1) - .5) * 1.0) * (abs(u - .5) < .45))
    sheet(60, 18, blade, .05, 'x', lambda u, v, side: mix(mix(LEAFG, LEAFY, .4 + .6 * v) * (1 if side > 0 else .7), HONEY, vein(u, v) * .7), lambda u, v, side: 5, lambda u, v, side: .8 * vein(u, v)); take(tube([(-1.4, 0, .1), (-1.75, 0, .02), (-2.1, .08, .22)], [.05, .045, .06], 8), 'x', along, 0, mark=TIGHT); pack('lift')


def clouds():
    """A piece of cloud one can stand on for a moment, and a bird of the great flight."""
    rnd.seed(41); b = [((x, y * .42, -.34 - .05 * abs(x)), (.42, .42, .32)) for x in (-1.05, -.62, -.2, .22, .64, 1.05) for y in (-1, 0, 1)]
    for i in range(20): a = i * 2.4; r = math.sqrt((i + .5) / 20); b.append(((1.42 * r * math.cos(a), .78 * r * math.sin(a), -.38 - .34 * rnd.random() * (1 - r)), .20 + .20 * rnd.random()))
    o = solid(b, .05, 2, .5)
    for v in o.data.vertices: v.co.z = v.co.z if v.co.z < -.04 else -.04 + (v.co.z + .04) * .25
    take(o, 'x', lambda p, n: mix(lin('7f93c4'), lin('ffffff'), smooth(-.9, .6, n.z)), 0, mark=TIGHT); pack('cloud')
    # one bird; its wings are along Y, so whoever draws it can beat them
    take(solid([((0, 0, 0), (.20, .085, .085)), ((.17, 0, .03), (.085, .065, .065)), ((-.2, 0, .0), (.14, .05, .035))], .018, 2, .6), 'x', lambda p, n: mix(lin('fff4dc'), lin('5a78b0'), smooth(-.2, .5, n.z)), 0, mark=TIGHT); take(tube([(.24, 0, .03), (.33, 0, .02)], [.018, .002], 6), 'x', flat(lin('f0a030')), 1)
    for s in (1, -1): part(ball((.215, .05 * s, .055), .012, seg=6), mat('dark', '101018'), 'x')
    for s in (1, -1):
        def w(u, v, s=s): return (.13 - .02 * v - (u) * (.26 - .16 * v) - .16 * v * v, s * (.04 + .62 * v), .03 + .05 * math.sin(math.pi * u) * (1 - v))
        sheet(8, 3, w, .012, 'x', lambda u, v, side: mix(lin('6a8ac4'), lin('fff0d0') if u < .5 else lin('32466e'), .25 + .7 * v), lambda u, v, side: 0, lambda u, v, side: 0, 0)
    def t(u, v): return (-.28 - .30 * v, (u - .5) * (.06 + .26 * v), .01 - .06 * v * math.cos((u - .5) * 6))
    sheet(4, 4, t, .01, 'x', lambda u, v, side: mix(lin('5a78b0'), lin('2a3a60'), v), lambda u, v, side: 0, lambda u, v, side: 0, 0); pack('bird')


def doors():
    """The door of Vyrii: two leaves of one oak board, a frame that is still growing, four locks on four roots."""
    def suns(p, w):   # what is carved into a leaf of the door: a sun, birds under it, the four roads
        d = V((0, p.y - w / 2, p.z - 4.3)); r = d.length; a = math.atan2(d.z, d.y); s = max(smooth(.035, .015, abs(r - .42)), smooth(.03, .012, abs(r - .30)), smooth(.12, .05, abs(math.sin(a * 6))) * (.50 < r < .80))
        for k in range(3):
            q = p.z - 3.05 + k * .42; y = (p.y - w / 2) + (k % 2 - .5) * .2; s = max(s, smooth(.03, .012, abs(q - .22 * abs(math.sin(y * 3.6)) + .1)) * (abs(y) < .72))
        return max(s, smooth(.03, .012, abs(p.z - .62)), smooth(.03, .012, abs(p.z - 5.35)), smooth(.05, .02, abs(math.sin(p.y * 5.2) * math.sin(p.z * 5.2))) * (.72 < p.z < 1.72))
    w = 2.05; b = [((0, y, z), (.12, .20, .30)) for y in (.2, .5, .8, 1.1, 1.4, 1.7, 1.86) for z in (i * .3 + .25 for i in range(20)) if z < 5.7 + .75 * (1 - y / w) ** .5 * 1.0 + .2]
    o = solid(b, .035, 2, .45); take(o, 'x', lambda p, n: mix(lin('5a3420'), lin('c88a4c'), smooth(-.4, .9, abs(n.x) * .6 + n.z * .5) * (.55 + .45 * abs(math.sin(p.y * 11 + .7 * math.sin(p.z * 1.4))))) * (.84 + .25 * noise(p, 8)), 5, mark=lambda p, n: suns(p, w) * (abs(n.x) > .4))
    for z in (.95, 3.0, 5.0): take(tube([(-.15, .05, z), (-.16, 1.0, z), (-.15, 1.6, z + .1)], [.06, .05, .02], 8), 'x', flat(lin('c8963c')), 2); take(tube([(.15, .05, z), (.16, 1.0, z), (.15, 1.6, z + .1)], [.06, .05, .02], 8), 'x', flat(lin('c8963c')), 2)
    for s in (1, -1): wind([(.17 * s, 1.80, 2.6), (.26 * s, 1.80, 2.5), (.26 * s, 1.80, 2.15), (.17 * s, 1.80, 2.05)], [.04] * 4, 8, flat(lin('f0c860')), 2)
    pack('door')
    # the frame: two trunks that lean to each other and hold hands
    for s in (1, -1):
        wind([(.1, 3.3 * s, -.6), (-.05, 2.75 * s, .6), (.08, 2.45 * s, 2.2), (-.06, 2.55 * s, 4.0), (.05, 2.3 * s, 5.6), (0, 1.2 * s, 6.9), (.05, -.2 * s, 7.35)], [.72, .50, .42, .40, .40, .34, .20], 14, bark, 7, lambda p, n: .8 * smooth(.05, .02, abs(math.sin(p.z * 1.7 + math.atan2(p.x, p.y) * 2))) * smooth(.8, 1.6, p.z) * smooth(6.4, 5, p.z) * (.5 + .5 * noise(p, 5)))
        for i in range(4): a = i * .8 - 1.1; wind([(0, 2.8 * s, .5), (.7 * math.cos(a), (2.9 + .5 * math.sin(a)) * s, .15), (1.5 * math.cos(a), (3.0 + 1.1 * math.sin(a)) * s, -.25)], [.26, .19, .06], 9, bark, 7)
        wind([(0, 2.4 * s, 5.2), (.2, 3.4 * s, 6.2), (.1, 4.4 * s, 6.6)], [.24, .15, .03], 9, bark, 7)
        for y, z in ((2.6, 6.4), (3.5, 6.5), (4.3, 6.7), (1.4, 7.4), (.4, 7.8), (2.0, 7.2)): spray((rnd.uniform(-.3, .3), y * s, z), 130, .36, .75)
    pack('frame')
    # a lock on a root: an old iron fruit
    wind([(-.5, .2, -.3), (-.1, .06, .3), (0, 0, .75), (.05, 0, 1.05)], [.22, .15, .12, .15], 10, bark, 7)
    take(solid([((0, 0, 0 + 1.32), (.17, .30, .30)), ((0, 0, 1.18), (.16, .26, .22))], .022, 3, .6), 'x', lambda p, n: mix(lin('5a4a34'), lin('e0b45c'), smooth(-.5, .9, n.z + .5 * abs(n.x)) * (.75 + .3 * noise(p, 19))), 5, mark=lambda p, n: max(smooth(.055, .035, math.hypot(p.y, p.z - 1.36)), smooth(.03, .018, abs(p.y) + .25 * (p.z - 1.12)) * (1.10 < p.z < 1.36), .8 * smooth(.022, .010, abs(math.hypot(p.y, p.z - 1.30) - .215))) * (abs(n.x) > .35))
    wind([(0, .19, 1.52), (0, .21, 1.80), (0, .10, 1.98), (0, -.10, 1.98), (0, -.21, 1.80), (0, -.19, 1.52)], [.05] * 6, 10, flat(lin('c8d0dc')), 2); spray((0, .1, 1.0), 30, .2, .22); pack('lock')
    # golden apples that ring: a whole little branch from above, and what lies across the way until they have rung
    wind([(0, 0, 3.4), (.05, .1, 2.6), (0, 0, 2.05)], [.07, .045, .022], 8, bark, 7)
    take(turned((0, 0, 1.70), (0, 0, 1), [(-.36, .06), (-.40, .16), (-.30, .32), (-.10, .42), (.10, .43), (.26, .36), (.35, .22), (.33, .09), (.26, .02)], 34, .02), 'x', lambda p, n: mix(lin('c8641c'), lin('ffd45a'), smooth(-.6, .8, n.z + .5 * n.x)), 5, mark=lambda p, n: max(.12, .9 * smooth(.030, .014, abs(p.z - 1.66)), .9 * smooth(.09, .04, abs(math.sin(math.atan2(p.y, p.x) * 4))) * smooth(1.34, 1.44, p.z) * smooth(1.60, 1.52, p.z)))
    for a in (.6, 2.8, 4.6): pinion((0, 0, 2.05), (math.cos(a), math.sin(a), -.1), (-math.sin(a), math.cos(a), 0), .40, .10, 'x', lambda u, v, side: mix(LEAFG, LEAFY, v), .03, 7)
    spray((0, 0, 3.1), 60, .3, .4, AUTUMN[1])
    for i in range(len(kit.UV)):
        if kit.UV[i][1] < 1: kit.UV[i] = (0, 0)
    pack('apple')
    rnd.seed(8); pts = [(-.1, -3.4, -.2), (.1, -2.0, 1.1), (-.1, -.6, 1.9), (.1, .8, 1.7), (0, 2.2, 2.5), (.1, 3.6, 3.4)]
    wind(pts, [.60, .50, .44, .38, .28, .10], 14, along, 8, lambda p, n: .7 * smooth(.05, .02, abs(math.sin(p.y * 2.3 + p.z))) * noise(p, 4))
    for y, z, l in ((-1.6, 1.4, 2.6), (-.4, 2.0, 3.1), (.7, 1.8, 2.7), (1.8, 2.4, 2.2), (-.9, 1.7, -1.6), (.2, 1.8, -1.8), (1.3, 2.1, -1.9)):
        q = [(0, y, z), (.25 * (1 if l > 0 else -1), y + .3, z + l * .5), (-.1, y + .2, z + l)]; wind(q, [.19, .12, .03], 8, bark, 7); spray(q[1], 60, .34, .5); spray(q[2], 110, .36, .62)
    pack('bough')


def beasts():
    """A grass snake that bites its own tail, a man of last year's leaves, a raven of ash, a fire that has gone out."""
    N, R = 96, .56; ring = []
    for i in range(N): a = i / N * math.tau; ring.append((R * math.cos(a), .035 * math.sin(a * 2), R * math.sin(a)))
    vs, fs, col = [], [], []; k = 12
    for i, p in enumerate(ring):
        a = i / N * math.tau; t = i / (N - 1); r = .035 + .085 * math.sin(math.pi * min(1, .10 + t * .86)) ** .7; o_, y = V((math.cos(a), 0, math.sin(a))), V((0, 1, 0))
        vs += [tuple(V(p) + (o_ * math.cos(b) + y * math.sin(b)) * r) for b in (j / k * math.tau for j in range(k))]
    for i in range(N - 1): fs += [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for j in range(k)]
    me = bpy.data.meshes.new('s'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('s', me); bpy.context.collection.objects.link(o)
    def scale(p, n):
        a = math.atan2(p.z, p.x); r = math.hypot(p.x, p.z) - R; b = math.atan2(p.y, r); s = abs(math.sin(a * 40 + b * 3)) * abs(math.sin(a * 40 - b * 3)); c = mix(lin('0e3a2c'), lin('3aa06a'), .25 + .75 * s); c = mix(c, lin('e8f0c0'), smooth(-.02, -.06, r)); return mix(c, lin('ffcf4a'), smooth(.030, .012, abs(abs(p.y) - .062)) * (r > -.03))
    take(o, 'x', scale, 1, mark=TIGHT)
    h = (R, 0, -.02); take(solid([((R, 0, .0), (.12, .115, .13)), ((R + .01, 0, .13), (.095, .10, .15)), ((R, 0, .24), (.06, .075, .07))], .014, 3, .6), 'x', lambda p, n: mix(lin('124a36'), lin('4ab87a'), noise(p, 26)) if p.x > R - .03 else lin('e8f0c0'), 1)
    for s in (1, -1): part(ball((R + .055, .085 * s, .12), (.030, .024, .036), seg=12), mat('iris', 'ffc83a'), 'x'); part(ball((R + .070, .100 * s, .128), (.010, .010, .028), seg=8), mat('dark', '100c10'), 'x'); take(ball((R - .005, .095 * s, .01), (.05, .035, .045), seg=12), 'x', flat(lin('ffb83a')), 1)
    pack('hoop')
    # ---- the leaf man ----
    leaf = lambda many, k=0: dabs(many, lambda v, i: mix(*(lambda t: (t[0], mix(t[0], t[1], .35 + .65 * ((i * .37) % 1))))(((lin('4a2414'), lin('d8762c')), (lin('5a3418'), lin('e8b04a')), (lin('3a2018'), lin('a84a24')))[i % 3]), min(1, .2 + v)), k)
    def coat(n, z0, z1, r0, r1, long):
        many = []
        for i in range(n): u = rnd.random(); a = rnd.uniform(0, math.tau); r = r0 + (r1 - r0) * u; many.append((V((r * math.cos(a), r * 1.15 * math.sin(a), z0 + (z1 - z0) * u)), V((math.cos(a) * .8 + rnd.uniform(-.4, .4), math.sin(a) * .8 + rnd.uniform(-.4, .4), -.9 + rnd.uniform(-.3, .5))), long * rnd.uniform(.7, 1.3), long * .30, .2))
        leaf(many)
    take(solid([((0, 0, .95), (.16, .20, .32)), ((0, 0, 1.2), (.17, .24, .14))], .03, 3, .6), 'x', flat(lin('3a2018')), 0, mark=TIGHT); coat(190, 1.34, .92, .15, .28, .26); coat(230, 1.0, .12, .24, .50, .30); wind([(0, 0, 1.3), (.02, .02, .7), (-.02, 0, .02)], [.05, .04, .02], 7, bark, 7)
    for i in range(len(kit.UV)):
        if kit.UV[i][1] == 0: kit.UV[i] = (min(1, max(0, 1.2 - kit.P[i].z) * .8), 0)
    pack('sere_body')
    take(solid([((0, 0, .16), (.17, .17, .19))], .02, 2, .7), 'x', flat(lin('2a1610')), 0, mark=TIGHT); many = []
    for i in range(150): d = V((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized(); many.append((V((0, 0, .17)) + V((d.x * .16, d.y * .16, d.z * .18)), V((d.x * .4 - .5, d.y, d.z * .5 + .55)), rnd.uniform(.12, .26), .05, .1))
    leaf([m for m in many if not (m[0].x > .10 and abs(m[0].z - .17) < .13 and abs(m[0].y) < .14)])
    take(solid([((.13, 0, .16), (.075, .15, .17)), ((.17, 0, .12), (.05, .09, .10))], .014, 3, .7), 'x', lambda p, n: mix(lin('8a3e18'), lin('f0b45a'), smooth(-.4, .8, n.z + n.x * .4) * (.6 + .4 * abs(math.sin(p.z * 34 - abs(p.y) * 26)))), 0, mark=TIGHT)
    for s in (1, -1): part(ball((.195, .068 * s, .195), (.022, .036, .044), (0, 0, .3 * s), seg=14), mat('dark', '140a0c'), 'x'); part(ball((.212, .068 * s, .190), (.012, .018, .024), seg=10), mat('iris', 'ffd45a'), 'x')
    wind([(.195, -.05, .07), (.212, 0, .055), (.195, .05, .07)], [.006, .010, .006], 6, flat(lin('2a1410')), 1); wind([(-.02, 0, .33), (-.05, .03, .46), (.02, .05, .55)], [.022, .015, .004], 7, bark, 0); pack('sere_head')
    wind([(0, 0, 0), (.02, .25, -.05), (.06, .52, .02)], [.035, .028, .014], 7, bark, 7); leaf([(V((rnd.uniform(-.04, .04), rnd.uniform(0, .42), rnd.uniform(-.04, .04))), V((rnd.uniform(-.6, .6), .5, rnd.uniform(-1, .3))), rnd.uniform(.16, .30), .065, .3) for _ in range(90)])
    for a in (-.5, 0, .5): take(tube([(.05, .50, .02), (.06 + .10 * a, .62, .03), (.08 + .18 * a, .72, -.01)], [.014, .010, .003], 5), 'x', bark, 0, mark=TIGHT)
    pack('sere_arm')
    many = [];
    for i in range(420): a = rnd.uniform(0, math.tau); r = .62 * math.sqrt(rnd.random()); many.append((V((r * math.cos(a), r * .9 * math.sin(a), .34 * (1 - (r / .66) ** 2) * rnd.uniform(.2, 1.0) + .02)), V((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-.1, .7))), rnd.uniform(.18, .32), .075, .3))
    leaf(many)
    for s in (1, -1): part(ball((.36, .09 * s, .24), (.02, .03, .034), seg=10), mat('iris', 'ffd45a'), 'x')
    pack('sere_heap')
    # ---- the raven ----
    def ash(p, n): return mix(mix(lin('14141c'), lin('4a4c60'), smooth(-.3, .9, n.z)), lin('ff7a2a'), .55 * smooth(.62, .98, noise(p, 9)) * smooth(.3, -.3, n.z)) * (.85 + .2 * noise(p, 34))
    take(solid([((0, 0, .02), (.34, .17, .17)), ((.22, 0, .08), (.20, .15, .16)), ((.39, 0, .17), (.145, .115, .12)), ((-.30, 0, .0), (.20, .11, .09))], .016, 3, .6), 'x', ash, 5, mark=lambda p, n: .55 * smooth(.6, .95, noise(p, 9)) * smooth(.2, -.4, n.z)); dabs([(V((.24 + rnd.uniform(-.06, .06), rnd.uniform(-.09, .09), -.03)), V((.3, rnd.uniform(-.5, .5), -1)), rnd.uniform(.08, .16), .02, .1) for _ in range(40)], lambda v, i: mix(lin('1a1a24'), lin('6a6c84'), v), 0)
    for up in (.013, -.017): take(tube([(.50, 0, .175 + up), (.62, 0, .165 + up), (.74, 0, .125 + up * .4)], [.058, .042, .004], 8), 'x', flat(lin('2a2a34') if up > 0 else lin('1a1a22')), 1)
    for s in (1, -1): part(ball((.45, .098 * s, .215), (.026, .014, .026), seg=12), mat('iris', 'ff8a3a'), 'x'); part(ball((.456, .106 * s, .215), (.011, .010, .013), seg=8), mat('dark', '100808'), 'x'); wind([(-.05, .07 * s, -.12), (-.02, .08 * s, -.24), (.06, .085 * s, -.27)], [.018, .013, .005], 6, flat(lin('3a3640')), 1)
    pack('raven_body')
    for i in range(12):
        v = i / 11; q = V((.18 - .10 * v, .04 + .62 * v, 0)); d = V((-1 + .9 * v, .12 + 1.05 * v, 0)); hot = i % 3 == 1
        pinion(q, d, (d.y, -d.x, 0), .40 + .34 * v, .062, 'x', lambda u, w, side, hot=hot: mix(mix(lin('14141c'), lin('484a5e'), .3 + .5 * u), lin('ff7a2a') if hot else lin('8a8a9a'), .8 * smooth(.80, 1, w)), .014, 7)
    take(solid(limb([((.16, .02, 0), (.07, .06, .045)), ((.18, .34, .012), (.06, .07, .038)), ((.08, .70, 0), (.035, .04, .02))]), .013, 2, .6), 'x', ash, 0, mark=TIGHT)
    for i in range(len(kit.UV)): kit.UV[i] = (min(.5, max(0, kit.P[i].y - .4)), 0)
    pack('raven_wing')
    for i in range(7): a = (i - 3) * .13; pinion((0, 0, -.004 * abs(i - 3)), (-1, a, 0), (-a, -1, 0), .52 - .05 * abs(i - 3), .05, 'x', lambda u, w, side: mix(lin('16161e'), lin('6a6c80'), w), .012, 7)
    for i in range(len(kit.UV)): kit.UV[i] = (min(.5, max(0, -kit.P[i].x) * .5), 0)
    pack('raven_tail')
    pinion((0, 0, .72), (0, 0, -1), (0, 1, 0), .74, .085, 'x', lambda u, v, side: mix(mix(lin('1a1a24'), lin('7a7c92'), .5 * (1 - v) + .3 * u), lin('ff7a2a'), smooth(.7, 1, v)), .03, 12); take(tube([(0, 0, .95), (0, 0, .4), (0, 0, -.02)], [.014, .012, .003], 6), 'x', lambda p, n: mix(lin('ff8a3a'), lin('c8c4c8'), smooth(.1, .5, p.z)), 1)
    for i in range(len(kit.UV)): kit.UV[i] = (0, 5 if kit.P[i].z < .2 else 1)
    pack('quill')
    # ---- the fire that has gone out: a lump of charred logs hugging itself ----
    b = [((0, 0, .40), (.27, .29, .30)), ((.03, 0, .68), (.24, .25, .22)), ((0, 0, .16), (.33, .34, .16))] + limb([((-.12, .1, .2), .12), ((.10, -.1, .62), .10)]) + limb([((.15, .15, .15), .11), ((-.05, .02, .75), .09)])
    cr = lambda p, n: smooth(.05, .02, abs(math.sin(p.x * 9 + 2 * math.sin(p.z * 6)) * .3 + math.sin(p.y * 10 + p.z * 7) * .3)) * (.4 + .6 * noise(p, 6))
    def face(p): return max(smooth(1.0, .8, math.hypot((p.y - .095 * s) / .055, (p.z - .70) / .070)) for s in (1, -1)) * (p.x > .1)
    take(solid(b, .026, 2, .5), 'x', lambda p, n: mix(mix(CHAR, lin('6a606a'), smooth(-.3, .9, n.z) * (.5 + .5 * noise(p, 14))), CHAR * .4, face(p)), 5, mark=lambda p, n: max(.8 * cr(p, n) * (1 - face(p)), 0))
    for s in (1, -1): part(ball((.255, .095 * s, .70), (.022, .044, .056), seg=14), mat('dark', '08060a'), 'x'); part(ball((.272, .092 * s, .71), (.014, .024, .034), seg=12), mat('iris', 'a8d8ff'), 'x')
    wind([(.27, -.05, .555), (.283, 0, .575), (.27, .05, .555)], [.008, .013, .008], 6, flat(lin('0a080c')), 1)
    for i in range(5): a = i * 1.26; wind([(.05 * math.cos(a), .05 * math.sin(a), .82), (.10 * math.cos(a), .10 * math.sin(a), .95), (.07 * math.cos(a + 1), .07 * math.sin(a + 1), 1.05 + .05 * (i % 3))], [.05, .035, .006], 7, lambda p, n: mix(CHAR, ASHY, smooth(.85, 1.05, p.z)), 5, lambda p, n: .6 * smooth(.95, 1.08, p.z))
    pack('doused_body')
    take(solid(limb([((0, 0, 0), .085), ((.06, .06, -.14), .07), ((.20, .02, -.20), .062), ((.27, -.02, -.17), .07)]), .016, 2, .6), 'x', lambda p, n: mix(CHAR, lin('6a606a'), smooth(-.3, .9, n.z)), 5, mark=lambda p, n: .6 * cr(p, n)); pack('doused_arm')


def host():
    """The one nobody has made room for: a cloak, the dark inside it, and two very long hands."""
    # the cloak stands two metres and a half; it is open in front, and whatever is inside is not made here but in the shader (kind 1.. looseness)
    def robe(u, v):
        a = .42 + u * (math.tau - .84); r = .20 + .10 * smooth(0, .12, v) + .46 * v ** 1.5; f = .05 * v * math.sin(u * 44) + .03 * v * math.sin(u * 17 + 1); rag = .10 * abs(math.sin(u * 31)) * smooth(.9, 1, v)
        return ((r + f) * math.cos(a) * .82 - .10 * v * v, (r + f) * math.sin(a), 2.16 - 2.12 * v - rag * 0 + .02 * math.sin(u * 60) * v)
    sheet(34, 72, robe, .02, 'x', lambda u, v, side: mix(lin('1c2454'), lin('7484cc'), (.25 + .75 * abs(math.sin(u * 22 + .5))) * (.30 + .45 * v)) if side > 0 else lin('05060f'), lambda u, v, side: 0, lambda u, v, side: smooth(.25, 1, v) * .8)
    take_tufts([(V((.62 * math.cos(a) * .82 - .1, .66 * math.sin(a), .16)), V((math.cos(a) * .3 + rnd.uniform(-.2, .2), math.sin(a) * .3 + rnd.uniform(-.2, .2), -1)), rnd.uniform(.10, .26), .05, .1) for a in (rnd.uniform(.45, math.tau - .45) for _ in range(110))], lambda v, i: mix(DUSK * .5, NIGHT, v), 0)
    # a mantle over the shoulders, torn by a whole winter of standing in the wind
    def cape(u, v): a = .30 + u * (math.tau - .60); r = .17 + .30 * v ** .7 + .03 * math.sin(u * 30) * v; return (r * math.cos(a) * .86 - .02, r * 1.16 * math.sin(a), 2.24 - .60 * v - .16 * v * abs(math.sin(u * 19)) - .05 * abs(math.sin(u * 53)) * v)
    sheet(14, 60, cape, .022, 'x', lambda u, v, side: mix(lin('252e66'), lin('8a9ae0'), (.4 + .6 * abs(math.sin(u * 30))) * (.25 + .5 * v)) * (1 if side > 0 else .4), lambda u, v, side: 0, lambda u, v, side: .35 * v)
    take(ball((.185, 0, 1.93), (.018, .050, .050), seg=16), 'x', flat(lin('c8d4f0')), 2); pack('cloak_robe', (0, 0, 0))
    # the inside: a plain dark body the stars are seen in
    take(solid(limb([((.0, 0, .12), (.34, .40, .14)), ((.02, 0, .9), (.27, .33, .3)), ((.02, 0, 1.7), (.17, .23, .3)), ((.0, 0, 2.15), (.11, .12, .16))]), .04, 3, .5), 'x', flat(NIGHT), 0, mark=TIGHT); pack('cloak_inside')
    # the hood: deep, with nothing in it but two lights
    def hood(u, v):
        a = (u - .5) * 2 * 2.35; r = .225 + .05 * math.sin(math.pi * v); return (.17 - .40 * v ** 1.3 + .05 * abs(a) * -.2, r * math.sin(a) * (1 - .55 * v ** 2.4), .16 + r * 1.16 * math.cos(a) * (1 - .50 * v ** 2.6) - .05 * v)
    sheet(22, 40, hood, .026, 'x', lambda u, v, side: mix(lin('232b60'), lin('8494dc'), .20 + .55 * smooth(.1, .9, abs(math.sin(v * 9 + u * 3))) * (1 - v * .4)) if side < 0 else lin('04050c'), lambda u, v, side: 0, lambda u, v, side: 0)
    wind([(.175 + .012, .232 * math.sin(a), .16 + .268 * math.cos(a)) for a in (-2.3, -1.6, -.8, 0, .8, 1.6, 2.3)], [.020] * 7, 8, flat(lin('8a9ad0')), 2)
    wind([(-.20, 0, .30), (-.36, .02, .20), (-.44, .05, -.06), (-.40, .04, -.28)], [.12, .09, .05, .006], 10, lambda p, n: mix(lin('131834'), lin('3a4680'), smooth(-.2, .9, n.z)), 0); take(ball((-.02, 0, .13), (.13, .185, .215), seg=26), 'x', flat(lin('030409')), 0, mark=TIGHT); pack('cloak_hood')
    for s in (1, -1): take(ball((.118, .072 * s, .165), (.016, .034, .020), (.35 * s, 0, 0), seg=16), 'x', flat(lin('d8eaff')), 3)
    pack('cloak_eyes')
    # a sleeve along +X from the shoulder, one metre long: whoever draws it makes it longer
    def sleeve(u, v): a = u * math.tau; r = .085 + .13 * v ** 1.6 + .014 * math.sin(u * 38) * v; return (v, math.sin(a) * r * .8, math.cos(a) * r * (1.0 if math.cos(a) > 0 else 1 + 1.3 * v ** 2) - .02 * v)
    sheet(22, 40, sleeve, .018, 'x', lambda u, v, side: mix(lin('1c2454'), lin('7e8ed8'), (.3 + .7 * abs(math.sin(u * 19))) * (.25 + .45 * v)) if side > 0 else lin('05060f'), lambda u, v, side: 0, lambda u, v, side: .5 * v * v); pack('cloak_sleeve')
    # a hand: thin, long and careful, the hand of somebody who has warmed an acorn all winter
    pale = lambda p, n: mix(lin('4a5a94'), lin('d8e4ff'), smooth(-.6, .8, n.z + .3 * n.y))
    b = [((.08, 0, 0), (.10, .085, .035)), ((.0, 0, 0), (.07, .05, .036))]
    for i, (y, l, d) in enumerate(((.068, .30, .10), (.026, .36, .02), (-.022, .35, -.04), (-.064, .28, -.12))): b += limb([((.14, y, 0), .024), ((.14 + l * .5, y + d * .4, .030), .019), ((.14 + l, y + d, -.03), .011)])
    b += limb([((.04, .07, 0), .026), ((.13, .16, .0), .021), ((.22, .19, -.03), .011)]); take(solid(b, .0095, 3, .5), 'x', pale, 1); pack('cloak_hand')
    # a star that has gone out
    take(solid([((0, 0, 0), (.20, .20, .20))] + [((d.x * .2, d.y * .2, d.z * .2), .07 + .06 * rnd.random()) for d in (V((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized() for _ in range(9))], .03, 1, .5), 'x', lambda p, n: mix(lin('10142c'), lin('6a7ab8'), smooth(-.3, .9, n.z)), 5, mark=lambda p, n: smooth(.045, .015, abs(math.sin(p.x * 14 + 2 * math.sin(p.z * 11)) * .5 + .3 * math.sin(p.y * 13)))); pack('star')


def fires():
    """The great hearth with twelve seats, and what grew out of the acorn."""
    # a bowl of roots and stones
    for i in range(15): a = i / 15 * math.tau; s = rnd.uniform(.85, 1.15); take(solid([((1.15 * math.cos(a), 1.0 * math.sin(a), .16), (.27 * s, .25 * s, .24 * s))], .035, 1, .6), 'x', lambda p, n: mix(lin('4a4654'), lin('d8ccbc'), smooth(-.5, .9, n.z)) * (.85 + .25 * noise(p, 12)), 5, mark=lambda p, n, i=i, a=a: (i % 2) * .9 * smooth(.03, .012, abs(math.hypot((p.x - 1.15 * math.cos(a)) * math.sin(a) - (p.y - math.sin(a)) * math.cos(a), p.z - .20) - .10)) * (n.z < .8))
    take(ball((0, 0, .10), (1.0, .88, .14), seg=28), 'x', lambda p, n: mix(CHAR, lin('8a3a1c'), smooth(.5, .9, noise(p, 9))), 5, mark=lambda p, n: smooth(.45, .85, noise(p, 9)))
    for i in range(7): a = i * .9; wind([(.85 * math.cos(a), .75 * math.sin(a), .12), (.40 * math.cos(a), .36 * math.sin(a), .42), (-.05 * math.cos(a), -.05 * math.sin(a), .85 + .05 * (i % 3))], [.12, .11, .07], 9, lambda p, n: mix(bark(p, n), CHAR, smooth(.9, .3, math.hypot(p.x, p.y))), 5, lambda p, n: .9 * smooth(.6, .2, math.hypot(p.x, p.y)) * smooth(.4, .8, noise(p, 13)))
    pack('hearth')
    # one seat: a stump with a back; the sign on it is the name of whoever sits there
    take(solid([((0, 0, .18), (.42, .40, .24)), ((0, 0, .38), (.38, .37, .10)), ((-.33, 0, .78), (.10, .36, .42)), ((-.36, 0, 1.18), (.08, .22, .16))], .032, 3, .45), 'x', lambda p, n: mix(bark(p, n), mix(lin('a87a4a'), lin('f0cf98'), .5 + .5 * math.sin(math.hypot(p.x, p.y) * 60)), smooth(.44, .47, p.z) * smooth(.52, .49, p.z) * smooth(.6, .9, n.z)), 5, mark=lambda p, n: (n.x > .5) * (p.z > .55) * max(smooth(.030, .014, abs(math.hypot(p.y, p.z - .92) - .155)), smooth(.028, .012, abs(p.y)) * (abs(p.z - .92) < .15), smooth(.028, .012, abs(p.z - .92)) * (abs(p.y) < .15)))
    for s in (1, -1): spray((-.38, .3 * s, .95), 26, .18, .16)
    pack('seat')
    # the acorn has a leaf: a small light one, for the night and for the day
    take(ball((0, 0, .16), (.17, .17, .21), seg=22), 'x', lambda p, n: mix(lin('6a3c1c'), lin('e0a050'), smooth(-.5, .9, n.z + n.x * .4)), 5, mark=lambda p, n: smooth(.04, .015, abs(p.y + .05 * math.sin(p.z * 22))) * (p.z > .1)); take(turned((-.10, 0, .10), (-1, 0, -.3), [(-.02, .17), (.03, .19), (.10, .13), (.14, .02)], 24, .012), 'x', lambda p, n: mix(BARKD, BARKL, noise(p, 40)), 0, mark=TIGHT)
    wind([(.02, 0, .32), (.0, .02, .55), (.04, 0, .82)], [.030, .022, .014], 8, flat(lin('8ac84a')), 5, lambda p, n: .5)
    for a, l in ((.3, .42), (3.3, .38), (1.7, .26)): pinion((.04, 0, .80), (math.cos(a), math.sin(a), .55), (-math.sin(a), math.cos(a), 0), l, .12, 'x', lambda u, v, side: mix(lin('5aa03a'), lin('d8f07a'), v), .05, 9)
    for i in range(len(kit.UV)):
        if kit.UV[i][1] == 0 and kit.P[i].z > .7: kit.UV[i] = (.35, 5)
    pack('sprout')


def growth():
    """The country itself: trunks, crowns, bushes of gold, grass-ferns, apples nobody has picked."""
    rnd.seed(61); b = limb([((.10 * math.sin(z * .5), .12 * math.cos(z * .4), z), .62 + .55 * max(0, 1 - z / 1.8) ** 2 - .018 * z) for z in (-.8, 0, 1, 2.4, 4.2, 6.2, 8.4, 11, 14)])
    for i in range(6): a = i * 1.05; b += limb([((.6 * math.cos(a), .6 * math.sin(a), .8), .26), ((1.3 * math.cos(a + .15), 1.3 * math.sin(a + .15), .15), .19), ((2.1 * math.cos(a + .3), 2.1 * math.sin(a + .3), -.3), .08)])
    tips = []
    for i, (z, a, l) in enumerate(((3.6, .5, 2.6), (4.8, 2.9, 3.0), (6.0, 4.6, 2.8), (7.2, 1.4, 3.0), (8.6, 3.6, 2.6))): q = [(.4 * math.cos(a), .4 * math.sin(a), z), (l * .5 * math.cos(a), l * .5 * math.sin(a), z + .6), (l * math.cos(a + .2), l * math.sin(a + .2), z + 1.0)]; b += limb([(q[0], .26), (q[1], .17), (q[2], .05)]); tips += [q[1], q[2]]
    take(solid(b, .075, 2, .32), 'x', lambda p, n: bark(p * .7, n), 7, mark=TIGHT)
    for j, q in enumerate(tips): spray(q, 210 if j % 2 else 90, .46, .95 if j % 2 else .6, AUTUMN[j // 2 % 3])
    pack('trunk')
    # a crown that grows straight out of a bough: a round golden tree
    wind([(0, 0, -.4), (.10, .05, .7), (-.06, 0, 1.7), (.05, 0, 2.7)], [.30, .20, .15, .06], 10, bark, 7); rnd.seed(5)
    for i in range(6): a = i * 1.05; z = 1.3 + .22 * i; q = V((1.05 * math.cos(a), 1.05 * math.sin(a), z + .7)); wind([(0, 0, z), tuple(V((0, 0, z)).lerp(q, .5) + V((0, 0, .15))), tuple(q)], [.10, .07, .02], 7, bark, 7)
    for i in range(26): d = V((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, .8))).normalized(); spray(V((0, 0, 2.75)) + V((d.x * 1.15, d.y * 1.15, d.z * .95)), 74, .40, .58, AUTUMN[(0, 1, 0, 2)[i % 4]], .7)
    pack('tree')
    # a bush of young leaves
    for i in range(5): a = i * 1.3; wind([(0, 0, -.1), (.2 * math.cos(a), .2 * math.sin(a), .35), (.42 * math.cos(a), .42 * math.sin(a), .62)], [.05, .035, .01], 6, bark, 7); spray((.42 * math.cos(a), .42 * math.sin(a), .60), 70, .26, .34, AUTUMN[(1, 0, 1, 2, 1)[i]], .8)
    spray((0, 0, .72), 90, .26, .40, AUTUMN[1], .8); pack('bush')
    # fern and bells of honey
    for i in range(9):
        a = i * 2.4; l = rnd.uniform(.6, 1.0)
        def frond(t, a=a, l=l): return V((math.cos(a) * l * t, math.sin(a) * l * t, l * (1.1 * t - .85 * t * t)))
        dabs([(frond(t), V((math.cos(a + s * 1.2), math.sin(a + s * 1.2), .15)), .26 * math.sin(math.pi * min(1, .15 + .85 * t)) + .03, .035, .3) for t in (k / 11 for k in range(1, 12)) for s in (1, -1)], lambda v, i: mix(lin('2c5a34'), lin('b8d868'), .2 + .8 * v)); take(tube([tuple(frond(t)) for t in (0, .3, .6, 1)], [.014, .011, .008, .003], 5), 'x', flat(lin('6a8a3a')), 0, mark=TIGHT)
    for i in range(4): a = i * 1.7; e = V((.30 * math.cos(a), .30 * math.sin(a), .85 + .1 * (i % 2))); wind([(0, 0, 0), (.14 * math.cos(a), .14 * math.sin(a), .6), tuple(e)], [.012, .010, .007], 5, flat(lin('6a8a3a')), 0); take(turned(e, (0, 0, -1), [(0, .02), (.03, .05), (.09, .07), (.14, .075), (.17, .11)], 14, .006), 'x', flat(HONEY), 3)
    pack('fern')
    # a knot of bough that comes out of the ground and goes back
    b = limb([((-2.3 * math.cos(i / 8 * math.pi), .22 * math.sin(i * 1.1), 1.75 * math.sin(i / 8 * math.pi) - .35), .34 - .12 * math.sin(i / 8 * math.pi)) for i in range(9)]) + limb([((.6, .05, 1.35), .17), ((1.3, -.25, 2.1), .10), ((1.9, -.3, 2.4), .03)]) + limb([((-1.0, 0, 1.2), .15), ((-1.5, .3, 2.0), .08), ((-1.6, .4, 2.6), .02)])
    take(solid(b, .05, 3, .3), 'x', lambda p, n: along(p * .8, n), 8, mark=TIGHT)
    for q in ((1.9, -.3, 2.4), (1.3, -.25, 2.1), (-1.6, .4, 2.5), (-1.5, .3, 2.0)): spray(q, 90, .34, .5)
    pack('arch')
    # what hangs from above: a bough with apples, three metres down from its joint
    for i in range(6):
        x = (i - 2.5) * .34; l = rnd.uniform(1.2, 2.8); y = rnd.uniform(-.25, .25); wind([(x, y, .5), (x + .10, y, -l * .35), (x - .06, y + .05, -l * .7), (x + .03, y, -l)], [.05, .036, .024, .005], 6, bark, 0)
        for k in range(4): spray((x + rnd.uniform(-.1, .1), y, -l * (.25 + .25 * k)), 44, .26, .34, AUTUMN[(i + k) % 3])
        if i % 2: take(ball((x + .02, y, -l - .10), (.12, .12, .125), seg=16), 'x', lambda p, n: mix(lin('c8641c'), lin('ffd45a'), smooth(-.6, .8, n.z + n.x)), 5, mark=lambda p, n: .35)
    for i in range(len(kit.UV)):
        if kit.UV[i][1] == 0: kit.UV[i] = (min(.6, max(0, -kit.P[i].z) * .2), 0)
    pack('tress')


ALL = {'places': places, 'clouds': clouds, 'doors': doors, 'beasts': beasts, 'host': host, 'fires': fires, 'growth': growth}
for n in (WANT[1:] or ALL): ALL[n]()
