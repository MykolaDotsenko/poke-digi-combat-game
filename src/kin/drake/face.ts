import type { Look } from '../../render/look';

/** A lizard has few muscles in the face and uses all of them at once: a wall of teeth, or a grin just as wide. */
export const face: Look['face'] = {
  cub: {
    eye: { at: [0.337, 0.745, 0.136], aside: 59, bulge: 0.035, size: [0.062, 0.079], lid: [0.03, 0.27, 0.27] },
    muscles: [
      {
        name: 'brow',
        on: 'head',
        at: [0.33, 0.835, 0.13],
        reach: [0.12, 0.05, 0.1],
        does: { tilt: [0.012, -0.01, -0.01, -15], wide: [0, 0.028, 0] },
      },
      {
        name: 'lip',
        on: 'head',
        at: [0.5, 0.62, 0.07],
        reach: [0.14, 0.07, 0.09],
        does: { snarl: [0, 0.02, 0.006], smile: [0, 0.006, 0.012] },
      },
      {
        name: 'corner',
        on: 'head',
        at: [0.3, 0.6, 0.14],
        reach: [0.12, 0.08, 0.08],
        does: { smile: [-0.012, 0.03, 0.014], snarl: [0, 0.012, 0.006] },
      },
    ],
  },
  body: {
    eye: { at: [0.569, 2.597, 0.111], aside: 53, size: [0.046, 0.034], slant: 4, lid: [0.02, 0.2, 0.2] },
    muscles: [
      {
        name: 'brow',
        on: 'head',
        at: [0.56, 2.66, 0.1],
        reach: [0.12, 0.06, 0.08],
        does: { tilt: [0.012, -0.018, -0.004], wide: [0, 0.02, 0.004] },
      },
      {
        name: 'lip',
        on: 'head',
        at: [0.68, 2.545, 0.08],
        reach: [0.14, 0.055, 0.08],
        does: { snarl: [0, 0.026, 0.006], smile: [0, 0.006, 0.006] },
      },
      {
        name: 'corner',
        on: 'head',
        at: [0.5, 2.54, 0.14],
        reach: [0.12, 0.065, 0.08],
        does: { snarl: [-0.006, 0.022, 0.008], smile: [-0.02, 0.032, 0.014] },
      },
    ],
  },
  nano: {
    eye: { at: [0.391, 2.755, 0.096], aside: 66, size: [0.044, 0.034], slant: 6, lid: [0.02, 0.2, 0.21] },
    muscles: [
      {
        name: 'brow',
        on: 'head',
        at: [0.39, 2.82, 0.09],
        reach: [0.11, 0.06, 0.08],
        does: { tilt: [0.01, -0.016, -0.004], wide: [0, 0.018, 0.004] },
      },
      {
        name: 'lip',
        on: 'head',
        at: [0.5, 2.695, 0.07],
        reach: [0.12, 0.05, 0.07],
        does: { snarl: [0, 0.022, 0.005], smile: [0, 0.006, 0.006] },
      },
      {
        name: 'corner',
        on: 'head',
        at: [0.35, 2.7, 0.11],
        reach: [0.1, 0.06, 0.07],
        does: { snarl: [-0.006, 0.018, 0.006], smile: [-0.018, 0.026, 0.012] },
      },
    ],
  },
  // Loud in everything; tired, he only gets angrier.
  temper: {
    calm: { up: 0.2, tilt: 0.05 },
    rage: { up: 0.16, low: 0.24, tilt: 1, snarl: 1, wide: 0.2, gape: 9 },
    weary: { up: 0.38, low: 0.14, tilt: 0.5, snarl: 0.5, gape: 8 },
    glad: { up: 0.4, low: 0.62, smile: 1, gape: 13 },
    proud: { up: 0.3, low: 0.26, tilt: 0.5, smile: 0.9, gape: 5 },
  },
};
