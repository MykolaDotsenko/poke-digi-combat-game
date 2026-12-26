import { mix } from '../../render/poses';
import { bend } from '../../render/body';
import { span } from '../../render/units';
import type { Endings } from '../score';
import { KNEEL, kid } from '../gestures';

/** What happens when one of the two is a cub, or both. */
export const wolfYoung: Omit<Endings, 'over'> = {
  /** He licks the other one's nose until it gets up. There is no other cure, and none is needed. */
  cub: {
    name: 'Лизь, і минулося',
    time: 360,
    up: 76,
    gap: 1.2,
    winner: () => ({
      way: [
        [20, 0],
        [50, 0.4],
        [150, 0.4],
        [210, 0],
      ],
      mood: [
        [0, 'awe'],
        [60, 'keen'],
        [140, 'glad'],
      ],
      sounds: [
        [14, 'whine'],
        [66, 'lick'],
        [84, 'lick'],
        [102, 'lick'],
        [160, 'yip'],
        [260, 'giggle'],
      ],
      frames: [
        [0, {}],
        [14, { nod: -8, ear: -40 }],
        [56, { nod: -18, bend: -8, jaw: 0.3 }],
        [66, { nod: -8, bend: -6, jaw: 0.5 }],
        [75, { nod: -18, bend: -8, jaw: 0.3 }],
        [84, { nod: -8, bend: -6, jaw: 0.5 }],
        [93, { nod: -18, bend: -8, jaw: 0.3 }],
        [102, { nod: -8, bend: -6, jaw: 0.5 }],
        [130, { nod: 10, ear: 30, tilt: 14 }],
        [160, { pitch: -18, nod: 20, fr: 60, fl: 60, tail: 50, jaw: 0.6 }],
        [230, { pitch: -18, nod: 20, fr: 60, fl: 60, tail: 50, jaw: 0.6 }],
        [262, kid.giggle],
        [316, kid.giggle],
        [360, {}],
      ],
      move: (t) => ({ wag: 44 * span(t, [120, 136, 310, 336]) * Math.sin(t * 0.85) }),
    }),
    loser: () => ({
      mood: [
        [114, 'awe'],
        [170, 'keen'],
        [250, 'glad'],
      ],
      sounds: [
        [120, 'sneeze'],
        [270, 'giggle'],
      ],
      frames: [
        [0, {}],
        [112, { sq: 0.92 }],
        [122, { sq: 0.86, nod: -20, shut: 1 }],
        [140, { nod: 10 }],
        [190, { nod: 6, tilt: 14 }],
        [230, { sq: 1.06, nod: 12 }],
        [272, kid.giggle],
        [320, kid.giggle],
        [360, {}],
      ],
    }),
  },
  /** He lifts the small chin with one claw. The ears will come later. */
  small: {
    name: 'Вуха вище',
    time: 420,
    up: 74,
    gap: 1.4,
    winner: (g) => ({
      feet: [...KNEEL],
      mood: [
        [0, 'awe'],
        [60, 'calm'],
        [180, 'proud'],
        [280, 'glad'],
      ],
      sounds: [
        [16, 'whine'],
        [150, 'huff'],
        [300, 'yip'],
      ],
      keys: [
        [0, g.ease],
        [20, g.peer],
        [46, g.peer],
        [84, g.kneel],
        [130, g.heed],
        [230, g.heed],
        [270, mix(g.heed, { head: [30, 0, 0] })],
        [350, g.heed],
        [420, g.ease],
      ],
      touch: [{ limb: 'armN', to: 'mate', on: 'mouth', at: () => [0.04, -0.02, 0.02], when: [140, 162, 210, 232] }],
      move: (t, out) => bend(out, 2, 2.5 * span(t, [296, 304, 330, 342]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [30, 48, 382, 400]) * 0.8,
    }),
    loser: () => ({
      mood: [
        [112, 'weary'],
        [170, 'awe'],
        [220, 'proud'],
        [300, 'glad'],
      ],
      sounds: [
        [120, 'peep'],
        [240, 'hop'],
        [310, 'giggle'],
      ],
      frames: [
        [0, {}],
        [112, { sq: 0.9, nod: -14 }],
        [160, { sq: 0.92, nod: -12 }],
        [180, { sq: 1.04, nod: 14, ear: 30 }],
        [230, { sq: 1.08, nod: 16, ear: 40 }],
        [250, { y: 0.14, sq: 1.1, nod: 16, ear: 40, wing: 0.6 }],
        [264, { sq: 0.86 }],
        [312, kid.giggle],
        [350, kid.giggle],
        [420, {}],
      ],
    }),
  },
  /** He has caught somebody ten times his size, and has no idea what one does with it. */
  big: {
    name: 'Я його впіймав. А далі?',
    time: 390,
    up: 98,
    gap: 1.4,
    winner: () => ({
      mood: [
        [0, 'awe'],
        [50, 'proud'],
        [140, 'dread'],
        [250, 'glad'],
      ],
      sounds: [
        [14, 'yip'],
        [66, 'howlet'],
        [150, 'whine'],
        [270, 'pant'],
      ],
      frames: [
        [0, {}],
        [14, { y: 0.2, sq: 1.1, ear: 40 }],
        [30, { sq: 0.84 }],
        [64, { bend: 24, nod: 38, jaw: 0.8, sq: 1.08, ear: -46, shut: 1 }],
        [112, { bend: 24, nod: 38, jaw: 0.8, sq: 1.08, ear: -46, shut: 1 }],
        [140, { x: -0.1, sq: 0.84, nod: 14, ear: -40 }],
        [200, { x: -0.1, sq: 0.88, nod: 16, tilt: 14, ear: -10 }],
        [262, { ...kid.sit, nod: 12, jaw: 0.6, tail: 40 }],
        [336, { ...kid.sit, nod: 12, jaw: 0.6, tail: 40 }],
        [390, {}],
      ],
      move: (t) => ({ wag: 40 * span(t, [240, 256, 330, 362]) * Math.sin(t * 0.85) }),
      show(k, { t, mouth: m, d, size }) {
        if (t > 64 && t < 108 && t % 14 === 0) k.fx.howl(m.x, m.y, d, 1, 0.7 * size);
      },
    }),
    loser: (g) => ({
      mood: [
        [138, 'awe'],
        [220, 'glad'],
      ],
      sounds: [[250, 'giggle']],
      keys: [
        [0, g.ease],
        [136, g.peer],
        [190, g.peer],
        [226, g.reach],
        [262, g.reach],
        [290, g.laugh],
        [320, g.laugh],
        [346, g.bow],
        [362, g.bow],
        [390, g.ease],
      ],
      move: (t, out) => bend(out, 2, 2.5 * span(t, [288, 296, 314, 324]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [142, 160, 362, 380]) * 0.8,
    }),
  },
};
