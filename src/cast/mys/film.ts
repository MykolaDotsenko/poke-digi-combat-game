import type { Shot } from '../../tale/shot';
import { DAWN } from '../../tale/light';

/** The end of her road: the only news she has ever kept. */
export const film: readonly Shot[] = [
  {
    cast: ['mys'],
    at: [260],
    look: -1,
    place: 'forest',
    air: DAWN,
    calm: true,
    long: 11.2,
    from: { x: -0.4, y: 1.2, z: 5.2, turn: 0.5, up: -0.2 },
    to: { x: -0.1, y: 1.6, z: 7.4, turn: 0.1, up: -0.5 },
    tall: 1.5,
    tune: 'forest',
    bar: 0,
    soft: true,
    lines: [
      [0.6, 4.4, 'Під коренем спав паросток. На листку в нього було чуже небо.'],
      [5.8, 10.6, 'Лист був від нього. Він щойно навчився першої літери.'],
    ],
    cues: [
      [0.4, { mood: 'proud' }],
      [4.2, { mood: 'dread' }],
      [6.8, { mood: 'glad' }],
    ],
  },
  {
    cast: ['mys'],
    at: [0],
    look: 1,
    place: 'meadow',
    calm: true,
    long: 11.4,
    from: { x: 0.2, y: 2.1, z: 8, turn: -0.5, up: 0.4 },
    to: { x: 0.1, y: 1.6, z: 5.2, turn: 0.05, up: -0.1 },
    aside: 1,
    tall: 1.5,
    tune: 'meadow',
    bar: 4,
    lines: [
      [0.5, 4.4, '«Що нового, Мисе?» — питали всі.'],
      [6.2, 10.8, '«Нічого», — сказала вона. І це була найбільша вість у її житті.'],
    ],
    named: 2.4,
    note: 'Кінець шляху',
    cues: [
      [0.6, { roar: true }],
      [4.6, { mood: 'dread' }],
      [6.6, { mood: 'proud' }],
    ],
  },
];
