"""Fur and ears as an animator draws them: locks with a ridge down the middle and a second point beside the first, and ears with a clean edge.
Used by the beasts made with beast_kit; `fur_locks.grow` stays for blades and for beasts that have not been combed yet.
"""
import random
from beast_kit import *

bend = lambda a, b, c, d, t: a * (1 - t) ** 3 + b * (3 * t * (1 - t) ** 2) + c * (3 * t * t * (1 - t)) + d * t ** 3


def lock(line, out, w, shade, weight, flat=.40, rings=6, sides=6, kind=5, soft=.8, skin=None, mark=None):
    """One lock along four points. `out` = the side that shows, `w` = half its width, `shade(t, ridge)` = its colour, `weight` = bones, or a function of a point."""
    base = len(P); a, b, c, d = (V(q) for q in line); out = V(out).normalized(); skin = V(skin).normalized() if skin else out
    for i in range(rings):
        t = i / rings; q = bend(a, b, c, d, t); go = (bend(a, b, c, d, t + .04) - bend(a, b, c, d, max(0, t - .04))).normalized(); side = go.cross(out).normalized(); up = side.cross(go).normalized()
        k = w * (.80 + 1.05 * t - .55 * t * t) * (1 - t ** 1.7) ** .9
        for j in range(sides):
            r = (j + .5) / sides * math.tau; ca, sa = math.cos(r), math.sin(r); p = q + side * ca * k + up * sa * k * flat; own = (side * ca * flat * 1.5 + up * sa).normalized()
            P.append(p); NR.append((own * (1 - soft) + skin * soft).normalized()); W.append(weight(p) if callable(weight) else weight); C.append(shade(t, max(0, sa))); UV.append((t if mark is None else mark, kind))
    P.append(d.copy()); NR.append((skin * .7 + (d - c).normalized() * .4).normalized()); W.append(weight(d) if callable(weight) else weight); C.append(shade(1, 1)); UV.append((1 if mark is None else mark, kind))
    for i in range(rings - 1):
        for j in range(sides): p, q = base + i * sides + j, base + i * sides + (j + 1) % sides; F.extend([(p, q, q + sides), (p, q + sides, p + sides)])
    top = base + (rings - 1) * sides; F.extend([(top + j, top + (j + 1) % sides, base + rings * sides) for j in range(sides)])


def comb(o, n, long, way, colour, bones, wide=.34, lift=.30, seed=7, gap=.30, fall=.35, curl=.25, near=None, fork=.5, power=6, flat=.38, rings=6, wild=.16, kind=5, mark=None):
    """Up to `n` locks over the surface of `o`. `long(p, n)` = metres, `way(p, n)` = where the coat lies, `lift` = how far a lock stands off, `curl` = how much its tip comes back in, `fork` = how many have a second point."""
    rnd = random.Random(seed); me = o.data; me.calc_loop_triangles(); tris = list(me.loop_triangles); made = []
    for t in rnd.choices(tris, [t.area for t in tris], k=n * 24):
        if len(made) >= n: break
        a, b = rnd.random(), rnd.random()
        if a + b > 1: a, b = 1 - a, 1 - b
        v = [me.vertices[i] for i in t.vertices]; p = v[0].co * (1 - a - b) + v[1].co * a + v[2].co * b; q = (v[0].normal * (1 - a - b) + v[1].normal * a + v[2].normal * b).normalized(); L = long(p, q)
        if L < .055 or any((p - m).length < max(L, l) * gap for m, l in ((x[0], x[2]) for x in made)): continue
        d = V(way(p, q)); d = d - q * d.dot(q)
        if d.length > 1e-3: made.append((p, q, L, d.normalized(), V(way(p, q)).normalized()))
    for p, q, L, d, down in made:
        u = rnd.random(); L *= .86 + .3 * u; s = d.cross(q).normalized(); up = lift(p, q) if callable(lift) else lift; wt = weigh(p, bones, power); c0 = colour(p, q); shade = (lambda t, r, c0=c0, p=p: near(c0, t, r, p)) if near else lambda t, r, c0=c0: c0
        def one(turn, L, w, off=0):
            g = (d * math.cos(turn) + s * math.sin(turn)).normalized(); r = p - q * L * .07 + s * off
            lock((r, r + (g * .92 + q * up) * L * .34, r + (g * .92 + q * up * 1.05) * L * .70 + (down - g) * fall * .30 * L, r + g * L + (down - g) * fall * L * .75 + q * (up * (1 - curl * 2.2)) * L * .62 + s * math.sin(turn) * L * .10), q, w, shade, wt, flat, rings, kind=kind, skin=q, mark=mark)
        turn = (u - .5) * 2 * wild; one(turn, L, L * wide)
        if rnd.random() < fork: k = 1 if rnd.random() < .5 else -1; one(turn + k * (.30 + .14 * rnd.random()), L * (.58 + .16 * rnd.random()), L * wide * .62, k * L * wide * .45)
    print('COMBED', len(made)); return len(made)


