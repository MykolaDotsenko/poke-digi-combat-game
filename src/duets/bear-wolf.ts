import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { EASE, mix } from '../render/poses';
import { kid } from './gestures';
import { B, doze, snores, stretch } from './honey';
import { line, looks } from './news';

/** Somebody has to watch. They take turns, and neither of them has slept a minute. */
const grown = duet(
  'Хто кого вартує',
  740,
  {
    mood: [
      [0, 'calm'],
      [60, 'weary'],
      [280, 'calm'],
      [400, 'keen'],
      [560, 'glad'],
    ],
    sounds: [
      [40, 'yawn'],
      [120, 'snooze'],
      [210, 'snooze'],
      [300, 'huff'],
      [520, 'hum'],
      [620, 'grumble'],
    ],
    keys: line(
      740,
      EASE,
      [30, 60, stretch],
      [96, 270, doze],
      [300, 340, B.offer],
      [390, 540, mix(B.lift, { hips: [2, 0, 40], head: [6, 0, 34] })],
      [590, 650, B.nod],
    ),
    move: snores(96, 276),
    gaze: looks([284, 370], [560, 700]),
  },
  {
    way: [
      [150, 0],
      [200, 0.5],
      [300, 0.5],
      [340, 0],
    ],
    mood: [
      [0, 'keen'],
      [170, 'calm'],
      [330, 'awe'],
      [400, 'weary'],
      [560, 'glad'],
    ],
    sounds: [
      [70, 'huff'],
      [310, 'huff'],
      [430, 'snooze'],
      [500, 'snooze'],
      [580, 'whine'],
    ],
    keys: line(
      740,
      EASE,
      [60, 140, mix(B.lift, { hips: [2, 0, 40], head: [6, 0, 34] })],
      [200, 280, B.touch],
      [320, 360, B.shy],
      [410, 550, mix(doze, { hips: [-10, 0, 30] })],
      [570, 600, B.jolt],
      [630, 670, B.bow],
    ),
    move: snores(410, 554),
    gaze: looks([150, 340], [580, 710]),
  },
);
/** It is a contest in being terrible. The bees have hidden, out of politeness. */
const cub = duet<Whim>(
  'Хто страшніший',
  430,
  {
    mood: [
      [0, 'proud'],
      [60, 'rage'],
      [120, 'glad'],
      [230, 'rage'],
      [300, 'glad'],
    ],
    sounds: [
      [70, 'honk'],
      [230, 'growlup'],
      [310, 'giggle'],
    ],
    frames: [
      [0, {}],
      [56, { sq: 0.8 }],
      [72, { pitch: 54, br: 10, bl: 10, fr: 90, fl: 90, jaw: 0.9, nod: 10 }],
      [110, { pitch: 54, br: 10, bl: 10, fr: 90, fl: 90, jaw: 0.4, nod: 10 }],
      [150, { nod: 10 }],
      [216, { sq: 0.76 }],
      [232, { pitch: 60, y: 0.04, br: 6, bl: 6, fr: 110, fl: 110, jaw: 1, nod: 14, sq: 1.08 }],
      [280, { pitch: 60, y: 0.04, br: 6, bl: 6, fr: 110, fl: 110, jaw: 0.6, nod: 14 }],
      [320, kid.giggle],
      [370, kid.giggle],
      [430, {}],
    ],
  },
  {
    mood: [
      [0, 'keen'],
      [140, 'rage'],
      [200, 'proud'],
      [236, 'dread'],
      [310, 'glad'],
    ],
    sounds: [
      [78, 'yip'],
      [150, 'growlet'],
      [240, 'whine'],
      [320, 'giggle'],
    ],
    frames: [
      [0, {}],
      [76, { nod: 14, ear: 20 }],
      [130, { sq: 0.84 }],
      [150, { sq: 1.08, nod: 10, jaw: 0.8, tail: 40, ear: -20 }],
      [200, { sq: 1.08, nod: 10, jaw: 0.4, tail: 40, ear: -20 }],
      [238, { sq: 0.72, x: -0.12, ear: -50, tail: -30 }],
      [280, { sq: 0.8, x: -0.08, ear: -20 }],
      [326, kid.giggle],
      [370, kid.giggle],
      [430, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
