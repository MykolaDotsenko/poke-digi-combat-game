import { poses } from '../kin/crane/poses';
import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { KNEEL, gestures, kid } from './gestures';

/** For years he took her knock for his own conscience. Now he knocks back. */
const C = gestures(poses.ease),
  D = gestures(EASE);
const HER = [64, 80, 96, 250, 262, 274, 286],
  HIS = [156, 176, 196, 322, 336, 350, 364];
const over = mix(C.bow, { hips: [-46, 0, 20], chest: [-26, 0, 6], head: [4, 0, -4], armN: [-26, 40], armF: [-20, 40] });
const peck = mix(over, { hips: [-62, 0, 20], chest: [-34, 0, 6], head: [-16, 0, -4], legN: [30, 6], legF: [74, 4], shinF: [-36] });
const tap = (t: number) => {
  let y = 0.2;
  for (const a of HER) y = Math.min(y, 0.2 * Math.min(1, Math.abs(t - a) / 5.5));
  return y;
};

const grown = duet(
  'Стук у відповідь',
  720,
  {
    way: [
      [404, 0],
      [470, 0.92],
      [640, 0.92],
      [704, 0],
    ],
    mood: [
      [0, 'calm'],
      [66, 'awe'],
      [140, 'calm'],
      [252, 'awe'],
      [380, 'proud'],
      [520, 'pain'],
      [560, 'glad'],
    ],
    sounds: [...HIS.map((t) => [t, 'peck'] as const), [500, 'unfold'], [522, 'startle'], [560, 'giggle']],
    keys: [
      [0, poses.ease],
      [70, C.peer],
      [116, C.peer],
      [142, over],
      ...HIS.slice(0, 3).flatMap(
        (t) =>
          [
            [t - 7, over],
            [t, peck],
            [t + 6, over],
          ] as const,
      ),
      [232, C.lift],
      [296, C.peer],
      [312, over],
      ...HIS.slice(3).flatMap(
        (t) =>
          [
            [t - 6, over],
            [t, peck],
            [t + 5, over],
          ] as const,
      ),
      [398, C.lift],
      [480, C.lift],
      [518, C.bow],
      [526, mix(C.jolt, {}, { squint: 1 })],
      [552, C.jolt],
      [572, C.laugh],
      [612, C.laugh],
      [650, poses.ease],
      [720, poses.ease],
    ],
    move(t, out) {
      bend(out, 2, 3 * span(t, [568, 578, 604, 616]) * Math.sin(t * 0.9));
    },
    gaze: (t) => span(t, [50, 70, 118, 140]) * 0.6 + span(t, [210, 232, 296, 310]) * 0.6 + span(t, [384, 398, 484, 506]) * 0.8,
    show(k, { t, x, d, mouth }) {
      if (HIS.includes(t)) {
        k.fx.toll(x + d * 0.95, 0.05, 1.2, 2, true);
        k.fx.powder(x + d * 0.95, 0.08, 0.2, 3, 0.3);
      }
      if (t === 520) k.fx.fleck(mouth, 12, '#ffffff', 1.8);
    },
  },
  {
    feet: [...KNEEL],
    way: [
      [404, 0],
      [470, 0.92],
      [640, 0.92],
      [704, 0],
    ],
    mood: [
      [0, 'calm'],
      [104, 'weary'],
      [158, 'awe'],
      [210, 'glad'],
      [324, 'awe'],
      [390, 'glad'],
      [520, 'pain'],
      [560, 'glad'],
    ],
    sounds: [...HER.map((t) => [t, 'tap'] as const), [214, 'peep'], [440, 'sniff'], [524, 'thud'], [566, 'giggle']],
    keys: [
      [0, EASE],
      [46, D.kneel],
      [104, D.kneel],
      [126, D.hark],
      [196, D.hark],
      [214, D.heed],
      [236, D.kneel],
      [292, D.kneel],
      [310, D.hark],
      [364, D.hark],
      [384, D.heed],
      [402, EASE],
      [480, D.peer],
      [518, D.bow],
      [526, mix(D.jolt, {}, { squint: 1 })],
      [552, D.jolt],
      [574, D.laugh],
      [616, D.laugh],
      [650, EASE],
      [720, EASE],
    ],
    move(t, out) {
      bend(out, 2, 3 * span(t, [570, 580, 606, 618]) * Math.sin(t * 0.9 + 1));
    },
    gaze: (t) => span(t, [198, 214, 230, 240]) * 0.7 + span(t, [370, 390, 484, 506]) * 0.7,
    touch: [{ limb: 'armN', to: 'floor', at: (t) => [0.62, 0.15 + tap(t), 0.24], when: [28, 48, 372, 396] }],
    show(k, { t, x, d }) {
      if (HER.includes(t)) k.fx.toll(x + d * 0.66, 0.05, t < 200 ? 1 : 1.4, 2, true);
      if (t === 214) k.fx.bubbles(x + d * 0.5, 0.2, 7, 0.5, 1.2);
    },
  },
);

