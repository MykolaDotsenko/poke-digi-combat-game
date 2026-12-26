import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Habit, Whim } from '../render/habit';
import { duet } from './score';
import { KNEEL, gestures, kid } from './gestures';
import { poses } from '../cast/veles/poses';
import { poses as day } from '../cast/dazhboh/poses';
import { poses as yarn } from '../cast/mokosha/poses';
import { S, tap, taps } from './smith';

/** What the gods are like with somebody small. The beasts have theirs in elders.ts. */
const G = gestures(EASE);
const boom = mix(G.kneel, { chest: [6, 0, 12], head: [20, 0, -4], armN: [40, 30], foreN: [50], armF: [30, 30], foreF: [50], jaw: [-18] });
/** He teaches how to thunder. The pupil is better at it than he would like. */
export const god = duet<Habit, Whim>(
  'Урок грому',
  640,
  {
    feet: [...KNEEL],
    mood: [
      [0, 'calm'],
      [70, 'proud'],
      [200, 'keen'],
      [330, 'dread'],
      [400, 'awe'],
      [470, 'glad'],
    ],
    sounds: [
      [74, 'cough'],
      [120, 'far'],
      [396, 'hum'],
      [500, 'hum'],
    ],
    keys: [
      [0, EASE],
      [50, G.kneel],
      [96, G.heed],
      [118, boom],
      [150, boom],
      [190, G.heed],
      [320, G.heed],
      [332, G.kneeDeaf],
      [376, G.kneeDeaf],
      [410, G.heed],
      [470, G.kneel],
      [580, G.kneel],
      [640, EASE],
    ],
    move(t, out) {
      bend(out, 3, -5 * span(t, [200, 212, 290, 304]) * Math.max(0, Math.sin((t - 200) * 0.2)));
      bend(out, 2, 1.5 * span(t, [470, 484, 560, 580]) * Math.sin(t * 0.16));
    },
    gaze: (t) => span(t, [40, 60, 326, 336]) * 0.8 + span(t, [390, 410, 590, 620]) * 0.8,
    touch: [
      // the hand could cover all of the pupil
      {
        limb: 'armN',
        to: 'mate',
        on: 'mouth',
        at: (t) => [0.3, 0.3 + 0.04 * Math.abs(Math.sin(t * 0.11)), 0],
        when: [470, 496, 556, 580],
      },
    ],
    show(k, { t, x }) {
      if (t === 120) k.fx.shock(x, 1.6, '#ffe27a', 0.8, 0.3);
    },
  },
  {
    way: [
      [410, 0],
      [470, 1.5],
      [566, 1.5],
      [630, 0],
    ],
    mood: [
      [0, 'calm'],
      [120, 'awe'],
      [220, 'keen'],
      [328, 'strike'],
      [352, 'awe'],
      [384, 'glad'],
    ],
    sounds: [
      [226, 'peep'],
      [262, 'peep'],
      [330, 'thud'],
      [390, 'giggle'],
    ],
    frames: [
      [0, {}],
      [116, { nod: 8 }],
      [124, { sq: 0.8, ear: -30, shut: 0.7 }],
      [160, { sq: 0.96, nod: 8, ear: 10 }],
      [214, { nod: -10 }],
      [227, { nod: 14, jaw: 0.3, sq: 1.04 }],
      [246, { nod: -4 }],
      [263, { nod: 16, jaw: 0.4, sq: 1.05 }],
      [290, { nod: -12, bend: -8, sq: 0.92 }],
      [320, { nod: -20, bend: -14, sq: 0.76, tail: -20 }],
      [330, { y: 0.14, nod: 20, bend: 10, sq: 1.1, jaw: 1, wing: 1, ear: 20 }],
      [346, { sq: 0.86, jaw: 0.9, wing: 0.8 }],
      [366, { sq: 0.94, tilt: 14, ear: 10 }],
      [390, kid.giggle],
      [420, kid.giggle],
      [470, { nod: 8 }],
      [500, { nod: 4, sq: 0.94, shut: 1 }],
      [552, { nod: 4, sq: 0.94, shut: 1 }],
      [576, {}],
      [640, {}],
    ],
    move: (t) => ({ wag: 26 * span(t, [380, 396, 560, 576]) * Math.sin(t * 0.3) }),
    show(k, { t, x }) {
      if (t !== 330) return;
      k.fx.shock(x, 0.6, '#ffe27a', 1.8, 0.45);
      k.fx.dust(x, 8, 0.8);
      k.shake = Math.max(k.shake, 0.2);
      k.bolt = Math.max(k.bolt, 0.5);
    },
  },
);

