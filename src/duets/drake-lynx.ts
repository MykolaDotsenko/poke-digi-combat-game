import { EASE, mix } from '../render/poses';
import { bend, twist } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';

/** She would like a quarrel. He would like to know whether she has eaten today. */
const G = gestures(EASE);
const wind = mix(EASE, {
  hips: [2, 0, 40],
  chest: [4, 0, 44],
  head: [4, 0, -40],
  armN: [-30, 20],
  foreN: [112],
  armF: [50, 8],
  foreF: [90],
});
const punch = mix(EASE, {
  hips: [-10, 0, 6],
  chest: [-8, 0, -14],
  head: [4, 0, 14],
  armN: [88, 4],
  foreN: [8],
  armF: [30, 10],
  foreF: [100],
  legN: [-22, 8],
  shinN: [-10],
  legF: [38, 6],
  shinF: [-34],
});
const big = mix(wind, { hips: [6, 0, 50], chest: [8, 0, 54], armN: [-50, 26] });
const patted = mix(
  EASE,
  { hips: [-8, 0, 26], spine: [-6], chest: [-8, 0, 8], head: [-18, 0, -4], armN: [10, 24], foreN: [50], armF: [16, 22], foreF: [50] },
  { squint: 1 },
);

const grown = duet(
  'Чи ти сьогодні їла?',
  660,
  {
    mood: [
      [0, 'calm'],
      [172, 'awe'],
      [250, 'calm'],
      [300, 'glad'],
      [470, 'proud'],
    ],
    sounds: [
      [160, 'rub'],
      [186, 'grumble'],
      [262, 'grumble'],
      [330, 'rub'],
      [360, 'rub'],
      [430, 'warm'],
    ],
    keys: [
      [0, EASE],
      [156, EASE],
      [161, mix(EASE, { chest: [4, 0, 6] })],
      [190, mix(EASE, { head: [-34, 0, 4], chest: [-6, 0, 10] })],
      [226, mix(EASE, { head: [-34, 0, 4], chest: [-6, 0, 10] })],
      [246, EASE],
      [251, mix(EASE, { hips: [5, 0, 18], chest: [8, 0, -4], head: [0, 0, -10] })],
      [282, G.nod],
      [316, G.reach],
      [420, G.reach],
      [450, G.nod],
      [540, G.lift],
      [660, EASE],
    ],
    move(t, out) {
      bend(out, 2, 1.6 * Math.sin(t * 0.045));
    },
    gaze: (t) => span(t, [226, 246, 600, 640]) * 0.8,
    touch: [
      // heavy, careful, against the fur
      {
        limb: 'armN',
        to: 'mate',
        on: 'mouth',
        at: (t) => [0.14 + 0.09 * Math.sin((t - 318) * 0.16), 0.34 + 0.05 * Math.abs(Math.cos((t - 318) * 0.16)), 0.06],
        when: [296, 320, 412, 440],
      },
    ],
  },
  {
    way: [
      [24, 0],
      [118, 1.86],
      [516, 1.86],
      [610, 0],
    ],
    mood: [
      [0, 'keen'],
      [146, 'strike'],
      [176, 'awe'],
      [214, 'rage'],
      [262, 'pain'],
      [318, 'dread'],
      [372, 'glad'],
      [462, 'awe'],
      [484, 'proud'],
    ],
    sounds: [
      [130, 'static'],
      [156, 'thud'],
      [220, 'static'],
      [246, 'thud'],
      [250, 'mew'],
      [330, 'ruffle'],
      [376, 'purr'],
      [462, 'mew'],
      [480, 'ruffle'],
    ],
    keys: [
      [0, EASE],
      [24, G.peer],
      [120, EASE],
      [144, wind],
      [150, wind],
      [156, punch],
      [166, punch],
      [186, G.peer],
      [210, G.peer],
      [234, big],
      [241, big],
      [246, punch],
      [254, punch],
      [272, mix(EASE, { armN: [40, 10], foreN: [118], head: [-24, 0, -6] }, { squint: 0.6 })],
      [306, mix(EASE, { armN: [40, 10], foreN: [118], head: [-20, 0, -6] })],
      [324, patted],
      [448, patted],
      [464, G.jolt],
      [486, G.aloof],
      [516, G.aloof],
      [610, EASE],
      [660, EASE],
    ],
    move(t, out) {
      // the sore paw is shaken out, and later all of the fur
      bend(out, 6, 26 * span(t, [262, 268, 292, 304]) * Math.sin(t * 1.1));
      bend(out, 9, 26 * span(t, [262, 268, 292, 304]) * Math.sin(t * 1.1));
      bend(out, 3, 4 * span(t, [324, 336, 420, 440]) * Math.sin((t - 318) * 0.16));
      twist(out, 3, 14 * span(t, [466, 470, 480, 490]) * Math.sin(t * 0.9));
    },
    gaze: (t) => span(t, [0, 20, 254, 268]) * 0.8,
    touch: [
      { limb: 'armN', to: 'mate', on: 'core', at: () => [-0.24, 0.02, 0.16], when: [150, 156, 164, 176] },
      { limb: 'armN', to: 'mate', on: 'core', at: () => [-0.22, 0.02, 0.16], when: [240, 246, 252, 262] },
    ],
    show(k, { t, hand, mouth, d }) {
      if (t === 156) k.fx.fleck(hand, 7, '#7dffe0', 1.6);
      if (t === 246) {
        k.fx.fleck(hand, 16, '#b9fff0', 3);
        k.bolt = Math.max(k.bolt, 0.25);
      }
      if (t > 326 && t < 420 && t % 9 === 0) k.fx.fleck({ x: mouth.x - d * 0.1, y: mouth.y + 0.4, z: 0.2 }, 2, '#7dffe0', 0.9);
    },
  },
);

