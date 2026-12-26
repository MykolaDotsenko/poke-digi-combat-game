import { EASE, mix } from '../render/poses';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid, laughs } from './gestures';
import { Q, alert, line, looks, tale, talks } from './news';
import { poses } from '../cast/veles/poses';

/** He has a riddle, she has the answer. She has had it since before he opened his mouth. */
const V = gestures(poses.ease);
const grown = duet(
  'Відгадка наперед',
  700,
  {
    mood: [
      [0, 'keen'],
      [110, 'proud'],
      [330, 'awe'],
      [440, 'dread'],
      [570, 'glad'],
    ],
    sounds: [
      [50, 'tap'],
      [120, 'chitter'],
      [230, 'chitter'],
      [440, 'gasp'],
      [480, 'whisper'],
      [580, 'giggle'],
    ],
    keys: line(
      700,
      EASE,
      [44, 90, alert],
      [118, 170, tale],
      [226, 290, tale],
      [330, 400, Q.sneak],
      [440, 540, mix(Q.kneel, { head: [20, 0, -4] })],
      [580, 632, Q.laugh],
    ),
    move(t, out) {
      talks([116, 174], [224, 296])(t, out);
      laughs(580, 634)(t, out);
    },
    gaze: looks([80, 670]),
  },
  {
    mood: [
      [0, 'calm'],
      [130, 'dread'],
      [250, 'weary'],
      [340, 'keen'],
      [450, 'proud'],
      [590, 'glad'],
    ],
    sounds: [
      [90, 'chuckle'],
      [180, 'snort'],
      [320, 'cough'],
      [450, 'chuckle'],
      [600, 'chuckle'],
    ],
    keys: line(
      700,
      V.ease,
      [80, 110, V.offer],
      [126, 160, V.jolt],
      [190, 216, V.offer],
      [236, 290, V.aloof],
      [330, 420, V.peer],
      [450, 540, V.lift],
      [596, 636, V.laugh],
    ),
    move: laughs(596, 638),
    gaze: looks([60, 226], [310, 670]),
  },
);
/** Under every mushroom somebody lives. She has always said so. */
const cub = duet<Whim>(
  'Під грибом хтось є!',
  430,
  {
    way: [
      [50, 0],
      [100, 1],
      [180, 1],
      [206, 0.3],
      [340, 0.3],
      [400, 0],
    ],
    mood: [
      [0, 'keen'],
      [190, 'dread'],
      [280, 'glad'],
    ],
    sounds: [
      [50, 'sniff'],
      [120, 'tap'],
      [190, 'gasp'],
      [240, 'chitter'],
      [310, 'giggle'],
    ],
    frames: [
      [0, {}],
      [100, { nod: 16 }],
      [124, { nod: 20, fr: 60 }],
      [170, { nod: -12, tilt: 14 }],
      [192, { ...kid.fly, y: 0.4, ear: 40 }],
      [210, kid.land],
      [244, { bend: 22, jaw: 0.7 }],
      [310, kid.giggle],
      [360, kid.giggle],
      [430, {}],
    ],
  },
  {
    mood: [
      [0, 'calm'],
      [110, 'awe'],
      [186, 'proud'],
      [290, 'glad'],
    ],
    sounds: [
      [60, 'cough'],
      [186, 'peep'],
      [320, 'giggle'],
    ],
    frames: [
      [0, {}],
      [90, { sq: 0.84, nod: -10 }],
      [170, { sq: 0.8, nod: -14 }],
      [186, { sq: 1.12, nod: 18, jaw: 0.7 }],
      [230, { nod: 8 }],
      [320, kid.giggle],
      [366, kid.giggle],
      [430, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
