import { EASE } from '../render/poses';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { Q, alert, line, looks, tale, talks } from './news';
import { poses } from '../kin/crane/poses';

/** She has waited all winter for one word from him. She gets exactly one. */
const C = gestures(poses.ease);
const grown = duet(
  'Одне слово',
  700,
  {
    mood: [
      [0, 'calm'],
      [230, 'weary'],
      [400, 'proud'],
      [560, 'glad'],
    ],
    sounds: [
      [60, 'preen'],
      [250, 'ruffle'],
      [430, 'peck'],
      [590, 'ruffle'],
    ],
    keys: line(700, C.ease, [56, 120, C.aloof], [240, 300, C.deaf], [380, 410, C.lift], [430, 470, C.nod], [570, 630, C.bow]),
    gaze: looks([360, 660]),
  },
  {
    way: [
      [100, 0],
      [150, 0.5],
      [320, 0.5],
      [350, 0.7],
      [470, 0.7],
      [640, 0],
    ],
    mood: [
      [0, 'keen'],
      [150, 'glad'],
      [320, 'dread'],
      [436, 'awe'],
      [500, 'glad'],
    ],
    sounds: [
      [40, 'gasp'],
      [164, 'chitter'],
      [212, 'chitter'],
      [330, 'tap'],
      [440, 'gasp'],
      [500, 'chitter'],
    ],
    keys: line(700, EASE, [40, 80, alert], [160, 270, tale], [330, 420, Q.sneak], [440, 470, Q.jolt], [500, 560, tale], [600, 640, Q.bow]),
    move: talks([158, 276], [498, 566]),
    gaze: looks([30, 480], [570, 670]),
  },
);
/** He is watching a bird. She has not noticed that one can watch anything for so long. */
const cub = duet<Whim>(
  'Що ти там бачиш?',
  430,
  {
    mood: [
      [0, 'calm'],
      [200, 'keen'],
      [280, 'glad'],
    ],
    sounds: [
      [60, 'peep'],
      [290, 'giggle'],
    ],
    frames: [
      [0, {}],
      [50, { nod: 24, tilt: 8 }],
      [230, { nod: 24, tilt: 8 }],
      [260, { nod: 6, look: 10 }],
      [296, kid.giggle],
      [350, kid.giggle],
      [430, {}],
    ],
  },
  {
    way: [
      [60, 0],
      [90, 0.5],
      [330, 0.5],
      [400, 0],
    ],
    mood: [
      [0, 'keen'],
      [150, 'awe'],
      [270, 'glad'],
    ],
    sounds: [
      [40, 'peep'],
      [100, 'hop'],
      [140, 'chitter'],
      [186, 'hop'],
      [300, 'giggle'],
    ],
    frames: [
      [0, {}],
      [74, { ...kid.fly, y: 0.3 }],
      [92, kid.land],
      [120, { nod: 26, tilt: -12 }],
      [140, { nod: 20, jaw: 0.6 }],
      [170, { sq: 0.8 }],
      [184, { y: 0.34, nod: 26, ear: 30 }],
      [200, { sq: 0.8 }],
      [240, { nod: 26, tilt: 10 }],
      [304, kid.giggle],
      [350, kid.giggle],
      [430, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
