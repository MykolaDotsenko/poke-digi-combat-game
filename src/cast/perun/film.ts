import type { Shot } from '../../tale/shot';

/** The end of his road: a thunder that stays where it is happy, and four who still sleep. */
export const film: readonly Shot[] = [
  {
    cast: ['perun', undefined, 'zivra'],
    at: [-700],
    look: 1,
    third: [1500, 0, -1],
    place: 'meadow',
    calm: true,
    long: 12,
    from: { x: 0.6, y: 1.9, z: 9.6, turn: -0.4, up: 0.6 },
    to: { x: 0.35, y: 1.6, z: 6.6, turn: 0, up: 0.2 },
    tall: 2,
    tune: 'meadow',
    bar: 0,
    soft: true,
    lines: [
      [0.7, 4, 'Він прийшов по грім, а знайшов малу, що від нього тікала.'],
      [6.4, 11.4, '«Тримай за два кроки від серця. І ніколи в кулаці».'],
    ],
    cues: [
      [1.8, { mood: 'dread' }, 2],
      [4.4, { mood: 'proud' }, 0],
      [6, { mood: 'glad' }, 0],
      [8.6, { mood: 'glad' }, 2],
      [9.6, { roar: true }, 2],
    ],
  },
  {
    cast: ['perun'],
    at: [0],
    look: 1,
    place: 'temple',
    calm: true,
    long: 11.4,
    from: { x: 0.2, y: 2.2, z: 8.2, turn: 0.5, up: -0.4 },
    to: { x: 0.1, y: 1.5, z: 5.4, turn: -0.05, up: 0.2 },
    aside: 1,
    tall: 2,
    tune: 'temple',
    bar: 4,
    lines: [
      [0.5, 4.2, 'Удома, на капищі, ще чотири ідоли.'],
      [6.8, 11, 'Один із них щойно підморгнув.'],
    ],
    named: 2.4,
    note: 'Кінець шляху',
    cues: [
      [0.6, { mood: 'proud' }],
      [3.2, { roar: true }],
      [6.4, { mood: 'dread' }],
      [9.4, { mood: 'glad' }],
    ],
  },
];
