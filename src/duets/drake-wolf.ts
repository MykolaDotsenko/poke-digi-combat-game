import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { W } from './grey';

/** He has not slept for a long time. Somebody large takes the watch without being asked. */
const G = gestures(EASE);
const sleepy = mix(
  W.hug,
  { hips: [-18, 0, 26], spine: [-12], chest: [-16, 0, 8], head: [-34, 0, 4], armN: [8, 10], foreN: [24], armF: [14, 8], foreF: [22] },
  { squint: 1 },
);
const grown = duet(
  'Лягай, я постою',
  700,
  {
    way: [
      [210, 0],
      [270, 0.7],
      [560, 0.7],
      [640, 0],
    ],
    mood: [
      [0, 'calm'],
      [120, 'awe'],
      [240, 'glad'],
      [330, 'proud'],
      [560, 'glad'],
    ],
    sounds: [
      [60, 'grumble'],
      [280, 'steam'],
      [330, 'warm'],
      [580, 'coo'],
    ],
    keys: [
      [0, EASE],
      [70, G.peer],
      [160, G.peer],
      [200, G.nod],
      [280, G.offer],
      [330, G.offer],
      [370, G.lift],
      [540, G.lift],
      [580, G.bow],
      [620, G.bow],
      [700, EASE],
    ],
    gaze: (t) => span(t, [40, 58, 350, 370]) * 0.8 + span(t, [550, 568, 650, 668]) * 0.8,
    show(k, { t, x, d }) {
      if (t > 280 && t < 540 && t % 16 === 0) k.fx.embers(x + d * 0.7, 0.4, 2);
    },
  },
  {
    mood: [
      [0, 'weary'],
      [100, 'keen'],
      [150, 'weary'],
      [300, 'calm'],
      [500, 'awe'],
      [580, 'glad'],
    ],
    sounds: [
      [96, 'huff'],
      [360, 'snooze'],
      [430, 'snooze'],
      [496, 'yip'],
      [600, 'huff'],
    ],
    keys: [
      [0, EASE],
      [60, sleepy],
      [88, sleepy],
      [98, W.jolt],
      [120, W.lift],
      [170, sleepy],
      [196, W.lift],
      [250, W.aloof],
      [290, W.aloof],
      [340, sleepy],
      [480, sleepy],
      [496, W.jolt],
      [530, W.shy],
      [570, W.shy],
      [600, W.nod],
      [640, W.nod],
      [700, EASE],
    ],
    move: (t, out) => bend(out, 2, 3 * span(t, [340, 360, 470, 486]) * Math.sin(t * 0.07)),
    gaze: (t) => span(t, [100, 116, 150, 166]) * 0.7 + span(t, [560, 578, 650, 668]) * 0.8,
  },
);
/** The warmest place in the steppe has scales and does not mind. */
const cub = duet<Whim>(
  'Місце біля хвоста',
  430,
  {
    mood: [
      [0, 'calm'],
      [130, 'awe'],
      [210, 'glad'],
      [330, 'glad'],
    ],
    sounds: [
      [50, 'puff'],
      [150, 'grumble'],
      [240, 'coo'],
    ],
    frames: [
      [0, {}],
      [40, kid.sit],
      [130, kid.sit],
      [150, { ...kid.sit, look: 20, nod: 10 }],
      [200, { ...kid.sit, nod: -6 }],
      [240, kid.nap],
      [340, kid.nap],
      [380, { nod: 8 }],
      [430, {}],
    ],
    show(k, { t, x }) {
      if (t > 40 && t < 340 && t % 24 === 0) k.fx.embers(x, 0.4, 1);
    },
  },
  {
    way: [
      [30, 0],
      [110, 1.35],
      [340, 1.35],
      [410, 0],
    ],
    mood: [
      [0, 'weary'],
      [60, 'keen'],
      [130, 'awe'],
      [190, 'glad'],
    ],
    sounds: [
      [60, 'sniff'],
      [84, 'sniff'],
      [160, 'yip'],
      [250, 'snooze'],
      [350, 'yip'],
    ],
    frames: [
      [0, { sq: 0.94 }],
      [24, { sq: 0.9, ear: -20 }],
      [110, { nod: -10 }],
      [130, { yaw: 180, sq: 0.94 }],
      [150, { yaw: 360, sq: 0.92 }],
      [170, { yaw: 540, sq: 0.9 }],
      [190, { yaw: 720, sq: 0.84, br: 24, bl: 24 }],
      [236, { ...kid.nap, yaw: 720 }],
      [330, { ...kid.nap, yaw: 720 }],
      [350, { yaw: 720, nod: 14, ear: 30 }],
      [430, { yaw: 720 }],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
