import { span } from '../../render/units';
import type { End } from '../score';
import type { CharId, Kin } from '../../sim/types';
import { laughs } from '../gestures';
import { poses } from '../../cast/mokosha/poses';

/** Mokosha has lost, and looks for the stitch where it happened: told here for all the older ones at once. */
export const mokoshaBeaten: Partial<Record<Kin | CharId, End>> = {
  /** There is no ball of thread any more. There is a great deal of thread. */
  lynx: {
    name: 'Розмотала до кінця',
    time: 420,
    up: 78,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [110, 'dread'],
        [200, 'awe'],
        [280, 'glad'],
      ],
      sounds: [
        [20, 'mew'],
        [116, 'pant'],
        [210, 'mew'],
        [290, 'purr'],
      ],
      keys: [
        [0, g.ease],
        [24, g.lift],
        [80, g.lift],
        [112, g.jolt],
        [140, g.jolt],
        [170, g.shy],
        [230, g.shy],
        [270, g.offer],
        [330, g.offer],
        [352, g.nod],
        [374, g.nod],
        [420, g.ease],
      ],
      gaze: (t) => span(t, [100, 118, 382, 400]) * 0.8,
    }),
    loser: (g) => ({
      mood: [
        [114, 'awe'],
        [190, 'keen'],
        [270, 'glad'],
      ],
      sounds: [
        [122, 'pluck'],
        [200, 'lull'],
        [280, 'laugh'],
      ],
      keys: [
        [0, g.ease],
        [114, g.peer],
        [164, g.peer],
        [200, g.give],
        [250, g.give],
        [282, g.laugh],
        [318, g.laugh],
        [346, poses.bow],
        [376, poses.bow],
        [420, g.ease],
      ],
      move: laughs(280, 316),
      gaze: (t) => span(t, [120, 138, 382, 400]) * 0.8,
      show(k, { t, x, d }) {
        if (t > 112 && t < 330)
          for (const i of [0, 1, 2])
            k.fx.strand(
              `mess${i}`,
              { x: x + d * (0.3 + i * 0.25), y: 0.05, z: 0.5 - i * 0.16 },
              { x: x + d * (1 + i * 0.2), y: 0.05, z: 0.2 + i * 0.16 },
              0.02,
              i % 2 ? 0.3 : -0.3,
            );
      },
    }),
  },
  /** He has been afraid for the thread more than for himself. It is only warm. */
  drake: {
    name: 'Нитка не горить',
    time: 430,
    up: 92,
    gap: 1.5,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [40, 'dread'],
        [150, 'awe'],
        [270, 'glad'],
      ],
      sounds: [
        [44, 'puff'],
        [160, 'warm'],
        [280, 'grumble'],
        [340, 'coo'],
      ],
      keys: [
        [0, g.ease],
        [40, g.jolt],
        [70, g.jolt],
        [110, g.peer],
        [220, g.peer],
        [270, g.give],
        [310, g.give],
        [346, g.nod],
        [384, g.nod],
        [430, g.ease],
      ],
      gaze: (t) => span(t, [40, 58, 392, 410]) * 0.8,
      show(k, { t, x, d }) {
        if (t > 40 && t < 140 && t % 7 === 0) k.fx.fleck({ x: x + d * 0.9, y: 1, z: 0.2 }, 2, '#ff9a4a', 1);
      },
    }),
    loser: (g) => ({
      mood: [
        [128, 'keen'],
        [190, 'awe'],
        [280, 'glad'],
      ],
      sounds: [
        [134, 'pluck'],
        [200, 'harp'],
        [290, 'laugh'],
      ],
      keys: [
        [0, g.ease],
        [128, g.offer],
        [176, g.offer],
        [204, g.lift],
        [250, g.lift],
        [288, g.laugh],
        [324, g.laugh],
        [354, g.hug],
        [390, g.hug],
        [430, g.ease],
      ],
      move: laughs(286, 322),
      gaze: (t) => span(t, [140, 158, 392, 410]) * 0.8,
    }),
  },
  /** He bows and holds out one white feather. She already knows where it goes. */
  crane: {
    name: 'Мереживо на згадку',
    time: 410,
    up: 80,
    gap: 1.8,
    winner: (g) => ({
      mood: [
        [0, 'calm'],
        [130, 'awe'],
        [280, 'glad'],
      ],
      sounds: [
        [24, 'preen'],
        [140, 'unfold'],
        [290, 'giggle'],
      ],
      keys: [
        [0, g.ease],
        [30, g.nod],
        [80, g.nod],
        [136, g.offer],
        [220, g.offer],
        [276, g.bow],
        [340, g.bow],
        [410, g.ease],
      ],
      gaze: (t) => span(t, [90, 108, 372, 390]) * 0.8,
      show(k, { t, x, d }) {
        if (t === 142) k.fx.feathers(x + d * 0.8, 1.5, 3, 0.8);
      },
    }),
    loser: (g) => ({
      mood: [
        [116, 'calm'],
        [180, 'awe'],
        [270, 'glad'],
      ],
      sounds: [
        [122, 'lull'],
        [230, 'tie'],
        [282, 'laugh'],
      ],
      keys: [
        [0, g.ease],
        [116, g.nod],
        [160, g.nod],
        [190, g.reach],
        [236, g.reach],
        [262, g.lift],
        [286, g.lift],
        [306, poses.bow],
        [356, poses.bow],
        [410, g.ease],
      ],
      gaze: (t) => span(t, [120, 138, 372, 390]) * 0.8,
    }),
  },
  /** One more knock on the floor: on the spot where the knot is. */
  desman: {
    name: 'Стукни ще раз',
    time: 410,
    up: 80,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [90, 'keen'],
        [180, 'awe'],
        [270, 'glad'],
      ],
      sounds: [
        [24, 'tap'],
        [150, 'tap'],
        [190, 'answer'],
        [280, 'giggle'],
      ],
      keys: [
        [0, g.ease],
        [26, g.nod],
        [66, g.nod],
        [110, g.peer],
        [200, g.peer],
        [278, g.laugh],
        [314, g.laugh],
        [340, g.bow],
        [366, g.bow],
        [410, g.ease],
      ],
      move: laughs(276, 312),
      gaze: (t) => span(t, [40, 58, 372, 390]) * 0.8,
      show(k, { t, x, d }) {
        if (t === 150) k.fx.toll(x + d * 0.5, 0.05, 1.4, 3, true);
      },
    }),
    loser: (g) => ({
      mood: [
        [116, 'keen'],
        [160, 'awe'],
        [230, 'proud'],
        [280, 'glad'],
      ],
      sounds: [
        [122, 'cough'],
        [170, 'knot'],
        [290, 'laugh'],
      ],
      keys: [
        [0, g.ease],
        [116, g.peer],
        [140, g.peer],
        [166, g.lift],
        [214, g.lift],
        [240, g.nod],
        [264, g.nod],
        [288, g.laugh],
        [322, g.laugh],
        [346, g.nod],
        [370, g.nod],
        [410, g.ease],
      ],
      move: laughs(286, 320, 1),
      gaze: (t) => span(t, [120, 138, 372, 390]) * 0.8,
    }),
  },
  /** All the loops have jumped off the needle, and he says that it was not he. */
  perun: {
    name: 'Загримів петлю',
    time: 420,
    up: 84,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [70, 'dread'],
        [150, 'awe'],
        [280, 'glad'],
      ],
      sounds: [
        [18, 'far'],
        [76, 'cough'],
        [160, 'hum'],
        [290, 'hum'],
      ],
      keys: [
        [0, g.ease],
        [22, g.lift],
        [56, g.lift],
        [76, g.jolt],
        [104, g.jolt],
        [140, g.shy],
        [200, g.shy],
        [236, g.give],
        [262, g.give],
        [290, g.laugh],
        [324, g.laugh],
        [352, g.nod],
        [384, g.nod],
        [420, g.ease],
      ],
      move: laughs(288, 322),
      gaze: (t) => span(t, [70, 88, 382, 400]) * 0.8,
    }),
    loser: (g) => ({
      mood: [
        [120, 'weary'],
        [180, 'keen'],
        [240, 'calm'],
        [290, 'glad'],
      ],
      sounds: [
        [126, 'sniff'],
        [190, 'pluck'],
        [240, 'tie'],
        [300, 'laugh'],
      ],
      keys: [
        [0, g.ease],
        [120, g.nod],
        [160, g.nod],
        [186, g.offer],
        [240, g.offer],
        [266, g.lift],
        [280, g.lift],
        [300, g.laugh],
        [332, g.laugh],
        [358, g.nod],
        [386, g.nod],
        [420, g.ease],
      ],
      move: laughs(298, 330, 1),
      gaze: (t) => span(t, [130, 148, 382, 400]) * 0.8,
      show(k, { t, x }) {
        if (t === 122) k.fx.fluff(x, 1.4, 10, 1.6);
      },
    }),
  },
  /** For once he has guessed it first. He will talk about it until spring. */
  veles: {
    name: 'Відгадав першим',
    time: 420,
    up: 84,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [100, 'glad'],
        [180, 'keen'],
        [280, 'glad'],
      ],
      sounds: [
        [20, 'tock'],
        [110, 'chuckle'],
        [190, 'hum'],
        [290, 'chuckle'],
      ],
      keys: [
        [0, g.ease],
        [24, g.lift],
        [76, g.lift],
        [108, g.laugh],
        [150, g.laugh],
        [186, g.offer],
        [236, g.offer],
        [288, g.laugh],
        [324, g.laugh],
        [352, g.bow],
        [384, g.bow],
        [420, g.ease],
      ],
      move: laughs(286, 322),
      gaze: (t) => span(t, [80, 98, 382, 400]) * 0.8,
    }),
    loser: (g) => ({
      mood: [
        [120, 'awe'],
        [190, 'calm'],
        [250, 'keen'],
        [300, 'glad'],
      ],
      sounds: [
        [126, 'cough'],
        [200, 'lull'],
        [310, 'laugh'],
      ],
      keys: [
        [0, g.ease],
        [120, g.peer],
        [160, g.peer],
        [196, g.nod],
        [240, g.nod],
        [266, g.lift],
        [284, g.lift],
        [306, g.laugh],
        [338, g.laugh],
        [362, g.nod],
        [386, g.nod],
        [420, g.ease],
      ],
      move: laughs(304, 336, 1),
      gaze: (t) => span(t, [130, 148, 382, 400]) * 0.8,
    }),
  },
  /** There is a sunny thread in her sleeve now. She pretends not to know how it got there. */
  dazhboh: {
    name: 'Світла пряжа',
    time: 420,
    up: 80,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'glad'],
        [90, 'awe'],
        [170, 'keen'],
        [280, 'glad'],
      ],
      sounds: [
        [18, 'hail'],
        [100, 'cough'],
        [180, 'glint'],
        [290, 'laugh'],
      ],
      keys: [
        [0, g.ease],
        [22, g.lift],
        [60, g.lift],
        [92, g.jolt],
        [120, g.jolt],
        [170, g.give],
        [236, g.give],
        [286, g.laugh],
        [324, g.laugh],
        [352, g.nod],
        [384, g.nod],
        [420, g.ease],
      ],
      move: laughs(284, 322),
      gaze: (t) => span(t, [80, 98, 382, 400]) * 0.8,
      show(k, { t, x, d }) {
        if (t === 182) k.fx.dawn(x + d * 0.8, 1.4, 0.7, 1, 0.4);
      },
    }),
    loser: (g) => ({
      mood: [
        [116, 'calm'],
        [190, 'awe'],
        [260, 'proud'],
        [300, 'glad'],
      ],
      sounds: [
        [122, 'sniff'],
        [236, 'pluck'],
        [306, 'laugh'],
      ],
      keys: [
        [0, g.ease],
        [116, g.nod],
        [160, g.nod],
        [196, g.reach],
        [240, g.reach],
        [262, g.aloof],
        [286, g.aloof],
        [306, g.laugh],
        [336, g.laugh],
        [360, poses.bow],
        [388, poses.bow],
        [420, g.ease],
      ],
      move: laughs(304, 334, 1),
      gaze: (t) => span(t, [120, 138, 382, 400]) * 0.8,
      show(k, { t, x, d }) {
        if (t === 240) k.fx.glints(x + d * 0.6, 1.4, 10, 1.8);
      },
    }),
  },
};
