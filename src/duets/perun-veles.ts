import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { poses } from '../cast/veles/poses';

/** One of them wants his thunder back. The other one knows where it is, and has promised to say only the truth. */
const G = gestures(EASE),
  V = gestures(poses.ease);
const demand = mix(G.lift, { hips: [-8, 0, 20], armN: [92, 6], foreN: [6], handN: [-10] });
const there = mix(V.aloof, { armF: [100, 40], foreF: [10], handF: [10] });
const no = mix(V.lift, { armF: [34, 50], foreF: [90], handF: [40] });

const grown = duet(
  'Де мій грім?',
  660,
  {
    mood: [
      [0, 'proud'],
      [40, 'rage'],
      [150, 'keen'],
      [250, 'rage'],
      [350, 'awe'],
      [440, 'glad'],
    ],
    sounds: [
      [30, 'cough'],
      [60, 'far'],
      [170, 'hum'],
      [262, 'far'],
      [290, 'far'],
      [450, 'hum'],
    ],
    keys: [
      [0, EASE],
      [34, demand],
      [110, demand],
      [146, G.peer],
      [200, G.aloof],
      [236, G.aloof],
      [262, demand],
      [316, demand],
      [350, G.peer],
      [410, G.peer],
      [442, G.laugh],
      [486, G.laugh],
      [530, G.nod],
      [570, G.nod],
      [660, EASE],
    ],
    move: (t, out) => bend(out, 2, 3 * span(t, [440, 448, 484, 492]) * Math.sin(t * 0.8)),
    gaze: (t) => span(t, [16, 34, 172, 190]) * 0.8 + span(t, [240, 258, 612, 630]) * 0.8,
    show(k, { t, x, d }) {
      if (t !== 290) return;
      k.fx.thunder(x - d * 1.6, 0.6);
      k.bolt = Math.max(k.bolt, 0.5);
      k.shake = Math.max(k.shake, 0.14);
    },
  },
  {
    way: [
      [330, 0],
      [390, 1.0],
      [500, 1.0],
      [590, 0],
    ],
    mood: [
      [0, 'calm'],
      [110, 'keen'],
      [200, 'proud'],
      [292, 'awe'],
      [330, 'calm'],
      [446, 'glad'],
    ],
    sounds: [
      [120, 'hum'],
      [204, 'chuckle'],
      [326, 'tock'],
      [400, 'pluck'],
      [450, 'chuckle'],
    ],
    keys: [
      [0, V.ease],
      [60, poses.rests],
      [110, poses.rests],
      [136, there],
      [186, there],
      [214, no],
      [270, no],
      [292, V.jolt],
      [326, V.ease],
      [394, V.offer],
      [430, V.offer],
      [450, V.laugh],
      [490, V.laugh],
      [520, V.ease],
      [660, V.ease],
    ],
    move: (t, out) => bend(out, 2, 3 * span(t, [448, 456, 488, 496]) * Math.sin(t * 0.8 + 1)),
    gaze: (t) => span(t, [20, 38, 112, 130]) * 0.8 + span(t, [200, 218, 612, 630]) * 0.8,
    show(k, { t, x, d }) {
      if (t === 400) k.fx.leaves(x + d * 0.6, 1.5, 9, 1.8);
    },
  },
);

/** There is only one way to find out, and it goes forehead first. */
const cub = duet<Whim>(
  'Хто з нас пеньок',
  460,
  {
    way: [
      [150, 0],
      [200, 0.9],
      [224, 0.9],
      [240, 0.5],
      [360, 0.5],
      [420, 0],
    ],
    mood: [
      [0, 'proud'],
      [60, 'rage'],
      [224, 'pain'],
      [300, 'glad'],
    ],
    sounds: [
      [20, 'tock'],
      [64, 'creak'],
      [150, 'rumble'],
      [222, 'tock'],
      [310, 'giggle'],
    ],
    frames: [
      [0, {}],
      [20, { sq: 1.08, nod: 10, wing: 0.7 }],
      [64, { sq: 1.08, nod: 6, jaw: 0.7, wing: 0.9 }],
      [100, { sq: 1.04, nod: 4 }],
      [150, { sq: 0.86, nod: -10, bend: -8 }],
      [206, { sq: 0.86, nod: -16, x: 0.1 }],
      [222, { x: 0.3, pitch: -18, nod: -14 }],
      [236, { x: -0.1, pitch: 16, shut: 1, sq: 0.88 }],
      [280, { sq: 0.88, tilt: 16, shut: 0.6 }],
      [312, { ...kid.giggle, wing: 0.7 }],
      [380, { ...kid.giggle, wing: 0.6 }],
      [460, {}],
    ],
    move: (t) => ({ roll: 6 * span(t, [310, 318, 370, 380]) * Math.sin(t * 0.5) }),
    show(k, { t, x, d }) {
      if (t === 223) k.fx.shock(x + d * 0.8, 0.8, '#ffe27a', 0.7, 0.3);
    },
  },
  {
    way: [
      [150, 0],
      [200, 0.9],
      [224, 0.9],
      [240, 0.5],
      [360, 0.5],
      [420, 0],
    ],
    mood: [
      [0, 'keen'],
      [80, 'proud'],
      [130, 'rage'],
      [224, 'pain'],
      [296, 'glad'],
    ],
    sounds: [
      [84, 'peep'],
      [112, 'creak'],
      [222, 'tock'],
      [302, 'giggle'],
    ],
    frames: [
      [0, {}],
      [40, { tilt: 18, nod: 6 }],
      [84, { sq: 1.08, jaw: 0.6, wing: 0.7 }],
      [116, { sq: 1.08, nod: 10, wing: 0.9 }],
      [150, { sq: 0.86, nod: -10, bend: -8 }],
      [206, { sq: 0.86, nod: -16, x: 0.1 }],
      [222, { x: 0.3, pitch: -18, nod: -14 }],
      [236, { x: -0.1, pitch: 16, shut: 1, sq: 0.88 }],
      [276, { sq: 0.88, tilt: -16, shut: 0.6 }],
      [304, { ...kid.giggle, wing: 0.6 }],
      [380, { ...kid.giggle, wing: 0.5 }],
      [460, {}],
    ],
    move: (t) => ({ roll: 6 * span(t, [302, 310, 370, 380]) * Math.sin(t * 0.5 + 2) }),
    show(k, { t, x }) {
      if (t === 224) k.fx.leaves(x, 1, 8, 2.2);
    },
  },
);
export default { grown, cub } satisfies Scenes;
