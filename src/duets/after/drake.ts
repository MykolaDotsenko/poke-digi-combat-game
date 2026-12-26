import { mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Endings } from '../score';
import { KNEEL } from '../gestures';

/** Kordrak has won and would rather have lost, if only everybody were warm and whole. */
export const drake: Endings['over'] = {
  /** She needs no help. The floor thinks otherwise. */
  lynx: {
    name: 'Тримаю',
    time: 390,
    up: 88,
    gap: 1.5,
    winner(g) {
      const down = mix(g.kneel, { head: [0, 0, -4], armN: [70, 8], foreN: [40] });
      return {
        feet: [...KNEEL],
        mood: [
          [0, 'calm'],
          [36, 'awe'],
          [190, 'dread'],
          [222, 'glad'],
        ],
        sounds: [
          [30, 'grumble'],
          [212, 'thud'],
          [272, 'coo'],
        ],
        keys: [
          [0, g.ease],
          [48, down],
          [132, down],
          [168, g.nod],
          [186, g.nod],
          [204, mix(g.reach, { hips: [-14, 0, 26], armF: [70, 10], foreF: [40] })],
          [262, mix(g.reach, { hips: [-14, 0, 26], armF: [70, 10], foreF: [40] })],
          [296, g.offer],
          [336, g.lift],
          [390, g.ease],
        ],
        gaze: (t) => span(t, [140, 160, 350, 380]) * 0.6,
        touch: [
          { limb: 'armN', to: 'mate', on: 'core', at: () => [0.02, 0.14, 0.2], when: [192, 206, 258, 280] },
          { limb: 'armF', to: 'mate', on: 'core', at: () => [0.02, 0.02, -0.2], when: [194, 210, 258, 280] },
        ],
      };
    },
    loser(g) {
      const falls = mix(g.jolt, { hips: [-26, 0, 22], chest: [-14, 0, 8], head: [10, 0, -6] });
      return {
        way: [
          [186, 0],
          [206, 0.14],
          [280, 0.14],
          [310, 0],
        ],
        mood: [
          [124, 'proud'],
          [188, 'dread'],
          [220, 'awe'],
          [286, 'glad'],
        ],
        sounds: [
          [126, 'ruffle'],
          [148, 'static'],
          [192, 'mew'],
          [300, 'purr'],
        ],
        keys: [
          [0, g.ease],
          [126, g.lift],
          [144, g.aloof],
          [176, g.aloof],
          [190, mix(g.aloof, { hips: [-8, 0, 20] })],
          [204, falls],
          [226, falls],
          [250, g.lift],
          [282, g.shy],
          [326, g.shy],
          [352, g.nod],
          [390, g.ease],
        ],
        gaze: (t) => span(t, [226, 244, 270, 284]) * 0.8,
      };
    },
  },
  /** Two of the most polite creatures in Kodria cannot stop. */
  crane: {
    name: 'Хто нижче',
    time: 400,
    up: 60,
    gap: 2.15,
    winner(g) {
      const deep = mix(g.bow, { hips: [-46, 0, 24], chest: [-26, 0, 8], head: [-8, 0, -6], armN: [30, 14], armF: [40, 12] });
      return {
        mood: [
          [0, 'calm'],
          [120, 'awe'],
          [250, 'pain'],
          [300, 'glad'],
        ],
        sounds: [
          [30, 'grumble'],
          [170, 'grumble'],
          [262, 'puff'],
          [312, 'coo'],
        ],
        keys: [
          [0, g.ease],
          [36, g.offer],
          [90, g.nod],
          [140, g.peer],
          [164, g.bow],
          [184, g.bow],
          [206, g.peer],
          [226, g.peer],
          [250, deep],
          [280, deep],
          [304, g.lift],
          [322, g.laugh],
          [354, g.laugh],
          [400, g.ease],
        ],
        move: (t, out) => bend(out, 2, 2.5 * span(t, [320, 328, 346, 356]) * Math.sin(t * 0.8)),
        gaze: (t) => span(t, [196, 206, 228, 240]) * 0.6,
        show(k, { t, mouth: m, d }) {
          if (t > 260 && t < 276 && t % 3 === 0) k.fx.wisp({ x: m.x + d * 0.1, y: m.y, z: m.z }, 1, '#8b7f86', d * 0.6, 0.3, 0.07);
        },
      };
    },
    loser(g) {
      const low = mix(g.bow, { hips: [-44, 0, 20], chest: [-24, 0, 6], armN: [-20, 50], foreN: [14], armF: [-14, 50], foreF: [14] });
      return {
        mood: [
          [100, 'calm'],
          [176, 'awe'],
          [262, 'awe'],
          [306, 'glad'],
        ],
        sounds: [
          [104, 'ruffle'],
          [210, 'unfold'],
          [318, 'giggle'],
        ],
        keys: [
          [0, g.ease],
          [100, g.lift],
          [124, g.bow],
          [146, g.bow],
          [168, g.peer],
          [190, g.peer],
          [210, low],
          [234, low],
          [256, g.peer],
          [290, g.peer],
          [318, g.laugh],
          [352, g.laugh],
          [400, g.ease],
        ],
        move: (t, out) => bend(out, 2, 2.5 * span(t, [318, 326, 344, 354]) * Math.sin(t * 0.9)),
        gaze: (t) => span(t, [154, 166, 194, 206]) * 0.6 + span(t, [242, 254, 294, 310]) * 0.6,
      };
    },
  },
  /** Under the ice nobody is this warm. */
  desman: {
    name: 'Обійми',
    time: 420,
    up: 84,
    gap: 1.6,
    winner(g) {
      const apart = mix(g.jolt, { armN: [70, 50], foreN: [40], armF: [70, 50], foreF: [40], head: [-10, 0, -4] });
      return {
        mood: [
          [0, 'calm'],
          [30, 'awe'],
          [226, 'dread'],
          [276, 'glad'],
        ],
        sounds: [
          [36, 'grumble'],
          [228, 'puff'],
          [290, 'warm'],
          [330, 'coo'],
        ],
        keys: [
          [0, g.ease],
          [40, g.give],
          [200, g.give],
          [222, apart],
          [254, apart],
          [284, mix(g.nod, { armN: [60, 10], foreN: [60], head: [-26, 0, -4] })],
          [334, mix(g.nod, { armN: [60, 10], foreN: [60], head: [-26, 0, -4] })],
          [370, g.shy],
          [420, g.ease],
        ],
        touch: [
          {
            limb: 'armN',
            to: 'mate',
            on: 'core',
            at: (t) => [0.14, 0.12 + 0.05 * Math.max(0, Math.sin(t * 0.22)), 0.12],
            when: [262, 284, 326, 346],
          },
        ],
        show(k, { t, mouth: m, d, core: c }) {
          if (t > 226 && t < 250 && t % 4 === 0)
            k.fx.wisp({ x: m.x - d * 0.2, y: m.y + 0.02, z: m.z + 0.24 }, 1, '#8b7f86', -d * 0.6, 0.5, 0.06);
          if (t > 250 && t < 340 && t % 11 === 0) k.fx.wisp({ x: c.x + d * 0.2, y: c.y + 0.2, z: 0.35 }, 1, '#ffcf9e', 0, 0.6, 0.09);
        },
      };
    },
    loser(g) {
      const held = mix(
        g.give,
        { hips: [-10, 0, 30], head: [-16, 0, 12], armN: [80, 10], foreN: [30], armF: [80, 10], foreF: [30] },
        { squint: 1 },
      );
      return {
        way: [
          [186, 0],
          [218, 0.42],
          [338, 0.42],
          [380, 0],
        ],
        mood: [
          [124, 'awe'],
          [206, 'glad'],
        ],
        sounds: [
          [126, 'sniff'],
          [206, 'peep'],
          [300, 'sniff'],
        ],
        keys: [
          [0, g.ease],
          [124, g.peer],
          [146, g.give],
          [180, g.give],
          [214, held],
          [330, held],
          [360, g.nod],
          [420, g.ease],
        ],
        move: (t, out) => twist(out, 2, 3 * span(t, [220, 240, 320, 336]) * Math.sin(t * 0.1)),
        touch: [
          { limb: 'armN', to: 'mate', on: 'core', at: () => [-0.1, -0.06, 0.24], when: [200, 222, 322, 346] },
          { limb: 'armF', to: 'mate', on: 'core', at: () => [-0.1, 0.04, -0.24], when: [200, 224, 322, 346] },
        ],
      };
    },
  },
  /** This is how the terraces say: good fight. */
  drake: {
    name: 'Лобами',
    time: 360,
    up: 66,
    gap: 1.75,
    winner: (g) => ({
      way: [
        [150, 0],
        [176, 0.16],
        [200, 0.16],
        [230, 0],
      ],
      mood: [
        [0, 'calm'],
        [120, 'keen'],
        [176, 'pain'],
        [210, 'glad'],
      ],
      sounds: [
        [40, 'grumble'],
        [176, 'thud'],
        [226, 'coo'],
        [256, 'warm'],
      ],
      keys: [
        [0, g.ease],
        [40, g.offer],
        [96, g.nod],
        [130, g.lift],
        [160, g.lift],
        [176, g.bow],
        [184, g.bow],
        [204, mix(g.jolt, {}, { squint: 1 })],
        [234, g.laugh],
        [290, g.laugh],
        [360, g.ease],
      ],
      move: (t, out) => bend(out, 2, 2.5 * span(t, [232, 240, 280, 292]) * Math.sin(t * 0.8)),
      show(k, { t, mouth: m, mate }) {
        if (t !== 176 || !mate) return;
        k.fx.fleck({ x: (m.x + mate.mouth.x) / 2, y: m.y + 0.2, z: 0.15 }, 26, '#ff9a3c', 2.8);
        k.shake = Math.max(k.shake, 0.05);
      },
    }),
    loser: (g) => ({
      way: [
        [150, 0],
        [176, 0.16],
        [200, 0.16],
        [230, 0],
      ],
      mood: [
        [110, 'keen'],
        [176, 'pain'],
        [210, 'glad'],
      ],
      sounds: [
        [108, 'grumble'],
        [236, 'coo'],
        [262, 'puff'],
      ],
      keys: [
        [0, g.ease],
        [106, g.nod],
        [134, g.lift],
        [160, g.lift],
        [176, g.bow],
        [184, g.bow],
        [204, mix(g.jolt, {}, { squint: 1 })],
        [238, g.laugh],
        [294, g.laugh],
        [360, g.ease],
      ],
      move: (t, out) => bend(out, 2, 2.5 * span(t, [236, 244, 284, 296]) * Math.sin(t * 0.8 + 1)),
    }),
  },
  /** Three hundred years without dinner. That can be helped. */
  god: {
    name: 'Триста років без обіду',
    time: 400,
    up: 80,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'calm'],
        [128, 'awe'],
        [184, 'glad'],
      ],
      sounds: [
        [30, 'grumble'],
        [190, 'rub'],
        [226, 'warm'],
        [330, 'coo'],
      ],
      keys: [
        [0, g.ease],
        [34, g.peer],
        [84, g.nod],
        [130, g.lift],
        [168, g.peer],
        [196, g.give],
        [282, g.give],
        [320, g.nod],
        [356, g.nod],
        [400, g.ease],
      ],
      move: (t, out) => bend(out, 2, 1.2 * Math.sin(t * 0.06)),
      gaze: (t) => span(t, [12, 30, 370, 390]) * 0.7,
      show(k, { t, hand }) {
        if (t > 196 && t < 284 && t % 7 === 0) k.fx.wisp({ x: hand.x, y: hand.y + 0.08, z: hand.z }, 1, '#ffb066', 0, 0.7, 0.08);
      },
    }),
    loser(g) {
      const belly = mix(g.ease, { head: [-26, 0, -4], armN: [18, 10], foreN: [84], armF: [18, 10], foreF: [84] });
      return {
        mood: [
          [116, 'proud'],
          [130, 'awe'],
          [220, 'glad'],
        ],
        sounds: [
          [127, 'far'],
          [150, 'cough'],
          [250, 'hum'],
          [310, 'hum'],
        ],
        keys: [
          [0, g.ease],
          [116, g.lift],
          [134, belly],
          [168, g.shy],
          [198, g.shy],
          [232, g.give],
          [282, g.give],
          [312, g.laugh],
          [340, g.laugh],
          [400, g.ease],
        ],
        move: (t, out) => bend(out, 2, 3 * span(t, [310, 318, 332, 342]) * Math.sin(t * 0.8)),
        gaze: (t) => span(t, [196, 214, 370, 390]) * 0.8,
      };
    },
  },
  /** He has beaten an old man with a stick, and cannot forgive himself. The old man enjoys it. */
  veles: {
    name: 'Дідусю, вибачте',
    time: 410,
    up: 84,
    gap: 1.5,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [30, 'dread'],
        [130, 'awe'],
        [250, 'glad'],
      ],
      sounds: [
        [34, 'grumble'],
        [140, 'grumble'],
        [260, 'puff'],
      ],
      keys: [
        [0, g.ease],
        [30, g.jolt],
        [66, g.shy],
        [110, g.shy],
        [140, g.give],
        [200, g.give],
        [232, g.bow],
        [270, g.bow],
        [304, g.nod],
        [360, g.nod],
        [410, g.ease],
      ],
      gaze: (t) => span(t, [60, 78, 372, 390]) * 0.8,
    }),
    loser: (g) => ({
      mood: [
        [122, 'weary'],
        [190, 'keen'],
        [224, 'glad'],
      ],
      sounds: [
        [128, 'creak'],
        [150, 'hum'],
        [230, 'chuckle'],
        [256, 'chuckle'],
      ],
      keys: [
        [0, g.ease],
        [120, g.hug],
        [180, g.hug],
        [204, g.lift],
        [230, g.laugh],
        [276, g.laugh],
        [312, g.offer],
        [356, g.offer],
        [410, g.ease],
      ],
      move: (t, out) => bend(out, 2, 3 * span(t, [228, 236, 274, 282]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [190, 208, 372, 390]) * 0.8,
    }),
  },
};
