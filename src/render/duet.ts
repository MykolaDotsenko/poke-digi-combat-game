import type { Fighter, World } from '../sim/types';
import type { Act, Habit, Leisure, Spots, Whim } from './habit';
import { duetOf } from '../duets';
import type { Way } from '../duets/score';

/** Little scenes for two, played in the menu when nobody asks anything of them. What happens in them is told in src/duets. */

const ease = (u: number) => u * u * (3 - 2 * u);
/** Metres walked by tick `t`. */
export function gone(way: Way | undefined, t: number) {
  if (!way) return 0;
  let i = 0;
  while (i < way.length - 1 && t >= way[i + 1][0]) i++;
  const [t0, a] = way[i],
    [t1, b] = way[Math.min(way.length - 1, i + 1)];
  return t1 > t0 && t > t0 ? a + (b - a) * ease(Math.min(1, (t - t0) / (t1 - t0))) : a;
}

/** One of the two as the director sees it. */
export interface Player extends Spots {
  readonly idler: Leisure<Habit> | Leisure<Whim>;
  mate?: Spots;
}
const FIRST = 40,
  /** ticks between two scenes, long enough for the habits of both */ LATER = 1200,
  /** the ways are measured for two who stand this far apart, m */ APART = 3.4,
  /** and at this distance they touch */ CLOSE = 1.3,
  /** slower than this, a body only shifts its weight, mm per tick */ CREEP = 3;
/** The director: waits for a quiet moment, brings the two together and lets them play. */
export class Duo {
  now: ReturnType<typeof duetOf> | null = null;
  t = 0;
  private wait = FIRST;
  private pair = '';
  private cast: [Fighter, Fighter] | null = null;
  /** The fighters as the picture should show them. `free` = it is a menu and nobody fights, `quiet` = a scene may begin. */
  direct(w: World, p: readonly [Player, Player] | null, ticks: number, free: boolean, quiet = free): readonly [Fighter, Fighter] {
    const pair = w.f.map((f) => f.char + Math.min(f.form, 0)).join();
    if (!p || !free || w.f.some((f) => f.state !== 'idle') || pair !== this.pair) {
      if (this.now && p) for (const r of p) r.idler.rest();
      this.now = null;
      this.pair = pair;
      this.wait = FIRST;
      return w.f;
    }
    if (!this.now) {
      if (quiet) this.wait -= ticks;
      if (this.wait > 0) return w.f;
      for (const r of p) r.idler.hush = true;
      if (!ticks || p.some((r) => r.idler.now)) return w.f;
      this.play(w, p);
    }
    this.t += ticks;
    const s = this.now!;
    if (this.t >= s.time) {
      this.now = null;
      this.wait = LATER;
      for (const r of p) r.mate = undefined;
      return w.f;
    }
    const k = (Math.abs(w.f[1].x - w.f[0].x) - CLOSE * 1000) / (APART - CLOSE);
    this.cast ??= [{ ...w.f[0] }, { ...w.f[1] }];
    for (const i of [0, 1] as const) {
      const f = w.f[i],
        way = s.roles[i].way,
        x = gone(way, this.t) * k,
        v = x - gone(way, this.t - 1) * k;
      Object.assign(this.cast[i], f, { x: f.x + x * f.facing });
      if (Math.abs(v) > CREEP) Object.assign(this.cast[i], { state: v > 0 ? 'walk' : 'back', vx: v * f.facing });
    }
    return this.cast;
  }
  /** Begins the scene of this pair at once. */
  play(w: World, p: readonly [Player, Player]) {
    const [a, b] = w.f;
    this.now = duetOf([a.char, b.char], [a.form < 0, b.form < 0]);
    this.t = -1;
    p.forEach((r, i) => {
      (r.idler as Leisure<Act>).lead(this.now!.roles[i].act);
      r.idler.hush = false;
      r.mate = p[1 - i];
    });
    return this.now;
  }
}
