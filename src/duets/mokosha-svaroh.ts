import { mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid, laughs } from './gestures';
import { S } from './smith';
import { poses as his } from '../cast/mokosha/poses';
const E0 = gestures(his.ease);

/** He has made the smallest thing of his life. She looks through its eye, and sees him. */
const HITS = [80, 104, 128, 152, 176];
/** Bent over something that cannot be seen from here. */
const fine = mix(
  S.peer,
  { head: [-22, 0, -4], chest: [-14, 0, 6], armN: [62, 2], foreN: [92], armF: [64, 0], foreF: [84] },
  { squint: 0.7 },
);
const sew = mix(E0.nod, { armN: [70, -4], foreN: [84], armF: [70, -4], foreF: [80] }, { squint: 0.6 });
const grown = duet(
  'Нитка крізь голку',
  680,
  {
    mood: [
      [0, 'calm'],
      [250, 'keen'],
      [330, 'awe'],
      [440, 'glad'],
    ],
    sounds: [
      [60, 'lull'],
      [260, 'pluck'],
      [350, 'tie'],
      [460, 'laugh'],
    ],
    keys: [
      [0, E0.ease],
      [60, E0.nod],
      [210, E0.nod],
      [250, E0.reach],
      [290, E0.reach],
      [330, sew],
      [410, sew],
      [456, E0.laugh],
      [500, E0.laugh],
      [540, his.bow],
      [590, his.bow],
      [680, E0.ease],
    ],
    move: laughs(454, 494),
    gaze: (t) => span(t, [220, 236, 300, 316]) * 0.8 + span(t, [420, 436, 632, 650]) * 0.8,
    show(k, { t, x, d }) {
      if (t === 350) k.fx.stitch(x + d * 0.6, 1.6, 0.2, 0.8);
    },
  },
  {
    mood: [
      [0, 'keen'],
      [130, 'dread'],
      [220, 'calm'],
      [360, 'awe'],
      [520, 'glad'],
    ],
    sounds: [...HITS.map((t) => [t, 'clink'] as const), [250, 'hum'], [530, 'hum']],
    keys: [
      [0, S.ease],
      [60, fine],
      [200, fine],
      [250, S.offer],
      [300, S.offer],
      [350, S.peer],
      [420, S.peer],
      [470, S.shy],
      [530, S.shy],
      [570, S.nod],
      [600, S.nod],
      [680, S.ease],
    ],
    move(t, out) {
      for (const a of HITS) bend(out, 5, 22 * span(t, [a - 12, a - 3, a - 2, a]));
    },
    gaze: (t) => span(t, [220, 236, 440, 456]) * 0.8 + span(t, [560, 576, 632, 650]) * 0.8,
    show(k, { t, hand }) {
      if (HITS.includes(t)) k.fx.sparks(hand.x, hand.y, 2, 1.6);
    },
  },
);

/** She ties, he nails. Whatever it was, it will never come apart again. */
const cub = duet<Whim>(
  'Прищепка',
  430,
  {
    mood: [
      [0, 'keen'],
      [170, 'awe'],
      [270, 'glad'],
    ],
    sounds: [
      [60, 'tie'],
      [120, 'tie'],
      [290, 'giggle'],
    ],
    frames: [
      [0, {}],
      [40, { x: 0.12, nod: -14, wing: 0.8 }],
      [80, { x: 0.12, nod: -14, wing: 0.2, tilt: 10 }],
      [120, { x: 0.12, nod: -16, wing: 0.9, tilt: -10 }],
      [170, { x: 0, sq: 0.86, wide: 8 }],
      [230, { nod: -12, tilt: 14 }],
      [290, kid.giggle],
      [370, kid.giggle],
      [430, {}],
    ],
    show(k, { t, x, d }) {
      if (t === 60 || t === 120) k.fx.stitch(x + d * 0.5, 0.4, 0.2, 0.9);
    },
  },
  {
    mood: [
      [0, 'calm'],
      [130, 'keen'],
      [210, 'proud'],
      [290, 'glad'],
    ],
    sounds: [
      [160, 'clink'],
      [184, 'clink'],
      [208, 'clank'],
      [300, 'giggle'],
    ],
    frames: [
      [0, {}],
      [60, { nod: -8, tilt: 10 }],
      [146, { x: 0.1, wing: 1, sq: 1.06 }],
      [160, { x: 0.12, wing: 0, sq: 0.86, nod: -16 }],
      [172, { x: 0.1, wing: 1, sq: 1.06 }],
      [184, { x: 0.12, wing: 0, sq: 0.86, nod: -16 }],
      [196, { x: 0.1, wing: 1, sq: 1.08 }],
      [208, { x: 0.12, wing: 0, sq: 0.8, nod: -20 }],
      [240, { nod: 14, wing: 0.5 }],
      [300, kid.giggle],
      [376, kid.giggle],
      [430, {}],
    ],
    show(k, { t, x, d }) {
      if (t === 160 || t === 184 || t === 208) k.fx.sparks(x + d * 0.5, 0.1, 6, 3);
    },
  },
);
export default { grown, cub } satisfies Scenes;