/** Which hand is it in? In neither. It has been on your head for a while. */
const V = gestures(poses.ease);
const fist = mix(V.heed, { armF: [70, 10], foreF: [36], handF: [-10] });
const open = mix(V.heed, { head: [22, 0, 2], armF: [84, 20], foreF: [40], handF: [40] });
export const veles = duet<Habit, Whim>(
  'Загадка на виріст',
  620,
  {
    feet: [...KNEEL],
    mood: [
      [0, 'calm'],
      [80, 'keen'],
      [300, 'proud'],
      [400, 'glad'],
    ],
    sounds: [
      [60, 'tock'],
      [110, 'hum'],
      [300, 'pluck'],
      [406, 'chuckle'],
    ],
    keys: [
      [0, V.ease],
      [56, V.kneel],
      [90, fist],
      [280, fist],
      [304, open],
      [370, open],
      [400, V.heed],
      [520, V.heed],
      [620, V.ease],
    ],
    move: (t, out) => bend(out, 2, 2.5 * span(t, [404, 412, 440, 452]) * Math.sin(t * 0.8)),
    gaze: (t) => span(t, [40, 58, 572, 590]) * 0.8,
    show(k, { t, x, d }) {
      if (t === 300) k.fx.leaves(x + d * 0.8, 1, 10, 2.4);
    },
  },
  {
    way: [
      [90, 0],
      [160, 1.2],
      [480, 1.2],
      [580, 0],
    ],
    mood: [
      [0, 'awe'],
      [170, 'keen'],
      [304, 'awe'],
      [390, 'glad'],
    ],
    sounds: [
      [170, 'peep'],
      [236, 'peep'],
      [396, 'giggle'],
    ],
    frames: [
      [0, {}],
      [30, { nod: 22 }],
      [90, { nod: 18 }],
      [168, { nod: 6, tilt: 18, look: 20 }],
      [220, { nod: 6, tilt: -18, look: -20 }],
      [262, { bend: 10, nod: 10, x: 0.14 }],
      [296, { bend: 10, nod: 10, x: 0.14 }],
      [308, { sq: 1.1, y: 0.12, wing: 0.8, jaw: 0.8, nod: 24 }],
      [322, { sq: 0.88, nod: 26 }],
      [370, { nod: 30, sq: 1.04 }],
      [398, kid.giggle],
      [470, kid.giggle],
      [620, {}],
    ],
  },
);

