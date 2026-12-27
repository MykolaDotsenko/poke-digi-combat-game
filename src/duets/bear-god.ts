import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { EASE, mix } from '../render/poses';
import { kid, laughs } from './gestures';
import { B, hive, quiet } from './honey';
import { line, looks } from './news';

/** Thunder can be done quietly. It has taken a hive full of sleeping bees to find that out. */
const grown = duet(
  'Пошепки гримить',
  720,
  {
    mood: [
      [0, 'calm'],
      [76, 'dread'],
      [200, 'calm'],
      [330, 'awe'],
      [420, 'glad'],
    ],
    sounds: [
      [80, 'huff'],
      [150, 'hum'],
      [340, 'hum'],
      [440, 'huff'],
      [560, 'grumble'],
    ],
    keys: line(720, EASE, [80, 110, B.jolt], [140, 280, quiet], [330, 400, hive], [440, 510, B.nod], [560, 620, B.bow]),
    gaze: looks([70, 320], [420, 680]),
    show(k, { t, x, d, size }) {
      if (t === 84) k.fx.swarm(x + d * 0.3, 1.2 * size, 12, 0.6, 3);
    },
  },
  {
    mood: [
      [0, 'proud'],
      [66, 'glad'],
      [130, 'awe'],
      [260, 'keen'],
      [330, 'dread'],
      [420, 'glad'],
    ],
    sounds: [
      [66, 'rumble'],
      [160, 'cough'],
      [320, 'far'],
      [440, 'hum'],
      [570, 'cough'],
    ],
    keys: line(
      720,
      EASE,
      [50, 100, B.laugh],
      [130, 190, B.shy],
      [270, 370, mix(B.sneak, { jaw: [-6] })],
      [430, 500, B.laugh],
      [570, 620, B.nod],
    ),
    move: laughs(50, 100),
    gaze: looks([130, 400], [500, 690]),
    show(k, { t }) {
      if (t === 66) {
        k.bolt = Math.max(k.bolt, 0.6);
        k.shake = Math.max(k.shake, 0.2);
      }
      if (t === 320) k.bolt = Math.max(k.bolt, 0.12);
    },
  },
);
/** It is of wood, it is hollow, and it is not a hive. It says so itself. */
const cub = duet<Whim>(
  'Там хтось є?',
  430,
  {
    way: [
      [50, 0],
      [110, 1.1],
      [300, 1.1],
      [380, 0],
    ],
    mood: [
      [0, 'keen'],
      [180, 'awe'],
      [270, 'glad'],
    ],
    sounds: [
      [60, 'sniff'],
      [130, 'knockknock'],
      [210, 'honk'],
      [290, 'giggle'],
    ],
    frames: [
      [0, {}],
      [60, { nod: -10 }],
      [116, { pitch: 40, br: 40, bl: 40, fr: 50, fl: 50 }],
      [134, { pitch: 40, br: 40, bl: 40, fr: 90, fl: 50 }],
      [150, { pitch: 40, br: 40, bl: 40, fr: 70, fl: 50, tilt: 20 }],
      [186, { pitch: 40, br: 40, bl: 40, fr: 70, fl: 50, tilt: 20 }],
      [212, { sq: 0.78, ear: 30 }],
      [280, kid.giggle],
      [330, kid.giggle],
      [430, {}],
    ],
  },
  {
    mood: [
      [0, 'proud'],
      [130, 'awe'],
      [200, 'rage'],
      [280, 'glad'],
    ],
    sounds: [
      [134, 'tock'],
      [200, 'cough'],
      [310, 'giggle'],
    ],
    frames: [
      [0, {}],
      [130, { nod: 8 }],
      [140, { nod: -8, sq: 0.94 }],
      [190, { nod: -8, look: 20 }],
      [204, { nod: 18, sq: 1.1, jaw: 0.8 }],
      [250, { nod: 10 }],
      [306, kid.giggle],
      [356, kid.giggle],
      [430, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
