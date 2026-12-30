"""The face of a god, drawn as one smooth sheet: a profile from the crown to the throat, a width at each height, and on it a few soft
swellings: brow, bridge, wings of the nose, cheekbones, lips, chin. Being a function and not a heap of balls, it has no bumps,
so the light lies on it in large clean shapes. Lengths are those of a head whose eyes are at height 0 and whose chin is at -.146.
"""
from beast_kit import *

# height by height: front (x, z), back (x, z), half of the width
PROFILE = [((-.024, .180), (-.026, .180), .001), ((.022, .176), (-.070, .175), .046), ((.064, .158), (-.110, .150), .083), ((.091, .126), (-.136, .112), .1050), ((.1035, .088), (-.147, .066), .1155), ((.1085, .050), (-.146, .022), .1185),
           ((.1070, .014), (-.138, -.016), .1170), ((.1085, -.022), (-.124, -.046), .1125), ((.1100, -.056), (-.108, -.066), .1035), ((.1085, -.088), (-.092, -.080), .0880), ((.1020, -.118), (-.078, -.092), .0650), ((.0880, -.139), (-.070, -.102), .0440), ((.0620, -.147), (-.064, -.110), .0340), ((.0220, -.138), (-.056, -.116), .0240), ((-.018, -.126), (-.022, -.124), .001)]
SHAPE = dict(wide=1.0, jaw=1.0, chin=1.0, brow=1.0, cheek=1.0, round=0.0, nose=1.0, broad=1.0, bridge=1.0, lips=1.0, eye=1.0, hollow=1.0)


def spline(rows, t):
    """Catmull-Rom through equally spaced rows of numbers."""
    n = len(rows) - 1; t = min(max(t, 0), 1) * n; i = min(int(t), n - 1); f = t - i; g = lambda k: np.array(rows[min(max(k, 0), n)], float); a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
    return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)


