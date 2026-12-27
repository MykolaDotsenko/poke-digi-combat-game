import type { Look } from '../../render/look';

/** Everything she hears is written on it at once: eyes wide, ears up, and the cheeks that cannot keep a secret. */
export const face: Look['face'] = {
  cub: {
    eye: {
      at: [0.262, 0.505, 0.086],
      aside: 36,
      bulge: 0.05,
      size: [0.074, 0.062],
      slant: 6,
      lid: [0.05, 0.05, 0.07],
      twin: [0.34, 0.14, 0.06],
    },
    muscles: [
      {
        name: 'brow',
        on: 'head',
        at: [0.258, 0.575, 0.075],
        reach: [0.09, 0.04, 0.07],
        does: { tilt: [0.008, -0.011, -0.005, -16], wide: [0, 0.018, 0] },
      },
      {
        name: 'cheek',
        on: 'head',
        at: [0.25, 0.42, 0.09],
        reach: [0.1, 0.06, 0.08],
        does: { smile: [0, 0.015, 0.012], snarl: [0, 0.01, 0.01] },
      },
    ],
  },
  body: {
    eye: {
      at: [0.27, 1.7909, 0.1052],
      aside: 38,
      bulge: 0.0448,
      size: [0.0694, 0.0515],
      slant: 13,
      lid: [0.045, 0.045, 0.065],
      holy: [0.42, 0.24, 0.04],
      twin: [0.3, 0.12, 0.05],
    },
    muscles: [
      {
        name: 'brow',
        on: 'head',
        at: [0.2632, 1.8558, 0.0896],
        reach: [0.0896, 0.0448, 0.0728],
        does: { tilt: [0.01, -0.012, -0.006, -10], wide: [0, 0.018, 0] },
      },
      { name: 'lip', on: 'head', at: [0.3864, 1.7147, 0.0448], reach: [0.0896, 0.0392, 0.056], does: { snarl: [0.002, 0.016, 0.006] } },
      {
        name: 'corner',
        on: 'head',
        at: [0.2856, 1.6789, 0.0952],
        reach: [0.1008, 0.0672, 0.0672],
        does: { snarl: [-0.008, 0.012, 0.008], smile: [-0.008, 0.02, 0.014] },
      },
      {
        name: 'ear',
        on: 'crest',
        at: [-0.028, 2.0149, 0.112],
        reach: [0.2688, 0.56, 0.2688],
        above: 1.936,
        does: { ears: [0, 0.006, 0, -24, 0, -26] },
      },
    ],
  },
  nano: { eye: { at: [0.2879, 1.7909, 0.103], aside: 38, size: [0.0739, 0.0291], slant: 14, lid: [0.02, 0.02, 0.05] } },
  temper: {
    calm: { up: 0.1, tilt: 0, smile: 0.25, ears: 0.6 },
    keen: { up: 0, wide: 0.35, tilt: 0.3, ears: 1 },
    strike: { up: 0.08, low: 0.12, tilt: 1, snarl: 0.8, ears: -0.6, gape: 12 },
    rage: { up: 0.06, low: 0.14, tilt: 1, snarl: 1, ears: -1, wide: 0.4, gape: 20 },
    dread: { tilt: -0.7, wide: 1, ears: -1, gape: 9 },
    weary: { up: 0.42, low: 0.08, tilt: -0.4, ears: -0.6, gape: 10 },
    glad: { up: 0.24, low: 0.4, smile: 1, ears: 1, gape: 15 },
    proud: { up: 0.34, low: 0.14, tilt: 0.1, smile: 0.7, ears: 0.8 },
    awe: { wide: 1, tilt: -0.4, ears: 1, gape: 8 },
  },
};
