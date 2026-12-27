import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { EASE, mix } from '../render/poses';
import { gestures, kid, laughs } from './gestures';
import { B, hive } from './honey';
import { line, looks } from './news';
import { poses } from '../cast/veles/poses';

const ROAR = {
    hips: [8, 0, 24],
    spine: [8],
    chest: [14, 0, 10],
    head: [28, 0, -12],
    jaw: [-30],
    armN: [104, 60],
    foreN: [40],
    handN: [20],
    armF: [108, 60],
    foreF: [40],
    handF: [20],
  } as const,
  V = gestures(poses.ease),
  roar = mix(EASE, ROAR);
/** Whose coat is it? Each of them roars once, so that it can decide for itself. It has gone to sleep. */
const grown = duet(
  'Чия шуба',
  740,
  {
    mood: [
      [0, 'calm'],
      [100, 'keen'],
      [300, 'proud'],
      [400, 'awe'],
      [520, 'glad'],
    ],
    sounds: [
      [110, 'huff'],
      [310, 'growlup'],
      [420, 'hum'],
      [540, 'grumble'],
    ],
    keys: line(740, EASE, [90, 150, B.peer], [300, 360, roar], [410, 470, hive], [530, 600, B.laugh], [640, 680, B.bow]),
    move: laughs(530, 602),
    gaze: looks([60, 400], [480, 710]),
    show(k, { t, x }) {
      if (t === 308) {
        k.fx.dust(x, 9, 1.2);
        k.shake = Math.max(k.shake, 0.12);
      }
    },
  },
  {
    mood: [
      [0, 'keen'],
      [170, 'proud'],
      [320, 'awe'],
      [420, 'glad'],
    ],
    sounds: [
      [50, 'chuckle'],
      [190, 'snort'],
      [330, 'scratch'],
      [450, 'pluck'],
      [560, 'chuckle'],
    ],
    keys: line(
      740,
      V.ease,
      [40, 110, V.offer],
      [180, 250, mix(poses.ease, ROAR)],
      [320, 370, V.jolt],
      [440, 500, V.peer],
      [550, 610, V.laugh],
      [650, 680, V.nod],
    ),
    move: laughs(550, 612, 1),
    gaze: looks([30, 180], [260, 710]),
    show(k, { t, x }) {
      if (t === 188) k.fx.leaves(x, 1.6, 9, 2.4);
    },
  },
);
/** One of them is sitting on the other, and the other is of the opinion that he is a riddle. */
const cub = duet<Whim>(
  'Гриб чи пеньок',
  430,
  {
    way: [
      [60, 0],
      [120, 1],
      [260, 1],
      [290, 0.4],
      [390, 0],
    ],
    mood: [
      [0, 'weary'],
      [150, 'glad'],
      [200, 'awe'],
      [300, 'glad'],
    ],
    sounds: [
      [40, 'yawn'],
      [140, 'huff'],
      [204, 'honk'],
      [270, 'hop'],
      [330, 'giggle'],
    ],
    frames: [
      [0, {}],
      [40, { nod: 20, jaw: 1, shut: 1 }],
      [120, { yaw: 180 }],
      [146, { yaw: 180, sq: 0.8, wide: 10 }],
      [196, { yaw: 180, sq: 0.8, wide: 10, shut: 1 }],
      [210, { yaw: 180, y: 0.1, ear: 30 }],
      [262, { yaw: 300, sq: 0.9 }],
      [276, { yaw: 360, y: 0.22 }],
      [296, { yaw: 360, sq: 0.8 }],
      [330, { ...kid.giggle, yaw: 360 }],
      [376, { ...kid.giggle, yaw: 360 }],
      [430, { yaw: 360 }],
    ],
  },
  {
    mood: [
      [0, 'calm'],
      [146, 'awe'],
      [200, 'rage'],
      [300, 'glad'],
    ],
    sounds: [
      [150, 'peep'],
      [200, 'cough'],
      [320, 'giggle'],
    ],
    frames: [
      [0, {}],
      [140, { nod: 6 }],
      [152, { sq: 0.72, wide: 10 }],
      [190, { sq: 0.7, wide: 10 }],
      [208, { sq: 1.1, nod: 14, jaw: 0.7 }],
      [260, { nod: 8 }],
      [320, kid.giggle],
      [370, kid.giggle],
      [430, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
