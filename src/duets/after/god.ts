import { mix } from '../../render/poses';
import { bend } from '../../render/body';
import { span } from '../../render/units';
import type { Endings } from '../score';
import { KNEEL } from '../gestures';

/** Perun has won. For a second he is the sky itself, and then he wonders whether that was too loud. */
export const god: Endings['over'] = {
  /** What hides in her belongs to him. He leaves it where it is. */
  lynx: {
    name: 'Хай буде в тебе',
    time: 420,
    up: 70,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [60, 'awe'],
        [150, 'keen'],
        [240, 'calm'],
        [310, 'glad'],
      ],
      sounds: [
        [20, 'far'],
        [160, 'hum'],
        [300, 'hum'],
      ],
      keys: [
        [0, g.ease],
        [24, g.lift],
        [64, g.shy],
        [110, g.shy],
        [146, g.offer],
        [206, g.offer],
        [240, g.reach],
        [286, g.reach],
        [320, g.nod],
        [370, g.nod],
        [420, g.ease],
      ],
      gaze: (t) => span(t, [110, 130, 380, 410]) * 0.8,
      // two fingers against the chest: stay in there
      touch: [{ limb: 'armN', to: 'mate', on: 'core', at: () => [0.04, 0.12, 0.2], when: [230, 246, 276, 296] }],
      show(k, { t, hand: h }) {
        if (t > 150 && t < 214 && t % 6 === 0) k.fx.fleck(h, 2, '#ffe27a', 0.8);
      },
    }),
    loser: (g) => ({
      mood: [
        [106, 'dread'],
        [190, 'awe'],
        [248, 'dread'],
        [280, 'glad'],
      ],
      sounds: [
        [112, 'mew'],
        [252, 'static'],
        [290, 'crackle'],
        [330, 'purr'],
      ],
      keys: [
        [0, g.ease],
        [106, g.hug],
        [170, g.hug],
        [204, g.peer],
        [240, g.lift],
        [282, g.lift],
        [300, g.laugh],
        [336, g.laugh],
        [364, g.shy],
        [386, g.shy],
        [420, g.ease],
      ],
      gaze: (t) => span(t, [120, 140, 340, 356]) * 0.8,
      show(k, { t, core: c, d }) {
        if (t !== 252 && t !== 290) return;
        k.fx.fleck({ x: c.x + d * 0.2, y: c.y, z: 0.25 }, t === 290 ? 18 : 8, '#7dffe0', 2.6);
        k.bolt = Math.max(k.bolt, 0.25);
      },
    }),
  },
  /** One of them can carry mountains, the other one the sky. Neither can get this one up alone. */
  drake: {
    name: 'Вставай, горо',
    time: 410,
    up: 126,
    gap: 1.5,
    winner(g) {
      const pull = mix(g.reach, { hips: [14, 0, 18], chest: [8, 0, 14], armN: [70, 6], armF: [66, 6], foreF: [20] });
      return {
        mood: [
          [0, 'proud'],
          [40, 'keen'],
          [96, 'pain'],
          [166, 'awe'],
          [220, 'glad'],
        ],
        sounds: [
          [30, 'cough'],
          [100, 'cough'],
          [186, 'hum'],
          [280, 'far'],
        ],
        keys: [
          [0, g.ease],
          [30, g.peer],
          [60, g.reach],
          [92, mix(g.reach, { hips: [-14, 0, 22], armF: [80, 8], foreF: [14] })],
          [112, pull],
          [126, g.reach],
          [146, pull],
          [172, g.shy],
          [210, g.shy],
          [236, g.laugh],
          [276, g.laugh],
          [310, g.offer],
          [360, g.offer],
          [410, g.ease],
        ],
        move: (t, out) => bend(out, 2, 3 * span(t, [234, 242, 268, 278]) * Math.sin(t * 0.75)),
        gaze: (t) => span(t, [12, 30, 380, 400]) * 0.7,
      };
    },
    loser: (g) => ({
      mood: [
        [164, 'awe'],
        [214, 'glad'],
        [300, 'proud'],
      ],
      sounds: [
        [170, 'grumble'],
        [244, 'puff'],
        [292, 'grumble'],
        [330, 'warm'],
      ],
      keys: [
        [0, g.ease],
        [162, g.peer],
        [196, g.nod],
        [226, g.laugh],
        [276, g.laugh],
        [294, mix(g.ease, { head: [-24, 0, -4], armN: [18, 10], foreN: [84] })],
        [326, g.nod],
        [366, g.nod],
        [410, g.ease],
      ],
      move: (t, out) => bend(out, 2, 2.5 * span(t, [224, 232, 268, 278]) * Math.sin(t * 0.8 + 1)),
      gaze: (t) => span(t, [170, 186, 380, 400]) * 0.7,
    }),
  },
  /** He whispers. It is the first time, and it can still be heard in the next valley. */
  crane: {
    name: 'Можна пошепки',
    time: 410,
    up: 72,
    gap: 1.7,
    winner(g) {
      const whisper = mix(g.peer, { hips: [-20, 0, 24], head: [-2, 0, 14], armN: [80, 24], foreN: [118], handN: [20] });
      return {
        mood: [
          [0, 'proud'],
          [54, 'calm'],
          [132, 'keen'],
          [214, 'awe'],
          [268, 'glad'],
        ],
        sounds: [
          [24, 'far'],
          [140, 'hum'],
          [196, 'far'],
          [320, 'hum'],
        ],
        way: [
          [100, 0],
          [136, 0.5],
          [220, 0.5],
          [262, 0],
        ],
        keys: [
          [0, g.ease],
          [28, g.lift],
          [80, g.lift],
          [104, g.nod],
          [140, whisper],
          [202, whisper],
          [218, g.jolt],
          [262, g.shy],
          [312, g.shy],
          [340, g.bow],
          [366, g.bow],
          [410, g.ease],
        ],
        move: (t, out) => bend(out, 3, 2.5 * span(t, [142, 150, 194, 204]) * Math.sin(t * 0.5)),
        gaze: (t) => span(t, [60, 80, 208, 220]) * 0.7,
      };
    },
    loser: (g) => ({
      mood: [
        [108, 'calm'],
        [150, 'keen'],
        [197, 'dread'],
        [246, 'glad'],
      ],
      sounds: [
        [112, 'ruffle'],
        [198, 'unfold'],
        [270, 'giggle'],
        [330, 'preen'],
      ],
      keys: [
        [0, g.ease],
        [108, g.nod],
        [144, g.peer],
        [192, g.peer],
        [200, g.jolt],
        [222, g.deaf],
        [246, g.deaf],
        [272, g.laugh],
        [306, g.laugh],
        [338, g.bow],
        [366, g.bow],
        [410, g.ease],
      ],
      move: (t, out) => bend(out, 2, 2 * span(t, [270, 278, 298, 308]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [110, 126, 310, 330]) * 0.7,
    }),
  },
  /** She woke him, and nobody has thanked her for it yet. */
  desman: {
    name: 'Дякую, що збудила',
    time: 400,
    up: 78,
    gap: 1.6,
    winner(g) {
      return {
        feet: [...KNEEL],
        mood: [
          [0, 'proud'],
          [44, 'calm'],
          [140, 'awe'],
          [200, 'glad'],
        ],
        sounds: [
          [40, 'cough'],
          [128, 'whet'],
          [220, 'hum'],
        ],
        keys: [
          [0, g.ease],
          [40, g.nod],
          [84, g.kneel],
          [180, g.kneel],
          [214, g.heed],
          [270, g.heed],
          [310, g.nod],
          [354, g.nod],
          [400, g.ease],
        ],
        // the knuckles on the floor, twice, the way she does it
        touch: [
          {
            limb: 'armN',
            to: 'floor',
            at: (t) => [0.62, 0.1 + 0.16 * Math.abs(Math.sin((t - 128) * (Math.PI / 22))), 0.2],
            when: [92, 110, 172, 190],
          },
        ],
        gaze: (t) => span(t, [180, 200, 370, 390]) * 0.8,
        show(k, { t, x, d }) {
          if (t === 128 || t === 150) k.fx.shock(x + d * 0.62, 0.05, '#ffe27a', 0.8, 0.5, true);
        },
      };
    },
    loser: (g) => ({
      mood: [
        [114, 'calm'],
        [130, 'awe'],
        [196, 'glad'],
      ],
      sounds: [
        [196, 'tap'],
        [214, 'tap'],
        [250, 'giggle'],
        [330, 'heart'],
      ],
      keys: [
        [0, g.ease],
        [114, g.peer],
        [134, g.jolt],
        [164, g.shy],
        [190, g.offer],
        [226, g.offer],
        [254, g.laugh],
        [290, g.laugh],
        [324, g.bow],
        [352, g.bow],
        [400, g.ease],
      ],
      move: (t, out) => bend(out, 2, 2.5 * span(t, [252, 260, 282, 292]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [120, 134, 300, 320]) * 0.8,
    }),
  },
  /** It has to be settled who of them was the real one. */
  god: {
    name: 'Хто тут Перун',
    time: 400,
    up: 84,
    gap: 1.7,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [124, 'keen'],
        [200, 'awe'],
        [260, 'glad'],
      ],
      sounds: [
        [26, 'far'],
        [130, 'cough'],
        [270, 'hum'],
      ],
      keys: [
        [0, g.ease],
        [28, g.lift],
        [96, g.lift],
        [130, g.peer],
        [186, g.peer],
        [204, g.jolt],
        [232, g.jolt],
        [264, g.laugh],
        [300, g.laugh],
        [336, g.bow],
        [360, g.bow],
        [400, g.ease],
      ],
      move: (t, out) => bend(out, 2, 3 * span(t, [262, 270, 292, 302]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [104, 124, 370, 390]) * 0.8,
    }),
    loser(g) {
      const pointing = mix(g.lift, { armN: [92, 6], foreN: [6], handN: [-10] });
      return {
        mood: [
          [120, 'proud'],
          [204, 'awe'],
          [268, 'glad'],
        ],
        sounds: [
          [124, 'hum'],
          [200, 'far'],
          [276, 'hum'],
        ],
        keys: [
          [0, g.ease],
          [120, g.lift],
          [150, pointing],
          [186, pointing],
          [205, g.jolt],
          [232, g.jolt],
          [270, g.laugh],
          [304, g.laugh],
          [336, g.bow],
          [360, g.bow],
          [400, g.ease],
        ],
        move: (t, out) => bend(out, 2, 3 * span(t, [268, 276, 296, 306]) * Math.sin(t * 0.8 + 1)),
        gaze: (t) => span(t, [126, 144, 370, 390]) * 0.8,
        show(k, { t, x, d }) {
          // the sky answers between the two of them
          if (t === 200) k.fx.thunder(x + d * 0.85, 0.5);
        },
      };
    },
  },
  /** Now he will tell him where the thunder is. He leans over, whispers, and it is a riddle again. */
  veles: {
    name: 'Скажи прямо',
    time: 420,
    up: 84,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [110, 'rage'],
        [200, 'keen'],
        [268, 'pain'],
        [320, 'glad'],
      ],
      sounds: [
        [24, 'far'],
        [120, 'cough'],
        [270, 'rumble'],
        [326, 'hum'],
      ],
      keys: [
        [0, g.ease],
        [28, g.lift],
        [90, g.lift],
        [118, g.reach],
        [166, g.reach],
        [200, g.peer],
        [256, g.peer],
        [272, g.deaf],
        [304, g.deaf],
        [330, g.laugh],
        [362, g.laugh],
        [420, g.ease],
      ],
      move: (t, out) => bend(out, 2, 3 * span(t, [328, 336, 360, 368]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [96, 114, 382, 400]) * 0.8,
    }),
    loser: (g) => ({
      way: [
        [150, 0],
        [194, 0.5],
        [290, 0.5],
        [340, 0],
      ],
      mood: [
        [122, 'calm'],
        [190, 'keen'],
        [270, 'glad'],
      ],
      sounds: [
        [130, 'snort'],
        [206, 'hum'],
        [232, 'hum'],
        [276, 'chuckle'],
        [302, 'chuckle'],
      ],
      keys: [
        [0, g.ease],
        [120, g.aloof],
        [150, g.aloof],
        [198, g.peer],
        [256, g.peer],
        [278, g.laugh],
        [322, g.laugh],
        [350, g.bow],
        [376, g.bow],
        [420, g.ease],
      ],
      move: (t, out) => bend(out, 2, 3 * span(t, [276, 284, 320, 328]) * Math.sin(t * 0.8 + 1)),
      gaze: (t) => span(t, [160, 178, 382, 400]) * 0.8,
    }),
  },
};
