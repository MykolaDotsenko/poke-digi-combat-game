"""Builds one head and neck of Nenaid, the three-headed serpent of the legend, as a rigged GLB.  Needs: pip install bpy

Usage: python tools/build_serpent.py
The film shows it three times over. It is a thing of deep rivers: whiskers of a catfish, horns like drowned roots, a fin along the neck.
Skin kinds (uv.y): 1 the inside of the mouth, 3 fin, 4 scales, 5 belly plates, 7 horn and tooth. uv.x = how near the throat, or root to tip.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from god_kit import *

begin()
DEEP, TAR, MOSS, BONE, AMBER, FLESH, GUT, REED = map(lin, ('274a5e', '101a2c', '3f7d78', 'fff1d0', 'c98d4a', 'a12a34', 'ffb04a', '2f8f86'))
N, STEP = 12, .62
for i in range(N): BONES[f'n{i}'] = (f'n{i-1}' if i else None, (i * STEP, 0, 0), ((i + 1) * STEP, 0, 0))
E = N * STEP
BONES |= {'head': (f'n{N-1}', (E, 0, 0), (E + 1.5, 0, .05)), 'jaw': ('head', (E + .18, 0, -.12), (E + 1.35, 0, -.30))}
for s, y in SIDES:
    BONES |= {'barb1' + s: ('head', (E + 1.25, .24 * y, -.02), (E + 1.45, .75 * y, -.35)), 'barb2' + s: ('barb1' + s, (E + 1.45, .75 * y, -.35), (E + 1.25, 1.15 * y, -1.05))}
wide = lambda x: .66 - .26 * smooth(0, E, x) + .05 * math.sin(x * 1.1)
GIRTH.update({f'n{i}': .6 for i in range(N)}); GIRTH.update({'head': .5, 'jaw': .2})
NECK = [f'n{i}' for i in range(N)]


def coat(p, n):
    c = mix(DEEP, TAR, smooth(-.1, .9, n.z)); c = mix(c, MOSS, .55 * smooth(-.2, -.75, n.z))
    return mix(c, TAR, .5 * smooth(.35, .8, math.sin(p.x * 3.1) * .5 + .5) * smooth(-.2, .5, n.z))
def skin(p, n): return (5 if n.z < -.72 and p.x < E + .2 else 4) + .9 * min(.999, abs(math.atan2(p.y, p.z)) / math.pi)


# ---- the neck ----
take(solid([((x * .16, 0, 0), (.30, wide(x * .16), wide(x * .16) * 1.06)) for x in range(-2, int(E / .16) + 2)], .062, 4, .62), NECK + ['head'], coat, skin, 4, lambda p, n: min(.999, max(0, p.x / E)), 3)
# ---- the skull: long and flat, a heavy brow, cheeks, a blunt nose ----
sk = limb([((E - .15, 0, .02), (.36, .44, .44)), ((E + .30, 0, .10), (.42, .50, .36)), ((E + .80, 0, .08), (.36, .37, .23)), ((E + 1.30, 0, .03), (.26, .30, .165)), ((E + 1.52, 0, -.01), (.14, .22, .12))])
for y in (1, -1):
    sk += limb([((E + .10, .36 * y, .24), .15), ((E + .48, .36 * y, .37), .125), ((E + .80, .25 * y, .30), .085)])      # brow
    sk += limb([((E + .02, .42 * y, -.10), .20), ((E + .32, .42 * y, -.12), .15)])                                          # cheek
    sk += [((E + 1.50, .13 * y, .085), (.10, .075, .055))]                                                                  # nostril
    sk += limb([((E + .70, .33 * y, -.05), .07), ((E + 1.30, .27 * y, -.075), .062), ((E + 1.55, .10 * y, -.085), .06)])   # lip
take(solid(sk, .030, 4, .6), 'head', coat, lambda p, n: (1 if n.z < -.8 and p.x > E + .35 and abs(p.y) < .22 else 4) + .9 * min(.999, abs(math.atan2(p.y, p.z)) / math.pi), mark=lambda p, n: smooth(E + 1.3, E + .2, p.x))
# ---- the lower jaw, its tongue, and the fire behind it ----
jw = limb([((E + .12, .33 * y, -.17), .13) for y in (1, -1)]) + limb([((E + .15, 0, -.24), (.2, .34, .10)), ((E + .80, 0, -.25), (.26, .27, .085)), ((E + 1.32, 0, -.215), (.17, .19, .07))])
for y in (1, -1): jw += limb([((E + .20, .32 * y, -.19), .075), ((E + .85, .27 * y, -.175), .055), ((E + 1.38, .10 * y, -.155), .05)])
take(solid(jw, .028, 3, .6), 'jaw', lambda p, n: mix(coat(p, n), FLESH, smooth(.4, .8, n.z) * smooth(.26, .18, abs(p.y))), lambda p, n: (1 if n.z > .55 and abs(p.y) < .22 else 4) + .45, mark=lambda p, n: smooth(E + 1.3, E + .2, p.x))
take(solid(limb([((E + .25, 0, -.13), (.1, .13, .04)), ((E + .75, 0, -.11), (.1, .10, .035)), ((E + 1.12, 0, -.13), (.06, .06, .025))]), .022, 3, .7), 'jaw', lambda p, n: FLESH, 1.45, mark=lambda p, n: smooth(E + 1.2, E + .2, p.x))
take(solid([((E + .22, 0, -.06), (.16, .26, .16))], .03, 1, .8), 'head', lambda p, n: GUT, 1.45, mark=lambda p, n: 1)


def spike(root, tip, r, bone, sag=(0, 0, 0), c0=AMBER, c1=BONE, n=9, seg=9):
    a, b = V(root), V(tip); m = (a + b) / 2 + V(sag); pts = [(a * (1 - t) ** 2 + m * 2 * t * (1 - t) + b * t * t) for t in (i / n for i in range(n + 1))]
    o = tube(pts, [r * (1 - t) ** .8 + .003 for t in (i / n for i in range(n + 1))], seg); L = (b - a).length
    take(o, bone, lambda p, _: mix(c0, c1, smooth(0, .55, (p - a).length / L)), 7.45, mark=lambda p, _: min(.999, (p - a).length / L))


# ---- teeth: two great fangs, and a row of small ones ----
for y in (1, -1):
    spike((E + 1.30, .20 * y, -.04), (E + 1.16, .23 * y, -.78), .085, 'head', (.20, .03 * y, 0))
    spike((E + 1.22, .15 * y, -.18), (E + 1.20, .19 * y, .16), .045, 'jaw', (.07, 0, 0))
    for i in range(7):
        x = E + .42 + .115 * i; spike((x, (.315 - .012 * i) * y, -.07), (x - .02, (.305 - .012 * i) * y, -.22 - .03 * (i % 2)), .030, 'head', n=4, seg=6)
        if i < 6: spike((x + .05, (.285 - .020 * i) * y, -.17), (x + .04, (.285 - .020 * i) * y, -.03 + .02 * (i % 2)), .026, 'jaw', n=4, seg=6)
    # ---- horns like roots that have lain in water ----
    a = V((E + .02, .27 * y, .36)); b = V((E - .55, .62 * y, .95)); c = V((E - .62, 1.02 * y, 1.62)); d = V((E - 1.25, .78 * y, 1.30))
    for pts, r in (((a, a.lerp(b, .5) + V((.05, .02 * y, .10)), b, b.lerp(c, .5) + V((-.10, .04 * y, 0)), c), .115), ((b, b.lerp(d, .5) + V((0, .05 * y, .10)), d), .070), ((b.lerp(c, .5), b.lerp(c, .5) + V((.30, .16 * y, .24)), b.lerp(c, .5) + V((.36, .22 * y, .56))), .050), ((a.lerp(b, .5), a.lerp(b, .5) + V((.26, .12 * y, .26))), .045)):
        fine = [pts[i].lerp(pts[i + 1], k / 4) for i in range(len(pts) - 1) for k in range(4)] + [pts[-1]]; m = len(fine) - 1; z0 = a.z
        take(tube([q + V((.018 * math.sin(i * 2.1), .018 * math.cos(i * 1.7), 0)) for i, q in enumerate(fine)], [r * (1 - .86 * i / m) * (1 + .12 * math.sin(i * 2.6)) for i in range(m + 1)], 9), 'head', lambda p, _, z0=z0: mix(TAR * 1.6, AMBER, smooth(z0, z0 + 1.2, p.z)), 7.45, mark=lambda p, _, z0=z0: min(.999, max(0, (p.z - z0) / 1.3)))
    # ---- whiskers ----
    s = 'L' if y > 0 else 'R'; p0, p1, p2 = V((E + 1.38, .24 * y, -.03)), V((E + 1.62, .80 * y, -.28)), V((E + 1.30, 1.16 * y, -1.05))
    take(tube([(p0 * (1 - t) ** 2 + p1 * 2 * t * (1 - t) + p2 * t * t) for t in (i / 14 for i in range(15))], [.044 * (1 - .85 * i / 14) for i in range(15)], 7), ['head', 'barb1' + s, 'barb2' + s], lambda p, n: mix(MOSS, TAR, .3), 4.2, mark=lambda p, n: .5)
    # ---- small eyes, set deep, that shine ----
    part(ball((E + .60, .310 * y, .215), (.165, .085, .098), (0, .15, .35 * y)), mat('iris', 'ffd27a'), 'head')
    part(ball((E + .635, .372 * y, .215), (.022, .030, .080), (0, .15, .35 * y)), mat('dark', '14060a'), 'head')
# ---- the fin: torn sails between long rays ----
for i in range(22):
    x = .3 + i * (E - .3) / 21; h = (.34 + .38 * math.sin(math.pi * (.15 + .8 * i / 21))) * (1 if i % 2 else .74); r0 = wide(x) * .98
    o = tube([(x, 0, r0 - .06), (x - .16, 0, r0 + h * .55), (x - .42, 0, r0 + h)], [.040, .024, .004], 6)
    take(o, NECK + ['head'], lambda p, n, r0=r0: mix(TAR, REED, smooth(r0, r0 + .6, p.z)), 3.3, 4, lambda p, n, r0=r0, h=h: min(.999, max(0, (p.z - r0) / h)))
    if i < 21:
        x2 = .3 + (i + 1) * (E - .3) / 21; h2 = (.34 + .38 * math.sin(math.pi * (.15 + .8 * (i + 1) / 21))) * (1 if (i + 1) % 2 else .74); r2 = wide(x2) * .98
        def web(u, v, x=x, x2=x2, h=h, h2=h2, r0=r0, r2=r2):
            top = .86 - .30 * math.sin(math.pi * u); q = v * top; hh = h + (h2 - h) * u; rr = r0 + (r2 - r0) * u; return (x + (x2 - x) * u - .42 * q ** 1.3, .006 * math.sin(u * 6), rr - .03 + hh * q)
        sheet(4, 4, web, .012, NECK + ['head'], lambda u, v, *a: mix(TAR, REED, .25 + .75 * v), lambda u, v, *a: 3.6, lambda u, v, *a: min(.999, max(0, v)))
finish('nenaid')
