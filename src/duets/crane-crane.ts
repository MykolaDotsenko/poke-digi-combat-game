import { poses } from '../kin/crane/poses';
import { mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Habit } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures } from './gestures';

/** Cranes dance when they meet, even when they meet themselves. */
const E = poses.ease,
  G = gestures(E);
const spread = mix(E, {
  hips: [2, 0, 34],
  chest: [12, 0, 20],
  head: [18, 0, -20],
  armN: [66, 84],
  foreN: [16],
  handN: [-6],
  armF: [66, 84],
  foreF: [16],
  handF: [-6],
});
const bow = mix(G.bow, { armN: [-20, 72], foreN: [14], armF: [-10, 72], foreF: [14] });
const near = mix(spread, { armN: [112, 60], foreN: [10], armF: [6, 40], foreF: [30], hips: [2, 0, 14], chest: [8, 0, -4] });
const far = mix(spread, { armN: [6, 40], foreN: [30], armF: [112, 60], foreF: [10], hips: [2, 0, 46], chest: [8, 0, 36] });
const poised = mix(near, { legF: [66, 8], shinF: [-118], footF: [20], legN: [-1, 2], shinN: [-2] }, { up: 'F' });

const part = (second: boolean): Omit<Habit, 'name' | 'time'> & { way: [number, number][] } => {
  const [one, two] = second ? [far, near] : [near, far];
  return {
    way: [
      [110, 0],
      [168, 0.8],
      [236, 0.8],
      [292, 0.25],
      [330, 0.25],
      [388, 0.8],
      [520, 0.8],
      [610, 0],
    ],
    mood: [
      [0, 'calm'],
      [60, 'proud'],
      [180, 'glad'],
      [500, 'calm'],
    ],
    sounds: [
      [44, 'unfold'],
      [178, second ? 'flap' : 'unfold'],
      [212, second ? 'unfold' : 'flap'],
      [396, 'unfold'],
      [476, second ? 'ruffle' : 'flap'],
    ],
    keys: [
      [0, E],
      [50, bow],
      [84, bow],
      [110, G.lift],
      [170, spread],
      [190, one],
      [206, one],
      [226, two],
      [240, two],
      [292, spread],
      [330, bow],
      [392, spread],
      [416, poised],
      [474, poised],
      [500, spread],
      [530, bow],
      [560, G.nod],
      [600, E],
      [640, E],
    ],
    move(t, out) {
      const w = span(t, [160, 176, 500, 520]);
      for (const i of [4, 7]) bend(out, i, 7 * w * Math.sin(t * 0.21 + (second ? 1.6 : 0)));
      bend(out, 1, 0, 3 * w * Math.sin(t * 0.105));
    },
    gaze: (t) => span(t, [100, 120, 480, 520]) * 0.5,
    show(k, { t, hand, x }) {
      if (t > 160 && t < 500 && t % 7 === 0) k.fx.fleck(hand, 1, '#cfeeff', 0.5);
      if ([178, 212, 396, 476].includes(t)) k.fx.powder(x, 1.9, 0.1, 7, 0.6, '#f4f8ff', true);
    },
  };
};
export default { grown: duet('Танок', 640, part(false), part(true)) } satisfies Partial<Scenes>;
