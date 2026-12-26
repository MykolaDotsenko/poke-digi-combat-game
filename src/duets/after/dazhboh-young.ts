import { mix } from '../../render/poses';
import { bend } from '../../render/body';
import { span } from '../../render/units';
import type { Endings } from '../score';
import { KNEEL, gestures, kid } from '../gestures';
import { poses } from '../../cast/dazhboh/poses';

const gift = mix(gestures(poses.ease).heed, { armF: [84, 14], foreF: [30], handF: [34] });

/** What happens when one of the two is a cub, or both. */
export const dazhbohYoung: Omit<Endings, 'over'> = {
  /** To win is nice. To do it all over again is nicer. */
  cub: {
    name: 'А давай іще раз',
    time: 330,
    up: 76,
    gap: 1.2,
    winner: () => ({
      mood: [
        [0, 'glad'],
        [70, 'awe'],
        [130, 'keen'],
        [210, 'glad'],
      ],
      sounds: [
        [14, 'peep'],
        [40, 'giggle'],
        [136, 'peep'],
        [222, 'giggle'],
      ],
      frames: [
        [0, {}],
        [14, { y: 0.2, sq: 1.1, wing: 1, jaw: 0.9, nod: 14 }],
        [28, { sq: 0.84, wing: 0.6 }],
        [40, { ...kid.giggle, wing: 0.7 }],
        [62, { ...kid.giggle, wing: 0.6 }],
        [90, { nod: -8, tilt: 14 }],
        [136, { x: 0.1, wing: 0.9, nod: 4, jaw: 0.4 }],
        [190, { x: 0.1, wing: 0.9, nod: 4 }],
        [220, { y: 0.2, sq: 1.1, wing: 1, jaw: 0.9, nod: 12 }],
        [236, { sq: 0.86, wing: 0.7 }],
        [254, { ...kid.giggle, wing: 0.7 }],
        [330, {}],
      ],
      show(k, { t, x }) {
        if (t === 220) k.fx.glints(x, 1, 10, 2.4);
      },
    }),
    loser: () => ({
      mood: [
        [114, 'awe'],
        [160, 'keen'],
        [216, 'glad'],
      ],
      sounds: [
        [122, 'peep'],
        [230, 'giggle'],
      ],
      frames: [
        [0, {}],
        [112, { sq: 0.92 }],
        [146, { nod: 10, tilt: -12 }],
        [190, { nod: 10, sq: 1.04 }],
        [232, kid.giggle],
        [284, kid.giggle],
        [330, {}],
      ],
    }),
  },
  /** A ray of one's own, for the way home. */
  small: {
    name: 'Промінь у долоню',
    time: 400,
    up: 74,
    gap: 1.6,
    winner: (g) => ({
      feet: [...KNEEL],
      mood: [
        [0, 'awe'],
        [60, 'calm'],
        [130, 'keen'],
        [240, 'glad'],
      ],
      sounds: [
        [12, 'cough'],
        [150, 'glint'],
        [246, 'laugh'],
        [320, 'hum'],
      ],
      keys: [
        [0, g.ease],
        [16, g.jolt],
        [40, g.jolt],
        [76, g.kneel],
        [130, g.heed],
        [156, gift],
        [226, gift],
        [256, g.heed],
        [330, g.heed],
        [400, g.ease],
      ],
      move: (t, out) => bend(out, 2, 2.5 * span(t, [244, 252, 278, 290]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [30, 48, 366, 384]) * 0.8,
      show(k, { t, x, d }) {
        if (t === 150) k.fx.dawn(x + d * 0.8, 0.9, 0.6, 1.2, 0.4);
        if (t === 212) k.fx.glints(x + d * 1.1, 0.8, 10, 1.6);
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
        [112, 'keen'],
        [170, 'awe'],
        [256, 'glad'],
      ],
      sounds: [
        [118, 'peep'],
        [214, 'peep'],
        [264, 'giggle'],
      ],
      frames: [
        [0, {}],
        [112, { sq: 0.92 }],
        [150, { nod: 14 }],
        [196, { nod: 10, x: 0.1, tilt: 12 }],
        [214, { y: 0.14, nod: 16, sq: 1.08, jaw: 0.7 }],
        [230, { sq: 0.88 }],
        [264, kid.giggle],
        [310, kid.giggle],
        [400, {}],
      ],
    }),
  },
  /** He is sure that the big one has let him win, and thanks him for it. */
  big: {
    name: 'Дякую, що впали',
    time: 370,
    up: 96,
    gap: 1.4,
    winner: () => ({
      mood: [
        [0, 'glad'],
        [50, 'awe'],
        [130, 'keen'],
        [220, 'glad'],
      ],
      sounds: [
        [14, 'peep'],
        [60, 'tock'],
        [140, 'peep'],
        [240, 'giggle'],
      ],
      frames: [
        [0, {}],
        [14, { y: 0.22, sq: 1.1, wing: 1, jaw: 0.9, nod: 14 }],
        [28, { sq: 0.84, wing: 0.6 }],
        [60, { nod: 6, look: 24 }],
        [90, { nod: 6, look: -24 }],
        [140, { nod: 22, wing: 0.5, jaw: 0.4 }],
        [180, { bend: -16, nod: -18, wing: 0.7 }],
        [208, { bend: -16, nod: -18, wing: 0.7 }],
        [240, { ...kid.giggle, wing: 0.9 }],
        [300, { ...kid.giggle, wing: 0.7 }],
        [370, {}],
      ],
      show(k, { t, x }) {
        if (t === 16) k.fx.glints(x, 1, 10, 2.2);
      },
    }),
    loser: (g) => ({
      mood: [
        [136, 'awe'],
        [200, 'glad'],
      ],
      sounds: [[240, 'giggle']],
      keys: [
        [0, g.ease],
        [134, g.peer],
        [176, g.peer],
        [206, g.bow],
        [232, g.bow],
        [252, g.laugh],
        [290, g.laugh],
        [320, g.nod],
        [340, g.nod],
        [370, g.ease],
      ],
      move: (t, out) => bend(out, 2, 2.5 * span(t, [250, 258, 284, 294]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [140, 158, 342, 360]) * 0.8,
    }),
  },
};
