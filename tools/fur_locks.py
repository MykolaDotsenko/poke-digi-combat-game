"""Locks of hair for beasts made with beast_kit: curved, pointed tufts that grow out of a finished body and lie over one another.
Each one takes its bones from the skin it grows on and most of its shading too, so a lock never looks glued on.
"""
import random
from beast_kit import *


def grow(o, n, long, comb, colour, bones, wide=.34, lift=.42, seed=7, rings=5, sides=6, kind=5, gap=.42, bend=.55, near=1, flat=.36, power=6, droop=.75):
    """Up to `n` locks on the surface of `o` (before `take` removes it). `long(p, n)` = length in metres, 0 = bald; `comb(p, n)` = the way it lies."""
    rnd = random.Random(seed); me = o.data; me.calc_loop_triangles(); tris = [t for t in me.loop_triangles]; area = [t.area for t in tris]; made = []; cells = {}
    for t in rnd.choices(tris, area, k=n * 14):
        if len(made) >= n: break
        a, b = rnd.random(), rnd.random()
        if a + b > 1: a, b = 1 - a, 1 - b
        v = [me.vertices[i] for i in t.vertices]; p = v[0].co * (1 - a - b) + v[1].co * a + v[2].co * b; q = (v[0].normal * (1 - a - b) + v[1].normal * a + v[2].normal * b).normalized()
        L = long(p, q)
        if L < .012: continue
        L *= .82 + .36 * rnd.random(); r = L * gap; key = tuple(int(math.floor(c / .06)) for c in p)
        if any((p - m).length < max(r, s) * .8 for i in range(-1, 2) for j in range(-1, 2) for k in range(-1, 2) for m, s in cells.get((key[0] + i, key[1] + j, key[2] + k), ())): continue
        d = V(comb(p, q)); d = d - q * d.dot(q)
        if d.length < 1e-3: continue
        fall = V(comb(p, q)).normalized(); d.normalize(); side = d.cross(q).normalized(); d = (d + side * (rnd.random() - .5) * .34).normalized(); side = d.cross(q).normalized()
        cells.setdefault(key, []).append((p, r)); made.append((p, q, d, side, L, rnd.random(), fall))
    for p, q, d, side, L, u, fall in made:
        base = len(P); up = (lift(p, q) if callable(lift) else lift) * (.75 + .5 * u); w = L * wide * (.85 + .3 * u); w0 = weigh(p, bones, power); c0 = colour(p, q); g = (d * math.cos(up) + q * math.sin(up)).normalized(); out = (q * math.cos(up) - d * math.sin(up)).normalized()
        for i in range(rings):
            t = i / rings; mid = p - q * L * .10 + g * L * t + ((fall - g) * droop * .62 - out * bend * .20) * L * t * t; W_ = w * (.72 + .9 * t - 1.62 * t * t if t > 0 else .72); T_ = W_ * flat
            for k in range(sides):
                a = k / sides * math.tau; ca, sa = math.cos(a), math.sin(a); own = (side * ca * flat + out * sa).normalized()
                P.append(mid + side * ca * W_ + out * sa * T_); NR.append((own * (.16 + .22 * t) + q * (.84 - .22 * t)).normalized()); W.append(w0); C.append(c0 if not callable(near) else near(c0, t, sa, p)); UV.append((t, kind))
        tip = p - q * L * .10 + g * L + ((fall - g) * droop * .62 - out * bend * .20) * L; P.append(tip); NR.append((q * .5 + d * .6).normalized()); W.append(w0); C.append(c0 if not callable(near) else near(c0, 1, 1, p)); UV.append((1, kind))
        for i in range(rings - 1):
            for k in range(sides): a, b = base + i * sides + k, base + i * sides + (k + 1) % sides; c, e = a + sides, b + sides; F.extend([(a, b, e), (a, e, c)])
        top = base + (rings - 1) * sides; F.extend([(top + k, top + (k + 1) % sides, base + rings * sides) for k in range(sides)])
    print('LOCKS', len(made)); return len(made)
