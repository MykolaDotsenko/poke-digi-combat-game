import { EASE } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { KNEEL, gestures, kid } from './gestures';
import { poses } from '../cast/veles/poses';

/** She knocks on the floor, as always. For the first time a root knocks back. */
const G = gestures(EASE),
  V = gestures(poses.ease);

const grown = duet(
  'Хто там стукає',
  620,
  {
    feet: [...KNEEL],
    mood: [
      [0, 'calm'],
      [120, 'awe'],
      [200, 'keen'],
      [300, 'awe'],
      [400, 'glad'],
    ],
    sounds: [
      [60, 'tap'],
      [80, 'tap'],
      [212, 'tap'],
      [232, 'tap'],
      [404, 'giggle'],
    ],
    keys: [
      [0, EASE],
      [44, G.kneel],
      [96, G.kneel],
      [124, G.hark],
      [180, G.hark],
      [206, G.kneel],
      [244, G.kneel],
      [270, G.hark],
      [304, G.heed],
      [380, G.heed],
      [404, G.laugh],
      [450, G.laugh],
      [490, G.bow],
      [520, G.bow],
      [620, EASE],
    ],
    move: (t, out) => bend(out, 2, 3 * span(t, [402, 410, 448, 456]) * Math.sin(t * 0.8)),
    touch: [
      {
        limb: 'armN',
        to: 'floor',
        at: (t) => [0.62, 0.1 + 0.16 * Math.abs(Math.sin((t - 60) * (Math.PI / 20))), 0.2],
        when: [40, 56, 86, 100],
      },
    ],
    gaze: (t) => span(t, [300, 318, 572, 590]) * 0.8,
    show(k, { t, x, d }) {
      if (t === 60 || t === 80 || t === 212 || t === 232) k.fx.shock(x + d * 0.62, 0.05, '#c58cff', 0.8, 0.5, true);
    },
  },
  {
    mood: [
      [0, 'calm'],
      [66, 'keen'],
      [130, 'proud'],
      [260, 'keen'],
      [320, 'glad'],
    ],
    sounds: [
      [130, 'tock'],
      [150, 'tock'],
      [262, 'creak'],
      [322, 'chuckle'],
      [350, 'chuckle'],
    ],
    keys: [
      [0, V.ease],
      [66, V.peer],
      [100, V.peer],
      [124, poses.rests],
      [170, poses.rests],
      [200, V.aloof],
      [246, V.aloof],
      [270, poses.trick],
      [306, poses.trick],
      [326, V.laugh],
      [372, V.laugh],
      [410, V.offer],
      [470, V.offer],
      [500, V.bow],
      [530, V.bow],
      [620, V.ease],
    ],
    move: (t, out) => bend(out, 2, 3 * span(t, [324, 332, 370, 378]) * Math.sin(t * 0.8)),
    gaze: (t) => span(t, [60, 78, 172, 190]) * 0.8 + span(t, [300, 318, 572, 590]) * 0.8,
    show(k, { t, x, d }) {
      if (t === 130 || t === 150) k.fx.shock(x + d * 0.4, 0.05, '#b6ee5c', 0.8, 0.5, true);
      if (t === 266) k.fx.thicket(x + d * 1.4, 1.1, 0.45);
    },
  },
);

/** It sounds hollow. She likes that in people. */
const cub = duet<Whim>(
  'Гриб відгукнувся',
  440,
  {
    way: [
      [20, 0],
      [90, 1.4],
      [300, 1.4],
      [400, 0],
    ],
    mood: [
      [0, 'keen'],
      [130, 'awe'],
      [200, 'keen'],
      [260, 'glad'],
    ],
    sounds: [
      [104, 'peep'],
      [120, 'thud'],
      [204, 'thud'],
      [264, 'giggle'],
    ],
    frames: [
      [0, {}],
      [94, { nod: 8, tilt: 10 }],
      [120, { fr: 88, bend: 10, x: 0.12 }],
      [136, { nod: 16, ear: 16 }],
      [180, { nod: 16, tilt: -14 }],
      [204, { fr: 88, bend: 10, x: 0.12 }],
      [224, { sq: 0.86, ear: 14 }],
      [264, kid.giggle],
      [300, kid.giggle],
      [440, {}],
    ],
  },
  {
    mood: [
      [0, 'calm'],
      [122, 'awe'],
      [170, 'keen'],
      [228, 'pain'],
      [262, 'glad'],
    ],
    sounds: [
      [126, 'tock'],
      [170, 'peep'],
      [210, 'tock'],
      [230, 'sneeze'],
      [270, 'giggle'],
    ],
    frames: [
      [0, {}],
      [116, { nod: 6 }],
      [124, { sq: 0.84, shut: 1 }],
      [150, { look: 30, nod: 12, sq: 1.04 }],
      [180, { look: -30, nod: 12, sq: 1.04 }],
      [200, { nod: 6 }],
      [208, { sq: 0.84, shut: 1 }],
      [230, { sq: 1.14, y: 0.16, nod: 14, wing: 1, jaw: 0.9 }],
      [246, { sq: 0.86, wing: 0.6 }],
      [270, { ...kid.giggle, wing: 0.6 }],
      [340, { ...kid.giggle, wing: 0.5 }],
      [440, {}],
    ],
    show(k, { t, x }) {
      if (t === 230) k.fx.leaves(x, 1, 7, 2.2);
    },
  },
);
export default { grown, cub } satisfies Scenes;
