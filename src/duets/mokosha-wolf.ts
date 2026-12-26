import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid, laughs } from './gestures';
import { poses } from '../cast/mokosha/poses';
import { W, they } from './grey';

/** Seven grey threads run from her fingers to somewhere behind him. She plucks them, one by one. */
const M = gestures(poses.ease),
  PLUCK = [150, 176, 202, 228, 254, 280, 320];
const pluck = mix(M.offer, { armN: [72, 2], foreN: [70], armF: [66, 4], foreF: [66], head: [-12, 0, -6] });
const grown = duet(
  'Сім сірих ниток',
  700,
  {
    mood: [
      [0, 'calm'],
      [120, 'keen'],
      [330, 'awe'],
      [430, 'calm'],
      [520, 'glad'],
    ],
    sounds: [[50, 'lull'], ...PLUCK.map((t) => [t, 'pluck'] as const), [360, 'harp'], [540, 'laugh']],
    keys: [
      [0, M.ease],
      [70, M.peer],
      [110, M.peer],
      [136, pluck],
      [330, pluck],
      [370, M.lift],
      [430, M.lift],
      [470, M.give],
      [520, M.give],
      [556, M.laugh],
      [590, M.laugh],
      [622, poses.bow],
      [646, poses.bow],
      [700, M.ease],
    ],
    move(t, out) {
      for (const a of PLUCK) bend(out, 5, 14 * span(t, [a - 8, a, a + 1, a + 9]));
      laughs(552, 588)(t, out);
    },
    gaze: (t) => span(t, [50, 68, 124, 140]) * 0.8 + span(t, [340, 358, 664, 680]) * 0.8,
    show(k, { t, x, d, hand, mate }) {
      if (t > 136 && t < 440 && mate)
        for (let i = 0; i < 3; i++)
          k.fx.strand(`grey${i}`, hand, { x: mate.core.x + d * (0.5 + i * 0.5), y: 0.9 + i * 0.25, z: -0.6 - i * 0.2 }, 0.12, 0.03);
      if (PLUCK.includes(t)) k.fx.fleck({ x: x + d * 0.7, y: 1.5, z: 0.4 }, 4, '#c4d4ff', 1.2);
    },
  },
  {
    mood: [
      [0, 'calm'],
      [100, 'keen'],
      [180, 'awe'],
      [330, 'weary'],
      [400, 'awe'],
      [540, 'glad'],
    ],
    sounds: [
      [110, 'huff'],
      [190, 'whine'],
      [350, 'answer'],
      [560, 'huff'],
    ],
    keys: [
      [0, EASE],
      [90, W.peer],
      [146, W.peer],
      [160, W.jolt],
      [196, mix(EASE, { head: [12, 0, 34] })],
      [330, mix(EASE, { head: [12, 0, 34] })],
      [370, W.hug],
      [430, W.hug],
      [470, W.lift],
      [510, W.reach],
      [548, W.reach],
      [590, W.bow],
      [644, W.bow],
      [700, EASE],
    ],
    move(t, out) {
      // every thread pulls at him a little
      for (const a of PLUCK) bend(out, 2, 4 * span(t, [a, a + 5, a + 6, a + 20]));
    },
    gaze: (t) => span(t, [40, 58, 150, 164]) * 0.8 + span(t, [480, 498, 654, 672]) * 0.8,
    show: (k, s) => they(k, s, 330, 620, 7),
  },
);
/** A living reel and somebody whose greatest gift is to bring things back. */
const cub = duet<Whim>(
  'Принесу ще раз!',
  440,
  {
    way: [
      [110, 0],
      [150, -0.5],
      [210, -0.5],
      [250, 0],
    ],
    mood: [
      [0, 'keen'],
      [110, 'dread'],
      [190, 'awe'],
      [270, 'glad'],
    ],
    sounds: [
      [50, 'peep'],
      [112, 'spin'],
      [260, 'peep'],
      [320, 'giggle'],
    ],
    frames: [
      [0, {}],
      [50, { nod: 12 }],
      [100, { sq: 0.86, nod: 6 }],
      [116, { roll: 0 }],
      [150, { roll: 360, nod: 0 }],
      [200, { roll: 360, sq: 0.9, nod: 14 }],
      [250, { roll: 720 }],
      [280, { roll: 720, nod: 12, tilt: 14 }],
      [320, { ...kid.giggle, roll: 720 }],
      [364, { ...kid.giggle, roll: 720 }],
      [440, { roll: 720 }],
    ],
  },
  {
    way: [
      [130, 0],
      [176, 0.9],
      [216, 0.9],
      [262, 0.2],
      [370, 0.2],
      [420, 0],
    ],
    mood: [
      [0, 'keen'],
      [120, 'glad'],
      [280, 'proud'],
      [330, 'glad'],
    ],
    sounds: [
      [60, 'yip'],
      [130, 'yip'],
      [200, 'growlet'],
      [290, 'pant'],
    ],
    frames: [
      [0, {}],
      [60, { ...kid.lurk, ear: 30 }],
      [112, { ...kid.lurk, ear: 40, wag: 30 }],
      [140, { ...kid.fly, y: 0.2 }],
      [176, { nod: -14, jaw: 0.8 }],
      [200, { nod: -8, jaw: 0.2 }],
      [262, { nod: -8, jaw: 0.2, tail: 40 }],
      [290, { ...kid.sit, jaw: 0.6, nod: 14, tail: 40 }],
      [366, { ...kid.sit, jaw: 0.6, nod: 14, tail: 40 }],
      [440, {}],
    ],
    move: (t) => ({ wag: 44 * span(t, [276, 288, 370, 400]) * Math.sin(t * 0.85) }),
  },
);
export default { grown, cub } satisfies Scenes;