def visage(H, k=1.0, rows=118, cols=104, slit=None, **own):
    """Gives (volume, at, on): `at` = a place in the head's own measure, `on(y, z)` = the skin there and the way it looks.
    `slit` = (how wide, how far its ends are lifted): the skin is cut open between the lips, and `on.share` says what follows the jaw."""
    q = {**SHAPE, **own}; H = V(H)
    table = [(f[0], f[1], b[0], b[1], w) for f, b, w in PROFILE]; at = lambda x, y, z: (H.x + x * k, H.y + y * k, H.z + z * k)
    hill = lambda y, z, cy, cz, sy, sz: math.exp(-((y - cy) / sy) ** 2 - ((z - cz) / sz) ** 2)
    def features(y, z):
        """How far the skin stands out here, and how much of that goes sideways."""
        y = abs(y); out = side = 0
        # the brow is a soft shelf, the eye lies in a shallow bowl under it
        out += .0065 * q['brow'] * hill(y, z, .046, .044 + .10 * max(0, .03 - y), .044, .0135) - .0088 * q['hollow'] * hill(y, z, .050 * q['eye'], -.001, .034, .027) - .004 * hill(y, z, .024, .004, .012, .020)
        # cheekbone, cheek, and the plane that falls from it to the jaw
        c = .0070 * q['cheek'] * hill(y, z, .070, -.036, .026, .017); out += c * .6; side += c * .75
        r = .0100 * q['round'] * hill(y, z, .058, -.062, .032, .030); out += r * .7; side += r * .55
        out -= .0040 * q['cheek'] * (1 - q['round']) * hill(y, z, .060, -.080, .022, .022)
        # nose: a bridge that rises steadily, a tip, two wings, a clean step beneath
        L = -.0375; t = smooth(.036, L, z); under = smooth(L - .0150, L + .0010, z)
        ridge = (.0030 * q['bridge'] + .0225 * q['nose'] * t ** 1.35) * smooth(.050, .026, z) * under; w = (.0082 + .0052 * t ** 2) * q['broad']
        out += ridge * math.exp(-abs(y / w) ** 2.3) + .0095 * q['nose'] * math.exp(-((y - .0125 * q['broad']) / (.0068 * q['broad'])) ** 2 - ((z + .0395) / .0078) ** 2) * under
        # mouth: a muzzle too soft to be seen, two lips and the crease between them
        m = q['lips']; bow = .0016 * smooth(0, .006, y) * smooth(.016, .006, y)
        out += .0050 * hill(y, z, 0, -.080, .034, .020) - .0016 * hill(y, z, 0, -.060, .0035, .008)
        out += .0052 * m * hill(y, z, 0, -.0725 + bow, .0205, .0050) + .0068 * m * hill(y, z, 0, -.0850, .0170, .0056) - .0042 * hill(y, z, 0, -.0782, .0260, .0023) - .0035 * hill(y, z, 0, -.0975, .018, .0060) - .0022 * hill(y, z, .031, -.079, .006, .007)
        out += .0085 * q['chin'] * hill(y, z, 0, -.123, .024, .015)
        return out, side
    def point(t, a):
        fx, fz, bx, bz, w = spline(table, t); low = smooth(-.03, -.125, fz); w *= q['wide'] * (1 + (q['jaw'] - 1) * low); fz -= .146 * (q['chin'] - 1) * low * .35
        c, s = math.cos(a), math.sin(a); f = math.copysign(abs(c) ** .80, c); x = (fx + bx) / 2 + (fx - bx) / 2 * f; z = (fz + bz) / 2 + (fz - bz) / 2 * f; y = w * math.copysign(abs(s) ** .90, s)
        if c > .05:
            out, side = features(y, z); g = smooth(.05, .42, c); x += out * g; y += math.copysign(side, y) * g
        return x, y, z
    # rows crowd together between the brow and the chin, columns in front
    ts = [i / 1000 for i in range(1001)]; load = [1 + 2.6 * smooth(.30, .40, t) * smooth(.80, .70, t) for t in ts]; run = np.cumsum(load); run = (run - run[0]) / (run[-1] - run[0]); T = np.interp(np.linspace(0, 1, rows + 1), run, ts)
    A = [math.pi * math.copysign(abs(u) ** 1.55, u) for u in np.linspace(-1, 1, cols + 1)[:-1]]
    raw = [point(t, a) for t in T for a in A]; cut = {}
    if slit:
        half, crease = .0290 * slit[0], lambda y: -.0781 + 1.6 * slit[1] * min(1.6, y / (.0290 * slit[0])) ** 2
        r = min(range(rows + 1), key=lambda i: abs(point(T[i], 0)[2] - crease(0)) if T[i] > .3 else 9)
        for j, a in enumerate(A):   # the rows bend until one of them runs exactly along the crease
            y = abs(raw[r * cols + j][1]); fade = smooth(2.2, 1.2, y / half)
            if not fade or math.cos(a) < 0: continue
            lo, hi = T[r - 5], T[r + 5]
            for _ in range(30): mid = (lo + hi) / 2; q_ = point(mid, a); lo, hi = (mid, hi) if q_[2] > crease(abs(q_[1])) else (lo, mid)
            for i in range(r - 14, r + 15): raw[i * cols + j] = point(T[i] + (lo - T[r]) * fade * math.exp(-((i - r) / 5) ** 2), a)
        open_ = [j for j in range(cols) if math.cos(A[j]) > 0 and abs(raw[r * cols + j][1]) < half]
        open_.sort(key=lambda j: raw[r * cols + j][1])
        # each lip rolls in: the edge that is seen, its wet inner side, and a rim that hides behind the other lip
        for j in open_:
            i = r * cols + j; x, y, z = raw[i]; e = (1 - (y / half) ** 2) ** .5; raw[i] = (x, y, z + .00045)
            cut[j] = [i, len(raw), len(raw) + 1, len(raw) + 2, len(raw) + 3, len(raw) + 4]
            raw += [(x - .0050 * e, y, z + .0009 + .0008 * e), (x - .0120 * e, y, z + .0011 + .0040 * e), (x, y, z - .00045), (x - .0050 * e, y, z - .0009 - .0008 * e), (x - .0120 * e, y, z - .0011 - .0046 * e)]
    vs = [at(*p) for p in raw]; fs = [(i * cols + j, i * cols + (j + 1) % cols, (i + 1) * cols + (j + 1) % cols, (i + 1) * cols + j) for i in range(rows) for j in range(cols)]
    if slit:
        low = {cut[j][0]: cut[j][3] for j in open_}; fs = [tuple(low.get(v, v) for v in f) if n // cols >= r else f for n, f in enumerate(fs)]
        ends = [min((j for j in range(cols) if math.cos(A[j]) > 0 and s * raw[r * cols + j][1] >= half), key=lambda j: abs(raw[r * cols + j][1])) for s in (-1, 1)]
        for a, b in zip([None, *open_], [*open_, None]):
            for up in (0, 3):
                strip = []
                for m in (0, 1):
                    if a is None: p_, q_ = (r * cols + ends[0],) * 2
                    else: p_, q_ = cut[a][up + m], cut[a][up + m + 1]
                    if b is None: s_, t_ = (r * cols + ends[1],) * 2
                    else: s_, t_ = cut[b][up + m], cut[b][up + m + 1]
                    f = [v for n, v in enumerate((p_, s_, t_, q_)) if v not in (p_, s_, t_, q_)[:n]]
                    if len(f) > 2: strip.append(tuple(f if up == 0 else reversed(f)))
                fs += strip
    fs = [tuple(reversed(f)) for f in fs]
    me = bpy.data.meshes.new('face'); me.from_pydata(vs, [], fs); me.update(); o = bpy.data.objects.new('face', me); bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.0004); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    front = [V(p) for p in raw[:(rows + 1) * cols] if p[0] > .02]; yz = np.array([(p.y, p.z) for p in front]); xs = np.array([p.x for p in front])
    def on(y, z, lift=0):
        """The skin at this height and to this side, `lift` above it."""
        def x(y, z): d = (yz[:, 0] - y) ** 2 + (yz[:, 1] - z) ** 2; near = np.argsort(d)[:6]; w = 1 / (d[near] + 1e-7); return float((xs[near] * w).sum() / w.sum())
        e = .006; n = V((1, -(x(y + e, z) - x(y - e, z)) / (2 * e), -(x(y, z + e) - x(y, z - e)) / (2 * e))).normalized(); p = V((x(y, z), y, z)) + n * lift
        return V(at(*p)), n
    if slit:
        def share(p):
            """How much of the skin at `p` goes with the jaw: all of the lower lip, nothing of the upper one, half of the corners between them."""
            x, y, z = (V(p) - H) / k; y = abs(y); d = crease(y) - z; u = min(1, y / half); edge = .5 * u ** 3; wide = .012 + .75 * max(0, y - half)
            s = 1 - edge if d > 0 else edge; s = s + (1 - s) * smooth(0, wide, d) if d > 0 else s * (1 - smooth(0, wide, -d))
            s *= smooth(-.050, .045, x) * (1 - .75 * smooth(-.128, -.165, z) * smooth(.085, .03, x))
            return [(n, w) for n, w in (('head', 1 - s), ('jaw', s)) if w > .004]
        on.share, on.slit, on.k, on.half, on.crease = share, slit, k, half, crease
        on.at, on.lip = at, lambda y: float(np.interp(y, *zip(*[(raw[r * cols + j][1], raw[r * cols + j][0]) for j in open_])))
    return o, at, on


