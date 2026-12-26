import type { Look } from '../../render/look';

/** An old guard: he looks from under his brows, and it is the ears that say what he really thinks. */
export const face: Look['face'] = {
  cub: {
    eye: {
      at: [0.292, 0.478, 0.096],
      aside: 33,
      bulge: 0.047,
      size: [0.068, 0.05],
      slant: 10,
      lid: [0.07, 0.085, 0.12],
      twin: [0.34, 0.14, 0.06],
    },
    muscles: [
      {
        name: 'brow',
        on: 'head',
        at: [0.29, 0.55, 0.08],
        reach: [0.1, 0.045, 0.08],
        does: { tilt: [0.01, -0.012, -0.006, -20], wide: [0, 0.022, 0] },
      },
      {
        name: 'cheek',
        on: 'head',
        at: [0.27, 0.395, 0.1],
        reach: [0.11, 0.07, 0.09],
        does: { smile: [0, 0.016, 0.01], snarl: [0, 0.01, 0.012] },
      },
    ],
  },
  body: {
    eye: {
      at: [0.226, 2.106, 0.0905],
      aside: 45,
      bulge: 0.034,
      size: [0.056, 0.032],
      slant: 20,
      lid: [0.045, 0.055, 0.09],
      holy: [0.1, 0.14, 0.42],
      twin: [0.3, 0.12, 0.05],
    },
    muscles: [
      {
        name: 'brow',
        on: 'head',
        at: [0.23, 2.158, 0.08],
        reach: [0.09, 0.05, 0.07],
        does: { tilt: [0.012, -0.013, -0.008, -9], wide: [0, 0.018, 0] },
      },
      { name: 'lip', on: 'head', at: [0.37, 2.015, 0.045], reach: [0.12, 0.045, 0.05], does: { snarl: [0.002, 0.021, 0.007] } },
      {
        name: 'corner',
        on: 'head',
        at: [0.22, 1.985, 0.09],
        reach: [0.09, 0.06, 0.06],
        does: { snarl: [-0.01, 0.015, 0.008], smile: [-0.012, 0.02, 0.01] },
      },
      {
        name: 'ear',
        on: 'crest',
        at: [0.02, 2.28, 0.12],
        reach: [0.26, 0.6, 0.26],
        above: 2.21,
        does: { ears: [0, 0.006, 0, -26, 0, -32] },
      },
    ],
  },
  nano: { eye: { at: [0.246, 2.106, 0.09], aside: 42, size: [0.06, 0.02], slant: 20, lid: [0.02, 0.03, 0.07] } },
  temper: {
    calm: { up: 0.24, tilt: 0.3, ears: 0.35 },
    keen: { up: 0.2, low: 0.12, tilt: 0.55, ears: 1 },
    strike: { up: 0.1, low: 0.14, tilt: 1, snarl: 1, ears: -0.7, gape: 8 },
    rage: { up: 0.06, low: 0.16, tilt: 1, snarl: 1, ears: -1, wide: 0.3, gape: 15 },
    // he does not beg, he bristles
    dread: { tilt: -0.2, wide: 0.8, ears: -1, snarl: 0.8, gape: 10 },
    weary: { up: 0.4, low: 0.1, tilt: -0.3, ears: -0.7, gape: 12 },
    glad: { up: 0.36, low: 0.4, smile: 0.9, ears: 0.9, gape: 12 },
    proud: { up: 0.4, low: 0.16, tilt: 0.2, smile: 0.4, ears: 0.8 },
    awe: { wide: 0.7, tilt: -0.2, ears: 1, gape: 4 },
  },
};
