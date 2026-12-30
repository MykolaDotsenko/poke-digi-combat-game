import { corners } from './mouth';
import type { Look } from '../../render/look';

/** A human face: heavy silver brows, blue eyes, and lids that close like a sleeper's of a thousand years. */
export const face: Look['face'] = {
  cub: {
    eye: { at: [0.186, 0.587, 0.064], aside: 24, bulge: 0.03, size: [0.04, 0.037], lid: [0.8, 0.4, 0.17] },
    muscles: [],
  },
  body: {
    eye: { at: [0.1709, 2.2919, 0.0616], aside: 23, size: [0.0445, 0.0385], lid: [1.25, 0.6, 0.38] },
    muscles: [
      {
        name: 'brow',
        on: 'head',
        at: [0.186, 2.351, 0.056],
        reach: [0.075, 0.038, 0.075],
        does: { tilt: [0.004, -0.008, -0.004, -14], wide: [0, 0.014, 0] },
      },
      ...corners([0.1852, 2.2034, 0.0353]),
    ],
  },
  nano: {
    eye: { at: [0.1709, 2.2919, 0.0616], aside: 23, size: [0.0445, 0.0385], lid: [1.25, 0.6, 0.38] },
    muscles: corners([0.1852, 2.2034, 0.0353]),
  },
  temper: {
    calm: { up: 0.3, tilt: 0.3 },
    keen: { up: 0.26, low: 0.12, tilt: 0.6 },
    strike: { up: 0.24, low: 0.18, tilt: 1 },
    awe: { wide: 0.9, tilt: -0.2, gape: 6 },
    glad: { up: 0.42, low: 0.5, smile: 1, gape: 9 },
    proud: { up: 0.4, low: 0.2, tilt: 0.2, smile: 0.7 },
  },
};
