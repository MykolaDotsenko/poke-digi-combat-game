import type { Look } from '../../render/look';

/** Small eyes in a big face, and nothing hidden in them. When he frowns, it is mostly because he is counting. */
export const face: Look['face'] = {
  cub: {
    eye: {
      at: [0.3, 0.49, 0.106],
      aside: 33,
      bulge: 0.05,
      size: [0.072, 0.06],
      slant: 2,
      lid: [0.27, 0.1, 0.035],
      twin: [0.34, 0.14, 0.06],
    },
    muscles: [
      {
        name: 'brow',
        on: 'head',
        at: [0.29, 0.575, 0.09],
        reach: [0.1, 0.045, 0.08],
        does: { tilt: [0.009, -0.012, -0.005, -16], wide: [0, 0.02, 0] },
      },
      {
        name: 'cheek',
        on: 'head',
        at: [0.28, 0.4, 0.11],
        reach: [0.11, 0.07, 0.09],
        does: { smile: [0, 0.018, 0.012], snarl: [0, 0.01, 0.012] },
      },
    ],
  },
  body: {
    eye: {
      at: [0.3388, 2.2528, 0.1377],
      aside: 37,
      bulge: 0.0427,
      size: [0.0641, 0.0475],
      slant: 6,
      lid: [0.27, 0.1, 0.035],
      holy: [0.6, 0.35, 0.17],
      twin: [0.3, 0.12, 0.05],
    },
    muscles: [
      {
        name: 'brow',
        on: 'head',
        at: [0.3329, 2.33, 0.1187],
        reach: [0.1068, 0.0534, 0.089],
        does: { tilt: [0.01, -0.014, -0.006, -10], wide: [0, 0.018, 0] },
      },
      { name: 'lip', on: 'head', at: [0.4932, 2.1103, 0.0593], reach: [0.1425, 0.0534, 0.0712], does: { snarl: [0.002, 0.02, 0.008] } },
      {
        name: 'corner',
        on: 'head',
        at: [0.3269, 2.0629, 0.1246],
        reach: [0.1187, 0.0712, 0.0831],
        does: { snarl: [-0.01, 0.014, 0.01], smile: [-0.01, 0.022, 0.014] },
      },
      {
        name: 'ear',
        on: 'crest',
        at: [0.042, 2.4428, 0.2374],
        reach: [0.2374, 0.3562, 0.2374],
        above: 2.36,
        does: { ears: [0, 0.006, 0, -14, 0, -18] },
      },
    ],
  },
  nano: { eye: { at: [0.3507, 2.2528, 0.1377], aside: 36, size: [0.0665, 0.0285], slant: 12, lid: [0.12, 0.06, 0.025] } },
  temper: {
    calm: { up: 0.27, tilt: 0, ears: 0.3 },
    keen: { up: 0.24, low: 0.06, tilt: 0.35, ears: 0.8 },
    strike: { up: 0.24, low: 0.12, tilt: 0.9, snarl: 0.9, ears: -0.6, gape: 12 },
    rage: { up: 0.24, low: 0.14, tilt: 1, snarl: 1, ears: -1, wide: 0.2, gape: 20 },
    dread: { tilt: -0.6, wide: 0.9, ears: -0.8, gape: 8 },
    weary: { up: 0.5, low: 0.14, tilt: -0.4, ears: -0.6, gape: 10 },
    glad: { up: 0.3, low: 0.36, smile: 1, ears: 0.7, gape: 10 },
    proud: { up: 0.44, low: 0.14, tilt: 0.1, smile: 0.5, ears: 0.6 },
    awe: { wide: 0.7, tilt: -0.4, ears: 1, gape: 6 },
  },
};
