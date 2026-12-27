"""Paints the ground of the open country, blade by blade and leaf by leaf, on a tile without seams.

    python tools/paint_ground.py            writes src/assets/arena/turf.webp and litter.webp

turf    light on the grass, one value.
litter  red: light on a fallen leaf (black = no leaf), green: which leaf it is, blue: light on a pebble (black = none).
"""
import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parent.parent / 'src/assets/arena'
SIZE = 1024
FINE = 2  # drawn twice as large, then made smaller
N = SIZE * FINE
METRES = 3.6
PX = N / METRES


def around(draw, points, fill):
    """A shape that leaves the tile on one side comes in on the other."""
    xs = [p[0] for p in points]
    ys = [p[1] for p in points]
    for dx in (-N, 0, N):
        if max(xs) + dx < 0 or min(xs) + dx > N:
            continue
        for dy in (-N, 0, N):
            if max(ys) + dy < 0 or min(ys) + dy > N:
                continue
            draw.polygon([(x + dx, y + dy) for x, y in points], fill=fill)


def waves(rnd, count=7):
    """Slow light and shade that fits its own end."""
    y, x = np.mgrid[0:N, 0:N] / N * 2 * math.pi
    out = np.zeros((N, N))
    for _ in range(count):
        a, b = rnd.randint(-3, 3), rnd.randint(-3, 3)
        out += np.sin(a * x + b * y + rnd.random() * 6.3)
    return out / count


def turf():
    rnd = random.Random(5)
    light = waves(rnd)
    img = Image.new('L', (N, N), 62)
    d = ImageDraw.Draw(img)
    tufts = []
    for _ in range(3600):
        tufts.append((rnd.random() * N, rnd.random() * N, rnd.uniform(0.75, 1.3), rnd.gauss(0, 0.3)))
    tufts.sort(key=lambda t: t[1])  # the near ones lie over the far ones
    for x, y, size, lean in tufts:
        own = 0.86 + 0.2 * rnd.random() + 0.3 * light[int(y) % N, int(x) % N]
        blades = rnd.randint(9, 14)
        for i in range(blades):
            a = lean + (i / (blades - 1) - 0.5) * 2.1 + rnd.gauss(0, 0.12)
            long = size * rnd.uniform(0.07, 0.15) * PX * (1.1 - 0.35 * abs(a))
            wide = rnd.uniform(0.0042, 0.0075) * PX
            bend = a * 0.55 + rnd.gauss(0, 0.2)
            x0, y0 = x + rnd.gauss(0, 0.012) * PX, y + rnd.gauss(0, 0.008) * PX
            S = 5
            left, right, mid = [], [], []
            for k in range(S + 1):
                t = k / S
                b = a + bend * t
                px = x0 + math.sin(b) * long * t
                py = y0 - math.cos(b) * long * t
                w = wide * (1 - t**1.7) + 0.3
                left.append((px - math.cos(b) * w, py - math.sin(b) * w))
                right.append((px + math.cos(b) * w, py + math.sin(b) * w))
                mid.append((px, py))
            tone = own * rnd.uniform(0.88, 1.12)
            for k in range(S):
                t = (k + 0.7) / S
                v = (58 + 128 * t**0.8) * tone
                around(d, [left[k], left[k + 1], mid[k + 1], mid[k]], int(min(255, v * 1.12)))
                around(d, [mid[k], mid[k + 1], right[k + 1], right[k]], int(min(255, v * 0.9)))
    return img.resize((SIZE, SIZE), Image.LANCZOS)


def litter():
    rnd = random.Random(11)
    red, green, blue = (Image.new('L', (N, N), 0) for _ in range(3))
    r, g, b = (ImageDraw.Draw(i) for i in (red, green, blue))
    for _ in range(620):
        x, y, a = rnd.random() * N, rnd.random() * N, rnd.random() * 6.283
        long, wide = rnd.uniform(0.034, 0.06) * PX, rnd.uniform(0.38, 0.6)
        own = int(60 + 190 * rnd.random())
        curl = rnd.uniform(-0.35, 0.35)
        lobes = rnd.choice([0, 0, 5])
        S = 14

        def at(u, v):
            v += curl * (u * u)
            return (x + (u * math.cos(a) - v * math.sin(a)) * long, y + (u * math.sin(a) + v * math.cos(a)) * long * 0.92)

        def half(side):
            pts = []
            for k in range(S + 1):
                t = k / S
                h = math.sin(math.pi * t**0.8) * wide * (1 - 0.18 * t)
                if lobes:
                    h *= 0.72 + 0.34 * abs(math.sin(t * lobes * math.pi / 1.15))
                pts.append((t * 2 - 1, h * side))
            return pts

        sun = 0.5 + 0.5 * math.sin(a + 0.8)
        for side, k in ((1, 1.0), (-1, 0.74)):
            tone = int(150 + 90 * (sun if side > 0 else 1 - sun) * k)
            shape = [at(*p) for p in half(side)] + [at(1, 0), at(-1, 0)]
            around(r, shape, tone)
            around(g, shape, own)
            around(b, shape, 0)
        rib = [at(-1.22, -0.03), at(0.95, -0.012), at(0.95, 0.012), at(-1.22, 0.03)]
        around(r, rib, 118)
        around(g, rib, own)
    for _ in range(330):
        x, y = rnd.random() * N, rnd.random() * N
        size = rnd.choice([1, 1, 1, 1.6, 2.3]) * rnd.uniform(0.011, 0.019) * PX
        flat, turn = rnd.uniform(0.62, 0.9), rnd.random() * 3.1
        knobs = [rnd.uniform(0.86, 1.12) for _ in range(9)]

        def ring(k, dx=0.0, dy=0.0):
            pts = []
            for i in range(27):
                q = i / 27 * 2 * math.pi
                n = i / 3
                w = knobs[int(n) % 9] * (1 - n % 1) + knobs[(int(n) + 1) % 9] * (n % 1)
                px, py = math.cos(q) * size * w * k, math.sin(q) * size * w * k * flat
                pts.append((x + dx * size + px * math.cos(turn) - py * math.sin(turn), y + dy * size + px * math.sin(turn) + py * math.cos(turn)))
            return pts

        base = rnd.uniform(0.85, 1.08)
        for k, off, v in ((1, 0, 78), (0.9, 0.05, 116), (0.74, 0.11, 158), (0.5, 0.19, 196), (0.26, 0.25, 222)):
            for d, q in ((b, int(min(255, v * base))), (r, 0)):
                around(d, ring(k, -off, -off * 0.8), q)
    img = Image.merge('RGB', (red, green, blue)).filter(ImageFilter.GaussianBlur(0.7))
    return img.resize((SIZE, SIZE), Image.LANCZOS)


if __name__ == '__main__':
    t = turf()
    print('turf mean', np.asarray(t).mean(), 'spread', np.asarray(t).std())
    t.save(OUT / 'turf.webp', quality=82, method=6)
    litter().save(OUT / 'litter.webp', quality=88, method=6)
    for n in ('turf', 'litter'):
        print(n, (OUT / f'{n}.webp').stat().st_size)
