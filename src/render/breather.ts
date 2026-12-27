import type { World } from '../sim/types';
import type { Standing } from '../cast/banter';
import type { Act, Habit, Leisure, Whim } from './habit';
import { standing } from '../banter';
import { aspect } from '../cast/aspect';
import { lynx } from '../kin/lynx/breather';
import { wolf } from '../kin/wolf/breather';
import { squirrel } from '../kin/squirrel/breather';
import { bear } from '../kin/bear/breather';
import { drake } from '../kin/drake/breather';
import { crane } from '../kin/crane/breather';
import { desman } from '../kin/desman/breather';
import { god } from '../kin/god/breather';

/** What a beast does with a breath between two rounds: it has lost the last one, has won it, or everything is still open. */
export interface Breathers {
  grown: Record<Standing, Habit>;
  cub: Record<Standing, Whim>;
}
export const breatherOf = aspect<Breathers>(
  { lynx, wolf, squirrel, bear, drake, crane, desman, god },
  import.meta.glob('../cast/*/breather.ts', { eager: true, import: 'default' }),
);
/** Ticks before the camera comes to it, the second one is already at it. */
const EARLY = 14;

/** One of the two as the pause sees it. */
export interface Rester {
  readonly idler: Leisure<Habit> | Leisure<Whim>;
  readonly small: boolean;
  /** Stands there as if it had been standing for a while. */ settle(): void;
}
export class Breather {
  private world: World | null = null;
  private round = 0;
  private begun = [false, false];
  /** Is it the pause before a round? */
  on(w: World) {
    const b = w.breather;
    return w.phase === 'intro' && !!b && w.round > 1 && w.phaseT < b.t[0] + b.t[1];
  }
  /** Whose turn it is, and how far that turn has come, 0..1. */
  turn(w: World): { who: 0 | 1; k: number } {
    const { first, t } = w.breather!,
      late = w.phaseT > t[0];
    return { who: (late ? 1 - first : first) as 0 | 1, k: Math.min(1, late ? (w.phaseT - t[0]) / t[1] : w.phaseT / t[0]) };
  }
  /** Before the two are drawn: true on the first picture of the pause. */
  direct(w: World, p: readonly [Rester | null, Rester | null]): boolean {
    if (!this.on(w)) {
      if (this.world) for (const r of p) if (r) r.idler.hush = false;
      this.world = null;
      return false;
    }
    const fresh = this.world !== w || this.round !== w.round;
    if (fresh) {
      this.world = w;
      this.round = w.round;
      this.begun = [false, false];
      for (const r of p) r?.settle();
    }
    const { first, t } = w.breather!;
    p.forEach((r, i) => {
      const f = w.f[i];
      if (!r) return;
      r.idler.hush = true;
      // whoever has grown in the last round is young again only after the next picture
      if (this.begun[i] || r.small !== f.form < 0 || w.phaseT < (i === first ? 0 : t[0] - EARLY)) return;
      this.begun[i] = true;
      const all = breatherOf(f.char)[r.small ? 'cub' : 'grown'];
      (r.idler as Leisure<Act>).lead(all[standing(f.rounds, w.f[1 - i].rounds)]);
    });
    return fresh;
  }
}
