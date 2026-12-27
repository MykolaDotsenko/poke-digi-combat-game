import { mix, smoothstep, vec3 } from 'three/tsl';
import { Climate, blend } from '../climate';

/** Under the roots of the Oak: a blue bank where nobody waits, violet halls with amber far above, a river of silver, and at last light that has found its way down. */
type N = any;
export const navaAir = new Climate({
  turns: [
    [118, 140],
    [262, 288],
  ],
  heart: 451,
  rest: 200,
  airs: {
    first: {
      sun: ['#c4f2ff', 3.3],
      sky: ['#7fb8d8', 1.5],
      ground: '#1e3a4c',
      rift: ['#8affea', 4],
      kick: ['#7ab8ff', 3.6],
      fog: '#24566a',
      shine: 2.2,
      wet: 0.3,
      warm: '#ffc070',
      glare: [15, 13, 0.45, '#ffd9a0'],
      mist: ['#4a98a8', 0.42],
      tone: { dark: '#dcecf8', light: '#f4fdff', punch: 1.12, rich: 1.1 },
    },
    second: {
      sun: ['#e4d0ff', 3.2],
      sky: ['#8a78c8', 1.5],
      ground: '#3a2448',
      rift: ['#ffbe78', 3.8],
      kick: ['#9a8aff', 4],
      fog: '#3e2a58',
      shine: 2.2,
      wet: 0.18,
      warm: '#ffb860',
      glare: [15, 13, 0.55, '#ffcf90'],
      mist: ['#8a62a8', 0.4],
      tone: { dark: '#e6dcf8', light: '#fff6ee', punch: 1.12, rich: 1.1 },
    },
    third: {
      sun: ['#dce4ff', 3.3],
      sky: ['#8890c8', 1.5],
      ground: '#2a2c4c',
      rift: ['#c0d0ff', 4.2],
      kick: ['#8a9aff', 3.8],
      fog: '#363c62',
      shine: 2.5,
      wet: 0.35,
      warm: '#ffc478',
      glare: [15, 13, 0.4, '#ffe0b0'],
      mist: ['#7a84b8', 0.44],
      tone: { dark: '#e0e2fa', light: '#fbfaff', punch: 1.12, rich: 1.05 },
    },
    last: {
      sun: ['#ffe6b0', 3.7],
      sky: ['#c8d0b8', 0.85],
      ground: '#6a6438',
      rift: ['#fff0b8', 3.4],
      kick: ['#ffd890', 3.6],
      fog: '#a08c58',
      shine: 2.4,
      wet: 0.12,
      warm: '#ffd98a',
      glare: [15, 13, 0.3, '#fff0c0'],
      mist: ['#cdb878', 0.2],
      tone: { dark: '#e4e0d0', light: '#fffaea', punch: 1.14, rich: 1.14 },
    },
  },
  soil: {
    turf: (w, wind) =>
      blend(
        w,
        mix(vec3(0.026, 0.07, 0.085), vec3(0.075, 0.2, 0.2), wind),
        mix(vec3(0.085, 0.06, 0.135), vec3(0.23, 0.16, 0.3), wind),
        mix(vec3(0.06, 0.07, 0.125), vec3(0.18, 0.21, 0.32), wind),
        mix(vec3(0.03, 0.075, 0.022), vec3(0.13, 0.19, 0.045), wind),
      ),
    bare: (w) => blend(w, vec3(0.045, 0.09, 0.115), vec3(0.1, 0.07, 0.13), vec3(0.1, 0.1, 0.14), vec3(0.22, 0.16, 0.09)),
    // souls that have not risen yet lie at the bottom of the hollows and shine
    deep: (w) => blend(w, vec3(0.03, 0.34, 0.42), vec3(0.17, 0.1, 0.42), vec3(0.09, 0.14, 0.34), vec3(0.5, 0.34, 0.1)),
    vapour: (w) => blend(w, vec3(0.3, 0.82, 0.92), vec3(0.52, 0.4, 0.95), vec3(0.42, 0.5, 0.9), vec3(1, 0.85, 0.5)),
    litter: 0.18,
    crowns: 0.7,
  },
  growth: {
    long: (w, clump, seat, off) =>
      blend(
        w,
        clump.mul(0.5).mul(off.mul(0.6).add(0.4)),
        clump.mul(0.42).mul(off.mul(0.7).add(0.3)),
        clump.mul(0.5).mul(off.mul(0.6).add(0.4)),
        clump.mul(0.36).add(0.14),
      ).mul(smoothstep(0.82, 0.98, seat).mul(0.8).add(0.7)),
    root: (w) => blend(w, vec3(0.01, 0.03, 0.04), vec3(0.025, 0.016, 0.04), vec3(0.016, 0.02, 0.04), vec3(0.03, 0.07, 0.012)),
    // grass that has never seen the sun has light of its own at the tips
    tip: (w, dry) =>
      blend(
        w,
        mix(vec3(0.07, 0.3, 0.3), vec3(0.3, 0.95, 0.88), smoothstep(0.5, 0.8, dry)),
        mix(vec3(0.17, 0.1, 0.26), vec3(0.7, 0.48, 1), smoothstep(0.55, 0.8, dry)),
        mix(vec3(0.15, 0.18, 0.3), vec3(0.6, 0.72, 1), smoothstep(0.55, 0.8, dry)),
        mix(vec3(0.2, 0.36, 0.08), vec3(0.72, 0.6, 0.2), dry),
      ),
    ears: (w) => w.first.mul(0),
    open: (w, patch, seat) => patch.mul(w.last.mul(0.7).add(0.16)).add(smoothstep(0.55, 0.7, seat).mul(w.last).mul(0.5)),
    high: (w) => w.first.mul(0),
    petal: (w, kind) =>
      mix(
        mix(vec3(0.6, 0.9, 1), vec3(0.78, 0.66, 1), smoothstep(0.5, 0.52, kind)),
        mix(vec3(1, 0.97, 0.88), vec3(1, 0.78, 0.3), smoothstep(0.6, 0.62, kind)),
        w.last,
      ) as N,
    heart: (w) => mix(vec3(0.9, 1, 1), vec3(1, 0.6, 0.12), w.last) as N,
    shine: (w) => w.last.oneMinus().mul(0.55),
  },
});
