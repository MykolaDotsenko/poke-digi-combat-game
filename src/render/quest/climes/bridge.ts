import { mix, smoothstep, vec3 } from 'three/tsl';
import { Climate, blend } from '../climate';

/** The river of fire: a burnt bank under a sun that drowns in smoke, night lit from below, and at last a clear morning over water. */
type N = any;
export const riverAir = new Climate({
  turns: [
    [112, 146],
    [258, 292],
  ],
  heart: 419,
  rest: 330,
  airs: {
    first: {
      sun: ['#ffc896', 3.7],
      sky: ['#a890b4', 0.85],
      ground: '#7a3a22',
      rift: ['#ffb088', 3.2],
      kick: ['#ff8a4a', 3.6],
      fog: '#8a4c3c',
      shine: 2.2,
      wet: 0.05,
      warm: '#ff8a3a',
      glare: [-19, 6.4, 0.6, '#ffc890'],
      mist: ['#c8806a', 0.36],
      tone: { dark: '#ece0f2', light: '#fff2e2', punch: 1.13, rich: 1.04 },
    },
    second: {
      sun: ['#ffd0b0', 2.9],
      sky: ['#6a6aa8', 0.85],
      ground: '#a03c1a',
      rift: ['#a8b4ff', 3.8],
      kick: ['#ff7a34', 5],
      fog: '#5a2f42',
      shine: 2.4,
      wet: 0.08,
      warm: '#ff7a2c',
      glare: [14, 13, 0.4, '#c8d0ff'],
      mist: ['#c05a40', 0.42],
      tone: { dark: '#e2dcf6', light: '#fff0de', punch: 1.13, rich: 1.1 },
    },
    third: {
      sun: ['#ffd8b8', 3.1],
      sky: ['#6c6cb4', 0.9],
      ground: '#b04218',
      rift: ['#9cb4ff', 4],
      kick: ['#ff8238', 5.2],
      fog: '#4c2a48',
      shine: 2.5,
      wet: 0.1,
      warm: '#ff8a30',
      glare: [14, 13, 0.45, '#c8d0ff'],
      mist: ['#b8503c', 0.32],
      tone: { dark: '#e0dcf8', light: '#fff0de', punch: 1.12, rich: 1.12 },
    },
    last: {
      sun: ['#fff2d4', 5],
      sky: ['#b4d4ff', 0.95],
      ground: '#4f8088',
      rift: ['#c8e8ff', 3],
      kick: ['#ffe6a8', 3.4],
      fog: '#b4cddc',
      shine: 2.6,
      wet: 0.1,
      warm: '#ffd98a',
      glare: [-17, 5, 0.8, '#fff2d0'],
      mist: ['#e4f0f6', 0.4],
      tone: { dark: '#e8eefa', light: '#fffdf4', punch: 1.07, rich: 1.12 },
    },
  },
  soil: {
    turf: (w, wind) =>
      blend(
        w,
        mix(vec3(0.075, 0.058, 0.06), vec3(0.17, 0.115, 0.1), wind),
        mix(vec3(0.055, 0.045, 0.055), vec3(0.12, 0.085, 0.09), wind),
        mix(vec3(0.05, 0.042, 0.055), vec3(0.11, 0.08, 0.09), wind),
        mix(vec3(0.055, 0.16, 0.025), vec3(0.22, 0.42, 0.075), wind),
      ),
    bare: (w) => blend(w, vec3(0.2, 0.125, 0.105), vec3(0.13, 0.09, 0.095), vec3(0.12, 0.085, 0.095), vec3(0.2, 0.15, 0.1)),
    deep: (w) => blend(w, vec3(0.75, 0.15, 0.015), vec3(0.8, 0.16, 0.018), vec3(0.8, 0.16, 0.018), vec3(0.02, 0.08, 0.12)),
    vapour: (w) => blend(w, vec3(1, 0.45, 0.2), vec3(1, 0.4, 0.18), vec3(1, 0.4, 0.18), vec3(0.8, 0.92, 1)),
  },
  growth: {
    // what is left of the sedge, with sparks at its tips; and then a meadow by the water
    long: (w, clump, seat, off) =>
      blend(w, clump.mul(0.3).mul(off), clump.mul(0.2).mul(off), clump.mul(0.2).mul(off), clump.mul(0.36).add(0.16)).mul(
        smoothstep(0.82, 0.98, seat).mul(0.8).add(0.7),
      ),
    root: (w) => blend(w, vec3(0.03, 0.022, 0.025), vec3(0.025, 0.018, 0.022), vec3(0.025, 0.018, 0.022), vec3(0.02, 0.075, 0.012)),
    tip: (w, dry) =>
      blend(
        w,
        mix(vec3(0.24, 0.16, 0.14), vec3(0.95, 0.3, 0.07), smoothstep(0.52, 0.7, dry)),
        mix(vec3(0.17, 0.11, 0.11), vec3(1.05, 0.28, 0.06), smoothstep(0.5, 0.68, dry)),
        mix(vec3(0.17, 0.11, 0.11), vec3(1.05, 0.28, 0.06), smoothstep(0.5, 0.68, dry)),
        mix(vec3(0.24, 0.55, 0.09), vec3(0.58, 0.74, 0.2), dry),
      ),
    ears: (w) => w.first.mul(0),
    open: (w, patch, seat) => w.last.mul(patch.mul(0.9).add(smoothstep(0.55, 0.7, seat).mul(0.5))),
    high: (w) => w.first.mul(0),
    petal: (_w, kind) => mix(vec3(1, 0.98, 0.94), vec3(1, 0.72, 0.8), smoothstep(0.72, 0.74, kind)) as N,
    heart: () => vec3(1, 0.76, 0.12),
  },
});
