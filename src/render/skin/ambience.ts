import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import type { Air } from '../lands/kit';

/* What the place does to everybody who stands in it. One set of numbers for all: whatever is drawn by `drawn` reads them. */
type N = any;
const tint = (r = 1, g = 1, b = 1): N => uniform(new THREE.Vector3(r, g, b));

export const AMBIENT = {
  /** the colour of light and of shadow; both are about as bright as white, so they turn a colour without dimming it */
  light: tint(1.035, 1, 0.95),
  shade: tint(0.9, 0.9, 1.22),
  /** what the ground throws back at whatever hangs over it; carries its own strength */
  below: tint(0.1, 0.1, 0.1),
  /** the line along the upper edge, the one on the side of the far light, and the one opposite the sun */
  over: tint(),
  key: tint(),
  back: tint(0.5, 0.72, 1.15),
  /** the air behind a body, shining round its outline; carries its own strength */
  wrap: tint(0, 0, 0),
  /** where the far light stands, seen from the fighters: right and up */
  side: uniform(new THREE.Vector2(0, 1)),
};

export type RGB3 = [number, number, number];
const linear = (hex: string): RGB3 => {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
};
export const bright = ([r, g, b]: RGB3) => r * 0.3 + g * 0.55 + b * 0.15;
/** The same colour as bright as white; `full` (0..1) = how much of the colour is left in it. No part goes beyond `most`. */
export function hueOf(hex: string, full: number, most = 2.2): RGB3 {
  const c = linear(hex),
    l = bright(c);
  if (l < 0.0005) return [1, 1, 1]; // black has no colour to give
  return c.map((v) => 1 + (Math.min(most, v / l) - 1) * full) as RGB3;
}
/** 1 = red-hot, 0 = green or blue: the glow of coals may dye a coat, grass must not turn white fur sickly. */
export function warmth(hex: string) {
  const [r, g, b] = linear(hex);
  return Math.max(0, Math.min(1, (r - Math.max(g, b)) / Math.max(0.01, r)));
}
const times = (c: RGB3, k: number) => c.map((v) => v * k) as RGB3;

/** What the light of a place means for a body in it. */
export function ambience({
  sun,
  sky,
  ground,
  rift,
  fog,
  glare,
  mist,
}: Pick<Air, 'sun' | 'sky' | 'ground' | 'rift' | 'fog' | 'glare' | 'mist'>) {
  const [gx, gy, power, far] = glare,
    up = gy + 4,
    long = Math.hypot(gx, up),
    // dark ground gives little back, snow and glowing coal a lot
    given = 0.14 + 1.1 * Math.sqrt(bright(linear(ground)));
  // the shadow holds what the sky and the thick air have to give
  const a = hueOf(sky[0], 0.7),
    b = hueOf(fog, 0.55),
    shade = a.map((v, i) => 0.97 * (v * 0.55 + b[i] * 0.45)) as RGB3;
  return {
    light: hueOf(sun[0], 0.6, 1.5),
    shade,
    below: times(hueOf(ground, 0.42 + 0.42 * warmth(ground), 2.4), given),
    over: hueOf(mist[0], 0.6),
    key: hueOf(far, 0.85),
    back: times(hueOf(rift[0], 0.8), 0.85),
    wrap: times(hueOf(far, 0.8), 0.3 + 0.55 * Math.min(1, power)),
    side: [gx / long, up / long] as [number, number],
  };
}
/** Everybody on the set stands in this air from now on. */
export function bathe(air: Air) {
  const { side, ...rest } = ambience(air);
  AMBIENT.side.value.set(...side);
  for (const k of Object.keys(rest) as (keyof typeof rest)[]) AMBIENT[k].value.set(...rest[k]);
}
