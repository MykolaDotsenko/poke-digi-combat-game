import type { Look } from '../../render/look';

/** He is drawn by src/render/hydra; here is only what is asked of everybody. */
export const wyrm = {
  ink: 0.004,
  twin: 0,
  coat: 'clay',
  face: { cub: { eye: { at: [0, -9, 0], aside: 0, size: [0.01, 0.01], lid: [0.4, 0.4, 0.4] } } },
  echo: { dark: [0.06, 0.08, 0.12], pale: [0.6, 0.75, 0.8], glow: [0.7, 0.9, 1], rim: 1 },
  jewel: { low: [0.2, 0.4, 0.6], high: [0.8, 0.95, 1] },
} as unknown as Look;
