import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { poses } from '../cast/dazhboh/poses';

/** Two hearths in one room. Neither of them has ever met anybody who was too warm. */
const G = gestures(EASE),
  D = gestures(poses.ease);
const glow = mix(D.offer, { chest: [6, 0, 10], head: [4, 0, -8], armN: [66, 8], foreN: [36], handN: [30], armF: [30, 30], foreF: [40] });
const wipe = mix(D.shy, { head: [6, 0, 6], armN: [118, 30], foreN: [130] });
const palm = mix(G.offer, { armN: [70, 6], foreN: [34], handN: [30] });

const grown = duet(
  'Хто тепліший',
  640,
  {
    way: [
      [40, 0],
      [110, 0.7],
      [440, 0.7],
      [540, 0],
    ],
    mood: [
      [0, 'glad'],
      [120, 'proud'],
      [250, 'keen'],
      [320, 'weary'],
      [400, 'glad'],
    ],
    sounds: [
      [16, 'hail'],
      [130, 'glint'],
      [200, 'kindle'],
      [320, 'pant'],
      [402, 'laugh'],
    ],
    keys: [
      [0, D.ease],
      [28, D.lift],
      [70, D.lift],
      [128, glow],
      [280, glow],
      [316, wipe],
      [366, wipe],
      [400, D.laugh],
      [444, D.laugh],
      [480, poses.bow],
      [520, poses.bow],
      [640, D.ease],
    ],
    move: (t, out) => bend(out, 2, 3 * span(t, [398, 406, 442, 450]) * Math.sin(t * 0.8)),
    gaze: (t) => span(t, [14, 32, 592, 610]) * 0.8,
    show(k, { t, x, d }) {
      if (t > 130 && t < 290 && t % 12 === 0) k.fx.glints(x + d * 0.6, 1.5, 2, 1);
      if (t === 200) k.fx.dawn(x + d * 0.6, 1.5, 0.9, 0.5, 0.4);
    },
  },
  {
    way: [
      [90, 0],
      [150, 0.5],
      [440, 0.5],
      [540, 0],
    ],
    mood: [
      [0, 'calm'],
      [110, 'keen'],
      [190, 'proud'],
      [330, 'awe'],
      [400, 'glad'],
    ],
    sounds: [
      [60, 'grumble'],
      [160, 'puff'],
      [240, 'steam'],
      [330, 'puff'],
      [410, 'grumble'],
    ],
    keys: [
      [0, EASE],
      [60, G.nod],
      [110, G.peer],
      [156, palm],
      [290, palm],
      [330, G.lift],
      [372, G.lift],
      [404, G.laugh],
      [446, G.laugh],
      [480, G.bow],
      [520, G.bow],
      [640, EASE],
    ],
    move: (t, out) => bend(out, 2, 3 * span(t, [402, 410, 444, 452]) * Math.sin(t * 0.8 + 1)),
    gaze: (t) => span(t, [40, 58, 592, 610]) * 0.8,
    show(k, { t, x, d }) {
      if (t > 160 && t < 300 && t % 7 === 0) k.fx.fleck({ x: x + d * 0.7, y: 1.5, z: 0.3 }, 2, '#ff9a4a', 0.8);
      if (t === 334) k.fx.dust(x, 6, 0.8);
    },
  },
);

/** One flower, one nose, one sneeze. */
const cub = duet<Whim>(
  'Соняшник чхає іскрами',
  430,
  {
    mood: [
      [0, 'glad'],
      [90, 'keen'],
      [180, 'awe'],
      [240, 'dread'],
      [290, 'glad'],
    ],
    sounds: [
      [14, 'peep'],
      [100, 'giggle'],
      [232, 'thud'],
      [300, 'giggle'],
    ],
    frames: [
      [0, {}],
      [16, { y: 0.14, wing: 1, jaw: 0.7, nod: 10 }],
      [32, { sq: 0.9, wing: 0.7 }],
      [96, { nod: 10, wing: 0.9 }],
      [150, { sq: 0.96, tilt: 12, shut: 1, jaw: 0.4 }],
      [196, { nod: 4, wing: 0.7 }],
      [220, { nod: 4 }],
      [232, { x: -0.2, sq: 0.74, shut: 1, wing: 0, nod: -8 }],
      [276, { x: -0.2, sq: 0.84, nod: 4, wing: 0.3 }],
      [300, { ...kid.giggle, wing: 0.8 }],
      [350, { ...kid.giggle, wing: 0.7 }],
      [430, {}],
    ],
  },
  {
    way: [
      [30, 0],
      [100, 1.3],
      [300, 1.3],
      [400, 0],
    ],
    mood: [
      [0, 'keen'],
      [110, 'awe'],
      [190, 'pain'],
      [240, 'awe'],
      [296, 'glad'],
    ],
    sounds: [
      [104, 'sniff'],
      [140, 'sniff'],
      [228, 'sneeze'],
      [306, 'giggle'],
    ],
    frames: [
      [0, {}],
      [30, kid.lurk],
      [90, kid.lurk],
      [112, kid.peek],
      [170, { bend: 10, nod: 12, x: 0.2 }],
      [204, { bend: 16, nod: 26, sq: 1.08, shut: 1, jaw: 0.5 }],
      [228, { bend: -10, nod: -22, sq: 0.8, shut: 1, x: -0.1 }],
      [264, { sq: 0.94, tilt: 14, nod: 6 }],
      [304, kid.giggle],
      [350, kid.giggle],
      [430, {}],
    ],
    show(k, { t, x, d }) {
      if (t === 229) k.fx.fleck({ x: x + d * 0.5, y: 0.6, z: 0.2 }, 16, '#ff9a4a', 2.6);
    },
  },
);
export default { grown, cub } satisfies Scenes;
