import { mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Endings } from '../score';
import { KNEEL } from '../gestures';

/** Zivra has won and is terribly afraid that somebody will notice how glad she is that nothing is broken. */
const taps = (t: number, at: readonly number[]) => Math.min(0.2, ...at.map((a) => 0.2 * Math.min(1, Math.abs(t - a) / 7)));
const HERS = [60, 78],
  BACK = [100, 116];

export const lynx: Endings['over'] = {
  /** The paw is there. It only happened to be there. */
  drake: {
    name: 'Я не дивлюся',
    time: 360,
    up: 92,
    gap: 1.5,
    winner(g) {
      const held = mix(g.aloof, { chest: [2, 0, 20], armN: [80, 4], foreN: [12] });
      return {
        mood: [
          [0, 'calm'],
          [30, 'proud'],
          [196, 'awe'],
          [226, 'proud'],
          [310, 'glad'],
        ],
        sounds: [
          [58, 'static'],
          [198, 'mew'],
          [306, 'purr'],
        ],
        keys: [
          [0, g.ease],
          [32, g.aloof],
          [66, held],
          [188, held],
          [200, g.jolt],
          [216, g.jolt],
          [242, g.aloof],
          [292, g.aloof],
          [318, g.nod],
          [360, g.ease],
        ],
        gaze: (t) => span(t, [194, 200, 218, 230]) + span(t, [300, 316, 340, 358]) * 0.7,
        show(k, { t, hand }) {
          if (t === 196) k.fx.fleck(hand, 14, '#7dffe0', 2.2);
        },
      };
    },
    loser: (g) => ({
      mood: [
        [146, 'awe'],
        [170, 'glad'],
      ],
      sounds: [
        [134, 'grumble'],
        [230, 'coo'],
        [262, 'warm'],
      ],
      keys: [
        [0, g.ease],
        [128, g.nod],
        [150, g.peer],
        [172, g.offer],
        [192, g.offer],
        [214, g.lift],
        [240, g.laugh],
        [276, g.laugh],
        [310, g.nod],
        [360, g.ease],
      ],
      move: (t, out) => bend(out, 2, 2.5 * span(t, [238, 246, 268, 280]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [130, 146, 320, 350]) * 0.7,
      touch: [{ limb: 'armN', to: 'mate', on: 'hand', at: () => [0, -0.02, 0.03], when: [150, 176, 190, 206] }],
    }),
  },
  /** For one moment she thought that he would not wake up. */
  crane: {
    name: 'Я не хвилювалася',
    time: 380,
    up: 124,
    gap: 1.55,
    winner(g) {
      const lick = mix(g.ease, { hips: [0, 0, 32], chest: [-6, 0, 14], head: [-14, 8, 10], armN: [58, 14], foreN: [112], handN: [-20] });
      return {
        feet: [...KNEEL],
        mood: [
          [0, 'calm'],
          [24, 'dread'],
          [130, 'awe'],
          [168, 'proud'],
        ],
        sounds: [
          [34, 'mew'],
          [84, 'sniff'],
          [106, 'mew'],
          [204, 'lick'],
          [224, 'lick'],
          [244, 'lick'],
          [330, 'purr'],
        ],
        keys: [
          [0, g.ease],
          [28, g.peer],
          [46, g.peer],
          [76, g.kneel],
          [124, mix(g.kneel, { head: [-10, 0, -4] })],
          [140, g.heed],
          [152, g.jolt],
          [170, g.aloof],
          [198, lick],
          [290, lick],
          [326, g.nod],
          [380, g.ease],
        ],
        move: (t, out) => bend(out, 3, -5 * span(t, [196, 204, 280, 292]) * Math.max(0, Math.sin((t - 198) * 0.314))),
        gaze: (t) => span(t, [10, 26, 152, 166]) * 0.6,
        touch: [
          { limb: 'armN', to: 'mate', on: 'core', at: (t) => [-0.1, 0.16 + 0.03 * Math.sin(t * 0.3), 0.1], when: [62, 82, 116, 130] },
          { limb: 'armN', to: 'eyes', at: (t) => [0.27, -0.09 + 0.05 * Math.sin((t - 198) * 0.314), 0.05], when: [178, 200, 286, 306] },
        ],
      };
    },
    loser: (g) => ({
      mood: [
        [176, 'awe'],
        [236, 'glad'],
      ],
      sounds: [
        [130, 'ruffle'],
        [250, 'unfold'],
      ],
      keys: [
        [0, g.ease],
        [160, g.peer],
        [214, g.peer],
        [252, g.bow],
        [286, g.bow],
        [320, g.lift],
        [380, g.ease],
      ],
      gaze: (t) => span(t, [160, 176, 226, 244]) * 0.6,
    }),
  },
  /** She has learned the quiet word, and now it is of use. */
  desman: {
    name: 'Два тихі стуки',
    time: 370,
    up: 124,
    gap: 1.6,
    winner: (g) => ({
      feet: [...KNEEL],
      mood: [
        [0, 'keen'],
        [84, 'dread'],
        [118, 'awe'],
        [170, 'glad'],
      ],
      sounds: [...HERS.map((t) => [t, 'thud'] as const), [106, 'mew'], [240, 'purr'], [262, 'giggle']],
      keys: [
        [0, g.ease],
        [40, g.kneel],
        [84, g.kneel],
        [104, g.heed],
        [170, g.heed],
        [204, g.lift],
        [246, g.laugh],
        [290, g.laugh],
        [326, g.ease],
        [370, g.ease],
      ],
      move: (t, out) => bend(out, 2, 2.5 * span(t, [244, 252, 282, 292]) * Math.sin(t * 0.9)),
      gaze: (t) => span(t, [90, 106, 320, 350]) * 0.7,
      touch: [{ limb: 'armN', to: 'floor', at: (t) => [0.62, 0.14 + taps(t, HERS), 0.24], when: [24, 44, 84, 102] }],
      show(k, { t, x, d }) {
        if (!HERS.includes(t)) return;
        k.fx.toll(x + d * 0.66, 0.05, 1.3, 2, true);
        k.fx.fleck({ x: x + d * 0.66, y: 0.1, z: 0.3 }, 4, '#7dffe0', 0.6);
      },
    }),
    loser: (g) => ({
      mood: [[166, 'glad']],
      sounds: [...BACK.map((t) => [t, 'tap'] as const), [172, 'peep'], [250, 'giggle']],
      keys: [
        [0, g.ease],
        [160, g.shy],
        [204, g.shy],
        [244, g.laugh],
        [294, g.laugh],
        [326, g.nod],
        [370, g.ease],
      ],
      move: (t, out) => bend(out, 2, 2.5 * span(t, [244, 252, 286, 296]) * Math.sin(t * 0.9 + 1)),
      gaze: (t) => span(t, [206, 230, 320, 350]) * 0.7,
      show(k, { t, x }) {
        if (BACK.includes(t)) k.fx.toll(x, 0.05, 1.5, 3, true);
      },
    }),
  },
  /** A paw is offered to the only one who would never take it. */
  lynx: {
    name: 'Сама встану',
    time: 370,
    up: 84,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'calm'],
        [130, 'awe'],
        [176, 'proud'],
        [268, 'awe'],
        [292, 'proud'],
      ],
      sounds: [
        [40, 'mew'],
        [180, 'ruffle'],
        [272, 'static'],
        [330, 'purr'],
      ],
      keys: [
        [0, g.ease],
        [40, g.offer],
        [150, g.offer],
        [182, g.aloof],
        [246, g.aloof],
        [264, g.peer],
        [280, g.peer],
        [298, g.aloof],
        [334, g.aloof],
        [370, g.ease],
      ],
      gaze: (t) => span(t, [10, 30, 152, 172]) * 0.7 + span(t, [250, 262, 282, 292]),
      show(k, { t, mouth: m, mate }) {
        if (t === 272 && mate) k.fx.fleck({ x: (m.x + mate.mouth.x) / 2, y: m.y, z: 0.2 }, 16, '#c9fff2', 2.4);
      },
    }),
    loser: (g) => ({
      mood: [
        [124, 'proud'],
        [268, 'awe'],
        [292, 'proud'],
      ],
      sounds: [
        [122, 'ruffle'],
        [146, 'static'],
        [340, 'purr'],
      ],
      keys: [
        [0, g.ease],
        [122, g.lift],
        [144, g.aloof],
        [246, g.aloof],
        [264, g.peer],
        [280, g.peer],
        [298, g.aloof],
        [334, g.aloof],
        [370, g.ease],
      ],
      move: (t, out) => twist(out, 3, 12 * span(t, [120, 126, 136, 146]) * Math.sin(t)),
      gaze: (t) => span(t, [250, 262, 282, 292]),
    }),
  },
  /** Of all the thunder in the world, his is the loudest. She has just beaten it. */
  god: {
    name: 'Я не боюся. Майже',
    time: 390,
    up: 76,
    gap: 1.7,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [128, 'dread'],
        [190, 'keen'],
        [230, 'proud'],
        [300, 'glad'],
      ],
      sounds: [
        [30, 'ruffle'],
        [130, 'mew'],
        [216, 'static'],
        [232, 'crackle'],
        [310, 'purr'],
      ],
      keys: [
        [0, g.ease],
        [30, g.aloof],
        [118, g.aloof],
        [130, g.jolt],
        [156, g.deaf],
        [186, g.deaf],
        [212, g.peer],
        [232, mix(g.lift, { armN: [160, 14], foreN: [10], jaw: [-20] })],
        [264, mix(g.lift, { armN: [160, 14], foreN: [10], jaw: [-20] })],
        [300, g.shy],
        [344, g.shy],
        [390, g.ease],
      ],
      gaze: (t) => span(t, [186, 204, 280, 296]) * 0.8,
      show(k, { t, x, d }) {
        if (t !== 232) return;
        k.fx.shock(x + d * 0.2, 2.4, '#7dffe0', 1.2, 0.4);
        k.bolt = Math.max(k.bolt, 0.4);
      },
    }),
    loser: (g) => ({
      mood: [
        [112, 'proud'],
        [150, 'awe'],
        [234, 'awe'],
        [264, 'glad'],
      ],
      sounds: [
        [126, 'far'],
        [164, 'cough'],
        [276, 'hum'],
      ],
      keys: [
        [0, g.ease],
        [112, g.lift],
        [134, g.lift],
        [160, g.shy],
        [206, g.shy],
        [234, g.jolt],
        [262, g.laugh],
        [296, g.laugh],
        [326, g.bow],
        [350, g.bow],
        [390, g.ease],
      ],
      move: (t, out) => bend(out, 2, 3 * span(t, [260, 268, 288, 298]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [200, 220, 360, 380]) * 0.8,
    }),
  },
  /** She has the answer. She has had it since the second round, and could not wait. */
  veles: {
    name: 'Відгадала!',
    time: 390,
    up: 78,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [90, 'keen'],
        [160, 'glad'],
        [280, 'calm'],
      ],
      sounds: [
        [24, 'ruffle'],
        [110, 'mew'],
        [166, 'crackle'],
        [300, 'purr'],
      ],
      keys: [
        [0, g.ease],
        [26, g.lift],
        [80, g.lift],
        [110, g.peer],
        [150, g.reach],
        [200, g.reach],
        [226, g.laugh],
        [266, g.laugh],
        [300, g.aloof],
        [340, g.aloof],
        [390, g.ease],
      ],
      move: (t, out) => bend(out, 2, 3 * span(t, [224, 232, 264, 272]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [86, 104, 272, 290]) * 0.8,
    }),
    loser: (g) => ({
      mood: [
        [114, 'keen'],
        [170, 'awe'],
        [226, 'glad'],
      ],
      sounds: [
        [118, 'tock'],
        [170, 'snort'],
        [232, 'chuckle'],
        [258, 'chuckle'],
      ],
      keys: [
        [0, g.ease],
        [114, g.nod],
        [150, g.nod],
        [172, g.jolt],
        [200, g.shy],
        [232, g.laugh],
        [272, g.laugh],
        [306, g.bow],
        [344, g.bow],
        [390, g.ease],
      ],
      move: (t, out) => bend(out, 2, 3 * span(t, [230, 238, 270, 278]) * Math.sin(t * 0.8 + 1)),
      gaze: (t) => span(t, [120, 138, 352, 370]) * 0.8,
    }),
  },
};
