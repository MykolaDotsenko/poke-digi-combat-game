import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { poses } from '../cast/dazhboh/poses';

/** A spot of light runs over the stones. She is a grown storm, and it is beneath her. Almost. */
const G = gestures(EASE),
  D = gestures(poses.ease);
const mirror = mix(poses.idle, {
  chest: [6, 0, 2],
  head: [4, 0, -6],
  armF: [84, 10],
  foreF: [40],
  handF: [-20],
  armN: [10, 18],
  foreN: [50],
});
const pounce = mix(G.sneak, { hips: [-44, 0, 20], head: [34, 0, -4], armN: [86, 6], foreN: [10], armF: [80, 6], foreF: [14] });

const grown = duet(
  'Сонячний зайчик',
  660,
  {
    mood: [
      [0, 'keen'],
      [140, 'glad'],
      [320, 'awe'],
      [400, 'glad'],
    ],
    sounds: [
      [30, 'glint'],
      [90, 'whistle'],
      [210, 'glint'],
      [330, 'laugh'],
      [470, 'hail'],
    ],
    keys: [
      [0, D.ease],
      [36, mirror],
      [290, mirror],
      [326, D.laugh],
      [384, D.laugh],
      [420, D.shy],
      [452, D.shy],
      [486, poses.bow],
      [530, poses.bow],
      [660, D.ease],
    ],
    move: (t, out) => {
      const w = span(t, [36, 50, 276, 290]);
      bend(out, 9, 12 * w * Math.sin(t * 0.09), 10 * w * Math.cos(t * 0.07));
      bend(out, 2, 3 * span(t, [324, 332, 382, 390]) * Math.sin(t * 0.8));
    },
    gaze: (t) => span(t, [60, 78, 612, 630]) * 0.8,
    show(k, { t, x, d }) {
      if (t > 40 && t < 306 && t % 2 === 0)
        k.fx.fleck({ x: x + d * (1.35 + (t < 250 ? 0.3 * Math.sin(t * 0.08) : 0)), y: 0.12, z: 0.35 }, 2, '#fff0b0', 0.5, 2);
    },
  },
  {
    way: [
      [170, 0],
      [240, 0.5],
      [284, 0.5],
      [300, 1.0],
      [420, 1.0],
      [560, 0],
    ],
    mood: [
      [0, 'proud'],
      [70, 'keen'],
      [120, 'proud'],
      [180, 'keen'],
      [306, 'awe'],
      [410, 'glad'],
    ],
    sounds: [
      [72, 'mew'],
      [126, 'ruffle'],
      [292, 'leap'],
      [306, 'thud'],
      [350, 'mew'],
      [424, 'purr'],
    ],
    keys: [
      [0, EASE],
      [66, G.peer],
      [100, G.peer],
      [128, G.aloof],
      [160, G.aloof],
      [190, G.sneak],
      [282, G.sneak],
      [302, pounce],
      [346, pounce],
      [376, G.jolt],
      [410, G.aloof],
      [440, G.aloof],
      [470, G.laugh],
      [510, G.laugh],
      [660, EASE],
    ],
    move: (t, out) => bend(out, 1, 0, 8 * span(t, [240, 250, 272, 282]) * Math.sin(t * 0.7)),
    gaze: (t) => span(t, [370, 388, 612, 630]) * 0.8,
    show(k, { t, x }) {
      if (t === 304) k.fx.dust(x, 6, 0.7);
    },
  },
);

/** Two who shine in the dark have to find out who shines more. */
const cub = duet<Whim>(
  'Хто світить дужче',
  440,
  {
    mood: [
      [0, 'glad'],
      [70, 'proud'],
      [180, 'awe'],
      [250, 'glad'],
    ],
    sounds: [
      [20, 'peep'],
      [74, 'glint'],
      [188, 'peep'],
      [260, 'giggle'],
    ],
    frames: [
      [0, {}],
      [22, { sq: 0.84, nod: -8 }],
      [70, { sq: 1.12, wing: 1, nod: 14, jaw: 0.5 }],
      [116, { sq: 1.12, wing: 1, nod: 14 }],
      [146, { wing: 0.5, nod: 4 }],
      [186, { sq: 0.86, wing: 0.8, jaw: 0.8, nod: 6 }],
      [220, { sq: 0.9, tilt: 14, nod: 6 }],
      [258, { ...kid.giggle, wing: 0.8 }],
      [330, { ...kid.giggle, wing: 0.7 }],
      [440, {}],
    ],
    show(k, { t, x }) {
      if (t === 72) k.fx.dawn(x, 0.9, 1, 0.6, -0.3);
      if (t === 74) k.fx.glints(x, 1, 10, 2.4);
    },
  },
  {
    way: [
      [210, 0],
      [260, 0.8],
      [340, 0.8],
      [410, 0],
    ],
    mood: [
      [0, 'keen'],
      [76, 'awe'],
      [130, 'rage'],
      [184, 'proud'],
      [250, 'glad'],
    ],
    sounds: [
      [84, 'mew'],
      [160, 'static'],
      [184, 'crackle'],
      [270, 'giggle'],
    ],
    frames: [
      [0, {}],
      [60, { nod: 8 }],
      [80, { sq: 0.86, shut: 0.7, nod: -6, ear: -30 }],
      [130, { sq: 0.8, bend: -10, nod: -8 }],
      [178, { sq: 0.78, bend: -12, ear: -20 }],
      [190, { sq: 1.12, nod: 16, tail: 40, ear: 20 }],
      [220, { sq: 1.04, nod: 12, tail: 30 }],
      [268, kid.giggle],
      [330, kid.giggle],
      [440, {}],
    ],
    show(k, { t, x }) {
      if (t === 184) k.fx.fleck({ x, y: 0.7, z: 0.2 }, 18, '#7dffe0', 3);
    },
  },
);
export default { grown, cub } satisfies Scenes;
