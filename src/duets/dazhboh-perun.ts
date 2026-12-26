import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { poses } from '../cast/dazhboh/poses';

/** One has brought the rain, the other one the light. Only together do they get what both of them want. */
const G = gestures(EASE),
  D = gestures(poses.ease);
const point = mix(D.lift, { head: [30, 0, -6], armF: [138, 14], foreF: [12], handF: [10] });
const look = mix(G.lift, { head: [30, 0, -10], chest: [10, 0, 10] });
const hands = mix(G.lift, { head: [26, 0, -8], armN: [130, 24], foreN: [20], armF: [128, 24], foreF: [20] });
const grown = duet(
  'Веселка на двох',
  680,
  {
    way: [
      [60, 0],
      [130, 0.6],
      [500, 0.6],
      [600, 0],
    ],
    mood: [
      [0, 'glad'],
      [120, 'keen'],
      [250, 'awe'],
      [350, 'glad'],
    ],
    sounds: [
      [14, 'hail'],
      [130, 'hum'],
      [246, 'glint'],
      [360, 'laugh'],
      [470, 'laugh'],
    ],
    keys: [
      [0, D.ease],
      [28, poses.roar],
      [56, poses.roar],
      [100, D.peer],
      [180, D.peer],
      [230, point],
      [340, point],
      [366, D.laugh],
      [420, D.laugh],
      [456, D.offer],
      [500, D.offer],
      [530, D.nod],
      [570, D.nod],
      [680, D.ease],
    ],
    move: (t, out) => bend(out, 2, 3 * span(t, [364, 372, 418, 426]) * Math.sin(t * 0.8)),
    gaze: (t) => span(t, [60, 78, 200, 218]) * 0.8 + span(t, [350, 368, 632, 650]) * 0.8,
    show(k, { t, x, d }) {
      if (t === 246) k.fx.dawn(x + d * 0.9, 3.3, 1.4, 1, -1);
      if (t === 258) k.fx.bow(x + d * 0.9, 4.4, 3.6);
    },
  },
  {
    mood: [
      [0, 'rage'],
      [90, 'proud'],
      [190, 'keen'],
      [262, 'awe'],
      [400, 'glad'],
    ],
    sounds: [
      [30, 'cough'],
      [96, 'far'],
      [180, 'far'],
      [276, 'hum'],
      [410, 'hum'],
      [500, 'far'],
    ],
    keys: [
      [0, EASE],
      [30, G.aloof],
      [70, G.aloof],
      [110, hands],
      [190, hands],
      [220, G.peer],
      [250, look],
      [340, look],
      [376, G.shy],
      [410, G.shy],
      [440, G.laugh],
      [480, G.laugh],
      [520, G.nod],
      [570, G.nod],
      [680, EASE],
    ],
    move: (t, out) => bend(out, 2, 3 * span(t, [438, 446, 478, 486]) * Math.sin(t * 0.8 + 1)),
    gaze: (t) => span(t, [206, 224, 240, 250]) * 0.8 + span(t, [370, 388, 632, 650]) * 0.8,
    show(k, { t, x, d }) {
      if (t > 110 && t < 270 && t % 5 === 0) k.fx.drops(x + d * 1.1, 4, 1.4, 1.5);
      if (t === 180) k.bolt = Math.max(k.bolt, 0.3);
    },
  },
);

/** Small thunder is hungry for a small sun. Politely. */
const cub = duet<Whim>(
  'Хмаринка заважає',
  430,
  {
    mood: [
      [0, 'glad'],
      [100, 'weary'],
      [170, 'awe'],
      [240, 'glad'],
    ],
    sounds: [
      [14, 'peep'],
      [110, 'peep'],
      [250, 'giggle'],
    ],
    frames: [
      [0, {}],
      [16, { y: 0.14, wing: 1, jaw: 0.7, nod: 12 }],
      [30, { wing: 0.9, nod: 14 }],
      [80, { wing: 0.9, nod: 14 }],
      [110, { sq: 0.82, wing: 0, nod: -16 }],
      [160, { sq: 0.82, wing: 0, nod: -14 }],
      [196, { nod: 18, wing: 0.4 }],
      [250, { ...kid.giggle, wing: 0.9 }],
      [330, { ...kid.giggle, wing: 0.7 }],
      [430, {}],
    ],
    show(k, { t, x }) {
      if (t > 96 && t < 170 && t % 8 === 0) k.fx.drops(x, 3, 0.8, 0.5);
      if (t === 210) k.fx.dawn(x, 1, 1, 0.7, -0.3);
    },
  },
  {
    way: [
      [140, 0],
      [190, 0.9],
      [330, 0.9],
      [400, 0],
    ],
    mood: [
      [0, 'proud'],
      [100, 'awe'],
      [170, 'rage'],
      [220, 'proud'],
      [256, 'glad'],
    ],
    sounds: [
      [40, 'creak'],
      [112, 'tock'],
      [186, 'rumble'],
      [262, 'giggle'],
    ],
    frames: [
      [0, {}],
      [40, { sq: 1.06, nod: 12, wing: 0.7 }],
      [90, { nod: 4 }],
      [114, { sq: 0.86, nod: -8, tilt: 14 }],
      [150, { nod: 10 }],
      [188, { sq: 1.12, nod: 24, jaw: 0.9, wing: 1 }],
      [214, { sq: 1.04, nod: 18, wing: 0.7 }],
      [264, { ...kid.giggle, wing: 0.7 }],
      [330, { ...kid.giggle, wing: 0.6 }],
      [430, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
