import { color, mix, smoothstep, vec3 } from 'three/tsl';
import { Climate, blend } from '../climate';

/** The open steppe: a frozen morning, dead lines, a field where it is always noon, and then spring. */
type N = any;
export const steppeAir = new Climate({
  turns: [
    [92, 116],
    [256, 274],
  ],
  heart: 366,
  rest: null,
  airs: {
    first: {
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
    second: {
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
    third: {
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
    last: {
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
  },
  soil: {
    turf: (w, wind) =>
      blend(
        w,
        mix(vec3(0.42, 0.52, 0.76), vec3(0.72, 0.82, 1), wind),
        mix(vec3(0.13, 0.12, 0.075), vec3(0.34, 0.3, 0.17), wind),
        mix(vec3(0.42, 0.26, 0.06), vec3(0.86, 0.58, 0.17), wind),
        mix(vec3(0.055, 0.13, 0.02), vec3(0.24, 0.4, 0.07), wind),
      ),
    bare: (w) => blend(w, vec3(0.2, 0.17, 0.19), vec3(0.2, 0.16, 0.12), vec3(0.42, 0.29, 0.14), vec3(0.2, 0.125, 0.065)),
    // the glow of the Rift reaches up from below
    deep: (w) => blend(w, vec3(0.1, 0.42, 0.8), vec3(0.05, 0.6, 0.5), vec3(0.85, 0.4, 0.08), vec3(0.2, 0.65, 0.5)),
    vapour: (w) => blend(w, vec3(0.42, 0.7, 1), vec3(0.3, 0.9, 0.8), vec3(1, 0.72, 0.34), vec3(0.6, 0.95, 0.85)),
    cold: true,
  },
  growth: {
    long: (w, clump, seat, off) =>
      blend(
        w,
        clump.mul(0.5).add(0.16),
        clump.mul(0.62).add(0.2),
        seat.mul(0.3).add(0.72).mul(off.mul(0.75).add(0.25)),
        clump.mul(0.5).add(0.26),
      ),
    root: (w) => blend(w, vec3(0.2, 0.2, 0.27), vec3(0.075, 0.06, 0.035), vec3(0.3, 0.17, 0.035), vec3(0.028, 0.075, 0.012)),
    tip: (w, dry) =>
      blend(
        w,
        mix(vec3(0.66, 0.76, 1), vec3(0.6, 0.5, 0.46), dry.mul(0.75)),
        mix(vec3(0.42, 0.37, 0.2), vec3(0.26, 0.3, 0.2), dry),
        mix(vec3(1, 0.66, 0.2), vec3(0.9, 0.72, 0.34), dry),
        mix(vec3(0.3, 0.54, 0.09), vec3(0.62, 0.68, 0.14), dry),
      ),
    ears: (w) => w.third,
    // poppies, cornflowers and daisies: a few of them stay even in the heat, all of them come with the spring
    open: (w, patch, seat) => w.last.mul(patch.mul(0.8).add(0.35)).add(w.third.mul(smoothstep(0.8, 0.86, seat)).mul(0.75)),
    high: (w) => w.third.mul(0.42),
    petal: (w, kind) => {
      const p: N = mix(
        mix(vec3(0.92, 0.055, 0.03), vec3(0.13, 0.22, 0.95), smoothstep(0.55, 0.56, kind)),
        vec3(0.98, 0.95, 0.86),
        smoothstep(0.78, 0.79, kind),
      );
      return mix(p, (color('#d02014') as N).mul(1.4), w.third);
    },
    heart: (_, kind) => mix(vec3(0.03, 0.015, 0.03), vec3(1, 0.66, 0.05), smoothstep(0.55, 0.56, kind)),
  },
});
