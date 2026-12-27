import { mix, smoothstep, vec3 } from 'three/tsl';
import { Climate, blend } from '../climate';

/**
 * The crown of the Oak: a morning above the clouds, a garden of old gold, a top so high that stars come out by day. What follows depends on
 * the one who has walked here: a warm dusk full of stars, or a bright, cold, perfectly empty spring.
 */
type N = any;
export const vyriiAir: Climate = new Climate({
  turns: [
    [118, 140],
    [274, 298],
  ],
  heart: 462,
  rest: 200,
  airs: {
    first: {
      sun: ['#fff0cc', 4.1],
      sky: ['#a8d0ff', 1.05],
      ground: '#7a86a8',
      rift: ['#ffe2a0', 3.6],
      kick: ['#a8c8ff', 3.4],
      fog: '#8aa6cf',
      shine: 2.4,
      wet: 0.1,
      warm: '#ffcf80',
      glare: [-14, 12, 0.26, '#fff0c0'],
      mist: ['#e4eeff', 0.14],
      tone: { dark: '#dfe6f8', light: '#fffaf0', punch: 1.12, rich: 1.12 },
    },
    second: {
      sun: ['#ffe6b4', 4.2],
      sky: ['#b8cce8', 1.1],
      ground: '#8a6430',
      rift: ['#ffd070', 4],
      kick: ['#ffc888', 3.2],
      fog: '#b89c68',
      shine: 2.4,
      wet: 0.08,
      warm: '#ffc060',
      glare: [-12, 12, 0.28, '#ffe09a'],
      mist: ['#ffe0a0', 0.12],
      tone: { dark: '#eadcd0', light: '#fff8e4', punch: 1.13, rich: 1.16 },
    },
    third: {
      sun: ['#c4d4ff', 3.3],
      sky: ['#6a7ec8', 1.45],
      ground: '#262c54',
      rift: ['#9ab4ff', 4.2],
      kick: ['#7a8cff', 3.8],
      fog: '#2c3a6c',
      shine: 2.5,
      wet: 0.25,
      warm: '#ffb45a',
      glare: [14, 13, 0.4, '#c8d8ff'],
      mist: ['#6a80c8', 0.4],
      tone: { dark: '#dadffa', light: '#f8faff', punch: 1.14, rich: 1.08 },
    },
    last: {
      sun: ['#ffd6a0', 3.6],
      sky: ['#a894d8', 1.25],
      ground: '#6a4a5c',
      rift: ['#ffcf80', 4],
      kick: ['#ffb070', 3.8],
      fog: '#6c5a94',
      shine: 2.4,
      wet: 0.1,
      warm: '#ffc070',
      glare: [12, 12, 0.4, '#ffe0a8'],
      mist: ['#d0a0b8', 0.16],
      tone: { dark: '#e4dcf4', light: '#fff6e8', punch: 1.13, rich: 1.16 },
    },
  },
  // nobody stands in the way of the light any more, and nobody looks at it either
  other: {
    sun: ['#f4fbff', 4.4],
    sky: ['#a4d8ff', 1.2],
    ground: '#7a9a7a',
    rift: ['#e4fff0', 3.4],
    kick: ['#b0dcff', 3.4],
    fog: '#84b4d4',
    shine: 2.3,
    wet: 0.12,
    warm: '#fff0b0',
    glare: [-14, 13, 0.26, '#f4ffff'],
    mist: ['#dcf4ff', 0.12],
    tone: { dark: '#dcecf4', light: '#fbffff', punch: 1.12, rich: 1.08 },
  },
  soil: {
    turf: (w, wind) =>
      blend(
        w,
        mix(vec3(0.07, 0.12, 0.05), vec3(0.24, 0.33, 0.12), wind),
        mix(vec3(0.12, 0.13, 0.03), vec3(0.44, 0.4, 0.1), wind),
        mix(vec3(0.03, 0.05, 0.1), vec3(0.11, 0.16, 0.28), wind),
        mix(
          mix(vec3(0.09, 0.08, 0.05), vec3(0.3, 0.22, 0.11), wind),
          mix(vec3(0.035, 0.12, 0.03), vec3(0.16, 0.34, 0.08), wind),
          vyriiAir.turn,
        ),
      ),
    // underfoot is bark
    bare: (w) => blend(w, vec3(0.24, 0.15, 0.09), vec3(0.3, 0.17, 0.07), vec3(0.11, 0.1, 0.16), vec3(0.24, 0.15, 0.11)),
    // where the boughs end there are clouds, and light in them
    deep: (w) => blend(w, vec3(0.62, 0.74, 0.95), vec3(0.95, 0.68, 0.3), vec3(0.06, 0.09, 0.24), vec3(0.5, 0.3, 0.34)),
    vapour: (w) => blend(w, vec3(1, 1, 1), vec3(1, 0.88, 0.6), vec3(0.34, 0.44, 0.86), vec3(1, 0.78, 0.66)),
    litter: 0.5,
    crowns: 0.6,
  },
  growth: {
    long: (w, clump, seat, off) =>
      blend(
        w,
        clump.mul(0.34).add(0.08),
        clump.mul(0.5).add(0.1),
        clump.mul(0.3).mul(off.mul(0.7).add(0.3)),
        clump.mul(0.36).add(0.12),
      ).mul(smoothstep(0.82, 0.98, seat).mul(0.8).add(0.7)),
    root: (w) =>
      blend(
        w,
        vec3(0.03, 0.06, 0.02),
        vec3(0.08, 0.045, 0.008),
        vec3(0.012, 0.02, 0.05),
        mix(vec3(0.05, 0.045, 0.03), vec3(0.02, 0.07, 0.012), vyriiAir.turn),
      ),
    tip: (w, dry) =>
      blend(
        w,
        mix(vec3(0.3, 0.46, 0.14), vec3(0.82, 0.8, 0.36), dry),
        mix(vec3(0.62, 0.38, 0.06), vec3(1, 0.76, 0.26), dry),
        mix(vec3(0.16, 0.24, 0.42), vec3(0.5, 0.68, 1), smoothstep(0.55, 0.85, dry)),
        mix(mix(vec3(0.5, 0.34, 0.14), vec3(1, 0.72, 0.36), dry), mix(vec3(0.2, 0.46, 0.1), vec3(0.62, 0.84, 0.26), dry), vyriiAir.turn),
      ),
    ears: (w) => w.first.mul(0),
    open: (w, patch, seat) =>
      patch.mul(w.first.mul(0.4).add(w.first.add(w.third).add(w.last).oneMinus().mul(0.6)).add(w.last.mul(0.8))).add(
        smoothstep(0.55, 0.7, seat)
          .mul(w.last)
          .mul((vyriiAir.turn as N).mul(0.45).add(0.3)),
      ),
    high: (w) => w.first.mul(0),
    petal: (w, kind) =>
      mix(
        mix(vec3(1, 0.98, 0.9), vec3(1, 0.72, 0.24), smoothstep(0.5, 0.52, kind)),
        mix(
          mix(vec3(1, 0.86, 0.5), vec3(0.78, 0.66, 1), smoothstep(0.55, 0.57, kind)),
          mix(vec3(1, 1, 1), vec3(0.56, 0.76, 1), smoothstep(0.55, 0.57, kind)),
          vyriiAir.turn,
        ),
        w.last,
      ) as N,
    heart: () => vec3(1, 0.62, 0.12) as N,
    shine: (w) => w.third.mul(0.35).add(w.last.mul((vyriiAir.turn as N).oneMinus()).mul(0.3)),
  },
});
