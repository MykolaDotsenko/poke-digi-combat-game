import type { Shot } from '../../tale/shot';

/** The end of his road: the heart is not broken, and he remembers what he made last. */
export const film: readonly Shot[] = [
  {
    cast: ['svaroh', undefined, 'kordrak'],
    at: [-700],
    look: 1,
    third: [1900, 0, -1],
    place: 'forge',
    calm: true,
    long: 12,
    from: { x: 0.6, y: 1.9, z: 9.6, turn: 0.4, up: 0.4 },
    to: { x: 0.45, y: 1.55, z: 7, turn: -0.02, up: 0.2 },
    tall: 2,
    tune: 'forge',
    bar: 0,
    soft: true,
    lines: [
      [0.7, 4.8, 'Він приклав вухо до ковадла. Це був не брязкіт. Це був стукіт.'],
      [6.2, 11.2, '«То що, уламки віддавати?» — «Хай ростуть. Я зроблю завіси».'],
    ],
    cues: [
      [1.4, { mood: 'dread' }, 0],
      [4.8, { mood: 'glad' }, 0],
      [7, { mood: 'glad' }, 2],
      [9.2, { mood: 'proud' }, 0],
    ],
  },
  {
    cast: ['svaroh'],
    at: [0],
    look: 1,
    place: 'temple',
    calm: true,
    long: 11.6,
    from: { x: 0.2, y: 2.2, z: 8, turn: -0.5, up: -0.4 },
    to: { x: 0.1, y: 1.6, z: 5.4, turn: 0.05, up: 0.2 },
    aside: 1,
    tall: 2,
    tune: 'temple',
    bar: 4,
    lines: [
      [0.5, 4.4, 'У попелі лежала срібна стружка. З його клеймом.'],
      [6.8, 11, 'Перед самим сном він викував комусь серп.'],
    ],
    named: 2.4,
    note: 'Кінець шляху',
    cues: [
      [0.6, { mood: 'proud' }],
      [3, { mood: 'dread' }],
      [6.6, { mood: 'weary' }],
      [9.6, { mood: 'dread' }],
    ],
  },
];
