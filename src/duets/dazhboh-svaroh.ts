import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid, laughs } from './gestures';
import { S, hammer, strikes } from './smith';
import { poses as his } from '../cast/dazhboh/poses';
const E0 = gestures(his.ease);

/** The shield is straight again. The one who carries it will not stand straight for a moment. */
const HITS = [270, 306, 342];
const grown = duet(
  'Щит рівний, син ні',
  690,
  {
    mood: [
      [0, 'glad'],
      [90, 'dread'],
      [200, 'keen'],
      [400, 'awe'],
      [460, 'glad'],
    ],
    sounds: [
      [16, 'hail'],
      [110, 'cough'],
      [410, 'glint'],
      [480, 'laugh'],
    ],
    keys: [
      [0, E0.ease],
      [30, his.roar],
      [70, his.roar],
      [110, E0.shy],
      [160, E0.offer],
      [210, E0.offer],
      [250, E0.peer],
      [370, E0.peer],
      [410, E0.lift],
      [450, E0.lift],
      [490, E0.laugh],
      [540, E0.laugh],
      [580, E0.hug],
      [620, E0.hug],
      [690, E0.ease],
    ],
    way: [
      [540, 0],
      [580, 0.5],
      [620, 0.5],
      [680, 0],
    ],
    move: laughs(488, 534),
    gaze: (t) => span(t, [16, 34, 96, 110]) * 0.8 + span(t, [170, 188, 640, 658]) * 0.8,
  },
  {
    mood: [
      [0, 'calm'],
      [80, 'weary'],
      [230, 'keen'],
      [390, 'proud'],
      [570, 'awe'],
      [620, 'glad'],
    ],
    sounds: [...HITS.map((t) => [t, 'clank'] as const), [90, 'hum'], [600, 'laugh']],
    keys: [
      [0, S.ease],
      [70, S.aloof],
      [120, S.nod],
      [170, S.reach],
      [210, S.reach],
      [240, hammer],
      [350, hammer],
      [390, S.reach],
      [440, S.nod],
      [500, S.aloof],
      [560, S.aloof],
      [582, S.jolt],
      [620, S.lift],
      [690, S.ease],
    ],
    feet: [0.34, -0.3],
    move: strikes(HITS),
    gaze: (t) => span(t, [110, 126, 216, 232]) * 0.8 + span(t, [380, 396, 470, 486]) * 0.8 + span(t, [580, 596, 640, 658]) * 0.8,
    show(k, { t, x, d }) {
      if (HITS.includes(t)) k.fx.sparks(x + d * 0.8, 0.7, 12, 4.4);
      if (t === 408) k.fx.spark8(x + d * 1.3, 1.6, 0.5, 0.4);
    },
  },
);

/** A coal and a sunbeam argue who is warmer, and in the meantime everybody is warm. */
const cub = duet<Whim>(
  'Гріємо по черзі',
  430,
  {
    mood: [
      [0, 'glad'],
      [140, 'keen'],
      [250, 'glad'],
    ],
    sounds: [
      [40, 'peep'],
      [160, 'tock'],
      [290, 'giggle'],
    ],
    frames: [
      [0, {}],
      [40, { wing: 1, sq: 1.08, nod: 16, jaw: 0.6 }],
      [90, { wing: 0.6, nod: 8 }],
      [160, { x: 0.12, wing: 1, sq: 1.1, nod: 14 }],
      [220, { x: 0.2, yaw: 20, sq: 0.94 }],
      [290, { ...kid.giggle, x: 0.18 }],
      [370, { ...kid.giggle, x: 0.1 }],
      [430, {}],
    ],
  },
  {
    mood: [
      [0, 'calm'],
      [60, 'keen'],
      [110, 'proud'],
      [240, 'glad'],
    ],
    sounds: [
      [110, 'clink'],
      [200, 'bellows'],
      [300, 'giggle'],
    ],
    frames: [
      [0, {}],
      [60, { nod: -10, tilt: 12 }],
      [110, { sq: 0.86, nod: -16, wing: 0 }],
      [150, { sq: 1.08, nod: 10, wing: 0.6 }],
      [200, { x: 0.1, sq: 1.12, nod: 4, wing: 0.8 }],
      [240, { x: 0.18, sq: 0.94 }],
      [300, { ...kid.giggle, x: 0.16 }],
      [376, { ...kid.giggle, x: 0.08 }],
      [430, {}],
    ],
    show(k, { t, x }) {
      if (t > 180 && t < 280 && t % 9 === 0) k.fx.embers(x, 0.8, 2, 0.3);
    },
  },
);
export default { grown, cub } satisfies Scenes;
