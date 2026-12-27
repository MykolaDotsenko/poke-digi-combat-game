"""How the gods are drawn today: hair in sharp swept blades, hands with separate fingers, cloth that breaks into folds.
Everything here works on god_kit.py. `o['dim']` is a shade per point (1 = none): take() multiplies the colour by it.
"""
import random
from god_kit import *
from god_face import spline


def swept(vs, fs, us, dim, path, S, O, wide, thick, tone, ring=10):
    """One blade of hair: a lens in section, a ridge on its back, a point at its end."""
    base, rows = len(vs), len(path)
    for j, c in enumerate(path):
        t = j / (rows - 1)
        for i in range(ring):
            a = i / ring * math.tau; x, up = math.cos(a), math.sin(a)
            h = (abs(up) ** 1.25) * (1 if up > 0 else -.55)
            vs.append(tuple(c + S[j] * x * wide[j] + O[j] * h * thick[j])); us.append((t, .5 + .5 * x))
            dim.append(tone * (.74 + .26 * smooth(0, .16, t)) * (1 - .20 * smooth(.55, 1, abs(x))) * (1 if up >= -.1 else .72))
    for j in range(rows - 1):
        for i in range(ring): a, b = base + j * ring + i, base + j * ring + (i + 1) % ring; fs.append((a, a + ring, b + ring, b))
    fs += [tuple(base + i for i in range(ring)), tuple(base + (rows - 1) * ring + i for i in reversed(range(ring)))]


