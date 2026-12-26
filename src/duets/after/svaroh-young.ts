import { mix } from '../../render/poses';
import { bend } from '../../render/body';
import { span } from '../../render/units';
import type { Endings } from '../score';
import { KNEEL, gestures, kid } from '../gestures';
import { poses } from '../../cast/svaroh/poses';

const fitting = mix(gestures(poses.ease).heed, { armN: [66, 6], foreN: [44], armF: [70, 4], foreF: [34], head: [-2, 0, -4] });

/** What happens when one of the two is a cub, or both. */
export const svarohYoung: Omit<Endings, 'over'> = {
  /** Whoever has fallen is dented. A dent is a serious matter. */
  cub: {
    name: 'Рихтування',
    time: 360,
    up: 76,
    gap: 1.2,
    winner: () => ({
      way: [
        [104, 0],
        [130, 0.3],
        [230, 0.3],
        [284, 0],
      ],
      mood: [
        [0, 'proud'],
        [80, 'keen'],
        [230, 'awe'],
        [260, 'glad'],
      ],
      sounds: [
        [16, 'clank'],
        [150, 'clink'],
        [176, 'clink'],
        [202, 'clink'],
        [270, 'giggle'],
      ],
      frames: [
        [0, {}],
        [8, { wing: 1, sq: 1.1 }],
        [16, { wing: 0, sq: 0.84, nod: 8 }],
        [40, { wing: 0.8, sq: 1.04, nod: 16, jaw: 0.6 }],
        [90, { nod: -10, tilt: 14 }],
        [138, { wing: 0.8, sq: 1.02 }],
        [150, { wing: 0, sq: 0.94, nod: -6 }],
        [164, { wing: 0.8, sq: 1.02 }],
        [176, { wing: 0, sq: 0.94, nod: -6 }],
        [190, { wing: 0.8, sq: 1.02 }],
        [202, { wing: 0, sq: 0.94, nod: -6 }],
        [236, { nod: 4, tilt: -14 }],
        [272, kid.giggle],
        [320, kid.giggle],
        [360, {}],
      ],
      show(k, { t, x, d }) {
        if (t === 150 || t === 176 || t === 202) k.fx.sparks(x + d * 0.6, 0.6, 4, 2.4);
      },
    }),
    loser: () => ({
      mood: [
        [114, 'awe'],
        [152, 'pain'],
        [214, 'awe'],
        [264, 'glad'],
      ],
      sounds: [
        [122, 'peep'],
        [276, 'giggle'],
      ],
      frames: [
        [0, {}],
        [112, { sq: 0.92 }],
        [150, { sq: 0.88, shut: 0.9 }],
        [204, { sq: 0.88, shut: 0.9 }],
        [226, { sq: 1.08, nod: 14 }],
        [250, { nod: 4, tilt: 14 }],
        [278, kid.giggle],
        [322, kid.giggle],
        [360, {}],
      ],
    }),
  },
  /** Small things are the hardest to make. This one took him the whole fight. */
  small: {
    name: 'Підкова за розміром',
    time: 420,
    up: 74,
    gap: 1.5,
    winner: (g) => ({
      feet: [...KNEEL],
      mood: [
        [0, 'awe'],
        [60, 'calm'],
        [140, 'keen'],
        [260, 'glad'],
      ],
      sounds: [
        [16, 'cough'],
        [160, 'clink'],
        [184, 'clink'],
        [208, 'clink'],
        [280, 'laugh'],
      ],
      keys: [
        [0, g.ease],
        [18, g.peer],
        [44, g.peer],
        [84, g.kneel],
        [120, g.heed],
        [146, fitting],
        [214, fitting],
        [250, g.heed],
        [350, g.heed],
        [420, g.ease],
      ],
      move(t, out) {
        for (const a of [160, 184, 208]) bend(out, 5, 24 * span(t, [a - 14, a - 4, a - 3, a]));
        bend(out, 2, 2.5 * span(t, [278, 286, 312, 324]) * Math.sin(t * 0.8));
      },
      gaze: (t) => span(t, [30, 48, 382, 400]) * 0.8,
      show(k, { t, x, d }) {
        if (t === 160 || t === 184 || t === 208) k.fx.sparks(x + d * 0.9, 0.4, 4, 2.4);
      },
    }),
    loser: () => ({
      mood: [
        [112, 'awe'],
        [170, 'keen'],
        [230, 'awe'],
        [280, 'glad'],
      ],
      sounds: [
        [118, 'peep'],
        [244, 'hop'],
        [290, 'giggle'],
      ],
      frames: [
        [0, {}],
        [112, { sq: 0.92 }],
        [150, { nod: 14 }],
        [200, { nod: -16, tilt: 8 }],
        [230, { sq: 0.86, nod: -16 }],
        [246, { y: 0.2, sq: 1.1, nod: 10, jaw: 0.6 }],
        [262, { sq: 0.84 }],
        [292, kid.giggle],
        [340, kid.giggle],
        [420, {}],
      ],
    }),
  },
  /** He walks round the fallen one and taps here and there, because that is how one accepts a delivery. */
  big: {
    name: 'Приймаю роботу',
    time: 390,
    up: 98,
    gap: 1.4,
    winner: () => ({
      mood: [
        [0, 'awe'],
        [60, 'keen'],
        [150, 'proud'],
        [260, 'glad'],
      ],
      sounds: [
        [14, 'peep'],
        [66, 'tock'],
        [86, 'tock'],
        [160, 'clank'],
        [270, 'giggle'],
      ],
      frames: [
        [0, {}],
        [14, { sq: 0.8, nod: 20 }],
        [52, { x: 0.2, wing: 0.7, nod: 4 }],
        [66, { x: 0.26, wing: 0, nod: -8 }],
        [76, { x: 0.2, wing: 0.7, nod: 4 }],
        [86, { x: 0.26, wing: 0, nod: -8 }],
        [130, { nod: 14, tilt: 14 }],
        [150, { wing: 1, sq: 1.12, nod: 18 }],
        [160, { wing: 0, sq: 0.9, nod: 16 }],
        [210, { nod: 22, wing: 0.4 }],
        [272, { ...kid.giggle, wing: 0.7 }],
        [328, { ...kid.giggle, wing: 0.5 }],
        [390, {}],
      ],
      show(k, { t, x }) {
        if (t === 160) k.fx.sparks(x, 0.7, 14, 4);
      },
    }),
    loser: (g) => ({
      mood: [
        [138, 'awe'],
        [230, 'glad'],
      ],
      sounds: [[262, 'giggle']],
      keys: [
        [0, g.ease],
        [136, g.peer],
        [190, g.peer],
        [226, g.nod],
        [246, g.nod],
        [272, g.laugh],
        [310, g.laugh],
        [336, g.bow],
        [358, g.bow],
        [390, g.ease],
      ],
      move: (t, out) => bend(out, 2, 2.5 * span(t, [270, 278, 304, 314]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [142, 160, 360, 378]) * 0.8,
    }),
  },
};
