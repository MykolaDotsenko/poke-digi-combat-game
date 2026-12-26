import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';

/** There is room for one thunder god only, and it is decided by the moustache. */
const G = gestures(EASE);
const curl = mix(EASE, { chest: [6, 0, 16], head: [8, 0, -6], armF: [64, 4], foreF: [120], armN: [-6, 24], foreN: [50] });
const up = mix(EASE, { chest: [12, 0, 12], head: [24, 0, -8], armN: [170, 10], foreN: [8], handN: [-72], armF: [-8, 24], foreF: [34] });
const stroke = (t: number) => [0.05, -0.15 - 0.05 * Math.sin(t * 0.2), -0.1] as const;

const grown = duet(
  'Чиї вуса довші',
  600,
  {
    way: [
      [196, 0],
      [250, 0.55],
      [400, 0.55],
      [470, 0],
    ],
    mood: [
      [0, 'proud'],
      [150, 'keen'],
      [260, 'rage'],
      [340, 'awe'],
      [380, 'glad'],
    ],
    sounds: [
      [30, 'hum'],
      [170, 'far'],
      [344, 'far'],
      [384, 'cough'],
    ],
    keys: [
      [0, EASE],
      [28, curl],
      [96, curl],
      [130, G.aloof],
      [160, up],
      [190, up],
      [250, G.peer],
      [330, G.peer],
      [340, G.jolt],
      [366, G.jolt],
      [392, G.laugh],
      [430, G.laugh],
      [500, G.bow],
      [530, G.bow],
      [600, EASE],
    ],
    move(t, out) {
      bend(out, 8, 8 * span(t, [30, 38, 88, 98]) * Math.sin(t * 0.2));
      bend(out, 2, 3 * span(t, [390, 398, 422, 432]) * Math.sin(t * 0.8));
    },
    touch: [{ limb: 'armF', to: 'eyes', at: stroke, when: [18, 30, 90, 104] }],
    gaze: (t) => span(t, [96, 110, 124, 134]) + span(t, [200, 230, 560, 590]) * 0.9,
    show(k, { t, x }) {
      if (t > 160 && t < 192 && t % 5 === 0) k.fx.aura(x, 1.3, 1.6, 'thunder', false);
    },
  },
  {
    way: [
      [196, 0],
      [250, 0.55],
      [400, 0.55],
      [470, 0],
    ],
    mood: [
      [0, 'keen'],
      [80, 'proud'],
      [260, 'rage'],
      [340, 'awe'],
      [388, 'glad'],
    ],
    sounds: [
      [92, 'hum'],
      [186, 'far'],
      [342, 'rumble'],
      [420, 'hum'],
    ],
    keys: [
      [0, EASE],
      [30, G.peer],
      [70, G.peer],
      [94, curl],
      [150, curl],
      [178, up],
      [204, up],
      [250, G.peer],
      [330, G.peer],
      [341, G.jolt],
      [368, G.jolt],
      [398, G.laugh],
      [434, G.laugh],
      [500, G.bow],
      [530, G.bow],
      [600, EASE],
    ],
    move(t, out) {
      bend(out, 8, 8 * span(t, [94, 102, 144, 152]) * Math.sin(t * 0.2));
      bend(out, 2, 3 * span(t, [396, 404, 426, 436]) * Math.sin(t * 0.8 + 1));
    },
    touch: [{ limb: 'armF', to: 'eyes', at: stroke, when: [84, 96, 146, 160] }],
    gaze: (t) => span(t, [10, 30, 70, 88]) + span(t, [206, 230, 560, 590]) * 0.9,
    show(k, { t, x, d }) {
      if (t !== 340) return;
      // the sky has heard both of them and is tired of it
      k.fx.thunder(x + d * 1.5, 0.7);
      k.shake = Math.max(k.shake, 0.18);
      k.bolt = Math.max(k.bolt, 0.6);
    },
  },
);

/** Two idols, one meadow: whoever moves first is not a real one. */
const row = (late: number): Whim['frames'] => [
  [0, {}],
  [14 + late, { sq: 1.06, nod: 4 }],
  [150, { sq: 1.06, nod: 4 }],
  [168 + late, { sq: 1.05, nod: 4, look: 26 }],
  [190 + late, { sq: 1.05, nod: 4, look: 26 }],
  [204 + late, { sq: 1.06, nod: 4 }],
  [262, { sq: 1.06, nod: 4, roll: late ? 5 : 0 }],
  [282, { sq: 0.9, wing: 0.9, jaw: 0.8, nod: 12 }],
  [310 + late, { ...kid.giggle, wing: 0.7 }],
  [380, { ...kid.giggle, wing: 0.6 }],
  [440, {}],
];
const cub = duet<Whim>(
  'Хто перший кліпне',
  440,
  {
    mood: [
      [0, 'keen'],
      [168, 'awe'],
      [282, 'glad'],
    ],
    sounds: [
      [14, 'tock'],
      [168, 'creak'],
      [286, 'giggle'],
    ],
    frames: row(0),
    move: (t) => ({ roll: 6 * span(t, [310, 318, 370, 380]) * Math.sin(t * 0.5) }),
  },
  {
    mood: [
      [0, 'keen'],
      [180, 'awe'],
      [270, 'pain'],
      [284, 'glad'],
    ],
    sounds: [
      [20, 'tock'],
      [174, 'creak'],
      [270, 'sneeze'],
      [300, 'giggle'],
    ],
    frames: row(6),
    move: (t) => ({ roll: 6 * span(t, [316, 324, 370, 380]) * Math.sin(t * 0.5 + 2) }),
    show(k, { t, mouth: m, d }) {
      if (t === 272) k.fx.fleck({ x: m.x + d * 0.1, y: m.y, z: 0.1 }, 8, '#b98a52', 2, 5);
    },
  },
);
export default { grown, cub } satisfies Scenes;
