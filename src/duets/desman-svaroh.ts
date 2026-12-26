import { EASE } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid, laughs } from './gestures';
import { S, tap, taps } from './smith';
const E0 = gestures(EASE);

/** He knocks, she answers; by the third time it is a song. */
const HIS = [90, 120, 210, 240, 330, 350, 370, 460],
  HERS = [150, 180, 270, 300, 400, 420, 440, 460];
const grown = duet(
  'У такт',
  680,
  {
    feet: [0.34, -0.3],
    mood: [
      [0, 'keen'],
      [150, 'glad'],
      [320, 'awe'],
      [470, 'glad'],
    ],
    sounds: [...HERS.map((t) => [t, 'tap'] as const), [500, 'giggle']],
    keys: [
      [0, EASE],
      [60, E0.hark],
      [130, E0.kneel],
      [320, E0.kneel],
      [380, E0.hark],
      [460, E0.kneel],
      [510, E0.laugh],
      [580, E0.laugh],
      [680, EASE],
    ],
    move(t, out) {
      for (const a of HERS) bend(out, 5, -20 * span(t, [a - 8, a - 1, a, a + 6]));
      laughs(508, 574)(t, out);
    },
    gaze: (t) => span(t, [500, 518, 632, 650]) * 0.8,
    show(k, { t, x, d }) {
      if (HERS.includes(t)) k.fx.shock(x + d * 0.5, 0.05, '#ff9fd2', 0.7, 0.4, true);
    },
  },
  {
    feet: [0.34, -0.3],
    mood: [
      [0, 'calm'],
      [150, 'awe'],
      [250, 'keen'],
      [470, 'proud'],
      [560, 'glad'],
    ],
    sounds: [...HIS.map((t, i) => [t, i % 3 ? 'clink' : 'clank'] as const), [540, 'laugh']],
    keys: [
      [0, S.ease],
      [60, tap],
      [140, tap],
      [160, S.heed],
      [190, tap],
      [470, tap],
      [510, S.lift],
      [540, S.laugh],
      [590, S.nod],
      [680, S.ease],
    ],
    move: taps(HIS, 34),
    gaze: (t) => span(t, [150, 164, 186, 200]) * 0.8 + span(t, [490, 508, 632, 650]) * 0.8,
    show(k, { t, x, d }) {
      if (HIS.includes(t)) k.fx.sparks(x + d * 0.75, 0.5, t === 460 ? 24 : 7, 3.6);
      if (t === 460) k.fx.spark8(x + d * 0.75, 0.6, 0.8, 0.4);
    },
  },
);

/** There is somebody in the pot. No: there is an echo in the pot. */
const cub = duet<Whim>(
  'Хто в казанку?',
  430,
  {
    mood: [
      [0, 'keen'],
      [110, 'awe'],
      [200, 'keen'],
      [300, 'glad'],
    ],
    sounds: [
      [86, 'tap'],
      [100, 'tap'],
      [210, 'tap'],
      [310, 'giggle'],
    ],
    frames: [
      [0, {}],
      [70, { x: 0.2, nod: 10 }],
      [86, { x: 0.26, nod: -4, fr: 40 }],
      [100, { x: 0.26, nod: -4, fl: 40 }],
      [150, { x: 0.22, tilt: 22, nod: 4 }],
      [210, { x: 0.28, fr: 44, nod: 0 }],
      [260, { x: 0.1, sq: 0.8, wide: 8 }],
      [310, { ...kid.giggle, x: 0.06 }],
      [380, kid.giggle],
      [430, {}],
    ],
  },
  {
    mood: [
      [0, 'calm'],
      [88, 'awe'],
      [250, 'proud'],
      [310, 'glad'],
    ],
    sounds: [
      [90, 'clink'],
      [104, 'clink'],
      [250, 'clank'],
      [320, 'giggle'],
    ],
    frames: [
      [0, {}],
      [88, { sq: 0.9, shut: 0.7 }],
      [104, { sq: 0.88, shut: 0.9 }],
      [150, { nod: -20, shut: 1 }],
      [214, { nod: -22, shut: 1, sq: 0.86 }],
      [250, { y: 0.1, sq: 1.12, nod: 18, jaw: 1, wing: 1 }],
      [320, kid.giggle],
      [384, kid.giggle],
      [430, {}],
    ],
    show(k, { t, x }) {
      if (t === 250) k.fx.shock(x, 0.9, '#ffb45a', 0.9, 0.3);
    },
  },
);
export default { grown, cub } satisfies Scenes;
