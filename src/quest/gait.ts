import { overlap } from '../sim/fighter';
import { STEP, ground } from './land';
import { boxOf, heroBox } from './fray';
import type { Foe, Quest } from './types';

/** How those who live out there move: what all of them share. */

export const near = (q: Quest, e: Foe) => Math.abs(e.x - q.w.f[0].x);
export const way = (q: Quest, e: Foe) => (q.w.f[0].x >= e.x ? 1 : -1) as 1 | -1;
/** Steps along the ground; answers whether something was in the way. */
export function walk(q: Quest, e: Foe, vx: number) {
  const s = vx > 0 ? 1 : -1,
    to = e.x + vx,
    h = ground(q.level, to + s * 300, s);
  if (h > e.y + STEP + 120 || (h < e.y - 1200 && e.y <= ground(q.level, e.x) + 30)) return true;
  e.x = to;
  return false;
}
/** Weight; answers whether it touches the ground. */
export function drop(q: Quest, e: Foe, g = 9) {
  const h = ground(q.level, e.x);
  e.vy -= g;
  e.y += e.vy;
  if (e.y > h) return false;
  e.y = h;
  e.vy = 0;
  return true;
}
export const touches = (q: Quest, e: Foe) => overlap(boxOf(e), heroBox(q));
/** Struck and thrown back, for `e.n` ticks; answers whether it has come to itself again. */
export function stagger(q: Quest, e: Foe) {
  if (Math.abs(e.vx) > 3) walk(q, e, e.vx);
  e.vx = Math.trunc((e.vx * 88) / 100);
  return drop(q, e, 8) && e.t >= e.n;
}
