import { mix } from '../render/poses';
import { bend, type Shape } from '../render/body';
import { span } from '../render/units';
import { duet, type Scenes } from './score';
import { gestures } from './gestures';
import { poses } from '../cast/mokosha/poses';

/** One thread for two. Nobody says a word, because both of them know what comes next. */
const M = gestures(poses.ease);
const draw = mix(M.give, { armN: [92, 14], foreN: [30], armF: [70, 8], foreF: [60] });
const back = mix(M.nod, { chest: [6, 0, 14], armN: [40, 24], foreN: [90], armF: [56, 8], foreF: [70] });
const part = (off: number) => ({
  mood: [
    [0, 'calm'],
    [120 + off, 'keen'],
    [420, 'awe'],
    [470, 'glad'],
  ] as const,
  sounds: [
    [60 + off, 'pluck'],
    [150 + off, 'hum'],
    [270 + off, 'lull'],
    [424 + off, off ? 'pluck' : 'snap'],
    [480 + off, 'laugh'],
  ] as const,
  keys: [
    [0, M.ease],
    [60, M.nod],
    [100, M.offer],
    [150, off ? back : draw],
    [210, off ? draw : back],
    [270, off ? back : draw],
    [330, off ? draw : back],
    [390, off ? back : draw],
    [428, M.jolt],
    [480, M.laugh],
    [530, M.laugh],
    [570, poses.bow],
    [620, poses.bow],
    [690, M.ease],
  ] as const,
  move: (t: number, out: Shape) => bend(out, 2, 2.5 * span(t, [478, 486, 526, 534]) * Math.sin(t * 0.8 + off)),
  gaze: (t: number) => span(t, [30, 48, 642, 660]) * 0.8,
});
const grown = duet(
  'Нитка на двох',
  690,
  {
    ...part(0),
    show(k, { t, hand, mate }) {
      if (mate && t > 110 && t < 424) k.fx.strand('both', hand, mate.hand, 0.06 + 0.08 * Math.abs(Math.sin(t * 0.052)));
      if (mate && t === 424) k.fx.fluff((hand.x + mate.hand.x) / 2, hand.y, 10, 1.6);
    },
  },
  part(6),
);
export default { grown } satisfies Partial<Scenes>;
