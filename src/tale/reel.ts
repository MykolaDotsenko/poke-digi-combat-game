import type { Place } from '../lands';
import type { CharId } from '../sim/types';

/** The opening of the game as data: six shots with the beasts themselves, no recorded pictures. Played by src/app/film.ts. */

/** Where the camera stands: what it looks at, how far it is, turned and raised by how much. */
export interface Pose {
  x: number;
  y: number;
  z: number;
  turn: number;
  up: number;
}
/** What a beast is told to do: a move of its own, a roar, a face, a step to somewhere (millimetres). */
export type Order = { move: string } | { roar: true } | { mood: 'dread' | 'rage' | 'glad' | 'proud' | null } | { walk: number };
export type Cue = readonly [second: number, what: Order | 'crack' | 'rap', by?: 0 | 1];
export interface Shot {
  /** nobody named = nothing but the dark */ cast?: readonly [CharId, CharId?];
  /** they are still cubs */ young?: boolean;
  /** where they stand, and which way the first one looks when alone */ at?: readonly [number, number?];
  look?: 1 | -1;
  place?: Place;
  /** seconds */ long: number;
  from: Pose;
  to: Pose;
  /** a wide screen keeps the beast this far to the side, clear of its name */ aside?: number;
  /** a tall screen steps back this many times */ tall?: number;
  /** the bar the music jumps to; null = silence, nothing = it goes on */ bar?: number | null;
  /** only bells and a choir */ soft?: boolean;
  lines: readonly (readonly [from: number, to: number, text: string])[];
  /** the name of the first one is shown from here on */ named?: number;
  cues: readonly Cue[];
}

const still: Pose = { x: 0, y: 1, z: 10, turn: 0, up: 0 };
export const REEL: readonly Shot[] = [
  {
    cast: ['zivra', 'kordrak'],
    young: true,
    at: [-620, 560],
    place: 'meadow',
    long: 13.4,
    from: { x: 0.6, y: 2.5, z: 14, turn: 0.34, up: 1.2 },
    to: { x: 0, y: 0.64, z: 5.2, turn: -0.12, up: 0.1 },
    tall: 1.35,
    bar: 0,
    soft: true,
    lines: [
      [0.7, 4.7, 'Колись люди збудували погодну мережу й забули про неї.'],
      [5.2, 9.9, 'Усередині виросла Кодрія: світ, де звірі живляться грозою, жаром і кригою.'],
      [10.9, 13.3, 'А тоді небо тріснуло.'],
    ],
    cues: [
      [2, { mood: 'glad' }, 0],
      [3, { mood: 'glad' }, 1],
      [10.4, 'crack'],
      [10.5, { mood: 'dread' }, 0],
      [10.6, { mood: 'dread' }, 1],
      [11.2, { walk: 330 }, 1],
    ],
  },
  {
    cast: ['zivra', 'kordrak'],
    at: [-2600],
    look: 1,
    place: 'meadow',
    long: 6.6,
    from: { x: 0.5, y: 1.1, z: 7, turn: -0.6, up: -0.5 },
    to: { x: 0.2, y: 1.5, z: 5.4, turn: -0.28, up: -0.2 },
    aside: 0.95,
    tall: 1.45,
    bar: 24,
    lines: [[1.7, 6.4, 'Боялася грому. Тепер біжить йому назустріч.']],
    named: 1.1,
    cues: [
      [0.05, { walk: 0 }, 0],
      [1.25, { roar: true }, 0],
      [3.6, { move: 'heavy' }, 0],
    ],
  },
  {
    cast: ['kordrak', 'zivra'],
    at: [0],
    look: -1,
    place: 'forge',
    long: 6.2,
    from: { x: -0.2, y: 1.6, z: 6.8, turn: 0.5, up: -1 },
    to: { x: 0, y: 1.5, z: 6.6, turn: 0.2, up: -0.6 },
    aside: 1.15,
    tall: 1.4,
    lines: [[1.3, 6, 'Думає довго. Зате ніколи не відступає.']],
    named: 0.7,
    cues: [
      [0.8, { roar: true }, 0],
      [3.2, { move: 'rise' }, 0],
    ],
  },
  {
    cast: ['tykhovii', 'zivra'],
    at: [0],
    look: 1,
    place: 'mere',
    long: 6.2,
    from: { x: 0.2, y: 1.7, z: 7.4, turn: -0.5, up: 0.5 },
    to: { x: 0.2, y: 1.6, z: 6.4, turn: 0.1, up: -0.1 },
    aside: 1.1,
    tall: 1.45,
    lines: [[1.3, 6, 'Бачив, як усе сталося. І досі мовчить.']],
    named: 0.7,
    cues: [[2.7, { move: 'shot' }, 0]],
  },
  {
    cast: ['vykhluna', 'zivra'],
    at: [0],
    look: 1,
    place: 'underice',
    long: 8.4,
    from: { x: 0.2, y: 1.2, z: 5.4, turn: -0.4, up: -0.2 },
    to: { x: 0.1, y: 1, z: 5, turn: 0.1, up: 0.5 },
    aside: 1,
    tall: 1.5,
    bar: 16,
    lines: [[1.3, 6.4, 'Стукає знизу. Роками ніхто не відповідав.']],
    named: 0.7,
    cues: [
      [2.4, { move: 'trick' }, 0],
      [4.6, { move: 'trick' }, 0],
      [7, { mood: 'dread' }, 0],
    ],
  },
  {
    long: 6.4,
    from: still,
    to: still,
    bar: null,
    lines: [[4.1, 6.3, 'Цієї ночі відповіли.']],
    cues: [
      [0.9, 'rap'],
      [1.75, 'rap'],
      [2.6, 'rap'],
    ],
  },
];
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
