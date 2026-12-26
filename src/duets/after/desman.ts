import { mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Endings } from '../score';
import { KNEEL } from '../gestures';

/** Vykhluna has won, and her first word is always sorry. */
const taps = (t: number, at: readonly number[]) => Math.min(0.2, ...at.map((a) => 0.2 * Math.min(1, Math.abs(t - a) / 6)));
const HEART = [56, 68, 92, 104],
  ASK = [44, 92, 104],
  ANSWER = [66, 124, 136];

export const desman: Endings['over'] = {
  /** One may look only when somebody laughs. */
  lynx: {
    name: 'Вибач-вибач',
    time: 370,
    up: 86,
    gap: 1.55,
    winner(g) {
      const hide = mix(g.deaf, { hips: [-12, 0, 30], chest: [-12, 0, 10], head: [-22, 0, 4] });
      return {
        mood: [
          [0, 'awe'],
          [20, 'pain'],
          [150, 'dread'],
          [218, 'awe'],
          [256, 'glad'],
        ],
        sounds: [
          [16, 'peep'],
          [60, 'sniff'],
          [218, 'peep'],
          [262, 'giggle'],
        ],
        keys: [
          [0, g.ease],
          [24, hide],
          [140, hide],
          [160, mix(hide, { head: [-8, 0, -6] }, { squint: 0 })],
          [206, mix(hide, { head: [-8, 0, -6] }, { squint: 0 })],
          [220, g.jolt],
          [238, g.jolt],
          [262, g.laugh],
          [306, g.laugh],
          [370, g.ease],
        ],
        move(t, out) {
          twist(out, 3, 6 * span(t, [28, 36, 132, 142]) * Math.sin(t * 0.32));
          bend(out, 2, 2.5 * span(t, [260, 268, 298, 308]) * Math.sin(t * 0.9));
        },
        touch: [
          { limb: 'armN', to: 'eyes', at: (t) => [0.12, 0.02 - 0.12 * span(t, [144, 156, 400, 401]), 0.1], when: [8, 26, 206, 218] },
          { limb: 'armF', to: 'eyes', at: () => [0.12, 0.02, -0.1], when: [8, 26, 206, 218] },
        ],
      };
    },
    loser: (g) => ({
      mood: [
        [126, 'awe'],
        [168, 'glad'],
      ],
      sounds: [
        [130, 'ruffle'],
        [172, 'giggle'],
        [270, 'purr'],
      ],
      keys: [
        [0, g.ease],
        [122, g.peer],
        [152, g.peer],
        [172, g.laugh],
        [194, g.laugh],
        [214, g.reach],
        [232, g.reach],
        [262, g.nod],
        [320, g.nod],
        [370, g.ease],
      ],
      move: (t, out) => bend(out, 2, 2.5 * span(t, [170, 176, 188, 196]) * Math.sin(t * 0.9)),
      gaze: (t) => span(t, [124, 136, 330, 356]) * 0.7,
      touch: [{ limb: 'armN', to: 'mate', on: 'core', at: () => [-0.2, 0.06, 0.18], when: [200, 217, 226, 246] }],
      show(k, { t, hand }) {
        if (t === 217) k.fx.fleck(hand, 7, '#7dffe0', 1.4);
      },
    }),
  },
  /** She hears the largest heart in Kodria through the floor. It is only pretending. */
  drake: {
    name: 'Чи б’ється?',
    time: 380,
    up: 146,
    gap: 1.6,
    winner: (g) => ({
      feet: [...KNEEL],
      mood: [
        [0, 'dread'],
        [56, 'awe'],
        [126, 'dread'],
        [200, 'awe'],
        [240, 'glad'],
      ],
      sounds: [
        [20, 'peep'],
        [130, 'peep'],
        [140, 'thud'],
        [250, 'giggle'],
      ],
      keys: [
        [0, g.ease],
        [36, g.kneel],
        [52, g.hark],
        [122, g.hark],
        [132, mix(g.jolt, { armN: [80, 50], armF: [80, 50] })],
        [160, g.hug],
        [196, g.peer],
        [226, g.shy],
        [262, g.laugh],
        [306, g.laugh],
        [380, g.ease],
      ],
      move: (t, out) => bend(out, 2, 2.5 * span(t, [260, 268, 298, 308]) * Math.sin(t * 0.9)),
      gaze: (t) => span(t, [124, 132, 200, 220]) * 0.7,
    }),
    loser: (g) => ({
      mood: [[186, 'glad']],
      sounds: [...HEART.map((t) => [t, 'heart'] as const), [126, 'puff'], [214, 'coo'], [300, 'warm']],
      keys: [
        [0, g.ease],
        [182, g.nod],
        [212, g.laugh],
        [262, g.laugh],
        [300, g.offer],
        [330, g.nod],
        [380, g.ease],
      ],
      move: (t, out) => bend(out, 2, 2.5 * span(t, [210, 218, 254, 264]) * Math.sin(t * 0.8)),
      show(k, { t, x }) {
        const i = HEART.indexOf(t);
        if (i >= 0) k.fx.toll(x, 0.05, i % 2 ? 0.9 : 1.6, 2, true);
        if (t === 126) k.fx.wisp({ x, y: 0.55, z: 0.2 }, 10, '#8b7f86', 0, 1.3, 0.2);
      },
    }),
  },
  /** Cold water wakes everybody up. She had some left. */
  crane: {
    name: 'Мокра допомога',
    time: 360,
    up: 78,
    gap: 1.6,
    winner(g) {
      const shake = mix(g.hug, { hips: [-14, 0, 30], armN: [20, 30], foreN: [60], armF: [20, 30], foreF: [60] });
      return {
        mood: [
          [0, 'awe'],
          [34, 'pain'],
          [84, 'awe'],
          [176, 'pain'],
          [222, 'glad'],
        ],
        sounds: [
          [14, 'sniff'],
          [36, 'shake'],
          [236, 'giggle'],
        ],
        keys: [
          [0, g.ease],
          [20, g.peer],
          [36, shake],
          [72, shake],
          [96, g.peer],
          [158, g.peer],
          [176, mix(g.deaf, {}, { squint: 1 })],
          [208, mix(g.deaf, {}, { squint: 1 })],
          [236, g.laugh],
          [290, g.laugh],
          [360, g.ease],
        ],
        move(t, out) {
          const w = span(t, [34, 40, 66, 74]);
          twist(out, 1, 8 * w * Math.sin(t * 0.95));
          twist(out, 2, 16 * w * Math.sin(t * 0.95 - 0.6));
          twist(out, 3, 24 * w * Math.sin(t * 0.95 - 1.2));
          bend(out, 2, 2.5 * span(t, [234, 242, 280, 292]) * Math.sin(t * 0.9));
        },
        gaze: (t) => span(t, [80, 98, 330, 350]) * 0.6,
        show(k, { t, core: c, d }) {
          if (t > 38 && t < 70 && t % 2 === 0) k.fx.fleck({ x: c.x + d * 0.25, y: c.y + 0.3, z: 0.25 }, 3, '#dcefff', 3, 9);
        },
      };
    },
    loser(g) {
      const puffed = mix(g.lift, { armN: [40, 60], foreN: [20], armF: [40, 60], foreF: [20] });
      return {
        mood: [
          [116, 'dread'],
          [150, 'pain'],
          [214, 'proud'],
          [270, 'glad'],
        ],
        sounds: [
          [118, 'startle'],
          [156, 'ruffle'],
          [178, 'ruffle'],
          [280, 'unfold'],
        ],
        keys: [
          [0, g.ease],
          [116, g.jolt],
          [138, g.jolt],
          [156, puffed],
          [198, puffed],
          [226, g.lift],
          [272, g.nod],
          [310, g.nod],
          [360, g.ease],
        ],
        move(t, out) {
          const w = span(t, [152, 158, 192, 202]);
          for (const i of [4, 7]) bend(out, i, 16 * w * Math.sin(t * 0.9));
          twist(out, 2, 12 * w * Math.sin(t * 0.9));
          twist(out, 3, 18 * w * Math.sin(t * 0.9 - 0.8));
        },
        show(k, { t, core: c }) {
          if (t > 156 && t < 196 && t % 3 === 0) k.fx.powder(c.x, c.y + 0.4, 0.25, 2, 0.8);
          if (t > 156 && t < 196 && t % 3 === 0) k.fx.fleck({ x: c.x, y: c.y + 0.3, z: 0.2 }, 2, '#dcefff', 3, 9);
        },
      };
    },
  },
  /** Every knock comes back. That is all anybody needs to know about friendship. */
  desman: {
    name: 'Луна відповідає',
    time: 390,
    up: 146,
    gap: 1.85,
    winner(g) {
      const nose = mix(g.peer, { hips: [-16, 0, 20], chest: [-8, 0, 4], head: [16, 0, -4] });
      return {
        feet: [...KNEEL],
        way: [
          [206, 0],
          [236, 0.3],
          [300, 0.3],
          [340, 0],
        ],
        mood: [
          [0, 'calm'],
          [60, 'awe'],
          [110, 'keen'],
          [140, 'glad'],
        ],
        sounds: [...ASK.map((t) => [t, 'tap'] as const), [244, 'sniff'], [280, 'giggle']],
        keys: [
          [0, g.ease],
          [32, g.kneel],
          [112, g.kneel],
          [130, g.heed],
          [180, g.heed],
          [206, g.ease],
          [240, nose],
          [264, nose],
          [284, g.laugh],
          [318, g.laugh],
          [390, g.ease],
        ],
        gaze: (t) => span(t, [116, 130, 340, 370]) * 0.6,
        touch: [{ limb: 'armN', to: 'floor', at: (t) => [0.62, 0.15 + taps(t, ASK), 0.24], when: [18, 36, 110, 128] }],
        show(k, { t, x, d }) {
          if (ASK.includes(t)) k.fx.toll(x + d * 0.66, 0.05, 1.3, 2, true);
        },
      };
    },
    loser(g) {
      const nose = mix(g.peer, { hips: [-16, 0, 20], chest: [-8, 0, 4], head: [16, 0, -4] });
      return {
        way: [
          [206, 0],
          [236, 0.3],
          [300, 0.3],
          [340, 0],
        ],
        mood: [[190, 'glad']],
        sounds: [...ANSWER.map((t) => [t, 'tap'] as const), [252, 'sniff'], [288, 'giggle']],
        keys: [
          [0, g.ease],
          [184, g.nod],
          [210, g.ease],
          [240, nose],
          [264, nose],
          [288, g.laugh],
          [322, g.laugh],
          [390, g.ease],
        ],
        show(k, { t, x }) {
          if (ANSWER.includes(t)) k.fx.toll(x, 0.05, 1.3, 2, true);
        },
      };
    },
  },
  /** She has knocked over a god and does not know where one apologizes for that. */
  god: {
    name: 'Перепрошую, боже',
    time: 400,
    up: 90,
    gap: 1.7,
    winner: (g) => ({
      mood: [
        [0, 'awe'],
        [40, 'dread'],
        [180, 'awe'],
        [246, 'glad'],
      ],
      sounds: [
        [44, 'tap'],
        [60, 'tap'],
        [190, 'heart'],
        [262, 'giggle'],
      ],
      keys: [
        [0, g.ease],
        [30, g.jolt],
        [58, g.bow],
        [78, g.nod],
        [98, g.bow],
        [118, g.nod],
        [140, g.bow],
        [168, g.peer],
        [222, g.peer],
        [264, g.laugh],
        [304, g.laugh],
        [350, g.nod],
        [400, g.ease],
      ],
      move: (t, out) => bend(out, 2, 2.5 * span(t, [262, 270, 296, 306]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [150, 168, 360, 384]) * 0.8,
    }),
    loser: (g) => ({
      mood: [
        [128, 'awe'],
        [186, 'keen'],
        [246, 'glad'],
      ],
      sounds: [
        [140, 'cough'],
        [204, 'far'],
        [262, 'hum'],
      ],
      keys: [
        [0, g.ease],
        [126, g.peer],
        [160, g.shy],
        [186, g.lift],
        [216, g.lift],
        [262, g.laugh],
        [304, g.laugh],
        [334, g.offer],
        [360, g.offer],
        [400, g.ease],
      ],
      move: (t, out) => bend(out, 2, 3 * span(t, [260, 268, 296, 306]) * Math.sin(t * 0.7 + 1)),
      gaze: (t) => span(t, [130, 150, 370, 390]) * 0.7,
    }),
  },
  /** He smells of honey and three hundred winters. She has to know which comes first. */
  veles: {
    name: 'Медом пахне',
    time: 400,
    up: 82,
    gap: 1.6,
    winner: (g) => ({
      way: [
        [100, 0],
        [140, 0.5],
        [230, 0.5],
        [280, 0],
      ],
      mood: [
        [0, 'proud'],
        [40, 'keen'],
        [150, 'awe'],
        [240, 'glad'],
      ],
      sounds: [
        [30, 'tap'],
        [146, 'sniff'],
        [176, 'sniff'],
        [244, 'giggle'],
      ],
      keys: [
        [0, g.ease],
        [30, g.nod],
        [80, g.lift],
        [140, g.peer],
        [200, g.peer],
        [226, g.jolt],
        [250, g.laugh],
        [290, g.laugh],
        [324, g.bow],
        [350, g.bow],
        [400, g.ease],
      ],
      move: (t, out) => bend(out, 2, 3 * span(t, [248, 256, 288, 296]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [80, 98, 362, 380]) * 0.8,
    }),
    loser: (g) => ({
      mood: [
        [120, 'calm'],
        [150, 'awe'],
        [240, 'glad'],
      ],
      sounds: [
        [150, 'snort'],
        [246, 'chuckle'],
      ],
      keys: [
        [0, g.ease],
        [120, g.nod],
        [148, g.lift],
        [206, g.lift],
        [244, g.laugh],
        [288, g.laugh],
        [320, g.heed],
        [356, g.heed],
        [400, g.ease],
      ],
      move: (t, out) => bend(out, 2, 3 * span(t, [242, 250, 286, 294]) * Math.sin(t * 0.8 + 1)),
      gaze: (t) => span(t, [130, 148, 362, 380]) * 0.8,
    }),
  },
};