/** There is a very small hero in the shield. It waves back. */
const D = gestures(day.ease);
const show = mix(D.heed, { armF: [74, 4], foreF: [40], handF: [-14], head: [10, 0, -4] });
export const dazhboh = duet<Habit, Whim>(
  'Хто там, у щиті',
  640,
  {
    feet: [...KNEEL],
    mood: [
      [0, 'glad'],
      [90, 'keen'],
      [230, 'glad'],
      [330, 'proud'],
      [430, 'glad'],
    ],
    sounds: [
      [16, 'hail'],
      [96, 'knock'],
      [250, 'laugh'],
      [420, 'glint'],
      [440, 'laugh'],
    ],
    keys: [
      [0, D.ease],
      [50, D.kneel],
      [90, show],
      [400, show],
      [430, D.heed],
      [540, D.heed],
      [640, D.ease],
    ],
    move: (t, out) => bend(out, 2, 2.5 * span(t, [436, 444, 480, 492]) * Math.sin(t * 0.8)),
    gaze: (t) => span(t, [24, 42, 592, 610]) * 0.8,
    show(k, { t, x, d }) {
      if (t === 420) k.fx.dawn(x + d * 0.8, 1, 0.9, 0.7, 0.4);
    },
  },
  {
    way: [
      [100, 0],
      [180, 1.1],
      [500, 1.1],
      [600, 0],
    ],
    mood: [
      [0, 'awe'],
      [180, 'keen'],
      [240, 'awe'],
      [330, 'proud'],
      [430, 'glad'],
    ],
    sounds: [
      [96, 'peep'],
      [206, 'sniff'],
      [250, 'peep'],
      [352, 'peep'],
      [440, 'giggle'],
    ],
    frames: [
      [0, {}],
      [30, { nod: 20 }],
      [96, { nod: 14 }],
      [190, { bend: 10, nod: 6, x: 0.1 }],
      [232, { bend: 10, nod: 6, x: 0.1, tilt: 14 }],
      [250, { sq: 0.8, nod: 4 }],
      [280, { nod: 6, tilt: 18 }],
      [310, { nod: 6, tilt: -18 }],
      [350, { sq: 1.1, nod: 20, fr: 50, jaw: 0.5 }],
      [400, { sq: 1.08, nod: 18 }],
      [438, kid.giggle],
      [510, kid.giggle],
      [640, {}],
    ],
  },
);

/** A counting rhyme for ten small fingers. Whoever falls asleep has won. */
const M = gestures(yarn.ease);
const web = mix(M.heed, { head: [4, 0, -4], armN: [66, 16], foreN: [54], armF: [68, 16], foreF: [54] });
export const mokosha = duet<Habit, Whim>(
  'Лічилка на петельках',
  700,
  {
    feet: [...KNEEL],
    mood: [
      [0, 'calm'],
      [100, 'keen'],
      [330, 'awe'],
      [430, 'glad'],
    ],
    sounds: [
      [90, 'pluck'],
      [140, 'pluck'],
      [190, 'pluck'],
      [250, 'lull'],
      [350, 'lull'],
      [560, 'laugh'],
    ],
    keys: [
      [0, M.ease],
      [56, M.kneel],
      [90, web],
      [330, web],
      [370, M.heed],
      [420, M.kneel],
      [520, M.kneel],
      [560, M.heed],
      [610, M.heed],
      [700, M.ease],
    ],
    move(t, out) {
      const w = span(t, [90, 104, 316, 330]);
      bend(out, 5, 12 * w * Math.sin(t * 0.126));
      bend(out, 8, -12 * w * Math.sin(t * 0.126));
      bend(out, 1, 0, 3 * span(t, [250, 280, 400, 430]) * Math.sin(t * 0.05));
    },
    gaze: (t) => span(t, [30, 48, 652, 670]) * 0.8,
    touch: [{ limb: 'armN', to: 'mate', on: 'mouth', at: () => [0.12, 0.3, 0.1], when: [420, 446, 500, 526] }],
    show(k, { t, x, d }) {
      if (t < 100 || t > 340) return;
      const w = span(t, [100, 130, 320, 340]);
      for (const i of [0, 1, 2])
        k.fx.strand(
          `web${i}`,
          { x: x + d * 0.55, y: 0.95 + i * 0.12 * w, z: 0.5 },
          { x: x + d * 0.95, y: 1.19 - i * 0.12 * w, z: 0.36 },
          0.02,
        );
    },
  },
  {
    way: [
      [90, 0],
      [160, 1.3],
      [580, 1.3],
      [660, 0],
    ],
    mood: [
      [0, 'awe'],
      [150, 'keen'],
      [280, 'weary'],
      [540, 'awe'],
      [590, 'glad'],
    ],
    sounds: [
      [96, 'peep'],
      [200, 'peep'],
      [290, 'sniff'],
      [380, 'snooze'],
      [470, 'snooze'],
      [596, 'giggle'],
    ],
    frames: [
      [0, {}],
      [40, { nod: 20 }],
      [160, { nod: 6, tilt: 14 }],
      [200, { nod: 6, tilt: -14 }],
      [250, { ...kid.sit, nod: 6 }],
      [290, { ...kid.sit, nod: 18, jaw: 0.9, shut: 0.9 }],
      [330, { ...kid.sit, nod: -8, shut: 0.7 }],
      [370, kid.nap],
      [530, kid.nap],
      [556, { sq: 0.9, nod: 14 }],
      [598, kid.giggle],
      [640, kid.giggle],
      [700, {}],
    ],
    move: (t) => ({ sq: 0.03 * span(t, [370, 390, 510, 530]) * Math.sin(t * 0.06) }),
  },
);

