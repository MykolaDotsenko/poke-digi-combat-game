import { mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import { duet, type Scenes } from './score';
import { gestures } from './gestures';
import { poses } from '../cast/veles/poses';

/** Two of them, and each knows that he is not the shadow. */
const V = gestures(poses.ease);
const ask = mix(poses.rests, { chest: [-6, 0, 16], head: [20, 14, -12], armF: [96, 8], foreF: [44], handF: [-10] });

const grown = duet(
  'Хто з нас тінь',
  600,
  {
    mood: [
      [0, 'keen'],
      [150, 'proud'],
      [250, 'keen'],
      [350, 'glad'],
    ],
    sounds: [
      [34, 'tock'],
      [80, 'hum'],
      [262, 'tock'],
      [352, 'chuckle'],
    ],
    keys: [
      [0, V.ease],
      [28, poses.rests],
      [56, poses.rests],
      [80, ask],
      [130, ask],
      [160, V.aloof],
      [220, V.aloof],
      [256, V.peer],
      [320, V.peer],
      [352, V.laugh],
      [400, V.laugh],
      [450, V.bow],
      [490, V.bow],
      [600, V.ease],
    ],
    move: (t, out) => bend(out, 2, 3 * span(t, [350, 358, 398, 406]) * Math.sin(t * 0.8)),
    gaze: (t) => span(t, [60, 78, 132, 150]) * 0.8 + span(t, [236, 254, 552, 570]) * 0.8,
  },
  {
    mood: [
      [0, 'calm'],
      [100, 'keen'],
      [190, 'proud'],
      [270, 'awe'],
      [356, 'glad'],
    ],
    sounds: [
      [140, 'tock'],
      [180, 'hum'],
      [262, 'tock'],
      [362, 'chuckle'],
    ],
    keys: [
      [0, V.ease],
      [60, V.peer],
      [110, V.peer],
      [134, poses.rests],
      [156, poses.rests],
      [180, ask],
      [228, ask],
      [256, V.peer],
      [326, V.peer],
      [360, V.laugh],
      [406, V.laugh],
      [450, V.bow],
      [490, V.bow],
      [600, V.ease],
    ],
    move: (t, out) => bend(out, 2, 3 * span(t, [358, 366, 404, 412]) * Math.sin(t * 0.8 + 1)),
    gaze: (t) => span(t, [50, 68, 552, 570]) * 0.8,
    show(k, { t, x, d }) {
      if (t === 262) k.fx.thicket(x + d * 1.5, 0.8, 0.4);
    },
  },
);
export default { grown } satisfies Partial<Scenes>;
