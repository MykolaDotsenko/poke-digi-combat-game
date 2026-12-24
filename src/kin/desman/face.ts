import type { Look } from '../../render/look';

/** Nearly blind and shy: great worried eyes under thick brows, and cheeks that puff up when she has had enough. */
export const face: Look['face'] = {
  cub: {
    eye: { at: [0.304, 0.47, 0.108], aside: 38, bulge: 0.044, size: [0.052, 0.063], lid: [0.42, 0.085, 0.025], twin: [0.2, 0.25, 0.4] },
    muscles: [
      {
        name: 'brow',
        on: 'head',
        at: [0.3, 0.548, 0.1],
        reach: [0.1, 0.045, 0.09],
        does: { tilt: [0.01, -0.01, -0.006, -22], wide: [0, 0.024, 0] },
      },
      {
        name: 'cheek',
        on: 'head',
        at: [0.27, 0.38, 0.11],
        reach: [0.12, 0.08, 0.1],
        does: { smile: [0, 0.018, 0.012], snarl: [0, 0.006, 0.022] },
      },
    ],
  },
  body: {
    eye: {
      at: [0.273, 1.776, 0.133],
      aside: 40,
      bulge: 0.063,
      size: [0.073, 0.089],
      lid: [0.42, 0.085, 0.025],
      holy: [0.95, 0.78, 0.84],
      twin: [0.2, 0.25, 0.4],
    },
    muscles: [
      {
        name: 'brow',
        on: 'head',
        at: [0.27, 1.88, 0.13],
        reach: [0.14, 0.065, 0.12],
        does: { tilt: [0.014, -0.024, -0.008, -25], wide: [0, 0.034, 0] },
      },
      {
        name: 'cheek',
        on: 'head',
        at: [0.23, 1.655, 0.13],
        reach: [0.16, 0.1, 0.12],
        does: { smile: [0, 0.026, 0.014], snarl: [0, 0.008, 0.03] },
      },
      { name: 'lip', on: 'nose1', at: [0.42, 1.655, 0.03], reach: [0.12, 0.05, 0.07], does: { snarl: [0, 0.02, 0.008] } },
    ],
  },
  nano: { eye: { at: [0.289, 1.765, 0.121], aside: 36, size: [0.062, 0.029], lid: [0.06, 0.03, 0.07] } },
  // She is sorry in advance for everything, until somebody is loud.
  temper: {
    calm: { up: 0.12, tilt: -0.35 },
    keen: { up: 0.3, low: 0.26, tilt: 0.1 }, // she squints: nothing is sharp from here
    strike: { up: 0.24, low: 0.2, tilt: 0.7, snarl: 0.6 },
    dread: { tilt: -1, wide: 1, gape: 16 },
    glad: { up: 0.42, low: 0.64, smile: 1, tilt: -0.3, gape: 8 },
    proud: { up: 0.2, low: 0.34, smile: 0.9, tilt: -0.25 },
  },
};
