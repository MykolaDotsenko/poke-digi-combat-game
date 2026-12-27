"""Cleans the painting of a coat inside a packed model: python tools/clean_coat.py src/assets/models/zivra.glb.gz

Pale fur had brown shade painted into it, which looks like dirt. Here it turns to cream in the light and lavender in the
shade, and the whole picture is laid on again with a broader brush (a Kuwahara filter: flat inside, sharp at every edge).
Running it twice changes the picture twice, so start from the model as it is in git.
"""
import gzip
import io
import json
import struct
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter


def brush(a, r):
    """Each point takes the mean of the calmest of the four squares around it."""
    h, w, _ = a.shape
    pad = np.pad(a, ((r + 1, r), (r + 1, r), (0, 0)), mode='edge')
    grey = pad @ np.array([0.3, 0.55, 0.15])
    s = pad.cumsum(0).cumsum(1)
    g = grey.cumsum(0).cumsum(1)
    q = (grey**2).cumsum(0).cumsum(1)
    n = (r + 1) ** 2
    best = np.full((h, w), np.inf)
    out = a.copy()

    def box(t, dy, dx):
        y0, x0 = r + 1 + dy, r + 1 + dx
        a0, a1 = y0 - 1, y0 + r
        b0, b1 = x0 - 1, x0 + r
        return t[a1 : a1 + h, b1 : b1 + w] - t[a0 : a0 + h, b1 : b1 + w] - t[a1 : a1 + h, b0 : b0 + w] + t[a0 : a0 + h, b0 : b0 + w]

    for dy in (-r, 0):
        for dx in (-r, 0):
            mean = box(g, dy, dx) / n
            var = box(q, dy, dx) / n - mean**2
            on = var < best
            best = np.where(on, var, best)
            out = np.where(on[..., None], box(s, dy, dx) / n, out)
    return out


step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def face(j, body, size, above):
    """Where the head lies in the picture: its small features must stay as sharp as they were painted."""
    img = Image.new('L', (size, size), 0)
    d = ImageDraw.Draw(img)

    def read(i, kind, n):
        """Turns one list back into numbers; tools/pack.mjs tells how it was written."""
        a = j['accessors'][i]
        v = j['bufferViews'][a['bufferView']]
        o, size_ = v.get('byteOffset', 0), a['count'] * n * np.dtype(kind).itemsize
        raw = np.frombuffer(body, np.uint8, size_, o)
        how = v.get('extras', {}).get('f')
        if not how:
            return raw.copy().view(kind).reshape(-1, n)
        w = v['extras']['w']
        x = sum(raw.reshape(w, -1)[k].astype(np.uint64) << np.uint64(8 * k) for k in range(w))
        mask = np.uint64(2 ** (8 * w) - 1)
        if how == 'd':
            d = np.where(x & np.uint64(1), ~(x >> np.uint64(1)) & mask, x >> np.uint64(1)).reshape(n, -1)
            x = (np.cumsum(d, axis=1, dtype=np.uint64) & mask).T.ravel()
        else:
            new = x == 0
            x = np.cumsum(new).astype(np.uint64) - new.astype(np.uint64) - x
        return x.astype({1: '<u1', 2: '<u2', 4: '<u4'}[w]).view(kind).reshape(-1, n)

    p = next(q for m in j['meshes'] for q in m['primitives'] if j['materials'][q['material']]['name'] == 'skin')
    at, uv = read(p['attributes']['POSITION'], '<f4', 3), read(p['attributes']['TEXCOORD_0'], '<f4', 2) * size
    for t in read(p['indices'], '<u2', 1).reshape(-1, 3):
        if at[t, 1].min() > above:
            d.polygon([tuple(uv[k]) for k in t], fill=255)
    return np.asarray(img.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(3))).astype(np.float64)[..., None] / 255


def clean(img, head):
    was = np.asarray(img.convert('RGB')).astype(np.float64) / 255
    a = brush(brush(was, 3), 2)
    a = a + (was - a) * head
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    # cream and mud: warm, but neither the red cloth, nor leather, nor the violet coat
    warm = step(-0.01, 0.04, r - b) * step(0.5, 0.6, g / (r + 1e-3)) * step(0.38, 0.5, b / (r + 1e-3)) * step(0.1, 0.2, r)
    light = np.clip(a @ np.array([0.3, 0.55, 0.15]), 0, 1)
    t = step(0.12, 0.74, light)[..., None]
    fresh = np.array([0.55, 0.47, 0.68]) * (1 - t) + np.array([0.985, 0.945, 0.915]) * t
    a = a + (fresh - a) * (warm * 0.9)[..., None]
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))


# height above which everything belongs to the head, metres
HEAD = 1.74
for path in sys.argv[1:]:
    d = gzip.open(path).read()
    n = struct.unpack('<I', d[12:16])[0]
    j = json.loads(d[20 : 20 + n])
    body = d[28 + n :]
    at = next(i for i in j['images'] if i['name'].startswith('Color'))['bufferView']
    out, new = bytearray(), []
    for i, v in enumerate(j['bufferViews']):
        o = v.get('byteOffset', 0)
        part = body[o : o + v['byteLength']]
        if i == at:
            f, img = io.BytesIO(), Image.open(io.BytesIO(part))
            clean(img, face(j, body, img.width, HEAD)).save(f, 'WEBP', quality=88, method=6)
            print(path, len(part), '->', len(f.getvalue()))
            part = f.getvalue()
        out += bytes(-len(out) % 8)
        new.append({**v, 'byteOffset': len(out), 'byteLength': len(part)})
        out += part
    out += bytes(-len(out) % 4)
    j['bufferViews'] = new
    j['buffers'][0]['byteLength'] = len(out)
    head = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode()
    head += b' ' * (-len(head) % 4)
    glb = b'glTF' + struct.pack('<II', 2, 28 + len(head) + len(out)) + struct.pack('<I4s', len(head), b'JSON') + head
    glb += struct.pack('<I4s', len(out), b'BIN\0') + bytes(out)
    open(path, 'wb').write(gzip.compress(glb, 9, mtime=0))
