import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { poses } from '../cast/dazhboh/poses';
import { W, they, wary } from './grey';

/** The end of one watch is the beginning of the other. They have never had a minute for each other until now. */
const D = gestures(poses.ease);
const grown = duet(
  'Зміна варти',
  680,
  {
    mood: [
      [0, 'glad'],
      [130, 'awe'],
      [240, 'calm'],
      [380, 'keen'],
      [500, 'glad'],
    ],
    sounds: [
      [40, 'hail'],
      [280, 'glint'],
      [430, 'whistle'],
      [540, 'laugh'],
    ],
    keys: [
      [0, D.ease],
      [40, D.lift],
      [90, D.offer],
      [130, D.offer],
      [170, D.shy],
      [220, D.shy],
      [270, D.offer],
      [360, D.offer],
      [410, D.peer],
      [470, D.peer],
      [530, D.laugh],
      [570, D.laugh],
      [610, D.bow],
      [630, D.bow],
      [680, D.ease],
    ],
    move: (t, out) => bend(out, 2, 3 * span(t, [528, 536, 566, 576]) * Math.sin(t * 0.8)),
    gaze: (t) => span(t, [20, 38, 160, 176]) * 0.8 + span(t, [230, 248, 640, 658]) * 0.8,
    show(k, { t, x, d }) {
      if (t === 60) k.fx.dawn(x + d * 0.4, 2.4, 1.1, 0.6, 0.3);
      // the light is turned down, for a guest
      if (t > 270 && t < 420 && t % 10 === 0) k.fx.glints(x + d * 0.8, 1.4, 2, 0.8);
    },
  },
  {
    mood: [
      [0, 'calm'],
      [64, 'pain'],
      [190, 'weary'],
      [300, 'awe'],
      [470, 'calm'],
      [560, 'glad'],
    ],
    sounds: [
      [66, 'huff'],
      [180, 'growl'],
      [420, 'answer'],
      [580, 'huff'],
    ],
    keys: [
      [0, EASE],
      [56, EASE],
      [70, mix(wary, { armN: [118, 30], foreN: [96], head: [-8, 0, 20] }, { squint: 1 })],
      [150, mix(wary, { armN: [118, 30], foreN: [96], head: [-8, 0, 20] }, { squint: 1 })],
      [200, W.aloof],
      [250, W.aloof],
      [290, W.peer],
      [350, W.peer],
      [390, W.lift],
      [500, W.lift],
      [540, W.offer],
      [580, W.offer],
      [614, W.bow],
      [634, W.bow],
      [680, EASE],
    ],
    gaze: (t) => span(t, [20, 34, 56, 64]) * 0.8 + span(t, [270, 288, 384, 400]) * 0.8 + span(t, [520, 538, 644, 660]) * 0.8,
    show: (k, s) => they(k, s, 406, 600, 3),
  },
);
/** A spot of light, and four paws that nearly have it. */
const cub = duet<Whim>(
  'Майже спіймав!',
  430,
  {
    mood: [
      [0, 'glad'],
      [120, 'keen'],
      [240, 'awe'],
      [290, 'glad'],
    ],
    sounds: [
      [40, 'glint'],
      [120, 'glint'],
      [200, 'glint'],
      [310, 'giggle'],
    ],
    frames: [
      [0, {}],
      [40, { wing: 0.8, tilt: 12, nod: 8 }],
      [100, { wing: 0.8, tilt: -12, nod: 8 }],
      [160, { wing: 0.9, tilt: 12, nod: 10 }],
      [220, { wing: 1, nod: 24, sq: 1.08 }],
      [250, { wing: 0.2, nod: -4, sq: 0.94 }],
      [310, kid.giggle],
      [356, kid.giggle],
      [430, {}],
    ],
    show(k, { t, x, d }) {
      if (t > 40 && t < 226 && t % 3 === 0)
        k.fx.fleck({ x: x + d * (1 + 0.45 * Math.sin(t * 0.05)), y: 0.1, z: 0.3 }, 2, '#fff0b0', 0.5, 2);
    },
  },
  {
    mood: [
      [0, 'keen'],
      [110, 'rage'],
      [230, 'awe'],
      [300, 'glad'],
    ],
    sounds: [
      [70, 'yip'],
      [96, 'thud'],
      [170, 'yip'],
      [196, 'thud'],
      [260, 'pant'],
    ],
    frames: [
      [0, {}],
      [50, { ...kid.lurk, wag: 20 }],
      [74, { ...kid.fly, x: 0.4, y: 0.36 }],
      [96, { ...kid.land, x: 0.5 }],
      [130, { ...kid.lurk, x: 0.3 }],
      [172, { ...kid.fly, x: 0.5, y: 0.44 }],
      [196, { ...kid.land, x: 0.6 }],
      [226, { x: 0.5, nod: -20, look: 16 }],
      [262, { x: 0.3, sq: 0.8, wide: 14, jaw: 0.6 }],
      [340, { x: 0.1, sq: 0.86, wide: 10, jaw: 0.5, tail: 30 }],
      [430, {}],
    ],
    show(k, { t, x, d }) {
      if (t === 96 || t === 196) k.fx.dust(x + d * 0.4, 4, 0.6);
    },
  },
);
export default { grown, cub } satisfies Scenes;
