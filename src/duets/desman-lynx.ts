import { EASE, mix } from '../render/poses';
import { bend, twist } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { KNEEL, gestures, kid } from './gestures';

/** The loudest neighbour learns the quietest word. */
const G = gestures(EASE);
const power = mix(EASE, {
  hips: [4, 0, 26],
  chest: [12, 0, 10],
  head: [16, 0, -6],
  armN: [30, 52],
  foreN: [96],
  armF: [30, 52],
  foreF: [96],
  jaw: [-12],
});
/** Down on the floor at these ticks, up between them. */
const taps = (t: number, at: readonly number[], high = 0.2) => {
  let y = high;
  for (const a of at) y = Math.min(y, high * Math.min(1, Math.abs(t - a) / 7));
  return y;
};
const HERS = [408, 424],
  MINE = [348, 364];

const grown = duet(
  'Тихіше',
  700,
  {
    feet: [...KNEEL],
    mood: [
      [0, 'calm'],
      [104, 'dread'],
      [130, 'pain'],
      [236, 'weary'],
      [350, 'awe'],
      [404, 'glad'],
    ],
    sounds: [
      [48, 'tap'],
      [240, 'sniff'],
      [HERS[0], 'tap'],
      [HERS[1], 'tap'],
      [500, 'sniff'],
    ],
    keys: [
      [0, EASE],
      [40, G.kneel],
      [62, G.hark],
      [108, G.hark],
      [126, G.kneeDeaf],
      [226, G.kneeDeaf],
      [262, G.heed],
      [320, G.kneel],
      [340, G.hark],
      [372, G.hark],
      [392, G.kneel],
      [440, G.kneel],
      [470, G.heed],
      [540, G.heed],
      [590, G.laugh],
      [620, G.laugh],
      [700, EASE],
    ],
    move(t, out) {
      twist(out, 3, 5 * span(t, [128, 136, 206, 226]) * Math.sin(t * 0.9));
      bend(out, 3, 4 * span(t, [470, 480, 530, 540]) * Math.sin(t * 0.2));
    },
    gaze: (t) => span(t, [250, 270, 320, 336]) * 0.7 + span(t, [440, 470, 640, 680]) * 0.7,
    touch: [
      { limb: 'armN', to: 'floor', at: (t) => [0.62, 0.15 + taps(t, [48]), 0.24], when: [20, 42, 104, 120] },
      { limb: 'armN', to: 'floor', at: (t) => [0.62, 0.15 + taps(t, HERS), 0.24], when: [306, 330, 436, 462] },
    ],
    show(k, { t, x, d }) {
      if (t === 48 || HERS.includes(t)) k.fx.toll(x + d * 0.66, 0.05, t === 48 ? 0.8 : 1.5, 3, true);
      if (t === HERS[1]) k.fx.bubbles(x + d * 0.8, 0.1, 5, 0.3, 0.9);
    },
  },
  {
    feet: [...KNEEL],
    way: [
      [246, 0],
      [312, 0.62],
      [580, 0.62],
      [660, 0],
    ],
    mood: [
      [0, 'calm'],
      [84, 'proud'],
      [110, 'rage'],
      [204, 'awe'],
      [226, 'dread'],
      [340, 'keen'],
      [412, 'awe'],
      [440, 'glad'],
    ],
    sounds: [
      [84, 'static'],
      [110, 'static'],
      [122, 'far'],
      [140, 'static'],
      [168, 'static'],
      [212, 'mew'],
      [MINE[0], 'thud'],
      [MINE[1], 'thud'],
      [470, 'purr'],
    ],
    keys: [
      [0, EASE],
      [76, EASE],
      [104, power],
      [196, power],
      [212, G.jolt],
      [228, G.sneak],
      [318, G.sneak],
      [336, G.kneel],
      [380, G.kneel],
      [404, G.heed],
      [530, G.heed],
      [580, EASE],
      [700, EASE],
    ],
    move(t, out) {
      bend(out, 2, 1.4 * span(t, [100, 110, 186, 196]) * Math.sin(t * 1.5));
      twist(out, 3, 4 * Math.sin(t * 0.05));
    },
    gaze: (t) => span(t, [196, 212, 560, 600]) * 0.8,
    touch: [{ limb: 'armN', to: 'floor', at: (t) => [0.62, 0.14 + taps(t, MINE), 0.24], when: [318, 338, 378, 398] }],
    show(k, { t, x, d, core: c, hand }) {
      if (t > 92 && t < 200 && t % 5 === 0) {
        k.fx.fleck({ x: c.x + (Math.random() - 0.5) * 0.9, y: c.y + (Math.random() - 0.3) * 1.1, z: 0.2 }, 3, '#7dffe0', 1.6);
        if (t % 25 === 0) k.fx.fleck(hand, 9, '#c9a6ff', 2.6);
      }
      if (t === 124 || t === 168) k.bolt = Math.max(k.bolt, 0.45);
      // so small, for her
      if (MINE.includes(t)) {
        k.fx.toll(x + d * 0.66, 0.05, 1.3, 2, true);
        k.fx.fleck({ x: x + d * 0.66, y: 0.1, z: 0.3 }, 4, '#7dffe0', 0.6);
      }
    },
  },
);

