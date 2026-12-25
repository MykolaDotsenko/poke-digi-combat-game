import { EASE, mix } from '../render/poses';
import { bend, twist } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';

/** It is always cold under the ice, and there is always too much fire in him. */
const G = gestures(EASE);
const blow = mix(G.give, { chest: [-9, 0, 10], head: [-20, 0, -4], jaw: [-15] });
const cosy = mix(G.give, { head: [10, 0, 0], chest: [2, 0, 8] }, { squint: 1 });

const grown = duet(
  'Тепло',
  700,
  {
    mood: [
      [0, 'weary'],
      [150, 'awe'],
      [330, 'glad'],
      [520, 'proud'],
    ],
    sounds: [
      [20, 'sniff'],
      [66, 'shake'],
      [204, 'sniff'],
      [352, 'sniff'],
      [500, 'tap'],
    ],
    keys: [
      [0, EASE],
      [28, G.hug],
      [196, G.hug],
      [232, G.peer],
      [300, G.peer],
      [328, G.give],
      [356, cosy],
      [476, cosy],
      [496, G.reach],
      [516, G.reach],
      [548, G.laugh],
      [590, EASE],
      [700, EASE],
    ],
    move(t, out) {
      const cold = span(t, [24, 34, 188, 214]);
      twist(out, 2, 2.4 * cold * Math.sin(t * 1.7));
      bend(out, 3, 1.6 * cold * Math.sin(t * 1.9));
      bend(out, 2, 2 * span(t, [350, 370, 460, 480]) * Math.sin(t * 0.07));
    },
    gaze: (t) => span(t, [190, 220, 600, 640]) * 0.7,
    touch: [
      { limb: 'armN', to: 'mate', on: 'hand', at: () => [-0.05, 0.12, 0.07], when: [306, 334, 474, 490] },
      { limb: 'armF', to: 'mate', on: 'hand', at: () => [-0.05, 0.12, -0.13], when: [306, 336, 474, 494] },
      { limb: 'armN', to: 'mate', on: 'core', at: (t) => [-0.24 + 0.1 * Math.cos((t - 500) * 0.4), 0.05, 0.2], when: [486, 498, 514, 530] },
    ],
    show(k, { t, core }) {
      if (t > 30 && t < 200 && t % 13 === 0)
        k.fx.fleck({ x: core.x + (Math.random() - 0.5) * 0.5, y: core.y + 0.3, z: 0.3 }, 1, '#dcefff', 0.5, 2);
    },
  },
  {
    way: [
      [120, 0],
      [210, 1.72],
      [590, 1.72],
      [686, 0],
    ],
    mood: [
      [0, 'calm'],
      [70, 'awe'],
      [220, 'calm'],
      [350, 'glad'],
      [512, 'awe'],
      [540, 'weary'],
    ],
    sounds: [
      [80, 'grumble'],
      [236, 'warm'],
      [276, 'rub'],
      [388, 'warm'],
      [520, 'puff'],
      [548, 'scratch'],
      [570, 'puff'],
    ],
    keys: [
      [0, EASE],
      [66, G.peer],
      [116, G.peer],
      [214, EASE],
      [234, blow],
      [270, blow],
      [292, G.give],
      [376, G.give],
      [392, blow],
      [424, blow],
      [444, G.give],
      [490, G.give],
      [506, G.lift],
      [536, G.shy],
      [588, G.shy],
      [610, EASE],
      [700, EASE],
    ],
    move(t, out) {
      twist(out, 2, 3 * span(t, [270, 278, 292, 300]) * Math.sin(t * 0.6));
      bend(out, 3, 2.5 * span(t, [540, 548, 576, 586]) * Math.sin(t * 0.55));
    },
    gaze: (t) => span(t, [60, 90, 220, 236]) * 0.7,
    touch: [
      { limb: 'armN', to: 'eyes', at: () => [0.62, -0.34, 0.1], when: [214, 234, 486, 508] },
      { limb: 'armF', to: 'eyes', at: () => [0.62, -0.34, -0.1], when: [214, 234, 486, 508] },
      {
        limb: 'armN',
        to: 'eyes',
        at: (t) => [-0.36 + 0.03 * Math.sin(t * 0.55), -0.28 + 0.05 * Math.sin(t * 0.55), 0.3],
        when: [514, 536, 580, 602],
      },
    ],
    show(k, { t, mouth: m, hand: h, d }) {
      const palm = { x: h.x, y: h.y + 0.08, z: h.z + 0.05 };
      if (((t > 236 && t < 272) || (t > 390 && t < 426)) && t % 4 === 0) {
        k.fx.wisp({ x: (m.x + h.x) / 2, y: (m.y + h.y) / 2, z: Math.max(m.z, h.z) }, 1, '#ffb066', 0, -0.35, 0.05);
        k.fx.fleck(palm, 2, '#ff9a3c', 0.5);
      }
      if (t > 270 && t < 486 && t % 8 === 0) k.fx.fleck(palm, 1, '#ffd27a', 0.5);
      // what was ice on her paws goes up as vapour
      if (t > 340 && t < 480 && t % 11 === 0) k.fx.wisp(palm, 1, '#fff1e2', 0, 0.7, 0.08);
      if (t > 516 && t < 586 && t % 5 === 0)
        k.fx.wisp({ x: m.x - d * 0.3, y: m.y - 0.02, z: m.z + 0.28 }, 1, '#8b7f86', -d * 0.9, 0.4, 0.05);
    },
  },
);

