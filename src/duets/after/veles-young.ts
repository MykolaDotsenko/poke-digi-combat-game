import { mix } from '../../render/poses';
import { bend } from '../../render/body';
import { span } from '../../render/units';
import type { Endings } from '../score';
import { KNEEL, gestures, kid } from '../gestures';
import { poses } from '../../cast/veles/poses';

const gift = mix(gestures(poses.ease).heed, { armF: [84, 14], foreF: [30], handF: [34] });

/** What happens when one of the two is a cub, or both. */
export const velesYoung: Omit<Endings, 'over'> = {
  /** He asks whether it hurt. Then he asks the mushroom. */
  cub: {
    name: 'А чого ти впав',
    time: 330,
    up: 76,
    gap: 1.2,
    winner: () => ({
      mood: [
        [0, 'awe'],
        [60, 'keen'],
        [170, 'awe'],
        [214, 'glad'],
      ],
      sounds: [
        [20, 'peep'],
        [76, 'peep'],
        [150, 'creak'],
        [222, 'giggle'],
      ],
      frames: [
        [0, {}],
        [20, { y: 0.1, wing: 0.8, jaw: 0.6 }],
        [32, { sq: 0.88 }],
        [70, { tilt: 22, nod: 6, jaw: 0.4 }],
        [110, { tilt: -22, nod: 6 }],
        [150, { nod: 26 }],
        [190, { nod: 26, tilt: 8 }],
        [222, { ...kid.giggle, wing: 0.6 }],
        [276, { ...kid.giggle, wing: 0.5 }],
        [330, {}],
      ],
      show(k, { t, x }) {
        if (t === 222) k.fx.leaves(x, 1, 6, 1.8);
      },
    }),
    loser: () => ({
      mood: [
        [114, 'awe'],
        [170, 'keen'],
        [220, 'glad'],
      ],
      sounds: [
        [122, 'peep'],
        [230, 'giggle'],
      ],
      frames: [
        [0, {}],
        [112, { sq: 0.92 }],
        [140, { nod: 12, tilt: -14 }],
        [196, { nod: 18, tilt: 10 }],
        [232, kid.giggle],
        [284, kid.giggle],
        [330, {}],
      ],
    }),
  },
  /** The small one gets an acorn, and with it something to think about for a hundred years. */
  small: {
    name: 'Жолудь на згадку',
    time: 400,
    up: 74,
    gap: 1.6,
    winner: (g) => ({
      feet: [...KNEEL],
      mood: [
        [0, 'proud'],
        [36, 'calm'],
        [130, 'keen'],
        [240, 'glad'],
      ],
      sounds: [
        [24, 'tock'],
        [150, 'pluck'],
        [244, 'chuckle'],
      ],
      keys: [
        [0, g.ease],
        [24, poses.rests],
        [70, g.kneel],
        [130, g.heed],
        [156, gift],
        [226, gift],
        [256, g.heed],
        [330, g.heed],
        [400, g.ease],
      ],
      move: (t, out) => bend(out, 2, 2.5 * span(t, [242, 250, 276, 288]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [40, 58, 366, 384]) * 0.8,
      show(k, { t, x, d }) {
        if (t === 150) k.fx.leaves(x + d * 0.7, 1, 6, 1.4);
      },
    }),
    loser: () => ({
      way: [
        [150, 0],
        [190, 0.5],
        [300, 0.5],
        [370, 0],
      ],
      mood: [
        [112, 'awe'],
        [170, 'keen'],
        [212, 'awe'],
        [256, 'glad'],
      ],
      sounds: [
        [118, 'peep'],
        [264, 'giggle'],
      ],
      frames: [
        [0, {}],
        [112, { sq: 0.92 }],
        [150, { nod: 16 }],
        [196, { nod: 12, x: 0.1, tilt: 14 }],
        [226, { nod: 12, x: 0.1, tilt: -14 }],
        [264, kid.giggle],
        [310, kid.giggle],
        [400, {}],
      ],
    }),
  },
  /** He has felled something large, and wants to know what it is called. */
  big: {
    name: 'А як тебе звати',
    time: 360,
    up: 96,
    gap: 1.4,
    winner: () => ({
      mood: [
        [0, 'awe'],
        [50, 'keen'],
        [150, 'awe'],
        [210, 'glad'],
      ],
      sounds: [
        [16, 'peep'],
        [60, 'creak'],
        [120, 'peep'],
        [236, 'giggle'],
      ],
      frames: [
        [0, {}],
        [16, { y: 0.12, wing: 0.9, jaw: 0.7 }],
        [30, { sq: 0.88 }],
        [60, { look: 30, nod: 8 }],
        [90, { look: -30, nod: 8 }],
        [124, { nod: 20, tilt: 16, jaw: 0.4 }],
        [180, { nod: 26, tilt: -16 }],
        [236, { ...kid.giggle, wing: 0.6 }],
        [300, { ...kid.giggle, wing: 0.5 }],
        [360, {}],
      ],
    }),
    loser: (g) => ({
      mood: [
        [136, 'awe'],
        [200, 'glad'],
      ],
      sounds: [[226, 'giggle']],
      keys: [
        [0, g.ease],
        [134, g.peer],
        [184, g.peer],
        [204, g.shy],
        [228, g.laugh],
        [262, g.laugh],
        [296, g.bow],
        [324, g.bow],
        [360, g.ease],
      ],
      move: (t, out) => bend(out, 2, 2.5 * span(t, [226, 234, 254, 264]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [140, 158, 332, 350]) * 0.8,
    }),
  },
};