def lobes(H, k=1.0, y0=.114):
    """Ears: a rim, a hollow, a lobe."""
    at = lambda x, y, z: (H[0] + x * k, H[1] + y * k, H[2] + z * k)
    return solid([b for y in (1, -1) for b in limb([(at(-.012, (y0 + .004) * y, -.040), .0100 * k), (at(-.024, (y0 + .011) * y, -.008), (.0125 * k, .0085 * k, .014 * k)), (at(-.022, (y0 + .014) * y, .022), (.0140 * k, .0080 * k, .012 * k)), (at(-.004, (y0 + .010) * y, .028), .0085 * k), (at(.002, (y0 + .003) * y, .004), .0075 * k)])], .0045 * k, 3, .5)


def stroke(on, line, thick=.34, seg=8, fine=5):
    """A brow or a lash as a pen draws it: `line` = ((y, z), half of the width, how far above the skin), ... It swells, tapers and follows the face."""
    pts = [spline([(*p, w, l) for p, w, l in line], i / (fine * (len(line) - 1))) for i in range(fine * (len(line) - 1) + 1)]; seat = [on(y, z, l) for y, z, w, l in pts]; vs, fs = [], []
    for i, ((p, n), q) in enumerate(zip(seat, pts)):
        d = (seat[min(i + 1, len(seat) - 1)][0] - seat[max(0, i - 1)][0]).normalized(); b = n.cross(d).normalized(); w = max(.0003, q[2])
        vs += [tuple(p + b * math.cos(a) * w + n * math.sin(a) * w * thick) for a in (j / seg * math.tau for j in range(seg))]
    for i in range(len(seat) - 1): fs += [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for j in range(seg)]
    fs += [tuple(reversed(range(seg))), tuple(range(len(vs) - seg, len(vs)))]
    me = bpy.data.meshes.new('stroke'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('stroke', me); bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o['along'] = [i / (len(seat) - 1) for i in range(len(seat)) for _ in range(seg)]; return o


def gaze(on, y, col, k=1.0, z=-.002, across=.0500, wide=1.0, high=1.0, bone='eyes', iris=1.0, pupil='100a14'):
    """An eye that lies in the skin and not on it: white, iris, pupil and two lights, each a thin leaf on the ball.
    The dark of the lashes shows above it only; the lids, the rim and the threads of the iris are drawn by the shader."""
    e, n = on(across * y, z, -.0040); turn = math.atan2(abs(n.y) * .9 + .10, n.x); f = V((math.cos(turn), math.sin(turn) * y, 0)); r = (0, 0, turn * y)
    if os.environ.get('TALLY'): print('EYE', tuple(round(q, 4) for q in e), 'aside', round(math.degrees(turn)))
    W, T, D = .0375 * wide, .0325 * high, .0125; size = lambda *q: tuple(v * k for v in q)
    part(ball(e + (f * -.0006 + V((0, .0012 * y, .0028))) * k, size(.0120, .0395 * wide, .0345 * high), r, 20), mat('dark', '1b1420'), bone)
    part(ball(e + f * .0012 * k, size(D, W, T), r, 24), mat('teeth', 'f6f1ec'), bone)
    leaf = leaves(e + f * .0012 * k, r, (D, W, T), bone, k)
    q = -.0030 * y   # both look a little inwards, at whoever stands before them
    leaf(q, -.0004, .0250 * iris, .0275 * iris * high, .0008, 'iris', col); leaf(q, -.0004, .0098 * iris, .0128 * iris, .0016, 'dark', pupil, 3, 20)
    leaf(q + .0080, .0105 * high, .0074, .0082, .0024, 'white', 'ffffff', 3, 16); leaf(q - .0088, -.0106 * high, .0036, .0040, .0024, 'white', 'ffffff', 2, 12)


def skin(H, k, base, warm, lip, blush=.30, shade=.80, more=None):
    """Colour of a face: one clean tone, a breath of blood in cheeks, nose and ears, a soft shade in the fold over the eye, lips."""
    def paint(p, n):
        x, y, z = (p.x - H[0]) / k, abs(p.y) / k, (p.z - H[2]) / k; spot = lambda cy, cz, sy, sz: math.exp(-((y - cy) / sy) ** 2 - ((z - cz) / sz) ** 2) * smooth(.02, .07, x)
        c = mix(base * .94, base, smooth(-.8, .4, n.z + .6 * n.x)); c = mix(c, warm, blush * spot(.066, -.044, .026, .017) + blush * .9 * spot(0, -.036, .013, .010) + .40 * smooth(.108, .122, y) * smooth(.05, .03, abs(z)) * smooth(.04, .0, x))
        c = mix(c, base * shade * np.array((1, .90, .92)), .75 * spot(.050, .024, .030, .0095) + .35 * smooth(-.128, -.16, z)); bow = .0016 * smooth(0, .006, y) * smooth(.016, .006, y)
        c = mix(c, lip, .85 * max(smooth(.0066, .0040, abs(z + .0728 - bow)) * smooth(.0235, .0170, y), smooth(.0074, .0046, abs(z + .0848)) * smooth(.0205, .0150, y)) * smooth(.07, .09, x)); return more(c, p, n, x, y, z) if more else c
    return paint


def mouth(on, wide=1.0, up=.0014, col='6a2230'):
    """The line between the lips; `up` lifts its ends."""
    line = [((.0290 * wide * t, -.0781 + up * t * t * 1.6), .0021 * (1 - abs(t) ** 2.2) + .0004, .0002) for t in (i / 5 - 1 for i in range(11))]
    if not hasattr(on, 'share'): part(stroke(on, line, .5, 6, 3), mat('mouth', col), 'jaw'); return
    # drawn along the edge of the lower lip: while the mouth is shut it is the line between the two
    part(stroke(on, [((y * .95, z - .0012), w * .62, l) for (y, z), w, l in line], .5, 6, 3), mat('mouth', col), lambda p: on.share(p - V((0, 0, .0012 * on.k))))
    inside(on, col)


def surface(rows, cols, at, name, col, bone, seen):
    """A plain sheet of the small parts, `at(u, v)`, u and v 0..1. It is drawn from the side of the point `seen`."""
    vs = [at(i / cols, j / rows) for j in range(rows + 1) for i in range(cols + 1)]; w = cols + 1; fs = [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(rows) for i in range(cols)]
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); me.update()
    if sum(q.normal.dot(V(seen) - q.center) * q.area for q in me.polygons) < 0: me.flip_normals(); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return part(o, mat(name, col), bone)


