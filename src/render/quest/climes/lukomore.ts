import { mix, smoothstep, vec3 } from 'three/tsl';
import { Climate, blend } from '../climate';

/**
 * The shore the sea has gone from: a honey-coloured afternoon over wet sand, a rose evening on an island nobody has drawn on a map, a storm
 * on the back of the Fish. Then either a clear morning with the sea in its place, or a blue hour in which somebody large sleeps soundly.
 */
type N = any;
export const strandAir: Climate = new Climate({
  turns: [
    [139, 163],
    [284, 308],
  ],
  heart: 482,
  rest: 210,
  airs: {
    first: {
      sun: ['#fff0cc', 4.4],
      sky: ['#90c8ec', 0.95],
      ground: '#b08a5c',
      rift: ['#ffe8b0', 3.4],
      kick: ['#a4e4f0', 3],
      fog: '#c0a884',
      shine: 2.4,
      wet: 0.3,
      warm: '#ffd890',
      glare: [-17, 13, 0.16, '#fff0c4'],
      mist: ['#ecd8b4', 0.08],
      tone: { dark: '#dcecf0', light: '#fffaf0', punch: 1.12, rich: 1.12 },
    },
    second: {
      sun: ['#ffcfa4', 3.9],
      sky: ['#b8a4e4', 1.15],
      ground: '#5a5480',
      rift: ['#ffbe8c', 4],
      kick: ['#ff9c94', 3.5],
      fog: '#a88cb4',
      shine: 2.5,
      wet: 0.22,
      warm: '#ffb878',
      glare: [19, 8, 0.36, '#ffd8a8'],
      mist: ['#e4b4cc', 0.16],
      tone: { dark: '#e2dcf6', light: '#fff4ea', punch: 1.13, rich: 1.16 },
    },
    third: {
      sun: ['#d4e8dc', 3],
      sky: ['#5c8a9c', 1.35],
      ground: '#1c3a48',
      rift: ['#e0f4c0', 4.4],
      kick: ['#5cc0c8', 3.8],
      fog: '#38545f',
      shine: 2.7,
      wet: 0.6,
      warm: '#ffc070',
      glare: [9, 6.6, 0.42, '#e8f4c8'],
      mist: ['#7ca4a8', 0.32],
      tone: { dark: '#d8ecf2', light: '#fbfff2', punch: 1.15, rich: 1.08 },
    },
    last: {
      sun: ['#fff0d0', 4.5],
      sky: ['#b0dcff', 1.1],
      ground: '#4a90a0',
      rift: ['#ffe4b0', 3.8],
      kick: ['#ffd0a0', 3.4],
      fog: '#a8d0dc',
      shine: 2.6,
      wet: 0.3,
      warm: '#ffd890',
      glare: [19, 8, 0.4, '#fff0cc'],
      mist: ['#e8f6fa', 0.14],
      tone: { dark: '#def0fa', light: '#fffbf0', punch: 1.12, rich: 1.14 },
    },
  },
  // the hour before the lamps are lit
  other: {
    sun: ['#c4ccff', 3.2],
    sky: ['#7a84d8', 1.35],
    ground: '#2c3a70',
    rift: ['#ffc890', 3.6],
    kick: ['#9aa4ff', 3.4],
    fog: '#5a68a8',
    shine: 2.5,
    wet: 0.3,
    warm: '#ffc070',
    glare: [19, 8, 0.36, '#ffd8b8'],
    mist: ['#98a4dc', 0.24],
    tone: { dark: '#dfe0fc', light: '#fff8f4', punch: 1.13, rich: 1.12 },
  },
  soil: {
    turf: (w, wind) =>
      blend(
        w,
        mix(vec3(0.42, 0.3, 0.17), vec3(0.62, 0.47, 0.28), wind),
        mix(vec3(0.08, 0.16, 0.08), vec3(0.28, 0.36, 0.16), wind),
        mix(vec3(0.02, 0.055, 0.075), vec3(0.05, 0.12, 0.13), wind),
        mix(
          mix(vec3(0.07, 0.17, 0.07), vec3(0.26, 0.42, 0.15), wind),
          mix(vec3(0.035, 0.08, 0.1), vec3(0.1, 0.19, 0.22), wind),
          strandAir.turn,
        ),
      ),
    // wet sand; then warm stone; then a hide as old as the world
    bare: (w) =>
      blend(
        w,
        vec3(0.4, 0.27, 0.15),
        vec3(0.42, 0.28, 0.19),
        vec3(0.055, 0.12, 0.15),
        mix(vec3(0.38, 0.29, 0.19), vec3(0.17, 0.18, 0.25), strandAir.turn),
      ),
    deep: (w) => blend(w, vec3(0.03, 0.16, 0.19), vec3(0.03, 0.11, 0.18), vec3(0.01, 0.05, 0.075), vec3(0.02, 0.14, 0.2)),
    vapour: (w) => blend(w, vec3(0.5, 0.8, 0.8), vec3(0.8, 0.6, 0.76), vec3(0.3, 0.52, 0.56), vec3(0.8, 0.94, 1)),
  },
  growth: {
    long: (w, clump, seat, off) =>
      blend(
        w,
        // out of the sand only a few long blades look, far from the way
        clump
          .mul(0.5)
          .mul(off)
          .mul(smoothstep(0.55, 0.7, seat)),
        clump.mul(0.36).add(0.1),
        clump.mul(0.18).mul(off.mul(0.7).add(0.3)),
        clump.mul(0.34).add(0.1),
      ).mul(smoothstep(0.82, 0.98, seat).mul(0.7).add(0.7)),
    root: (w) => blend(w, vec3(0.09, 0.07, 0.035), vec3(0.03, 0.07, 0.03), vec3(0.008, 0.03, 0.035), vec3(0.025, 0.075, 0.03)),
    tip: (w, dry) =>
      blend(
        w,
        mix(vec3(0.42, 0.46, 0.2), vec3(0.95, 0.8, 0.46), dry),
        mix(vec3(0.3, 0.46, 0.18), vec3(0.95, 0.7, 0.44), dry),
        mix(vec3(0.07, 0.2, 0.2), vec3(0.3, 0.6, 0.52), smoothstep(0.55, 0.85, dry)),
        mix(mix(vec3(0.26, 0.5, 0.16), vec3(0.8, 0.8, 0.36), dry), mix(vec3(0.12, 0.24, 0.3), vec3(0.42, 0.56, 0.74), dry), strandAir.turn),
      ),
    ears: (w) => w.first.mul(0),
    open: (w, patch, seat) =>
      patch
        .mul(w.first.add(w.third).add(w.last).oneMinus().mul(0.75).add(w.last.mul(0.8)))
        .add(smoothstep(0.55, 0.7, seat).mul(w.last).mul(0.35)),
    high: (w) => w.first.mul(0),
    petal: (_w, kind) =>
      mix(mix(vec3(1, 0.98, 0.94), vec3(1, 0.6, 0.7), smoothstep(0.45, 0.47, kind)), vec3(0.6, 0.72, 1), smoothstep(0.75, 0.77, kind)) as N,
    heart: () => vec3(1, 0.74, 0.16) as N,
  },
});
