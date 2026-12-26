import { EASE } from '../render/poses';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid, laughs } from './gestures';
import { S, tap, taps } from './smith';
import { poses as his } from '../kin/god/poses';
const E0 = gestures(EASE);

/** The axe has been blunt for three hundred years. Both have known it for as long; only one of them says so. */
const HITS = [260, 290, 320, 350];
const grown = duet(
  'Гостра, як колись',
  680,
  {
    mood: [
      [0, 'proud'],
      [110, 'dread'],
      [240, 'keen'],
      [420, 'awe'],
      [500, 'glad'],
    ],
    sounds: [
      [40, 'cough'],
      [120, 'hum'],
      [430, 'far'],
      [520, 'hum'],
    ],
    keys: [
      [0, E0.ease],
      [40, E0.lift],
      [90, E0.lift],
      [120, E0.shy],
      [170, E0.offer],
      [230, E0.offer],
      [270, E0.peer],
      [380, E0.peer],
      [430, his.roar],
      [474, his.roar],
      [520, E0.shy],
      [560, E0.laugh],
      [600, E0.laugh],
      [680, E0.ease],
    ],
    move: laughs(556, 594),
    gaze: (t) => span(t, [20, 38, 112, 124]) * 0.8 + span(t, [180, 198, 400, 416]) * 0.8 + span(t, [540, 556, 632, 650]) * 0.8,
    show(k, { t, x }) {
      if (t === 436) k.fx.shock(x, 2.2, '#ffe27a', 1.6, 0.4);
    },
  },
  {
    mood: [
      [0, 'calm'],
      [90, 'keen'],
      [390, 'proud'],
      [440, 'awe'],
      [540, 'glad'],
    ],
    sounds: [...HITS.map((t) => [t, t % 80 ? 'whet' : 'clink'] as const), [170, 'tock'], [390, 'clink'], [560, 'laugh']],
    keys: [
      [0, S.ease],
      [70, S.aloof],
      [110, S.nod],
      [160, S.reach],
      [200, S.reach],
      [236, tap],
      [370, tap],
      [400, S.reach],
      [430, S.deaf],
      [480, S.deaf],
      [530, S.laugh],
      [590, S.laugh],
      [630, S.nod],
      [680, S.ease],
    ],
    feet: [0.34, -0.3],
    move(t, out) {
      taps(HITS, 26)(t, out);
      laughs(528, 584, 1)(t, out);
    },
    gaze: (t) => span(t, [90, 106, 210, 226]) * 0.8 + span(t, [500, 518, 632, 650]) * 0.8,
    show(k, { t, x, d }) {
      if (HITS.includes(t)) k.fx.sparks(x + d * 0.8, 0.8, 9, 4.4, d);
    },
  },
);

/** A log and a pot. The whole valley knows the answer: both. */
const cub = duet<Whim>(
  'Хто гучніше',
  440,
  {
    mood: [
      [0, 'proud'],
      [130, 'awe'],
      [220, 'strike'],
      [300, 'glad'],
    ],
    sounds: [
      [60, 'tock'],
      [210, 'tock'],
      [250, 'far'],
      [310, 'giggle'],
    ],
    frames: [
      [0, {}],
      [40, { nod: 18, wing: 1 }],
      [60, { nod: -10, jaw: 1, sq: 0.92 }],
      [130, { nod: 14, sq: 1.02 }],
      [200, { nod: 24, wing: 1, sq: 1.1 }],
      [250, { nod: -14, jaw: 1, sq: 0.86, wing: 1 }],
      [310, kid.giggle],
      [380, kid.giggle],
      [440, {}],
    ],
  },
  {
    mood: [
      [0, 'calm'],
      [64, 'awe'],
      [110, 'proud'],
      [256, 'dread'],
      [310, 'glad'],
    ],
    sounds: [
      [120, 'clank'],
      [150, 'clank'],
      [320, 'giggle'],
    ],
    frames: [
      [0, {}],
      [64, { sq: 0.88, wide: 6 }],
      [104, { wing: 1, sq: 1.08 }],
      [120, { wing: 0, sq: 0.84, nod: -20 }],
      [136, { wing: 1, sq: 1.08 }],
      [150, { wing: 0, sq: 0.84, nod: -20 }],
      [200, { nod: 12, wing: 0.4 }],
      [256, { x: -0.14, sq: 0.76, shut: 1, nod: -24 }],
      [320, { ...kid.giggle, x: -0.08 }],
      [386, kid.giggle],
      [440, {}],
    ],
    show(k, { t, x, d }) {
      if (t === 120 || t === 150) k.fx.sparks(x + d * 0.4, 0.1, 8, 3.4);
    },
  },
);
export default { grown, cub } satisfies Scenes;
