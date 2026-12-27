import type { Shot } from '../../tale/shot';
import { DAWN, NIGHT } from '../../tale/light';

/** The end of his road: half a dream is still a warm one. */
export const film: readonly Shot[] = [
  {
    cast: ['medobir', 'morana'],
    at: [-900, 950],
    place: 'forest',
    air: NIGHT,
    calm: true,
    long: 11,
    from: { x: 0.5, y: 1.4, z: 6.4, turn: 0.35, up: -0.4 },
    to: { x: 0.1, y: 1.8, z: 8.4, turn: -0.1, up: -0.7 },
    tall: 1.6,
    tune: 'forest',
    bar: 0,
    soft: true,
    lines: [
      [0.6, 4.4, 'Він міг забрати свій сон. Він відрізав від нього половину.'],
      [5.8, 10.2, 'Зима взяла її обома руками, як беруть шматок хліба.'],
    ],
    cues: [
      [0.4, { mood: null }],
      [4.8, { mood: 'glad' }],
      [8.4, { mood: 'weary' }],
    ],
  },
  {
    cast: ['medobir'],
    at: [0],
    look: 1,
    place: 'forest',
    air: DAWN,
    calm: true,
    long: 11.4,
    from: { x: 0.2, y: 2.3, z: 8.4, turn: -0.5, up: -0.6 },
    to: { x: 0.1, y: 1.6, z: 5.8, turn: 0.08, up: -0.2 },
    aside: 1,
    tall: 1.5,
    tune: 'meadow',
    bar: 4,
    lines: [
      [0.5, 4.8, 'А в березні ліс прокинувся від того, що хтось дуже солодко позіхнув.'],
      [6.6, 10.9, 'І за його слідами, один по одному, розквітали підсніжники.'],
    ],
    named: 2.4,
    note: 'Кінець шляху',
    cues: [
      [0.6, { roar: true }],
      [4.8, { mood: 'glad' }],
      [7.2, { mood: 'proud' }],
    ],
  },
];
