import { mix, smoothstep, vec3 } from 'three/tsl';
import { Climate, blend } from '../climate';

/** The walking forest: amber dusk at its edge, a thicket lit from below by its own mushrooms, a heart as dark as well water, and then morning. */
type N = any;
export const forestAir = new Climate({
  turns: [
    [96, 122],
    [250, 282],
  ],
  heart: 359,
  rest: 184,
  airs: {
    first: {
      sun: ['#ffdcb0', 3.8],
      sky: ['#a8a4d8', 0.85],
      ground: '#5a4a3c',
      rift: ['#c8b8ff', 3],
      kick: ['#ffb070', 3],
      fog: '#8f6a58',
      shine: 2.3,
      wet: 0.05,
      warm: '#ff9a4a',
      glare: [-20, 9, 0.42, '#ffc890'],
      mist: ['#b48a74', 0.42],
      tone: { dark: '#e6e2f6', light: '#fff4e6', punch: 1.12, rich: 1.02 },
    },
    second: {
      sun: ['#c8f0dc', 3],
      sky: ['#5fa8b4', 0.8],
      ground: '#1f4a44',
      rift: ['#6affd8', 3.8],
      kick: ['#ffc27a', 3.4],
      fog: '#2f6a6c',
      shine: 2.4,
      wet: 0.12,
      warm: '#7affdc',
      glare: [-20, 9, 0.75, '#9affe0'],
      mist: ['#5fb8ac', 0.7],
      tone: { dark: '#dcecf2', light: '#f4fff8', punch: 1.09, rich: 1.12 },
    },
    third: {
      sun: ['#dcd8ff', 2.9],
      sky: ['#4f78a8', 0.8],
      ground: '#1c3448',
      rift: ['#7ab8ff', 4],
      kick: ['#ffb45c', 4.2],
      fog: '#28485e',
      shine: 2.5,
      wet: 0.1,
      warm: '#ffc060',
      glare: [-20, 9, 0.7, '#a8d8ff'],
      mist: ['#5488a4', 0.75],
      tone: { dark: '#dce4f8', light: '#fff8ec', punch: 1.1, rich: 1.1 },
    },
    last: {
      sun: ['#fff0c4', 4.9],
      sky: ['#bfe0d0', 0.85],
      ground: '#54702c',
      rift: ['#d0f0c0', 2.8],
      kick: ['#ffe08a', 3.5],
      fog: '#b9c49a',
      shine: 2.5,
      wet: 0.05,
      warm: '#ffd070',
      glare: [-20, 9, 0.8, '#fff2c0'],
      mist: ['#dfe6bc', 0.45],
      tone: { dark: '#eaf0f0', light: '#fffcee', punch: 1.07, rich: 1.12 },
    },
  },
  soil: {
    turf: (w, wind) =>
      blend(
        w,
        mix(vec3(0.13, 0.115, 0.03), vec3(0.34, 0.25, 0.07), wind),
        mix(vec3(0.022, 0.085, 0.058), vec3(0.075, 0.21, 0.13), wind),
        mix(vec3(0.02, 0.055, 0.07), vec3(0.07, 0.15, 0.16), wind),
        mix(vec3(0.05, 0.13, 0.02), vec3(0.22, 0.38, 0.07), wind),
      ),
    bare: (w) => blend(w, vec3(0.2, 0.115, 0.06), vec3(0.075, 0.07, 0.06), vec3(0.06, 0.055, 0.065), vec3(0.18, 0.11, 0.055)),
    deep: (w) => blend(w, vec3(0.9, 0.42, 0.1), vec3(0.05, 0.75, 0.55), vec3(0.16, 0.4, 0.95), vec3(0.3, 0.75, 0.35)),
    vapour: (w) => blend(w, vec3(1, 0.72, 0.42), vec3(0.32, 0.95, 0.78), vec3(0.42, 0.66, 1), vec3(0.8, 0.98, 0.72)),
    litter: 1,
    crowns: 1,
  },
  growth: {
    // short moss and tufts of sedge: a forest has no wheat
    long: (w, clump, seat) =>
      blend(w, clump.mul(0.34).add(0.1), clump.mul(0.3).add(0.08), clump.mul(0.36).add(0.08), clump.mul(0.36).add(0.14)).mul(
        smoothstep(0.86, 0.98, seat).mul(0.9).add(0.75),
      ),
    root: (w) => blend(w, vec3(0.07, 0.05, 0.015), vec3(0.008, 0.035, 0.026), vec3(0.008, 0.024, 0.032), vec3(0.025, 0.07, 0.012)),
    tip: (w, dry) =>
      blend(
        w,
        mix(vec3(0.4, 0.36, 0.08), vec3(0.72, 0.42, 0.12), dry),
        mix(vec3(0.07, 0.3, 0.17), vec3(0.16, 0.42, 0.3), dry),
        mix(vec3(0.06, 0.2, 0.2), vec3(0.2, 0.34, 0.36), dry),
        mix(vec3(0.24, 0.48, 0.08), vec3(0.55, 0.66, 0.16), dry),
      ),
    ears: (w) => w.first.mul(0),
    // little lamps in the dark, windflowers in the morning
    open: (w, patch, seat) =>
      w.last
        .mul(patch.mul(0.8).add(0.35))
        .add((w.first.oneMinus().sub(w.last) as N).max(0).mul(patch.mul(0.55).add(smoothstep(0.7, 0.8, seat).mul(0.3))))
        .add(w.first.mul(patch).mul(0.25)),
    high: (w) => w.first.mul(0),
    petal: (w, kind) =>
      mix(
        mix(vec3(0.25, 1, 0.82), vec3(0.45, 0.75, 1), w.third),
        mix(vec3(0.98, 0.98, 0.92), vec3(0.72, 0.62, 1), smoothstep(0.7, 0.72, kind)),
        w.last,
      ),
    heart: (w) => mix(vec3(0.8, 1, 0.9), vec3(1, 0.76, 0.1), w.last),
    shine: (w) => (w.first.add(w.last) as N).oneMinus().clamp(0, 1).mul(0.85),
  },
});
