import { mix } from '../../render/poses';
import { bend } from '../../render/body';
import { span } from '../../render/units';
import type { Shape } from '../../render/body';
import type { Endings } from '../score';
import { KNEEL } from '../gestures';
import { poses } from '../../cast/dazhboh/poses';

/** Shoulders that laugh, from one tick to another. */
const laughs =
  (a: number, b: number, off = 0) =>
  (t: number, out: Shape) =>
    bend(out, 2, 3 * span(t, [a, a + 8, b - 2, b + 6]) * Math.sin(t * 0.8 + off));

/** Dazhboh has won. It is a little awkward: he would have liked everybody to win. */
export const dazhboh: Endings['over'] = {
  /** She gets half of the victory. She takes the bigger one. */
  lynx: {
    name: 'Перемога навпіл',
    time: 410,
    up: 76,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'glad'],
        [90, 'awe'],
        [150, 'keen'],
        [240, 'glad'],
      ],
      sounds: [
        [20, 'hail'],
        [160, 'glint'],
        [250, 'laugh'],
      ],
      keys: [
        [0, g.ease],
        [24, poses.roar],
        [60, poses.roar],
        [92, g.jolt],
        [120, g.peer],
        [160, g.give],
        [226, g.give],
        [252, g.laugh],
        [292, g.laugh],
        [330, g.nod],
        [360, g.nod],
        [410, g.ease],
      ],
      move: laughs(250, 290),
      gaze: (t) => span(t, [70, 88, 372, 390]) * 0.8,
      show(k, { t, x, d }) {
        if (t === 160) k.fx.dawn(x + d * 0.7, 1.5, 0.8, 1, 0.4);
        if (t === 214) k.fx.glints(x + d * 0.9, 1.5, 12, 2);
      },
    }),
    loser: (g) => ({
      mood: [
        [114, 'keen'],
        [170, 'awe'],
        [230, 'proud'],
        [290, 'glad'],
      ],
      sounds: [
        [118, 'mew'],
        [214, 'crackle'],
        [300, 'purr'],
      ],
      keys: [
        [0, g.ease],
        [112, g.aloof],
        [146, g.aloof],
        [176, g.peer],
        [212, g.reach],
        [236, g.lift],
        [272, g.lift],
        [298, g.hug],
        [350, g.hug],
        [410, g.ease],
      ],
      gaze: (t) => span(t, [150, 168, 372, 390]) * 0.8,
    }),
  },
  /** It is evening in the forge. The sun has come down to sit by the fire. */
  drake: {
    name: 'Вогонь і сонце',
    time: 420,
    up: 120,
    gap: 1.4,
    winner: (g) => ({
      feet: [...KNEEL],
      mood: [
        [0, 'glad'],
        [40, 'awe'],
        [100, 'keen'],
        [220, 'glad'],
      ],
      sounds: [
        [18, 'laugh'],
        [44, 'cough'],
        [150, 'kindle'],
        [250, 'laugh'],
      ],
      keys: [
        [0, g.ease],
        [20, g.laugh],
        [36, g.laugh],
        [52, g.jolt],
        [96, g.kneel],
        [130, g.heed],
        [340, g.heed],
        [420, g.ease],
      ],
      move: laughs(248, 280),
      touch: [{ limb: 'armF', to: 'mate', on: 'core', at: () => [-0.2, 0.2, 0.2], when: [130, 150, 200, 222] }],
      gaze: (t) => span(t, [40, 58, 382, 400]) * 0.8,
      show(k, { t, x, d }) {
        if (t === 150) k.fx.dawn(x + d * 0.8, 1.2, 1, 0.9, 0.4);
      },
    }),
    loser: (g) => ({
      mood: [
        [158, 'awe'],
        [200, 'calm'],
        [260, 'glad'],
      ],
      sounds: [
        [164, 'grumble'],
        [210, 'warm'],
        [264, 'puff'],
        [330, 'grumble'],
      ],
      keys: [
        [0, g.ease],
        [156, g.peer],
        [198, g.hug],
        [240, g.hug],
        [268, g.laugh],
        [310, g.laugh],
        [340, g.nod],
        [372, g.nod],
        [420, g.ease],
      ],
      move: laughs(266, 308),
      gaze: (t) => span(t, [160, 178, 382, 400]) * 0.8,
    }),
  },
  /** He remembers in the very last moment what he has promised. */
  crane: {
    name: 'Обіцяв не обіймати',
    time: 400,
    up: 72,
    gap: 1.8,
    winner: (g) => ({
      way: [
        [110, 0],
        [140, 0.5],
        [170, 0.5],
        [196, 0],
        [360, 0],
      ],
      mood: [
        [0, 'glad'],
        [168, 'dread'],
        [210, 'keen'],
        [270, 'glad'],
      ],
      sounds: [
        [20, 'laugh'],
        [172, 'cough'],
        [276, 'hum'],
      ],
      keys: [
        [0, g.ease],
        [22, g.laugh],
        [60, g.laugh],
        [100, g.peer],
        [140, mix(g.lift, { armN: [70, 60], foreN: [14], armF: [74, 60], foreF: [14] })],
        [164, mix(g.lift, { armN: [70, 60], foreN: [14], armF: [74, 60], foreF: [14] })],
        [182, g.jolt],
        [214, g.shy],
        [244, g.shy],
        [276, poses.bow],
        [330, poses.bow],
        [400, g.ease],
      ],
      move: laughs(20, 58),
      gaze: (t) => span(t, [70, 88, 362, 380]) * 0.8,
    }),
    loser: (g) => ({
      mood: [
        [108, 'calm'],
        [146, 'dread'],
        [200, 'calm'],
        [290, 'glad'],
      ],
      sounds: [
        [112, 'preen'],
        [150, 'startle'],
        [216, 'ruffle'],
        [296, 'giggle'],
      ],
      keys: [
        [0, g.ease],
        [108, g.nod],
        [132, g.nod],
        [150, g.jolt],
        [180, g.sneak],
        [206, g.sneak],
        [240, g.lift],
        [276, g.bow],
        [330, g.bow],
        [400, g.ease],
      ],
      gaze: (t) => span(t, [110, 128, 362, 380]) * 0.8,
    }),
  },
  /** The shield still rings with the last blow. She knows the note. */
  desman: {
    name: 'Щит ще співає',
    time: 410,
    up: 78,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [60, 'awe'],
        [130, 'keen'],
        [250, 'glad'],
      ],
      sounds: [
        [24, 'knock'],
        [140, 'knock'],
        [220, 'glint'],
        [260, 'laugh'],
      ],
      keys: [
        [0, g.ease],
        [24, g.lift],
        [56, g.lift],
        [90, g.peer],
        [130, g.offer],
        [226, g.offer],
        [258, g.laugh],
        [296, g.laugh],
        [330, poses.bow],
        [360, poses.bow],
        [410, g.ease],
      ],
      move: laughs(256, 294),
      gaze: (t) => span(t, [60, 78, 372, 390]) * 0.8,
      show(k, { t, x, d }) {
        if (t === 24 || t === 140) k.fx.toll(x + d * 0.6, 1.5, 1.2, 3);
      },
    }),
    loser: (g) => ({
      mood: [
        [114, 'keen'],
        [150, 'awe'],
        [260, 'glad'],
      ],
      sounds: [
        [118, 'tap'],
        [176, 'answer'],
        [268, 'giggle'],
        [330, 'heart'],
      ],
      keys: [
        [0, g.ease],
        [112, g.hark],
        [214, g.hark],
        [246, g.lift],
        [270, g.laugh],
        [306, g.laugh],
        [336, g.nod],
        [364, g.nod],
        [410, g.ease],
      ],
      feet: [...KNEEL],
      move: laughs(268, 304, 1),
      gaze: (t) => span(t, [230, 248, 372, 390]) * 0.8,
    }),
  },
  /** Not even thunder can be cross for a whole minute when it is looked at like that. */
  perun: {
    name: 'Всміхнися, громе',
    time: 420,
    up: 86,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'glad'],
        [120, 'keen'],
        [190, 'awe'],
        [270, 'glad'],
      ],
      sounds: [
        [18, 'hail'],
        [130, 'whistle'],
        [276, 'laugh'],
      ],
      keys: [
        [0, g.ease],
        [22, poses.roar],
        [60, poses.roar],
        [100, g.peer],
        [140, mix(g.peer, { head: [4, 16, -6] })],
        [180, mix(g.peer, { head: [4, -16, -6] })],
        [226, g.peer],
        [274, g.laugh],
        [316, g.laugh],
        [346, g.offer],
        [380, g.offer],
        [420, g.ease],
      ],
      move: laughs(272, 314),
      gaze: (t) => span(t, [80, 98, 382, 400]) * 0.8,
    }),
    loser: (g) => ({
      mood: [
        [122, 'rage'],
        [200, 'keen'],
        [250, 'awe'],
        [276, 'glad'],
      ],
      sounds: [
        [128, 'cough'],
        [170, 'far'],
        [282, 'hum'],
      ],
      keys: [
        [0, g.ease],
        [122, g.aloof],
        [226, g.aloof],
        [252, g.shy],
        [280, g.laugh],
        [318, g.laugh],
        [350, g.nod],
        [384, g.nod],
        [420, g.ease],
      ],
      move: laughs(278, 316, 1),
      gaze: (t) => span(t, [240, 258, 382, 400]) * 0.8,
      show(k, { t, x }) {
        if (t > 128 && t < 230 && t % 8 === 0) k.fx.drops(x, 3, 1.2, 0.9);
      },
    }),
  },
  /** Night has lost again. It loses every morning, and is used to it. */
  veles: {
    name: 'Знову ранок',
    time: 410,
    up: 82,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'glad'],
        [110, 'keen'],
        [170, 'calm'],
        [260, 'glad'],
      ],
      sounds: [
        [18, 'laugh'],
        [120, 'glint'],
        [268, 'hum'],
      ],
      keys: [
        [0, g.ease],
        [20, g.laugh],
        [64, g.laugh],
        [100, g.lift],
        [134, g.give],
        [220, g.give],
        [262, poses.bow],
        [320, poses.bow],
        [410, g.ease],
      ],
      move: laughs(18, 62),
      gaze: (t) => span(t, [70, 88, 372, 390]) * 0.8,
      show(k, { t, x }) {
        if (t === 104) k.fx.dawn(x, 2.5, 1.5, 1.2, -0.6);
      },
    }),
    loser: (g) => ({
      mood: [
        [118, 'weary'],
        [190, 'keen'],
        [280, 'glad'],
      ],
      sounds: [
        [124, 'snort'],
        [200, 'tock'],
        [288, 'chuckle'],
      ],
      keys: [
        [0, g.ease],
        [118, g.deaf],
        [168, g.deaf],
        [204, g.nod],
        [250, g.nod],
        [286, g.laugh],
        [326, g.laugh],
        [352, g.nod],
        [376, g.nod],
        [410, g.ease],
      ],
      move: laughs(284, 324, 1),
      gaze: (t) => span(t, [180, 198, 372, 390]) * 0.8,
    }),
  },
  /** Both of them raise the other one's hand, and both of them are right. */
  dazhboh: {
    name: 'Перемогли ми',
    time: 400,
    up: 80,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'glad'],
        [110, 'awe'],
        [180, 'glad'],
      ],
      sounds: [
        [18, 'hail'],
        [196, 'laugh'],
        [270, 'hail'],
      ],
      keys: [
        [0, g.ease],
        [20, poses.roar],
        [60, poses.roar],
        [110, g.peer],
        [160, g.reach],
        [194, g.laugh],
        [234, g.laugh],
        [268, poses.roar],
        [320, poses.roar],
        [400, g.ease],
      ],
      move: laughs(192, 232),
      gaze: (t) => span(t, [70, 88, 240, 258]) * 0.8,
      show(k, { t, x, d }) {
        if (t === 272) k.fx.dawn(x + d * 0.8, 2.6, 1.7, 1, -0.5);
      },
    }),
    loser: (g) => ({
      mood: [
        [116, 'awe'],
        [170, 'glad'],
      ],
      sounds: [
        [122, 'glint'],
        [204, 'laugh'],
        [280, 'hail'],
      ],
      keys: [
        [0, g.ease],
        [116, g.offer],
        [170, g.offer],
        [202, g.laugh],
        [240, g.laugh],
        [274, poses.roar],
        [324, poses.roar],
        [400, g.ease],
      ],
      move: laughs(200, 238, 1),
      gaze: (t) => span(t, [120, 138, 244, 262]) * 0.8,
    }),
  },
};
