import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid, laughs } from './gestures';
import { S, hammer, strikes } from './smith';
import { poses as his } from '../cast/veles/poses';
const E0 = gestures(his.ease);

/** A riddle: it has no weight, and no hammer has ever dented it. He tries anyway. */
const HITS = [206, 238, 270];
const grown = duet(
  'Чого не викуєш',
  690,
  {
    mood: [
      [0, 'calm'],
      [90, 'keen'],
      [300, 'dread'],
      [430, 'awe'],
      [500, 'glad'],
    ],
    sounds: [...HITS.map((t) => [t, 'clank'] as const), [100, 'tock'], [440, 'hum'], [520, 'laugh']],
    keys: [
      [0, S.ease],
      [70, S.lift],
      [130, S.peer],
      [180, hammer],
      [280, hammer],
      [310, S.kneel],
      [350, S.heed],
      [430, S.heed],
      [470, S.lift],
      [510, S.laugh],
      [560, S.laugh],
      [610, S.nod],
      [690, S.ease],
    ],
    feet: [0.34, -0.3],
    move: (t, out) => {
      strikes(HITS)(t, out);
      laughs(508, 554)(t, out);
    },
    gaze: (t) => span(t, [20, 38, 140, 156]) * 0.8 + span(t, [340, 356, 642, 660]) * 0.8,
    show(k, { t, x, d }) {
      if (HITS.includes(t)) k.fx.sparks(x + d * 0.8, 0.3, 9, 4);
    },
  },
  {
    mood: [
      [0, 'keen'],
      [180, 'glad'],
      [360, 'proud'],
      [520, 'glad'],
    ],
    sounds: [
      [50, 'chuckle'],
      [220, 'chuckle'],
      [380, 'hum'],
      [540, 'chuckle'],
    ],
    keys: [
      [0, E0.ease],
      [50, E0.offer],
      [110, E0.offer],
      [170, E0.aloof],
      [270, E0.aloof],
      [330, E0.peer],
      [380, E0.lift],
      [440, E0.lift],
      [530, E0.laugh],
      [576, E0.laugh],
      [610, E0.bow],
      [640, E0.bow],
      [690, E0.ease],
    ],
    move: laughs(528, 570, 1),
    gaze: (t) => span(t, [20, 38, 150, 166]) * 0.8 + span(t, [300, 318, 642, 660]) * 0.8,
    show(k, { t, x, d }) {
      if (t > 60 && t < 440 && t % 22 === 0) k.fx.fleck({ x: x + d * (0.8 + 0.2 * Math.sin(t)), y: 1.3, z: 0.4 }, 1, '#b6ee5c', 1);
    },
  },
);

/** The mushroom would not stand straight. Now it does, and it is surprised. */
const cub = duet<Whim>(
  'Цвях для гриба',
  430,
  {
    mood: [
      [0, 'keen'],
      [170, 'proud'],
      [240, 'awe'],
      [300, 'glad'],
    ],
    sounds: [
      [110, 'clink'],
      [140, 'clink'],
      [310, 'giggle'],
    ],
    frames: [
      [0, {}],
      [60, { x: 0.14, nod: 16, tilt: 10 }],
      [96, { x: 0.2, wing: 1, sq: 1.12 }],
      [110, { x: 0.22, wing: 0, sq: 1, nod: 6 }],
      [126, { x: 0.2, wing: 1, sq: 1.12 }],
      [140, { x: 0.22, wing: 0, sq: 1, nod: 6 }],
      [190, { x: 0.06, nod: 12, wing: 0.4 }],
      [246, { sq: 0.86, wide: 8 }],
      [310, kid.giggle],
      [380, kid.giggle],
      [430, {}],
    ],
  },
  {
    mood: [
      [0, 'calm'],
      [112, 'awe'],
      [220, 'keen'],
      [300, 'glad'],
    ],
    sounds: [
      [116, 'tock'],
      [146, 'tock'],
      [230, 'peep'],
      [320, 'giggle'],
    ],
    frames: [
      [0, { tilt: 8 }],
      [90, { nod: -8, tilt: 14 }],
      [112, { sq: 0.86, shut: 1, tilt: 4 }],
      [126, { sq: 0.94, shut: 0.6, tilt: 4 }],
      [142, { sq: 0.82, shut: 1 }],
      [190, { sq: 0.9, nod: 4 }],
      [230, { y: 0.1, sq: 1.12, nod: 16, wing: 1, jaw: 0.6 }],
      [320, kid.giggle],
      [386, kid.giggle],
      [430, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
