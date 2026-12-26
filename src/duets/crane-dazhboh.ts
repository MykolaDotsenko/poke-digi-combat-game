import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { poses } from '../cast/dazhboh/poses';

/** He hugs everybody. The other one is made of snow, and very polite about it. */
const G = gestures(EASE),
  D = gestures(poses.ease);
const open = mix(D.lift, { chest: [10, 0, 4], armN: [70, 62], foreN: [16], armF: [74, 62], foreF: [14] });
const air = mix(D.peer, { armN: [70, 10], foreN: [84], armF: [74, 8], foreF: [84] }, { squint: 1 });

const grown = duet(
  'Обійми здалеку',
  640,
  {
    way: [
      [150, 0],
      [210, -0.5],
      [470, -0.5],
      [560, 0],
    ],
    mood: [
      [0, 'calm'],
      [100, 'awe'],
      [160, 'dread'],
      [330, 'keen'],
      [400, 'glad'],
    ],
    sounds: [
      [30, 'preen'],
      [112, 'startle'],
      [160, 'flap'],
      [340, 'ruffle'],
      [410, 'giggle'],
    ],
    keys: [
      [0, EASE],
      [30, G.nod],
      [70, G.nod],
      [108, G.jolt],
      [150, G.jolt],
      [214, G.sneak],
      [280, G.sneak],
      [320, G.peer],
      [360, G.peer],
      [392, G.hug],
      [440, G.hug],
      [470, G.bow],
      [510, G.bow],
      [640, EASE],
    ],
    gaze: (t) => span(t, [40, 58, 592, 610]) * 0.8,
    show(k, { t, x }) {
      // a drop, and one more
      if (t === 176 || t === 236) k.fx.drops(x, 5, 0.8);
    },
  },
  {
    way: [
      [90, 0],
      [180, 0.9],
      [270, 0.9],
      [330, 0],
      [600, 0],
    ],
    mood: [
      [0, 'glad'],
      [236, 'awe'],
      [290, 'keen'],
      [380, 'glad'],
    ],
    sounds: [
      [20, 'hail'],
      [90, 'laugh'],
      [244, 'cough'],
      [384, 'hum'],
      [450, 'laugh'],
    ],
    keys: [
      [0, D.ease],
      [28, poses.roar],
      [60, poses.roar],
      [96, open],
      [210, open],
      [240, D.jolt],
      [274, D.shy],
      [320, D.shy],
      [366, open],
      [392, air],
      [440, air],
      [470, D.laugh],
      [500, D.laugh],
      [530, poses.bow],
      [560, poses.bow],
      [640, D.ease],
    ],
    move: (t, out) => {
      bend(out, 2, 3 * span(t, [466, 474, 498, 506]) * Math.sin(t * 0.8));
      // an embrace of nothing, rocked from side to side
      bend(out, 1, 0, 5 * span(t, [392, 400, 432, 440]) * Math.sin(t * 0.18));
    },
    gaze: (t) => span(t, [10, 28, 592, 610]) * 0.8,
    show(k, { t, x }) {
      if (t === 392) k.fx.dawn(x, 1.6, 1.3, 0.8, -0.5);
    },
  },
);

/** One of them is warm, the other one gets smaller. They find the right distance with their feet. */
const cub = duet<Whim>(
  'Три кроки від сонечка',
  440,
  {
    way: [
      [20, 0],
      [70, 0.6],
      [150, 0.6],
      [190, 0],
      [410, 0],
    ],
    mood: [
      [0, 'keen'],
      [90, 'awe'],
      [140, 'dread'],
      [250, 'glad'],
    ],
    sounds: [
      [20, 'peep'],
      [96, 'ruffle'],
      [146, 'peep'],
      [260, 'giggle'],
    ],
    frames: [
      [0, {}],
      [24, { nod: 8, sq: 1.04 }],
      [80, { nod: 6, tilt: 12 }],
      [120, { sq: 0.84, nod: -4 }],
      [148, { sq: 0.72, nod: -8, wide: 8 }],
      [190, { sq: 0.86, nod: 4 }],
      [230, { sq: 1.02, nod: 10 }],
      [262, kid.giggle],
      [330, kid.giggle],
      [440, {}],
    ],
    show(k, { t, x }) {
      if (t === 120 || t === 150) k.fx.drops(x, 4, 0.6);
    },
  },
  {
    mood: [
      [0, 'glad'],
      [126, 'awe'],
      [190, 'keen'],
      [252, 'glad'],
    ],
    sounds: [
      [16, 'peep'],
      [60, 'giggle'],
      [130, 'peep'],
      [256, 'giggle'],
    ],
    frames: [
      [0, {}],
      [16, { y: 0.16, wing: 1, jaw: 0.8, nod: 12 }],
      [30, { sq: 0.88, wing: 0.7 }],
      [70, { wing: 1, jaw: 0.5, nod: 6 }],
      [120, { wing: 1, jaw: 0.4 }],
      [136, { sq: 0.84, wing: 0, shut: 1, nod: -10 }],
      [186, { sq: 0.86, wing: 0, nod: -4 }],
      [226, { wing: 0.4, nod: 6, tilt: 14 }],
      [260, { ...kid.giggle, wing: 0.7 }],
      [330, { ...kid.giggle, wing: 0.6 }],
      [440, {}],
    ],
    show(k, { t, x }) {
      if (t === 60) k.fx.glints(x, 1, 8, 2);
    },
  },
);
export default { grown, cub } satisfies Scenes;
