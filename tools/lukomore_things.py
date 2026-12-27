"""What stands and lives by the sea that has gone away: run by tools/build_steppe.py -- lukomore, inside its own names.
Wood is silver from salt, stone is warm on one side and green on the other, and whatever belongs to the Fish is dark blue and very old.
"""
import runpy
SHARED = open(os.path.join(HERE, 'vyrii_things.py')).read().split('\ndef places')[0]; exec(SHARED, globals()); rnd.seed(47)
SALT, SILVER, WET, TAR, ROPE, REED, REEDL, SAND, SHELL, ROSE, WEED, WEEDL, DEEPB, SKIN, PALEB, AMBER, FOAMY, IRON = map(lin, (
    '5c5048', 'cbbda6', '3c4a50', '241e20', 'c9a56a', '7a5a30', 'e8c37a', 'd9bf90', 'f4e2cc', 'e08a78', '1e4a3c', '7fae5a', '12283c', '2c5a72', '9fd0d0', 'ffae3a', 'e8fbff', '46505c'))
TERRA, TERRAL, REDC, REDL = map(lin, ('8a3c22', 'e0905a', 'a82a1c', 'ff8a5a'))
dark = lambda: mat('dark', '0c1014')
RING = lambda n, r, k=1.0, z=0: [(r * math.cos(i / n * math.tau), r * k * math.sin(i / n * math.tau), z) for i in range(n + 1)]


def board(p, n):
    """Wood that has been in the sea: long silver fibres, dark seams, green where water stands."""
    g = .5 + .5 * math.sin(p.y * 31 + 3 * math.sin(p.x * 1.7) + p.z * 9); c = mix(SALT, SILVER, (.25 + .6 * smooth(-.2, .9, n.z)) * (.55 + .45 * g)); return mix(c * (.84 + .26 * noise(p, 9)), WEED, .55 * smooth(-.25, -.75, p.z) * (.4 + .6 * noise(p, 6)))


def hide(p, n):
    """The Fish: slate above, pearl below, big soft scales worn by three thousand years of water."""
    c = mix(DEEPB, SKIN, smooth(-.3, .95, n.z * .8 + n.x * .2) * (.60 + .4 * noise(p, .9))); a, b = p.x * 1.35 + p.z * .9, p.x * 1.35 - p.z * .9; s = max(abs(math.sin(a)), abs(math.sin(b))); return mix(mix(c, DEEPB * .6, .45 * smooth(.90, .99, s)), PALEB, .20 * smooth(.6, .9, noise(p, 1.7)) + .12 * smooth(.6, .2, s))


def rough(p, n): return mix(mix(lin('3e4a52'), lin('d8cdb8'), smooth(-.4, .9, n.z * .7 + n.x * .35)) * (.8 + .3 * noise(p, 5)), WEED, .7 * smooth(.25, -.35, p.z - .3) * noise(p, 3))


