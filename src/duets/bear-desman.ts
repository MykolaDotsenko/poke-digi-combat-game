import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { EASE, mix } from '../render/poses';
import { KNEEL, kid } from './gestures';
import { B, hive, knocks, seat } from './honey';
import { line, looks } from './news';

/** One of the bees sings flat. She has heard it from the other side of the lake and has come because of it. */
const grown = duet(
  'Одна фальшує',
  700,
  {
    mood: [
      [0, 'calm'],
      [120, 'keen'],
      [330, 'awe'],
      [420, 'glad'],
    ],
    sounds: [
      [90, 'knockknock'],
      [110, 'hum'],
      [230, 'hum'],
      [340, 'pop'],
      [430, 'hum'],
      [560, 'grumble'],
    ],
    keys: line(
      700,
      EASE,
      [60, 130, hive],
      [160, 320, mix(B.offer, { hips: [-8, 0, 30] })],
      [344, 396, hive],
      [430, 520, B.lift],
      [560, 610, B.bow],
    ),
    move: knocks(88, 112),
    gaze: looks([150, 330], [400, 660]),
    show(k, { t, x, d, size }) {
      if (t === 344) k.fx.swarm(x + d * 0.3, 1.2 * size, 1, 0.3, 3);
      if (t > 420 && t < 520 && t % 20 === 0) k.fx.swarm(x + d * 0.3, 1.2 * size, 2, 0.5, 1.4);
    },
  },
  {
    feet: [...KNEEL],
    way: [
      [110, 0],
      [160, 0.75],
      [400, 0.75],
      [470, 0],
    ],
    mood: [
      [0, 'calm'],
      [130, 'keen'],
      [280, 'proud'],
      [420, 'glad'],
    ],
    sounds: [
      [120, 'tap'],
      [200, 'answer'],
      [290, 'answer'],
      [440, 'answer'],
      [560, 'tap'],
    ],
    keys: line(
      700,
      EASE,
      [160, 260, B.hark],
      [284, 330, B.heed],
      [370, 400, B.kneel],
      [440, 540, mix(B.lift, {}, { squint: 1 })],
      [570, 610, B.bow],
    ),
    gaze: looks([280, 380], [540, 670]),
  },
);
/** He makes the thud. She makes the ding. There will be a concert. */
const cub = duet<Whim>(
  'Гуп і дзень',
  430,
  {
    mood: [
      [0, 'proud'],
      [200, 'glad'],
    ],
    sounds: [
      [50, 'thud'],
      [110, 'thud'],
      [170, 'thud'],
      [230, 'thud'],
      [300, 'giggle'],
    ],
    frames: [
      [0, {}],
      [28, { y: 0.2, sq: 1.08 }],
      [50, { sq: 0.74, wide: 12 }],
      [88, { y: 0.2, sq: 1.08 }],
      [110, { sq: 0.74, wide: 12 }],
      [148, { y: 0.2, sq: 1.08 }],
      [170, { sq: 0.74, wide: 12 }],
      [208, { y: 0.2, sq: 1.08 }],
      [230, { sq: 0.74, wide: 12 }],
      [290, seat],
      [350, { ...seat, jaw: 0.6, shut: 1 }],
      [430, {}],
    ],
    show(k, { t, x }) {
      if (t % 60 === 50 && t < 240) k.fx.dust(x, 4, 0.7);
    },
  },
  {
    mood: [
      [0, 'keen'],
      [90, 'glad'],
    ],
    sounds: [
      [80, 'answer'],
      [140, 'answer'],
      [200, 'answer'],
      [256, 'answer'],
      [320, 'giggle'],
    ],
    frames: [
      [0, {}],
      [68, { nod: -4 }],
      [80, { nod: 24, sq: 1.06, ear: 20 }],
      [128, { nod: -4 }],
      [140, { nod: 24, sq: 1.06, ear: 20 }],
      [188, { nod: -4 }],
      [200, { nod: 24, sq: 1.06, ear: 20 }],
      [244, { nod: -4 }],
      [256, { nod: 24, sq: 1.06, ear: 20 }],
      [310, kid.giggle],
      [366, kid.giggle],
      [430, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
