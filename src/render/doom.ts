import type { CharId, Fighter, World } from '../sim/types';
import type { Desk } from './desk';
import type { Act, Habit, Leisure, Whim } from './habit';
import type { Rig } from './rig';
import type { Matter } from './skin/matter';
import { BEASTS } from '../cast';
import { CHARS } from '../sim/chars';
import { doomed } from '../sim/doom';
import { gestures, type Gestures } from '../duets/gestures';
import { PALETTE } from './fx/pool';
import { mannerOf } from './manner';
import { EASE, mix } from './poses';
import { bend, twist } from './body';
import { MM, type Point } from './units';

/** How the sentences look. The rules (src/sim/doom.ts) say when; the script of each beast stands in src/cast/<name>/doom.ts. */

type Part = Omit<Habit, 'name' | 'time' | 'show'>;
/** What becomes of the body of the beaten one, in metres and degrees; `out` = away from the winner. */
export interface Shape {
  out?: number;
  up?: number;
  z?: number;
  turn?: number;
  lean?: number;
  size?: number;
  /** flattened by a hammer: 1 = as it was */ tall?: number;
}
/** One tick of a scene for its light and dust. */
export interface Hour {
  k: Desk;
  t: number;
  /** the winner: where it stands, which way it looks, its hand and mouth */ x: number;
  d: 1 | -1;
  hand: Point;
  mouth: Point;
  /** the other one: where it stands, how tall it is */ vx: number;
  high: number;
}
export interface Fate {
  /** the first and the last pose must be `g.ease` */ winner(g: Gestures): Part;
  /** how the other one takes it, until it can not move any more */ loser?(g: Gestures): Part;
  matter: Matter;
  /** closes over it between these two ticks; from the head down if `down` */ when: readonly [number, number];
  down?: boolean;
  shape?(t: number): Shape;
  /** from this tick there is nothing left but sparks */ away: number;
  show(h: Hour): void;
  /** Closer (below 1) or farther, turned and raised, if the scene wants a place of its own for the camera. */
  film?(t: number): { near?: number; turn?: number; up?: number; high?: number };
}
const files = import.meta.glob<Fate>('../cast/*/doom.ts', { eager: true, import: 'default' });
export const fateOf = (c: CharId): Fate | undefined => files[`../cast/${c}/doom.ts`];

const clamp = (u: number) => Math.max(0, Math.min(1, u)),
  ease = (u: number) => u * u * (3 - 2 * u),
  FOREVER = 1e6;
/** On its feet, but nobody would bet on how long. */
const reeling = (g: Gestures): Part => {
  const p = mix(g.ease, { hips: [-14, 0, 24], spine: [-10], chest: [-14, 0, 10], head: [-24, 0, -4], armN: [6, 8], foreN: [14], armF: [2, 8], foreF: [12], legN: [16, 12], shinN: [-40], legF: [-4, 10], shinF: [-26] }); // prettier-ignore
  return {
    mood: [[0, 'out']],
    sounds: [],
    keys: [
      [0, p],
      [FOREVER, p],
    ],
    move(t, out) {
      const a = t * 0.055;
      bend(out, 1, 5 * Math.sin(a), 7 * Math.sin(a * 0.7));
      bend(out, 2, 4 * Math.sin(a + 0.8));
      bend(out, 3, 9 * Math.sin(a - 0.7), 6 * Math.sin(a * 0.7 + 1));
      twist(out, 2, 6 * Math.sin(a * 0.6));
    },
  };
};
const named = (p: Part, time = FOREVER): Habit => ({ name: ' ', time, ...p }),
  tiny = { name: ' ', time: FOREVER, sounds: [] },
  dizzy: Whim = {
    ...tiny,
    mood: [[0, 'out']],
    frames: [
      [0, { nod: -16, sq: 0.9, ear: -40, wide: 8 }],
      [FOREVER, { nod: -16, sq: 0.9, ear: -40, wide: 8 }],
    ],
    move: (t) => ({ roll: 9 * Math.sin(t * 0.055), look: 15 * Math.sin(t * 0.04), pitch: 4 * Math.sin(t * 0.07) }),
  };
