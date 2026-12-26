import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { poses } from '../cast/veles/poses';

/** He asks, and waits for an answer. Nobody has ever waited better than the crane. */
const G = gestures(EASE),
  V = gestures(poses.ease);
const ask = mix(poses.rests, { chest: [-6, 0, 16], head: [20, 14, -12], armF: [96, 8], foreF: [44], handF: [-10] });

const grown = duet(
  'Хто довше промовчить',
  620,
  {
    mood: [
      [0, 'calm'],
      [120, 'keen'],
      [150, 'calm'],
      [430, 'keen'],
      [500, 'glad'],
    ],
    sounds: [
      [20, 'preen'],
      [436, 'ruffle'],
      [520, 'giggle'],
    ],
    keys: [
      [0, EASE],
      [110, EASE],
      [130, G.lift],
      [156, G.nod],
      [420, G.nod],
      [440, G.lift],
      [470, G.lift],
      [500, G.bow],
      [530, G.bow],
      [620, EASE],
    ],
    gaze: (t) => span(t, [108, 126, 152, 170]) * 0.8 + span(t, [424, 442, 572, 590]) * 0.8,
  },
  {
    mood: [
      [0, 'keen'],
      [180, 'proud'],
      [260, 'keen'],
      [330, 'weary'],
      [400, 'awe'],
      [446, 'glad'],
    ],
    sounds: [
      [34, 'tock'],
      [46, 'tock'],
      [90, 'hum'],
      [262, 'scratch'],
      [340, 'creak'],
      [376, 'tock'],
      [448, 'chuckle'],
      [474, 'chuckle'],
    ],
    keys: [
      [0, V.ease],
      [28, poses.rests],
      [62, poses.rests],
      [90, ask],
      [140, ask],
      [176, poses.rests],
      [240, poses.rests],
      [262, V.shy],
      [300, V.shy],
      [330, V.aloof],
      [362, V.aloof],
      [388, V.peer],
      [428, V.peer],
      [446, V.laugh],
      [486, V.laugh],
      [520, V.bow],
      [548, V.bow],
      [620, V.ease],
    ],
    move: (t, out) => bend(out, 2, 3 * span(t, [446, 454, 484, 492]) * Math.sin(t * 0.8)),
    gaze: (t) => span(t, [70, 88, 302, 320]) * 0.8 + span(t, [376, 394, 582, 600]) * 0.8,
    show(k, { t, x }) {
      if (t === 340) k.fx.thicket(x, 0.8, 0.5);
      if (t > 340 && t < 400 && t % 8 === 0) k.fx.leaves(x, 0.8, 1, 1.4);
    },
  },
);

/** It is raining leaves. There is room under the mushroom for one and a half. */
const cub = duet<Whim>(
  'Під грибом сухо',
  440,
  {
    way: [
      [30, 0],
      [100, 1.5],
      [330, 1.5],
      [410, 0],
    ],
    mood: [
      [0, 'weary'],
      [110, 'awe'],
      [180, 'calm'],
      [290, 'glad'],
    ],
    sounds: [
      [12, 'peep'],
      [116, 'ruffle'],
      [292, 'giggle'],
    ],
    frames: [
      [0, {}],
      [14, { sq: 0.84, nod: -16, shut: 0.6 }],
      [30, { sq: 0.84, nod: -16 }],
      [104, { sq: 0.9, nod: 18, tilt: 12 }],
      [140, { sq: 0.8, nod: 10, tilt: -8 }],
      [190, { sq: 0.76, shut: 1, nod: -6 }],
      [270, { sq: 0.76, shut: 1, nod: -6 }],
      [296, kid.giggle],
      [330, kid.giggle],
      [440, {}],
    ],
  },
  {
    mood: [
      [0, 'keen'],
      [104, 'awe'],
      [150, 'proud'],
      [286, 'awe'],
      [300, 'glad'],
    ],
    sounds: [
      [40, 'creak'],
      [108, 'peep'],
      [288, 'tock'],
      [306, 'giggle'],
    ],
    frames: [
      [0, {}],
      [20, { nod: 24, tilt: 10 }],
      [60, { nod: 24, tilt: -10 }],
      [108, { sq: 1.06, wing: 0.7, jaw: 0.4 }],
      [140, { sq: 1.1, wing: 1, nod: -6 }],
      [280, { sq: 1.1, wing: 1, nod: -6 }],
      [290, { sq: 0.86, nod: 14, wing: 0.6 }],
      [310, { ...kid.giggle, wing: 0.6 }],
      [370, { ...kid.giggle, wing: 0.5 }],
      [440, {}],
    ],
    show(k, { t, x }) {
      if (t > 20 && t < 280 && t % 12 === 0) k.fx.leaves(x, 1.5, 1, 0.6);
    },
  },
);
export default { grown, cub } satisfies Scenes;
