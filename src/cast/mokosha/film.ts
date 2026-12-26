import type { Shot } from '../../tale/shot';

/** The end of her road: the knot is undone, and there is a feather on the last thread. */
export const film: readonly Shot[] = [
  {
    cast: ['mokosha', undefined, 'vykhluna'],
    at: [-700],
    look: 1,
    third: [1700, 0, -1],
    place: 'temple',
    calm: true,
    long: 12,
    from: { x: 0.6, y: 1.9, z: 9.4, turn: 0.4, up: 0.4 },
    to: { x: 0.35, y: 1.55, z: 6.4, turn: -0.02, up: 0.2 },
    tall: 2,
    tune: 'temple',
    bar: 0,
    soft: true,
    lines: [
      [0.7, 4.6, 'Вузол розійшовся, і вся Кодрія зітхнула, мов після сну.'],
      [6.2, 11.2, '«Тепер жодна не фальшивить». — «Одна все-таки дзвенить».'],
    ],
    cues: [
      [1.4, { mood: 'glad' }, 0],
      [4.8, { mood: 'glad' }, 2],
      [7.2, { mood: 'proud' }, 0],
      [9.6, { mood: 'dread' }, 2],
    ],
  },
  {
    cast: ['mokosha'],
    at: [0],
    look: 1,
    place: 'rift',
    calm: true,
    long: 11.6,
    from: { x: 0.2, y: 2.2, z: 8, turn: -0.5, up: -0.4 },
    to: { x: 0.1, y: 1.5, z: 5.2, turn: 0.05, up: 0.2 },
    aside: 1,
    tall: 2,
    tune: 'rift',
    bar: 4,
    lines: [
      [0.5, 4.4, 'На кінці останньої нитки висіло біле перо.'],
      [6.8, 11, 'Вона зав’язала його на рукаві. Щоб не забути спитати.'],
    ],
    named: 2.4,
    note: 'Кінець шляху',
    cues: [
      [0.6, { mood: 'proud' }],
      [3, { mood: 'dread' }],
      [6.6, { mood: 'weary' }],
      [9, { mood: 'proud' }],
    ],
  },
];
