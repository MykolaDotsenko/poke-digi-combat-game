import { EASE, mix } from '../render/poses';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid, laughs } from './gestures';
import { Q, hush, line, looks, tale, talks } from './news';
import { poses } from '../cast/mokosha/poses';

/** What will be, she never tells. The squirrel asks in eleven ways. */
const M = gestures(poses.ease);
const grown = duet(
  'Ну скажіть! Ну трошки!',
  700,
  {
    mood: [
      [0, 'calm'],
      [130, 'keen'],
      [250, 'calm'],
      [400, 'proud'],
      [560, 'glad'],
    ],
    sounds: [
      [50, 'lull'],
      [260, 'hum'],
      [420, 'pluck'],
      [570, 'laugh'],
    ],
    keys: line(700, M.ease, [60, 130, M.offer], [250, 330, M.aloof], [400, 480, M.reach], [566, 610, M.laugh], [634, 660, poses.bow]),
    move: laughs(566, 612),
    gaze: looks([100, 240], [380, 680]),
    show(k, { t, hand, mate }) {
      if (t > 410 && t < 470 && mate) k.fx.strand('word', hand, { x: mate.mouth.x, y: mate.mouth.y, z: 0.3 }, 0.1, 0.02);
    },
  },
  {
    way: [
      [60, 0],
      [100, 0.4],
      [600, 0.4],
      [650, 0],
    ],
    mood: [
      [0, 'keen'],
      [180, 'glad'],
      [300, 'dread'],
      [420, 'awe'],
      [500, 'dread'],
      [590, 'glad'],
    ],
    sounds: [
      [110, 'chitter'],
      [170, 'whisper'],
      [250, 'chitter'],
      [330, 'tap'],
      [424, 'gasp'],
      [590, 'giggle'],
    ],
    keys: line(
      700,
      EASE,
      [104, 160, tale],
      [172, 230, hush],
      [246, 296, tale],
      [326, 390, Q.sneak],
      [424, 540, mix(Q.deaf, { head: [6, 0, -6], armN: [104, 0], armF: [104, 0] })],
      [590, 630, Q.laugh],
    ),
    move: talks([102, 164], [170, 234], [244, 300]),
    gaze: looks([90, 680]),
  },
);
/** One of them is thread, the other one is a tail full of burrs. */
const cub = duet<Whim>(
  'Не розчесати',
  430,
  {
    way: [
      [50, 0],
      [90, 0.9],
      [230, 0.9],
      [290, 0],
    ],
    mood: [
      [0, 'keen'],
      [140, 'awe'],
      [240, 'dread'],
      [300, 'glad'],
    ],
    sounds: [
      [40, 'peep'],
      [120, 'spin'],
      [180, 'spin'],
      [240, 'peep'],
      [310, 'giggle'],
    ],
    frames: [
      [0, {}],
      [90, { nod: -8 }],
      [120, { roll: 40, nod: -6 }],
      [150, { roll: -40, nod: -6 }],
      [180, { roll: 40, nod: -6 }],
      [214, { nod: 10 }],
      [244, { sq: 0.84, nod: 6 }],
      [310, kid.giggle],
      [360, kid.giggle],
      [430, {}],
    ],
  },
  {
    mood: [
      [0, 'calm'],
      [110, 'glad'],
      [190, 'dread'],
      [280, 'glad'],
    ],
    sounds: [
      [60, 'peep'],
      [130, 'rustle'],
      [196, 'gasp'],
      [230, 'brush'],
      [316, 'giggle'],
    ],
    frames: [
      [0, {}],
      [70, { yaw: 180, tail: 20 }],
      [180, { yaw: 180, tail: 20, look: 30 }],
      [198, { yaw: 180, y: 0.3, tail: 60, ear: 40 }],
      [214, { yaw: 180, sq: 0.8, tail: 70 }],
      [260, { yaw: 360, tail: 30 }],
      [316, { ...kid.giggle, yaw: 360 }],
      [366, { ...kid.giggle, yaw: 360 }],
      [430, { yaw: 360 }],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
