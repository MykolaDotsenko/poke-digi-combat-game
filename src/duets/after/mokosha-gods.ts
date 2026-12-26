import { span } from '../../render/units';
import type { Endings } from '../score';
import { laughs } from '../gestures';
import { poses } from '../../cast/mokosha/poses';

/** Mokosha has won against one of her own: the other gods, and herself. */
export const amongGods: Endings['over'] = {
  /** The button sits so firmly now that the rest of the coat will come off first. */
  perun: {
    name: 'Ґудзик на місці',
    time: 420,
    up: 86,
    gap: 1.5,
    winner: (g) => ({
      mood: [
        [0, 'calm'],
        [100, 'keen'],
        [190, 'awe'],
        [270, 'glad'],
      ],
      sounds: [
        [24, 'lull'],
        [130, 'pluck'],
        [180, 'snap'],
        [280, 'laugh'],
      ],
      keys: [
        [0, g.ease],
        [30, g.nod],
        [70, g.nod],
        [126, g.reach],
        [184, g.reach],
        [214, g.lift],
        [240, g.lift],
        [278, g.laugh],
        [312, g.laugh],
        [344, g.nod],
        [380, g.nod],
        [420, g.ease],
      ],
      move: laughs(276, 310),
      gaze: (t) => span(t, [60, 78, 382, 400]) * 0.8,
      show(k, { t, hand, mate }) {
        if (mate && t > 128 && t < 180) k.fx.strand('button', hand, { x: mate.core.x, y: mate.core.y + 0.1, z: 0.36 }, 0.04);
      },
    }),
    loser: (g) => ({
      mood: [
        [122, 'proud'],
        [180, 'awe'],
        [240, 'proud'],
        [290, 'glad'],
      ],
      sounds: [
        [128, 'cough'],
        [200, 'hum'],
        [250, 'far'],
        [300, 'hum'],
      ],
      keys: [
        [0, g.ease],
        [122, g.lift],
        [174, g.lift],
        [196, g.shy],
        [226, g.shy],
        [252, g.aloof],
        [280, g.aloof],
        [306, g.laugh],
        [340, g.laugh],
        [366, g.nod],
        [390, g.nod],
        [420, g.ease],
      ],
      move: laughs(304, 338, 1),
      gaze: (t) => span(t, [180, 198, 382, 400]) * 0.8,
    }),
  },
  /** He has been told how it would end. He asks her to tell him again, slower. */
  veles: {
    name: 'Хто загадав, той і впав',
    time: 410,
    up: 82,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'calm'],
        [110, 'keen'],
        [260, 'glad'],
      ],
      sounds: [
        [26, 'pluck'],
        [130, 'lull'],
        [270, 'laugh'],
      ],
      keys: [
        [0, g.ease],
        [30, g.nod],
        [72, g.nod],
        [120, g.offer],
        [220, g.offer],
        [266, g.laugh],
        [304, g.laugh],
        [334, g.nod],
        [366, g.nod],
        [410, g.ease],
      ],
      move: laughs(264, 302),
      gaze: (t) => span(t, [70, 88, 372, 390]) * 0.8,
    }),
    loser: (g) => ({
      mood: [
        [118, 'keen'],
        [190, 'awe'],
        [240, 'proud'],
        [280, 'glad'],
      ],
      sounds: [
        [124, 'tock'],
        [200, 'cough'],
        [250, 'hum'],
        [290, 'chuckle'],
      ],
      keys: [
        [0, g.ease],
        [118, g.peer],
        [170, g.peer],
        [200, g.jolt],
        [226, g.jolt],
        [250, g.nod],
        [270, g.nod],
        [292, g.laugh],
        [330, g.laugh],
        [356, g.bow],
        [380, g.bow],
        [410, g.ease],
      ],
      move: laughs(290, 328, 1),
      gaze: (t) => span(t, [130, 148, 372, 390]) * 0.8,
    }),
  },
  /** One ray for the hem, one for the flowers, and he may keep the rest. */
  dazhboh: {
    name: 'Рушник для сонця',
    time: 420,
    up: 80,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'calm'],
        [90, 'keen'],
        [180, 'glad'],
        [300, 'calm'],
      ],
      sounds: [
        [24, 'hum'],
        [110, 'harp'],
        [220, 'laugh'],
        [320, 'lull'],
      ],
      keys: [
        [0, g.ease],
        [30, g.nod],
        [70, g.nod],
        [110, g.give],
        [200, g.give],
        [226, g.laugh],
        [262, g.laugh],
        [304, poses.bow],
        [360, poses.bow],
        [420, g.ease],
      ],
      move: laughs(224, 260),
      gaze: (t) => span(t, [60, 78, 382, 400]) * 0.8,
      show(k, { t, x, d }) {
        if (t === 112) k.fx.stitch(x + d * 0.8, 1.35, 0.44, 1.5);
        if (t === 180) k.fx.glints(x + d * 0.9, 1.4, 12, 2);
      },
    }),
    loser: (g) => ({
      mood: [
        [116, 'weary'],
        [150, 'awe'],
        [220, 'glad'],
      ],
      sounds: [
        [122, 'cough'],
        [190, 'glint'],
        [232, 'laugh'],
        [310, 'hail'],
      ],
      keys: [
        [0, g.ease],
        [116, g.hug],
        [140, g.hug],
        [160, g.peer],
        [200, g.peer],
        [232, g.laugh],
        [268, g.laugh],
        [306, g.lift],
        [360, g.lift],
        [420, g.ease],
      ],
      move: laughs(230, 266, 1),
      gaze: (t) => span(t, [140, 158, 382, 400]) * 0.8,
    }),
  },
  /** They nod to each other. It was woven that way. */
  mokosha: {
    name: 'Так і виткано',
    time: 390,
    up: 80,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'calm'],
        [120, 'keen'],
        [220, 'glad'],
      ],
      sounds: [
        [30, 'pluck'],
        [130, 'harp'],
        [230, 'laugh'],
      ],
      keys: [
        [0, g.ease],
        [34, g.nod],
        [80, g.nod],
        [124, g.offer],
        [190, g.offer],
        [226, g.laugh],
        [260, g.laugh],
        [292, poses.bow],
        [346, poses.bow],
        [390, g.ease],
      ],
      move: laughs(224, 258),
      gaze: (t) => span(t, [60, 78, 352, 370]) * 0.8,
    }),
    loser: (g) => ({
      mood: [
        [116, 'calm'],
        [170, 'keen'],
        [226, 'glad'],
      ],
      sounds: [
        [136, 'pluck'],
        [236, 'laugh'],
      ],
      keys: [
        [0, g.ease],
        [116, g.nod],
        [136, g.nod],
        [150, g.offer],
        [196, g.offer],
        [232, g.laugh],
        [264, g.laugh],
        [296, poses.bow],
        [350, poses.bow],
        [390, g.ease],
      ],
      move: laughs(230, 262, 1),
      gaze: (t) => span(t, [120, 138, 352, 370]) * 0.8,
    }),
  },
};
