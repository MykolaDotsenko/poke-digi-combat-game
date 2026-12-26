import type { Shot } from '../../tale/shot';

/** The end of his road: a promise not to sleep, and a morning with one sun too many. */
export const film: readonly Shot[] = [
  {
    cast: ['veles', undefined, 'tykhovii'],
    at: [-700],
    look: 1,
    third: [1500, 0, -1],
    place: 'mere',
    calm: true,
    long: 12,
    from: { x: 0.6, y: 1.9, z: 9.6, turn: 0.4, up: 0.5 },
    to: { x: 0.35, y: 1.6, z: 6.6, turn: -0.02, up: 0.2 },
    tall: 2,
    tune: 'mere',
    bar: 0,
    soft: true,
    lines: [
      [0.7, 4.2, 'Серед літа пішов сніг. Теплий, від якого злипаються очі.'],
      [6.2, 11.2, '«Хто засне, той програв. Моя черга: без рук, без ніг, а двері відчиняє?»'],
    ],
    cues: [
      [1.8, { mood: 'weary' }, 2],
      [3.4, { mood: 'weary' }, 0],
      [5.6, { mood: 'glad' }, 0],
      [8.8, { mood: 'glad' }, 2],
      [10, { mood: 'proud' }, 0],
    ],
  },
  {
    cast: ['veles'],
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
      [0.5, 4.4, 'Він не заснув. А вранці над капищем зійшло сонце.'],
      [6.8, 11, 'І ще одне, трохи менше. Воно сміялося.'],
    ],
    named: 2.4,
    note: 'Кінець шляху',
    cues: [
      [0.6, { mood: 'weary' }],
      [3.2, { roar: true }],
      [6.4, { mood: 'dread' }],
      [9.4, { mood: 'glad' }],
    ],
  },
];
