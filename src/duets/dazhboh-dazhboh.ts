import { mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import { duet, type Scenes } from './score';
import { gestures } from './gestures';
import { poses } from '../cast/dazhboh/poses';

/** "After you." "No, no, after you." The match may begin some time in the evening. */
const D = gestures(poses.ease);
const please = mix(D.bow, { hips: [-16, 0, 26], chest: [-10, 0, 10], head: [4, 0, -8], armF: [60, 40], foreF: [30], handF: [20] });

const grown = duet(
  'Ні, тільки після вас',
  640,
  {
    mood: [
      [0, 'glad'],
      [120, 'proud'],
      [250, 'awe'],
      [360, 'glad'],
    ],
    sounds: [
      [18, 'hail'],
      [130, 'twirl'],
      [256, 'cough'],
      [368, 'laugh'],
      [470, 'hail'],
    ],
    keys: [
      [0, D.ease],
      [24, poses.roar],
      [54, poses.roar],
      [86, please],
      [128, please],
      [156, D.lift],
      [190, D.lift],
      [214, poses.bow],
      [246, poses.bow],
      [270, D.jolt],
      [300, D.peer],
      [340, D.peer],
      [370, D.laugh],
      [420, D.laugh],
      [456, please],
      [500, please],
      [640, D.ease],
    ],
    move: (t, out) => bend(out, 2, 3 * span(t, [368, 376, 418, 426]) * Math.sin(t * 0.8)),
    gaze: (t) => span(t, [54, 72, 592, 610]) * 0.8,
    show(k, { t, x }) {
      if (t === 24) k.fx.dawn(x, 2.6, 1, 0.5, -0.4);
    },
  },
  {
    mood: [
      [0, 'keen'],
      [40, 'glad'],
      [190, 'proud'],
      [262, 'awe'],
      [366, 'glad'],
    ],
    sounds: [
      [60, 'hail'],
      [180, 'glint'],
      [310, 'cough'],
      [374, 'laugh'],
      [510, 'hail'],
    ],
    keys: [
      [0, D.ease],
      [60, poses.roar],
      [96, poses.roar],
      [130, D.nod],
      [156, D.nod],
      [186, please],
      [236, please],
      [268, poses.bow],
      [300, poses.bow],
      [326, D.jolt],
      [350, D.peer],
      [376, D.laugh],
      [424, D.laugh],
      [470, D.lift],
      [500, please],
      [544, please],
      [640, D.ease],
    ],
    move: (t, out) => bend(out, 2, 3 * span(t, [374, 382, 422, 430]) * Math.sin(t * 0.8 + 1)),
    gaze: (t) => span(t, [30, 48, 592, 610]) * 0.8,
    show(k, { t, x }) {
      if (t === 60) k.fx.dawn(x, 2.6, 1.1, 0.5, -0.4);
    },
  },
);
export default { grown } satisfies Partial<Scenes>;
