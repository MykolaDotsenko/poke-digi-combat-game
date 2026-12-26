import { EASE, mix } from '../render/poses';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { kid } from './gestures';
import { Q, line, looks, read, talks } from './news';
import { W, nose, they } from './grey';

/** A letter for him, from those who are not here. She has not read it. She says so twice. */
const grown = duet(
  'Лист від сімох',
  720,
  {
    way: [
      [120, 0],
      [160, 0.6],
      [330, 0.6],
      [380, 0],
    ],
    mood: [
      [0, 'keen'],
      [110, 'proud'],
      [260, 'dread'],
      [400, 'awe'],
      [560, 'glad'],
    ],
    sounds: [
      [50, 'tube'],
      [170, 'chitter'],
      [270, 'tsk'],
      [420, 'gasp'],
      [600, 'chirr'],
    ],
    keys: line(
      720,
      EASE,
      [50, 110, read],
      [164, 240, Q.offer],
      [266, 320, Q.aloof],
      [400, 520, Q.sneak],
      [570, 620, Q.lift],
      [650, 676, Q.bow],
    ),
    move: talks([166, 244]),
    gaze: looks([140, 262], [380, 700]),
  },
  {
    mood: [
      [0, 'calm'],
      [180, 'keen'],
      [330, 'awe'],
      [480, 'weary'],
      [580, 'glad'],
    ],
    sounds: [
      [190, 'sniff'],
      [220, 'sniff'],
      [350, 'whine'],
      [440, 'howling'],
      [600, 'huff'],
    ],
    keys: line(
      720,
      EASE,
      [80, 150, W.peer],
      [180, 230, nose],
      [250, 280, W.reach],
      [320, 400, mix(read, { head: [-20, 0, -4] })],
      [436, 500, mix(W.lift, { head: [44, 0, -8], jaw: [-24] })],
      [560, 610, W.shy],
      [650, 680, W.nod],
    ),
    gaze: looks([60, 300], [540, 700]),
    show: (k, s) => they(k, s, 420, 640, 7),
  },
);
/** He has been told not to chase squirrels. Nobody has told her not to be chased. */
const cub = duet<Whim>(
  'Ти не ганяєш? А чого?',
  430,
  {
    way: [
      [60, 0],
      [96, 0.7],
      [150, 0],
      [200, 0.7],
      [250, 0],
    ],
    mood: [
      [0, 'proud'],
      [110, 'keen'],
      [270, 'glad'],
    ],
    sounds: [
      [60, 'hop'],
      [100, 'chitter'],
      [200, 'chitter'],
      [310, 'giggle'],
    ],
    frames: [
      [0, {}],
      [76, { ...kid.fly, y: 0.24 }],
      [98, { yaw: 180, tail: 20, look: 30 }],
      [130, { yaw: 180, tail: 40, look: 30 }],
      [154, { yaw: 360, sq: 0.86 }],
      [180, { ...kid.fly, y: 0.24, yaw: 360 }],
      [202, { yaw: 540, tail: 20, look: 30 }],
      [234, { yaw: 540, tail: 40, look: 30 }],
      [262, { yaw: 720, sq: 0.86 }],
      [310, { ...kid.giggle, yaw: 720 }],
      [360, { ...kid.giggle, yaw: 720 }],
      [430, { yaw: 720 }],
    ],
  },
  {
    mood: [
      [0, 'keen'],
      [100, 'dread'],
      [214, 'awe'],
      [270, 'glad'],
    ],
    sounds: [
      [90, 'whine'],
      [160, 'whine'],
      [224, 'yip'],
      [320, 'pant'],
    ],
    frames: [
      [0, {}],
      [90, { sq: 0.84, nod: 10, ear: -30, br: 20, bl: 20 }],
      [190, { sq: 0.8, nod: 10, ear: -30, br: 24, bl: 24, wag: 10 }],
      [222, { y: 0.26, jaw: 0.7, ear: 40 }],
      [240, { pitch: -18, nod: 20, fr: 60, fl: 60, tail: 50, jaw: 0.6 }],
      [320, { pitch: -18, nod: 20, fr: 60, fl: 60, tail: 50, jaw: 0.6 }],
      [430, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
