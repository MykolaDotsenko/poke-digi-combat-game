import type { Shot } from '../../tale/shot';
import { NIGHT } from '../../tale/light';

/** The end of his road: he looks round at last. */
export const film: readonly Shot[] = [
  {
    cast: ['siroman'],
    at: [-300],
    look: 1,
    place: 'rift',
    air: NIGHT,
    calm: true,
    long: 11,
    from: { x: 0.7, y: 1.4, z: 6.2, turn: -0.4, up: -0.5 },
    to: { x: 0.3, y: 2, z: 9, turn: 0.1, up: -0.9 },
    tall: 1.6,
    tune: 'rift',
    bar: 0,
    soft: true,
    lines: [
      [0.6, 3.8, 'Він завив один раз. Як завжди.'],
      [5.6, 10.2, 'Але цього разу не став слухати темряву. Він озирнувся.'],
    ],
    cues: [
      [1.2, { roar: true }],
      [3.6, { mood: 'weary' }],
      [6.4, { mood: 'dread' }],
      [8.6, { mood: 'glad' }],
    ],
  },
  {
    cast: ['siroman'],
    at: [0],
    look: -1,
    place: 'meadow',
    air: NIGHT,
    calm: true,
    long: 11.4,
    from: { x: 0.2, y: 2.2, z: 8, turn: 0.5, up: -0.5 },
    to: { x: 0.1, y: 1.5, z: 5.5, turn: -0.05, up: -0.2 },
    aside: 1,
    tall: 1.5,
    tune: 'meadow',
    bar: 4,
    lines: [
      [0.5, 4.6, 'У траві лежали семеро й гріли йому спину.'],
      [6.6, 10.9, 'Він не стояв тут сам. Жодної ночі.'],
    ],
    named: 2.4,
    note: 'Кінець шляху',
    cues: [
      [0.4, { mood: 'glad' }],
      [5.4, { mood: 'weary' }],
      [6.8, { mood: 'proud' }],
    ],
  },
];