/** The best place in the world is beside somebody's warm belly. */
const cub = duet<Whim>(
  'Теплий бік',
  560,
  {
    way: [
      [96, 0],
      [170, 1.5],
      [470, 1.5],
      [540, 0],
    ],
    mood: [
      [0, 'weary'],
      [80, 'awe'],
      [200, 'glad'],
      [250, 'weary'],
      [420, 'awe'],
      [452, 'glad'],
    ],
    sounds: [
      [20, 'shake'],
      [84, 'sniff'],
      [186, 'sniff'],
      [280, 'snooze'],
      [350, 'snooze'],
      [456, 'peep'],
    ],
    frames: [
      [0, {}],
      [24, { sq: 0.86, bend: -10, nod: -12, shut: 0.8 }],
      [64, { sq: 0.86, bend: -10, nod: -12, shut: 0.8 }],
      [88, kid.peek],
      [180, { nod: -10, x: 0.2 }],
      [204, { x: 0.5, nod: -16, sq: 0.9 }],
      [236, { ...kid.nap, x: 0.25, roll: 8 }],
      [414, { ...kid.nap, x: 0.25, roll: 8 }],
      [426, { x: 0.3, nod: 16, sq: 1.04, y: 0.1, ear: 20 }],
      [446, { nod: 8 }],
      [470, {}],
      [560, {}],
    ],
    move: (t) => ({
      look: 20 * span(t, [20, 28, 56, 66]) * Math.sin(t * 1.4),
      sq: 0.03 * span(t, [236, 260, 400, 414]) * Math.sin(t * 0.07),
    }),
    show(k, { t, mouth: m, d }) {
      if (t > 260 && t < 410 && t % 36 === 0) k.fx.bubbles(m.x + d * 0.2, m.y + 0.1, 1, 0.05, 0.6);
    },
  },
  {
    way: [
      [470, 0],
      [471, 0],
    ],
    mood: [
      [0, 'calm'],
      [60, 'glad'],
      [226, 'awe'],
      [270, 'glad'],
    ],
    sounds: [
      [60, 'thud'],
      [90, 'coo'],
      [240, 'coo'],
      [330, 'warm'],
    ],
    frames: [
      [0, {}],
      [34, { sq: 0.8, bend: -10, roll: 20 }],
      [60, { pitch: 180, roll: 8, fr: 40, fl: 34, br: -20, bl: -26, wide: 16, sq: 0.92, shut: 1, jaw: 0.2 }],
      [218, { pitch: 180, roll: 8, fr: 40, fl: 34, br: -20, bl: -26, wide: 16, sq: 0.92, shut: 1, jaw: 0.2 }],
      [232, { pitch: 180, fr: 20, fl: 16, br: -10, bl: -14, wide: 8, sq: 0.95, nod: -16 }],
      [262, { pitch: 180, fr: 16, fl: 12, br: -8, bl: -12, wide: 8, sq: 0.95, nod: -10, shut: 1 }],
      [410, { pitch: 180, fr: 16, fl: 12, br: -8, bl: -12, wide: 8, sq: 0.95, nod: -10, shut: 1 }],
      [440, { pitch: 360, sq: 0.84, bend: -8 }],
      [470, { pitch: 360, nod: 10, jaw: 0.4 }],
      [560, { pitch: 360 }],
    ],
    move(t) {
      const w = span(t, [60, 74, 200, 216]);
      return {
        fr: 20 * w * Math.sin(t * 0.16),
        fl: -20 * w * Math.sin(t * 0.16),
        wag: 24 * span(t, [70, 90, 400, 420]) * Math.sin(t * 0.09),
        sq: 0.03 * span(t, [250, 270, 400, 410]) * Math.sin(t * 0.07 + 0.6),
      };
    },
    show(k, { t, core: c }) {
      if (t > 80 && t < 410 && t % 14 === 0) k.fx.wisp({ x: c.x, y: c.y + 0.3, z: 0.1 }, 1, '#ffcf9e', 0, 0.6, 0.09);
    },
  },
);
export default { grown, cub } satisfies Scenes;
