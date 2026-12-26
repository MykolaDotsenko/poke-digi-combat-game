import { EASE } from '../render/poses';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { KNEEL, gestures, kid, laughs } from './gestures';
import { Q, alert, glances, line, looks, tale, talks } from './news';

/** Two raps and one. Somebody runs along the trunks all day and raps with her claws; somebody under the ice answers. */
const G = gestures(EASE);
const grown = duet(
  'Два рази й раз',
  680,
  {
    feet: [...KNEEL],
    mood: [
      [0, 'calm'],
      [120, 'keen'],
      [210, 'awe'],
      [350, 'glad'],
    ],
    sounds: [
      [90, 'tap'],
      [280, 'tap'],
      [360, 'answer'],
      [520, 'giggle'],
    ],
    keys: line(
      680,
      EASE,
      [60, 110, G.kneel],
      [140, 250, G.hark],
      [280, 320, G.kneel],
      [350, 420, G.heed],
      [500, 550, G.laugh],
      [590, 630, G.bow],
    ),
    move: laughs(500, 552),
    gaze: looks([340, 650]),
  },
  {
    mood: [
      [0, 'keen'],
      [100, 'awe'],
      [190, 'keen'],
      [300, 'awe'],
      [390, 'glad'],
    ],
    sounds: [
      [100, 'gasp'],
      [190, 'tap'],
      [214, 'tap'],
      [300, 'gasp'],
      [400, 'chitter'],
      [530, 'giggle'],
    ],
    keys: line(
      680,
      EASE,
      [100, 140, alert],
      [180, 236, Q.kneel],
      [270, 330, alert],
      [396, 470, tale],
      [506, 554, Q.laugh],
      [596, 634, Q.nod],
    ),
    move(t, out) {
      glances(104, 150)(t, out);
      talks([394, 476])(t, out);
      laughs(506, 556, 1)(t, out);
    },
    gaze: looks([340, 650]),
  },
);
/** She has come quietly. For her. */
const cub = duet<Whim>(
  'Тихо-тихо',
  430,
  {
    mood: [
      [0, 'keen'],
      [60, 'glad'],
      [270, 'glad'],
    ],
    sounds: [
      [50, 'sniff'],
      [180, 'peep'],
      [290, 'giggle'],
    ],
    frames: [
      [0, {}],
      [50, { nod: 14, tilt: 16 }],
      [160, { nod: 14, tilt: -16 }],
      [182, { look: 10, nod: 10, jaw: 0.5, sq: 1.06 }],
      [290, kid.giggle],
      [350, kid.giggle],
      [430, {}],
    ],
  },
  {
    way: [
      [30, 0],
      [160, 0.9],
      [184, 0.4],
      [320, 0.4],
      [400, 0],
    ],
    mood: [
      [0, 'proud'],
      [186, 'dread'],
      [260, 'glad'],
    ],
    sounds: [
      [60, 'rustle'],
      [100, 'rustle'],
      [140, 'rustle'],
      [186, 'gasp'],
      [300, 'giggle'],
    ],
    frames: [
      [0, {}],
      [40, { ...kid.lurk, wag: 16 }],
      [160, { ...kid.lurk, wag: -16 }],
      [184, { y: 0.4, sq: 1.12, ear: 40, tail: -20 }],
      [200, kid.land],
      [240, { nod: 14, tilt: 12 }],
      [300, kid.giggle],
      [354, kid.giggle],
      [430, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
