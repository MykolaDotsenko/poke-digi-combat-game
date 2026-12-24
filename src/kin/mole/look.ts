import type { Look } from '../../render/look';

/** He is no fighter, so there is only what a sculpt needs: his hide, a jaw, and eyes that are not there. */
export const mole = {
  ink: 0.004,
  twin: 0,
  coat: 'clay',
  face: { cub: { eye: { at: [0, -9, 0], aside: 0, size: [0.01, 0.01], lid: [0.4, 0.4, 0.4] } } },
  echo: { dark: [0.1, 0.08, 0.1], pale: [0.7, 0.6, 0.5], glow: [1, 0.7, 0.3], rim: 1 },
  jewel: { low: [0.8, 0.3, 0.05], high: [1, 0.75, 0.3] },
} as unknown as Look;