def hewn(o, much=.05, f=2.3):
    """Beaten flat by weather: planes and edges instead of bubbles."""
    ax = [V((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized() for _ in range(9)]; ph = [rnd.uniform(0, 6) for _ in ax]
    for v in o.data.vertices: v.co += v.normal * much * (max(math.sin(v.co.dot(a) * f + h) for a, h in zip(ax, ph)) * -1.2 + .8 + .25 * noise(v.co, f * 4))
    return o


def plank(a, b, w, t, colour=board, kind=0):
    a, b = V(a), V(b); o = ball((a + b) / 2, ((b - a).length / 2 + t, w / 2, t), seg=12); d = (b - a).normalized()
    for v in o.data.vertices:
        q = v.co - (a + b) / 2; q = V((max(-1, min(1, q.x / ((b - a).length / 2 + t) * 2.6)) * (b - a).length / 2, max(-1, min(1, q.y / (w / 2) * 1.9)) * w / 2, max(-1, min(1, q.z / t * 1.8)) * t)); side = d.cross(V((0, 0, 1))); side = side.normalized() if side.length > .1 else V((0, 1, 0)); v.co = (a + b) / 2 + d * q.x - side * q.y + side.cross(d) * q.z
    take(o, 'x', colour, kind, mark=TIGHT)


def rope(pts, r=.03, n=5): wind(pts, [r] * len(pts), 7, lambda p, n: mix(ROPE * .45, ROPE, .3 + .7 * abs(math.sin((p.x + p.y + p.z) * 60))), 0, n=n)
def shells(where, n, size, spread):
    for i in range(n): q = V(where) + V((rnd.uniform(-1, 1) * spread[0], rnd.uniform(-1, 1) * spread[1], rnd.uniform(-1, 1) * spread[2])); s = size * rnd.uniform(.5, 1.2); take(ball(q, (s, s, s * .7), seg=9), 'x', lambda p, n, q=q: mix(lin('6a6a6a'), SHELL, smooth(-.4, .8, n.z + n.x * .3)) * (.6 if (p - q).length < s * .4 else 1), 5, mark=TIGHT)
def weed(root, n, long, spread, k=.4):
    take_tufts([(V(root) + V((rnd.uniform(-1, 1) * spread, rnd.uniform(-1, 1) * spread * .7, 0)), V((rnd.uniform(-.5, .5), rnd.uniform(-.5, .5), -1)), long * rnd.uniform(.5, 1.2), .035, .25) for _ in range(n)], lambda v, i: mix(WEED * .7, WEEDL, .15 + .7 * v), 0)


def ways():
    """What carries: a deck of a wreck, a rotten jetty, a raft, a boat."""
    for i, y in enumerate((-.66, -.40, -.13, .14, .41, .67)): plank((-1.55 + rnd.uniform(-.14, .1), y, -.07), (1.55 + rnd.uniform(-.1, .14), y, -.07 - .012 * (i % 2)), .25, .065)
    for x in (-1.1, 0, 1.1): plank((x, -.8, -.21), (x + .01, .8, -.21), .2, .09)
    for x in (-1.2, 1.2): wind([(x, .3, -.2), (x + .05, .32, -1.6), (x - .05, .3, -3.4), (x, .3, -6)], [.15, .14, .16, .18], 10, lambda p, n: board(p * .8, n), 0); rope([(x - .2, .1, -.42), (x, .1, -.5), (x + .22, .3, -.44), (x, .52, -.38), (x - .2, .3, -.42)])
    shells((0, -.3, -.34), 34, .06, (1.4, .5, .10)); weed((-.7, -.6, -.2), 26, .6, .35); weed((.8, -.6, -.2), 26, .7, .35); pack('deck')
    for i, x in enumerate((-.82, -.5, -.17, .17, .5, .84)): plank((x, -.72 + .1 * (i % 3), -.07), (x + .03, .74 - .13 * (i % 2), -.07 - .02 * (i % 2)), .28, .055, lambda p, n: board(V((p.y, p.x, p.z)), n) * .8)
    for y in (-.45, .45): plank((-1, y, -.19), (1, y, -.19), .12, .07)
    rope([(-1, -.5, -.1), (-.9, -.55, -.6), (-.95, -.5, -1.0)]); weed((0, -.5, -.2), 24, .5, .7); pack('rotten')
    for y in (-.62, -.31, 0, .31, .62): wind([(-1.42, y, -.15), (-.5, y + .02, -.13), (.5, y - .02, -.14), (1.42, y, -.15)], [.15, .165, .16, .145], 12, board, 0); [take(ball((1.44 * s, y, -.145), (.03, .12, .12), seg=14), 'x', lambda p, n, y=y: mix(SALT, REEDL, .5 + .5 * math.sin(V((0, p.y - y, p.z + .145)).length * 120)), 0, mark=TIGHT) for s in (1, -1)]
    for x in (-.95, .95): rope([(x, -.8, -.16), (x, -.45, .035), (x, 0, .03), (x, .45, .035), (x, .8, -.16), (x, .4, -.32), (x, -.4, -.32), (x, -.8, -.16)], .034)
    wind([(-1.0, .6, -.1), (-1.02, .62, 1.2), (-1.0, .6, 2.3)], [.055, .05, .035], 9, board, 0); take(ball((-1.0, .42, 1.92), (.12, .12, .16), seg=16), 'x', lambda p, n: mix(AMBER * .6, AMBER, smooth(-.5, .8, n.z)), 5, mark=K(1)); rope([(-1.0, .6, 2.2), (-1.0, .45, 2.16), (-1.0, .42, 2.06)], .014)
    def flag(u, v): return (-1.0 + .95 * v, .6 + .05 * math.sin(v * 6), 2.22 - .5 * u - .14 * v * (u - .5))
    sheet(8, 14, flag, .012, 'x', lambda u, v, side: lin('f0e6d4') if abs(u - .5) > .16 else lin('c23a34'), lambda u, v, side: 0, lambda u, v, side: v * .8); pack('lift')
    # the boat: one stands on its thwarts, which are level with the rim
    def hull(u, v):
        x = -1.75 + 3.5 * u; w = .84 * max(0, 1 - (abs(x) / 1.78) ** 2.6) ** .7; a = (v - .5) * math.pi; up = .34 * (abs(x) / 1.75) ** 3; return (x * (1 + .05 * (1 - abs(v - .5) * 2)), w * math.sin(a) * (1.0 + .0 * v), .10 + up - (.78 + up) * math.cos(a) ** .8 * (1 - .2 * (abs(x) / 1.75) ** 2))
    BLUE, BAND = lin('2f6f8a'), lin('f0e2c4')
    sheet(44, 26, hull, .055, 'x', lambda u, v, side: mix(SALT, SILVER, .4 + .4 * abs(math.sin(v * 40))) if side > 0 else BAND if abs(abs(v - .5) - .42) < .03 else mix(BLUE * .55, BLUE * 1.5, .5 + .5 * math.sin(v * 58)) * (.85 + .2 * noise(V((u * 8, v * 5, 0)), 3)) if abs(v - .5) > .22 else mix(TAR, WEED, .5), lambda u, v, side: 0, lambda u, v, side: 0)
    for x in (-1.0, -.5, 0, .5, 1.0): plank((x, -.72, -.05), (x + .01, .72, -.05), .42, .05)
    for s in (1, -1): wind([(1.70 * s, 0, -.2), (1.84 * s, 0, .3), (1.93 * s, 0, .72), (1.80 * s, 0, .98)], [.07, .07, .06, .03], 9, board, 0)
    for s in (1, -1): take(turned((1.52, .37 * s, .10), (0, s, .1), [(0, .02), (.02, .11), (.035, .10), (.04, .02)], 18, .01), 'x', lambda p, n: BAND, 0, mark=TIGHT); part(ball((1.52, .41 * s, .105), (.045, .02, .05), seg=12), dark(), 'x')
    rope([(1.8, 0, .7), (2.0, -.1, .1), (2.05, -.1, -.7)]); wind([(-.9, .75, .1), (.2, .84, .16), (1.3, .7, .12)], [.03, .028, .03], 7, board, 0); weed((-.4, -.6, -.35), 20, .35, .7); pack('boat')


def signs():
    """What one comes back to and what answers: a beacon, a mooring post, a singing shell, two gates."""
    b = []
    for r, z in ((.62, .1), (.54, .45), (.47, .8), (.41, 1.12)):
        pass
    for r, z in ((.60, .06), (.56, .26), (.52, .46), (.49, .65), (.46, .83), (.43, 1.0), (.41, 1.16)):
        n = 8
        for i in range(n): a = (i + (z * 4.7) % 1) / n * math.tau; w = r * rnd.uniform(.40, .47); o = ball((0, 0, 0), (.15, w, rnd.uniform(.105, .125)), seg=14); tint = rnd.uniform(.72, 1.18); [setattr(v, 'co', V(tuple(math.copysign(abs(c / q) ** .55 * q, c) for c, q in zip(v.co, (.15, w, .115))))) for v in o.data.vertices]; hewn(o, .022, 9); [setattr(v, 'co', V(((r - .02 + v.co.x) * math.cos(a) - v.co.y * math.sin(a), (r - .02 + v.co.x) * math.sin(a) + v.co.y * math.cos(a), z + v.co.z))) for v in o.data.vertices]; o.data.update(); take(o, 'x', lambda p, n, tint=tint: rough(p, n) * tint, 5, mark=TIGHT)
    take(tube([(0, 0, 0), (0, 0, 1.2)], [.52, .38], 16), 'x', flat(lin('4a4a48')), 5, mark=TIGHT); take(turned((0, 0, 1.26), (0, 0, 1), [(0, .02), (0, .52), (.07, .54), (.10, .42), (.10, .02)], 26, .02), 'x', board, 0, mark=TIGHT)
    take(ball((0, 0, 1.60), (.21, .21, .25), seg=22), 'x', lambda p, n: mix(AMBER * .7, lin('fff0b8'), smooth(-.4, .9, n.z)), 5, mark=K(1))
    for i in range(5): a = i / 5 * math.tau; wind([(.36 * math.cos(a), .36 * math.sin(a), 1.34), (.37 * math.cos(a), .37 * math.sin(a), 1.65), (.30 * math.cos(a), .30 * math.sin(a), 1.95)], [.035] * 3, 8, board, 0)
    take(turned((0, 0, 1.92), (0, 0, 1), [(0, .02), (0, .52), (.04, .53), (.20, .33), (.38, .12), (.50, .03), (.52, .0)], 26, .02), 'x', lambda p, n: mix(REEDL if int((math.atan2(p.y, p.x) + 4) * 5) % 2 else lin('c23a34'), TAR, .12), 0, mark=TIGHT)
    rope([(.5, -.3, 1.3), (.62, -.36, .8), (.52, -.4, .3)]); shells((.2, 0, .12), 20, .07, (.5, .6, .10)); weed((.2, -.3, .5), 16, .4, .3); pack('beacon')
    wind([(.05, 0, -1.0), (0, 0, 0), (.03, 0, 1.0), (0, 0, 1.55)], [.21, .2, .19, .22], 14, board, 0); take(ball((0, 0, 1.56), (.24, .24, .08), seg=20), 'x', board, 0, mark=TIGHT)
    for i in range(6): z = 1.12 + i * .062; wind([(q[0], q[1], z + .03 * math.sin(k * 1.3 + i)) for k, q in enumerate(RING(9, .235))], [.036] * 10, 8, lambda p, n: mix(ROPE * .5, REEDL, .4 + .6 * abs(math.sin((p.x + p.y + p.z * 2) * 50))), 5, lambda p, n: .85, n=3)
    wind([(.22, 0, 1.3), (.7, .1, .95), (1.3, .2, .9), (1.9, .2, 1.15)], [.045] * 4, 8, lambda p, n: mix(ROPE * .5, REEDL, .4 + .6 * abs(math.sin(p.x * 50))), 5, lambda p, n: .5); shells((0, 0, .2), 16, .06, (.18, .18, .3)); pack('moor')
    # a conch as high as a child, mouth to whoever comes
    pts, rs = [], []
    for i in range(52): t = i / 51; a = -t * 4.6 * math.tau; r = .52 * (1 - t) ** 1.15; pts.append((.0 + .10 * t, r * math.cos(a), (.58 + 1.12 * t ** .85 + r * .42 * math.sin(a)))); rs.append(.40 * (1 - t) ** 1.05 + .02)
    wind(pts, rs, 14, lambda p, n: mix(mix(ROSE * .7, SHELL, smooth(-.5, .7, n.z * .6 + n.x * .5)), lin('8a4a38'), .5 * smooth(.75, .96, abs(math.sin(p.z * 15 + p.y * 4)))), 5, lambda p, n: .55 * smooth(.80, .97, abs(math.sin(p.z * 15 + p.y * 4))), n=2)
    def lip(u, v): a = u * math.tau; r = (.06 + .56 * v) * (1 + .12 * math.sin(a * 3)); return (.12 + .52 * v ** .8, .16 + r * math.cos(a) * .70, .56 + r * math.sin(a) * .86)
    sheet(10, 36, lip, .035, 'x', lambda u, v, side: mix(lin('b8483c'), lin('ffd0b8'), v), lambda u, v, side: 5, lambda u, v, side: .9 * (1 - v)); take(solid([((0, 0, .0), (.55, .6, .16)), ((.3, .3, .02), (.3, .3, .14))], .035, 2, .5), 'x', lambda p, n: mix(SAND * .6, SAND, smooth(-.2, .9, n.z)), 6, mark=TIGHT); shells((.2, -.2, .14), 9, .06, (.5, .5, .03)); pack('shell')
    # the water gate: beams, a wheel, planks nobody has lifted for a while
    for s in (1, -1): wind([(0, 2.5 * s, -.6), (.03, 2.48 * s, 2.4), (0, 2.5 * s, 5.4)], [.26, .24, .2], 14, board, 0); wind([(1.2, 2.5 * s, -.3), (.1, 2.5 * s, 2.6)], [.13, .11], 10, board, 0)
    for z in (4.6, 5.0): plank((0, -2.9, z), (.01, 2.9, z), .3, .13)
    wind([(0, -2.2, 5.55), (0, 2.2, 5.55)], [.12, .12], 12, board, 0); wind([(.0, 1.2 + .7 * math.cos(a), 5.55 + .7 * math.sin(a)) for a in (i / 12 * math.tau for i in range(13))], [.06] * 13, 8, board, 0, n=3)
    for i in range(4): a = i * math.pi / 4; wind([(0, 1.2 + .7 * math.cos(a), 5.55 + .7 * math.sin(a)), (0, 1.2 - .7 * math.cos(a), 5.55 - .7 * math.sin(a))], [.035] * 2, 6, board, 0)
    pack('sluice')
    for i in range(9): y = -2.1 + i * .525; plank((.02, y, -.1), (.02, y + .01, 4.0 + .16 * math.sin(i * 2.1)), .5, .07, lambda p, n: board(V((p.z, p.y, p.x - .1)), n))
    for z in (.7, 2.0, 3.4): plank((.14, -2.3, z), (.14, 2.3, z), .24, .08); [take(ball((.23, y, z), .06, seg=10), 'x', flat(IRON), 2, mark=TIGHT) for y in (-1.8, -.7, .7, 1.8)]
    for s in (1, -1): rope([(.1, 1.3 * s, 3.6), (.05, 1.3 * s, 4.6), (0, 1.3 * s, 5.5)], .05)
    weed((.1, 0, .6), 40, .5, 1.6); pack('sluice_door')
    # one rib of somebody who was nearly as large as the island
    bone = lambda p, n: mix(lin('8a8478'), lin('fff6e2'), smooth(-.5, .8, n.z + n.x * .4)) * (.86 + .2 * noise(p, 6))
    wind([(0, 0, -.8), (.05, .75, .8), (.0, 1.15, 2.6), (0, .85, 4.4), (0, -.1, 5.7), (0, -1.1, 6.1)], [.34, .27, .24, .21, .15, .03], 14, bone, 5, lambda p, n: .7 * smooth(.05, .015, abs(math.sin(p.z * 2.4))) * (n.x > .2)); weed((0, .9, 3.0), 14, .7, .15); shells((0, .4, .3), 14, .08, (.2, .5, .4)); pack('rib')


def shore():
    """Whatever lies about: wrecks, huts, pears, nets, stacks of rock, sea grass, and the back of the Fish."""
    bent = [(-3.6, 0, 1.5), (-2.6, 0, .3), (0, 0, -.1), (2.6, 0, .3), (3.9, 0, 2.0)]; wind(bent, [.18, .24, .26, .24, .14], 12, board, 0)
    for i in range(9):
        x = -2.9 + i * .72; w = 1.6 * (1 - (x / 4.2) ** 2) ** .6; h = 2.5 + .3 * abs(x) * .3
        for s in (1, -1):
            if s < 0 and i in (3, 4, 6): h *= .5
            wind([(x, 0, .12 * abs(x)), (x, .75 * w * s, .35), (x + .04, w * s, 1.2), (x + .1, w * 1.02 * s, h)], [.13, .12, .10, .05], 9, board, 0)
    for j in range(6):
        z = .45 + j * .34; q = [(x, 1.6 * (1 - (x / 4.2) ** 2) ** .6 * min(1, .72 + .1 * j) + .10, z + .10 * (x / 3) ** 2) for x in (-3.0, -1.6, -.2, 1.2, 2.5 - (j % 3) * .7)]; wind(q, [.12] * 5, 8, board, 0)
    wind([(.3, 0, .0), (.7, .1, 3.0), (1.3, .2, 6.2)], [.17, .14, .07], 10, board, 0); rope([(1.2, .2, 6.0), (-.8, .1, 3.0), (-3.4, 0, 1.6)]); rope([(1.2, .2, 6.0), (2.8, 0, 3.6), (3.8, 0, 2.0)])
    def sail(u, v): return (.55 + .9 * u * .9 - 2.3 * v * (1 - .55 * u), .1 + .28 * math.sin(v * 3 + u * 2), 2.6 + 3.2 * u - .5 * v - .35 * v * abs(math.sin(u * 17)))
    sheet(18, 20, sail, .02, 'x', lambda u, v, side: mix(lin('a8997e'), lin('fff2d8'), .4 + .6 * abs(math.sin(v * 9 + u))) * (.8 + .2 * noise(V((u * 4, v * 4, 0)), 5)), lambda u, v, side: 0, lambda u, v, side: v * .7); shells((0, .2, .3), 40, .10, (2.6, .9, .3)); weed((-1, .8, 1.2), 34, .7, 1.2); pack('wreck')
    # a hut: white walls, a roof of reed, and a boat for a porch
    wall = ball((0, 0, 0), (1.62, 1.26, 1.0), seg=40); [setattr(v, 'co', V((math.copysign(abs(v.co.x / 1.62) ** .28 * 1.62, v.co.x), math.copysign(abs(v.co.y / 1.26) ** .28 * 1.26, v.co.y), .92 + math.copysign(abs(v.co.z) ** .4, v.co.z)))) for v in wall.data.vertices]; wall.data.update(); take(wall, 'x', lambda p, n: mix(mix(lin('a49a94'), lin('fff8ea'), smooth(-.6, .5, n.z * .3 + n.x * .3 - n.y * .5 + .1)), lin('3a86a8'), smooth(.42, .34, p.z)) * (.92 + .1 * noise(p, 5)), 0, mark=TIGHT)
    for k in range(5):
        r = 1 - k / 5.0; many = []
        for i in range(int(330 * r + 60)): a = rnd.uniform(0, math.tau); q = V((2.0 * r * math.copysign(abs(math.cos(a)) ** .6, math.cos(a)) * 1.0 + .2 * (1 - r), 1.6 * r * math.copysign(abs(math.sin(a)) ** .6, math.sin(a)), 1.72 + 1.75 * (1 - r) + .1)); many.append((q + V((0, 0, .2)), V((math.cos(a) * .8, math.sin(a) * .8, -.9)), rnd.uniform(.5, .8), .06, .12))
        take_tufts(many, lambda v, i: mix(REED, REEDL, .9 * (1 - v) + .2 * ((i * .37) % 1) - .1))
    take(solid([((x, 0, 3.25), (.30, .10, .09)) for x in (-.8, -.4, 0, .4, .8)] + [((x * (1 - k * .16), y * (1 - k * .19), 1.72 + k * .30), (.42, .34, .20)) for k in range(5) for x in (-1.2, -.6, 0, .6, 1.2) for y in (-.95, -.4, .4, .95)], .06, 3, .4), 'x', flat(REED), 4, mark=TIGHT)
    for y, x, w, h, z in ((-1.30, -.55, .22, .24, 1.1), (-1.30, .75, .22, .24, 1.1)): take(ball((x, y, z), (w, .06, h), seg=4), 'x', lambda p, n: mix(AMBER, lin('fff2c0'), .5), 5, mark=K(.9)); plank((x - .3, y - .02, z - .27), (x + .3, y - .02, z - .27), .1, .05, flat(lin('3a86a8'))); plank((x - .3, y - .02, z + .27), (x + .3, y - .02, z + .27), .1, .05, flat(lin('3a86a8')))
    take(ball((.1, -1.27, .72), (.30, .06, .72), seg=14), 'x', lambda p, n: mix(lin('1f4a62'), lin('5aa8c4'), .5 + .5 * math.sin(p.x * 40)), 0, mark=TIGHT); wind([(-.9, .4, 3.0), (-.9, .4, 3.9)], [.17, .15], 10, lambda p, n: lin('e8ded0'), 0); pack('hut')
    # a pear tree bent by the wind of three hundred years
    BP, BL = lin('3c2c26'), lin('b0906a'); bk = lambda p, n: mix(BP, BL, smooth(-.4, .9, n.z * .5 + n.x * .5) * (.5 + .5 * noise(p, 11)))
    wind([(0, 0, -.4), (.05, 0, .6), (.35, .05, 1.4), (.9, 0, 2.2), (1.5, .1, 2.8)], [.26, .19, .16, .11, .04], 11, bk, 7)
    for a, l, z in ((.5, 1.2, 1.5), (2.6, 1.1, 1.8), (4.2, 1.2, 1.6), (5.6, 1.4, 2.0)): wind([(.45, 0, z), (.6 + l * .5 * math.cos(a), l * .5 * math.sin(a), z + .5), (.9 + l * math.cos(a), l * math.sin(a), z + .75)], [.10, .07, .02], 8, bk, 7)
    TON = ((lin('2c5230'), lin('a8cc5a')), (lin('3a6a34'), lin('dbe07a')), (lin('24503c'), lin('7ab068')))
    for i in range(24): d = V((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, .7))).normalized(); spray(V((1.1, 0, 2.65)) + V((d.x * 1.35, d.y * 1.05, d.z * .75)), 66, .34, .5, TON[i % 3], .6)
    for i in range(9): a = i * 2.4; q = (1.1 + 1.2 * math.cos(a), .95 * math.sin(a), 2.15 + .25 * math.sin(i)); take(turned(q, (0, 0, 1), [(-.14, .02), (-.13, .09), (-.03, .125), (.08, .08), (.16, .035), (.18, .01)], 14, .01), 'x', lambda p, n: mix(lin('b88a20'), lin('ffe27a'), smooth(-.5, .8, n.z + n.x * .5)), 1, mark=TIGHT)
    pack('pear')
    for s in (1, -1): wind([(1.5 * s, 0, -.3), (1.48 * s, .02, 1.2), (1.5 * s, 0, 2.3)], [.07, .06, .05], 8, board, 0)
    wind([(-1.7, 0, 2.15), (0, 0, 2.08), (1.7, 0, 2.17)], [.05] * 3, 8, board, 0)
    for i in range(12): x = -1.4 + i * .25; rope([(x, 0, 2.1), (x + .25, .06, 1.5), (x - .05, .02, .9), (x + .2, .08, .3)], .011, 3); rope([(x + .12, 0, 2.1), (x - .15, .06, 1.5), (x + .15, .02, .9), (x - .1, .08, .3)], .011, 3)
    for i in range(6): take(ball((-1.3 + i * .52, .02, 1.95 - .15 * (i % 2)), (.10, .10, .13), seg=14), 'x', flat(lin('d8583a') if i % 2 else lin('f0e2c4')), 1, mark=TIGHT)
    pack('net')
    b = []
    for i in range(16): z = i * .42; r = 1.02 - .040 * i + .13 * math.sin(i * 1.1); b.append(((.16 * math.sin(i * .9), .14 * math.cos(i * 1.3), z), (r, r * .85, .42)))
    take(hewn(solid(b, .085, 2, .6), .26, 1.7), 'x', lambda p, n: mix(rough(p * .8, n), SAND, .35 * smooth(.55, .9, abs(math.sin(p.z * 3.2 + .4 * math.sin(p.x * 2))))), 5, mark=TIGHT); shells((0, 0, .3), 40, .11, (.9, .8, .4)); weed((0, -.7, 1.0), 30, .8, .7); weed((.2, -.4, 6.7), 26, .5, .4); pack('stack')
    take(hewn(solid([((0, 0, .12), (.62, .50, .36)), ((.45, .1, .05), (.40, .36, .26)), ((-.42, -.1, .08), (.38, .34, .34)), ((.1, -.2, .34), (.34, .28, .22))], .04, 2, .7), .13, 3.6), 'x', rough, 5, mark=TIGHT); shells((0, 0, .3), 14, .05, (.5, .4, .06)); weed((.1, -.3, .3), 14, .3, .3); pack('boulder')
    many = []
    for i in range(64): a = rnd.uniform(0, math.tau); r = .22 * math.sqrt(rnd.random()); many.append((V((r * math.cos(a), r * math.sin(a), -.02)), V((math.cos(a) * .55, math.sin(a) * .55, 1)), rnd.uniform(.5, 1.1), .022, .55))
    take_tufts(many, lambda v, i: mix(lin('5a6a3a'), lin('f0dc9a'), .1 + .85 * v)); pack('reed')
    for i in range(9): a = i * 2.4; l = rnd.uniform(.6, 1.35); wind([(.12 * math.cos(a), .12 * math.sin(a), -.05), (.22 * math.cos(a), .2 * math.sin(a), l * .4), (.14 * math.cos(a + 1), .2 * math.sin(a + 1), l * .75), (.30 * math.cos(a + .5), .26 * math.sin(a + .5), l)], [.05, .04, .034, .014], 7, lambda p, n, k=i % 3: mix((lin('8a2a4a'), lin('b8582a'), lin('2a6a7a'))[k], (lin('ff9ab0'), lin('ffc27a'), lin('8af0e0'))[k], smooth(.0, 1.1, p.z)), 5, lambda p, n: .35 * smooth(.5, 1.1, p.z))
    pack('coral')
    take(solid([((0, 0, 0), (.13, .10, .09)), ((.09, .02, .03), (.08, .07, .06))], .014, 2, .6), 'x', lambda p, n: mix(lin('a8480c'), lin('ffd46a'), smooth(-.5, .8, n.z + n.x * .4)), 5, mark=K(.6))
    for i in range(5): a = i / 5 * math.tau; wind([(.34, .25, .02), (.34 + .11 * math.cos(a), .25 + .11 * math.sin(a), .035), (.34 + .22 * math.cos(a), .25 + .22 * math.sin(a), .01)], [.055, .045, .012], 7, lambda p, n: mix(REDC, REDL, smooth(-.2, .9, n.z) * (.6 + .4 * noise(p, 60))), 0)
    take(turned((-.35, .1, .03), (.3, .2, 1), [(-.03, .17), (.02, .13), (.07, .07), (.10, .01)], 16, .01), 'x', lambda p, n: mix(ROSE, SHELL, abs(math.sin(math.atan2(p.y - .1, p.x + .35) * 7))), 5, mark=TIGHT); pack('trinket')


def fish():
    """The one who carries it all: a fin, a plate of her back, her head with one eye, the lid of it, a link of the chain."""
    def fin(u, v): return (-1.6 + 3.0 * u - 1.7 * v ** 1.4 * (1 - .3 * u), .10 * math.sin(u * 5) * v, -.5 + 5.2 * v * math.sin(math.pi * min(1, .16 + u * .84)) ** .55 * (1 - .10 * abs(math.sin(u * 26)) * v))
    ray = lambda u: smooth(.75, 1, abs(math.sin(u * 26)))
    sheet(40, 26, fin, .11, 'x', lambda u, v, side: mix(mix(DEEPB, SKIN, .3 + .5 * v), PALEB, .35 * ray(u) + .3 * smooth(.8, 1, v)), lambda u, v, side: 5, lambda u, v, side: .22 * ray(u) * v); shells((-.3, 0, .1), 26, .12, (1.3, .15, .3)); weed((-.2, 0, .6), 20, .6, .9); pack('fin')
    take(solid([((rnd.uniform(-1.7, 1.7), rnd.uniform(-.8, .8), .0), (rnd.uniform(.5, .9), rnd.uniform(.4, .7), rnd.uniform(.25, .55))) for _ in range(12)], .07, 3, .4), 'x', hide, 5, mark=K(0)); shells((0, 0, .4), 30, .10, (1.5, .7, .12)); pack('scute')
    # the head looks along +X; it is seen from its right side, -Y
    b = [((-7, 1.4, 1.3), (4.6, 2.8, 3.9)), ((-3.5, 1.0, 1.4), (4.6, 3.0, 4.0)), ((0, .8, 1.1), (4.4, 2.9, 3.7)), ((3.2, .8, .7), (3.6, 2.5, 3.1)), ((5.2, .9, .3), (2.6, 2.0, 2.5)), ((6.2, .9, -.3), (1.9, 1.7, 1.7)), ((1.4, -1.35, 3.25), (1.6, .6, .42)), ((3.4, .4, -1.7), (3.2, 1.8, 1.0))]
    o = solid(b, .17, 4, .6); mouth = lambda p: p.z - (-.75 + .16 * math.cos((p.x - 5) * .7) + .16 * max(0, 3.2 - p.x) ** 1.4 * .9)
    for v in o.data.vertices:
        d = math.hypot(v.co.x - 1.35, (v.co.z - 1.75) * 1.1)
        if v.co.y < .5: v.co.y += .45 * smooth(1.25, .3, d); v.co.y += .32 * smooth(.30, .05, abs(mouth(v.co))) * smooth(1.4, 2.4, v.co.x)
    def skin(p, n):
        c = mix(hide(p * .7, n), PALEB, .75 * smooth(-.1, -.8, mouth(p)) * smooth(-9, 1, p.x)); c = mix(c, DEEPB * .5, smooth(.24, .06, abs(mouth(p))) * smooth(1.2, 2.2, p.x)); d = math.hypot(p.x - 1.35, (p.z - 1.75) * 1.1); return mix(c, DEEPB * .45, .7 * smooth(1.45, 1.0, d) * (p.y < .5))
    # what glows on her is laid on as cords, for a mark in the paint would be cut into teeth by the large faces
    bpy.context.view_layer.update()
    def lay(pts, r, k):
        on = []
        for x, z in pts:
            ok, at, _, _ = o.ray_cast((x, -9, z), (0, 1, 0))
            if ok: on.append((at.x, at.y - .02, at.z))
        if len(on) > 3: wind(on, [r] * len(on), 6, flat(lin('ffe6b0')), 5, mark=K(k), n=2)
    ring = lambda r, a, b, n=30: [(1.35 + r * math.cos(t), 1.75 + r * math.sin(t) / 1.1) for t in (a + (b - a) * i / n for i in range(n + 1))]
    for a, b in ((.35, 1.75), (1.95, 3.3), (3.5, 4.5), (4.7, 6.1)): lay(ring(1.62, a, b), .045, .95)
    for a, b in ((.7, 2.4), (2.7, 4.0)): lay(ring(1.92, a, b), .03, .7)
    for x, w in ((-2.6, .5), (-4.7, .62), (-6.9, .7)):
        lay([(x + .10 * t * w * math.cos(t), 1.5 + .10 * t * w * math.sin(t)) for t in (.6 + i * .28 for i in range(44))], .04, .8)
        lay([(x + 1.0 + .25 * math.sin(i * .5), 3.6 - i * .22) for i in range(18)], .03, .55)
    take(o, 'x', skin, 5, mark=K(0))
    for i in range(16): x = rnd.uniform(-9, 2.2); shells((x, .2, 4.7 - .035 * (x + 2) ** 2), 9, .22, (.8, .9, .12))
    for x, z in ((-6, 4.2), (-3, 4.9), (-1, 4.6), (3.4, 2.9)): weed((x, -.5, z), 22, 1.3, .8)
    for x, z, l in ((6.6, .1, 3.4), (5.0, -1.9, 2.2), (4.2, -2.1, 1.7)): wind([(x, -.7, z), (x + .7, -1.3, z - .2), (x + 1.0, -1.6, z - l * .5), (x + .6, -1.5, z - l)], [.17, .13, .09, .02], 9, lambda p, n: mix(DEEPB, PALEB, smooth(-.5, .9, n.z - n.y * .5)), 5)
    pack('head')
    def ink(p, n):
        x, z = p.x, p.z; r = math.hypot(x, z); a = math.atan2(z, x); c = mix(lin('1a5a6a'), lin('8af0d8'), smooth(.85, .30, r) * (.65 + .35 * abs(math.sin(a * 17 + 3 * noise(p, 6))))); c = mix(c, lin('ffdf9a'), smooth(.50, .36, r) * .75); return mix(mix(c, lin('030a14'), smooth(.36, .31, r) + smooth(.80, .92, r)), lin('ffffff'), 0)
    rs = sorted({k / 26 for k in range(27)} | {.30, .33, .345, .36, .38, .81, .84, .87}); n = 72; vs = [(1.02 * r * math.cos(a), -.55 * math.sqrt(max(0, 1 - r * r)), 1.0 * r * math.sin(a)) for r in rs for a in (i / n * math.tau for i in range(n))]
    me = bpy.data.meshes.new('e'); me.from_pydata(vs, [], [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(rs) - 1) for i in range(n)]); o = bpy.data.objects.new('e', me); bpy.context.collection.objects.link(o)
    take(o, 'x', ink, 5, mark=lambda p, n: .55 * smooth(.88, .75, math.hypot(p.x, p.z)) * smooth(.32, .40, math.hypot(p.x, p.z)))
    take(ball((-.27, -.47, .36), (.17, .05, .13), (0, .5, 0), seg=16), 'x', flat(lin('ffffff')), 5, mark=K(1)); take(ball((.24, -.50, -.30), (.07, .03, .06), seg=12), 'x', flat(lin('d8fff4')), 5, mark=K(.8)); pack('eye')
    def lid(u, v): a = u * math.pi; b_ = v * 1.75 - .10; return (1.16 * math.cos(a), -.66 * math.sin(a) * math.sin(b_) + .06, 1.12 * math.sin(a) * math.cos(b_))
    sheet(18, 30, lid, .07, 'x', lambda u, v, side: mix(DEEPB, SKIN, .35 + .5 * (1 - v)) if v < .9 else PALEB * .7, lambda u, v, side: 5, lambda u, v, side: 0); pack('lid')
    wind([(.36 * math.cos(a), 0, .22 * math.sin(a)) for a in (i / 10 * math.tau for i in range(11))], [.085] * 11, 9, lambda p, n: mix(IRON * .5, lin('a8b8b8'), smooth(-.4, .9, n.z + n.x * .4)) if noise(p, 9) < .6 else mix(RUST * .6, RUST, noise(p, 20)), 2, n=3); pack('link')


