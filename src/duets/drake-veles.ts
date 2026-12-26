import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { poses } from '../cast/veles/poses';

/** A cold old man, a warm mountain, and a cloak that has been dry for three hundred years. */
const G = gestures(EASE),
  V = gestures(poses.ease);
const warmth = mix(V.ease, { hips: [-8, 0, 30], chest: [-8, 0, 12], head: [6, 0, -8], armF: [66, 6], foreF: [40], handF: [30] });
const pat = mix(V.jolt, { armF: [40, 40], foreF: [116] });

const grown = duet(
  'Плащ димить',
  620,
  {
    mood: [
      [0, 'calm'],
      [90, 'keen'],
      [150, 'glad'],
      [296, 'dread'],
      [370, 'awe'],
      [440, 'glad'],
    ],
    sounds: [
      [96, 'puff'],
      [150, 'warm'],
      [300, 'puff'],
      [384, 'grumble'],
      [450, 'grumble'],
    ],
    keys: [
      [0, EASE],
      [60, G.peer],
      [96, G.lift],
      [130, G.offer],
      [270, G.offer],
      [300, G.jolt],
      [336, G.shy],
      [400, G.shy],
      [430, G.bow],
      [470, G.bow],
      [500, G.nod],
      [540, G.nod],
      [620, EASE],
    ],
    gaze: (t) => span(t, [40, 58, 572, 590]) * 0.8,
    show(k, { t, x, d }) {
      if (t > 130 && t < 280 && t % 7 === 0) k.fx.fleck({ x: x + d * 0.7, y: 1.5, z: 0.3 }, 2, '#ff9a4a', 0.8);
    },
  },
  {
    way: [
      [100, 0],
      [160, 0.7],
      [420, 0.7],
      [520, 0],
    ],
    mood: [
      [0, 'weary'],
      [160, 'calm'],
      [230, 'glad'],
      [292, 'awe'],
      [400, 'glad'],
    ],
    sounds: [
      [24, 'hum'],
      [170, 'hum'],
      [296, 'snort'],
      [316, 'scratch'],
      [340, 'scratch'],
      [404, 'chuckle'],
    ],
    keys: [
      [0, V.ease],
      [24, V.hug],
      [90, V.hug],
      [164, warmth],
      [284, warmth],
      [296, V.jolt],
      [312, pat],
      [364, pat],
      [396, V.laugh],
      [430, V.laugh],
      [470, poses.rests],
      [540, poses.rests],
      [620, V.ease],
    ],
    move: (t, out) => {
      bend(out, 8, 14 * span(t, [310, 318, 356, 366]) * Math.sin(t * 0.6));
      bend(out, 2, 3 * span(t, [394, 402, 424, 434]) * Math.sin(t * 0.8));
    },
    gaze: (t) => span(t, [130, 148, 266, 284]) * 0.8 + span(t, [380, 398, 582, 600]) * 0.8,
    show(k, { t, x, d }) {
      if (t > 240 && t < 350 && t % 6 === 0) k.fx.dust(x - d * 0.4, 1, 0.5);
    },
  },
);

/** One small spark. The mushroom has never smelled better. */
const cub = duet<Whim>(
  'Пахне смаженим',
  440,
  {
    way: [
      [20, 0],
      [90, 1.3],
      [330, 1.3],
      [410, 0],
    ],
    mood: [
      [0, 'keen'],
      [110, 'calm'],
      [160, 'awe'],
      [230, 'dread'],
      [300, 'glad'],
    ],
    sounds: [
      [104, 'puff'],
      [160, 'peep'],
      [310, 'giggle'],
    ],
    frames: [
      [0, {}],
      [92, { nod: 10 }],
      [106, { bend: 8, jaw: 0.7, nod: 4 }],
      [124, { bend: 8, nod: 4 }],
      [160, { nod: 14, tilt: 14, x: 0.1 }],
      [210, { nod: 14, tilt: -14, x: 0.1 }],
      [236, { sq: 0.8, ear: -20, nod: -10 }],
      [280, { sq: 0.84, nod: -8 }],
      [312, kid.giggle],
      [336, kid.giggle],
      [440, {}],
    ],
    show(k, { t, mouth: m, d }) {
      if (t === 106) k.fx.fleck({ x: m.x + d * 0.15, y: m.y, z: 0.1 }, 10, '#ff9a4a', 1.4);
    },
  },
  {
    mood: [
      [0, 'calm'],
      [110, 'awe'],
      [150, 'keen'],
      [222, 'rage'],
      [296, 'glad'],
    ],
    sounds: [
      [112, 'tock'],
      [160, 'peep'],
      [226, 'creak'],
      [300, 'giggle'],
    ],
    frames: [
      [0, {}],
      [106, { nod: 4 }],
      [114, { sq: 0.86, shut: 1 }],
      [140, { nod: 26, tilt: 12 }],
      [200, { nod: 26, tilt: -12 }],
      [226, { sq: 1.12, wing: 1, jaw: 0.8, nod: 8 }],
      [268, { sq: 1.06, wing: 0.8, nod: 4 }],
      [300, { ...kid.giggle, wing: 0.6 }],
      [350, { ...kid.giggle, wing: 0.5 }],
      [440, {}],
    ],
    show(k, { t, x }) {
      if (t > 112 && t < 220 && t % 9 === 0) k.fx.dust(x, 1, 0.4);
    },
  },
);
export default { grown, cub } satisfies Scenes;
