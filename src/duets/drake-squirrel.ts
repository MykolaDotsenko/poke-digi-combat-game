import { EASE } from '../render/poses';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { Q, hush, line, looks, tale, talks } from './news';

/** She tells him everything. He listens to everything. Nobody has ever done that before, and she runs out of words. */
const G = gestures(EASE);
const grown = duet(
  'Усе вислухав',
  720,
  {
    mood: [
      [0, 'calm'],
      [130, 'awe'],
      [400, 'calm'],
      [470, 'glad'],
    ],
    sounds: [
      [60, 'grumble'],
      [230, 'puff'],
      [420, 'steam'],
      [560, 'coo'],
    ],
    keys: line(
      720,
      EASE,
      [80, 200, G.peer],
      [230, 260, G.nod],
      [290, 380, G.peer],
      [410, 440, G.nod],
      [480, 560, G.offer],
      [610, 660, G.bow],
    ),
    gaze: looks([40, 690]),
  },
  {
    way: [
      [60, 0],
      [96, 0.6],
      [560, 0.6],
      [640, 0],
    ],
    mood: [
      [0, 'keen'],
      [100, 'glad'],
      [330, 'weary'],
      [410, 'awe'],
      [520, 'glad'],
    ],
    sounds: [
      [104, 'chitter'],
      [160, 'chitter'],
      [216, 'whisper'],
      [286, 'chitter'],
      [346, 'huff'],
      [420, 'gasp'],
      [540, 'chirr'],
    ],
    keys: line(
      720,
      EASE,
      [100, 200, tale],
      [216, 270, hush],
      [290, 330, tale],
      [350, 396, Q.hug],
      [424, 470, Q.shy],
      [520, 580, Q.lift],
      [620, 660, Q.nod],
    ),
    move: talks([98, 206], [214, 274], [286, 334]),
    gaze: looks([90, 342], [410, 690]),
  },
);
/** She runs round him three times before he has turned his head once. */
const cub = duet<Whim>(
  'Я тут! А тепер тут!',
  430,
  {
    mood: [
      [0, 'calm'],
      [120, 'awe'],
      [270, 'glad'],
    ],
    sounds: [
      [60, 'grumble'],
      [200, 'puff'],
      [300, 'giggle'],
    ],
    frames: [
      [0, {}],
      [80, { look: 34 }],
      [150, { look: 34, nod: 6 }],
      [210, { look: -34, nod: 6 }],
      [260, { nod: 8 }],
      [306, kid.giggle],
      [356, kid.giggle],
      [430, {}],
    ],
  },
  {
    way: [
      [30, 0],
      [70, 1.1],
      [120, 0.3],
      [170, 1.1],
      [220, 0.4],
      [330, 0.4],
      [400, 0],
    ],
    mood: [
      [0, 'glad'],
      [220, 'proud'],
      [290, 'glad'],
    ],
    sounds: [
      [30, 'hop'],
      [76, 'chitter'],
      [124, 'chitter'],
      [176, 'chitter'],
      [230, 'pant'],
      [310, 'giggle'],
    ],
    frames: [
      [0, {}],
      [50, { ...kid.fly, y: 0.24 }],
      [72, { ...kid.land, jaw: 0.6 }],
      [98, { ...kid.fly, y: 0.2, yaw: 180 }],
      [122, { sq: 0.86, yaw: 360, jaw: 0.6 }],
      [148, { ...kid.fly, y: 0.24, yaw: 360 }],
      [172, { ...kid.land, yaw: 360, jaw: 0.6 }],
      [222, { yaw: 360, sq: 0.8, jaw: 0.5 }],
      [310, { ...kid.giggle, yaw: 360 }],
      [360, { ...kid.giggle, yaw: 360 }],
      [430, { yaw: 360 }],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
