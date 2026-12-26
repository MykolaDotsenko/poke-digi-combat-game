"""The human body every god is dressed on: joints, a face, fists, cloth that hangs in a sheet, locks of hair.
Colour comes with each point. uv.y = kind + .9 * how far around (0 in front, 1 behind), kinds:
0 cloth, 1 skin, 2 forged plate, 3 hair, 4 scale armour, 5 gold, 6 leather, 7 stone and wood, 8 feathers, 9 fur.
uv.x = how far along: on cloth 0 is the hem, where the pattern is woven.
"""
from beast_kit import *

SIDES = (('L', 1), ('R', -1))
around = lambda c=(0, 0): lambda p: abs(math.atan2(p[1] - c[1], p[0] - c[0])) / math.pi
kind = lambda k, f=None: (lambda p, n: k + .9 * min(.999, max(0, f(p)))) if f else k + .45
flat = lambda c: lambda p, n: c


def frame(wide=1.0, tall=1.0):
    """Joints of a grown human body, metres. `wide` spreads the shoulders."""
    z = lambda v: v * tall
    BONES.update({
        'hips': (None, (0, 0, z(1.03)), (0, 0, z(1.17))), 'spine': ('hips', (0, 0, z(1.17)), (.005, 0, z(1.36))), 'chest': ('spine', (.005, 0, z(1.36)), (0, 0, z(1.72))),
        'head': ('chest', (.012, 0, z(1.775)), (.05, 0, z(2.07))), 'jaw': ('head', (.035, 0, z(1.90)), (.15, 0, z(1.845))), 'eyes': ('head', (.09, 0, z(1.99)), (.2, 0, z(1.99)))})
    for s, y in SIDES:
        a = .285 * wide
        BONES.update({'arm' + s: ('chest', (-.005, a * y, z(1.655)), (-.02, (a + .115) * y, z(1.345))), 'fore' + s: ('arm' + s, (-.02, (a + .115) * y, z(1.345)), (.035, (a + .19) * y, z(1.055))), 'hand' + s: ('fore' + s, (.035, (a + .19) * y, z(1.055)), (.055, (a + .215) * y, z(.90))),
                      'leg' + s: ('hips', (0, .125 * y, z(1.0)), (.035, .165 * y, z(.555))), 'shin' + s: ('leg' + s, (.035, .165 * y, z(.555)), (-.02, .18 * y, z(.115))), 'foot' + s: ('shin' + s, (-.02, .18 * y, z(.115)), (.19, .205 * y, z(.03)))})
    GIRTH.update({'hips': .22, 'spine': .22, 'chest': .24, 'head': .16, 'jaw': .055})
    for s in 'LR': GIRTH.update({'arm' + s: .10, 'fore' + s: .08, 'hand' + s: .07, 'leg' + s: .13, 'shin' + s: .09, 'foot' + s: .08})


def fist(s, y, skin, k=1.0, kd=None):
    """A closed hand around something that points forward: palm inwards, thumb over the fingers."""
    a, b = V(BONES['hand' + s][1]), V(BONES['hand' + s][2]); d = (b - a).normalized(); f = (V((1, 0, 0)) - d * d.x).normalized(); inn = d.cross(f).normalized(); inn = inn if inn.y * y < 0 else -inn
    at = lambda u, v, w: a + d * u * k + f * v * k + inn * w * k
    balls = limb([(a - d * .02 * k, (.040 * k, .036 * k, .04 * k)), (at(.05, 0, 0), (.055 * k, .040 * k, .05 * k))]) + [(at(.075, .012, -.006), (.062 * k, .040 * k, .056 * k))]
    for i, v in enumerate((.052, .018, -.016, -.047)):
        r = (.0215, .0225, .0215, .019)[i] * k; l = (.0, .006, .002, -.008)[i]
        balls += limb([(at(.098, v, -.018), r), (at(.140 + l, v, .004), r * 1.02), (at(.142 + l, v, .042), r * .98), (at(.104 + l, v, .062), r * .92), (at(.080, v, .050), r * .8)])
    balls += limb([(at(.030, .052, .012), .024 * k), (at(.070, .078, .036), .0225 * k), (at(.108, .062, .066), .020 * k), (at(.118, .030, .076), .017 * k)])
    take(solid(balls, .0072 * k, 3, .7), 'hand' + s, skin, kd or kind(1))
    return at(.108, 0, .034), f, d