def inside(on, col, depth=.052):
    """What an open mouth shows: a dark hollow with a palate and a floor, two rows of teeth, a tongue. Shut, all of it lies behind the lips."""
    at, half, lip, crease = on.at, on.half, on.lip, on.crease
    # the hollow: from behind the upper lip over the palate, down the throat, and along the floor to the lower lip
    path = [(-.0105, .0046), (-.022, .0140), (-.045, .0185), (-.066, .0120), (-.078, -.004), (-.066, -.0200), (-.045, -.0240), (-.022, -.0185), (-.0105, -.0052)]
    def bag(u, v):
        t = 2 * u - 1; y = half * t; e = (1 - min(1, abs(t)) ** 2.6) ** .5; dx, dz = spline(path, v); grow = 1 + .16 * math.sin(math.pi * v); return at(lip(y) + dx * (.10 + .90 * e) * depth / .078, y * grow, crease(abs(y)) + dz * (.12 + .88 * e))
    # what lies above goes with the skull, what lies below with the jaw, and the throat stretches between them
    top = lambda p: smooth(-.0800, -.0760, (p.z - on.at(0, 0, 0)[2]) / on.k)
    def held(p):
        x = (p.x - on.at(0, 0, 0)[0]) / on.k; s = 1 - top(p); s = s + (.5 - s) * smooth(.078, .060, x); return [(n, w) for n, w in (('head', 1 - s), ('jaw', s)) if w > .004]
    surface(20, 22, bag, 'mouth', '5c1a28', held, at(lip(0) - .026, 0, crease(0) - .003))
    def row(n, back, high, low, bone, span, notch):
        def tooth(u, v):
            t = (2 * u - 1) * span; y = half * t; s = abs(math.sin(math.pi * n * u)) ** .28; end = 1 - .30 * abs(t) ** 3; bulge = .0010 * s * math.sin(math.pi * min(1, .15 + .8 * v)); edge = notch * (1 - s)
            z = high + (low + math.copysign(edge, high - low) - high) * v * end; x = lip(y) - back - .020 * t * t + bulge; return at(x, y, crease(abs(y)) + z)
        surface(6, n * 6, tooth, 'teeth', 'f6f1ec', bone, at(1, 0, crease(0)))
    row(6, .0105, .0100, -.0066, 'head', .90, .0010)
    row(6, .0150, -.0170, -.0040, 'jaw', .78, .0008)
    part(ball(at(lip(0) - .033, 0, crease(0) - .0112), tuple(q * on.k for q in (.0215, .0185, .0068)), (0, .16, 0), 16), mat('tongue', 'c9505c'), 'jaw')


def brows(on, colour, line, bone='head'):
    """`line` is one brow from the bridge outwards: (y, z, half of its width). The hair runs along it."""
    for y in (1, -1): take(stroke(on, [((a * y, b), w, .0012 + w * .10) for a, b, w in line], .42, 10, 6), bone, colour, kind_hair)


def kind_hair(p, n): return 3.45


def lashes(on, z=-.002, across=.0500, wide=1.0, high=1.0, thick=1.0, col='1b1420'):
    """A line over the fold of the lid; hers ends in a small wing."""
    for y in (1, -1):
        arc = [(-.0350, .0165, .0006), (-.0200, .0290, .0016), (.0020, .0345, .0021), (.0220, .0290, .0024), (.0365, .0160, .0022), (.0450, .0105, .0004)]
        part(stroke(on, [(((across + a * wide) * y, z + b * high), w * thick, .0004) for a, b, w in arc], .5, 6, 4), mat('dark', col), 'head')
