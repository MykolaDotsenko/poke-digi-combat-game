import { mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { poses as moss } from '../cast/veles/poses';
import { poses } from '../cast/mokosha/poses';

/** He has a new riddle. She has had the answer since Tuesday, tied into a knot. */
const M = gestures(poses.ease),
  V = gestures(moss.ease);
const sly = mix(V.peer, { head: [-4, 0, -4], armF: [80, 10], foreF: [60], handF: [-20] });
const knot = mix(M.offer, { armN: [80, 8], foreN: [34], handN: [10], head: [-2, 0, -8] });
const grown = duet(
  'Відповідь на вузлику',
  670,
  {
    mood: [
      [0, 'calm'],
      [130, 'keen'],
      [250, 'calm'],
      [420, 'glad'],
    ],
    sounds: [
      [90, 'lull'],
      [250, 'pluck'],
      [330, 'knot'],
      [440, 'laugh'],
      [540, 'lull'],
    ],
    keys: [
      [0, M.ease],
      [60, M.nod],
      [100, M.nod],
      [150, M.lift],
      [220, M.lift],
      [256, knot],
      [380, knot],
      [420, M.nod],
      [446, M.laugh],
      [490, M.laugh],
      [530, M.nod],
      [600, M.nod],
      [670, M.ease],
    ],
    move: (t, out) => bend(out, 2, 2.5 * span(t, [444, 452, 486, 494]) * Math.sin(t * 0.8)),
    gaze: (t) => span(t, [30, 48, 622, 640]) * 0.8,
    show(k, { t, x, d, hand }) {
      if (t > 252 && t < 400) k.fx.strand('answer', hand, { x: hand.x + d * 0.03, y: hand.y - 0.55, z: hand.z ?? 0.3 }, 0, 0.05);
      if (t === 330) k.fx.stitch(x + d * 0.75, 1.3, 0.3, 0.8);
    },
  },
  {
    way: [
      [280, 0],
      [340, 0.6],
      [420, 0.6],
      [520, 0],
    ],
    mood: [
      [0, 'keen'],
      [60, 'proud'],
      [260, 'awe'],
      [350, 'dread'],
      [430, 'glad'],
    ],
    sounds: [
      [40, 'tock'],
      [100, 'hum'],
      [190, 'chuckle'],
      [352, 'cough'],
      [450, 'chuckle'],
      [560, 'tock'],
    ],
    keys: [
      [0, V.ease],
      [40, sly],
      [170, sly],
      [196, V.laugh],
      [234, V.laugh],
      [262, V.jolt],
      [330, V.peer],
      [356, V.jolt],
      [390, V.shy],
      [430, V.shy],
      [454, V.laugh],
      [500, V.laugh],
      [560, V.nod],
      [610, V.nod],
      [670, V.ease],
    ],
    move: (t, out) => bend(out, 2, 2.5 * (span(t, [194, 202, 230, 238]) + span(t, [452, 460, 496, 504])) * Math.sin(t * 0.8 + 1)),
    gaze: (t) => span(t, [30, 48, 622, 640]) * 0.8,
    show(k, { t, x }) {
      if (t === 352) k.fx.leaves(x, 2.1, 10, 2);
    },
  },
);

/** A kerchief looks at a mushroom. The mushroom wants one, too. */
const cub = duet<Whim>(
  'Хустка для гриба',
  440,
  {
    way: [
      [110, 0],
      [160, 0.9],
      [300, 0.9],
      [380, 0],
    ],
    mood: [
      [0, 'calm'],
      [60, 'keen'],
      [200, 'proud'],
      [300, 'glad'],
    ],
    sounds: [
      [64, 'peep'],
      [180, 'tie'],
      [310, 'giggle'],
    ],
    frames: [
      [0, {}],
      [60, { nod: 16, tilt: 12 }],
      [100, { nod: 16, tilt: -12 }],
      [166, { nod: 14, wing: 0.9, sq: 1.08 }],
      [214, { nod: 14, wing: 0.9, sq: 1.08 }],
      [240, { x: -0.06, nod: 8, tilt: 14 }],
      [310, kid.giggle],
      [366, kid.giggle],
      [440, {}],
    ],
    show(k, { t, mate }) {
      if (mate && t > 176 && t < 380)
        k.fx.loops('kerchief', mate.mouth.x, mate.mouth.y + 0.18, 0.1, 0.28, span(t, [176, 210, 360, 380]), 2);
    },
  },
  {
    mood: [
      [0, 'weary'],
      [80, 'awe'],
      [180, 'keen'],
      [250, 'proud'],
      [306, 'glad'],
    ],
    sounds: [
      [100, 'creak'],
      [252, 'peep'],
      [320, 'giggle'],
    ],
    frames: [
      [0, {}],
      [80, { nod: 20 }],
      [120, { nod: 12, tilt: 8 }],
      [170, { sq: 0.86, nod: -8, shut: 0.7 }],
      [220, { sq: 0.86, nod: -8, shut: 0.7 }],
      [252, { sq: 1.1, nod: 10, wing: 0.6 }],
      [274, { sq: 1.06, nod: 8, yaw: 34, wing: 0.5 }],
      [296, { sq: 1.06, nod: 8, yaw: -34, wing: 0.5 }],
      [322, kid.giggle],
      [370, kid.giggle],
      [440, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