def folk():
    """Those who stayed: a crab with a borrowed jug, a cormorant, a jelly lamp, the wet one, an eel."""
    # the jug hangs on the back of the crab, its mouth to +X; two eyes look out
    jug = [(-.62, .03), (-.61, .20), (-.52, .33), (-.30, .45), (-.245, .458), (-.21, .463), (-.09, .47), (-.05, .47), (-.02, .47), (.20, .38), (.34, .27), (.44, .27), (.50, .33), (.47, .34)]
    take(turned((-.10, 0, .58), (1, 0, .16), jug, 40, .035), 'x', lambda p, n: mix(mix(TERRA, TERRAL, smooth(-.5, .8, n.z * .8 + n.x * .3)) * (.86 + .2 * noise(p, 12)), lin('fff0d4'), .9 * smooth(.055, .035, abs(p.x + .20))), 5, mark=TIGHT)
    wind([(.22, 0, 1.02), (.12, 0, 1.28), (-.14, 0, 1.30), (-.26, 0, 1.02)], [.05, .055, .055, .05], 9, lambda p, n: mix(TERRA, TERRAL, smooth(-.4, .9, n.z)), 5); shells((-.35, -.1, .92), 7, .05, (.15, .2, .05))
    take(solid([((.36, 0, .48), (.22, .30, .20)), ((.46, 0, .44), (.14, .22, .14))], .02, 3, .6), 'x', lambda p, n: mix(REDC, REDL, smooth(-.4, .8, n.z)) * (.9 + .15 * noise(p, 30)), 1, mark=TIGHT)
    for s in (1, -1): wind([(.44, .10 * s, .58), (.52, .12 * s, .74), (.55, .13 * s, .84)], [.028, .024, .02], 7, flat(REDL), 1); take(ball((.57, .13 * s, .90), (.075, .075, .09), seg=18), 'x', flat(lin('fff8ec')), 1, mark=TIGHT); part(ball((.625, .125 * s, .905), (.030, .038, .052), seg=12), dark(), 'x'); part(ball((.650, .112 * s, .925), .013, seg=8), mat('white', 'ffffff'), 'x')
    wind([(.59, -.07, .44), (.605, 0, .415), (.59, .07, .44)], [.007, .011, .007], 6, flat(lin('5a120c')), 1); pack('crab_body')
    b = limb([((0, 0, 0), .06), ((.16, -.10, .06), .06), ((.30, -.04, .16), .075)]) + [((.46, 0, .22), (.19, .11, .14)), ((.60, 0, .33), (.13, .07, .07)), ((.72, 0, .33), (.07, .04, .04)), ((.60, 0, .13), (.12, .06, .055)), ((.71, 0, .16), (.06, .035, .035))]
    take(solid(b, .015, 3, .55), 'x', lambda p, n: mix(mix(REDC, REDL, smooth(-.4, .8, n.z + .2 * n.x)), lin('fff0d8'), smooth(.62, .76, p.x)), 1, mark=TIGHT); pack('crab_claw')
    wind([(0, 0, 0), (.05, .22, .18), (.08, .44, .06), (.05, .56, -.28)], [.045, .042, .034, .008], 8, lambda p, n: mix(REDC, REDL, smooth(-.3, .8, n.z)), 1); pack('crab_leg')
    # ---- the cormorant: a scarf of somebody's net, a long neck, a hooked bill ----
    ink = lambda p, n: mix(mix(lin('0e1c24'), lin('3a6a70'), smooth(-.3, .9, n.z) * (.6 + .4 * noise(p, 14))), lin('c8fff0'), .18 * smooth(.85, .98, noise(p, 22)))
    take(solid([((-.05, 0, 0), (.40, .19, .18)), ((.22, 0, .05), (.20, .15, .15)), ((-.38, 0, .0), (.20, .10, .08))] + limb([((.30, 0, .10), .11), ((.48, 0, .20), .085), ((.62, 0, .22), .080)]) + [((.72, 0, .24), (.12, .092, .092))], .016, 3, .55), 'x', ink, 0, mark=TIGHT)
    take(solid([((.68, 0, .17), (.10, .07, .05))], .012, 2, .7), 'x', flat(lin('ffb43a')), 0, mark=TIGHT)
    for up in (.014, -.016): wind([(.80, 0, .235 + up), (.98, 0, .23 + up), (1.14, 0, .21 + up), (1.17, 0, .165 if up > 0 else .19)], [.042, .030, .022, .004], 8, flat(lin('f0c87a') if up > 0 else lin('b8863a')), 1)
    for s in (1, -1): take(ball((.755, .080 * s, .275), (.036, .018, .036), seg=14), 'x', flat(lin('6affd8')), 3, mark=TIGHT); part(ball((.765, .092 * s, .275), (.016, .012, .020), seg=8), dark(), 'x'); wind([(-.15, .08 * s, -.14), (-.25, .09 * s, -.28), (-.14, .10 * s, -.32)], [.03, .024, .02], 6, flat(lin('e08a3a')), 1)
    for i in range(3): pinion((.66 - .03 * i, 0, .31), (-1, 0, .7 - .3 * i), (0, 1, 0), .22, .025, 'x', lambda u, v, side: lin('2a4a54'), .02, 5)
    wind([(.36, .0, .22), (.42, .12, .12), (.38, 0, .02), (.32, -.12, .12), (.36, 0, .22)], [.034] * 5, 8, lambda p, n: mix(lin('c23a34'), lin('ff9a7a'), abs(math.sin(p.y * 30))), 0)
    for i in range(6): a = (i - 2.5) * .12; pinion((-.48, 0, .01), (-1, a, -.05), (-a, -1, 0), .36, .05, 'x', lambda u, v, side: mix(lin('0e1c24'), lin('3a5a64'), v), .012, 6)
    pack('diver_body')
    for i in range(11): v = i / 10; pinion(V((.16 - .10 * v, .04 + .60 * v, 0)), V((-1 + .85 * v, .10 + 1.0 * v, 0)), (.1 + v, 1 - .8 * v, 0), .36 + .26 * v, .065, 'x', lambda u, w, side: mix(lin('10222a'), lin('4a7a80'), .25 + .6 * u) if w < .86 else lin('a8d8d0'), .014, 7)
    take(solid(limb([((.14, .02, 0), (.07, .06, .045)), ((.16, .34, .012), (.06, .07, .038)), ((.06, .68, 0), (.035, .04, .02))]), .013, 2, .6), 'x', ink, 0, mark=TIGHT)
    for i in range(len(kit.UV)): kit.UV[i] = (min(.4, max(0, kit.P[i].y - .4)), 0)
    pack('diver_wing')
    # ---- the lamp of jelly ----
    def bell(u, v): a = u * math.tau; r = .60 * math.sin(min(1, v * 1.04) * math.pi * .56) * (1 + .05 * math.sin(a * 8) * v ** 3); return (r * math.cos(a), r * math.sin(a), .30 + .58 * math.cos(v * math.pi * .56) - .06 * math.cos(a * 8) * v ** 5)
    sheet(20, 48, bell, .03, 'x', lambda u, v, side: mix(mix(lin('5a3aa8'), lin('ff9ae0'), v), lin('eafcff'), .55 * smooth(.80, .98, abs(math.sin(u * math.tau * 4))) * smooth(.1, .5, v) + .4 * smooth(.25, 0, v)), lambda u, v, side: 5, lambda u, v, side: .30 + .5 * smooth(.80, .98, abs(math.sin(u * math.tau * 4))))
    for i in range(4): a = i / 4 * math.tau + .4; take(ball((.20 * math.cos(a), .20 * math.sin(a), .58), (.12, .12, .10), seg=14), 'x', flat(lin('ffd0f0')), 5, mark=K(1))
    for s in (1, -1): part(ball((.545, .15 * s, .46), (.030, .050, .066), seg=14), dark(), 'x'); part(ball((.568, .135 * s, .49), (.012, .017, .020), seg=8), mat('white', 'ffffff'), 'x')
    wind([(.575, -.045, .375), (.585, 0, .355), (.575, .045, .375)], [.006, .010, .006], 6, flat(lin('3a1a5a')), 1); pack('jelly_bell')
    for i in range(8): a = i / 8 * math.tau; r = .42 if i % 2 else .22; wind([(r * math.cos(a), r * math.sin(a), .28), (r * 1.15 * math.cos(a + .3), r * 1.15 * math.sin(a + .3), 0), (r * .8 * math.cos(a), r * .8 * math.sin(a), -.32), (r * 1.1 * math.cos(a + .4), r * 1.1 * math.sin(a + .4), -.62 - .16 * (i % 2))], [.035 if i % 2 else .06, .034, .024, .004], 7, lambda p, n: mix(lin('ff9ae0'), lin('b8f0ff'), smooth(.2, -.5, p.z)), 0)
    for i in range(len(kit.UV)): kit.UV[i] = (min(1, max(0, .25 - kit.P[i].z) * 1.2), 0)
    pack('jelly_arms')
    # ---- the wet one: a coat of weed on nothing but water ----
    aqua = lambda p, n: mix(mix(lin('0e3a4a'), lin('3a9aa8'), smooth(-.5, .8, n.z + n.x * .3)), FOAMY, .5 * smooth(.80, .97, noise(p, 7)))
    take(solid([((0, 0, .12), (.40, .42, .14)), ((0, 0, .45), (.27, .30, .34)), ((0, 0, .82), (.24, .29, .26)), ((.03, 0, 1.12), (.22, .23, .22))], .022, 3, .5), 'x', aqua, 1, mark=TIGHT); weed((0, 0, 1.34), 60, .55, .16); weed((-.05, 0, 1.02), 90, .8, .30); weed((-.05, 0, .62), 70, .55, .34)
    for i in range(len(kit.P)):   # the face stays free
        if kit.UV[i][1] == 0 and kit.P[i].x > .12 and kit.P[i].z > .86: kit.P[i] = V((kit.P[i].x * .3, math.copysign(.21, kit.P[i].y or 1), kit.P[i].z))
    for s in (1, -1): take(ball((.215, .092 * s, 1.17), (.040, .062, .070), seg=18), 'x', flat(lin('f4ffd8')), 5, mark=K(.5)); part(ball((.250, .085 * s, 1.165), (.016, .028, .038), seg=12), dark(), 'x')
    wind([(.225, -.09, 1.00), (.245, -.03, 1.03), (.245, .03, 1.0), (.225, .09, 1.03)], [.010, .015, .015, .010], 7, flat(lin('08222c')), 1)
    take(turned((-.02, 0, 1.36), (-.15, 0, 1), [(-.02, .24), (.0, .25), (.02, .13), (.15, .10), (.17, .02)], 20, .02), 'x', lambda p, n: mix(REED, REEDL, abs(math.sin(math.atan2(p.y, p.x) * 11))), 4, mark=TIGHT); shells((.1, .1, .5), 6, .05, (.15, .2, .2)); pack('wrack_body')
    take(solid(limb([((0, 0, 0), .085), ((.10, .06, -.22), .075), ((.26, .03, -.36), .085), ((.36, 0, -.36), .10)]), .018, 3, .5), 'x', aqua, 1, mark=TIGHT); weed((.05, .02, -.05), 20, .35, .08); pack('wrack_arm')
    def pool(u, v): a = u * math.tau; r = v * .78 * (1 + .10 * math.sin(a * 3 + 1) + .05 * math.sin(a * 7)); return (r * math.cos(a), r * .72 * math.sin(a), .07 * (1 - v ** 3) + .012 * math.sin(v * 24))
    sheet(14, 40, pool, .015, 'x', lambda u, v, side: mix(lin('1a5a6a'), FOAMY, .75 * smooth(.88, .99, v) + .25 * smooth(.6, .9, abs(math.sin(v * 12)))), lambda u, v, side: 1, lambda u, v, side: 0)
    for s in (1, -1): take(ball((.12, .13 * s, .13), (.075, .080, .085), seg=16), 'x', flat(lin('f4ffd8')), 5, mark=K(.5)); part(ball((.175, .125 * s, .145), (.026, .034, .042), seg=10), dark(), 'x')
    pack('wrack_pool'); take(solid([((0, 0, 0), (.20, .20, .20)), ((-.14, .04, .05), .10), ((-.24, 0, .02), .06)], .02, 2, .6), 'x', aqua, 1, mark=TIGHT); pack('drop')
    # ---- the eel ----
    ee = lambda p, n: mix(mix(lin('1c3a2c'), lin('5aa06a'), smooth(-.4, .8, n.x * .4 - n.y * .5 + .2)), lin('f0f8b0'), smooth(.10, .16, p.x) * .8)
    take(solid([((0, 0, -.08), (.155, .145, .20)), ((.02, 0, .16), (.18, .155, .19)), ((.16, 0, .22), (.17, .125, .115)), ((.32, 0, .19), (.13, .095, .075)), ((.24, 0, .10), (.16, .10, .06))], .015, 3, .6), 'x', ee, 1, mark=TIGHT)
    for s in (1, -1): take(ball((.15, .115 * s, .28), (.046, .034, .050), seg=16), 'x', flat(lin('fff27a')), 5, mark=K(.7)); part(ball((.172, .136 * s, .285), (.018, .014, .030), seg=8), dark(), 'x')
    def crest(u, v): return (-.12 + .16 * u ** 2 - .22 * v * math.sin(math.pi * min(1, u * .8 + .25)) ** .7, .0, -.3 + .66 * u + .10 * v * (1 - u) + .03 * v * math.sin(u * 30))
    sheet(20, 5, crest, .014, 'x', lambda u, v, side: mix(lin('c8583a'), lin('ffd07a'), v), lambda u, v, side: 0, lambda u, v, side: v * .5); pack('eel_head')
    take(solid([((0, 0, 0), (.155, .145, .20))], .02, 1, .6), 'x', ee, 1, mark=TIGHT); def_ = lambda u, v: (-.10 - .17 * v, 0, -.2 + .4 * u + .05 * v * math.sin(u * 12)); sheet(8, 4, def_, .012, 'x', lambda u, v, side: mix(lin('c8583a'), lin('ffd07a'), v), lambda u, v, side: 0, lambda u, v, side: v * .4); pack('eel_ring')


