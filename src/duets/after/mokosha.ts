import { span } from '../../render/units';
import type { Endings } from '../score';
import { laughs } from '../gestures';
import { amongGods } from './mokosha-gods';
import { poses } from '../../cast/mokosha/poses';

/** Mokosha has won. She has known it for some time, and is already mending what has come undone. */
export const mokosha: Endings['over'] = {
  /** She has caught the fastest thread of all, and only wants it to sit down for a while. */
  lynx: {
    name: 'Посидь, розплутаю',
    time: 420,
    up: 76,
    gap: 1.5,
    winner: (g) => ({
      mood: [
        [0, 'calm'],
        [100, 'keen'],
        [250, 'glad'],
      ],
      sounds: [
        [20, 'pluck'],
        [130, 'lull'],
        [230, 'tie'],
        [270, 'laugh'],
      ],
      keys: [
        [0, g.ease],
        [24, g.nod],
        [60, g.nod],
        [100, g.peer],
        [134, g.give],
        [224, g.give],
        [266, g.laugh],
        [304, g.laugh],
        [336, poses.bow],
        [372, poses.bow],
        [420, g.ease],
      ],
      move: laughs(264, 302),
      gaze: (t) => span(t, [70, 88, 382, 400]) * 0.8,
      show(k, { t, x, d }) {
        if (t > 130 && t < 232) k.fx.loops('snarl', x + d * 0.9, 1.05, 0.3, 0.34 * span(t, [130, 134, 200, 232]) + 0.02, 1, 5);
      },
    }),
    loser: (g) => ({
      mood: [
        [114, 'rage'],
        [170, 'awe'],
        [240, 'keen'],
        [290, 'glad'],
      ],
      sounds: [
        [118, 'mew'],
        [190, 'ruffle'],
        [246, 'crackle'],
        [300, 'purr'],
      ],
      keys: [
        [0, g.ease],
        [112, g.aloof],
        [140, g.aloof],
        [172, g.offer],
        [222, g.offer],
        [250, g.lift],
        [276, g.lift],
        [302, g.hug],
        [350, g.hug],
        [420, g.ease],
      ],
      gaze: (t) => span(t, [150, 168, 382, 400]) * 0.8,
    }),
  },
  /** The scarf was finished while he was falling. */
  drake: {
    name: 'Шарф дошито',
    time: 430,
    up: 120,
    gap: 1.4,
    winner: (g) => ({
      mood: [
        [0, 'calm'],
        [60, 'keen'],
        [190, 'awe'],
        [280, 'glad'],
      ],
      sounds: [
        [30, 'hum'],
        [80, 'pluck'],
        [120, 'knot'],
        [290, 'laugh'],
      ],
      keys: [
        [0, g.ease],
        [40, g.offer],
        [110, g.offer],
        [140, g.lift],
        [170, g.lift],
        [200, g.reach],
        [250, g.reach],
        [288, g.laugh],
        [324, g.laugh],
        [354, g.nod],
        [386, g.nod],
        [430, g.ease],
      ],
      move: laughs(286, 322),
      gaze: (t) => span(t, [150, 168, 392, 410]) * 0.8,
      show(k, { t, mate }) {
        if (mate && t > 206 && t < 400)
          k.fx.loops('scarf', mate.mouth.x, mate.mouth.y - 0.42, 0.22, 0.34, span(t, [206, 246, 380, 400]), 3);
      },
    }),
    loser: (g) => ({
      mood: [
        [158, 'weary'],
        [210, 'awe'],
        [270, 'glad'],
      ],
      sounds: [
        [164, 'grumble'],
        [220, 'warm'],
        [280, 'puff'],
        [340, 'grumble'],
      ],
      keys: [
        [0, g.ease],
        [156, g.peer],
        [190, g.peer],
        [214, g.lift],
        [240, g.lift],
        [270, g.hug],
        [350, g.hug],
        [372, g.nod],
        [392, g.nod],
        [430, g.ease],
      ],
      gaze: (t) => span(t, [160, 178, 392, 410]) * 0.8,
    }),
  },
  /** He has said nothing, and she has written it down. */
  crane: {
    name: 'Мовчання в петельку',
    time: 420,
    up: 72,
    gap: 1.8,
    winner: (g) => ({
      mood: [
        [0, 'calm'],
        [110, 'keen'],
        [260, 'glad'],
      ],
      sounds: [
        [24, 'pluck'],
        [140, 'harp'],
        [270, 'lull'],
      ],
      keys: [
        [0, g.ease],
        [30, g.nod],
        [70, g.nod],
        [112, g.give],
        [220, g.give],
        [262, poses.bow],
        [320, poses.bow],
        [420, g.ease],
      ],
      gaze: (t) => span(t, [60, 78, 382, 400]) * 0.8,
      show(k, { t, x, d }) {
        if (t === 140 || t === 190) k.fx.stitch(x + d * 0.75, 1.4, t === 140 ? 0.3 : 0.44, 1);
      },
    }),
    loser: (g) => ({
      mood: [
        [108, 'calm'],
        [160, 'awe'],
        [280, 'proud'],
        [330, 'glad'],
      ],
      sounds: [
        [112, 'preen'],
        [170, 'ruffle'],
        [290, 'unfold'],
        [336, 'giggle'],
      ],
      keys: [
        [0, g.ease],
        [108, g.nod],
        [140, g.nod],
        [166, g.peer],
        [230, g.peer],
        [270, g.bow],
        [320, g.bow],
        [340, g.shy],
        [370, g.shy],
        [420, g.ease],
      ],
      gaze: (t) => span(t, [150, 168, 382, 400]) * 0.8,
    }),
  },
  /** The third thread has been tuned. Both of them listen to it until it is quite silent. */
  desman: {
    name: 'Тепер строїть',
    time: 410,
    up: 78,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'calm'],
        [60, 'keen'],
        [170, 'awe'],
        [270, 'glad'],
      ],
      sounds: [
        [30, 'pluck'],
        [90, 'tie'],
        [150, 'pluck'],
        [280, 'laugh'],
      ],
      keys: [
        [0, g.ease],
        [34, g.peer],
        [80, g.peer],
        [110, g.offer],
        [240, g.offer],
        [278, g.laugh],
        [312, g.laugh],
        [340, g.nod],
        [366, g.nod],
        [410, g.ease],
      ],
      move: laughs(276, 310),
      gaze: (t) => span(t, [30, 48, 372, 390]) * 0.8,
      show(k, { t, x, d }) {
        const s = t - 150;
        if (t > 104 && t < 262)
          k.fx.strand(
            'tune',
            { x: x + d * 0.35, y: 1.4, z: 0.45 },
            { x: x + d * 1.1, y: 1.44, z: 0.45 },
            s < 0 ? 0.03 : 0.08 * Math.exp(-s * 0.04) * Math.cos(s * 1.4),
          );
      },
    }),
    loser: (g) => ({
      mood: [
        [114, 'keen'],
        [180, 'awe'],
        [270, 'glad'],
      ],
      sounds: [
        [118, 'tap'],
        [200, 'answer'],
        [280, 'giggle'],
        [340, 'heart'],
      ],
      keys: [
        [0, g.ease],
        [112, g.nod],
        [150, g.nod],
        [172, g.peer],
        [250, g.peer],
        [282, g.laugh],
        [316, g.laugh],
        [344, g.bow],
        [370, g.bow],
        [410, g.ease],
      ],
      move: laughs(280, 314, 1),
      gaze: (t) => span(t, [130, 148, 372, 390]) * 0.8,
    }),
  },
  ...amongGods,
};
