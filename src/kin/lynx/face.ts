import type { Look } from '../../render/look';

/** A cat speaks with her ears first, then with her lip. */
export const face: Look['face'] = {
  cub: {
    eye: { at: [0.369, 0.717, 0.141], aside: 48, bulge: 0.04, size: [0.068, 0.1], lid: [0.29, 0.13, 0.84] },
    muscles: [
      {
        name: 'brow',
        on: 'head',
        at: [0.37, 0.82, 0.14],
        reach: [0.12, 0.06, 0.1],
        does: { tilt: [0.012, -0.012, -0.016, -17], wide: [0, 0.03, 0] },
      },
      {
        name: 'cheek',
        on: 'head',
        at: [0.42, 0.61, 0.07],
        reach: [0.12, 0.08, 0.09],
        does: { snarl: [0.004, 0.018, 0.004], smile: [0, 0.014, 0.014] },
      },
    ],
  },
  body: {
    eye: { at: [0.401, 2.266, 0.079], aside: 36, size: [0.052, 0.036], slant: 14, lid: [0.16, 0.06, 0.42] },
    muscles: [
      {
        name: 'brow',
        on: 'head',
        at: [0.42, 2.33, 0.05],
        reach: [0.1, 0.07, 0.075],
        does: { tilt: [0.01, -0.016, -0.008], wide: [0, 0.018, 0] },
      },
      { name: 'lip', on: 'head', at: [0.46, 2.165, 0.05], reach: [0.09, 0.05, 0.06], does: { snarl: [0.004, 0.022, 0.006] } },
      {
        name: 'corner',
        on: 'head',
        at: [0.37, 2.13, 0.1],
        reach: [0.08, 0.06, 0.06],
        does: { snarl: [-0.012, 0.016, 0.008], smile: [-0.014, 0.022, 0.012] },
      },
      {
        name: 'ear',
        on: 'crest',
        at: [0.18, 2.44, 0.15],
        reach: [0.3, 0.75, 0.32],
        above: 2.43,
        does: { ears: [0, 0.01, 0, -34, 0, -34] },
      },
    ],
  },
  nano: {
    eye: { at: [0.246, 2.483, 0.078], aside: 35, size: [0.05, 0.034], slant: 12, lid: [0.13, 0.08, 0.3] },
    muscles: [
      {
        name: 'brow',
        on: 'head',
        at: [0.27, 2.55, 0.05],
        reach: [0.1, 0.06, 0.075],
        does: { tilt: [0.008, -0.013, -0.006], wide: [0, 0.014, 0] },
      },
      { name: 'lip', on: 'head', at: [0.32, 2.385, 0.05], reach: [0.08, 0.045, 0.06], does: { snarl: [0.004, 0.018, 0.005] } },
      {
        name: 'corner',
        on: 'head',
        at: [0.24, 2.36, 0.09],
        reach: [0.07, 0.05, 0.05],
        does: { snarl: [-0.01, 0.012, 0.006], smile: [-0.012, 0.018, 0.01] },
      },
      {
        name: 'ear',
        on: 'crest',
        at: [0.06, 2.63, 0.14],
        reach: [0.3, 0.75, 0.32],
        above: 2.62,
        does: { ears: [0, 0.01, 0, -30, 0, -32] },
      },
    ],
  },
  // Quick to anger and quick to forgive; she never pleads, not even in the air.
  temper: {
    rage: { up: 0.1, low: 0.2, tilt: 1, snarl: 1, ears: -1, wide: 0.35, gape: 10 },
    pain: { up: 0.62, low: 0.56, tilt: 0.75, snarl: 1, ears: -1, gape: 14 },
    calm: { up: 0.16, tilt: 0.25, ears: 0.15 },
    dread: { tilt: -0.35, wide: 0.9, ears: -1, snarl: 0.6, gape: 12 },
    weary: { up: 0.34, tilt: 0.3, snarl: 0.3, ears: -0.6, gape: 7 },
    proud: { up: 0.46, low: 0.22, smile: 0.5, tilt: 0.2, ears: 0.5 },
  },
};