def tresses(strands, bones, colour, centre=(.0, 0, 1.99), many=3, flat=.62, power=5, splay=.75, stray=True, seed=1, step=.017):
    """Every lock ((point, radius), ...) becomes a sheaf of blades lying outwards from `centre`; their tips part."""
    rng = random.Random(seed); vs, fs, us, dim = [], [], [], []; centre = V(centre)
    for pts in strands:
        long = sum((V(b[0]) - V(a[0])).length for a, b in zip(pts, pts[1:])); rows = max(12, int(long / step))
        ts = [i / (len(pts) - 1) for i in range(len(pts))]; at = [[(t, V(p)[k]) for t, (p, _) in zip(ts, pts)] for k in range(3)]; rad = [(t, r) for t, (_, r) in zip(ts, pts)]
        full = max(r for _, r in pts); line = [V([float(spline(at[k], j / rows)[1]) for k in range(3)]) for j in range(rows + 1)]; R = [max(.0008, float(spline(rad, j / rows)[1])) for j in range(rows + 1)]
        T = [(line[min(rows, j + 1)] - line[max(0, j - 1)]).normalized() for j in range(rows + 1)]; O = []
        for c, t in zip(line, T): o = c - centre; o.z *= .45; o -= t * o.dot(t); O.append(o.normalized())
        S = [t.cross(o).normalized() for t, o in zip(T, O)]
        plan = [(0, .84, 1.0, .16)] + [(sg * (.60 + .1 * n), .66, rng.uniform(.80, .97), -.10 * n) for n in range((many - 1) // 2) for sg in (1, -1)]
        if stray: plan.append((rng.choice((-1, 1)) * rng.uniform(.25, .8), .17, rng.uniform(.86, 1.06), .52))
        for off, w, reach, lift in plan:
            path, wide, thick, s_, o_ = [], [], [], [], []; bend = rng.uniform(-.25, .25); tone = rng.uniform(.90, 1.06)
            for j in range(rows + 1):
                t = j / rows; q = min(rows, t * reach * rows); a = int(q); f = q - a; b = min(rows, a + 1); r = R[a] * (1 - f) + R[b] * f; c = line[a].lerp(line[b], f); s, o = S[a], O[a]
                if q >= rows and reach > 1: c = c + T[rows] * (t * reach - 1) * long
                body = max(r, full * .55 * (1 - smooth(.62, 1, t))); part_ = splay * full * smooth(.45, 1, t) ** 1.4
                path.append(c + s * (off * (body + part_) + bend * full * smooth(.5, 1, t)) + o * (lift * body + .18 * part_ * abs(off))); s_.append(s); o_.append(o)
                tip = min(1, ((1 - t) / .46)) ** .82; root = .10 + .90 * smooth(0, .20, t) ** .7; wide.append(max(.0006, body * w * tip * root)); thick.append(max(.0005, body * w * flat * tip * root))
            swept(vs, fs, us, dim, path, s_, o_, wide, thick, tone, 10 if w > .3 else 6)
    me = bpy.data.meshes.new('hair'); me.from_pydata(vs, [], fs); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = bpy.data.objects.new('hair', me); bpy.context.collection.objects.link(o); me.update()
    o['along'] = [u for u, _ in us]; o['dim'] = dim; o['turn'] = [v for _, v in us]; take(o, bones, colour, 3, power)


def scalp(at, colour, bone='head', size=(.128, .126, .118), c=(-.036, 0, .040)):
    """What lies under the blades, so that no skin looks through."""
    take(ball(at(*c), size, (0, -.25, 0), 26), bone, lambda p, n: colour(p, n) * .62, kind(3), mark=lambda p, n: .1)


def hand(s, y, skin, k=1.0, kd=None, nail='f0c0ac'):
    """A closed hand with four fingers, a thumb and the shade that lies between them."""
    k *= .95; a, b = V(BONES['hand' + s][1]), V(BONES['hand' + s][2]); d = (b - a).normalized(); f = (V((1, 0, 0)) - d * d.x).normalized(); inn = d.cross(f).normalized(); inn = inn if inn.y * y < 0 else -inn
    at = lambda u, v, w: a + d * u * k + f * v * k + inn * w * k
    balls = limb([(a - d * .02 * k, (.036 * k, .033 * k, .04 * k)), (at(.045, 0, 0), (.046 * k, .034 * k, .045 * k))]) + limb([(at(.062, .030, -.008), .029 * k), (at(.096, .034, -.012), .024 * k)]) + limb([(at(.062, -.024, -.006), .029 * k), (at(.090, -.032, -.010), .024 * k)]) + [(at(.078, .002, -.008), (.050 * k, .030 * k, .046 * k))]
    chains = []
    for i, v in enumerate((.0545, .0185, -.0170, -.0500)):
        r = (.0192, .0202, .0194, .0168)[i] * k; l = (-.001, .007, .003, -.009)[i]; w = v * .97
        chain = [at(.098, v, -.019), at(.124 + l, w, -.013), at(.147 + l, w, .012), at(.147 + l, w, .038), at(.122 + l, w, .060), at(.092, w, .054)]; chains.append(chain)
        balls += limb([(chain[0], r * 1.12), (chain[1], r * .94), (chain[2], r * 1.07), (chain[3], r * .93), (chain[4], r * .95), (chain[5], r * .8)])
    thumb = [at(.028, .046, .010), at(.066, .076, .034), at(.104, .066, .066), at(.121, .034, .080)]; chains.append(thumb); balls += limb([(thumb[0], .024 * k), (thumb[1], .0205 * k), (thumb[2], .0195 * k), (thumb[3], .0150 * k)])
    o = solid(balls, .0056 * k, 2, .62, 14); dim = []
    def far(p, chain):
        best = 9
        for q, r in zip(chain, chain[1:]): e = r - q; t = max(0, min(1, (p - q).dot(e) / e.length_squared)); best = min(best, (p - q - e * t).length)
        return best
    for v in o.data.vertices: near = sorted(far(v.co, c) for c in chains); gap = near[1] - near[0]; dim.append(1 - .42 * smooth(.0085 * k, .0008 * k, gap) * smooth(.040 * k, .026 * k, near[0]))
    o['dim'] = dim; take(o, 'hand' + s, skin, kd or kind(1))
    if kd is None:
        q = thumb[3].lerp(thumb[2], .22); up = (q - at(.09, .02, .03)).normalized(); e = (thumb[3] - thumb[2]).normalized(); w = e.cross(up).normalized(); n0 = q + up * .0135 * k
        m = ball((0, 0, 0), (.0105 * k, .0078 * k, .0032 * k), seg=14)
        for v in m.data.vertices: c = v.co.copy(); v.co = n0 + e * c.x + w * c.y + up * c.z
        m.data.update(); take(m, 'hand' + s, flat(lin(nail)), kind(1))
    return at(.108, 0, .034), f, d


def joints(first, s): return [V(BONES[b + s][1]) for b in {'arm': ('arm', 'fore', 'hand'), 'leg': ('leg', 'shin', 'foot')}[first]]


def folds(o, joints, amp=.010, cuff=None, front=(1, 0, 0), bend=1.0, seed=0, pull=.45):
    """Breaks a smooth sleeve or trouser leg into folds: chevrons that run into the crook of the joint, long pulls above it, rings where it is gathered.
    `joints` = upper end, joint, lower end; `cuff` = how far below the joint it is gathered, metres."""
    A, B, C = map(V, joints); up, low = (A - B), (C - B); lu, ll = up.length, low.length; me = o.data; me.update(); dim = []; new = []
    ridge = lambda x: abs(math.sin(x)) ** .8
    for v in me.vertices:
        p = v.co; tu, tl = max(0, min(1, (p - B).dot(up) / lu ** 2)), max(0, min(1, (p - B).dot(low) / ll ** 2)); du, dl = (p - B - up * tu).length, (p - B - low * tl).length
        s = -tu * lu if du < dl else tl * ll; ax = (up if du < dl else -low).normalized(); f = V(front); f = (f - ax * ax.dot(f)).normalized(); g = ax.cross(f); q = p - B; th = math.atan2(q.dot(g), q.dot(f)); c = math.cos(th) * bend
        near = math.exp(-(s / .085) ** 2); chev = ridge((s + .034 * c * (1 if s > 0 else -1)) * math.pi / .052 + seed + .5 * math.sin(th * 2 + seed)); e1 = amp * near * (.55 + .45 * c)
        high = smooth(-.03, -.12, s) * smooth(-lu * 1.02, -lu * .72, s); long = ridge(th * 2.5 + s * 15 + seed * 1.7 + .6 * math.sin(s * 22 + seed)); e2 = amp * pull * high
        e3 = 0; ring_ = 1
        if cuff: e3 = amp * .85 * math.exp(-((s - cuff + .035) / .038) ** 2); ring_ = ridge((s + .010 * math.sin(th * 3 + seed)) * math.pi / .032)
        new.append(p + v.normal * (e1 * (chev - .55) + e2 * (long - .6) + e3 * (ring_ - .45)) * 2.1); dim.append(1 - .40 * min(1, (e1 * (1 - chev) + e2 * (1 - long) + e3 * (1 - ring_)) / amp * 1.5))
    for v, p in zip(me.vertices, new): v.co = p
    me.update(); m = o.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = 1; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='s'); me = o.data; me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.update()
    o['dim'] = dim; return o


def slim(balls, k, top=.60, soft=.14):
    """Trousers that keep clear of the shirt above them: thinner over the knee, as they were below it."""
    return [(p, tuple(x * (1 - (1 - k) * smooth(top - soft, top, p[2])) if i < 2 else x for i, x in enumerate(r if hasattr(r, '__len__') else (r,) * 3))) for p, r in balls]
