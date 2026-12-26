import type { Shot } from '../../tale/shot';

/** The end of his road: a sun for everybody, and one that somebody has already begun to spin. */
export const film: readonly Shot[] = [
  {
    cast: ['dazhboh', undefined, 'kordrak'],
    at: [-700],
    look: 1,
    third: [1700, 0, -1],
    place: 'meadow',
    calm: true,
    long: 12,
    from: { x: 0.6, y: 1.9, z: 9.6, turn: 0.4, up: 0.5 },
    to: { x: 0.35, y: 1.6, z: 6.6, turn: -0.02, up: 0.2 },
    tall: 2,
    tune: 'meadow',
    bar: 0,
    soft: true,
    lines: [
      [0.7, 4.4, 'Він розбив зайве сонце на зайчиків. Вистачило всім.'],
      [6.2, 11.2, '«І тобі, і супу твоєму! Не дякуй. Гаразд, трошки подякуй».'],
    ],
    cues: [
      [1.4, { roar: true }, 0],
      [4.8, { mood: 'glad' }, 2],
      [5.8, { mood: 'glad' }, 0],
      [9.4, { mood: 'proud' }, 0],
    ],
  },
  {
    cast: ['dazhboh'],
    at: [0],
    look: 1,
    place: 'temple',
    calm: true,
    long: 11.4,
    from: { x: 0.2, y: 2.2, z: 8.2, turn: -0.5, up: -0.4 },
    to: { x: 0.1, y: 1.5, z: 5.4, turn: 0.05, up: 0.2 },
    aside: 1,
    tall: 2,
    tune: 'temple',
    bar: 4,
    lines: [
      [0.5, 4.4, 'Одного зайчика бракувало. Його хтось тягнув за промінь.'],
      [6.8, 11, 'Золота нитка бігла до капища, під чиїсь терплячі руки.'],
    ],
    named: 2.4,
    note: 'Кінець шляху',
    cues: [
      [0.6, { mood: 'proud' }],
      [3.2, { mood: 'dread' }],
      [6.4, { mood: 'glad' }],
      [9.2, { roar: true }],
    ],
  },
];
