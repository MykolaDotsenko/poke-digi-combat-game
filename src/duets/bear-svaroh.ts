import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { EASE, mix } from '../render/poses';
import { kid, laughs } from './gestures';
import { B, doze, seat } from './honey';
import { line, looks } from './news';
import { S } from './smith';

/** He measures him for a hoop with both arms. They do not meet, and he takes a second bear for it in his head. */
const grown = duet(
  'Знімає мірку',
  720,
  {
    mood: [
      [0, 'calm'],
      [120, 'awe'],
      [270, 'dread'],
      [380, 'weary'],
      [480, 'glad'],
    ],
    sounds: [
      [130, 'huff'],
      [290, 'grumble'],
      [384, 'huff'],
      [500, 'pop'],
      [600, 'grumble'],
    ],
    keys: line(
      720,
      EASE,
      [110, 250, mix(B.lift, { armN: [70, 80], foreN: [16], armF: [70, 80], foreF: [16] })],
      [280, 370, mix(B.lift, { chest: [18, 0, 10], armN: [84, 84], foreN: [10], armF: [84, 84], foreF: [10] }, { squint: 1 })],
      [388, 440, mix(doze, {}, { squint: 0.2 })],
      [490, 560, B.offer],
      [600, 650, B.nod],
    ),
    gaze: looks([90, 260], [450, 690]),
  },
  {
    way: [
      [130, 0],
      [180, 0.95],
      [370, 0.95],
      [430, 0],
    ],
    mood: [
      [0, 'keen'],
      [190, 'awe'],
      [300, 'keen'],
      [440, 'proud'],
      [560, 'glad'],
    ],
    sounds: [
      [70, 'clink'],
      [200, 'hum'],
      [320, 'cough'],
      [460, 'clank'],
      [580, 'laugh'],
    ],
    keys: line(
      720,
      S.ease,
      [60, 120, S.peer],
      [190, 260, mix(S.give, { armN: [70, 50], foreN: [10], armF: [70, 50], foreF: [10] })],
      [290, 360, mix(S.heed, { armN: [60, 60], foreN: [10], armF: [60, 60], foreF: [10] })],
      [440, 500, S.nod],
      [570, 630, S.laugh],
    ),
    move: laughs(570, 632),
    gaze: looks([40, 370], [430, 690]),
  },
);
/** It rings, it is round, and now it is dark in there. */
const cub = duet<Whim>(
  'Казанок на голові',
  430,
  {
    way: [
      [60, 0],
      [110, 1],
      [290, 1],
      [370, 0],
    ],
    mood: [
      [0, 'keen'],
      [130, 'awe'],
      [200, 'dread'],
      [300, 'glad'],
    ],
    sounds: [
      [60, 'sniff'],
      [130, 'knockknock'],
      [180, 'honk'],
      [240, 'thud'],
      [310, 'giggle'],
    ],
    frames: [
      [0, {}],
      [110, { nod: -16, bend: 6 }],
      [130, { nod: -34, bend: 10 }],
      [170, { nod: -34, bend: 10, sq: 0.94 }],
      [184, { nod: 20, sq: 1.06, look: 40 }],
      [204, { nod: 20, look: -40 }],
      [224, { nod: 20, look: 40 }],
      [242, seat],
      [300, { ...seat, jaw: 0.6, shut: 1 }],
      [360, { ...seat, jaw: 0.6, shut: 1 }],
      [430, {}],
    ],
  },
  {
    mood: [
      [0, 'proud'],
      [134, 'awe'],
      [200, 'keen'],
      [300, 'glad'],
    ],
    sounds: [
      [134, 'clink'],
      [190, 'clank'],
      [246, 'clink'],
      [320, 'laugh'],
    ],
    frames: [
      [0, {}],
      [130, { nod: 10 }],
      [140, { sq: 0.84, nod: -10 }],
      [186, { sq: 0.84, nod: -10 }],
      [200, { y: 0.12, sq: 1.08 }],
      [216, { sq: 0.86 }],
      [250, { tilt: 16 }],
      [320, kid.giggle],
      [370, kid.giggle],
      [430, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
