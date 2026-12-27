import * as THREE from 'three/webgpu';
import { texture, vec2 } from 'three/tsl';

/**
 * The ground as a brush would lay it: tufts of turf side by side, each of its own shade, and pebbles with a light side and a
 * dark one. Painted once, on a tile that repeats without a seam; far away the graphics card melts it into an even tone.
 */
type N = any;
/** Metres one tile covers, and its points. */
const TILE = 4.3,
  SIZE = 512;

/** The same number for the same cell, 0..1. */
const chance = (x: number, y: number, k: number) => {
  let h = (x * 374761393 + y * 668265263 + k * 2246822519) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** The nearest seed among the cells around: how far it is, and what belongs to it. `w`, `h` = cells in a tile. */
function nearest(u: number, v: number, w: number, h: number, k: number) {
  const x = u * w,
    y = v * h,
    a = Math.floor(x),
    b = Math.floor(y);
  let far = 9,
    dx = 0,
    dy = 0,
    own = 0;
  for (let i = a - 1; i < a + 2; i++)
    for (let j = b - 1; j < b + 2; j++) {
      const c = (i + w) % w,
        d = (j + h) % h,
        p = x - i - chance(c, d, k),
        q = y - j - chance(c, d, k + 1),
        l = Math.hypot(p, q);
      if (l < far) [far, dx, dy, own] = [l, p, q, chance(c, d, k + 2)];
    }
  return { far, dx, dy, own };
}
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
let tile: THREE.DataTexture | undefined;
function paint() {
  const data = new Uint8Array(SIZE * SIZE * 4),
    turn = Math.PI * 2;
  for (let j = 0; j < SIZE; j++)
    for (let i = 0; i < SIZE; i++) {
      const u = i / SIZE,
        v = j / SIZE,
        // each tuft leans a little its own way
        tuft = nearest(u + 0.008 * Math.sin(v * turn * 5 + Math.sin(u * turn * 3)) + 1, v + 0.02 * Math.sin(u * turn * 7) + 1, 62, 18, 1),
        turf = 0.66 + 0.46 * smooth(0.8, 0.1, tuft.far) + 0.3 * (tuft.own - 0.5),
        pebble = nearest(u, v, 13, 16, 7),
        stone = smooth(0.29, 0.23, pebble.far + (pebble.own - 0.5) * 0.14);
      data.set([turf * 170, stone * 255, 128 + 420 * (-0.6 * pebble.dx - 0.8 * pebble.dy) * 0.6, 255], (j * SIZE + i) * 4);
    }
  const t = new THREE.DataTexture(data, SIZE, SIZE);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
/** `p` = place in metres. `turf` = light on the grass, `stone` = is a pebble here, `pebble` = light on it. */
export function strokes(p: N): { turf: N; stone: N; pebble: N } {
  tile ??= paint();
  const s: N = texture(tile, p.div(TILE)),
    // a second look, larger and turned, hides that the tile repeats
    wide: N = (texture(tile, vec2(p.x.mul(0.83).add(p.y.mul(0.21)), p.y.mul(0.83).sub(p.x.mul(0.21))).div(TILE * 1.9)) as N).x;
  return { turf: s.x.mul(1.5).mul(wide.mul(0.6).add(0.6)), stone: s.y, pebble: s.z.add(0.5) };
}
