import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { poses } from '../cast/mokosha/poses';

/** Three threads, and one of them is out of tune. Only one of the two can hear which. */
const G = gestures(EASE),
  M = gestures(poses.ease);
const PLUCK = [120, 180, 240, 420];
const string = mix(M.offer, { armN: [74, 10], foreN: [60], handN: [-30], armF: [84, 14], foreF: [24], head: [-8, 0, -4] });
const grown = duet(
  'Котра фальшивить',
  660,
  {
    way: [
      [290, 0],
      [340, 0.9],
      [440, 0.9],
      [540, 0],
    ],
    mood: [
      [0, 'calm'],
      [90, 'keen'],
      [244, 'pain'],
      [350, 'keen'],
      [430, 'glad'],
    ],
    sounds: [
      [60, 'tap'],
      [252, 'peep'],
      [360, 'tap'],
      [440, 'heart'],
      [480, 'giggle'],
    ],
    keys: [
      [0, EASE],
      [70, G.nod],
      [104, G.nod],
      [140, mix(G.nod, { head: [-10, 24, 20] })],
      [238, mix(G.nod, { head: [-10, 24, 20] })],
      [250, G.deaf],
      [280, G.deaf],
      [330, G.peer],
      [356, G.reach],
      [404, G.reach],
      [440, G.lift],
      [480, G.laugh],
      [520, G.laugh],
      [660, EASE],
    ],
    move: (t, out) => bend(out, 2, 2.5 * span(t, [478, 486, 516, 524]) * Math.sin(t * 0.8)),
    gaze: (t) => span(t, [30, 48, 612, 630]) * 0.6,
  },
  {
    mood: [
      [0, 'calm'],
      [100, 'keen'],
      [250, 'awe'],
      [370, 'keen'],
      [440, 'glad'],
    ],
    sounds: [...PLUCK.map((t) => [t, 'pluck'] as const), [252, 'snap'], [380, 'tie'], [430, 'harp'], [500, 'laugh']],
    keys: [
      [0, M.ease],
      [70, string],
      [250, string],
      [264, M.jolt],
      [300, M.peer],
      [350, string],
      [450, string],
      [496, M.laugh],
      [540, M.laugh],
      [580, M.nod],
      [600, M.nod],
      [660, M.ease],
    ],
    move(t, out) {
      for (const at of PLUCK) bend(out, 5, -26 * span(t, [at - 14, at - 2, at, at + 5]));
      bend(out, 2, 2.5 * span(t, [494, 502, 536, 544]) * Math.sin(t * 0.8 + 1));
    },
    gaze: (t) => span(t, [40, 58, 612, 630]) * 0.8,
    show(k, { t, x, d }) {
      if (t < 80 || t > 470) return;
      const near = PLUCK.reduce((m, at) => (t >= at ? t - at : m), 99),
        sour = t >= 240 && t < 420;
      for (const i of [0, 1, 2]) {
        const y = 1.25 + i * 0.13,
          mine = t >= 420 || i === (t < 180 ? 0 : t < 240 ? 1 : 2);
        if (sour && t < 380 && i === 2) continue;
        k.fx.strand(
          `string${i}`,
          { x: x + d * 0.35, y, z: 0.45 },
          { x: x + d * 1.15, y: y + 0.05, z: 0.45 },
          mine ? 0.07 * Math.exp(-near * 0.06) * Math.cos(near * 1.4) : 0,
        );
      }
    },
  },
);

/** One end each. Both are sure that something big has bitten. */
const cub = duet<Whim>(
  'Хто смикає?',
  440,
  {
    mood: [
      [0, 'keen'],
      [100, 'awe'],
      [180, 'strike'],
      [270, 'glad'],
    ],
    sounds: [
      [60, 'tap'],
      [110, 'peep'],
      [250, 'thud'],
      [284, 'giggle'],
    ],
    frames: [
      [0, {}],
      [60, { nod: -10 }],
      [104, { x: 0.16, nod: 6 }],
      [130, { x: -0.06, pitch: 12, sq: 0.94 }],
      [180, { x: 0.18, nod: 4 }],
      [214, { x: -0.12, pitch: 18, sq: 0.9 }],
      [240, { x: -0.16, pitch: 20, sq: 0.9 }],
      [252, { x: -0.3, ...kid.sit, wing: 0.8 }],
      [290, { ...kid.giggle, x: -0.2 }],
      [360, { ...kid.giggle, x: -0.1 }],
      [440, {}],
    ],
    show(k, { t, mouth, mate }) {
      if (mate && t > 60 && t < 246) k.fx.strand('tug', mouth, mate.core, 0.04 + 0.05 * Math.abs(Math.sin(t * 0.06)));
      if (t === 252) k.fx.dust(mouth.x, 4, 0.5);
    },
  },
  {
    mood: [
      [0, 'calm'],
      [100, 'keen'],
      [180, 'strike'],
      [250, 'awe'],
      [280, 'glad'],
    ],
    sounds: [
      [108, 'tock'],
      [246, 'snap'],
      [252, 'thud'],
      [290, 'giggle'],
    ],
    frames: [
      [0, {}],
      [60, { nod: -8, wing: 0.7 }],
      [104, { x: -0.06, pitch: 12, sq: 0.94, wing: 0.8 }],
      [130, { x: 0.16, nod: 6, wing: 0.9 }],
      [180, { x: -0.1, pitch: 16, sq: 0.9, wing: 0.8 }],
      [214, { x: 0.12, wing: 0.9 }],
      [240, { x: -0.16, pitch: 20, sq: 0.9, wing: 0.9 }],
      [252, { x: -0.3, ...kid.sit, wing: 1 }],
      [292, { ...kid.giggle, x: -0.2 }],
      [360, { ...kid.giggle, x: -0.1 }],
      [440, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
