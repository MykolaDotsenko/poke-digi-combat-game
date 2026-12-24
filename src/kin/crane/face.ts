import type { Look } from '../../render/look';

/** A bird has no lips. The crane keeps his feelings in his lids and in the feathers of his crown. */
export const face: Look['face'] = {
  cub: {
    eye: { at: [0.232, 0.735, 0.115], aside: 52, bulge: 0.043, size: [0.052, 0.072], lid: [0.66, 0.66, 0.78], twin: [0.5, 0.42, 0.66] },
    muscles: [{ name: 'cheek', on: 'head', at: [0.16, 0.62, 0.13], reach: [0.14, 0.1, 0.1], does: { smile: [0, 0.012, 0.012] } }],
  },
  body: {
    eye: {
      at: [0.218, 2.659, 0.116],
      aside: 78,
      bulge: 0.048,
      size: [0.066, 0.061],
      lid: [0.62, 0.68, 0.8],
      holy: [0.9, 0.84, 0.84],
      twin: [0.45, 0.4, 0.62],
    },
    muscles: [
      {
        name: 'brow',
        on: 'head',
        at: [0.2, 2.74, 0.09],
        reach: [0.13, 0.06, 0.08],
        does: { tilt: [0.016, -0.014, 0.004], wide: [0, 0.018, 0] },
      },
      {
        name: 'plume',
        on: 'crest',
        at: [0.02, 2.72, 0.02],
        reach: [0.7, 0.6, 0.3],
        above: 2.66,
        does: { ears: [0, 0, 0, 5, 0, -20], wide: [0, 0, 0, 8, 0, -14] },
      },
    ],
  },
  nano: {
    eye: { at: [0.23, 2.659, 0.112], aside: 65, size: [0.08, 0.026], lid: [0.03, 0.05, 0.12] },
    muscles: [
      {
        name: 'plume',
        on: 'crest',
        at: [0.02, 2.74, 0.02],
        reach: [0.7, 0.6, 0.3],
        above: 2.68,
        does: { ears: [0, 0, 0, 5, 0, -18], wide: [0, 0, 0, 8, 0, -12] },
      },
    ],
  },
  // Restraint itself: half-closed eyes, a crown that lies flat, and only pain gets through.
  temper: {
    calm: { up: 0.34, tilt: 0.06, ears: 0 },
    keen: { up: 0.3, low: 0.06, tilt: 0.42, ears: -0.25 },
    strike: { up: 0.3, low: 0.12, tilt: 0.8, ears: -0.7 },
    rage: { up: 0.24, low: 0.18, tilt: 1, ears: -1, wide: 0.1, gape: 3 },
    glad: { up: 0.44, low: 0.6, smile: 0.9, ears: -0.2, gape: 0 },
    proud: { up: 0.55, low: 0.1, tilt: 0.1, smile: 0.2, ears: -0.4 },
    weary: { up: 0.56, low: 0.06, tilt: -0.3, ears: 0.6, gape: 5 },
    dread: { tilt: -0.6, wide: 1, ears: -1, gape: 9 },
  },
};
