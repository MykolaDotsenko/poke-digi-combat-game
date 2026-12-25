import { poses } from '../kin/crane/poses';
import { EASE, mix } from '../render/poses';
import { bend, twist } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';

/** She cannot leave a sleeping statue alone. He has never been as fast asleep as he looks. */
const C = gestures(poses.ease),
  L = gestures(EASE);
const doze = mix(
  poses.ease,
  {
    hips: [0, 0, 24],
    chest: [0, 0, 12],
    head: [-24, 0, 28],
    armN: [2, 12],
    foreN: [34],
    armF: [8, 12],
    foreF: [36],
    legN: [-1, 2],
    shinN: [-2],
    legF: [66, 8],
    shinF: [-128],
    footF: [20],
  },
  { squint: 1, up: 'F' },
);
const asleep = mix(doze, { chest: [-3, 0, 14], head: [-44, 0, 40] }, { squint: 1, up: 'F' });
const wake = mix(C.jolt, { armN: [92, 66], foreN: [20], armF: [70, 66], foreF: [20], head: [26, 0, -10] });
const wing = mix(poses.ease, { chest: [6, 0, 6], head: [10, 0, 20], armN: [112, 44], foreN: [24] });
const flick = mix(poses.ease, { chest: [-4, 0, 26], head: [6, 0, 26], armN: [64, 20], foreN: [6] });
const lick = mix(EASE, { hips: [0, 0, 32], chest: [-6, 0, 14], head: [-14, 8, 10], armN: [58, 14], foreN: [112], handN: [-20] });

const grown = duet(
  'Іскра',
  690,
  {
    mood: [
      [0, 'calm'],
      [50, 'weary'],
      [272, 'dread'],
      [330, 'calm'],
      [436, 'proud'],
      [540, 'glad'],
    ],
    sounds: [
      [84, 'snooze'],
      [172, 'snooze'],
      [274, 'startle'],
      [282, 'ruffle'],
      [440, 'unfold'],
      [456, 'flap'],
    ],
    keys: [
      [0, poses.ease],
      [40, doze],
      [84, asleep],
      [270, asleep],
      [279, wake],
      [306, wake],
      [336, C.peer],
      [410, C.peer],
      [440, wing],
      [456, flick],
      [482, flick],
      [530, C.lift],
      [600, C.lift],
      [690, poses.ease],
    ],
    move(t, out) {
      bend(out, 3, 3 * span(t, [80, 110, 250, 268]) * Math.sin(t * 0.08));
      const flap = span(t, [274, 280, 300, 316]);
      for (const i of [4, 7]) bend(out, i, 26 * flap * Math.sin(t * 0.8));
    },
    gaze: (t) => span(t, [320, 340, 640, 680]) * 0.7,
    show(k, { t, x, mate }) {
      if (t === 280) k.fx.powder(x, 1.7, 0.2, 14, 0.7, '#f4f8ff', true);
      if (!mate) return;
      // a whole drift of snow, aimed without looking
      if (t >= 456 && t < 466) k.fx.powder(mate.mouth.x - mate.d * 0.1, mate.mouth.y + 0.75, 0.25, 4, 0.7, '#f4f8ff', true);
      if (t === 474) k.fx.powder(mate.mouth.x, mate.mouth.y + 0.2, 0.3, 14, 0.7);
    },
  },
  {
    way: [
      [84, 0],
      [196, 1.86],
      [540, 1.86],
      [640, 0],
    ],
    mood: [
      [0, 'calm'],
      [40, 'keen'],
      [276, 'awe'],
      [312, 'proud'],
      [472, 'dread'],
      [520, 'glad'],
    ],
    sounds: [
      [226, 'static'],
      [250, 'static'],
      [330, 'lick'],
      [350, 'lick'],
      [370, 'lick'],
      [410, 'purr'],
      [474, 'mew'],
      [490, 'ruffle'],
    ],
    keys: [
      [0, EASE],
      [44, L.peer],
      [84, L.sneak],
      [200, L.sneak],
      [232, L.reach],
      [270, L.reach],
      [280, L.jolt],
      [298, L.jolt],
      [320, lick],
      [466, lick],
      [474, mix(L.jolt, {}, { squint: 1 })],
      [486, L.hug],
      [520, L.hug],
      [544, L.laugh],
      [600, EASE],
      [690, EASE],
    ],
    move(t, out) {
      const w = span(t, [320, 330, 396, 410]);
      bend(out, 3, -5 * w * Math.max(0, Math.sin((t - 324) * 0.314)));
      const s = span(t, [480, 488, 512, 526]);
      twist(out, 2, 12 * s * Math.sin(t * 0.9));
      twist(out, 3, 22 * s * Math.sin(t * 0.9 - 0.9));
    },
    gaze: (t) => span(t, [40, 60, 280, 300]) * 0.8,
    touch: [
      { limb: 'armN', to: 'mate', on: 'mouth', at: (t) => [-0.14 + 0.02 * Math.sin(t * 0.5), 0.06, 0.12], when: [214, 238, 268, 276] },
      { limb: 'armN', to: 'eyes', at: (t) => [0.27, -0.09 + 0.05 * Math.sin((t - 324) * 0.314), 0.05], when: [306, 324, 458, 472] },
    ],
    show(k, { t, hand, core }) {
      if (t > 224 && t < 270 && t % 6 === 0) k.fx.fleck(hand, 2, '#7dffe0', 0.8);
      if (t === 270) {
        k.fx.fleck(hand, 16, '#b9fff0', 3.2);
        k.bolt = Math.max(k.bolt, 0.4);
      }
      if (t > 484 && t < 516 && t % 3 === 0) k.fx.fleck({ x: core.x, y: core.y + 0.4, z: 0.2 }, 3, '#f4f8ff', 2.6, 8);
    },
  },
);

