import { bend } from '../../render/body';
import { span } from '../../render/units';
import type { Shape } from '../../render/body';
import type { End } from '../score';
import type { CharId, Kin } from '../../sim/types';
import { KNEEL } from '../gestures';
import { poses } from '../../cast/dazhboh/poses';

/** Shoulders that laugh, from one tick to another. */
const laughs =
  (a: number, b: number, off = 0) =>
  (t: number, out: Shape) =>
    bend(out, 2, 3 * span(t, [a, a + 8, b - 2, b + 6]) * Math.sin(t * 0.8 + off));

/** Dazhboh has lost, and hurries to congratulate whoever has won: told here for all the older ones at once. */
export const dazhbohBeaten: Partial<Record<Kin | CharId, End>> = {
  /** The spot of light has been caught at last. It has a prince on it. */
  lynx: {
    name: 'Зайчика спіймано',
    time: 400,
    up: 78,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [100, 'keen'],
        [170, 'awe'],
        [240, 'glad'],
      ],
      sounds: [
        [20, 'mew'],
        [110, 'ruffle'],
        [180, 'mew'],
        [260, 'purr'],
      ],
      keys: [
        [0, g.ease],
        [22, g.lift],
        [80, g.lift],
        [116, g.aloof],
        [156, g.aloof],
        [182, g.peer],
        [216, g.sneak],
        [240, g.sneak],
        [266, g.laugh],
        [306, g.laugh],
        [334, g.nod],
        [354, g.nod],
        [400, g.ease],
      ],
      move: laughs(264, 304),
      gaze: (t) => span(t, [170, 188, 362, 380]) * 0.8,
    }),
    loser: (g) => ({
      mood: [
        [114, 'glad'],
        [170, 'keen'],
        [260, 'glad'],
      ],
      sounds: [
        [118, 'laugh'],
        [176, 'glint'],
        [206, 'glint'],
        [268, 'laugh'],
      ],
      keys: [
        [0, g.ease],
        [114, g.laugh],
        [146, g.laugh],
        [176, g.offer],
        [236, g.offer],
        [266, g.laugh],
        [300, g.laugh],
        [330, poses.bow],
        [356, poses.bow],
        [400, g.ease],
      ],
      move: (t, out) => bend(out, 2, 3 * (span(t, [114, 122, 144, 150]) + span(t, [264, 272, 298, 306])) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [118, 136, 362, 380]) * 0.8,
      show(k, { t, x, d }) {
        if (t > 176 && t < 250 && t % 2 === 0)
          k.fx.fleck({ x: x + d * (1.1 + 0.3 * Math.sin(t * 0.14)), y: 0.12, z: 0.35 }, 2, '#fff0b0', 0.5, 2);
      },
    }),
  },
  /** The sun has set. Somebody has to blow on it. */
  drake: {
    name: 'Сонце не гасне',
    time: 420,
    up: 92,
    gap: 1.5,
    winner: (g) => ({
      feet: [...KNEEL],
      mood: [
        [0, 'proud'],
        [30, 'dread'],
        [120, 'keen'],
        [250, 'glad'],
      ],
      sounds: [
        [34, 'grumble'],
        [140, 'breath'],
        [150, 'puff'],
        [262, 'grumble'],
        [330, 'warm'],
      ],
      keys: [
        [0, g.ease],
        [32, g.jolt],
        [60, g.jolt],
        [96, g.kneel],
        [140, g.heed],
        [300, g.heed],
        [350, g.nod],
        [376, g.nod],
        [420, g.ease],
      ],
      gaze: (t) => span(t, [30, 48, 382, 400]) * 0.8,
      show(k, { t, x, d }) {
        if (t > 142 && t < 180 && t % 4 === 0) k.fx.fleck({ x: x + d * 0.7, y: 1.2, z: 0.2 }, 3, '#ff9a4a', 1.4);
      },
    }),
    loser: (g) => ({
      mood: [
        [128, 'weary'],
        [176, 'awe'],
        [216, 'glad'],
      ],
      sounds: [
        [182, 'kindle'],
        [222, 'laugh'],
        [320, 'hail'],
      ],
      keys: [
        [0, g.ease],
        [128, g.hug],
        [166, g.hug],
        [188, g.lift],
        [220, g.laugh],
        [270, g.laugh],
        [310, g.give],
        [350, g.give],
        [420, g.ease],
      ],
      move: laughs(218, 268),
      gaze: (t) => span(t, [190, 208, 382, 400]) * 0.8,
      show(k, { t, x }) {
        if (t === 182) k.fx.dawn(x, 1.7, 1.3, 0.9, -0.4);
        if (t === 184) k.fx.glints(x, 1.6, 10, 2.2);
      },
    }),
  },
  /** An evening in winter: the snow keeps a little of the light, and gives it back. */
  crane: {
    name: 'Захід над снігом',
    time: 410,
    up: 80,
    gap: 1.8,
    winner: (g) => ({
      mood: [
        [0, 'calm'],
        [110, 'awe'],
        [220, 'proud'],
        [290, 'glad'],
      ],
      sounds: [
        [24, 'preen'],
        [130, 'ruffle'],
        [230, 'unfold'],
        [300, 'giggle'],
      ],
      keys: [
        [0, g.ease],
        [30, g.nod],
        [80, g.nod],
        [124, g.peer],
        [180, g.peer],
        [224, g.give],
        [280, g.give],
        [316, g.bow],
        [356, g.bow],
        [410, g.ease],
      ],
      gaze: (t) => span(t, [90, 108, 372, 390]) * 0.8,
      show(k, { t, x }) {
        if (t === 232) k.fx.powder(x, 1.8, 0.2, 14, 1, '#ffe9b0', true);
      },
    }),
    loser: (g) => ({
      mood: [
        [116, 'weary'],
        [180, 'keen'],
        [236, 'awe'],
        [290, 'glad'],
      ],
      sounds: [
        [122, 'hum'],
        [240, 'glint'],
        [298, 'laugh'],
      ],
      keys: [
        [0, g.ease],
        [116, g.hug],
        [172, g.hug],
        [206, g.nod],
        [238, g.lift],
        [276, g.lift],
        [298, g.laugh],
        [330, g.laugh],
        [410, g.ease],
      ],
      move: laughs(296, 328),
      gaze: (t) => span(t, [190, 208, 372, 390]) * 0.8,
    }),
  },
  /** She has never seen him shine. She says that he does. */
  desman: {
    name: 'Сяєш, я чую',
    time: 400,
    up: 80,
    gap: 1.6,
    winner: (g) => ({
      way: [
        [110, 0],
        [150, 0.5],
        [270, 0.5],
        [340, 0],
      ],
      mood: [
        [0, 'proud'],
        [40, 'keen'],
        [160, 'awe'],
        [230, 'glad'],
      ],
      sounds: [
        [24, 'tap'],
        [70, 'answer'],
        [170, 'tap'],
        [240, 'giggle'],
        [300, 'heart'],
      ],
      keys: [
        [0, g.ease],
        [24, g.nod],
        [60, g.nod],
        [100, g.peer],
        [160, g.reach],
        [210, g.reach],
        [240, g.laugh],
        [276, g.laugh],
        [310, g.bow],
        [340, g.bow],
        [400, g.ease],
      ],
      move: laughs(238, 274),
      gaze: (t) => span(t, [40, 58, 362, 380]) * 0.8,
    }),
    loser: (g) => ({
      mood: [
        [116, 'weary'],
        [176, 'awe'],
        [230, 'glad'],
      ],
      sounds: [
        [172, 'knock'],
        [238, 'laugh'],
        [310, 'hail'],
      ],
      keys: [
        [0, g.ease],
        [116, g.hug],
        [160, g.hug],
        [184, g.jolt],
        [214, g.shy],
        [240, g.laugh],
        [280, g.laugh],
        [312, g.lift],
        [346, g.lift],
        [400, g.ease],
      ],
      move: laughs(238, 278, 1),
      gaze: (t) => span(t, [120, 138, 362, 380]) * 0.8,
      show(k, { t, x }) {
        if (t === 172) k.fx.toll(x, 1.5, 1, 2);
        if (t === 316) k.fx.dawn(x, 2.3, 1.2, 0.8, -0.5);
      },
    }),
  },
  /** He has put the sun behind a cloud, and wants it back at once. */
  perun: {
    name: 'Розхмарилося',
    time: 420,
    up: 84,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [60, 'dread'],
        [130, 'keen'],
        [220, 'awe'],
        [270, 'glad'],
      ],
      sounds: [
        [18, 'far'],
        [66, 'cough'],
        [150, 'hum'],
        [280, 'hum'],
      ],
      keys: [
        [0, g.ease],
        [22, g.lift],
        [54, g.lift],
        [74, g.jolt],
        [104, g.shy],
        [140, g.shy],
        [176, g.give],
        [230, g.give],
        [276, g.laugh],
        [312, g.laugh],
        [344, g.nod],
        [380, g.nod],
        [420, g.ease],
      ],
      move: laughs(274, 310),
      gaze: (t) => span(t, [66, 84, 382, 400]) * 0.8,
      show(k, { t, x, d }) {
        if (t > 20 && t < 190 && t % 7 === 0) k.fx.drops(x + d * 0.8, 3, 1.3, 1.4);
      },
    }),
    loser: (g) => ({
      mood: [
        [120, 'calm'],
        [200, 'awe'],
        [240, 'glad'],
      ],
      sounds: [
        [124, 'cough'],
        [206, 'glint'],
        [282, 'laugh'],
      ],
      keys: [
        [0, g.ease],
        [120, g.hug],
        [176, g.hug],
        [206, poses.roar],
        [250, poses.roar],
        [282, g.laugh],
        [320, g.laugh],
        [350, g.offer],
        [384, g.offer],
        [420, g.ease],
      ],
      move: laughs(280, 318, 1),
      gaze: (t) => span(t, [250, 268, 382, 400]) * 0.8,
      show(k, { t, x }) {
        if (t === 208) k.fx.dawn(x, 2.8, 1.8, 1.2, -0.6);
      },
    }),
  },
  /** It is cool in the shade. For once the prince does not mind. */
  veles: {
    name: 'У тіні прохолодно',
    time: 420,
    up: 84,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [70, 'keen'],
        [150, 'calm'],
        [270, 'glad'],
      ],
      sounds: [
        [20, 'tock'],
        [76, 'hum'],
        [158, 'pluck'],
        [280, 'chuckle'],
      ],
      keys: [
        [0, g.ease],
        [24, g.lift],
        [60, g.lift],
        [96, g.peer],
        [156, g.offer],
        [240, g.offer],
        [278, g.laugh],
        [316, g.laugh],
        [350, g.nod],
        [380, g.nod],
        [420, g.ease],
      ],
      move: laughs(276, 314),
      gaze: (t) => span(t, [60, 78, 382, 400]) * 0.8,
      show(k, { t, x, d }) {
        if (t === 158) k.fx.thicket(x + d * 0.8, 1.2, 0.5);
        if (t > 160 && t < 260 && t % 12 === 0) k.fx.leaves(x + d * 1.2, 2, 2, 0.8);
      },
    }),
    loser: (g) => ({
      mood: [
        [120, 'weary'],
        [172, 'awe'],
        [214, 'calm'],
        [286, 'glad'],
      ],
      sounds: [
        [126, 'pant'],
        [220, 'whistle'],
        [290, 'laugh'],
      ],
      keys: [
        [0, g.ease],
        [120, g.hug],
        [150, g.hug],
        [178, g.lift],
        [220, g.hug],
        [256, g.nod],
        [290, g.laugh],
        [324, g.laugh],
        [354, poses.bow],
        [382, poses.bow],
        [420, g.ease],
      ],
      move: laughs(288, 322, 1),
      gaze: (t) => span(t, [180, 198, 382, 400]) * 0.8,
    }),
  },
};
