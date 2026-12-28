"""Grows the patterns nature draws by itself: python tools/bake_patterns.py caustic|crowns|growth|frost src/assets/arena

caustic  light bent by a wavy surface or a crystal: millions of rays are sent through real waves and counted where they land; red,
         green and blue bend a little differently. Sixteen moments of one loop, four by four on a sheet.
crowns   three shades side by side: leaves close by, leaves high up, clouds. Sunlight falls through holes as round spots.
growth   reaction-diffusion (Gray and Scott): two substances feed on each other; red = a labyrinth, green = spots. Moss, lichen, crust.
frost    crystals that grow into cold water (Kobayashi's phase field), each with its own six directions.
Every pattern repeats without a seam."""
import sys

import numpy as np
from PIL import Image

what, out = sys.argv[1], sys.argv[2]
rng = np.random.default_rng(7)


def lap(a):
    return (np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1)) * .2 + \
        (np.roll(a, (1, 1), (0, 1)) + np.roll(a, (1, -1), (0, 1)) + np.roll(a, (-1, 1), (0, 1)) + np.roll(a, (-1, -1), (0, 1))) * .05 - a


def caustic():
    n, m, frames = 256, 1280, 16
    waves = []
    while len(waves) < 26:
        k = rng.integers(-6, 7, 2)
        r = np.hypot(*k)
        if 1.5 < r < 6.5:
            # long waves are higher; each returns to where it was at the end of the loop
            waves.append((k, 1 / r ** 1.75, rng.random() * 6.283, max(1, round(np.sqrt(r) * .75)) * rng.choice([-1, 1])))
    u = (np.arange(m) + .5) / m
    x, y = np.meshgrid(u, u)
    sheet = np.zeros((n * 4, n * 4, 3), 'f4')
    for f in range(frames):
        gx, gy = np.zeros_like(x), np.zeros_like(x)
        for (kx, ky), a, p, w in waves:
            s = np.cos(6.28318 * (kx * x + ky * y + w * f / frames) + p) * a
            gx += s * kx
            gy += s * ky
        for c, bend in enumerate((.0212, .0222, .0233)):
            px, py = ((x - gx * bend) * n - .5) % n, ((y - gy * bend) * n - .5) % n
            ix, iy = px.astype(int), py.astype(int)
            fx, fy = px - ix, py - iy
            acc = np.zeros(n * n)
            for dx, dy, wt in ((0, 0, (1 - fx) * (1 - fy)), (1, 0, fx * (1 - fy)), (0, 1, (1 - fx) * fy), (1, 1, fx * fy)):
                acc += np.bincount((((iy + dy) % n) * n + (ix + dx) % n).ravel(), wt.ravel(), n * n)
            i = acc.reshape(n, n) * n * n / m / m
            sheet[f // 4 * n:(f // 4 + 1) * n, f % 4 * n:(f % 4 + 1) * n, c] = i
    # stored = (light / 6) ^ (1 / 2): the mean is one, a bright fold holds six times as much
    Image.fromarray((np.clip(sheet / 6, 0, 1) ** .5 * 255 + .5).astype('u1')).save(f'{out}/caustic.webp', quality=80, method=6)
    print('mean', sheet.mean(), 'max', sheet.max(), 'over', (sheet > 6).mean())


def disc(n, r):
    y, x = np.meshgrid((np.arange(n) + n // 2) % n - n // 2, (np.arange(n) + n // 2) % n - n // 2, indexing='ij')
    k = np.clip(r + .5 - np.hypot(x, y), 0, 1)
    return np.fft.rfft2(k / k.sum())


def crowns():
    n = 256
    y, x = np.meshgrid(np.arange(n), np.arange(n), indexing='ij')

    def leaves(many, size, sun, twigs):
        a = np.ones((n, n))
        for _ in range(twigs):
            cx, cy, way = rng.random() * n, rng.random() * n, rng.random() * 6.283
            for i in range(many):
                s = i * size * .55
                side = 1 if i % 2 else -1
                px, py = cx + np.cos(way) * s, cy + np.sin(way) * s
                t = way + side * (.75 + rng.random() * .3)
                r = size * (1 - i / many * .5)
                dx, dy = (x - px - np.cos(t) * r + n / 2) % n - n / 2, (y - py - np.sin(t) * r + n / 2) % n - n / 2
                u, v = (dx * np.cos(t) + dy * np.sin(t)) / r, (dy * np.cos(t) - dx * np.sin(t)) / r
                a[np.abs(v) < .42 * np.clip(1 - u * u, 0, 1) ** .9] = 0
        return np.fft.irfft2(np.fft.rfft2(a) * disc(n, sun), (n, n))

    f = np.fft.fft2(rng.standard_normal((n, n)))
    k = np.hypot(*np.meshgrid(np.fft.fftfreq(n) * n, np.fft.fftfreq(n) * n))
    c = np.real(np.fft.ifft2(f * np.where((k > 0) & (k < 40), np.maximum(k, 1.6) ** -1.9, 0)))
    c = (c - c.mean()) / c.std()
    sky = np.clip(c * .75 + .5, 0, 1)
    all_ = [leaves(9, 11, 2.6, 62), leaves(8, 17, 7, 30), sky * sky * (3 - 2 * sky)]
    for a in all_:
        print('mean', a.mean())
    Image.fromarray((np.concatenate(all_, 1) * 255).clip(0, 255).astype('u1')).save(f'{out}/crowns.webp', quality=82, method=6)


def scott(n, feed, kill, steps, seeds):
    a, b = np.ones((n, n), 'f4'), np.zeros((n, n), 'f4')
    for _ in range(seeds):
        i, j = rng.integers(0, n, 2)
        yy, xx = np.meshgrid((np.arange(n) - i + n // 2) % n - n // 2, (np.arange(n) - j + n // 2) % n - n // 2, indexing='ij')
        b[yy ** 2 + xx ** 2 < 16] = .5
    b += rng.random((n, n), 'f4') * .02
    for _ in range(steps):
        r = a * b * b
        a += lap(a) - r + feed * (1 - a)
        b += .5 * lap(b) + r - (feed + kill) * b
    lo, hi = np.percentile(b, [2, 98])
    return np.clip((b - lo) / (hi - lo), 0, 1)


def growth():
    n = 256
    maze, pores = scott(n, .0545, .062, 9000, 40), scott(n, .03, .0615, 9000, 60)
    rgb = np.stack([maze, pores, maze * 0], -1)
    Image.fromarray((np.round(rgb * 63) * 4).clip(0, 255).astype('u1')).save(f'{out}/growth.webp', lossless=True, method=6)


def frost():
    n, h, dt, tau, eps, delta, alpha, gamma, heat = 512, .03, 1e-4, 3e-4, .01, .04, .9, 10., 1.6
    p, t = np.zeros((n, n), 'f4'), np.zeros((n, n), 'f4')
    turn, near = np.zeros((n, n), 'f4'), np.full((n, n), 1e9, 'f4')
    for _ in range(11):
        i, j = rng.integers(0, n, 2)
        yy, xx = np.meshgrid((np.arange(n) - i + n // 2) % n - n // 2, (np.arange(n) - j + n // 2) % n - n // 2, indexing='ij')
        d = yy ** 2 + xx ** 2
        turn, near = np.where(d < near, rng.random() * 1.047, turn), np.minimum(d, near)
        p[d < 10] = 1
    dx = lambda a: (np.roll(a, -1, 1) - np.roll(a, 1, 1)) / (2 * h)
    dy = lambda a: (np.roll(a, -1, 0) - np.roll(a, 1, 0)) / (2 * h)
    age = np.zeros((n, n), 'f4')
    steps = 5200
    for s in range(steps):
        px, py = dx(p), dy(p)
        ang = 6 * (np.arctan2(py, px) - turn)
        e, de = eps * (1 + delta * np.cos(ang)), -eps * 6 * delta * np.sin(ang)
        l = lap(p) / (h * h) * 3.333
        m = alpha / np.pi * np.arctan(gamma * (1 - t))
        dp = (-dx(e * de * py) + dy(e * de * px) + e * e * l + dx(e * e) * px + dy(e * e) * py
              + p * (1 - p) * (p - .5 + m + .012 * (rng.random((n, n), 'f4') - .5))) / tau
        q = p + dt * dp
        t += dt * lap(t) / (h * h) * 3.333 + heat * (q - p)
        p = q
        age += p > .5
        if s % 1000 == 0:
            print(s, (p > .5).mean(), flush=True)
        if (p > .5).mean() > .62:
            break
    age /= age.max()
    # the oldest ice is the thickest: height falls from the spine of a needle to its rim
    v = np.clip(p, 0, 1) * (.35 + .65 * age ** .6)
    Image.fromarray((v * 255).clip(0, 255).astype('u1')).save(f'{out}/frost.webp', quality=82, method=6)


globals()[what]()
