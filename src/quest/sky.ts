import { FREE } from '../sim/constants';
import { charge, maxHp } from '../sim/fighter';
import { rings } from './heroes';
import { STEP, ground, left, top } from './land';
import type { Plank, PlankState, Quest, Wind } from './types';

/** The crown of the Oak: clouds that give way, a wind one can lean on, and birds that come when somebody howls for them. */

/** Ticks a cloud bears him before it thins out. */
export const SOFT = 92;
/** How near the birds have to be to hear him, and how far they wait for him. */
const CALL = 9000,
  WAIT = 3600;

/** A cloud sinks under his feet, lets him through at the bottom, and comes up again. */
export function cloud(q: Quest, i: number, p: Plank, s: PlankState) {
  const on = q.on === i && q.w.f[0].y === 0;
  s.t = on ? Math.min(SOFT, s.t + 1) : Math.max(0, s.t - (s.on ? 1 : 2));
  if (s.t === SOFT && !s.on) {
    s.on = true;
    q.events.push({ type: 'puff', x: p.x + (p.w >> 1), y: top(p, s) });
  }
  if (!s.t) s.on = false;
  s.dy = -Math.trunc((p.dy * s.t * s.t) / (SOFT * SOFT));
}
/** Birds: they gather on a howl, carry whoever steps on them, and scatter as soon as nobody howls any more. */
export function flock(q: Quest, i: number, p: Plank, s: PlankState) {
  const f = q.w.f[0],
    on = q.on === i && f.y === 0,
    m = left(p, s) + (p.w >> 1),
    d = Math.abs(f.x - m);
  if (q.echo >= rings(q) - 1 && !s.on && Math.abs(f.x - p.x) < CALL) {
    s.on = true;
    s.t = 0;
    q.events.push({ type: 'flock', what: 'come', x: p.x + (p.w >> 1), y: p.y });
  } else if (!q.echo && s.on) {
    s.on = false;
    q.events.push({ type: 'flock', what: 'gone', x: m, y: top(p, s) });
  }
  const was = s.t;
  if (s.on && (on || (s.t > 0 && d < WAIT))) s.t = Math.min(p.span, s.t + 1);
  else s.t = Math.max(0, s.t - 8);
  if (s.t === p.span && was < s.t) q.events.push({ type: 'flock', what: 'there', x: m, y: top(p, s) });
  const u = s.t / p.span,
    dx = Math.trunc(p.dx * (0.6 * u + 0.4 * u * u * (3 - 2 * u)));
  if (on) f.x += dx - s.dx;
  s.dx = dx;
  s.dy = Math.trunc(p.dy * u * u * (3 - 2 * u) + 140 * Math.sin(s.t * 0.05));
}

/** How hard a wind blows now, thousandths of a metre in a tick. */
export function blowing(q: Quest, w: Wind) {
  if (!w.off) return w.push;
  const t = (q.ticks + (w.shift ?? 0)) % (w.on! + w.off);
  return t >= w.on! ? 0 : Math.trunc((w.push * Math.min(16, t, w.on! - t)) / 16);
}
/** Whoever has no ground under his feet goes where the wind goes. */
export function winds(q: Quest) {
  const f = q.w.f[0];
  if (f.y === 0 || f.state === 'ko') return;
  for (const w of q.level.winds ?? []) {
    if (f.x < w.x || f.x > w.x + w.w) continue;
    const by = blowing(q, w),
      to = f.x + by;
    if (by && ground(q.level, to + Math.sign(by) * 260, by > 0 ? 1 : -1) <= q.floor + f.y + STEP) f.x = to;
  }
}

/** Blows it takes until the great hearth burns again. */
export const TINDER = 3;
/** The great hearth of the last field. Somebody blows it out, and whoever strikes sparks from it lights it again. */
export function hearth(q: Quest, box: readonly number[] | null) {
  const h = q.hearth,
    f = q.w.f[0];
  if (!h) return;
  if (h.lit) {
    // it is good to stand by a fire
    if (q.ticks % 20 === 0 && Math.abs(f.x - h.x) < 1700 && FREE.has(f.state)) f.hp = Math.min(maxHp(f), f.hp + 2);
    return;
  }
  if (h.wait) h.wait--;
  if (!box || h.wait || box[0] > h.x + 900 || box[2] < h.x - 900 || box[1] > h.y + 1100) return;
  f.touched = true;
  h.wait = 12;
  h.n++;
  charge(f, 12);
  const on = h.n >= TINDER;
  q.events.push({ type: 'tinder', n: h.n, x: h.x, y: h.y + 500 });
  if (!on) return;
  h.lit = true;
  h.n = 0;
  q.events.push({ type: 'kindled', x: h.x, y: h.y + 700 });
}
export function snuff(q: Quest) {
  if (!q.hearth?.lit) return;
  Object.assign(q.hearth, { lit: false, n: 0, wait: 0 });
  q.events.push({ type: 'snuffed', x: q.hearth.x, y: q.hearth.y + 700 });
}