/** One hop each, and every one a little higher. */
const cub = duet<Whim>(
  'Хто вище',
  520,
  {
    mood: [
      [0, 'keen'],
      [76, 'proud'],
      [186, 'awe'],
      [204, 'proud'],
      [300, 'keen'],
      [386, 'dread'],
      [430, 'glad'],
    ],
    sounds: [
      [44, 'flap'],
      [66, 'thud'],
      [168, 'flap'],
      [198, 'thud'],
      [336, 'flap'],
      [366, 'flap'],
      [394, 'thud'],
      [440, 'giggle'],
    ],
    frames: [
      [0, {}],
      [40, { sq: 0.74, wing: 0.6 }],
      [54, { ...kid.fly, y: 0.36 }],
      [66, kid.land],
      [90, { nod: 16, wing: 0.1 }],
      [140, { nod: 10, tilt: 12 }],
      [162, { sq: 0.68, wing: 0.7 }],
      [182, { ...kid.fly, y: 0.78 }],
      [198, kid.land],
      [222, { nod: 18, wing: 0.2 }],
      [312, { nod: 6 }],
      [334, { sq: 0.6, wing: 0.9, shut: 0.6 }],
      [360, { ...kid.fly, y: 1.25 }],
      [376, { ...kid.fly, y: 1.15, pitch: -20, jaw: 0.9 }],
      [394, { pitch: -64, sq: 0.8, wing: 0.9, br: -50, bl: -50, shut: 1 }],
      [420, { pitch: -60, sq: 0.84, wing: 0.6, br: -40, bl: -40, nod: 34 }],
      [446, { ...kid.giggle, wing: 0.2 }],
      [480, { ...kid.giggle, wing: 0.2 }],
      [520, {}],
    ],
    show(k, { t, x }) {
      if (t === 66 || t === 198) k.fx.dust(x, 4, 0.5);
      if (t === 394) k.fx.powder(x, 0.15, 0.1, 16, 0.7);
    },
  },
  {
    mood: [
      [0, 'calm'],
      [50, 'awe'],
      [104, 'keen'],
      [130, 'proud'],
      [240, 'keen'],
      [276, 'proud'],
      [340, 'awe'],
      [396, 'dread'],
      [430, 'glad'],
    ],
    sounds: [
      [102, 'peep'],
      [126, 'thud'],
      [240, 'peep'],
      [270, 'thud'],
      [342, 'peep'],
      [398, 'thud'],
      [446, 'giggle'],
    ],
    frames: [
      [0, {}],
      [54, { nod: 16 }],
      [70, {}],
      [98, { sq: 0.72 }],
      [113, { ...kid.fly, y: 0.52 }],
      [126, kid.land],
      [150, { nod: 14, wag: 30 }],
      [182, { nod: 26 }],
      [204, { nod: 4 }],
      [236, { sq: 0.64 }],
      [254, { ...kid.fly, y: 0.96 }],
      [270, kid.land],
      [294, { nod: 16, wag: 30 }],
      [334, { sq: 0.6, shut: 0.6 }],
      [360, { ...kid.fly, y: 1.2 }],
      [378, { y: 1, pitch: 90, fr: 60, fl: 40, br: -40, bl: -20, jaw: 0.9 }],
      [396, { pitch: 180, sq: 0.84, fr: 40, fl: 26, br: -26, bl: -10, wide: 16, shut: 1 }],
      [424, { pitch: 180, sq: 0.92, fr: 26, fl: 30, br: -20, bl: -26, wide: 14 }],
      [446, { ...kid.giggle, pitch: 374 }],
      [484, { ...kid.giggle, pitch: 374 }],
      [520, { pitch: 360 }],
    ],
    show(k, { t, x }) {
      if (t === 126 || t === 270) k.fx.dust(x, 4, 0.5);
      if (t === 396) {
        k.fx.dust(x, 9, 0.8);
        k.fx.toll(x, 0.05, 1.6, 3, true);
      }
    },
  },
);
export default { grown, cub } satisfies Scenes;
