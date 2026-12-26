import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { KNEEL, gestures, kid } from './gestures';
import { W, they } from './grey';

/** She taps out how his pack walks. Six are even, and one of them is late, always by the same half a beat. */
const G = gestures(EASE),
  WALK = [140, 156, 172, 188, 204, 220, 246],
  AGAIN = [420, 436, 452, 468, 484, 500, 526];
const down = (t: number, at: readonly number[]) => Math.min(0.2, ...at.map((a) => (0.2 * Math.abs(t - a)) / 7));
const grown = duet(
  'Сьомий накульгує',
  700,
  {
    feet: [...KNEEL],
    mood: [
      [0, 'calm'],
      [100, 'keen'],
      [260, 'awe'],
      [410, 'keen'],
      [550, 'glad'],
    ],
    sounds: [[60, 'listen'], ...[...WALK, ...AGAIN].map((t) => [t, 'tap'] as const), [560, 'giggle']],
    keys: [
      [0, EASE],
      [44, G.kneel],
      [70, G.hark],
      [110, G.hark],
      [130, G.kneel],
      [256, G.kneel],
      [290, G.heed],
      [390, G.heed],
      [412, G.kneel],
      [534, G.kneel],
      [570, G.heed],
      [630, G.heed],
      [700, EASE],
    ],
    touch: [
      { limb: 'armN', to: 'floor', at: (t) => [0.62, 0.14 + down(t, WALK), 0.24], when: [112, 132, 252, 270] },
      { limb: 'armN', to: 'floor', at: (t) => [0.62, 0.14 + down(t, AGAIN), 0.24], when: [394, 414, 532, 552] },
    ],
    gaze: (t) => span(t, [270, 288, 390, 406]) * 0.8 + span(t, [550, 568, 650, 668]) * 0.8,
    show(k, { t, x, d }) {
      if (WALK.includes(t) || AGAIN.includes(t)) k.fx.toll(x + d * 0.66, 0.05, t === 246 || t === 526 ? 1.5 : 0.9, 2, true);
    },
  },
  {
    mood: [
      [0, 'calm'],
      [146, 'keen'],
      [246, 'awe'],
      [330, 'weary'],
      [440, 'awe'],
      [540, 'glad'],
    ],
    sounds: [
      [262, 'whine'],
      [330, 'huff'],
      [560, 'answer'],
      [640, 'huff'],
    ],
    keys: [
      [0, EASE],
      [130, W.nod],
      [180, W.peer],
      [240, W.peer],
      [252, W.jolt],
      [280, W.jolt],
      [330, W.shy],
      [390, W.shy],
      [430, mix(EASE, { head: [14, 0, 20] })],
      [540, mix(EASE, { head: [14, 0, 20] })],
      [590, W.bow],
      [634, W.bow],
      [700, EASE],
    ],
    move(t, out) {
      // his foot knows it before he does
      for (const a of AGAIN) bend(out, 3, -5 * span(t, [a - 6, a, a + 1, a + 10]));
    },
    gaze: (t) => span(t, [40, 58, 420, 436]) * 0.8 + span(t, [580, 598, 650, 668]) * 0.8,
    show: (k, s) => they(k, s, 430, 610, 4),
  },
);
/** Two noses under one blanket of grass. One of them never saw her come. */
const cub = duet<Whim>(
  'Хто це пирхає?',
  420,
  {
    mood: [
      [0, 'keen'],
      [150, 'glad'],
      [210, 'awe'],
      [280, 'glad'],
    ],
    sounds: [
      [50, 'tap'],
      [120, 'tap'],
      [180, 'plop'],
      [300, 'giggle'],
    ],
    frames: [
      [0, {}],
      [40, kid.lurk],
      [50, { ...kid.lurk, fr: 40 }],
      [64, kid.lurk],
      [112, kid.lurk],
      [120, { ...kid.lurk, fr: 40 }],
      [134, kid.lurk],
      [170, { sq: 0.7 }],
      [184, { ...kid.fly, y: 0.36 }],
      [198, kid.land],
      [240, { nod: 14, jaw: 0.4 }],
      [300, kid.giggle],
      [350, kid.giggle],
      [420, {}],
    ],
    show(k, { t, x, d }) {
      if (t === 50 || t === 120) k.fx.toll(x + d * 0.4, 0.05, 1, 2, true);
    },
  },
  {
    mood: [
      [0, 'calm'],
      [54, 'keen'],
      [124, 'rage'],
      [188, 'dread'],
      [250, 'glad'],
    ],
    sounds: [
      [66, 'sniff'],
      [90, 'sniff'],
      [132, 'growlet'],
      [190, 'yip'],
      [310, 'giggle'],
    ],
    frames: [
      [0, {}],
      [56, { ear: 40, tilt: 14 }],
      [74, { bend: -8, nod: -14, ear: 20 }],
      [108, { bend: -8, nod: -14, ear: 20, look: 20 }],
      [130, { sq: 0.86, bend: -8, jaw: 0.3, ear: -40, tail: 40 }],
      [178, { sq: 0.86, bend: -8, jaw: 0.3, ear: -40, tail: 40 }],
      [192, { x: -0.2, y: 0.4, fr: 50, fl: 50, br: -30, bl: -30, jaw: 0.9, ear: -60 }],
      [208, { ...kid.land, x: -0.24 }],
      [250, { x: -0.16, nod: 8, tilt: -14, ear: 20 }],
      [310, { ...kid.giggle, x: -0.1 }],
      [356, { ...kid.giggle, x: -0.06 }],
      [420, {}],
    ],
    move: (t) => ({ wag: 30 * span(t, [250, 262, 350, 380]) * Math.sin(t * 0.8) }),
  },
);
export default { grown, cub } satisfies Scenes;
