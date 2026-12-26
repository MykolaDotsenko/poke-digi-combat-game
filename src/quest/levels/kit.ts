import type { Plank, Shape, Spot } from '../types';

/** Words in which a level is written: metres here, thousandths in the game. */

export const mm = (m: number) => Math.round(m * 1000);
export const plank = (x: number, y: number, w: number, shape: Shape, more: Partial<Plank> = {}): Plank => ({
  x: mm(x),
  y: mm(y),
  w: mm(w),
  shape,
  dx: 0,
  dy: 0,
  span: 1,
  ...more,
});
export const lift = (x: number, y: number, dx: number, dy: number, span: number, sign?: string): Plank =>
  plank(x, y, 2.6, 'lift', { dx: mm(dx), dy: mm(dy), span, ...(sign && { sign }) });
export const at = (x: number, y: number): Spot => ({ x: mm(x), y: mm(y) });
/** Grains in a row, or in an arch if `up` is given. */
export const row = (x: number, y: number, n: number, step = 1.1, up = 0): Spot[] =>
  Array.from({ length: n }, (_, i) => at(x + i * step, y + up * Math.sin((Math.PI * i) / Math.max(1, n - 1))));
/** Deep enough to have no bottom. */
export const PIT = -12;
/** A tree that walks to and fro while nobody looks at it; one stands on its back. */
export const strider = (x: number, y: number, dx: number, span: number, w = 2.6): Plank =>
  plank(x, y, w, 'strider', { dx: mm(dx), span, shy: true });
/** A pan on two chains: it swings `dx` metres to each side and rises by `dy` there. `x` is its left end while it hangs still. */
export const swing = (x: number, y: number, dx: number, dy: number, span: number, w = 2.6): Plank =>
  plank(x, y, w, 'swing', { dx: mm(dx), dy: mm(dy), span });