/** A cub passes the same sentence with its whole body: it winds itself up, and out it comes. */
const cubby = (f: Fate, time: number): Whim => ({
  name: ' ',
  time,
  mood: [
    [0, 'rage'],
    [f.away - 6, 'awe'],
    [f.away + 26, 'glad'],
  ],
  sounds: [],
  frames: [
    [0, {}],
    [Math.max(8, f.when[0] - 18), { sq: 0.74, bend: -14, nod: 8, ear: -20, tail: 24 }],
    [f.when[0], { sq: 1.1, bend: 18, nod: 16, jaw: 0.9, ear: 20, wing: 1 }],
    [f.when[1], { sq: 1.08, bend: 14, nod: 10, jaw: 0.7, wing: 0.8 }],
    [f.when[1] + 24, { sq: 0.96, nod: 6, tilt: 14, x: 0.1 }],
    [f.away - 12, { sq: 0.78, bend: -10, x: 0.05 }],
    [f.away, { y: 0.2, sq: 1.08, pitch: 10, wing: 1, jaw: 0.5 }],
    [f.away + 14, { sq: 0.84, nod: 14 }],
    [f.away + 34, { sq: 1.02, nod: 22, ear: 20 }],
    [time, {}],
  ],
  move: (t) => ({ roll: t > f.when[0] && t < f.when[1] ? 2.5 * Math.sin(t * 1.7) : 0 }),
});

export class Judge {
  /** the match that is being judged */ private world: World | null = null;
  private step: '' | 'offer' | 'walk' | 'play' | 'done' = '';
  private rigs: readonly [Rig, Rig] | null = null;
  private cast!: [Fighter, Fighter];
  private fate!: Fate;
  private last = -1;
  /** where the body stood when it could not move any more */ private stood = { x: 0, y: 0, z: 0 };
  private held = false;

