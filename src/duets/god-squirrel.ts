import { EASE, mix } from '../render/poses';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid, laughs } from './gestures';
import { Q, alert, glances, hush, line, looks, talks } from './news';

/** She whispers him a secret. He repeats it, to be sure he has understood. */
const G = gestures(EASE);
const grown = duet(
  'Скажу по секрету',
  700,
  {
    mood: [
      [0, 'proud'],
      [120, 'keen'],
      [270, 'awe'],
      [330, 'proud'],
      [430, 'dread'],
      [560, 'glad'],
    ],
    sounds: [
      [60, 'cough'],
      [330, 'rumble'],
      [340, 'far'],
      [450, 'cough'],
      [580, 'hum'],
    ],
    keys: line(
      700,
      EASE,
      [110, 260, mix(G.peer, { hips: [-26, 0, 24], head: [14, 0, 8] })],
      [276, 306, G.lift],
      [330, 390, G.laugh],
      [430, 500, G.shy],
      [560, 610, G.nod],
    ),
    move: laughs(330, 392),
    gaze: looks([90, 320], [500, 670]),
    show(k, { t }) {
      if (t !== 340) return;
      k.bolt = Math.max(k.bolt, 0.5);
      k.shake = Math.max(k.shake, 0.16);
    },
  },
  {
    way: [
      [70, 0],
      [110, 0.6],
      [330, 0.6],
      [360, 0],
      [600, 0],
    ],
    mood: [
      [0, 'keen'],
      [130, 'glad'],
      [330, 'dread'],
      [470, 'weary'],
      [570, 'glad'],
    ],
    sounds: [
      [40, 'gasp'],
      [130, 'whisper'],
      [190, 'whisper'],
      [336, 'gasp'],
      [430, 'tsk'],
      [590, 'giggle'],
    ],
    keys: line(
      700,
      EASE,
      [40, 90, alert],
      [126, 270, hush],
      [334, 396, Q.deaf],
      [430, 490, mix(Q.nod, { head: [-20, 0, 20] })],
      [570, 630, Q.laugh],
    ),
    move(t, out) {
      glances(44, 96)(t, out);
      talks([126, 272])(t, out);
      laughs(570, 632)(t, out);
    },
    gaze: looks([110, 320], [540, 670]),
  },
);
/** He is made of the very thing she runs on. */
const cub = duet<Whim>(
  'Він же з дерева!',
  430,
  {
    mood: [
      [0, 'proud'],
      [120, 'awe'],
      [200, 'dread'],
      [290, 'glad'],
    ],
    sounds: [
      [40, 'cough'],
      [130, 'tock'],
      [210, 'peep'],
      [310, 'giggle'],
    ],
    frames: [
      [0, {}],
      [40, { nod: 16, sq: 1.06 }],
      [110, { nod: 16, sq: 1.06 }],
      [140, { roll: 8, nod: 4 }],
      [180, { roll: -8, nod: 4 }],
      [210, { sq: 1.1, wing: 1 }],
      [250, { nod: 10 }],
      [310, kid.giggle],
      [360, kid.giggle],
      [430, {}],
    ],
  },
  {
    way: [
      [60, 0],
      [110, 1.2],
      [220, 1.2],
      [250, 0.4],
      [340, 0.4],
      [400, 0],
    ],
    mood: [
      [0, 'keen'],
      [120, 'glad'],
      [240, 'awe'],
      [290, 'glad'],
    ],
    sounds: [
      [50, 'sniff'],
      [120, 'tap'],
      [160, 'tap'],
      [236, 'hop'],
      [270, 'chitter'],
      [314, 'giggle'],
    ],
    frames: [
      [0, {}],
      [50, { nod: -10 }],
      [100, { nod: -10 }],
      [126, { pitch: 50, fr: 70, fl: 20, br: -20 }],
      [150, { pitch: 50, fr: 20, fl: 70, bl: -20 }],
      [174, { pitch: 50, fr: 70, fl: 20, br: -20 }],
      [210, { pitch: 50, nod: 10 }],
      [236, { ...kid.fly, y: 0.3 }],
      [252, kid.land],
      [274, { bend: 22, jaw: 0.7 }],
      [314, kid.giggle],
      [364, kid.giggle],
      [430, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
