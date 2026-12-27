import { B, hive, sip } from './honey';
import { EASE, mix } from '../render/poses';
import { span } from '../render/units';
import type { Habit, Whim } from '../render/habit';
import { duet } from './score';
import { KNEEL, kid } from './gestures';
import { W, rings, sing, they } from './grey';
import { Q, line, looks, read, tale, talks } from './news';

const breath = mix(W.kneel, { chest: [-18, 0, 12], head: [-2, 0, -6] }),
  howl = mix(
    W.kneel,
    { hips: [-22, 0, 30], spine: [0], chest: [8, 0, 12], head: [48, 0, -8], jaw: [-28], armN: [20, 24], foreN: [60] },
    { squint: 0.9 },
  );
/** The first howl of one's life is never good. That is not what it is for: somebody has to answer it. */
export const wolf = duet<Habit, Whim>(
  'Перше виття',
  680,
  {
    feet: [...KNEEL],
    mood: [
      [0, 'calm'],
      [100, 'proud'],
      [250, 'keen'],
      [350, 'awe'],
      [430, 'weary'],
      [520, 'glad'],
    ],
    sounds: [
      [60, 'huff'],
      [126, 'howling'],
      [440, 'answer'],
      [560, 'huff'],
    ],
    keys: [
      [0, EASE],
      [54, W.kneel],
      [100, breath],
      [126, howl],
      [200, howl],
      [240, W.heed],
      [410, W.heed],
      [440, mix(W.heed, { head: [24, 0, 26] })],
      [500, mix(W.heed, { head: [24, 0, 26] })],
      [540, W.kneel],
      [610, W.kneel],
      [680, EASE],
    ],
    move: sing(126, 204),
    touch: [{ limb: 'armN', to: 'mate', on: 'mouth', at: () => [0.06, 0.3, 0.02], when: [534, 556, 590, 612] }],
    gaze: (t) => span(t, [30, 48, 90, 106]) * 0.8 + span(t, [220, 238, 420, 434]) * 0.8 + span(t, [510, 528, 636, 654]) * 0.8,
    show(k, s) {
      rings(k, s, 130, 196);
      they(k, s, 430, 610, 4);
    },
  },
  {
    way: [
      [80, 0],
      [130, 0.8],
      [580, 0.8],
      [650, 0],
    ],
    mood: [
      [0, 'keen'],
      [126, 'awe'],
      [250, 'keen'],
      [320, 'proud'],
      [440, 'awe'],
      [540, 'glad'],
    ],
    sounds: [
      [40, 'hop'],
      [262, 'peep'],
      [330, 'peep'],
      [460, 'hop'],
      [580, 'giggle'],
    ],
    frames: [
      [0, {}],
      [40, { nod: 14 }],
      [126, { nod: 18, sq: 1.04 }],
      [210, { nod: 18, tilt: 10 }],
      [250, { sq: 0.86, bend: -8 }],
      [262, { bend: 18, nod: 26, jaw: 0.5, sq: 1.06 }],
      [280, { sq: 0.88, nod: -6 }],
      [312, { sq: 0.8, bend: -12, nod: -10 }],
      [330, { bend: 24, nod: 38, jaw: 0.9, sq: 1.12, shut: 1, wing: 0.7 }],
      [396, { bend: 24, nod: 38, jaw: 0.9, sq: 1.12, shut: 1, wing: 0.7 }],
      [424, { sq: 0.9, nod: 4 }],
      [450, { sq: 1.08, nod: 16, wing: 0.6 }],
      [530, { sq: 1.02, nod: 12 }],
      [584, kid.giggle],
      [624, kid.giggle],
      [680, {}],
    ],
    show(k, { t, mouth: m, d, size }) {
      if (t > 330 && t < 390 && t % 14 === 0) k.fx.howl(m.x, m.y, d, 1, 0.7 * size);
    },
  },
);
/** News for somebody small: it has to be short, true, and brought from the very top. This one is about the small one itself. */
export const squirrel = duet<Habit, Whim>(
  'Новина про тебе',
  640,
  {
    feet: [...KNEEL],
    mood: [
      [0, 'glad'],
      [90, 'keen'],
      [220, 'glad'],
      [400, 'proud'],
      [500, 'glad'],
    ],
    sounds: [
      [40, 'chitter'],
      [110, 'tube'],
      [150, 'rustle'],
      [230, 'whisper'],
      [300, 'whisper'],
      [520, 'giggle'],
    ],
    keys: line(
      640,
      EASE,
      [40, 80, tale],
      [110, 190, read],
      [226, 370, mix(Q.heed, { armN: [84, -14], foreN: [126] })],
      [410, 460, Q.lift],
      [510, 566, Q.laugh],
    ),
    move: talks([38, 86], [224, 374]),
    gaze: looks([20, 104], [206, 610]),
  },
  {
    way: [
      [180, 0],
      [230, 0.6],
      [550, 0.6],
      [610, 0],
    ],
    mood: [
      [0, 'keen'],
      [230, 'keen'],
      [380, 'awe'],
      [440, 'proud'],
      [510, 'glad'],
    ],
    sounds: [
      [60, 'peep'],
      [390, 'hop'],
      [450, 'peep'],
      [530, 'giggle'],
    ],
    frames: [
      [0, {}],
      [60, { nod: 16 }],
      [180, { nod: 14, tilt: 10 }],
      [240, { nod: 12, tilt: 16 }],
      [370, { nod: 12, tilt: 16 }],
      [392, { y: 0.24, sq: 1.12, ear: 40, wing: 0.7 }],
      [410, { sq: 0.84 }],
      [450, { sq: 1.1, nod: 18 }],
      [490, { sq: 1.1, nod: 18 }],
      [530, kid.giggle],
      [576, kid.giggle],
      [640, {}],
    ],
  },
);

