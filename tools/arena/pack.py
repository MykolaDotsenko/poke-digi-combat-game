"""Packs the backdrop for the game: python tools/arena/pack.py in.f32 WIDTH HEIGHT out.webp   (stored = (light / 2.5) ^ (1 / 2.2))"""
import sys
import numpy as np
from PIL import Image
w, h = int(sys.argv[2]), int(sys.argv[3]); a = np.fromfile(sys.argv[1], '<f4').reshape(h, w, 3)
v = np.clip(a / 2.5, 0, 1) ** (1 / 2.2) * 255 + np.random.default_rng(1).random((h, w, 1)) - .5
Image.fromarray(np.clip(v + .5, 0, 255).astype('u1')).save(sys.argv[4], quality=92, method=6)