/** Touch and run. Whoever sneezes, loses. */
const cub = duet<Whim>(
  'Квач',
  480,
  {
    way: [
      [250, 0],
      [320, 1.4],
      [396, 1.4],
      [460, 0],
    ],
    mood: [
      [0, 'calm'],
      [92, 'awe'],
      [130, 'pain'],
      [164, 'awe'],
      [196, 'glad'],
      [262, 'keen'],
      [350, 'glad'],
    ],
    sounds: [
      [94, 'thud'],
      [116, 'sniff'],
      [130, 'sniff'],
      [148, 'sneeze'],
      [204, 'giggle'],
      [344, 'peep'],
    ],
    frames: [
      [0, {}],
      [50, { look: -24, nod: 6 }],
      [88, {}],
      [98, { x: -0.5, y: 0.34, pitch: 18, fr: 50, fl: 50, ear: 20, jaw: 0.7 }],
      [110, { x: -0.7, sq: 0.8 }],
      [130, { x: -0.7, nod: 26, bend: 14, shut: 0.7, jaw: 0.5 }],
      [142, { x: -0.7, nod: 38, bend: 20, sq: 1.08, shut: 1, jaw: 0.8 }],
      [149, { x: -0.3, nod: -34, bend: -18, sq: 0.8, shut: 1, jaw: 1, tail: 30 }],
      [168, { x: -0.4, sq: 0.95, tilt: 14 }],
      [200, { ...kid.giggle, x: -0.3 }],
      [236, { ...kid.giggle, x: -0.3 }],
      [254, { sq: 0.8, bend: -10 }],
      [322, {}],
      [336, { x: 1.1, bend: 14, fr: 84, nod: -4 }],
      [350, { x: 1.1, bend: 14, fr: 70 }],
      [372, { nod: 14, jaw: 0.5 }],
      [396, {}],
      [480, {}],
    ],
    move: (t) => ({ sq: 0.05 * span(t, [196, 204, 226, 236]) * Math.sin(t * 0.9) }),
    show(k, { t, mouth: m, d, size }) {
      if (t !== 149) return;
      k.fx.wisp({ x: m.x + d * 0.15, y: m.y, z: m.z }, 10, '#8b7f86', d * 2.6, 0.4, 0.2 * size + 0.06);
      k.fx.fleck({ x: m.x + d * 0.15, y: m.y, z: m.z }, 12, '#ff9a3c', 2.4);
    },
  },
  {
    mood: [
      [0, 'keen'],
      [94, 'glad'],
      [150, 'dread'],
      [196, 'awe'],
      [250, 'glad'],
      [344, 'awe'],
      [380, 'glad'],
    ],
    sounds: [
      [50, 'mew'],
      [96, 'thud'],
      [150, 'mew'],
      [180, 'thud'],
      [196, 'ruffle'],
      [344, 'mew'],
      [400, 'giggle'],
    ],
    frames: [
      [0, {}],
      [22, kid.lurk],
      [68, kid.lurk],
      [84, { ...kid.fly, x: 2.6, y: 0.8 }],
      [96, { x: 4.5, y: 0.1, fr: 80, sq: 0.84, bend: 6 }],
      [112, { x: 4.2, sq: 0.94, wag: 40, nod: 6 }],
      [146, { x: 4.2, nod: 10, tilt: 14 }],
      [152, { x: 4, sq: 0.8, nod: 20, shut: 1, ear: -50 }],
      [180, { x: 1.2, y: 0.12, pitch: 360, sq: 0.8, shut: 1, ear: -50 }],
      [196, { x: 0.8, pitch: 360, sq: 0.78, wide: 14 }],
      [228, { x: 0.8, pitch: 360, sq: 0.94, nod: 8 }],
      [262, { x: 0.8, pitch: 360, sq: 0.8, bend: -12, tail: 30 }],
      [322, { x: 0.2, pitch: 360, sq: 0.76, bend: -14, ear: -30 }],
      [342, { x: 0, pitch: 360, sq: 0.8, nod: -20, shut: 1, ear: -44 }],
      [366, { pitch: 360, nod: 10 }],
      [404, { ...kid.giggle, pitch: 374 }],
      [436, { ...kid.giggle, pitch: 374 }],
      [480, { pitch: 360 }],
    ],
    move(t) {
      const w = span(t, [26, 34, 60, 68]),
        s = span(t, [196, 200, 216, 226]);
      return { roll: 6 * w * Math.sin(t * 0.9), wag: 40 * w * Math.sin(t * 0.7), look: 36 * s * Math.sin(t * 0.95) };
    },
    show(k, { t, x, d }) {
      if (t === 96) k.fx.dust(x + d * 2.1, 5, 0.6);
      if (t === 180) k.fx.dust(x + d * 0.5, 7, 0.7);
      if (t > 196 && t < 222 && t % 3 === 0) k.fx.wisp({ x: x + d * 0.4, y: 0.6, z: 0.1 }, 1, '#8b7f86', 0.4, 0.6, 0.09);
    },
  },
);
export default { grown, cub } satisfies Scenes;
