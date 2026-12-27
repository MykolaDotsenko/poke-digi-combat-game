import { mix, mx_noise_float, sin, smoothstep, uniform, vec3 } from 'three/tsl';
import type { Air } from '../lands/kit';

/**
 * A country of the adventure has four kinds of weather. Which one it is depends on the place alone: the first gives way to the second,
 * that to the third. When its ruler has found peace, the last one runs out from the middle of the field over everything that was before.
 */
type N = any;
const step = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** How much of each there is at one place; together they are 1. */
export interface Weather {
  first: number;
  second: number;
  third: number;
  last: number;
}
/** The same for a point of the picture. The second one is whatever remains. */
export interface Mask {
  first: N;
  third: N;
  last: N;
}
export type Sky = Pick<Air, 'sun' | 'sky' | 'ground' | 'rift' | 'kick' | 'fog' | 'warm' | 'glare' | 'mist' | 'tone' | 'shine' | 'wet'>;
/** What the ground of a country looks like; everything is written for the graphics card. */
export interface Soil {
  /** turf in a band of wind, and bare earth */ turf: (w: Mask, wind: N) => N;
  bare: (w: Mask) => N;
  /** what glows at the bottom of the ravines, and the vapour over it */ deep: (w: Mask) => N;
  vapour: (w: Mask) => N;
  /** snow, ice and hoarfrost lie where the first weather is */ cold?: boolean;
  /** dead leaves on everything flat: 0 = none */ litter?: number;
  /** light that falls through crowns in spots: 0 = open sky */ crowns?: number;
}
/** What grows on it. */
export interface Growth {
  /** length of a blade: `clump` and `seat` are chances from 0 to 1, `off` = how far from the way it stands, 0..1 */ long: (
    w: Mask,
    clump: N,
    seat: N,
    off: N,
  ) => N;
  root: (w: Mask) => N;
  tip: (w: Mask, dry: N) => N;
  /** ears of wheat */ ears: (w: Mask) => N;
  /** how many of the flowers are open: `patch` = here they stand together, `seat` = chance of each */ open: (
    w: Mask,
    patch: N,
    seat: N,
  ) => N;
  high: (w: Mask) => N;
  petal: (w: Mask, kind: N) => N;
  heart: (w: Mask, kind: N) => N;
  /** light of their own */ shine?: (w: Mask) => N;
}
interface Plan {
  /** metres where the first weather ends and the second begins, and where the second ends and the third begins */
  turns: readonly [readonly [number, number], readonly [number, number]];
  /** the middle of the last field: there the last weather begins */ heart: number;
  /** which place an arena shows as long as no story leads there: metres, or `null` = the last weather everywhere */ rest: number | null;
  airs: Record<keyof Weather, Sky>;
  /** the last weather of the other end */ other?: Sky;
  soil: Soil;
  growth: Growth;
}
export class Climate {
  /** Which place of the level the middle of the stage is, and how far the last weather has come, metres. */
  readonly origin: N = uniform(0);
  readonly front: N = uniform(-20);
  /** Where the hero stands, metres of the level from `origin`. */
  readonly here: N = uniform(0);
  /** A story may end in two ways, and each has its own last weather: 0 or 1. */
  readonly turn: N = uniform(0);
  constructor(readonly plan: Plan) {
    this.rest(null);
  }
  /** The country as an arena: one place of it, or the one it usually is. */
  rest(at: number | null) {
    const x = at ?? this.plan.rest;
    this.origin.value = x ?? 0;
    this.here.value = 0;
    if (at === null) this.front.value = x === null ? 1e5 : -20;
  }
  /** For lamps, sounds and small life. */
  at(x: number): Weather {
    const { turns, heart } = this.plan,
      front = this.front.value,
      last = 1 - step(front - 8, front, Math.abs(x - heart)),
      first = 1 - step(...turns[0], x),
      third = step(...turns[1], x),
      k = 1 - last;
    return { first: first * k, third: third * k, second: Math.max(0, 1 - first - third) * k, last };
  }
  /** The same for a point of the picture; `x` in metres of the level. */
  mask(x: N): Mask {
    const { turns, heart } = this.plan,
      { front } = this,
      last: N = smoothstep(front.sub(8), front, x.sub(heart).abs()).oneMinus(),
      k: N = last.oneMinus();
    return {
      first: smoothstep(...turns[0], x)
        .oneMinus()
        .mul(k),
      third: smoothstep(...turns[1], x).mul(k),
      last,
    };
  }
  /** The air between two kinds of weather. */
  air(w: Weather): Sky {
    const { other } = this.plan,
      airs = other && this.turn.value ? { ...this.plan.airs, last: other } : this.plan.airs;
    const names = (Object.keys(airs) as (keyof Weather)[]).filter((n) => w[n] > 0.001),
      all = names.reduce((s, n) => s + w[n], 0) || 1,
      num = (f: (a: Sky) => number) => names.reduce((s, n) => s + f(airs[n]) * w[n], 0) / all,
      col = (f: (a: Sky) => string) =>
        '#' +
        [0, 1, 2]
          .map((i) => Math.round(num((a) => hex(f(a))[i])))
          .map((v) => v.toString(16).padStart(2, '0'))
          .join(''),
      lamp = (k: 'sun' | 'sky' | 'rift' | 'kick' | 'mist'): [string, number] => [col((a) => a[k][0]), num((a) => a[k][1])];
    return {
      sun: lamp('sun'),
      sky: lamp('sky'),
      rift: lamp('rift'),
      kick: lamp('kick'),
      mist: lamp('mist'),
      ground: col((a) => a.ground),
      fog: col((a) => a.fog),
      warm: col((a) => a.warm),
      shine: num((a) => a.shine),
      wet: num((a) => a.wet),
      glare: [num((a) => a.glare[0]), num((a) => a.glare[1]), num((a) => a.glare[2]), col((a) => a.glare[3])],
      tone: {
        dark: col((a) => a.tone.dark),
        light: col((a) => a.tone.light),
        punch: num((a) => a.tone.punch),
        rich: num((a) => a.tone.rich),
      },
    };
  }
}
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** Four colours, one for each weather. */
export const blend = (w: Mask, first: N, second: N, third: N, last: N): N =>
  mix(mix(mix(second, first, w.first), third, w.third), last, w.last);
/** Spots of light under trees, swaying with their crowns: darker and brighter than 1 by turns. */
export const dapple = (t: N, x: N, z: N, much: number): N => {
  const sway: N = sin(t.mul(0.6).add(x.mul(0.4))).mul(0.12),
    spot: N = mx_noise_float(vec3(x.mul(0.85).add(z.mul(0.3)).add(sway), z.mul(1.05), 21)).add(
      mx_noise_float(vec3(x.mul(2.3).add(sway.mul(2)), z.mul(2.7), 8)).mul(0.45),
    );
  return mix(1, mix(0.66, 1.75, smoothstep(0.02, 0.42, spot)), much);
};
/** Gusts that roll over the country as bands of light. */
export const gust = (t: N, x: N, z: N): N =>
  mx_noise_float(vec3(x.mul(0.3).add(t.mul(0.7)), z.mul(0.45), t.mul(0.12)))
    .mul(0.5)
    .add(0.5);
