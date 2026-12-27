import type { Fighter, World } from '../sim/types';
import type { Act, Habit, Leisure, Whim } from './habit';
import type { Player } from './duet';
import { afterOf, type Aftermath } from '../duets/after';
import { STAGE } from '../sim/constants';
import { EASE } from './poses';
import { mannerOf } from './manner';
import { WAKE } from './motion';
import { gone } from './units';

/** What happens between the two when the match is over: the winner comes up, the other one gets to its feet. The rules know nothing of it. */

/** mm per tick: a calm walk, and the longest that anybody may wait for it. */
const STEP = 27,
  LONGEST = 105,
  /** whoever has lost gets up slower than in a fight */ RISE = 0.5,
  /** ticks of getting up, as the rules have them */ UP = 18,
  /** towards the viewer, m */ ASIDE = 0.42,
  /** closer to the edge nobody goes, mm */ EDGE = STAGE + 200;
const smooth = (u: number) => u * u * (3 - 2 * u);

export class Coda {
  now: Aftermath | null = null;
  /** Ticks since the match ended, and how many of them the winner needs to come up. */
  t = 0;
  come = 0;
  private world: World | null = null;
  private players: readonly Player[] = [];
  private cast!: [Fighter, Fighter];
  /** Where the winner started and where it stops, how far the other one has to make room; mm. */
  private from = 0;
  private to = 0;
  private room = 0;

  /** Is there a scene for the end of this match? Begins it and answers with its length in ticks. */
  begin(w: World, p: readonly [Player, Player]): number {
    const i = w.winner as 0 | 1,
      win = w.f[i],
      lost = w.f[1 - i],
      s = afterOf([win.char, lost.char], [win.form < 0, lost.form < 0]),
      side = Math.sign(win.x - lost.x) || -win.facing,
      gap = s.gap * 1000;
    this.now = s;
    this.world = w;
    this.players = p;
    this.t = 0;
    this.from = win.x;
    this.to = Math.max(-EDGE, Math.min(EDGE, lost.x + side * gap));
    this.room = gap - Math.abs(this.to - lost.x);
    this.come = Math.min(LONGEST, Math.round(Math.abs(this.to - this.from) / STEP) + 16);
    this.cast = [{ ...w.f[0] }, { ...w.f[1] }];
    // until it has come up, the winner is only on its way
    const calm = mannerOf(win.char).poses.ease ?? EASE,
      wait = { name: '', time: 1e6, sounds: [] },
      way: Habit | Whim =
        win.form < 0
          ? { ...wait, mood: [[0, 'glad']], frames: [[0, {}], [1e6, {}]] } // prettier-ignore
          : { ...wait, mood: [[0, 'calm']], keys: [[0, calm], [1e6, calm]] }; // prettier-ignore
    (p[i].idler as Leisure<Act>).lead(way);
    (p[1 - i].idler as Leisure<Act>).lead({
      ...wait,
      mood: [[0, 'out']],
      keys: [
        [0, calm],
        [1e6, calm],
      ],
      frames: [
        [0, {}],
        [1e6, {}],
      ],
    } as Act);
    p.forEach((r, n) => (r.mate = p[1 - n]));
    return this.come + s.time;
  }
  /** Is this world the one whose end is being told? */
  on(w: World) {
    if (this.now && (w !== this.world || w.phase !== 'end')) {
      this.now = null;
      for (const r of this.players) {
        r.mate = undefined;
        r.aside = 0;
        r.idler.rest();
      }
    }
    return !!this.now;
  }
  /** Is the scene itself still going on? Afterwards both simply stand there. */
  get playing() {
    return !!this.now && this.t < this.come + this.now.time;
  }
  /** Metres: the middle between the two and how far apart they are, for the camera. */
  get spot() {
    const [a, b] = this.cast;
    return { middle: (a.x + b.x) / 2000, apart: Math.abs(a.x - b.x) / 1000 };
  }
  direct(w: World, p: readonly [Player, Player], ticks: number): readonly [Fighter, Fighter] {
    const s = this.now!,
      i = w.winner as 0 | 1,
      was = this.t;
    this.t += ticks;
    const t = this.t - this.come;
    if (was < this.come && t >= 0) p.forEach((r, n) => (r.idler as Leisure<Act>).lead(s.roles[n === i ? 0 : 1].act));
    if (was < this.come + s.time && t >= s.time) for (const r of p) r.mate = undefined;
    // while the other one lies there, nobody stands on its feet
    p[i].aside = ASIDE * smooth(Math.max(0, Math.min(1, t < s.up ? 1 + t / 30 : 1 - (t - s.up - 10) / 50)));
    const side = Math.sign(this.to - w.f[1 - i].x) || 1;
    // the winner: comes up, then goes its way in the scene
    this.put(i, w.f[i], (n) => {
      const u = this.come ? Math.max(0, Math.min(1, n / this.come)) : 1;
      return this.from + (this.to - this.from) * smooth(u) - side * 1000 * gone(s.roles[0].way, n - this.come);
    });
    // the other one: lies, gets up, makes room if the edge is near
    const l = this.cast[1 - i],
      up = (t - s.up) * RISE;
    if (up < UP) {
      Object.assign(l, w.f[1 - i], up < 0 ? {} : { state: 'getup', t: up, move: WAKE });
      return this.cast;
    }
    const standing = s.up + UP / RISE;
    this.put((1 - i) as 0 | 1, w.f[1 - i], (n) => {
      const m = n - this.come,
        k = Math.max(0, Math.min(1, (m - standing - 8) / 60));
      return w.f[1 - i].x - side * this.room * smooth(k) + side * 1000 * gone(s.roles[1].way, m);
    });
    return this.cast;
  }
  /** Stands or walks where the scene wants it, always towards the other one. */
  private put(i: 0 | 1, f: Fighter, at: (tick: number) => number) {
    const x = at(this.t),
      v = x - at(this.t - 1),
      other = this.cast[1 - i].x,
      facing = (other === x ? f.facing : other > x ? 1 : -1) as 1 | -1;
    Object.assign(this.cast[i], f, { x, y: 0, facing, state: 'idle', vx: 0, t: this.t });
    if (Math.abs(v) > 3) Object.assign(this.cast[i], { state: v * facing > 0 ? 'walk' : 'back', vx: v });
  }
}
