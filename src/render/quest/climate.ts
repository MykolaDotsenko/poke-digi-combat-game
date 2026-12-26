import { mix, mx_noise_float, smoothstep, uniform, vec3 } from 'three/tsl';
import type { Air } from '../lands/kit';

/**
 * One country in four kinds of weather. Which one it is depends on the place alone: frost gives way to the dead lines, those to the
 * field of noon. When the lady has let go of the sun, spring runs out from her field over everything that was before.
 */
type N = any;
/** Metres where one kind of weather ends and the next begins. */
const THAW = [92, 116],
  HEAT = [256, 274];
/** The middle of her field: spring begins there. */
export const HEART = 366;
/** Which place of the level the middle of the stage is, and how far spring has come, metres. */
export const origin: N = uniform(0),
  front: N = uniform(-20);

const step = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export interface Weather {
  frost: number;
  wires: number;
  noon: number;
  spring: number;
}
/** For lamps, sounds and small life. */
export function weatherAt(x: number): Weather {
  const spring = 1 - step(front.value - 8, front.value, Math.abs(x - HEART)),
    frost = 1 - step(THAW[0], THAW[1], x),
    noon = step(HEAT[0], HEAT[1], x),
    k = 1 - spring;
  return { frost: frost * k, noon: noon * k, wires: Math.max(0, 1 - frost - noon) * k, spring };
}
/** The same for a point of the picture; `x` in metres of the level. */
export function weather(x: N): { frost: N; noon: N; spring: N } {
  const spring: N = smoothstep(front.sub(8), front, x.sub(HEART).abs()).oneMinus(),
    k: N = spring.oneMinus();
  return {
    frost: smoothstep(THAW[0], THAW[1], x).oneMinus().mul(k),
    noon: smoothstep(HEAT[0], HEAT[1], x).mul(k),
    spring,
  };
}
/** Four colours, one for each weather. */
export const blend = (w: { frost: N; noon: N; spring: N }, frost: N, wires: N, noon: N, spring: N): N =>
  mix(mix(mix(wires, frost, w.frost), noon, w.noon), spring, w.spring);
/** Gusts that roll over the country as bands of light. */
export const gust = (t: N, x: N, z: N): N =>
  mx_noise_float(vec3(x.mul(0.3).add(t.mul(0.7)), z.mul(0.45), t.mul(0.12)))
    .mul(0.5)
    .add(0.5);

type Sky = Pick<Air, 'sun' | 'sky' | 'ground' | 'rift' | 'kick' | 'fog' | 'warm' | 'glare' | 'mist' | 'tone' | 'shine' | 'wet'>;
/** Light and air of each weather. */
export const AIRS: Record<keyof Weather, Sky> = {
  frost: {
    sun: ['#ffd9c0', 3.7],
    sky: ['#a3b6ee', 0.85],
    ground: '#6a6f96',
    rift: ['#a8c4ff', 3.4],
    kick: ['#ffa27a', 4.2],
    fog: '#a294b6',
    shine: 2.4,
    wet: 0.1,
    warm: '#ff9a6a',
    glare: [-26, 5, 0.8, '#ffb890'],
    mist: ['#c3b2d6', 0.6],
    tone: { dark: '#e2e6ff', light: '#fff4ee', punch: 1.08, rich: 1.1 },
  },
  wires: {
    sun: ['#ffe0b4', 3.6],
    sky: ['#a4b2cc', 0.7],
    ground: '#5c5a50',
    rift: ['#8fd8e0', 3],
    kick: ['#ffb27a', 3.6],
    fog: '#a39f9e',
    shine: 2.3,
    wet: 0.05,
    warm: '#ff8a4a',
    glare: [-26, 6, 0.6, '#ffd0a0'],
    mist: ['#b9b4ac', 0.55],
    tone: { dark: '#e4ecf6', light: '#fff6e8', punch: 1.07, rich: 1.05 },
  },
  noon: {
    sun: ['#ffeab8', 4.7],
    sky: ['#ffe2a8', 0.8],
    ground: '#8a6630',
    rift: ['#cfe0ff', 3],
    kick: ['#ffc860', 3.4],
    fog: '#d3bd92',
    shine: 2.6,
    wet: 0,
    warm: '#ffb040',
    glare: [-4, 19, 0.4, '#fff0c0'],
    mist: ['#f0d69a', 0.3],
    tone: { dark: '#f2ead8', light: '#fff8e4', punch: 1.06, rich: 1.07 },
  },
  spring: {
    sun: ['#fff0d2', 5],
    sky: ['#b4d2ff', 0.85],
    ground: '#5c7a34',
    rift: ['#b8dcff', 2.8],
    kick: ['#ffe08a', 3.4],
    fog: '#a8c4d6',
    shine: 2.6,
    wet: 0.05,
    warm: '#ffd070',
    glare: [-24, 14, 0.55, '#fff0d0'],
    mist: ['#d4e6e2', 0.35],
    tone: { dark: '#eaf0ff', light: '#fffcf0', punch: 1.07, rich: 1.12 },
  },
};
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** The air between two kinds of weather. */
export function airOf(w: Weather): Sky {
  const names = (Object.keys(AIRS) as (keyof Weather)[]).filter((n) => w[n] > 0.001),
    all = names.reduce((s, n) => s + w[n], 0) || 1,
    num = (f: (a: Sky) => number) => names.reduce((s, n) => s + f(AIRS[n]) * w[n], 0) / all,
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