const CHIME = [150, 190, 230, 410, 440, 470];
/** He lets the pupil strike the last blow, and it is the best sound of the day. */
export const svaroh = duet<Habit, Whim>(
  'Перший цвях',
  690,
  {
    feet: [...KNEEL],
    mood: [
      [0, 'calm'],
      [100, 'keen'],
      [330, 'awe'],
      [500, 'proud'],
      [570, 'glad'],
    ],
    sounds: [...CHIME.slice(0, 3).map((t) => [t, 'clink'] as const), [270, 'hum'], [540, 'laugh']],
    keys: [
      [0, S.ease],
      [60, S.kneel],
      [110, tap],
      [240, tap],
      [280, S.heed],
      [500, S.heed],
      [540, S.kneel],
      [610, S.kneel],
      [690, S.ease],
    ],
    move(t, out) {
      taps(CHIME.slice(0, 3), 30)(t, out);
      bend(out, 3, -5 * span(t, [396, 404, 474, 486]) * Math.max(0, Math.sin((t - 402) * 0.209)));
    },
    gaze: (t) => span(t, [30, 48, 100, 116]) * 0.8 + span(t, [256, 274, 642, 660]) * 0.8,
    touch: [{ limb: 'armN', to: 'mate', on: 'mouth', at: () => [0.1, 0.32, 0], when: [540, 562, 596, 618] }],
    show(k, { t, x, d }) {
      const i = CHIME.indexOf(t);
      if (i >= 0) k.fx.sparks(x + d * 0.8, 0.2, i === 5 ? 20 : 6, i === 5 ? 4.6 : 3);
    },
  },
  {
    way: [
      [90, 0],
      [140, 0.9],
      [590, 0.9],
      [660, 0],
    ],
    mood: [
      [0, 'awe'],
      [150, 'keen'],
      [476, 'awe'],
      [540, 'proud'],
      [580, 'glad'],
    ],
    sounds: [[100, 'peep'], ...CHIME.slice(3).map((t) => [t, 'hop'] as const), [500, 'peep'], [600, 'giggle']],
    frames: [
      [0, {}],
      [40, { nod: 18 }],
      [140, { nod: 6, tilt: 12 }],
      [150, { sq: 0.9, shut: 0.8 }],
      [180, { nod: 6, tilt: -12 }],
      [190, { sq: 0.9, shut: 0.6 }],
      [230, { sq: 0.94, shut: 0.3 }],
      [330, { nod: 16, sq: 1.04 }],
      [396, { sq: 1.1, pitch: 14, nod: 6 }],
      [410, { sq: 0.84, pitch: -14, nod: -14 }],
      [426, { sq: 1.1, pitch: 14, nod: 6 }],
      [440, { sq: 0.84, pitch: -14, nod: -14 }],
      [456, { y: 0.1, sq: 1.14, pitch: 16, nod: 8 }],
      [470, { sq: 0.76, pitch: -16, nod: -16, shut: 1 }],
      [500, { sq: 1.08, nod: 18, jaw: 0.7 }],
      [560, { sq: 0.96, nod: 6, shut: 0.7 }],
      [604, kid.giggle],
      [644, kid.giggle],
      [690, {}],
    ],
  },
);
