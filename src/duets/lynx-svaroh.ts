import { EASE, mix } from '../render/poses';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid, laughs } from './gestures';
import { S, tap, taps } from './smith';
const E0 = gestures(EASE);

/** Four paws, four shoes. She has been told to stand still, which is a word she does not know. */
const HITS = [250, 290, 330];
const paw = mix(E0.peer, { armN: [84, 10], foreN: [20], handN: [-20] });
const grown = duet(
  'Підкова на пробу',
  660,
  {
    way: [
      [40, 0],
      [80, 0.4],
      [430, 0.4],
      [470, -0.3],
      [600, 0],
    ],
    mood: [
      [0, 'keen'],
      [120, 'awe'],
      [240, 'pain'],
      [360, 'awe'],
      [450, 'glad'],
    ],
    sounds: [
      [60, 'mew'],
      [252, 'mew'],
      [332, 'mew'],
      [440, 'static'],
      [520, 'purr'],
    ],
    keys: [
      [0, EASE],
      [80, E0.peer],
      [130, E0.shy],
      [190, paw],
      [240, paw],
      [252, mix(paw, { head: [-14, 0, 40] }, { squint: 1 })],
      [344, mix(paw, { head: [-14, 0, 40] }, { squint: 1 })],
      [390, mix(paw, { head: [-20, 0, 0] })],
      [430, E0.lift],
      [470, E0.laugh],
      [540, E0.laugh],
      [600, E0.nod],
      [660, EASE],
    ],
    move: laughs(466, 534),
    gaze: (t) => span(t, [20, 38, 232, 246]) * 0.8 + span(t, [420, 438, 612, 630]) * 0.8,
  },
  {
    mood: [
      [0, 'calm'],
      [100, 'keen'],
      [390, 'proud'],
      [480, 'awe'],
      [540, 'glad'],
    ],
    sounds: [...HITS.map((t) => [t, 'clink'] as const), [120, 'hum'], [400, 'clank'], [550, 'laugh']],
    keys: [
      [0, S.ease],
      [90, S.offer],
      [150, S.offer],
      [210, tap],
      [340, tap],
      [390, S.kneel],
      [440, S.nod],
      [480, S.jolt],
      [520, S.lift],
      [590, S.nod],
      [660, S.ease],
    ],
    feet: [0.34, -0.3],
    move: taps(HITS, 40),
    gaze: (t) => span(t, [30, 48, 180, 196]) * 0.8 + span(t, [430, 448, 612, 630]) * 0.8,
    show(k, { t, x, d }) {
      if (HITS.includes(t)) k.fx.sparks(x + d * 0.75, 0.9, 8, 3.4, d);
      if (t > 440 && t < 470 && t % 6 === 0) k.fx.sparks(x + d * 1.6, 0.1, 5, 3);
    },
  },
);

/** The little smith chases a paw. The paw thinks it is a game, and it is right. */
const cub = duet<Whim>(
  'Стій, четверта лапа!',
  440,
  {
    mood: [
      [0, 'keen'],
      [80, 'glad'],
      [250, 'awe'],
      [300, 'glad'],
    ],
    sounds: [
      [70, 'mew'],
      [170, 'mew'],
      [310, 'giggle'],
    ],
    frames: [
      [0, {}],
      [50, { fr: 40, nod: 6 }],
      [76, { x: -0.2, y: 0.12, fr: -10, sq: 1.06, jaw: 0.5 }],
      [96, { x: -0.24, sq: 0.86 }],
      [140, { x: -0.1, fl: 40, nod: 8 }],
      [170, { x: -0.3, y: 0.14, sq: 1.06, jaw: 0.5 }],
      [190, { x: -0.3, sq: 0.84 }],
      [250, { x: -0.1, nod: 14, sq: 1.04 }],
      [310, { ...kid.giggle, x: -0.1 }],
      [380, { ...kid.giggle, x: -0.05 }],
      [440, {}],
    ],
  },
  {
    mood: [
      [0, 'keen'],
      [80, 'awe'],
      [130, 'keen'],
      [250, 'dread'],
      [310, 'glad'],
    ],
    sounds: [
      [74, 'clink'],
      [168, 'clink'],
      [250, 'clank'],
      [320, 'giggle'],
    ],
    frames: [
      [0, {}],
      [56, { x: 0.12, wing: 1, sq: 1.06 }],
      [74, { x: 0.18, wing: 0, sq: 0.82, nod: -20 }],
      [110, { x: 0.12, nod: 10, tilt: 12 }],
      [150, { x: 0.2, wing: 1, sq: 1.06 }],
      [168, { x: 0.26, wing: 0, sq: 0.82, nod: -20 }],
      [210, { x: 0.2, wing: 1, sq: 1.08, nod: -14 }],
      [250, { x: 0.16, wing: 0, sq: 0.74, nod: -30, shut: 1 }],
      [286, { ...kid.sit, x: 0.1, nod: 8 }],
      [320, { ...kid.giggle, x: 0.1 }],
      [390, { ...kid.giggle, x: 0.04 }],
      [440, {}],
    ],
    show(k, { t, x, d }) {
      if (t === 74 || t === 168) k.fx.sparks(x + d * 0.5, 0.1, 5, 3);
      if (t === 250) k.fx.sparks(x + d * 0.2, 0.1, 14, 4);
    },
  },
);
export default { grown, cub } satisfies Scenes;
