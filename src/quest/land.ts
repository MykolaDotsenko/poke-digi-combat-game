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
  p.shape === 'moon' || p.shape === 'crust' ? q.echo > 0 : p.shape === 'shade' ? !q.echo : p.shape !== 'crumb' || s.t < CRUMBLE;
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

const ease = (u: number) => u * u * (3 - 2 * u);
/** Lifts go to and fro, crumbled planks grow together again. */
export function carry(q: Quest) {
  q.level.planks.forEach((p, i) => {
    const s = q.planks[i];
    if (p.shape === 'lift' || p.shape === 'strider') {
      if (p.sign && !q.done.has(p.sign)) return;
      if (p.shy && q.on !== i && (watched(q, left(p, s) + (p.w >> 1)) || Math.abs(p.x - q.w.f[0].x) > 14000)) return;
      if (p.shy && s.t % 30 === 0) q.events.push({ type: 'tread', x: left(p, s) + (p.w >> 1), y: top(p, s) });
      s.t++;
      const u = (s.t % (p.span * 2)) / p.span,
        k = ease(u < 1 ? u : 2 - u),
        dx = Math.trunc(p.dx * k),
        dy = Math.trunc(p.dy * k);
      if (q.on === i && q.w.f[0].y === 0) q.w.f[0].x += dx - s.dx;
      s.dx = dx;
      s.dy = dy;
    } else if (p.shape === 'swing') {
      s.t++;
      const k = Math.sin((s.t * Math.PI) / p.span),
        dx = Math.trunc(p.dx * k);
      if (q.on === i && q.w.f[0].y === 0) q.w.f[0].x += dx - s.dx;
      s.dx = dx;
      s.dy = Math.trunc(p.dy * k * k);
    } else if (p.shape === 'ember') {
      const under = q.on === i && q.w.f[0].y === 0 && !q.echo;
      s.t = Math.max(0, Math.min(WHITE, s.t + (under ? 2 : -1)));
      s.on = under && s.t >= HOT;
    } else if (p.shape === 'crumb') {
      if (q.on === i && q.w.f[0].y === 0) s.on = true;
      if (!s.on) return;
      if (++s.t === CRUMBLE) q.events.push({ type: 'crumble', x: p.x + (p.w >> 1), y: p.y });
      if (s.t >= CRUMBLE + MEND) {
        s.t = 0;
        s.on = false;
      }
    }
  });
}
