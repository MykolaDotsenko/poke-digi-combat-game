import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { poses } from '../cast/veles/poses';
import { W, they } from './grey';

/** The old shepherd counts his wolves in the evening. The number is right. It is only the wolf who thinks it is not. */
const V = gestures(poses.ease),
  COUNT = [130, 158, 186, 214, 242, 270, 298, 350];
const point = mix(poses.rests, { chest: [-4, 0, 14], head: [14, 8, -10], armF: [92, 8], foreF: [30], handF: [-10] });
const grown = duet(
  'Пастух рахує',
  700,
  {
    mood: [
      [0, 'keen'],
      [120, 'calm'],
      [350, 'proud'],
      [440, 'keen'],
      [530, 'glad'],
    ],
    sounds: [[60, 'hum'], ...COUNT.map((t) => [t, 'tock'] as const), [450, 'hum'], [540, 'chuckle']],
    keys: [
      [0, V.ease],
      [40, poses.rests],
      [90, poses.rests],
      [122, point],
      [310, point],
      [346, V.nod],
      [390, V.nod],
      [430, V.peer],
      [500, V.peer],
      [540, V.laugh],
      [584, V.laugh],
      [620, V.bow],
      [644, V.bow],
      [700, V.ease],
    ],
    move(t, out) {
      for (const a of COUNT) bend(out, 3, -5 * span(t, [a - 6, a, a + 1, a + 12]));
      bend(out, 2, 3 * span(t, [538, 546, 580, 590]) * Math.sin(t * 0.8));
    },
    gaze: (t) => span(t, [330, 348, 660, 678]) * 0.8,
    show(k, { t, x, d }) {
      if (COUNT.includes(t)) k.fx.leaves(x + d * 0.6, 2, 2, 1);
    },
  },
  {
    mood: [
      [0, 'calm'],
      [150, 'keen'],
      [350, 'awe'],
      [420, 'weary'],
      [500, 'awe'],
      [570, 'glad'],
    ],
    sounds: [
      [140, 'huff'],
      [360, 'yip'],
      [480, 'answer'],
      [590, 'huff'],
    ],
    keys: [
      [0, EASE],
      [110, W.aloof],
      [160, W.aloof],
      [200, W.peer],
      [330, W.peer],
      [352, W.jolt],
      [380, W.jolt],
      [420, W.shy],
      [456, W.shy],
      [490, mix(EASE, { head: [12, 0, 34] })],
      [550, mix(EASE, { head: [12, 0, 34] })],
      [600, W.bow],
      [644, W.bow],
      [700, EASE],
    ],
    gaze: (t) => span(t, [180, 198, 440, 456]) * 0.8 + span(t, [576, 594, 656, 674]) * 0.8,
    show: (k, s) => they(k, s, 120, 640, 7),
  },
);
/** It has a hat, it is soft, and it was asleep. */
const cub = duet<Whim>(
  'Гриб гарчить',
  430,
  {
    mood: [
      [0, 'weary'],
      [120, 'rage'],
      [220, 'keen'],
      [290, 'glad'],
    ],
    sounds: [
      [20, 'snooze'],
      [128, 'snort'],
      [150, 'hum'],
      [310, 'chuckle'],
    ],
    frames: [
      [0, {}],
      [30, kid.nap],
      [110, kid.nap],
      [128, { sq: 1.1, nod: 14, wing: 0.6 }],
      [170, { sq: 1.04, look: 16, nod: 6 }],
      [220, { nod: 14, tilt: 14, x: 0.1 }],
      [270, { nod: 8 }],
      [310, kid.giggle],
      [356, kid.giggle],
      [430, {}],
    ],
  },
  {
    way: [
      [30, 0],
      [90, 1.2],
      [136, 1.2],
      [160, 0.3],
      [350, 0.3],
      [410, 0],
    ],
    mood: [
      [0, 'keen'],
      [128, 'dread'],
      [200, 'awe'],
      [290, 'glad'],
    ],
    sounds: [
      [60, 'sniff'],
      [86, 'sniff'],
      [112, 'lick'],
      [134, 'yip'],
      [320, 'giggle'],
    ],
    frames: [
      [0, {}],
      [40, { nod: -16, bend: -6 }],
      [96, { nod: -10, tilt: 16 }],
      [114, { x: 0.1, nod: -4, jaw: 0.4 }],
      [128, { nod: 6, ear: -50 }],
      [142, { ...kid.fly, y: 0.4, ear: -70 }],
      [162, kid.land],
      [210, { sq: 0.8, nod: 6, ear: -30 }],
      [260, { nod: 8, tilt: -14, ear: 30 }],
      [320, kid.giggle],
      [364, kid.giggle],
      [430, {}],
    ],
    show(k, { t, x }) {
      if (t === 162) k.fx.dust(x, 5, 0.7);
    },
  },
);
export default { grown, cub } satisfies Scenes;