/** The first spoon is always for the smallest one. It is not a rule, it is only that nobody has ever seen it otherwise. */
export const bear = duet<Habit, Whim>(
  'Ложка для малого',
  660,
  {
    feet: [...KNEEL],
    mood: [
      [0, 'calm'],
      [60, 'keen'],
      [200, 'glad'],
      [420, 'proud'],
      [520, 'glad'],
    ],
    sounds: [
      [50, 'knockknock'],
      [90, 'hum'],
      [180, 'pop'],
      [430, 'grumble'],
      [540, 'slurp'],
    ],
    keys: line(
      660,
      EASE,
      [46, 110, hive],
      [180, 400, mix(B.kneel, { head: [-6, 0, -4], armN: [88, 2], foreN: [16], handN: [14] })],
      [430, 480, B.heed],
      [530, 590, sip],
    ),
    gaze: looks([150, 520]),
    show(k, { t, hand: h }) {
      if (t > 186 && t < 390 && t % 24 === 0) k.fx.spill(h.x, h.y, 1, 0.2);
    },
  },
  {
    way: [
      [190, 0],
      [240, 0.75],
      [520, 0.75],
      [600, 0],
    ],
    mood: [
      [0, 'keen'],
      [190, 'awe'],
      [300, 'glad'],
    ],
    sounds: [
      [70, 'peep'],
      [200, 'sniff'],
      [300, 'hop'],
      [330, 'peep'],
      [540, 'giggle'],
    ],
    frames: [
      [0, {}],
      [70, { nod: 14, ear: 20 }],
      [170, { nod: 14, ear: 20 }],
      [240, { nod: 18, bend: 8 }],
      [290, { nod: 22, bend: 8, jaw: 0.6, shut: 0.7 }],
      [310, { y: 0.18, ear: 40, sq: 1.08 }],
      [326, { sq: 0.86 }],
      [360, { nod: 22, bend: 8, jaw: 0.6, shut: 1 }],
      [480, { nod: 20, bend: 8, jaw: 0.4, shut: 1 }],
      [540, kid.giggle],
      [600, kid.giggle],
      [660, {}],
    ],
  },
);