  /** Is somebody being judged in this world, or has nothing been left of him? */
  on(w: World) {
    const { doom } = w,
      now = !!doom && (doom.stage === 'offer' || doom.stage === 'play' || doom.stage === 'done');
    if (this.world && (w !== this.world || !now)) this.free();
    return now;
  }
  private free() {
    for (const r of this.rigs ?? []) {
      r.mate = undefined;
      r.idler.rest();
      r.freed();
    }
    this.world = this.rigs = null;
    this.step = '';
  }
  /** Which of the two nobody asks to fight now. */
  idle(w: World, i: 0 | 1) {
    return !!this.world && (i === w.doom!.by ? this.step === 'play' : this.step !== 'done');
  }
  /** Nothing is left of this one. */
  gone(w: World, i: 0 | 1) {
    return !!this.world && i !== w.doom!.by && (this.step === 'done' || (this.step === 'play' && doomed(w) >= this.fate.away));
  }
  direct(w: World, rigs: readonly [Rig, Rig]): readonly [Fighter, Fighter] {
    const { by, stage } = w.doom!,
      t = doomed(w),
      other = (1 - by) as 0 | 1;
    if (!this.world) {
      this.world = w;
      this.rigs = rigs;
      this.fate = fateOf(w.f[by].char)!;
      this.last = -1;
      this.held = false;
      this.cast = [{ ...w.f[0] }, { ...w.f[1] }];
    }
    const step = stage === 'play' ? (t >= 0 ? 'play' : 'walk') : (stage as 'offer' | 'done');
    if (step !== this.step) {
      const [a, v] = [rigs[by], rigs[other]],
        young = (i: 0 | 1) => w.f[i].form < 0,
        hands = (i: 0 | 1) => gestures(mannerOf(w.f[i].char).poses.ease ?? EASE),
        lead = (r: Rig, h: Act) => (r.idler as Leisure<Act>).lead(h);
      if (step === 'offer' || (step === 'walk' && this.step === '')) lead(v, young(other) ? dizzy : named(reeling(hands(other))));
      if (step === 'play') {
        const { time } = BEASTS[w.f[by].char].doom!;
        lead(a, young(by) ? cubby(this.fate, time) : named(this.fate.winner(hands(by)), time));
        if (this.fate.loser && !young(other)) lead(v, named(this.fate.loser(hands(other)), FOREVER));
        a.mate = v;
        v.mate = a;
      }
      if (step === 'done') {
        a.mate = v.mate = undefined;
        a.idler.rest();
        v.idler.rest();
      }
      this.step = step;
    }
    for (const i of [0, 1] as const) Object.assign(this.cast[i], w.f[i]);
    if (stage === 'offer') Object.assign(this.cast[other], { state: 'idle', stun: 0 });
    return this.cast;
  }
  /** After the body has taken its pose: the coat closes, and what is a statue does not move any more. Answers whether it still lives. */
  lives(w: World, i: 0 | 1) {
    return !this.world || i === w.doom!.by || this.step !== 'play' || doomed(w) < this.fate.when[1];
  }
  /** Height of the beaten one, m. */
  private tall(w: World) {
    const f = w.f[1 - w.doom!.by];
    return f.form < 0 ? 1.05 : f.form === 2 ? 2.7 : 2.4;
  }
  shape(w: World, i: 0 | 1) {
    if (!this.world || i === w.doom!.by) return;
    const r = this.rigs![i],
      { group } = r;
    group.visible = !this.gone(w, i);
    if (this.step !== 'play' || !group.visible) return;
    const t = doomed(w),
      { when, matter, down } = this.fate,
      k = clamp((t - when[0]) / (when[1] - when[0]));
    r.coat.lay(matter, k, this.tall(w), down);
    if (k > 0.4) r.bare();
    if (this.lives(w, i) || !this.held) {
      this.held = !this.lives(w, i);
      this.stood = { x: group.position.x, y: group.position.y, z: group.position.z };
    }
    const s = this.fate.shape?.(t);
    if (!s) return;
    const away = Math.sign(w.f[i].x - w.f[1 - i].x) || 1,
      { size = 1, tall = 1 } = s;
    group.position.set(this.stood.x + (s.out ?? 0) * away, this.stood.y + (s.up ?? 0), this.stood.z + (s.z ?? 0));
    group.rotation.set(0, ((s.turn ?? 0) * Math.PI) / 180, (-(s.lean ?? 0) * away * Math.PI) / 180);
    group.scale.set(size * (1 + (1 - tall) * 0.6), size * tall, size * (1 + (1 - tall) * 0.6));
  }
  /** Light and dust of every tick that has passed since the last picture, and the spark that goes home. */
  show(w: World, k: Desk) {
    const now = doomed(w);
    if (!this.world || this.step !== 'play') return;
    const { by } = w.doom!,
      a = w.f[by],
      v = w.f[1 - by],
      r = this.rigs![by],
      hour: Hour = { k, t: 0, x: a.x * MM, d: a.facing, hand: r.hand, mouth: r.mouth, vx: v.x * MM, high: this.tall(w) },
      end = BEASTS[a.char].doom!.time;
    for (let t = this.last + 1; t <= now; t++) {
      hour.t = t;
      this.fate.show(hour);
      if (t >= this.fate.away + 8) this.home(hour, (t - this.fate.away - 8) / (end - this.fate.away - 8), v.char);
    }
    this.last = Math.max(this.last, now);
  }
  /** What a beast really is: one spark. It looks about, makes a round, and is off. */
  private home({ k, t, vx, d, high }: Hour, u: number, c: CharId) {
    const { core, mid } = PALETTE[CHARS[c].element],
      up = ease(clamp((u - 0.45) / 0.55)),
      a = t * 0.13,
      r = 0.42 * Math.min(1, u * 5) * (1 - up * 0.4),
      x = vx + Math.cos(a) * r + d * up * 1.5,
      y = high * 0.45 + 0.3 * Math.sin(u * 9) + up * up * 6.5,
      z = 0.35 + Math.sin(a) * r - up * 3;
    k.fx.orb(x, y, z, 0.13 * (1 + 0.15 * Math.sin(t * 0.7)), core, true);
    k.fx.fleck({ x, y, z }, 1, mid, 0.5, 1.2, 0.03);
  }
  /** Where the camera stands while somebody is judged; nothing = as in a fight. */
  film(w: World, aspect: number) {
    if (!this.world || this.step === 'done') return null;
    const a = w.f[w.doom!.by],
      v = w.f[1 - w.doom!.by],
      small = a.form < 0 && v.form < 0 ? 0.86 : 1,
      gap = Math.abs(a.x - v.x) * MM,
      wide = Math.max(1, 1.35 / aspect),
      middle = ((a.x + v.x) / 2) * MM;
    if (this.step !== 'play')
      return { x: middle, y: 1.5 * small, z: Math.max(8.6 * wide, ((gap + 2.6) / 0.536) / aspect), turn: 0, up: 0.3, rate: 4 }; // prettier-ignore
    const t = doomed(w),
      { when, away } = this.fate,
      own = this.fate.film?.(t) ?? {},
      // first both, then the one it happens to, both again for the end, and up after the spark
      on = ease(clamp((t - when[0] + 10) / 30)) * (1 - ease(clamp((t - when[1] - 16) / 30))),
      after = ease(clamp((t - away - 40) / 60));
    return {
      x: middle + (v.x * MM - middle) * on * 0.7,
      y: (own.high ?? 1.45 + after * 0.7) * small,
      z: (8 - 1.3 * on + after * 0.6) * (own.near ?? 1) * wide * small,
      turn: own.turn ?? a.facing * (0.24 - 0.0018 * Math.min(t, away)),
      up: own.up ?? 0.1 - 0.5 * on,
      rate: 6,
    };
  }
}
