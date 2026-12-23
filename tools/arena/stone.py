"""Sculpts the ring floor and a tiling rock as height fields and turns them into texture maps.  Needs: numpy scipy pillow

Usage: python tools/arena/stone.py OUT_DIR [SIZE]
ring-color   weathered colour with baked cavity shadow; hot orange = lava glow
ring-relief  R, G = surface slope, B = roughness (0 = polished bronze or water)
rock-relief  R, G = slope, B = height of a tiling rock used for close-up detail, pillars and statues
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree

OUT = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 2048
HALF = 9.4                                      # metres from the centre to the edge of the map
rng = np.random.default_rng(11)


def noise(n, cells, octaves=5, gain=.5, seed=0, ridge=False):
    """Tiling fractal noise in 0..1."""
    g = np.random.default_rng(seed); out = np.zeros((n, n), 'f4'); a, t = 1., 0.
    for o in range(octaves):
        c = cells << o
        if c > n: break
        v = g.random((c, c)).astype('f4'); z = nd.zoom(np.pad(v, 3, 'wrap'), n / c, order=3, mode='grid-wrap', grid_mode=True); m = round(3 * n / c); z = z[m:m + n, m:m + n]
        if ridge: z = 1 - abs(2 * z - 1)
        out += a * z; t += a; a *= gain
    out /= t; lo, hi = np.percentile(out, [.5, 99.5]); return np.clip((out - lo) / (hi - lo), 0, 1)


def ss(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)


def cells(n, count, seed, warp=0.):
    """Tiling Voronoi: distance to the border between cells and the id of the cell."""
    p = np.random.default_rng(seed).random((count, 2)); q = np.concatenate([p + [i, j] for i in (-1, 0, 1) for j in (-1, 0, 1)])
    y, x = np.mgrid[0:n, 0:n] / n; x = x + (noise(n, 8, 4, seed=seed + 1) - .5) * warp; y = y + (noise(n, 8, 4, seed=seed + 2) - .5) * warp
    d, i = cKDTree(q).query(np.stack([x, y], -1).reshape(-1, 2), k=2, workers=-1); return (d[:, 1] - d[:, 0]).reshape(n, n), (i[:, 0] % count).reshape(n, n)


def slope(h, metre, wrap):
    """Slope in x and y; `metre` = pixels per metre, h in metres."""
    m = 'wrap' if wrap else 'nearest'; k = np.array([[-1., -2, -1], [0, 0, 0], [1, 2, 1]]) / 8
    return nd.convolve(h, -k.T, mode=m) * metre, nd.convolve(h, -k, mode=m) * metre


def cavity(h, metre, wrap, radii=(.02, .06, .18)):
    """Shadow that gathers in hollows."""
    m = 'wrap' if wrap else 'nearest'; s = 0
    for r in radii: s = s + np.clip((nd.gaussian_filter(h, r * metre, mode=m) - h) / r * 5, -.4, 1)
    return np.clip(1 - s / len(radii) * 1.25, .22, 1.18)


def save(name, rgb, q): Image.fromarray((np.clip(rgb, 0, 1) * 255 + .5).astype('u1')).save(f'{OUT}/{name}.webp', quality=q, method=6)


# ---------- rock that repeats every 2 metres ----------
n = 1024; px = n / 2
e, ident = cells(n, 34, 3, .16); face = np.random.default_rng(5).random((34, 3)); y, x = np.mgrid[0:n, 0:n] / n
big = noise(n, 4, 6, .5, 21); fine = noise(n, 32, 5, .62, 22); pits = ss(.70, .92, noise(n, 48, 3, .5, 23)); strata = noise(n, 3, 7, .55, 24, True)
crack = ss(.012, 0, e) * ss(.45, .7, noise(n, 6, 3, seed=25))
rock = big * .05 + strata * .035 + face[ident, 0] * .012 * ss(0, .05, e) + fine * .011 - pits * .009 - crack * .03
gx, gy = slope(rock, px, True); ao = cavity(rock, px, True)
save('rock-relief', np.stack([gx * .5 + .5, gy * .5 + .5, np.clip(.5 + (rock - rock.mean()) * 7, 0, 1) * np.clip(ao, 0, 1)], -1), 80)

# ---------- the ring ----------
n = N; px = n / (2 * HALF); y, x = (np.mgrid[0:n, 0:n] + .5) / n * 2 * HALF - HALF; r = np.hypot(x, y); ang = np.arctan2(y, x) / (2 * np.pi) % 1
wob = noise(n, 24, 4, seed=31) - .5; wob2 = noise(n, 24, 4, seed=32) - .5
rw, aw = r + wob * .07, ang + wob2 * .07 / np.maximum(r, .4) / 6.283
EDGE = np.array([0, 1.15, 1.42, 2.75, 3.15, 3.55, 5.0, 6.5, 6.95, 8.25, 8.75, 9.4]); COUNT = [1, 1, 10, 1, 12, 14, 18, 1, 22, 1, 30]; CARVED = {1, 3, 7, 9}
row = np.clip(np.searchsorted(EDGE, rw) - 1, 0, len(COUNT) - 1); k = np.array(COUNT)[row]; off = np.random.default_rng(6).random(len(COUNT))[row]
cell = aw * k + off; idx = np.floor(cell) % k; f = cell % 1
across = np.where(k > 1, np.minimum(f, 1 - f) / k * 6.283 * r, 9.); along = np.minimum(rw - EDGE[row], EDGE[row + 1] - rw); gap = np.minimum(across, along)
slab = (row * 41 + idx).astype(int); U = np.random.default_rng(8).random((600, 5)); u = U[slab]
carved = np.isin(row, list(CARVED))
worn = noise(n, 5, 6, .52, 33); grain = noise(n, 200, 3, .6, 34); mid = noise(n, 40, 5, .55, 35)
chip = gap + (noise(n, 60, 4, .55, 36) - .62) * .10 * ss(.35, .75, noise(n, 9, 3, seed=37))
bevel = ss(.004, .055, chip)
tilt = ((x * (u[..., 0] - .5) + y * (u[..., 1] - .5)) - 0) * 0 + (u[..., 2] - .5) * .035
h = bevel * .05 + tilt * bevel + worn * .022 + mid * .012 + grain * .0035
# signs of the old weather service run around the carved bands
glyph = np.zeros((n, n), 'f4'); g = np.random.default_rng(9)
for ri in CARVED:
    a, b = EDGE[ri], EDGE[ri + 1]; m = row == ri; w = b - a; cnt = max(8, int(6.283 * (a + b) / 2 / (w * 1.05))); c = ang[m] * cnt; i = np.floor(c).astype(int) % cnt; sx = (c % 1 - .5) * 2; sy = ((r[m] - a) / w - .5) * 2.5; kind = g.integers(0, 6, cnt)[i]
    ring = abs(np.hypot(sx, sy) - .5); bar = np.where(abs(sy) < .62, abs(sx), 9); zig = np.where(abs(sy) < .7, abs(sx - (abs((sy * 1.6) % 1 - .5) * 1.2 - .3)), 9); dot = np.hypot(sx, sy) - .1; tri = abs(np.maximum(abs(sx) * .87 + sy * .5, -sy) - .36); arc = np.where(sy > -.1, abs(np.hypot(sx, sy) - .62), 9)
    d = np.choose(kind, [np.minimum(ring, dot), np.minimum(bar, np.where(abs(sy) > .3, abs(np.hypot(sx, abs(sy) - .45) - .2), 9)), zig, np.minimum(tri, dot), np.minimum(arc, bar), np.minimum(ring, np.where(abs(sx) < .5, abs(sy), 9))]); edge = np.minimum(r[m] - a, b - r[m])
    glyph[m] = np.maximum(ss(.15, .06, d), ss(.055, .035, abs(edge - .045)) * .9)
keep = ss(.72, .5, noise(n, 7, 4, seed=38)); h -= glyph * .022 * (.35 + .65 * keep)
# deep cracks; the hottest still show fire
e1, _ = cells(n, 46, 41, .10); e2, _ = cells(n, 170, 43, .06); where = noise(n, 4, 3, seed=44)
c1 = ss(.0036, .0006, e1 * (1 + 0 * r)) * ss(.50, .66, where); c2 = ss(.0016, .0003, e2) * ss(.46, .62, noise(n, 6, 3, seed=45)); h -= c1 * .05 + c2 * .014
bronze = (np.isin(row, [1, 9]) & (glyph > .5)) | (abs(r - 3.35) < .055) | (abs(r - 6.72) < .035); br = nd.gaussian_filter(bronze.astype('f4'), .7) * (1 - c1) * ss(.12, .35, noise(n, 30, 4, seed=46)); h += br * .010
gx, gy = slope(h, px, False); ao = cavity(h, px, False)
high = np.clip((h - nd.gaussian_filter(h, .05 * px)) * 60, -1, 1)
base = np.array([.355, .315, .335]) * (1 + (u[..., 3:4] - .5) * .34) + (u[..., 4:5] - .5) * np.array([.05, .008, -.04]); tone = noise(n, 6, 6, .55, 51)
col = base * (.62 + .62 * tone[..., None]) * (.86 + .28 * mid[..., None]) * (.9 + .2 * grain[..., None]); col += np.clip(high, 0, 1)[..., None] * np.array([.17, .15, .14]) * ss(.3, .7, worn)[..., None]
dust = ss(.012, -.006, h - nd.gaussian_filter(h, .12 * px)) * ss(.35, .7, noise(n, 8, 4, seed=52)); col = col * (1 - dust[..., None] * .45) + np.array([.24, .15, .12]) * dust[..., None] * .45
moss = ss(.58, .78, noise(n, 7, 5, .6, 53)) * ss(.09, .0, gap) * .8; col = col * (1 - moss[..., None]) + np.array([.10, .19, .15]) * (.6 + .8 * grain[..., None]) * moss[..., None]
met = np.array([.72, .43, .19]) * (.55 + .7 * mid[..., None]); pat = ss(.55, .8, noise(n, 26, 4, seed=54)); met = met * (1 - pat[..., None] * .75) + np.array([.18, .42, .36]) * pat[..., None] * .75; col = col * (1 - br[..., None]) + met * br[..., None]
col *= np.clip(ao, .1, 1.15)[..., None] * (1 - .35 * ss(8.2, 9.3, r))[..., None]
heat = ss(.0030, .0004, e1) * ss(.60, .72, where) * ss(.8, 2.2, r); col = col * (1 - np.clip(heat * 1.4, 0, 1))[..., None] + np.stack([heat, heat ** 1.8 * .42, heat ** 3 * .06], -1); glowr = nd.gaussian_filter(heat, .05 * px); col += np.stack([glowr * .55, glowr * .10, glowr * 0], -1)
wet = ss(.62, .8, noise(n, 5, 4, .45, 55) + (.02 - (h - nd.gaussian_filter(h, .5 * px))) * 3.2 - .1) * (1 - np.clip(glowr * 8, 0, 1))
rough = np.clip(.80 + .16 * grain - .10 * worn - .12 * np.clip(high, 0, 1), .45, 1); rough = rough * (1 - br) + (.30 + .35 * pat) * br; rough = rough * (1 - wet) + .10 * wet; col *= (1 - .42 * wet)[..., None]; flat = (1 - .86 * wet)
save('ring-color', col, 84); save('ring-relief', np.stack([gx * flat * .5 + .5, gy * flat * .5 + .5, rough], -1), 82)

# ---------- preview: raking sunset light ----------
nn = np.stack([gx * flat, gy * flat, np.ones_like(gx)], -1); nn /= np.linalg.norm(nn, axis=-1, keepdims=True); l = np.array([-.5, -.62, .6]); l /= np.linalg.norm(l); lit = np.clip(nn @ l, 0, 1)[..., None]
lin = col ** 2.2; img = lin * (lit * np.array([3.2, 2.5, 1.9]) + np.array([.35, .35, .55])); Image.fromarray((np.clip(img, 0, 1) ** (1 / 2.2) * 255).astype('u1')).save(f'{OUT}/preview.png')
