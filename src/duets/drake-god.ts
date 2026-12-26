import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';

/** Somebody's belly rumbles, and both of them are sure it was the thunder. */
const G = gestures(EASE);
const belly = mix(EASE, {
  hips: [2, 0, 28],
  chest: [2, 0, 14],
  head: [-24, 0, -4],
  armN: [18, 10],
  foreN: [84],
  armF: [18, 10],
  foreF: [84],
});
const sky = mix(EASE, { chest: [8, 0, 12], head: [28, 0, -8], armF: [96, 20], foreF: [126] });

const grown = duet(
  'Це грім чи обід?',
  600,
  {
    mood: [
      [0, 'calm'],
      [44, 'awe'],
      [186, 'awe'],
      [216, 'calm'],
      [286, 'glad'],
      [430, 'proud'],
    ],
    sounds: [
      [40, 'grumble'],
      [186, 'grumble'],
      [300, 'rub'],
      [326, 'warm'],
      [440, 'puff'],
    ],
    keys: [
      [0, EASE],
      [44, sky],
      [92, sky],
      [116, G.nod],
      [176, EASE],
      [190, belly],
      [250, belly],
      [284, G.laugh],
      [318, G.laugh],
      [346, G.give],
      [440, G.give],
      [474, G.nod],
      [530, G.nod],
      [600, EASE],
    ],
    move(t, out) {
      bend(out, 2, 2.5 * span(t, [282, 290, 310, 320]) * Math.sin(t * 0.8));
      bend(out, 6, 10 * span(t, [196, 204, 240, 250]) * Math.sin(t * 0.2));
      bend(out, 9, 10 * span(t, [196, 204, 240, 250]) * Math.sin(t * 0.2 + 1));
    },
    gaze: (t) => span(t, [100, 116, 176, 188]) + span(t, [252, 270, 560, 590]) * 0.8,
    show(k, { t, hand, d }) {
      if (t > 346 && t < 440 && t % 7 === 0) k.fx.wisp({ x: hand.x + d * 0.05, y: hand.y + 0.08, z: hand.z }, 1, '#ffb066', 0, 0.7, 0.08);
    },
  },
  {
    way: [
      [336, 0],
      [404, 1.1],
      [496, 1.1],
      [570, 0],
    ],
    mood: [
      [0, 'calm'],
      [46, 'proud'],
      [186, 'awe'],
      [232, 'keen'],
      [286, 'glad'],
    ],
    sounds: [
      [60, 'far'],
      [118, 'hum'],
      [250, 'cough'],
      [420, 'hum'],
    ],
    keys: [
      [0, EASE],
      [48, mix(sky, { armF: [168, 10], foreF: [10] })],
      [90, mix(sky, { armF: [168, 10], foreF: [10] })],
      [120, G.lift],
      [166, G.lift],
      [192, sky],
      [220, G.peer],
      [250, G.peer],
      [286, G.laugh],
      [326, G.laugh],
      [404, G.give],
      [476, G.give],
      [500, G.bow],
      [524, EASE],
      [600, EASE],
    ],
    move(t, out) {
      bend(out, 2, 3 * span(t, [284, 292, 318, 328]) * Math.sin(t * 0.7 + 1));
    },
    gaze: (t) => span(t, [110, 124, 180, 190]) + span(t, [212, 226, 560, 586]) * 0.9,
  },
);

/** Fire and wood would like to be friends. They keep to the rules. */
const cub = duet<Whim>(
  'Не ближче ніж на крок',
  440,
  {
    mood: [
      [0, 'glad'],
      [76, 'awe'],
      [130, 'weary'],
      [196, 'keen'],
      [250, 'glad'],
    ],
    sounds: [
      [40, 'puff'],
      [150, 'coo'],
      [224, 'thud'],
      [300, 'giggle'],
    ],
    way: [
      [20, 0],
      [66, 0.8],
      [80, 0.8],
      [120, 0],
    ],
    frames: [
      [0, {}],
      [40, { bend: 8, nod: 10, jaw: 0.5, tail: -20 }],
      [78, { x: 0.05, sq: 0.94, nod: 4 }],
      [126, { sq: 0.86, nod: -16, tail: 14 }],
      [176, { sq: 0.86, nod: -16, tail: 14 }],
      [204, { yaw: 180, sq: 0.94, tail: -10 }],
      [236, { yaw: 180, sq: 0.94, tail: -36, look: -30 }],
      [330, { yaw: 180, sq: 0.94, tail: -36, look: -30, nod: 6 }],
      [360, { yaw: 360, nod: 8 }],
      [400, { ...kid.giggle, yaw: 360 }],
      [440, { yaw: 360 }],
    ],
    move: (t) => ({ wag: 14 * span(t, [230, 242, 320, 334]) * Math.sin(t * 0.14) }),
    show(k, { t, x, d }) {
      if (t > 236 && t < 330 && t % 9 === 0) k.fx.fleck({ x: x + d * 0.5, y: 0.4, z: 0.1 }, 1, '#ff9a3c', 0.7);
    },
  },
  {
    mood: [
      [0, 'glad'],
      [70, 'dread'],
      [140, 'awe'],
      [250, 'calm'],
      [330, 'glad'],
    ],
    sounds: [
      [72, 'creak'],
      [96, 'tock'],
      [262, 'hum'],
      [342, 'tock'],
    ],
    frames: [
      [0, {}],
      [40, { nod: 8, wing: 0.5 }],
      [70, { y: 0.12, wing: 1, jaw: 0.8, pitch: 10 }],
      [84, { x: -0.7, sq: 0.84, wing: 0.9, jaw: 0.6 }],
      [130, { x: -0.7, sq: 0.94, wing: 0.4, tilt: 12 }],
      [190, { x: -0.7, wing: 0.5, nod: 6 }],
      [250, { x: -0.4, wing: 0.6, nod: 6, shut: 0.4 }],
      [270, { x: -0.4, wing: 0.9, sq: 0.96, shut: 0.9, nod: 10 }],
      [326, { x: -0.4, wing: 0.9, sq: 0.96, shut: 0.9, nod: 10 }],
      [346, { y: 0.14, wing: 1, jaw: 0.7, sq: 1.06 }],
      [358, { sq: 0.86, wing: 0.7 }],
      [398, { ...kid.giggle, wing: 0.6 }],
      [440, {}],
    ],
    move: (t) => ({ roll: 6 * span(t, [264, 274, 316, 328]) * Math.sin(t * 0.12) }),
  },
);
export default { grown, cub } satisfies Scenes;
