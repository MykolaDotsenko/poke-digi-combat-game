import type { Muscle } from '../../render/face/muscles';

/**
 * Corners of a mouth without a beard over it. The skin there hangs on the skull as well as on the jaw, so each of them gets a muscle.
 * `at` = the right corner on the resting body, metres.
 */
export const corners = (at: readonly [number, number, number]): Muscle[] =>
  (['head', 'jaw'] as const).map((on) => ({
    name: on === 'head' ? 'cornerUp' : 'corner',
    on,
    at: [at[0], at[1], at[2]],
    reach: [0.09, 0.034, 0.036],
    does: {
      smile: [-0.004, 0.012, 0.007],
      snarl: [-0.002, -0.005, 0.009],
      tilt: [0, -0.003, 0],
      // a small mouth has less to gather
      round: [at[2] * 0.2, 0, at[2] * -0.31],
    },
  }));
