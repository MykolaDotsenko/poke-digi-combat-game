import { fresh, rings } from './heroes';
import { set } from '../sim/state';
import { warn } from './fray';
import { gushing } from './tide';
import type { Quest } from './types';

/**
 * Below, a howl is light. It makes solid what consists of light and drives away what consists of shadow; a second howl puts it out.
 * Whoever cannot howl any more is carried upwards here and there, where the souls rise.
 */

/** The howl rings, or, where it is dusk, falls quiet again. In the last field it is always answered. */
export function kindle(q: Quest) {
  if (q.level.dusk && q.echo && !q.locked) {
    q.echo = 0;
    q.events.push({ type: 'hush' });
  } else q.echo = rings(q);
}
/** Somebody has bitten off the light: it flickers for as long as a leap lasts, then it is dark. */
const FLICKER = 54;
export function dim(q: Quest, x: number, y: number) {
  if (q.echo <= FLICKER) return;
  q.echo = FLICKER;
  q.events.push({ type: 'dim', x, y });
}

/** Speed at which souls rise, and how quickly they take one along. */
const RISE = 124,
  PULL = 24;
/** Columns of souls that go up: they carry whoever steps into them. */
export function drafts(q: Quest) {
  const f = q.w.f[0],
    y = q.floor + f.y;
  if (f.state === 'ko') return;
  for (const d of q.level.drafts ?? []) {
    if (f.x < d.x || f.x > d.x + d.w || y > d.to || y < d.y - 300 || gushing(q, d) < 2) continue;
    if (f.y === 0) {
      set(f, 'air');
      f.y = 1;
      f.vy = 0;
      f.airActions = 1;
      fresh(q);
      q.on = -1;
      q.events.push({ type: 'draft', x: f.x, y });
    }
    f.airActions = 1;
    f.vy = Math.min(RISE, Math.max(f.vy, -70) + PULL);
  }
}

/** Old lamps on the roots. Every one that is struck burns again; when all of one row burn, the way is open. */
export function lamps(q: Quest, box: readonly number[] | null, sign: (id: string) => void) {
  if (!box) return;
  const f = q.w.f[0];
  for (const row of q.level.lamps ?? []) {
    if (q.done.has(row.sign)) continue;
    row.at.forEach((p, i) => {
      const id = `${row.sign}${i}`;
      if (q.done.has(id) || box[0] > p.x + 480 || box[2] < p.x - 480 || box[1] > p.y + 600 || box[3] < p.y - 500) return;
      q.done.add(id);
      f.touched = true;
      q.events.push({ type: 'lit', id, n: i, x: p.x, y: p.y });
    });
    if (row.at.every((_, i) => q.done.has(`${row.sign}${i}`))) sign(row.sign);
  }
}
/** In the last field a howl is answered: whatever only looks like the pack does not stand it. */
export function answered(q: Quest) {
  const e = q.foes.find((o) => o.kind === 'shadow');
  if (!e || !q.locked || q.echo !== rings(q)) return;
  q.events.push({ type: 'shadow', what: 'answer', x: q.w.f[0].x, y: q.floor + 1000, n: 0 });
  for (const o of q.foes)
    if (o.stray && o.state !== 'dead') {
      o.state = 'dead';
      o.t = 0;
      q.events.push({ type: 'burst', x: o.x, y: o.y + 700 });
    }
  if (e.state === 'call' || e.state === 'hail') {
    // nobody comes when he calls
    e.state = 'rest';
    e.t = 0;
    warn(q, e);
  }
}