def ear(line, side, front, wide, cup, thick, bone, colour, kind=0, mark=None, notch=None, rows=22, cols=12, round_=1.9, foot=.75):
    """A leaf of skin bent into a cup. `line` = foot, middle, tip; `wide(t)` or a number = half its width; `notch(u, t)` 0..1 = what somebody bit out of its edge. `colour(p, n, inside, u, t)`."""
    a, b, c = (V(q) for q in line); side, front = V(side).normalized(), V(front).normalized(); vs, fs, uv = [], [], []
    def at(u, t):
        q = a * (1 - t) ** 2 + (b * 2 - (a + c) * .5) * (2 * t * (1 - t)) + c * t * t; w = (foot + (1 - foot) * smooth(0, .35, t)) * (1 - t ** round_) * wide + .002; e = 1 - (notch(u, t) if notch else 0)
        return q + side * u * w * e - front * (1 - u * u) * cup * (1 - t * .7)
    grid = [[at(i / cols * 2 - 1, j / rows) for i in range(cols + 1)] for j in range(rows + 1)]
    def normal(j, i): return ((grid[j][min(cols, i + 1)] - grid[j][max(0, i - 1)]).cross(grid[min(rows, j + 1)][i] - grid[max(0, j - 1)][i])).normalized()
    n0 = [[normal(j, i) for i in range(cols + 1)] for j in range(rows + 1)]; flip = 1 if n0[rows // 2][cols // 2].dot(front) > 0 else -1
    for s in (1, -1):
        for j in range(rows + 1):
            for i in range(cols + 1): rim = min(1, .25 + 3.2 * min(i, cols - i) / cols) * (1 - .6 * j / rows); vs.append(tuple(grid[j][i] + n0[j][i] * flip * s * thick / 2 * rim)); uv.append((s > 0, i / cols * 2 - 1, j / rows))
    w, m = cols + 1, (rows + 1) * (cols + 1); q = lambda j, i, s: s * m + j * w + i
    for j in range(rows):
        for i in range(cols): fs += [(q(j, i, 0), q(j, i + 1, 0), q(j + 1, i + 1, 0), q(j + 1, i, 0)), (q(j, i, 1), q(j + 1, i, 1), q(j + 1, i + 1, 1), q(j, i + 1, 1))]
        fs += [(q(j, 0, 0), q(j + 1, 0, 0), q(j + 1, 0, 1), q(j, 0, 1)), (q(j, cols, 1), q(j + 1, cols, 1), q(j + 1, cols, 0), q(j, cols, 0))]
    for i in range(cols): fs += [(q(rows, i, 0), q(rows, i + 1, 0), q(rows, i + 1, 1), q(rows, i, 1)), (q(0, i, 1), q(0, i + 1, 1), q(0, i + 1, 0), q(0, i, 0))]
    if flip < 0: fs = [tuple(reversed(f)) for f in fs]
    me = bpy.data.meshes.new('ear'); me.from_pydata(vs, [], fs); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.update(); base = len(P); me.calc_loop_triangles()
    for v in me.vertices:
        inside, u, t = uv[v.index]; P.append(v.co.copy()); NR.append(v.normal.copy()); UV.append((mark(inside, u, t) if mark else .08, kind)); C.append(colour(v.co, v.normal, inside, u, t)); W.append([(bone, 1)] if isinstance(bone, str) else weigh(v.co, bone))
    for t in me.loop_triangles: F.append(tuple(base + i for i in t.vertices))


def paw(at, fwd, side, out, k, bone, skin, fingers, r=.033, palm=.058, spread=.080, rise=.022, nail=None, nailkind=4, kind=0, mark=.10, claw=(1, .5), pad=None, thumb=0, web=0, dark=.62, foot=False, spread_=.6):
    """A paw with toes of its own: a palm, and every toe a separate form with a knuckle, a round tip, a pad and a claw, so there is a real cleft between two of them."""
    at, fwd, side, out = V(at), V(fwd).normalized(), V(side).normalized(), V(out).normalized(); mk = lambda p, n: mark; wide = max(abs(a) for a, _ in fingers)
    balls = limb([(at, palm * .92 * k), (at + fwd * .055 * k, palm * k)]) + [(at + fwd * .080 * k + side * s * spread * .42 * k, (palm * .80 * k, palm * .80 * k, palm * (.62 if foot else .80) * k)) for s in (1, -1)]
    if foot: balls += [(at - fwd * .035 * k - out * .006 * k, (palm * .72 * k,) * 3)]
    rows = [(a, l, side * math.sin(a) / max(.3, math.sin(wide)) * spread * k + fwd * (.088 - .030 * (a / wide) ** 2) * k, r) for a, l in fingers]
    if thumb: rows.append((thumb, .085, side * math.copysign(.052 * k, thumb) + fwd * .028 * k, r * .92))
    toes = []
    for a, l, off, w in rows:
        d = (fwd * math.cos(a * spread_) + side * math.sin(a * spread_)).normalized(); b = at + off - out * .004 * k; m = b + d * l * .48 * k + out * rise * k; e = b + d * l * .86 * k + out * rise * .25 * k; t = b + d * l * k - out * .004 * k; toes.append((b, m, e, t, d, w))
    for (b, m, e, t, d, w), (b2, m2, e2, t2, d2, w2) in zip(toes, toes[1:]) if web else ():
        for u in (.25, .5, .75):
            for v in (.05, .28, .50 - .10 * math.sin(u * math.pi)): balls.append(((b.lerp(t, v)).lerp(b2.lerp(t2, v), u) - out * .008 * k, .015 * k))
    take(solid(balls, .0090 * k, 4, .6), bone, skin, kind, mark=mk)
    for b, m, e, t, d, w in toes:
        def tone(p, n, b=b, d=d, w=w):   # darker in the cleft beside the toe, so that toes read from afar
            s = abs(n.dot(d.cross(out))); return skin(p, n) * (1 - (1 - dark) * smooth(.45, .95, s) * smooth(1.0, .2, (p - b).dot(d) / max(1e-6, (t - b).length)))
        take(solid(limb([(b, w * .92 * k), (m, w * 1.06 * k), (e, w * .98 * k), (t, w * .80 * k)]), .0078 * k, 3, .5), bone, tone, kind, mark=mk)
        if nail: take(solid(limb([(t + d * .004 * k, .019 * k), (t + d * .036 * k * claw[0] - out * .005 * k, .0145 * k), (t + d * .080 * k * claw[0] - out * .040 * k * claw[1], .0028)]), .0058, 1, .4), bone, nail, nailkind)
        if pad: part(ball(t - out * w * .66 * k - d * .010 * k, (w * .66 * k, w * .66 * k, w * .42 * k), seg=10), pad, bone)
    if pad and not foot: part(ball(at + fwd * .070 * k - out * palm * .74 * k, (palm * .62 * k, palm * .66 * k, palm * .34 * k), seg=12), pad, bone)


def cuff(at, down, front, r, n, long, w, shade, weight, flare=.30, kind=5, mark=None, seed=1):
    """A ring of locks where the leg ends and the paw begins, longest behind."""
    at, down, front = V(at), V(down).normalized(), V(front); front = (front - down * front.dot(down)).normalized(); side = down.cross(front).normalized(); rnd = random.Random(seed)
    for i in range(n):
        a = (i + .3 * rnd.random()) / n * math.tau; o = front * math.cos(a) + side * math.sin(a); l = long * (1.0 - .38 * math.cos(a)) * (.86 + .28 * rnd.random()); q = at + o * r * .86
        lock((q - down * l * .22, q + down * l * .22 + o * l * .16, q + down * l * .62 + o * l * flare, q + down * l + o * l * flare * .55), o, w * (.85 + .3 * rnd.random()), shade, weight, kind=kind, mark=mark, rings=5)
