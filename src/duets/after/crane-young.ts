import { mix } from '../../render/poses';
import { bend } from '../../render/body';
import { span } from '../../render/units';
import type { Endings } from '../score';
import { kid } from '../gestures';

/** What happens when one of the two is a cub, or both. */
export const craneYoung: Omit<Endings, 'over'> = {
  /** A lap of honour that is a little too high for its legs. */
  cub: {
    name: 'Коло пошани',
    time: 330,
    up: 104,
    gap: 1.35,
    winner: () => ({
      mood: [
        [0, 'proud'],
        [74, 'dread'],
        [100, 'pain'],
        [150, 'awe'],
        [220, 'glad'],
      ],
      sounds: [
        [14, 'flap'],
        [44, 'flap'],
        [66, 'flap'],
        [88, 'thud'],
        [230, 'giggle'],
      ],
      frames: [
        [0, {}],
        [10, { sq: 0.76, wing: 0.7 }],
        [22, { ...kid.fly, x: 0, y: 0.34 }],
        [32, kid.land],
        [42, { sq: 0.72, wing: 0.9 }],
        [56, { ...kid.fly, y: 0.7 }],
        [72, { ...kid.fly, x: -0.4, y: 0.75, pitch: 70, jaw: 0.9 }],
        [88, { x: -0.7, pitch: 180, sq: 0.8, br: 30, bl: -10, wing: 1, shut: 1 }],
        [112, { x: -0.7, pitch: 180, sq: 0.94, br: 20, bl: -20, wing: 0.7 }],
        [176, { x: -0.7, pitch: 180, sq: 0.94, br: -20, bl: 20, wing: 0.7 }],
        [200, { x: -0.5, pitch: 360, sq: 0.84, wing: 0.4 }],
        [230, { ...kid.giggle, x: -0.3, pitch: 374, wing: 0.2 }],
        [284, { ...kid.giggle, x: -0.3, pitch: 374, wing: 0.2 }],
        [330, { pitch: 360 }],
      ],
      move: (t) => ({
        br: 16 * span(t, [104, 112, 170, 178]) * Math.sin(t * 0.3),
        bl: -16 * span(t, [104, 112, 170, 178]) * Math.sin(t * 0.3),
      }),
      show(k, { t, x, d }) {
        if (t === 88) k.fx.powder(x - d * 0.35, 0.3, 0.1, 14, 0.7, '#f4f8ff', true);
      },
    }),
    loser: () => ({
      mood: [
        [144, 'awe'],
        [200, 'glad'],
      ],
      sounds: [
        [146, 'peep'],
        [214, 'giggle'],
      ],
      frames: [
        [0, {}],
        [142, { sq: 0.92 }],
        [160, { ...kid.peek, x: 0.4 }],
        [194, { ...kid.peek, x: 0.4, tilt: 18 }],
        [216, { ...kid.giggle, x: 0.2 }],
        [284, { ...kid.giggle, x: 0.2 }],
        [330, {}],
      ],
      move: (t) => ({ sq: 0.05 * span(t, [214, 222, 274, 284]) * Math.sin(t * 0.9) }),
    }),
  },
  /** He bows to the small ones lowest of all: it is farther down to them. */
  small: {
    name: 'Глибокий уклін',
    time: 350,
    up: 84,
    gap: 1.6,
    winner(g) {
      const low = mix(g.bow, {
        hips: [-48, 0, 22],
        chest: [-24, 0, 6],
        head: [2, 0, -4],
        armN: [-20, 40],
        foreN: [14],
        armF: [-10, 40],
        foreF: [14],
      });
      return {
        mood: [
          [0, 'calm'],
          [24, 'awe'],
          [140, 'calm'],
          [200, 'glad'],
        ],
        sounds: [
          [50, 'ruffle'],
          [150, 'unfold'],
          [270, 'giggle'],
        ],
        keys: [
          [0, g.ease],
          [40, mix(g.peer, { hips: [-26, 0, 24] })],
          [92, mix(g.peer, { hips: [-26, 0, 24] })],
          [124, g.lift],
          [164, low],
          [216, low],
          [252, g.lift],
          [272, g.laugh],
          [296, g.laugh],
          [350, g.ease],
        ],
        touch: [
          { limb: 'armN', to: 'mate', on: 'core', at: (t) => [-0.05 + 0.08 * Math.sin(t * 0.35), 0.2, 0.1], when: [34, 52, 84, 102] },
        ],
        gaze: (t) => span(t, [110, 124, 146, 160]) * 0.4,
      };
    },
    loser: () => ({
      mood: [
        [124, 'awe'],
        [190, 'proud'],
        [246, 'awe'],
        [280, 'glad'],
      ],
      sounds: [
        [66, 'giggle'],
        [122, 'peep'],
        [236, 'thud'],
        [276, 'giggle'],
      ],
      frames: [
        [0, {}],
        [122, { sq: 0.92 }],
        [146, { nod: 26 }],
        [178, { nod: 4, tilt: 10 }],
        [196, { pitch: 12, bend: 12, nod: 16, sq: 1.05, wing: 0.3 }],
        // as low as that is possible only with the nose
        [222, { bend: -24, nod: -34, sq: 0.84, fr: 20, fl: 20 }],
        [236, { x: 0.1, y: 0.05, pitch: -52, bend: -10, sq: 0.84, shut: 1, br: -50, bl: -40, wing: 0.7 }],
        [250, { x: 0.1, y: 0.05, pitch: -52, bend: -10, sq: 0.84, shut: 1, br: -40, bl: -50, wing: 0.7 }],
        [274, kid.giggle],
        [312, kid.giggle],
        [350, {}],
      ],
      move: (t) => ({ look: 28 * span(t, [120, 124, 134, 142]) * Math.sin(t * 0.95) }),
    }),
  },
  /** The youngest victor of the lake wants everything done properly. */
  big: {
    name: 'Як годиться',
    time: 360,
    up: 74,
    gap: 1.6,
    winner: () => ({
      mood: [
        [0, 'awe'],
        [110, 'proud'],
        [234, 'dread'],
        [270, 'glad'],
      ],
      sounds: [
        [24, 'peep'],
        [122, 'flap'],
        [236, 'thud'],
        [280, 'giggle'],
      ],
      frames: [
        [0, {}],
        [24, { ...kid.peek, x: 0.5, tilt: 18 }],
        [54, { ...kid.peek, x: 0.5, tilt: -18 }],
        [80, { nod: 14 }],
        [118, { nod: 24, sq: 0.94 }],
        [132, { pitch: 14, bend: 14, nod: 20, sq: 1.08, wing: 1 }],
        [196, { pitch: 14, bend: 14, nod: 20, sq: 1.08, wing: 0.9 }],
        [222, { bend: -24, nod: -30, sq: 0.86, wing: 0.6 }],
        [236, { x: 0.1, y: 0.05, pitch: -50, bend: -10, sq: 0.84, shut: 1, br: -50, bl: -40, wing: 0.9 }],
        [256, { x: 0.1, y: 0.05, pitch: -50, bend: -10, sq: 0.84, shut: 1, br: -40, bl: -50, wing: 0.7 }],
        [282, { ...kid.giggle, wing: 0.2 }],
        [324, { ...kid.giggle, wing: 0.2 }],
        [360, {}],
      ],
      show(k, { t, x, d }) {
        if (t === 238) k.fx.powder(x + d * 0.2, 0.15, 0.2, 10, 0.5);
      },
    }),
    loser: (g) => ({
      mood: [
        [114, 'awe'],
        [160, 'calm'],
        [250, 'awe'],
        [284, 'glad'],
      ],
      sounds: [[290, 'giggle']],
      keys: [
        [0, g.ease],
        [112, g.nod],
        [146, g.nod],
        [176, g.bow],
        [214, g.bow],
        [244, mix(g.peer, { head: [-14, 0, -4] })],
        [270, mix(g.peer, { head: [-14, 0, -4] })],
        [292, g.laugh],
        [322, g.laugh],
        [360, g.ease],
      ],
      move: (t, out) => bend(out, 2, 2.5 * span(t, [290, 298, 314, 324]) * Math.sin(t * 0.9)),
    }),
  },
};
