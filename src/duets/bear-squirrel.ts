import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { EASE, mix } from '../render/poses';
import { kid, laughs } from './gestures';
import { B, hive, seat } from './honey';
import { line, looks, talks, Q, tale } from './news';

/** A nut for a spoon of honey is a fair price. By the end she has the nut, the honey and the spoon. */
const grown = duet(
  'Чесний обмін',
  720,
  {
    mood: [
      [0, 'calm'],
      [90, 'keen'],
      [260, 'glad'],
      [400, 'awe'],
      [500, 'glad'],
    ],
    sounds: [
      [60, 'huff'],
      [200, 'pop'],
      [330, 'hum'],
      [410, 'huff'],
      [520, 'grumble'],
    ],
    keys: line(
      720,
      EASE,
      [60, 120, B.nod],
      [180, 300, B.offer],
      [330, 380, hive],
      [406, 470, mix(B.give, { head: [-22, 0, -4] })],
      [516, 590, B.laugh],
      [630, 660, B.nod],
    ),
    move: laughs(516, 592),
    gaze: looks([40, 310], [480, 690]),
  },
  {
    way: [
      [190, 0],
      [230, 0.8],
      [300, 0.8],
      [340, 0],
    ],
    mood: [
      [0, 'keen'],
      [80, 'proud'],
      [240, 'glad'],
      [400, 'proud'],
      [560, 'glad'],
    ],
    sounds: [
      [70, 'chitter'],
      [130, 'chitter'],
      [244, 'gnaw'],
      [360, 'gnaw'],
      [430, 'tsk'],
      [560, 'giggle'],
    ],
    keys: line(
      720,
      EASE,
      [66, 160, tale],
      [232, 296, mix(Q.reach, { hips: [-12, 0, 22] })],
      [350, 410, mix(Q.nod, { armN: [66, 0], foreN: [122], armF: [70, 0], foreF: [118] })],
      [430, 490, Q.aloof],
      [556, 620, Q.laugh],
    ),
    move(t, out) {
      talks([64, 166])(t, out);
      laughs(556, 622)(t, out);
    },
    gaze: looks([50, 350], [540, 690]),
  },
);
/** The hollow has been taken. It is taken by honey, nuts, and now by a behind. */
const cub = duet<Whim>(
  'Комора переповнена',
  430,
  {
    mood: [
      [0, 'proud'],
      [110, 'awe'],
      [200, 'rage'],
      [290, 'glad'],
    ],
    sounds: [
      [60, 'pop'],
      [120, 'honk'],
      [210, 'huff'],
      [280, 'pop'],
      [320, 'giggle'],
    ],
    frames: [
      [0, {}],
      [60, { yaw: 180, sq: 0.84 }],
      [110, { yaw: 180, sq: 0.84, bend: 14 }],
      [150, { yaw: 180, sq: 1.08, x: 0.1 }],
      [200, { yaw: 180, sq: 0.84, bend: 14 }],
      [266, { yaw: 180, sq: 1.12, x: 0.12 }],
      [284, { ...seat, yaw: 360 }],
      [330, { ...seat, yaw: 360, jaw: 0.6, shut: 1 }],
      [380, { yaw: 360 }],
      [430, { yaw: 360 }],
    ],
  },
  {
    way: [
      [130, 0],
      [170, 0.8],
      [280, 0.8],
      [296, 0.3],
      [390, 0],
    ],
    mood: [
      [0, 'keen'],
      [110, 'glad'],
      [180, 'rage'],
      [290, 'glad'],
    ],
    sounds: [
      [50, 'chitter'],
      [180, 'huff'],
      [240, 'huff'],
      [284, 'hop'],
      [330, 'giggle'],
    ],
    frames: [
      [0, {}],
      [50, { bend: 20, jaw: 0.6 }],
      [110, { nod: 10 }],
      [176, { pitch: 40, fr: 80, fl: 80 }],
      [200, { pitch: 30, fr: 60, fl: 60 }],
      [260, { pitch: 44, fr: 90, fl: 90 }],
      [286, { ...kid.fly, y: 0.2 }],
      [304, kid.land],
      [330, kid.giggle],
      [380, kid.giggle],
      [430, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