def locks(strands, bones, colour, vox=.008, passes=3, ratio=.75, power=5, axis=None):
    """Hair as an animator draws it: a few thick locks that taper. Each is ((point, radius), ...); uv.x runs from root to tip."""
    for pts in strands:
        line = [V(p) for p, _ in pts]; total = sum((b - a).length for a, b in zip(line, line[1:]))
        def along(p, n, line=line, total=total):
            best, run, out = 9, 0, 0
            for a, b in zip(line, line[1:]):
                ab = b - a; t = max(0, min(1, (p - a).dot(ab) / max(1e-9, ab.length_squared))); d = (p - (a + ab * t)).length
                if d < best: best, out = d, (run + t * ab.length) / total
                run += ab.length
            return out
        mid = line[len(line) // 2]; take(solid(limb(pts), vox, passes, ratio), bones, colour, kind(3, lambda p, mid=mid: .5 + 2.2 * ((p - mid).y + (p - mid).x * .6)), power, along)


def sheet(rows, cols, at, thick, bones, colour, kd, mark, soft=2, power=4):
    """Cloth: a grid of points `at(u, v)` (u across 0..1, v from top to hem 0..1), given a little thickness."""
    pts = [[V(at(i / cols, j / rows)) for i in range(cols + 1)] for j in range(rows + 1)]; vs, fs, us = [], [], []
    def normal(j, i):
        a, b = pts[j][min(cols, i + 1)] - pts[j][max(0, i - 1)], pts[min(rows, j + 1)][i] - pts[max(0, j - 1)][i]; return a.cross(b).normalized()
    N0 = [[normal(j, i) for i in range(cols + 1)] for j in range(rows + 1)]
    for side in (1, -1):
        for j in range(rows + 1):
            for i in range(cols + 1): vs.append(tuple(pts[j][i] + N0[j][i] * side * thick / 2)); us.append((i / cols, j / rows, side))
    w, n = cols + 1, (rows + 1) * (cols + 1); q = lambda j, i, s: s * n + j * w + i
    for j in range(rows):
        for i in range(cols): fs += [(q(j, i, 0), q(j, i + 1, 0), q(j + 1, i + 1, 0), q(j + 1, i, 0)), (q(j, i, 1), q(j + 1, i, 1), q(j + 1, i + 1, 1), q(j, i + 1, 1))]
    for j in range(rows): fs += [(q(j, 0, 0), q(j + 1, 0, 0), q(j + 1, 0, 1), q(j, 0, 1)), (q(j, cols, 1), q(j + 1, cols, 1), q(j + 1, cols, 0), q(j, cols, 0))]
    for i in range(cols): fs += [(q(rows, i, 0), q(rows, i + 1, 0), q(rows, i + 1, 1), q(rows, i, 1)), (q(0, i, 1), q(0, i + 1, 1), q(0, i + 1, 0), q(0, i, 0))]
    me = bpy.data.meshes.new('sheet'); me.from_pydata(vs, [], fs); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = bpy.data.objects.new('sheet', me); bpy.context.collection.objects.link(o); me.update()
    look = {tuple(round(x, 5) for x in v.co): us[v.index] for v in me.vertices}; uvs = lambda p: look[tuple(round(x, 5) for x in p)]
    take(o, bones, lambda p, n: colour(*uvs(p)), lambda p, n: kd(*uvs(p)), power, lambda p, n: mark(*uvs(p)), soft)


def face(H, k=1.0, vox=.0058, ratio=.5, young=0, nose=1.0):
    """A drawn face: deep sockets under a strong brow, a straight nose, a square chin. `H` = middle of the head; `young` fills the cheeks and softens the chin, `nose` = how far it stands out."""
    at = lambda x, y, z: (H[0] + x * k, H[1] + y * k, H[2] + z * k); r = lambda *q: tuple(v * k for v in q)
    balls = [(at(-.018, 0, .048), r(.136, .120, .128)), (at(.026, 0, -.004), r(.096, .100, .110)), (at(.050, 0, -.092), r(.074, .070, .056)), (at(-.03, 0, -.06), r(.09, .085, .10)), (at(.085, 0, .070), r(.050, .078, .045))]
    balls += limb([(at(.098, .022 - .006 * young, -.140 + .010 * young), .026 * k), (at(.106, 0, -.143 + .011 * young), .029 * k), (at(.098, -.022 + .006 * young, -.140 + .010 * young), .026 * k)])   # chin
    for y in (1, -1):
        balls += limb([(at(.076, .094 * y, .040), .018 * k), (at(.112, .058 * y, .050), .020 * k), (at(.128, .020 * y, .040), .019 * k)])   # brow
        balls += limb([(at(.060, .092 * y, -.034), r(.026, .018, .020)), (at(.094, .066 * y, -.046), r(.030, .030, .022)), (at(.110, .040 * y, -.062), r(.024, .024, .020))]) if not young else [(at(.068, .064 * y, -.050), r(.060, .049, .055)), (at(.050, .062 * y, -.088), r(.060, .047, .050)), (at(.040, .080 * y, -.020), r(.060, .036, .060))]   # cheekbone, or a round cheek
        balls += limb([(at(.000, .092 * y, -.060), r(.028, .018, .034)), (at(.030, .080 * y, -.106), r(.026, .018, .026)), (at(.090, .036 * y, -.138), .026 * k)])   # jaw
        balls += [(at(-.016, .121 * y, -.012), r(.027, .011, .038), (.0, .25, -.35 * y)), (at(.116 + .030 * nose, .0155 * y, -.043), r(.016, .013, .011))]   # ear, nostril
    balls += limb([(at(.116, 0, .040), .016 * k), (at(.116 + .022 * nose, 0, .006), .0145 * k), (at(.116 + .048 * nose, 0, -.027), .0175 * k * (.3 + .7 * nose)), (at(.116 + .050 * nose, 0, -.038), .0185 * k * (.3 + .7 * nose))])
    balls += limb([(at(.110, 0, -.076), r(.026, .040, .016)), (at(.106, 0, -.104), r(.028, .034, .015))])
    return solid(balls, vox * k, 5 + 5 * young, ratio), at


def eye(e, y, turn, k, col, bone='eyes'):
    """Outline, white, iris, pupil and two glints. The lids are drawn by the shader."""
    f = V((math.cos(turn), math.sin(turn) * y, 0)); r = (0, 0, turn * y); e = V(e); inn = V((0, -.0035 * y * k, -.001 * k))
    for d, size, m, c, o, g in ((0, (.013, .0395, .0350), 'dark', '1b1420', None, 18), (.0035, (.0130, .0365, .0318), 'teeth', 'f8f4ec', None, 18), (.0100, (.0080, .0262, .0282), 'dark', '15101a', inn, 16), (.0118, (.0078, .0232, .0252), 'iris', col, inn, 16),
                              (.0160, (.0056, .0110, .0140), 'dark', '15101a', inn, 12), (.0185, (.0040, .0082, .0092), 'white', 'ffffff', inn + V((0, .0085 * k, .0115 * k)), 8), (.0190, (.0028, .0042, .0046), 'white', 'ffffff', inn + V((0, -.0085 * k, -.0105 * k)), 8)):
        part(ball(e + f * d * k + (o or V((0, 0, 0))), tuple(v * k for v in size), r, g), mat(m, c), bone)


def pinion(q, way, across, long, wide, bone, colour, up=.02, rows=8):
    """One blade of living metal, shaped like a feather. Its uv.x lies between 2 and 3: the shader knows a blade by that."""
    q, d, e = V(q), V(way).normalized(), V(across); e = (e - d * e.dot(d)).normalized(); o = d.cross(e)
    def at(u, v): w = wide * math.sin(math.pi * min(1, .26 + v * .52)) * (1 if v < .5 else max(.03, 1 - ((v - .5) / .5) ** 2)); return tuple(q + d * long * v + e * (u - .5) * 2 * w + o * up * math.sin(math.pi * u))
    sheet(rows, 4, at, .008, bone, colour, lambda u, v, side: 2 + .9 * abs(u - .5) * 1.99, lambda u, v, side: 2 + v, 0)


def gilt(o, bone, colour='ffc23e', k=5):
    """Small things of gold: rims, buckles, hoops. They belong to the skin and shine like the rest of it."""
    c = lin(colour); take(o, bone, lambda p, n: c, kind(k))


def rosette(c, n, r, bone, name='gem', col='ffe9a0', up=(0, 0, 1), seg=8):
    """The thunder sign carved over doors: six petals in a circle."""
    n = V(n).normalized(); u = n.cross(V(up)).normalized(); v = u.cross(n); c = V(c)
    for i in range(6):
        a = i * math.pi / 3; d = u * math.sin(a) + v * math.cos(a); q = n.cross(d)
        part(ball(c + d * r * .50, (1, 1, 1), seg=seg), mat(name, col), bone); o = PARTS[-1][0]
        for w in o.data.vertices: p = w.co - (c + d * r * .50); w.co = c + d * (r * .50 + p.dot(d) * r * .43) + q * p.dot(q) * r * .155 + n * p.dot(n) * r * .13
    return u, v


def tufts(many, bones, colour, power=4, seg=4):
    """Fur: flat tapering strands in one volume. Each is (root, way, long, wide, droop); `colour(v, i)` runs from root to tip. Kind 9, uv.x = root to tip."""
    vs, fs, al, look = [], [], [], {}
    for i, (q, way, long, wide, droop) in enumerate(many):
        q, d = V(q), V(way).normalized(); side = d.cross(V((0, 0, 1))); side = side.normalized() if side.length > .1 else V((0, 1, 0)); up = side.cross(d); base = len(vs); rings = 4
        for r in range(rings):
            v = r / rings; c = q + d * long * v - V((0, 0, 1)) * droop * long * v * v; w = wide * (.72 + .9 * v) * (1 - v) ** .55
            for k in range(seg): a = k / seg * math.tau; p = c + side * math.cos(a) * w + up * math.sin(a) * w * .42; vs.append(tuple(p)); al.append(v); look[tuple(round(x, 5) for x in p)] = (v, i)
        p = q + d * long - V((0, 0, 1)) * droop * long; vs.append(tuple(p)); al.append(1); look[tuple(round(x, 5) for x in p)] = (1, i)
        for r in range(rings - 1): fs += [(base + r * seg + k, base + r * seg + (k + 1) % seg, base + (r + 1) * seg + (k + 1) % seg, base + (r + 1) * seg + k) for k in range(seg)]
        fs += [(base + (rings - 1) * seg + k, base + (rings - 1) * seg + (k + 1) % seg, base + rings * seg) for k in range(seg)]
    me = bpy.data.meshes.new('fur'); me.from_pydata(vs, [], fs); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = bpy.data.objects.new('fur', me); bpy.context.collection.objects.link(o); me.update(); o['along'] = al
    at = lambda p: look.get(tuple(round(x, 5) for x in p), (.5, 0)); take(o, bones, lambda p, n: colour(*at(p)), lambda p, n: 9 + .9 * ((at(p)[1] * .618) % 1) * .99, power)
