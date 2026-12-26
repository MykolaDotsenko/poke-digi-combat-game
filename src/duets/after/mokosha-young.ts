import { mix } from '../../render/poses';
import { bend } from '../../render/body';
import { span } from '../../render/units';
import type { Endings } from '../score';
import { KNEEL, gestures, kid } from '../gestures';
import { poses } from '../../cast/mokosha/poses';

const tieUp = mix(gestures(poses.ease).heed, { armN: [70, 4], foreN: [40], armF: [72, 4], foreF: [40], head: [-4, 0, -4] });

/** What happens when one of the two is a cub, or both. */
export const mokoshaYoung: Omit<Endings, 'over'> = {
  /** Whoever has fallen gets a bow. Whoever has not would like one, too. */
  cub: {
    name: 'Бантик обом',
    time: 350,
    up: 76,
    gap: 1.2,
    winner: () => ({
      way: [
        [110, 0],
        [140, 0.3],
        [230, 0.3],
        [280, 0],
      ],
      mood: [
        [0, 'proud'],
        [90, 'keen'],
        [190, 'awe'],
        [240, 'glad'],
      ],
      sounds: [
        [14, 'peep'],
        [100, 'tock'],
        [180, 'tie'],
        [250, 'giggle'],
      ],
      frames: [
        [0, {}],
        [14, { y: 0.18, yaw: 180, sq: 1.08, wing: 1, jaw: 0.8 }],
        [30, { yaw: 360, sq: 0.84, wing: 0.7 }],
        [70, { yaw: 360, nod: 6 }],
        [100, { yaw: 360, nod: -10, tilt: 12 }],
        [146, { yaw: 360, nod: 4, wing: 0.9 }],
        [186, { yaw: 360, nod: 4, wing: 0.9, sq: 1.05 }],
        [214, { yaw: 360, x: -0.06, nod: 8, tilt: 14 }],
        [252, { ...kid.giggle, yaw: 360 }],
        [306, { ...kid.giggle, yaw: 360 }],
        [350, { yaw: 360 }],
      ],
      show(k, { t, x, d }) {
        if (t === 180) k.fx.stitch(x + d * 0.6, 0.9, 0.24, 0.8);
      },
    }),
    loser: () => ({
      mood: [
        [114, 'awe'],
        [190, 'keen'],
        [250, 'glad'],
      ],
      sounds: [
        [122, 'peep'],
        [260, 'giggle'],
      ],
      frames: [
        [0, {}],
        [112, { sq: 0.92 }],
        [150, { sq: 0.9, nod: -8, shut: 0.6 }],
        [186, { sq: 0.9, nod: -8, shut: 0.6 }],
        [206, { sq: 1.05, nod: 12, tilt: 12 }],
        [228, { nod: 12, tilt: -12 }],
        [262, kid.giggle],
        [308, kid.giggle],
        [350, {}],
      ],
    }),
  },
  /** So that he does not trip on the way home. */
  small: {
    name: 'Шнурок на удачу',
    time: 410,
    up: 74,
    gap: 1.5,
    winner: (g) => ({
      feet: [...KNEEL],
      mood: [
        [0, 'awe'],
        [60, 'calm'],
        [130, 'keen'],
        [250, 'glad'],
      ],
      sounds: [
        [14, 'cough'],
        [130, 'lull'],
        [210, 'tie'],
        [260, 'laugh'],
      ],
      keys: [
        [0, g.ease],
        [18, g.peer],
        [44, g.peer],
        [80, g.kneel],
        [120, g.heed],
        [150, tieUp],
        [214, tieUp],
        [250, g.heed],
        [340, g.heed],
        [410, g.ease],
      ],
      move(t, out) {
        bend(out, 5, 12 * span(t, [150, 160, 200, 212]) * Math.sin(t * 0.3));
        bend(out, 2, 2.5 * span(t, [258, 266, 292, 304]) * Math.sin(t * 0.8));
      },
      gaze: (t) => span(t, [30, 48, 372, 390]) * 0.8,
      show(k, { t, x, d }) {
        if (t === 210) k.fx.stitch(x + d * 0.9, 0.5, 0.26, 0.9);
      },
    }),
    loser: () => ({
      mood: [
        [112, 'awe'],
        [170, 'keen'],
        [262, 'glad'],
      ],
      sounds: [
        [118, 'peep'],
        [222, 'peep'],
        [270, 'giggle'],
      ],
      frames: [
        [0, {}],
        [112, { sq: 0.92 }],
        [150, { nod: 14 }],
        [180, { nod: -18, tilt: 10 }],
        [212, { nod: -18, tilt: -8 }],
        [230, { y: 0.14, nod: 14, sq: 1.08, jaw: 0.7 }],
        [246, { sq: 0.86 }],
        [272, kid.giggle],
        [322, kid.giggle],
        [410, {}],
      ],
    }),
  },
  /** The biggest catch in the history of string. */
  big: {
    name: 'Ото вузлисько',
    time: 380,
    up: 96,
    gap: 1.4,
    winner: () => ({
      mood: [
        [0, 'awe'],
        [70, 'proud'],
        [160, 'keen'],
        [250, 'glad'],
      ],
      sounds: [
        [14, 'peep'],
        [60, 'tock'],
        [170, 'pluck'],
        [260, 'giggle'],
      ],
      frames: [
        [0, {}],
        [14, { sq: 0.8, nod: 20 }],
        [50, { nod: 24, sq: 1.04 }],
        [80, { sq: 1.12, nod: 20, wing: 0.9 }],
        [130, { sq: 1.1, nod: 18, wing: 0.9 }],
        [166, { nod: 22, tilt: 12, wing: 0.6 }],
        [210, { nod: 22, tilt: -12, wing: 0.6 }],
        [262, { ...kid.giggle, wing: 0.8 }],
        [318, { ...kid.giggle, wing: 0.6 }],
        [380, {}],
      ],
      show(k, { t, x }) {
        if (t === 80) k.fx.fluff(x, 0.7, 10, 2.4);
      },
    }),
    loser: (g) => ({
      mood: [
        [136, 'awe'],
        [220, 'glad'],
      ],
      sounds: [[250, 'giggle']],
      keys: [
        [0, g.ease],
        [134, g.peer],
        [190, g.peer],
        [222, g.bow],
        [244, g.bow],
        [264, g.laugh],
        [302, g.laugh],
        [330, g.nod],
        [350, g.nod],
        [380, g.ease],
      ],
      move: (t, out) => bend(out, 2, 2.5 * span(t, [262, 270, 296, 306]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [140, 158, 350, 368]) * 0.8,
    }),
  },
};
