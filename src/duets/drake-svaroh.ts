import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { S, hammer, strikes } from './smith';
const E0 = gestures(EASE);

/** One blows, one strikes: neither has ever had such an apprentice, or such a master. */
const HITS = [230, 270, 310, 350];
const blow = mix(E0.kneel, { chest: [-14, 0, 14], head: [6, 0, -4], jaw: [-34], armN: [50, 16], foreN: [60] });
const grown = duet(
  'Міхи з лускою',
  680,
  {
    feet: [0.34, -0.3],
    mood: [
      [0, 'calm'],
      [90, 'awe'],
      [150, 'keen'],
      [400, 'awe'],
      [470, 'glad'],
    ],
    sounds: [
      [60, 'grumble'],
      [170, 'puff'],
      [250, 'puff'],
      [330, 'puff'],
      [480, 'warm'],
      [540, 'coo'],
    ],
    keys: [
      [0, EASE],
      [60, E0.nod],
      [110, E0.kneel],
      [160, blow],
      [360, blow],
      [400, E0.heed],
      [470, E0.heed],
      [520, E0.give],
      [580, E0.give],
      [620, E0.nod],
      [680, EASE],
    ],
    move: (t, out) => bend(out, 2, 7 * span(t, [160, 176, 340, 356]) * Math.sin(t * 0.157)),
    gaze: (t) => span(t, [20, 38, 130, 148]) * 0.8 + span(t, [490, 508, 632, 650]) * 0.8,
    show(k, { t, mouth, mate }) {
      if (mate && t > 170 && t < 356 && t % 80 > 10 && t % 80 < 44 && t % 4 === 0) k.fx.embers((mouth.x + mate.core.x) / 2, 0.8, 2, 0.25);
    },
  },
  {
    mood: [
      [0, 'calm'],
      [110, 'keen'],
      [390, 'proud'],
      [540, 'glad'],
    ],
    sounds: [...HITS.map((t) => [t, 'clank'] as const), [70, 'hum'], [404, 'quench'], [560, 'laugh']],
    keys: [
      [0, S.ease],
      [60, S.offer],
      [100, S.offer],
      [150, hammer],
      [362, hammer],
      [400, S.kneel],
      [450, S.lift],
      [500, S.reach],
      [540, S.reach],
      [580, S.laugh],
      [620, S.nod],
      [680, S.ease],
    ],
    feet: [0.34, -0.3],
    move: strikes(HITS),
    gaze: (t) => span(t, [30, 48, 120, 138]) * 0.8 + span(t, [450, 468, 632, 650]) * 0.8,
    show(k, { t, x, d }) {
      if (HITS.includes(t)) k.fx.sparks(x + d * 0.8, 0.6, 14, 4.4);
      if (t === 404) k.fx.breathe(x + d * 0.8, 0.5, 6, 0);
    },
  },
);

/** One puff too many, and the pot has a beard. */
const cub = duet<Whim>(
  'Дмухни тихенько',
  430,
  {
    mood: [
      [0, 'calm'],
      [90, 'keen'],
      [190, 'dread'],
      [270, 'glad'],
    ],
    sounds: [
      [110, 'peep'],
      [180, 'puff'],
      [290, 'giggle'],
    ],
    frames: [
      [0, {}],
      [90, { nod: 8, x: 0.06 }],
      [150, { nod: 20, sq: 1.08, pitch: 8 }],
      [180, { x: 0.14, nod: -4, jaw: 1, sq: 0.94 }],
      [206, { x: 0.1, jaw: 0.8 }],
      [236, { sq: 0.86, nod: 10, wide: 8 }],
      [290, kid.giggle],
      [370, kid.giggle],
      [430, {}],
    ],
    show(k, { t, mouth, d }) {
      if (t > 178 && t < 204 && t % 3 === 0) k.fx.embers(mouth.x + d * 0.4, mouth.y, 2, 0.2);
    },
  },
  {
    mood: [
      [0, 'keen'],
      [186, 'awe'],
      [240, 'dread'],
      [296, 'glad'],
    ],
    sounds: [
      [50, 'clink'],
      [80, 'clink'],
      [190, 'peep'],
      [300, 'giggle'],
    ],
    frames: [
      [0, {}],
      [36, { wing: 1, sq: 1.04 }],
      [50, { wing: 0, sq: 0.86, nod: -16 }],
      [66, { wing: 1, sq: 1.04 }],
      [80, { wing: 0, sq: 0.86, nod: -16 }],
      [130, { nod: 6, wing: 0.8 }],
      [186, { x: -0.16, sq: 0.8, shut: 1, wing: 1 }],
      [226, { x: -0.16, nod: 18, sq: 1.04 }],
      [300, { ...kid.giggle, x: -0.08 }],
      [376, { ...kid.giggle, x: -0.04 }],
      [430, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
