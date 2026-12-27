import type { Foe, Level, Plank, PlankState, Quest } from './types';

/** The country itself: where the ground is, what one can stand on, what stops one. */

/** Below this there is no bottom. */
export const ABYSS = -7000;
/** How long a howl hangs in the air. */
export const ECHO = 420;
/** As high as one steps without a jump. */
export const STEP = 340;

/** Height of the ground. At a wall the side one comes from decides. */
export function ground(l: Level, x: number, from: 1 | -1 = 1) {
  const { land } = l;
  let lo = 0,
    hi = land.length - 1;
  if (x <= land[0][0]) return land[0][1];
  if (x >= land[hi][0]) return land[hi][1];
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (from > 0 ? land[m][0] < x : land[m][0] <= x) lo = m;
    else hi = m;
  }
  const [x0, y0] = land[lo],
    [x1, y1] = land[hi];
  return x1 === x0 ? (from > 0 ? y0 : y1) : Math.trunc(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0));
}
/** Can one stand on it now? */
export const firm = (q: Quest, p: Plank, s: PlankState) =>
  p.shape === 'moon' || p.shape === 'crust'
    ? q.echo > 0
    : p.shape === 'shade'
      ? !q.echo
      : p.shape === 'cloud'
        ? !s.on
        : p.shape === 'flock'
          ? s.on
          : p.shape !== 'crumb' || s.t < CRUMBLE;
/** Heat at which iron begins to burn, and the most it takes. */
export const HOT = 96,
  WHITE = 150;
/** Ticks from the first foot to the fall, and until it is whole again. */
export const CRUMBLE = 34,
  MEND = 210;
export const top = (p: Plank, s: PlankState) => p.y + s.dy;
export const left = (p: Plank, s: PlankState) => p.x + s.dx;

/** Highest place under the feet, not above `y`; answers with its height and the plank it is, or -1 for the ground. */
export function under(q: Quest, x: number, y: number, planks = true): [height: number, plank: number] {
  let best = ground(q.level, x),
    n = -1;
  if (planks)
    q.level.planks.forEach((p, i) => {
      const s = q.planks[i];
      if (!firm(q, p, s)) return;
      const h = top(p, s),
        l = left(p, s);
      if (x > l - 160 && x < l + p.w + 160 && h <= y && h > best) {
        best = h;
        n = i;
      }
    });
  return [best, n];
}
/** Is there something at `x` that nobody gets past? */
export const barred = (q: Quest, x: number, was: number, y: number) =>
  q.level.gates.some((g) => !q.done.has(g.sign) && (was - g.x) * (x - g.x) <= 0 && y < ground(q.level, g.x) + g.h);

/** Trees do not like to be looked at. */
export const watched = (q: Quest, x: number) => (x - q.w.f[0].x) * q.look > 0;

/** Is the hand of the roots still under the ground? */
export const buried = (e: Foe) => ['sleep', 'roam', 'aim', 'sink'].includes(e.state);
