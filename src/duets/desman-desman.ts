import { EASE, mix } from '../render/poses';
import { bend, twist } from '../render/body';
import { span } from '../render/units';
import type { Habit } from '../render/habit';
import { duet, type Scenes } from './score';
import { KNEEL, gestures } from './gestures';

/** At last somebody who answers in the same words. */
const G = gestures(EASE);
const SAYS = [
  [60, 76],
  [120, 136],
  [180, 192, 204],
  [240, 252, 264],
];
const nose = mix(G.peer, {
  hips: [-16, 0, 20],
  chest: [-8, 0, 4],
  head: [16, 0, -4],
  armN: [26, 8],
  foreN: [96],
  armF: [30, 8],
  foreF: [92],
});
const nearly = mix(nose, { hips: [2, 0, 22], chest: [14, 0, 8], head: [32, 0, 0], jaw: [-12] }, { squint: 1 });
const achoo = mix(nose, { hips: [-18, 0, 22], chest: [-20, 0, 6], head: [-28, 0, 0], jaw: [-20] }, { squint: 1 });

const part = (second: boolean): Omit<Habit, 'name' | 'time'> & { way: [number, number][] } => {
  const mine = [...SAYS[second ? 1 : 0], ...SAYS[second ? 3 : 2]],
    knock = (t: number) => Math.min(0.2, ...mine.map((a) => 0.2 * Math.min(1, Math.abs(t - a) / 6))),
    listens = second
      ? ([
          [56, G.hark],
          [90, G.hark],
          [112, G.kneel],
          [142, G.kneel],
          [170, G.hark],
          [212, G.hark],
          [232, G.kneel],
          [272, G.kneel],
        ] as const)
      : ([
          [48, G.kneel],
          [84, G.kneel],
          [112, G.hark],
          [146, G.hark],
          [170, G.kneel],
          [210, G.kneel],
          [234, G.hark],
          [272, G.hark],
        ] as const);
  return {
    feet: [...KNEEL],
    way: [
      [312, 0],
      [380, 0.98],
      [560, 0.98],
      [640, 0],
    ],
    mood: [
      [0, 'calm'],
      [second ? 78 : 138, 'awe'],
      [210, 'glad'],
      [392, 'awe'],
      [430, 'pain'],
      [462, 'awe'],
      [490, 'glad'],
    ],
    sounds: [...mine.map((t) => [t, 'tap'] as const), [290, 'peep'], [400 + (second ? 9 : 0), 'sniff'], [450, 'sneeze'], [500, 'giggle']],
    keys: [
      [0, EASE],
      ...listens,
      [294, G.heed],
      [316, EASE],
      [390, nose],
      [424, nose],
      [444, nearly],
      [450, achoo],
      [462, achoo],
      [482, G.lift],
      [504, G.laugh],
      [546, G.laugh],
      [580, EASE],
      [660, EASE],
    ],
    move(t, out) {
      const w = span(t, [386, 396, 418, 430]);
      twist(out, 3, 10 * w * Math.sin(t * 0.17 + (second ? 3.1 : 0)));
      bend(out, 3, 4 * w * Math.sin(t * 0.6));
      bend(out, 2, 3 * span(t, [500, 510, 538, 548]) * Math.sin(t * 0.9 + (second ? 1 : 0)));
    },
    gaze: (t) => span(t, [276, 294, 386, 396]) * 0.6,
    touch: [{ limb: 'armN', to: 'floor', at: (t) => [0.62, 0.15 + knock(t), 0.24], when: [30, 50, 276, 300] }],
    show(k, { t, x, d, mouth: m }) {
      if (mine.includes(t)) k.fx.toll(x + d * 0.66, 0.05, 1.2, 2, true);
      if (t === 450) k.fx.fleck({ x: m.x + d * 0.3, y: m.y, z: m.z }, 9, '#ffd9ee', 1.8, 7);
      if (t === 452 && !second) k.fx.bubbles(x + d * 0.7, 1.3, 9, 0.5, 1.3);
    },
  };
};
export default { grown: duet('Розмова', 660, part(false), part(true)) } satisfies Partial<Scenes>;
