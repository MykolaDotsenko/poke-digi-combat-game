import { mix } from '../render/poses';
import { bend, twist } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { poses as sun } from '../cast/dazhboh/poses';
import { poses } from '../cast/mokosha/poses';

/** A ray has to be unwound before it can be spun. The prince turns; he has been asked to, and he is good at it. */
const D = gestures(sun.ease),
  M = gestures(poses.ease);
const proud = mix(D.lift, { armN: [60, 50], foreN: [20], armF: [60, 50], foreF: [20] });
const wind = mix(M.give, { head: [-4, 0, -4], armN: [66, 6], foreN: [70], armF: [74, 8], foreF: [50] });
const grown = duet(
  'Моток світла',
  680,
  {
    mood: [
      [0, 'glad'],
      [130, 'proud'],
      [330, 'weary'],
      [430, 'awe'],
      [500, 'glad'],
    ],
    sounds: [
      [14, 'hail'],
      [140, 'glint'],
      [240, 'whistle'],
      [340, 'cough'],
      [510, 'laugh'],
    ],
    keys: [
      [0, D.ease],
      [28, sun.roar],
      [60, sun.roar],
      [110, D.nod],
      [140, proud],
      [320, proud],
      [350, D.jolt],
      [390, D.hug],
      [440, D.hug],
      [480, D.lift],
      [510, D.laugh],
      [560, D.laugh],
      [680, D.ease],
    ],
    move(t, out) {
      twist(out, 1, 22 * span(t, [150, 170, 300, 320]) * Math.sin(t * 0.09));
      bend(out, 2, 3 * span(t, [508, 516, 556, 564]) * Math.sin(t * 0.8));
    },
    gaze: (t) => span(t, [20, 38, 120, 138]) * 0.8 + span(t, [380, 398, 632, 650]) * 0.8,
    show(k, { t, x, core, mate }) {
      if (t === 142) k.fx.dawn(x, 1.8, 1.3, 1.2, -0.4);
      if (mate && t > 150 && t < 330) {
        k.fx.strand('ray', core, mate.hand, 0.1, 0.05);
        if (t % 6 === 0) k.fx.fleck(mate.hand, 2, '#ffe27a', 0.6);
      }
    },
  },
  {
    mood: [
      [0, 'calm'],
      [100, 'keen'],
      [340, 'awe'],
      [430, 'glad'],
    ],
    sounds: [
      [90, 'pluck'],
      [160, 'hum'],
      [250, 'hum'],
      [336, 'snap'],
      [440, 'harp'],
      [530, 'laugh'],
    ],
    keys: [
      [0, M.ease],
      [60, M.nod],
      [90, M.offer],
      [130, M.offer],
      [160, wind],
      [330, wind],
      [346, M.jolt],
      [380, M.shy],
      [440, M.give],
      [500, M.give],
      [540, poses.bow],
      [590, poses.bow],
      [680, M.ease],
    ],
    move(t, out) {
      const w = span(t, [160, 174, 318, 330]);
      bend(out, 5, 18 * w * Math.sin(t * 0.3), 12 * w * Math.cos(t * 0.3));
    },
    gaze: (t) => span(t, [30, 48, 632, 650]) * 0.8,
    show(k, { t, x, d }) {
      if (t === 444) k.fx.dawn(x + d * 0.7, 1.4, 0.7, 1.1, 0.4);
    },
  },
);

/** You have a loose ray here. I shall just pull at it a little. */
const cub = duet<Whim>(
  'Зайвий промінчик',
  440,
  {
    mood: [
      [0, 'glad'],
      [130, 'awe'],
      [210, 'dread'],
      [250, 'awe'],
      [300, 'glad'],
    ],
    sounds: [
      [16, 'peep'],
      [140, 'tock'],
      [212, 'peep'],
      [306, 'giggle'],
    ],
    frames: [
      [0, {}],
      [16, { y: 0.14, wing: 1, jaw: 0.7, nod: 12 }],
      [30, { wing: 0.8 }],
      [130, { nod: 4, tilt: -10, wing: 0.8 }],
      [180, { x: 0.12, bend: 8, nod: -6, wing: 0.8 }],
      [210, { x: 0.18, bend: 12, nod: -10, shut: 0.8, wing: 0.9 }],
      [220, { x: -0.14, pitch: 18, sq: 0.84, wing: 1 }],
      [256, { nod: 18, wing: 0.5 }],
      [308, { ...kid.giggle, wing: 0.9 }],
      [360, { ...kid.giggle, wing: 0.7 }],
      [440, {}],
    ],
    show(k, { t, x }) {
      if (t === 218) k.fx.glints(x, 1, 12, 2.6);
    },
  },
  {
    way: [
      [60, 0],
      [120, 0.9],
      [330, 0.9],
      [400, 0],
    ],
    mood: [
      [0, 'calm'],
      [110, 'keen'],
      [220, 'awe'],
      [310, 'glad'],
    ],
    sounds: [
      [128, 'peep'],
      [216, 'snap'],
      [224, 'thud'],
      [316, 'giggle'],
    ],
    frames: [
      [0, {}],
      [124, { nod: 10, tilt: 12 }],
      [160, { x: 0.14, nod: 6, wing: 0.9 }],
      [210, { x: -0.1, pitch: 16, sq: 0.9, wing: 0.9, shut: 0.7 }],
      [222, { x: -0.3, ...kid.sit, wing: 1 }],
      [262, { x: -0.24, nod: 16, wing: 0.7 }],
      [316, { ...kid.giggle, wing: 0.7 }],
      [370, kid.giggle],
      [440, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
