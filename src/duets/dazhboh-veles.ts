import { mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { poses } from '../cast/dazhboh/poses';
import { poses as old } from '../cast/veles/poses';

/** Every morning somebody opens the curtains, and every morning somebody pulls the hood over his eyes. */
const D = gestures(poses.ease),
  V = gestures(old.ease);
const wake = mix(D.lift, { armN: [140, 40], foreN: [14], armF: [138, 44], foreF: [16], head: [18, 0, -8] });
const shade = mix(D.peer, { armF: [118, 6], foreF: [30], handF: [-30], armN: [10, 18] });
const hood = mix(old.rests, { chest: [-16, 0, 10], head: [-26, 0, -4], armF: [118, 30], foreF: [118] }, { squint: 1 });

const grown = duet(
  'Ще п’ять хвилин',
  660,
  {
    way: [
      [90, 0],
      [160, 0.8],
      [500, 0.8],
      [590, 0],
    ],
    mood: [
      [0, 'glad'],
      [130, 'keen'],
      [220, 'awe'],
      [310, 'calm'],
      [440, 'glad'],
    ],
    sounds: [
      [24, 'hail'],
      [60, 'glint'],
      [180, 'whistle'],
      [310, 'knock'],
      [448, 'laugh'],
    ],
    keys: [
      [0, D.ease],
      [28, wake],
      [84, wake],
      [130, D.peer],
      [170, D.lift],
      [200, D.lift],
      [236, D.shy],
      [270, D.shy],
      [312, shade],
      [420, shade],
      [448, D.laugh],
      [484, D.laugh],
      [520, D.nod],
      [560, D.nod],
      [660, D.ease],
    ],
    move: (t, out) => bend(out, 2, 3 * span(t, [446, 454, 482, 490]) * Math.sin(t * 0.8)),
    gaze: (t) => span(t, [90, 108, 612, 630]) * 0.8,
    show(k, { t, x }) {
      if (t === 30) k.fx.dawn(x, 2.6, 1.6, 0.9, -0.6);
      if (t === 34) k.fx.glints(x, 2.4, 10, 2.4);
    },
  },
  {
    mood: [
      [0, 'out'],
      [40, 'weary'],
      [80, 'rage'],
      [130, 'out'],
      [330, 'calm'],
      [420, 'awe'],
      [464, 'glad'],
    ],
    sounds: [
      [8, 'snooze'],
      [44, 'snort'],
      [140, 'snooze'],
      [230, 'snooze'],
      [350, 'hum'],
      [470, 'chuckle'],
    ],
    keys: [
      [0, V.ease],
      [20, old.rests],
      [40, V.jolt],
      [66, V.jolt],
      [104, hood],
      [310, hood],
      [344, old.rests],
      [410, old.rests],
      [436, V.peer],
      [466, V.laugh],
      [504, V.laugh],
      [536, V.bow],
      [570, V.bow],
      [660, V.ease],
    ],
    move: (t, out) => bend(out, 2, 3 * span(t, [464, 472, 502, 510]) * Math.sin(t * 0.8 + 1)),
    gaze: (t) => span(t, [410, 428, 612, 630]) * 0.8,
    show(k, { t, x }) {
      if (t === 470) k.fx.leaves(x, 1.4, 8, 2);
    },
  },
);

/** Mushrooms do not like the heat. But they like company. */
const cub = duet<Whim>(
  'Гриб шукає тіні',
  440,
  {
    way: [
      [110, 0],
      [150, 0.9],
      [340, 0.9],
      [410, 0],
    ],
    mood: [
      [0, 'glad'],
      [80, 'awe'],
      [170, 'keen'],
      [250, 'glad'],
    ],
    sounds: [
      [14, 'peep'],
      [96, 'peep'],
      [262, 'giggle'],
    ],
    frames: [
      [0, {}],
      [16, { y: 0.14, wing: 1, jaw: 0.7 }],
      [30, { wing: 0.9, nod: 8 }],
      [80, { wing: 0.8, tilt: 16 }],
      [110, { wing: 0.4, nod: 4 }],
      [160, { wing: 1, nod: 16, sq: 1.1 }],
      [230, { wing: 1, nod: 16, sq: 1.1 }],
      [262, { ...kid.giggle, wing: 0.9 }],
      [330, { ...kid.giggle, wing: 0.8 }],
      [440, {}],
    ],
    show(k, { t, x }) {
      if (t === 18) k.fx.glints(x, 1, 8, 2);
    },
  },
  {
    way: [
      [190, 0],
      [230, 0.4],
      [340, 0.4],
      [410, 0],
    ],
    mood: [
      [0, 'keen'],
      [40, 'weary'],
      [150, 'awe'],
      [240, 'calm'],
      [290, 'glad'],
    ],
    sounds: [
      [44, 'pant'],
      [120, 'peep'],
      [236, 'hum'],
      [296, 'giggle'],
    ],
    frames: [
      [0, {}],
      [36, { sq: 0.86, nod: -10, shut: 0.6 }],
      [84, { sq: 0.8, nod: -14, shut: 0.7, wide: 8 }],
      [120, { sq: 0.86, look: 30 }],
      [150, { sq: 0.86, look: -30 }],
      [186, { nod: 10 }],
      [232, { sq: 0.8, nod: -4, shut: 1 }],
      [272, { sq: 0.8, nod: -4, shut: 1 }],
      [298, { ...kid.giggle, wing: 0.6 }],
      [350, { ...kid.giggle, wing: 0.5 }],
      [440, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
