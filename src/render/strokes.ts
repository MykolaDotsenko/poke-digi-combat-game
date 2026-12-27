import type * as THREE from 'three/webgpu';
import { smoothstep, texture, vec2 } from 'three/tsl';

/**
 * The ground as a brush would lay it: turf blade by blade, fallen leaves, and pebbles with a light side and a dark one.
 * Two painted tiles without seams (tools/paint_ground.py); far away the graphics card melts them into an even tone.
 */
type N = any;
/** Metres one tile covers. */
const TILE = 3.6;
let tiles: { turf: THREE.Texture; litter: THREE.Texture };
/** Hands over the painted tiles, before the first arena is built. */
export const lay = (turf: THREE.Texture, litter: THREE.Texture) => {
  tiles = { turf, litter };
};
/** Light on the turf; `p` = place in metres, x to the right and y towards the camera. About 1 on average. */
export function turfOf(p: N): N {
  const near: N = (texture(tiles.turf, p.div(TILE)) as N).x,
    // a second look, larger and turned, hides that the tile repeats
    wide: N = (texture(tiles.turf, vec2(p.x.mul(0.93).add(p.y.mul(0.21)), p.y.mul(0.93).sub(p.x.mul(0.21))).div(TILE * 2.7)) as N).x;
  return near.mul(1.95).add(0.14).mul(wide.mul(0.9).add(0.6));
}
/** What lies on it. `stone`, `leaf` = is one here; `pebble`, `sheen` = light on it; `own` = which leaf it is, 0..1. */
export function litterOf(p: N): { stone: N; pebble: N; leaf: N; sheen: N; own: N } {
  const s: N = texture(tiles.litter, p.div(TILE * 0.94).add(0.37));
  return {
    stone: smoothstep(0.12, 0.26, s.z),
    pebble: s.z.mul(1.35),
    leaf: smoothstep(0.2, 0.38, s.x),
    sheen: s.x.mul(1.25),
    own: s.y,
  };
}