/** A cat hunts a ball of down. The ball has a plan. */
const cub = duet<Whim>(
  'Пухнаста здобич',
  430,
  {
    mood: [
      [0, 'calm'],
      [128, 'awe'],
      [176, 'proud'],
      [226, 'glad'],
    ],
    sounds: [
      [134, 'flap'],
      [176, 'thud'],
      [236, 'giggle'],
      [318, 'flap'],
      [348, 'thud'],
    ],
    frames: [
      [0, {}],
      [60, { look: -30, nod: 6 }],
      [110, { look: 30, tilt: 10 }],
      [130, { sq: 0.72, wing: 0.7, nod: 10 }],
      [148, { ...kid.fly, y: 1.05 }],
      [166, { ...kid.fly, y: 0.95, pitch: -8 }],
      [178, { y: 0.74, sq: 0.8, wing: 0.7 }],
      [200, { y: 0.8, nod: 16, wing: 0.1 }],
      [300, { y: 0.8, nod: 10, tilt: -8, wing: 0.1 }],
      [318, { y: 0.76, sq: 0.76, wing: 0.8 }],
      [334, { ...kid.fly, x: -0.5, y: 0.8 }],
      [348, { ...kid.land, x: -0.9 }],
      [380, { x: -0.9, nod: 12, jaw: 0.4 }],
      [430, {}],
    ],
    move: (t) => ({ roll: 5 * span(t, [180, 200, 296, 312]) * Math.sin(t * 0.13), wing: 0.5 * span(t, [180, 190, 210, 220]) }),
    show(k, { t, x }) {
      if (t === 178) k.fx.powder(x, 0.9, 0.2, 8, 0.4, '#f4f8ff', true);
    },
  },
  {
    way: [
      [20, 0],
      [84, 1.2],
      [360, 1.2],
      [420, 0],
    ],
    mood: [
      [0, 'keen'],
      [150, 'strike'],
      [176, 'awe'],
      [236, 'glad'],
    ],
    sounds: [
      [96, 'mew'],
      [168, 'thud'],
      [214, 'mew'],
      [260, 'purr'],
    ],
    frames: [
      [0, {}],
      [20, kid.lurk],
      [84, kid.lurk],
      [128, { ...kid.lurk, sq: 0.66 }],
      [146, { ...kid.fly, x: 2.2, y: 0.36 }],
      [160, { x: 4.1, y: 0, sq: 0.74, bend: -14, fr: 66, fl: 66 }],
      [176, { x: 4.3, sq: 0.7, nod: 10, ear: -30 }],
      [204, { x: 4.3, sq: 0.9, look: 50, nod: 26 }],
      [240, { x: 4.3, sq: 0.94, look: -40, nod: 28 }],
      [270, { x: 4.3, sq: 0.94, nod: 22, shut: 0.7 }],
      [316, { x: 4.3, sq: 0.84, nod: 20 }],
      [334, { x: 4.3, sq: 1.02 }],
      [360, { x: 1, sq: 0.94 }],
      [380, {}],
      [430, {}],
    ],
    move(t) {
      const w = span(t, [86, 96, 120, 128]);
      return { roll: 6 * w * Math.sin(t * 0.9), wag: 40 * w * Math.sin(t * 0.7) };
    },
    show(k, { t, x, d }) {
      if (t === 160) k.fx.dust(x + d * 2, 7, 0.8);
    },
  },
);
export default { grown, cub } satisfies Scenes;
