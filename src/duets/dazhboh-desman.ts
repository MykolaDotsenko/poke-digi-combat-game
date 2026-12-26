import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { poses } from '../cast/dazhboh/poses';

/** She has never seen the sun. She asks what it sounds like, and he has something for that. */
const G = gestures(EASE),
  D = gestures(poses.ease);
const bell = mix(D.offer, { armF: [84, 4], foreF: [24], handF: [-10], armN: [30, 10], foreN: [90] });
const listen = mix(
  G.peer,
  { chest: [-12, 0, 18], head: [-6, 26, 30], armN: [60, 4], foreN: [30], armF: [20, 10], foreF: [60] },
  { squint: 1 },
);

const grown = duet(
  'Як звучить сонце',
  660,
  {
    way: [
      [60, 0],
      [130, 0.5],
      [470, 0.5],
      [570, 0],
    ],
    mood: [
      [0, 'glad'],
      [90, 'keen'],
      [300, 'awe'],
      [400, 'glad'],
    ],
    sounds: [
      [18, 'hail'],
      [170, 'knock'],
      [226, 'knock'],
      [282, 'knock'],
      [410, 'laugh'],
    ],
    keys: [
      [0, D.ease],
      [28, D.lift],
      [60, D.lift],
      [96, D.peer],
      [130, D.peer],
      [160, bell],
      [340, bell],
      [376, D.shy],
      [404, D.laugh],
      [446, D.laugh],
      [480, D.offer],
      [520, D.offer],
      [660, D.ease],
    ],
    move: (t, out) => {
      bend(out, 2, 3 * span(t, [402, 410, 444, 452]) * Math.sin(t * 0.8));
      // the shaft against the rim, three times
      for (const at of [170, 226, 282]) bend(out, 5, 26 * span(t, [at - 12, at, at + 2, at + 16]));
    },
    gaze: (t) => span(t, [16, 34, 612, 630]) * 0.8,
    show(k, { t, x, d }) {
      if (t === 170 || t === 226 || t === 282) k.fx.toll(x + d * 0.7, 1.5, 1.3, 2);
    },
  },
  {
    way: [
      [110, 0],
      [160, 0.5],
      [420, 0.5],
      [530, 0],
    ],
    mood: [
      [0, 'calm'],
      [40, 'keen'],
      [174, 'awe'],
      [300, 'calm'],
      [390, 'glad'],
    ],
    sounds: [
      [50, 'tap'],
      [330, 'answer'],
      [400, 'giggle'],
      [470, 'heart'],
    ],
    keys: [
      [0, EASE],
      [40, G.nod],
      [100, G.peer],
      [160, listen],
      [316, listen],
      [340, G.reach],
      [366, G.reach],
      [398, G.laugh],
      [440, G.laugh],
      [476, G.hug],
      [520, G.hug],
      [660, EASE],
    ],
    move: (t, out) => bend(out, 2, 3 * span(t, [396, 404, 438, 446]) * Math.sin(t * 0.8 + 1)),
    gaze: (t) => span(t, [24, 42, 612, 630]) * 0.8,
  },
);

/** He jumps; she says where he has landed. She is always right, and he is always delighted. */
const cub = duet<Whim>(
  'Вгадай, де я',
  440,
  {
    way: [
      [40, 0],
      [70, -0.4],
      [130, -0.4],
      [170, 0.5],
      [270, 0.5],
      [390, 0],
    ],
    mood: [
      [0, 'glad'],
      [100, 'awe'],
      [150, 'keen'],
      [220, 'awe'],
      [260, 'glad'],
    ],
    sounds: [
      [40, 'hop'],
      [70, 'thud'],
      [146, 'hop'],
      [172, 'thud'],
      [264, 'giggle'],
    ],
    frames: [
      [0, {}],
      [28, { sq: 0.8, nod: -6 }],
      [50, { ...kid.fly, y: 0.36 }],
      [70, kid.land],
      [104, { nod: 12, jaw: 0.5 }],
      [138, { sq: 0.8, nod: -6 }],
      [156, { ...kid.fly, y: 0.36 }],
      [172, kid.land],
      [214, { sq: 1.06, nod: 14, jaw: 0.8, wing: 1 }],
      [262, { ...kid.giggle, wing: 0.8 }],
      [330, { ...kid.giggle, wing: 0.7 }],
      [440, {}],
    ],
    show(k, { t, x }) {
      if (t === 70 || t === 172) k.fx.dust(x, 4, 0.5);
      if (t === 214) k.fx.glints(x, 1, 8, 2);
    },
  },
  {
    mood: [
      [0, 'calm'],
      [76, 'keen'],
      [186, 'proud'],
      [262, 'glad'],
    ],
    sounds: [
      [20, 'sniff'],
      [92, 'tap'],
      [196, 'tap'],
      [270, 'giggle'],
    ],
    frames: [
      [0, {}],
      [40, { sq: 0.86, nod: -10 }],
      [80, { nod: 4, look: 24, tilt: 14 }],
      [96, { nod: 6, look: 24, fr: 60, x: 0.08 }],
      [134, { sq: 0.86, nod: -10 }],
      [180, { nod: 4, look: -10, tilt: -12 }],
      [198, { nod: 6, fr: 66, x: 0.12 }],
      [240, { nod: 16, sq: 1.04 }],
      [270, kid.giggle],
      [330, kid.giggle],
      [440, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
