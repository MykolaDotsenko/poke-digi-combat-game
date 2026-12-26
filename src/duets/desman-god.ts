import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid, KNEEL } from './gestures';

/** She knocks on the floor. Far above something knocks back, and he is as surprised as she is. */
const G = gestures(EASE);
const knock = mix(G.kneel, { armN: [72, 8], foreN: [20], handN: [-30] });
const sky = mix(EASE, { chest: [10, 0, 12], head: [26, 0, -8], armN: [168, 12], foreN: [10], handN: [-70], armF: [-6, 24], foreF: [36] });

const grown = duet(
  'Луна згори',
  620,
  {
    mood: [
      [0, 'calm'],
      [60, 'keen'],
      [196, 'awe'],
      [300, 'keen'],
      [380, 'awe'],
      [420, 'glad'],
    ],
    sounds: [
      [70, 'tap'],
      [86, 'tap'],
      [320, 'tap'],
      [336, 'tap'],
      [352, 'tap'],
      [470, 'giggle'],
    ],
    keys: [
      [0, EASE],
      [50, G.kneel],
      [66, knock],
      [92, knock],
      [120, G.hark],
      [184, G.hark],
      [204, G.heed],
      [290, G.heed],
      [316, knock],
      [358, knock],
      [384, G.heed],
      [430, G.heed],
      [476, G.laugh],
      [520, G.laugh],
      [620, EASE],
    ],
    feet: [...KNEEL],
    move(t, out) {
      const beat = (at: number) => span(t, [at - 6, at, at + 1, at + 7]);
      bend(out, 5, -16 * (beat(70) + beat(86) + beat(320) + beat(336) + beat(352)));
      bend(out, 2, 2.5 * span(t, [474, 482, 510, 522]) * Math.sin(t * 0.8));
    },
    gaze: (t) => span(t, [200, 216, 290, 306]) + span(t, [430, 450, 580, 610]) * 0.8,
    show(k, { t, x, d }) {
      if ([70, 86, 320, 336, 352].includes(t)) k.fx.shock(x + d * 0.7, 0.05, '#ff9acb', 0.9, 0.5, true);
    },
  },
  {
    mood: [
      [0, 'calm'],
      [90, 'awe'],
      [200, 'awe'],
      [262, 'keen'],
      [380, 'proud'],
      [440, 'glad'],
    ],
    sounds: [
      [130, 'far'],
      [146, 'far'],
      [262, 'cough'],
      [378, 'far'],
      [394, 'far'],
      [410, 'far'],
      [500, 'hum'],
    ],
    keys: [
      [0, EASE],
      [88, G.peer],
      [128, G.peer],
      [138, G.jolt],
      [168, mix(G.lift, { head: [30, 0, -8] })],
      [226, mix(G.lift, { head: [30, 0, -8] })],
      [260, G.shy],
      [296, G.nod],
      [350, G.nod],
      [376, sky],
      [424, sky],
      [476, G.laugh],
      [520, G.laugh],
      [620, EASE],
    ],
    move(t, out) {
      bend(out, 2, 3 * span(t, [474, 482, 510, 522]) * Math.sin(t * 0.7 + 1));
    },
    gaze: (t) => span(t, [60, 86, 126, 138]) + span(t, [236, 256, 360, 372]) + span(t, [430, 452, 580, 610]) * 0.8,
    show(k, { t, x }) {
      if ([378, 394, 410].includes(t)) {
        k.fx.shock(x, 3, '#ffe27a', 0.8, 0.3);
        k.bolt = Math.max(k.bolt, 0.2);
      }
    },
  },
);

/** Knock, knock. Who is inside? Nobody has ever asked him that. */
const cub = duet<Whim>(
  'Чи є хто вдома?',
  440,
  {
    way: [
      [16, 0],
      [76, 1.6],
      [330, 1.6],
      [400, 0],
    ],
    mood: [
      [0, 'keen'],
      [130, 'awe'],
      [220, 'awe'],
      [270, 'glad'],
    ],
    sounds: [
      [96, 'tap'],
      [110, 'tap'],
      [196, 'tap'],
      [280, 'giggle'],
    ],
    frames: [
      [0, {}],
      [84, { bend: 8, nod: 8 }],
      [96, { x: 0.15, fr: 80, bend: 12 }],
      [103, { fr: 50, bend: 12 }],
      [110, { x: 0.15, fr: 80, bend: 12 }],
      [130, { nod: 4, tilt: 24, x: 0.1 }],
      [172, { nod: 4, tilt: 24, x: 0.1 }],
      [196, { x: 0.15, fr: 80, bend: 12 }],
      [222, { x: -0.1, sq: 0.8, ear: -20, shut: 0.6 }],
      [250, { nod: 10 }],
      [276, kid.giggle],
      [326, kid.giggle],
      [440, {}],
    ],
    show(k, { t, x, d }) {
      if (t === 96 || t === 110 || t === 196) k.fx.shock(x + d * 0.4, 0.6, '#ff9acb', 0.4, 0.3);
    },
  },
  {
    mood: [
      [0, 'calm'],
      [98, 'awe'],
      [150, 'keen'],
      [204, 'glad'],
    ],
    sounds: [
      [97, 'tock'],
      [111, 'tock'],
      [150, 'creak'],
      [197, 'tock'],
      [210, 'rumble'],
      [288, 'giggle'],
    ],
    frames: [
      [0, {}],
      [94, {}],
      [98, { x: -0.05, roll: 6, sq: 0.98 }],
      [106, {}],
      [112, { x: -0.05, roll: 6, sq: 0.98 }],
      [134, { nod: -24, wing: 0.4 }],
      [170, { nod: -24, wing: 0.5, tilt: 16 }],
      [194, { nod: -10, wing: 0.3 }],
      [212, { sq: 1.1, y: 0.1, wing: 1, jaw: 1, nod: 16 }],
      [232, { sq: 0.9, wing: 0.7, jaw: 0.6 }],
      [280, { ...kid.giggle, wing: 0.6 }],
      [340, { ...kid.giggle, wing: 0.5 }],
      [440, {}],
    ],
    show(k, { t, x }) {
      if (t === 212) k.fx.shock(x, 0.7, '#ffe27a', 0.7, 0.3);
    },
  },
);
export default { grown, cub } satisfies Scenes;
