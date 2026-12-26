import { EASE, mix } from '../render/poses';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid, laughs } from './gestures';
import { Q, line, looks, tale, talks } from './news';

/** It moves, it is fluffy, and she has promised herself not to. */
const G = gestures(EASE);
const pounce = mix(G.sneak, { hips: [-34, 0, 24], armN: [96, 6], foreN: [20], head: [30, 0, -8] });
const grown = duet(
  'Чужий хвіст',
  680,
  {
    way: [
      [210, 0],
      [232, 0.8],
      [330, 0.8],
      [400, 0],
    ],
    mood: [
      [0, 'calm'],
      [70, 'keen'],
      [236, 'glad'],
      [330, 'dread'],
      [500, 'glad'],
    ],
    sounds: [
      [80, 'mew'],
      [222, 'mew'],
      [340, 'ruffle'],
      [520, 'purr'],
    ],
    keys: line(
      680,
      EASE,
      [70, 200, G.sneak],
      [230, 300, pounce],
      [336, 400, G.aloof],
      [440, 480, G.shy],
      [510, 570, G.laugh],
      [600, 630, G.nod],
    ),
    move: laughs(510, 572),
    gaze: looks([60, 330], [420, 650]),
  },
  {
    mood: [
      [0, 'proud'],
      [90, 'calm'],
      [234, 'rage'],
      [360, 'proud'],
      [500, 'glad'],
    ],
    sounds: [
      [60, 'brush'],
      [130, 'brush'],
      [238, 'gasp'],
      [290, 'tsk'],
      [390, 'chitter'],
      [530, 'giggle'],
    ],
    keys: line(
      680,
      EASE,
      [60, 200, mix(EASE, { chest: [4, 0, 30], head: [6, 0, 54], armN: [10, 36], foreN: [80] })],
      [236, 266, Q.jolt],
      [290, 350, Q.aloof],
      [380, 460, tale],
      [516, 574, Q.laugh],
      [604, 634, Q.bow],
    ),
    move(t, out) {
      talks([380, 466])(t, out);
      laughs(516, 576, 1)(t, out);
    },
    gaze: looks([232, 290], [370, 650]),
  },
);
/** The first who touches that beam has won. Neither can say what beam. */
const cub = duet<Whim>(
  'Хто вище?',
  430,
  {
    mood: [
      [0, 'keen'],
      [160, 'proud'],
      [250, 'glad'],
    ],
    sounds: [
      [50, 'mew'],
      [96, 'hop'],
      [190, 'hop'],
      [300, 'giggle'],
    ],
    frames: [
      [0, {}],
      [80, { ...kid.lurk, wag: 20 }],
      [98, { y: 0.5, sq: 1.1, fr: 80, fl: 80 }],
      [120, kid.land],
      [174, kid.lurk],
      [192, { y: 0.62, sq: 1.12, fr: 90, fl: 90 }],
      [216, kid.land],
      [300, kid.giggle],
      [360, kid.giggle],
      [430, {}],
    ],
  },
  {
    mood: [
      [0, 'proud'],
      [110, 'keen'],
      [250, 'glad'],
    ],
    sounds: [
      [60, 'peep'],
      [140, 'hop'],
      [232, 'hop'],
      [310, 'giggle'],
    ],
    frames: [
      [0, {}],
      [60, { nod: 26 }],
      [124, kid.lurk],
      [142, { y: 0.6, sq: 1.1, fr: 80, fl: 80, tail: -40 }],
      [166, kid.land],
      [216, kid.lurk],
      [234, { y: 0.8, pitch: 180, sq: 0.94, fr: 60, fl: 60, tail: -40 }],
      [256, { ...kid.land, pitch: 360 }],
      [310, { ...kid.giggle, pitch: 374 }],
      [364, { ...kid.giggle, pitch: 374 }],
      [430, { pitch: 360 }],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
