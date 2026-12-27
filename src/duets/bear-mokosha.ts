import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import { gestures, kid, laughs } from './gestures';
import { B, seat, sip } from './honey';
import { line, looks } from './news';
import { poses } from '../cast/mokosha/poses';
import type { Shape } from '../render/body';

const M = gestures(poses.ease);
/** Paws are to be shown on both sides. On the second side there is the honey. */
const grown = duet(
  'Покажи лапи',
  720,
  {
    mood: [
      [0, 'calm'],
      [120, 'proud'],
      [280, 'dread'],
      [420, 'awe'],
      [520, 'glad'],
    ],
    sounds: [
      [120, 'huff'],
      [290, 'huff'],
      [330, 'slurp'],
      [450, 'hum'],
      [560, 'grumble'],
    ],
    keys: line(
      720,
      EASE,
      [110, 240, mix(B.give, { handN: [-30], handF: [-30] })],
      [284, 310, B.shy],
      [326, 370, sip],
      [400, 500, B.give],
      [556, 620, B.bow],
    ),
    gaze: looks([90, 280], [390, 690]),
  },
  {
    way: [
      [380, 0],
      [420, 0.7],
      [530, 0.7],
      [600, 0],
    ],
    mood: [
      [0, 'calm'],
      [90, 'keen'],
      [260, 'proud'],
      [400, 'calm'],
      [540, 'glad'],
    ],
    sounds: [
      [80, 'hum'],
      [270, 'pluck'],
      [430, 'harp'],
      [560, 'laugh'],
    ],
    keys: line(720, M.ease, [80, 130, M.offer], [160, 240, M.peer], [270, 350, M.aloof], [430, 520, M.reach], [560, 620, M.laugh]),
    move(t, out) {
      ((t: number, out: Shape) => bend(out, 5, 10 * span(t, [432, 440, 510, 520]) * Math.sin(t * 0.5)))(t, out);
      laughs(560, 622)(t, out);
    },
    gaze: looks([60, 270], [380, 690]),
  },
);
/** It was one thread. Now it is one thread, two paws, an ear, and a bee. */
const cub = duet<Whim>(
  'Нитка прилипла',
  430,
  {
    mood: [
      [0, 'keen'],
      [110, 'awe'],
      [200, 'dread'],
      [290, 'glad'],
    ],
    sounds: [
      [60, 'sniff'],
      [120, 'pop'],
      [180, 'honk'],
      [240, 'thud'],
      [300, 'giggle'],
    ],
    frames: [
      [0, {}],
      [60, { nod: -16 }],
      [110, seat],
      [130, { ...seat, fr: 90 }],
      [160, { ...seat, fr: 90, fl: 90 }],
      [190, { ...seat, fr: 120, fl: 90, tilt: 20 }],
      [220, { ...seat, fr: 110, fl: 110, tilt: -20 }],
      [242, { pitch: 20, sq: 0.8, wide: 16, fr: 60, fl: 60 }],
      [300, { ...seat, jaw: 0.6, shut: 1 }],
      [360, { ...seat, jaw: 0.6, shut: 1 }],
      [430, {}],
    ],
  },
  {
    mood: [
      [0, 'proud'],
      [130, 'dread'],
      [260, 'glad'],
    ],
    sounds: [
      [50, 'hum'],
      [140, 'pluck'],
      [250, 'hop'],
      [320, 'giggle'],
    ],
    frames: [
      [0, {}],
      [50, { nod: 12 }],
      [130, { nod: 12 }],
      [150, { yaw: 180, sq: 0.94 }],
      [200, { yaw: 540 }],
      [240, { yaw: 720, sq: 0.84 }],
      [258, { yaw: 720, y: 0.2 }],
      [276, { yaw: 720, sq: 0.86 }],
      [320, { ...kid.giggle, yaw: 720 }],
      [370, { ...kid.giggle, yaw: 720 }],
      [430, { yaw: 720 }],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
