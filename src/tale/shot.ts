import type { Place } from '../lands';
import type { TuneId } from '../audio/tunes';
import type { Air } from '../render/lands/kit';
import type { Element, CharId, Form } from '../sim/types';

/** Films as data: shots with the beasts themselves, no recorded pictures. Played by src/app/film.ts. */

/** Where the camera stands: what it looks at, how far it is, turned and raised by how much. */
export interface Pose {
  x: number;
  y: number;
  z: number;
  turn: number;
  up: number;
}
/** Who of the two, or the third one behind them. */
export type Who = 0 | 1 | 2;
/** Something no beast does by itself; metres and seconds. */
export type Wonder =
  /** pieces of the Core circle around a point and become one */
  | { wonder: 'core'; of: readonly Element[]; x: number; y: number; z?: number; sec: number }
  /** the Core, whole, stays there */
  | { wonder: 'glow'; x: number; y: number; z?: number; sec: number }
  /** a shaft of light takes the beast away */
  | { wonder: 'leave'; element: Element }
  /** lightning far behind, or right beside them */
  | { wonder: 'bolt'; x: number; near?: boolean }
  /** fire out of the ground */
  | { wonder: 'blaze'; x: number; sec: number }
  /** warmth rises from the ground */
  | { wonder: 'warm'; sec: number }
  /** a knock from under the floor, `k` = how near it is */
  | { wonder: 'knock'; x: number; k: number }
  /** the floor opens as water does */
  | { wonder: 'splash'; x: number };
/** What a beast is told to do: a move of its own, a roar, a face, a step to somewhere (millimetres). */
export type Order =
  | { move: string }
  | { roar: true }
  | { mood: 'dread' | 'rage' | 'glad' | 'proud' | 'weary' | null }
  | { walk: number }
  /** lets its claws hang, or raises them again */
  | { calm: boolean }
  | Wonder;
export type Cue = readonly [second: number, what: Order | 'crack' | 'rap', by?: Who];
export interface Shot {
  /** the two on the set and perhaps a third behind them; nobody named = nothing but the dark */ cast?: readonly [
    CharId,
    (CharId | undefined)?,
    CharId?,
  ];
  /** they are still cubs */ young?: boolean;
  /** stage of the first one and of the second */ forms?: readonly [Form, Form];
  /** nobody here is going to fight: claws down, legs straight */ calm?: boolean;
  /** where they stand, and which way the first one looks when alone */ at?: readonly [number, number?];
  look?: 1 | -1;
  /** the third one: where, how many metres behind, which way he looks */ third?: readonly [x: number, z: number, look: 1 | -1];
  place?: Place;
  /** other light than usual: night, dawn */ air?: Partial<Air>;
  /** seconds */ long: number;
  from: Pose;
  to: Pose;
  /** a wide screen keeps the beast this far to the side, clear of its name */ aside?: number;
  /** a tall screen steps back this many times */ tall?: number;
  /** the bar the music jumps to; null = silence, nothing = it goes on */ bar?: number | null;
  /** whose music; nothing = that of the heart */ tune?: TuneId;
  /** only bells and a choir */ soft?: boolean;
  lines: readonly (readonly [from: number, to: number, text: string])[];
  /** the name of the first one is shown from here on */ named?: number;
  /** what stands under the name instead of the title */ note?: string;
  cues: readonly Cue[];
}
/** Where the camera is, `k` = 0..1 of the shot: it starts and stops softly, and never quite stands. */
export function glide(s: Shot, k: number, aspect: number): Pose {
  const u = Math.max(0, Math.min(1, k)),
    e = 0.25 * u + 0.75 * u * u * (3 - 2 * u),
    m = (p: keyof Pose) => s.from[p] + (s.to[p] - s.from[p]) * e;
  return {
    x: m('x') - (aspect < 1 ? 0 : (s.aside ?? 0)),
    y: m('y'),
    z: m('z') * (aspect < 1 ? (s.tall ?? 1) : Math.max(1, 1.5 / aspect)),
    turn: m('turn'),
    up: m('up'),
  };
}
/** Lines and cues of a shot that fall into the time between two moments. */
export const due = (s: Shot, was: number, now: number) => s.cues.filter(([t]) => t > was && t <= now);
export const line = (s: Shot, t: number) => s.lines.find(([a, b]) => t >= a && t < b)?.[2] ?? '';