const KNOCKS = [40, 104, 168, 300];
/** Every ring on the floor has to be jumped. */
const cub = duet<Whim>(
  'Луна під лапами',
  460,
  {
    mood: [
      [0, 'keen'],
      [60, 'glad'],
      [236, 'awe'],
      [306, 'glad'],
    ],
    sounds: [
      [40, 'tap'],
      [104, 'tap'],
      [168, 'tap'],
      [262, 'thud'],
      [300, 'answer'],
      [350, 'giggle'],
    ],
    frames: [
      [0, {}],
      ...[40, 104, 168].flatMap(
        (t) =>
          [
            [t - 9, { x: 0.1, fr: 84, bend: 8, nod: -6 }],
            [t, { x: 0.1, fr: 18, bend: -8, nod: -16, sq: 0.9 }],
            [t + 16, { nod: 10 }],
          ] as const,
      ),
      [226, { nod: 8, tilt: 12 }],
      [240, { sq: 0.72 }],
      [251, { ...kid.fly, y: 0.42 }],
      [262, kid.land],
      [282, { nod: 10, jaw: 0.4 }],
      [292, { pitch: 26, fr: 90, fl: 90, bend: 12, sq: 1.08 }],
      [300, { pitch: -4, fr: 16, fl: 16, bend: -12, sq: 0.74 }],
      [340, kid.giggle],
      [410, kid.giggle],
      [460, {}],
    ],
    move: (t) => ({ sq: 0.05 * span(t, [340, 348, 400, 410]) * Math.sin(t * 0.9) }),
    show(k, { t, x, d }) {
      const i = KNOCKS.indexOf(t);
      if (i >= 0) k.fx.toll(x + d * 0.4, 0.05, i > 2 ? 3 : 1.7, i > 2 ? 4 : 2, true);
    },
  },
  {
    mood: [
      [0, 'calm'],
      [40, 'awe'],
      [80, 'glad'],
      [226, 'keen'],
      [304, 'dread'],
      [356, 'glad'],
    ],
    sounds: [
      [58, 'mew'],
      [78, 'thud'],
      [142, 'thud'],
      [206, 'thud'],
      [240, 'thud'],
      [316, 'mew'],
      [348, 'thud'],
      [380, 'purr'],
    ],
    frames: [
      [0, {}],
      [40, { nod: -10, look: -10, ear: 20 }],
      ...[54, 118, 182].flatMap(
        (t, i) =>
          [
            [t, { sq: 0.72, ear: -20 }],
            [t + 12, { ...kid.fly, y: 0.45 + 0.16 * i, yaw: 0 }],
            [t + 24, kid.land],
            [t + 40, { nod: -8, wag: 20 }],
          ] as const,
      ),
      [228, { fr: 80, bend: 8 }],
      [240, { fr: 12, bend: -8, nod: -12, sq: 0.9 }],
      [270, { nod: 8, wag: 30 }],
      [306, { sq: 0.66, ear: -44 }],
      [322, { ...kid.fly, y: 1.05, pitch: 180, shut: 1 }],
      [340, { y: 0.4, pitch: 350, fr: 40, fl: 40 }],
      [350, { ...kid.land, sq: 0.68, pitch: 360 }],
      [384, { pitch: 376, br: 26, bl: 26, sq: 0.92, nod: 10 }],
      [420, { pitch: 376, br: 26, bl: 26, sq: 0.92, nod: 10 }],
      [460, { pitch: 360 }],
    ],
    move: (t) => ({
      look: 14 * span(t, [352, 360, 390, 410]) * Math.sin(t * 0.22),
      tilt: 12 * span(t, [352, 360, 390, 410]) * Math.cos(t * 0.22),
    }),
    show(k, { t, x, d }) {
      if (t === 240) {
        k.fx.toll(x + d * 0.4, 0.05, 1.7, 2, true);
        k.fx.fleck({ x: x + d * 0.4, y: 0.1, z: 0.2 }, 6, '#7dffe0', 0.9);
      }
      if ([78, 142, 206, 350].includes(t)) k.fx.dust(x, t === 350 ? 8 : 4, 0.6);
    },
  },
);
export default { grown, cub } satisfies Scenes;
