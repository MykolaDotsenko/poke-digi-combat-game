import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { EASE, mix } from '../render/poses';
import { kid } from './gestures';
import { B, hive, knocks, sip } from './honey';
import { line, looks } from './news';

/** Honey in winter is a stone. There is one warm person in the world, and he is polite. */
const grown = duet(
  'Відігрійте, будь ласка',
  720,
  {
    mood: [
      [0, 'weary'],
      [110, 'keen'],
      [300, 'awe'],
      [400, 'glad'],
    ],
    sounds: [
      [50, 'knockknock'],
      [80, 'grumble'],
      [330, 'pop'],
      [410, 'slurp'],
      [560, 'grumble'],
    ],
    keys: line(720, EASE, [46, 90, hive], [130, 320, B.give], [344, 376, B.peer], [404, 490, sip], [550, 620, B.bow]),
    move: knocks(48, 80),
    gaze: looks([110, 350], [500, 680]),
    show(k, { t, hand: h }) {
      if (t > 240 && t < 330 && t % 8 === 0) k.fx.spill(h.x, h.y, 1, 0.3);
      if (t > 410 && t < 480 && t % 16 === 0) k.fx.spill(h.x, h.y, 1, 0.3);
    },
  },
  {
    way: [
      [130, 0],
      [180, 0.6],
      [520, 0.6],
      [590, 0],
    ],
    mood: [
      [0, 'calm'],
      [140, 'keen'],
      [300, 'awe'],
      [420, 'glad'],
    ],
    sounds: [
      [150, 'puff'],
      [210, 'warm'],
      [300, 'steam'],
      [430, 'coo'],
      [600, 'rub'],
    ],
    keys: line(
      720,
      EASE,
      [90, 130, B.nod],
      [190, 320, mix(B.peer, { head: [-4, 0, -6], jaw: [-16], armN: [58, 10], foreN: [70] })],
      [350, 400, B.shy],
      [430, 500, sip],
      [590, 640, B.nod],
    ),
    gaze: looks([100, 400], [560, 690]),
    show(k, { t, mouth: m, d }) {
      if (t > 200 && t < 310 && t % 6 === 0) k.fx.glints(m.x + d * 0.3, m.y, 2, 0.5);
    },
  },
);
/** Very warm. Very round. It was clear after a minute how this would end. */
const cub = duet<Whim>(
  'Тепле пузо',
  430,
  {
    way: [
      [70, 0],
      [130, 1],
      [330, 1],
      [400, 0],
    ],
    mood: [
      [0, 'weary'],
      [150, 'glad'],
      [200, 'weary'],
      [340, 'glad'],
    ],
    sounds: [
      [30, 'yawn'],
      [140, 'huff'],
      [210, 'snooze'],
      [270, 'snooze'],
    ],
    frames: [
      [0, {}],
      [30, { nod: 20, jaw: 1, shut: 1 }],
      [60, {}],
      [140, { sq: 0.9 }],
      [180, kid.nap],
      [320, kid.nap],
      [350, {}],
      [430, {}],
    ],
  },
  {
    mood: [
      [0, 'calm'],
      [130, 'awe'],
      [210, 'glad'],
      [260, 'weary'],
      [350, 'glad'],
    ],
    sounds: [
      [134, 'peep'],
      [220, 'warm'],
      [300, 'snooze'],
      [370, 'giggle'],
    ],
    frames: [
      [0, {}],
      [132, { ear: 20, sq: 1.04 }],
      [170, kid.sit],
      [250, { ...kid.sit, nod: -16, shut: 1 }],
      [330, { ...kid.sit, nod: -16, shut: 1 }],
      [370, { nod: 10 }],
      [430, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