def lord():
    """The first ripple of the sea: an old man of water with boats in his beard, and what he holds."""
    def tone(p, n): s = .5 + .5 * math.sin(p.z * 4.2 + 1.1 * math.sin(p.x * 2 + p.y * 1.6)); return mix(mix(lin('0a2c4a'), lin('3a9ab0'), smooth(-.5, .85, n.z * .6 + n.x * .45)), lin('a8ece8'), .42 * smooth(.45, 1, s) * smooth(-.4, .6, n.x + n.z * .4))
    glow = lambda p, n: 0
    # the skirt is a wave that turns round itself
    def skirt(u, v): a = u * math.tau; f = math.sin(a * 5 + v * 7); r = .42 + .74 * v ** 1.5 + .07 * f * v; return (r * math.cos(a), r * .9 * math.sin(a), 1.25 - 1.22 * v + .10 * v * f)
    sheet(34, 90, skirt, .05, 'x', lambda u, v, side: mix(mix(lin('0a2c4a'), lin('3fa4b4'), .30 + .40 * math.sin(u * math.tau * 5 + v * 7) + .15 * v), FOAMY, smooth(.90, .99, v) + .6 * smooth(.86, .99, math.sin(u * math.tau * 5 + v * 7))), lambda u, v, side: 1, lambda u, v, side: 0)
    pack('vyr_skirt')
    b = [((0, 0, 1.25), (.42, .50, .40)), ((.03, 0, 1.70), (.44, .60, .42)), ((-.02, 0, 2.02), (.36, .66, .26))] + [((-.02, .56 * s, 2.02), (.26, .26, .24)) for s in (1, -1)]
    take(solid(b, .04, 3, .5), 'x', tone, 1, mark=TIGHT)
    # a cape of net with floats
    def cape(u, v): a = math.pi * (.5 + u); return (math.cos(a) * (.42 + .42 * v) - .05, math.sin(a) * (.72 + .22 * v), 2.18 - 1.55 * v + .05 * math.sin(u * 40) * v)
    for d in (1, -1):
        for i in range(-9, 20):
            q = [cape((i + d * k * .5 * 1.0) / 11 if d > 0 else (i - k * .5 + 0) / 11, k / 14) for k in range(15)]; q = [V(x) for k, x in enumerate(q) if 0 <= (i + d * k * .5) / 11 <= 1]
            if len(q) > 1: take(tube(q, [.017] * len(q), 5), 'x', lambda p, n: mix(ROPE * .4, ROPE, smooth(-.5, .8, n.z + .4)), 0, mark=lambda p, n: min(.6, max(0, 2.0 - p.z) * .4))
    take(tube([V(cape(i / 24, 0)) for i in range(25)], [.035] * 25, 7), 'x', lambda p, n: ROPE, 0, mark=TIGHT)
    for i in range(9): a = math.pi * (.5 + (i + .5) / 9); take(ball((math.cos(a) * .52 - .05, math.sin(a) * .80, 2.02 - .10 * (i % 2)), (.10, .10, .12), seg=14), 'x', flat(lin('d8583a') if i % 2 else lin('f0e2c4')), 1, mark=TIGHT)
    pack('vyr_body')
    # the head: broad, tired and kind; the crown is a wave that never falls
    take(solid([((0, 0, .26), (.27, .27, .31)), ((.16, 0, .36), (.13, .22, .06)), ((.24, 0, .22), (.10, .075, .10)), ((.28, 0, .165), (.075, .085, .06)), ((.18, .13, .15), (.09, .08, .07)), ((.18, -.13, .15), (.09, .08, .07))], .018, 3, .6), 'x', lambda p, n: mix(lin('2a6a84'), lin('b8f0e8'), smooth(-.6, .8, n.z * .5 + n.x * .6)), 1, mark=TIGHT)
    for s in (1, -1): take(ball((.245, .115 * s, .285), (.030, .055, .040), seg=18), 'x', flat(lin('fff4c0')), 5, mark=K(1)); part(ball((.268, .108 * s, .283), (.013, .022, .026), seg=10), dark(), 'x'); wind([(.27, .03 * s, .355), (.285, .12 * s, .385), (.22, .22 * s, .335), (.14, .30 * s, .24)], [.026, .038, .032, .006], 8, lambda p, n: mix(lin('a8d8e0'), lin('ffffff'), smooth(-.2, .9, n.z)), 1)
    def crown(u, v): a = u * math.tau; h = .26 + .16 * abs(math.sin(a * 3.5)); return ((.265 + .13 * v ** 1.6) * math.cos(a), (.265 + .13 * v ** 1.6) * math.sin(a), .42 + h * v - .05 * v ** 4)
    sheet(12, 70, crown, .035, 'x', lambda u, v, side: mix(lin('1f6a90'), FOAMY, v ** 1.4), lambda u, v, side: 5, lambda u, v, side: .35 * v); pack('vyr_head')
    # the beard hangs from the chin: strands of water with two boats caught in it
    st = []
    for i in range(17): a = (i - 8) / 8; st.append([(.20 - .08 * abs(a), .24 * a, .02 + .12 * abs(a)), (.36 - .10 * abs(a), .34 * a, -.30), (.34 - .06 * abs(a), .40 * a + .05 * math.sin(i * 2), -.75 + .25 * abs(a)), (.44, .30 * a + .08 * math.sin(i * 3), -1.15 + .40 * abs(a))])
    for i, q in enumerate(st): wind(q, [.085, .105, .075, .010], 9, lambda p, n, k=i: mix(lin('7ac8d8') if k % 2 else lin('4aa0ba'), lin('ffffff'), smooth(-.2, .9, n.z * .5 + n.x * .7) * .85), 0)
    for i in range(len(kit.UV)): kit.UV[i] = (min(.55, max(0, .0 - kit.P[i].z) * .5), 0)
    for y, z, t in ((.10, -.42, .25), (-.16, -.74, -.3)):
        q = V((.50, y, z)); wind([tuple(q + V((.02, -.22, .10))), tuple(q + V((.03, 0, .0))), tuple(q + V((.02, .22, .10)))], [.02, .085, .02], 9, flat(lin('8a4a2c')), 0); wind([tuple(q), tuple(q + V((0, 0, .30)))], [.014, .008], 6, flat(SILVER), 0)
        def sl(u, v, q=q): return (q.x + .03 * math.sin(v * 3), q.y + (.02 + .15 * v) * (1 - u), q.z + .08 + .22 * u)
        sheet(5, 5, sl, .008, 'x', lambda u, v, side: lin('fff0dc'), lambda u, v, side: 0, lambda u, v, side: 0)
    for s in (1, -1):
        for k in range(4): wind([(.33, .02 * s, .150 - .008 * k), (.375 - .01 * k, .11 * s, .125 - .015 * k), (.32, .23 * s, .03 - .03 * k), (.27 - .02 * k, .33 * s, -.03 - .06 * k), (.27, .42 * s, .05 - .05 * k)], [.022, .038, .034, .022, .004], 8, lambda p, n: mix(lin('8ac8d8'), lin('ffffff'), smooth(-.3, .8, n.z * .6 + n.x * .5)), 0)
    pack('vyr_beard')
    # an arm along +X, one metre and a half with the fist
    take(solid(limb([((0, 0, 0), .20), ((.42, 0, -.03), .165), ((.86, 0, .0), .15), ((1.10, 0, 0), .13)]) + [((1.26, 0, 0), (.17, .15, .16))] + limb([((1.30, .11, .10), .06), ((1.40, .02, .14), .06), ((1.38, -.08, .08), .05)]), .028, 3, .5), 'x', tone, 1, mark=TIGHT)
    for x in (.98, 1.05): wind([(x, q[1], q[2]) for q in ((0, .175 * math.cos(a), .175 * math.sin(a)) for a in (i / 10 * math.tau for i in range(11)))], [.030] * 11, 7, flat(ROPE), 0, n=2)
    pack('vyr_arm')
    # the anchor: hangs from its ring at zero, down -Z
    ir = lambda p, n: mix(mix(lin('1c2630'), lin('9ab4bc'), smooth(-.4, .9, n.z * .4 + n.x * .6)), RUST, .55 * smooth(.55, .9, noise(p, 7)))
    wind([(0, .13 * math.cos(a), -.10 + .13 * math.sin(a)) for a in (i / 10 * math.tau for i in range(11))], [.035] * 11, 8, ir, 2, n=2); wind([(0, 0, -.2), (0, 0, -.8), (0, 0, -1.45)], [.07, .075, .10], 10, ir, 2); wind([(0, -.42, -.38), (0, 0, -.36), (0, .42, -.38)], [.05, .06, .05], 9, ir, 2)
    wind([(0, -.66, -.95), (0, -.50, -1.30), (0, 0, -1.55), (0, .50, -1.30), (0, .66, -.95)], [.03, .085, .11, .085, .03], 10, ir, 2)
    for s in (1, -1): take(solid([((0, .60 * s, -1.08), (.05, .13, .16)), ((0, .68 * s, -.90), (.03, .06, .10))], .018, 2, .6), 'x', ir, 2, mark=TIGHT)
    shells((0, 0, -1.4), 10, .05, (.06, .35, .12)); weed((0, 0, -.5), 10, .4, .08); pack('anchor')
    # a lump of sea that falls from above: a stone wrapped in water
    take(solid([((0, 0, 0), (.30, .30, .34))] + [((d.x * .26, d.y * .26, d.z * .28), .11) for d in (V((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized() for _ in range(9))], .035, 2, .5), 'x', lambda p, n: mix(lin('0e3a54'), FOAMY, .75 * smooth(.2, .9, noise(p, 5) * .6 + n.z * .5)), 5, mark=lambda p, n: .4 * smooth(.6, .9, noise(p, 8))); pack('gout')


ALL = {'ways': ways, 'signs': signs, 'shore': shore, 'fish': fish, 'folk': folk, 'lord': lord}
for n in (WANT[1:] or ALL): ALL[n]()
