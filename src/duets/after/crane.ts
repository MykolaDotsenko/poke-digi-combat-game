import { mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Endings } from '../score';

/** Tykhovii has won more often than he can count, and still bows every time as if it were the first. */
const PECKS = [56, 74, 92],
  BACK = [116, 130];

export const crane: Endings['over'] = {
  /** Anger melts more slowly than snow, but it melts. */
  lynx: {
    name: 'Прохолодний аргумент',
    time: 390,
    up: 72,
    gap: 1.65,
    winner(g) {
      const wing = mix(g.ease, { chest: [6, 0, 6], head: [6, 0, 0], armN: [118, 40], foreN: [20] });
      return {
        mood: [
          [0, 'calm'],
          [130, 'awe'],
          [170, 'proud'],
          [290, 'glad'],
        ],
        sounds: [
          [40, 'unfold'],
          [172, 'unfold'],
          [188, 'flap'],
          [310, 'ruffle'],
        ],
        keys: [
          [0, g.ease],
          [42, g.bow],
          [76, g.bow],
          [106, g.lift],
          [156, g.lift],
          [180, wing],
          [204, wing],
          [236, g.lift],
          [290, g.nod],
          [340, g.nod],
          [390, g.ease],
        ],
        gaze: (t) => span(t, [90, 106, 340, 370]) * 0.6,
        show(k, { t, mate }) {
          if (mate && t >= 186 && t < 198) k.fx.powder(mate.mouth.x, mate.mouth.y + 0.75, 0.25, 4, 0.7, '#f4f8ff', true);
          if (mate && t === 208) k.fx.powder(mate.mouth.x, mate.mouth.y + 0.2, 0.3, 12, 0.6);
        },
      };
    },
    loser(g) {
      const power = mix(g.ease, {
        hips: [2, 0, 26],
        chest: [10, 0, 10],
        head: [8, 0, -6],
        armN: [30, 44],
        foreN: [96],
        armF: [30, 44],
        foreF: [96],
        jaw: [-14],
      });
      return {
        mood: [
          [112, 'rage'],
          [208, 'dread'],
          [250, 'awe'],
          [310, 'glad'],
        ],
        sounds: [
          [120, 'static'],
          [146, 'static'],
          [212, 'mew'],
          [226, 'ruffle'],
          [330, 'purr'],
        ],
        keys: [
          [0, g.ease],
          [108, g.lift],
          [126, power],
          [200, power],
          [210, mix(g.jolt, {}, { squint: 1 })],
          [222, g.hug],
          [246, g.hug],
          [272, g.lift],
          [298, g.bow],
          [324, g.bow],
          [350, g.nod],
          [390, g.ease],
        ],
        move(t, out) {
          bend(out, 2, 1.4 * span(t, [124, 130, 194, 200]) * Math.sin(t * 1.5));
          twist(out, 3, 20 * span(t, [222, 228, 242, 250]) * Math.sin(t * 0.9));
        },
        gaze: (t) => span(t, [112, 124, 280, 296]) * 0.8,
        show(k, { t, core: c }) {
          if (t > 116 && t < 204 && t % 5 === 0)
            k.fx.fleck({ x: c.x + (Math.random() - 0.5) * 0.8, y: c.y + (Math.random() - 0.3), z: 0.2 }, 2, '#7dffe0', 1.4);
          if (t > 224 && t < 250 && t % 3 === 0) k.fx.fleck({ x: c.x, y: c.y + 0.4, z: 0.2 }, 3, '#f4f8ff', 2.4, 8);
        },
      };
    },
  },
  /** An overheated friend needs shade and a light wind. */
  drake: {
    name: 'Остудити',
    time: 370,
    up: 128,
    gap: 1.9,
    winner(g) {
      const open = mix(g.ease, {
        hips: [-8, 0, 26],
        chest: [-2, 0, 12],
        head: [-10, 0, -4],
        armN: [92, 50],
        foreN: [8],
        armF: [92, 50],
        foreF: [8],
      });
      return {
        mood: [
          [0, 'calm'],
          [24, 'awe'],
          [190, 'calm'],
          [280, 'glad'],
        ],
        sounds: [
          [36, 'unfold'],
          [58, 'flap'],
          [82, 'flap'],
          [106, 'flap'],
          [300, 'ruffle'],
        ],
        keys: [
          [0, g.ease],
          [44, open],
          [122, open],
          [154, g.peer],
          [220, g.peer],
          [250, g.lift],
          [280, g.bow],
          [312, g.bow],
          [370, g.ease],
        ],
        move(t, out) {
          const w = span(t, [44, 54, 112, 124]) * 26 * Math.sin((t - 44) * 0.262);
          bend(out, 4, w);
          bend(out, 7, w);
        },
        gaze: (t) => span(t, [140, 156, 250, 270]) * 0.6,
        show(k, { t, hand: h, d }) {
          if (t > 50 && t < 118 && t % 4 === 0) k.fx.powder(h.x + d * 0.4, 0.8 + 0.3 * Math.random(), 0.2, 1, 0.5, '#f4f8ff', true);
        },
      };
    },
    loser: (g) => ({
      mood: [
        [170, 'awe'],
        [212, 'glad'],
      ],
      sounds: [
        [20, 'steam'],
        [70, 'steam'],
        [214, 'warm'],
        [290, 'grumble'],
      ],
      keys: [
        [0, g.ease],
        [164, g.nod],
        [200, g.lift],
        [240, mix(g.lift, { chest: [14, 0, 12], head: [24, 0, -8], jaw: [-12] }, { squint: 1 })],
        [284, g.bow],
        [314, g.bow],
        [370, g.ease],
      ],
      show(k, { t, x, mouth: m }) {
        if (t < 124 && t % 7 === 0)
          k.fx.wisp({ x: x + (Math.random() - 0.5) * 1.1, y: 0.45, z: 0.2 }, 1, '#fff1e2', 0, 0.9 - t * 0.004, 0.12 - t * 0.0005);
        if (t > 214 && t < 250 && t % 5 === 0) k.fx.wisp({ x: m.x, y: m.y + 0.08, z: m.z }, 1, '#ffffff', 0, 0.7, 0.07);
      },
    }),
  },
  /** For years somebody knocked and he did not answer. He will not make that mistake again. */
  desman: {
    name: 'Є хто вдома?',
    time: 380,
    up: 138,
    gap: 1.7,
    winner(g) {
      const over = mix(g.bow, { hips: [-46, 0, 20], chest: [-26, 0, 6], head: [4, 0, -4], armN: [-26, 40], armF: [-20, 40] }),
        peck = mix(over, { hips: [-62, 0, 20], chest: [-34, 0, 6], head: [-16, 0, -4], legN: [30, 6], legF: [74, 4], shinF: [-36] });
      return {
        mood: [
          [0, 'calm'],
          [100, 'dread'],
          [118, 'awe'],
          [200, 'glad'],
        ],
        sounds: [...PECKS.map((t) => [t, 'peck'] as const), [236, 'unfold']],
        keys: [
          [0, g.ease],
          [40, over],
          ...PECKS.flatMap(
            (t) =>
              [
                [t - 7, over],
                [t, peck],
                [t + 6, over],
              ] as const,
          ),
          [124, g.peer],
          [196, g.peer],
          [240, g.bow],
          [280, g.bow],
          [320, g.lift],
          [380, g.ease],
        ],
        gaze: (t) => span(t, [104, 122, 210, 230]) * 0.6,
        show(k, { t, x, d }) {
          if (PECKS.includes(t)) k.fx.toll(x + d * 0.95, 0.05, 1.2, 2, true);
        },
      };
    },
    loser: (g) => ({
      mood: [[180, 'glad']],
      sounds: [...BACK.map((t) => [t, 'tap'] as const), [186, 'peep'], [320, 'sniff']],
      keys: [
        [0, g.ease],
        [174, g.nod],
        [196, g.shy],
        [222, g.shy],
        [250, g.bow],
        [286, g.bow],
        [324, g.lift],
        [380, g.ease],
      ],
      show(k, { t, x }) {
        if (BACK.includes(t)) k.fx.toll(x, 0.05, 1.5, 3, true);
        if (t === 186) k.fx.bubbles(x, 0.3, 6, 0.4, 1.2);
      },
    }),
  },
  /** The lake shows everybody the one whom he has to forgive first. */
  crane: {
    name: 'Два озера',
    time: 380,
    up: 60,
    gap: 2.2,
    winner(g) {
      const spread = mix(g.ease, {
          hips: [2, 0, 34],
          chest: [12, 0, 20],
          head: [14, 0, -20],
          armN: [66, 84],
          foreN: [16],
          armF: [66, 84],
          foreF: [16],
        }),
        low = mix(g.bow, { armN: [-20, 72], foreN: [14], armF: [-10, 72], foreF: [14] });
      return {
        mood: [
          [0, 'calm'],
          [120, 'awe'],
          [180, 'proud'],
          [260, 'glad'],
        ],
        sounds: [
          [36, 'unfold'],
          [180, 'flap'],
          [300, 'ruffle'],
        ],
        keys: [
          [0, g.ease],
          [44, spread],
          [172, spread],
          [204, low],
          [254, low],
          [290, spread],
          [312, spread],
          [380, g.ease],
        ],
        move(t, out) {
          for (const i of [4, 7]) bend(out, i, 6 * span(t, [44, 60, 300, 320]) * Math.sin(t * 0.12));
        },
        show(k, { t, x }) {
          if (t === 180 || t === 296) k.fx.powder(x, 1.9, 0.1, 9, 0.7, '#f4f8ff', true);
        },
      };
    },
    loser(g) {
      const spread = mix(g.ease, {
          hips: [2, 0, 34],
          chest: [12, 0, 20],
          head: [14, 0, -20],
          armN: [66, 84],
          foreN: [16],
          armF: [66, 84],
          foreF: [16],
        }),
        low = mix(g.bow, { armN: [-20, 72], foreN: [14], armF: [-10, 72], foreF: [14] });
      return {
        mood: [
          [108, 'awe'],
          [150, 'proud'],
          [260, 'glad'],
        ],
        sounds: [
          [100, 'ruffle'],
          [138, 'unfold'],
          [290, 'flap'],
        ],
        keys: [
          [0, g.ease],
          [104, g.lift],
          [144, spread],
          [172, spread],
          [204, low],
          [254, low],
          [290, spread],
          [312, spread],
          [380, g.ease],
        ],
        move(t, out) {
          for (const i of [4, 7]) bend(out, i, 6 * span(t, [144, 160, 300, 320]) * Math.sin(t * 0.12));
        },
      };
    },
  },
  /** The loudest one of all has nothing to say. It lasts for four seconds. */
  god: {
    name: 'Нарешті тихо',
    time: 390,
    up: 74,
    gap: 1.8,
    winner: (g) => ({
      mood: [
        [0, 'calm'],
        [210, 'awe'],
        [252, 'weary'],
        [290, 'glad'],
      ],
      sounds: [
        [24, 'ruffle'],
        [120, 'preen'],
        [214, 'unfold'],
        [300, 'giggle'],
      ],
      keys: [
        [0, g.ease],
        [40, g.bow],
        [66, g.bow],
        [100, g.lift],
        [204, g.lift],
        [214, g.jolt],
        [240, g.deaf],
        [272, g.deaf],
        [304, g.laugh],
        [336, g.laugh],
        [390, g.ease],
      ],
      move: (t, out) => bend(out, 2, 2 * span(t, [302, 310, 328, 338]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [206, 218, 340, 360]) * 0.7,
    }),
    loser(g) {
      const lips = mix(g.ease, { chest: [6, 0, 12], head: [6, 0, -6], armN: [70, 4], foreN: [120] });
      return {
        mood: [
          [112, 'keen'],
          [160, 'pain'],
          [210, 'glad'],
          [244, 'awe'],
          [300, 'glad'],
        ],
        sounds: [
          [130, 'hum'],
          [210, 'far'],
          [218, 'rumble'],
          [262, 'cough'],
        ],
        keys: [
          [0, g.ease],
          [112, lips],
          [160, lips],
          [202, mix(lips, { hips: [-8, 0, 24], chest: [16, 0, 12], head: [14, 0, -6] })],
          [211, mix(g.laugh, { armN: [120, 40], armF: [110, 40], head: [28, 0, -6] })],
          [234, mix(g.laugh, { armN: [120, 40], armF: [110, 40], head: [28, 0, -6] })],
          [262, g.shy],
          [294, g.shy],
          [316, g.bow],
          [346, g.bow],
          [390, g.ease],
        ],
        move: (t, out) => bend(out, 3, 2 * span(t, [130, 196, 204, 212]) * Math.sin(t * 2.1)),
        gaze: (t) => span(t, [260, 280, 360, 380]) * 0.7,
        show(k, { t, mouth: m }) {
          if (t !== 211) return;
          k.fx.shock(m.x, m.y, '#ffe27a', 1.4, 0.4);
          k.shake = Math.max(k.shake, 0.14);
          k.bolt = Math.max(k.bolt, 0.4);
        },
      };
    },
  },
  /** He tells him the riddle that he has not solved. It is a short one. */
  veles: {
    name: 'Одна загадка у відповідь',
    time: 410,
    up: 80,
    gap: 1.7,
    winner: (g) => ({
      mood: [
        [0, 'calm'],
        [120, 'keen'],
        [210, 'proud'],
        [280, 'glad'],
      ],
      sounds: [
        [24, 'preen'],
        [130, 'ruffle'],
        [286, 'giggle'],
      ],
      keys: [
        [0, g.ease],
        [28, g.nod],
        [90, g.nod],
        [126, g.peer],
        [180, g.peer],
        [212, g.lift],
        [256, g.lift],
        [290, g.bow],
        [330, g.bow],
        [410, g.ease],
      ],
      gaze: (t) => span(t, [96, 114, 372, 390]) * 0.8,
    }),
    loser: (g) => ({
      mood: [
        [118, 'keen'],
        [190, 'awe'],
        [250, 'weary'],
        [300, 'glad'],
      ],
      sounds: [
        [124, 'hum'],
        [200, 'scratch'],
        [224, 'scratch'],
        [306, 'chuckle'],
      ],
      keys: [
        [0, g.ease],
        [116, g.peer],
        [170, g.peer],
        [200, g.shy],
        [250, g.shy],
        [276, g.aloof],
        [296, g.aloof],
        [312, g.laugh],
        [344, g.laugh],
        [372, g.nod],
        [410, g.ease],
      ],
      move: (t, out) => bend(out, 2, 3 * span(t, [310, 318, 342, 350]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [120, 138, 244, 262]) * 0.8 + span(t, [304, 322, 372, 390]) * 0.8,
    }),
  },
};
