import { EASE } from '../render/poses';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { kid, laughs } from './gestures';
import { Q, line, looks, read, tale, talks } from './news';
import { S, tap, taps } from './smith';

/** The lid of her tube squeaks. For her that is a disaster: everybody can hear when she is about to tell something. */
const HITS = [250, 276, 302];
const grown = duet(
  'Кришка не скрипить',
  700,
  {
    way: [
      [130, 0],
      [170, 0.5],
      [230, 0.5],
      [270, 0],
      [390, 0],
      [420, 0.5],
      [560, 0.5],
      [630, 0],
    ],
    mood: [
      [0, 'keen'],
      [70, 'dread'],
      [250, 'awe'],
      [430, 'glad'],
    ],
    sounds: [
      [60, 'tube'],
      [84, 'tsk'],
      [176, 'chitter'],
      [440, 'tube'],
      [480, 'chirr'],
      [580, 'chitter'],
    ],
    keys: line(700, EASE, [56, 110, read], [170, 224, Q.give], [270, 380, Q.sneak], [430, 480, read], [510, 550, Q.lift], [580, 640, tale]),
    move: talks([172, 226], [578, 646]),
    gaze: looks([120, 420], [500, 670]),
  },
  {
    mood: [
      [0, 'calm'],
      [170, 'keen'],
      [330, 'proud'],
      [480, 'glad'],
      [590, 'awe'],
    ],
    sounds: [[60, 'cough'], ...HITS.map((t) => [t, 'clink'] as const), [340, 'hum'], [500, 'laugh']],
    keys: line(
      700,
      S.ease,
      [100, 150, S.peer],
      [180, 214, S.offer],
      [236, 310, tap],
      [350, 440, S.offer],
      [496, 540, S.laugh],
      [586, 640, S.deaf],
    ),
    move(t, out) {
      taps(HITS, 34)(t, out);
      laughs(496, 542)(t, out);
    },
    gaze: looks([90, 230], [330, 670]),
    show(k, { t, x, d }) {
      if (HITS.includes(t)) k.fx.sparks(x + d * 0.8, 0.5, 5, 2.6);
    },
  },
);
/** She has rapped on his pot. Now the pot is thinking about it. */
const cub = duet<Whim>(
  'Хто там? Я там!',
  430,
  {
    way: [
      [40, 0],
      [80, 1.1],
      [150, 1.1],
      [180, 0.4],
      [340, 0.4],
      [400, 0],
    ],
    mood: [
      [0, 'keen'],
      [160, 'dread'],
      [280, 'glad'],
    ],
    sounds: [
      [90, 'tap'],
      [130, 'tap'],
      [166, 'hop'],
      [230, 'chitter'],
      [310, 'giggle'],
    ],
    frames: [
      [0, {}],
      [80, { nod: 10 }],
      [92, { fr: 60, nod: 6 }],
      [112, { fr: 0, nod: 10 }],
      [132, { fr: 60, nod: 6 }],
      [150, { nod: 10, tilt: 14 }],
      [166, { ...kid.fly, y: 0.36 }],
      [184, kid.land],
      [232, { bend: 22, jaw: 0.6 }],
      [310, kid.giggle],
      [360, kid.giggle],
      [430, {}],
    ],
  },
  {
    mood: [
      [0, 'calm'],
      [96, 'awe'],
      [180, 'keen'],
      [280, 'glad'],
    ],
    sounds: [
      [92, 'clink'],
      [132, 'clink'],
      [160, 'clank'],
      [316, 'giggle'],
    ],
    frames: [
      [0, {}],
      [92, { sq: 0.92 }],
      [110, { sq: 0.8, nod: -10 }],
      [146, { sq: 0.8, nod: -10 }],
      [162, { sq: 1.12, nod: 16, wing: 1 }],
      [200, { nod: 10, tilt: 14 }],
      [316, kid.giggle],
      [366, kid.giggle],
      [430, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
