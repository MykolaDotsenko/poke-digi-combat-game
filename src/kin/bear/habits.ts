import { EASE, mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Habits } from '../../render/habit';

/** He listens whether the hive on his belt is well, scratches his back against a tree that is not there, and falls asleep where he stands. */
export const stand = mix(EASE, {
  hips: [-6, 0, 26],
  spine: [-5],
  chest: [-3, 0, 14],
  head: [16, 0, -14],
  armN: [8, 20],
  foreN: [34],
  armF: [20, 18],
  foreF: [30],
});
const bow = mix(stand, {
  hips: [-24, 0, 30],
  spine: [-16],
  chest: [-12, 0, 24],
  head: [-14, 20, -6],
  armN: [6, 16],
  foreN: [78],
  handN: [16],
  legN: [6, 14],
  shinN: [-38],
  legF: [44, 10],
  shinF: [-46],
});
const nod = mix(bow, { head: [-4, 8, -10], chest: [-8, 0, 20] }, { squint: 0.8 });
const taste = mix(
  stand,
  { hips: [0, 0, 26], chest: [4, 0, 14], head: [22, 0, -12], jaw: [-14], armN: [76, 6], foreN: [126], handN: [24] },
  { squint: 1 },
);

const lean = mix(
  EASE,
  {
    hips: [12, 0, 20],
    spine: [8],
    chest: [10, 0, 10],
    head: [30, 0, -8],
    jaw: [-10],
    armN: [16, 46],
    foreN: [74],
    armF: [24, 44],
    foreF: [70],
    legN: [10, 18],
    shinN: [-52],
    legF: [44, 14],
    shinF: [-56],
  },
  { squint: 0.7 },
);
const bliss = mix(lean, { head: [42, 0, -4], jaw: [-24] }, { squint: 1 });

const heavy = mix(stand, { head: [-14, 0, -8], chest: [-10, 0, 10], spine: [-12] }, { squint: 0.85 });
const gone = mix(
  heavy,
  { hips: [-16, 0, 24], spine: [-20], chest: [-18, 0, 8], head: [-32, 0, -4], armN: [16, 8], foreN: [16], armF: [22, 8], foreF: [14] },
  { squint: 1 },
);
const start = mix(stand, {
  hips: [4, 0, 26],
  chest: [10, 0, 14],
  head: [26, 0, -20],
  jaw: [-18],
  armN: [26, 40],
  foreN: [70],
  armF: [34, 38],
  foreF: [66],
});
const nothing = mix(stand, { head: [14, 0, 18], armN: [70, 18], foreN: [134], handN: [10] });

export const bear: Habits = {
  grown: [
    {
      name: 'Слухає вулик',
      time: 340,
      mood: [
        [0, 'calm'],
        [40, 'keen'],
        [120, 'glad'],
        [210, 'glad'],
        [290, 'proud'],
      ],
      sounds: [
        [48, 'knockknock'],
        [74, 'hum'],
        [190, 'pop'],
        [222, 'slurp'],
      ],
      keys: [
        [0, EASE],
        [36, bow],
        [110, bow],
        [132, nod],
        [168, nod],
        [206, taste],
        [270, taste],
        [340, EASE],
      ],
      move(t, out) {
        bend(out, 5, 16 * span(t, [44, 48, 62, 68]) * Math.sin(t * 0.8));
        bend(out, 3, 4 * span(t, [130, 138, 160, 170]) * Math.sin(t * 0.3));
        twist(out, 3, 7 * span(t, [214, 226, 256, 268]) * Math.sin(t * 0.22));
      },
      touch: [{ limb: 'armN', to: 'eyes', at: () => [0.17, -0.17, 0.07], when: [190, 208, 252, 272] }],
      show(k, { t, x, hand: h, d, size }) {
        if (t === 76) k.fx.swarm(x + d * 0.2 * size, 1.15 * size, 3, 0.6 * size, 2.6, 0.5);
        if (t > 196 && t < 262 && t % 13 === 0) k.fx.spill(h.x, h.y, 1, 0.3);
      },
    },
    {
      name: 'Чеше спину',
      time: 260,
      mood: [
        [0, 'calm'],
        [40, 'keen'],
        [76, 'glad'],
        [200, 'proud'],
      ],
      sounds: [
        [44, 'rub'],
        [104, 'rub'],
        [160, 'grumble'],
      ],
      feet: [0.5, -0.2],
      keys: [
        [0, EASE],
        [38, lean],
        [80, lean],
        [104, bliss],
        [184, bliss],
        [214, stand],
        [260, EASE],
      ],
      move(t, out) {
        const w = span(t, [34, 46, 178, 196]),
          a = t * 0.21;
        bend(out, 0, 5 * w * Math.sin(a * 2), 0);
        bend(out, 1, 0, 9 * w * Math.sin(a));
        bend(out, 2, 0, 10 * w * Math.sin(a - 0.6));
        bend(out, 3, 4 * w * Math.sin(a * 2), -9 * w * Math.sin(a - 0.6));
        out.root.y += 0.045 * w * Math.sin(a * 2);
      },
      show(k, { t, x, d, size }) {
        if (t > 50 && t < 180 && t % 22 === 0) k.fx.leaves(x - d * 0.5 * size, 1.9 * size, 2, 1.2);
      },
    },
    {
      name: 'Засинає стоячи',
      time: 380,
      mood: [
        [0, 'calm'],
        [30, 'weary'],
        [230, 'awe'],
        [290, 'proud'],
      ],
      sounds: [
        [70, 'snooze'],
        [150, 'snooze'],
        [230, 'huff'],
        [312, 'grumble'],
      ],
      keys: [
        [0, EASE],
        [50, heavy],
        [100, gone],
        [222, gone],
        [234, start],
        [262, start],
        [296, nothing],
        [336, nothing],
        [380, EASE],
      ],
      move(t, out) {
        const w = span(t, [70, 100, 214, 224]);
        bend(out, 1, 3 * w * Math.sin(t * 0.078));
        bend(out, 0, 4 * w * Math.sin(t * 0.045));
        bend(out, 5, 10 * span(t, [292, 300, 328, 338]) * Math.sin(t * 0.6));
      },
      show(k, { t, x, d }) {
        if (t > 80 && t < 220) k.fx.slumber(x + d * 0.1, 0, d, t);
      },
    },
  ],
  cub: [
    {
      name: 'Лапа в меду',
      time: 260,
      mood: [
        [0, 'keen'],
        [60, 'awe'],
        [120, 'glad'],
        [210, 'glad'],
      ],
      sounds: [
        [24, 'sniff'],
        [58, 'pop'],
        [96, 'slurp'],
        [140, 'slurp'],
        [196, 'giggle'],
      ],
      frames: [
        [0, {}],
        [24, { sq: 0.94, nod: -10, look: 20, ear: 16 }],
        [54, { pitch: 40, br: 44, bl: 44, wide: 10, nod: 4, fr: 60, fl: 30, ear: 20 }],
        [92, { pitch: 40, br: 44, bl: 44, wide: 10, nod: -10, fr: 104, fl: 30, jaw: 0.5, shut: 0.8 }],
        [176, { pitch: 40, br: 44, bl: 44, wide: 10, nod: -10, fr: 104, fl: 30, jaw: 0.5, shut: 1 }],
        [206, { pitch: 40, br: 44, bl: 44, wide: 10, nod: 16, fr: 40, fl: 40, jaw: 0.7, ear: 24 }],
        [260, {}],
      ],
      move(t) {
        const w = span(t, [90, 98, 170, 180]);
        return {
          fr: 9 * w * Math.sin(t * 0.34),
          nod: 5 * w * Math.sin(t * 0.34 + 1),
          roll: 4 * span(t, [186, 196, 220, 236]) * Math.sin(t * 0.7),
        };
      },
      show(k, { t, mouth: m, size }) {
        if (t > 60 && t < 176 && t % 17 === 0) k.fx.spill(m.x, m.y - 0.05, 1, 0.25 * size);
      },
    },
    {
      name: 'Котиться клубком',
      time: 210,
      mood: [
        [0, 'glad'],
        [40, 'keen'],
        [130, 'awe'],
        [160, 'glad'],
      ],
      sounds: [
        [36, 'honk'],
        [70, 'thud'],
        [128, 'thud'],
        [158, 'giggle'],
      ],
      frames: [
        [0, {}],
        [26, { sq: 0.72, bend: -20, nod: -16, fr: 34, fl: 34, br: 24, bl: 24, ear: -20 }],
        [40, { y: 0.06, bend: -32, nod: -26, fr: 64, fl: 64, br: 54, bl: 54, ear: -40, shut: 1 }],
        [122, { y: 0.06, pitch: 720, bend: -32, nod: -26, fr: 64, fl: 64, br: 54, bl: 54, ear: -40, shut: 1 }],
        [136, { pitch: 764, br: 48, bl: 48, wide: 14, fr: 40, fl: 40, tilt: 16, jaw: 0.4, ear: 10 }],
        [176, { pitch: 764, br: 48, bl: 48, wide: 14, fr: 40, fl: 40, tilt: -14, jaw: 0.6, ear: 20 }],
        [210, { pitch: 720 }],
      ],
      move(t) {
        const dizzy = span(t, [134, 140, 162, 178]);
        return {
          x: 0.34 * Math.sin(span(t, [38, 80, 82, 124]) * Math.PI) * 0.5,
          look: 14 * dizzy * Math.sin(t * 0.3),
          tilt: 8 * dizzy * Math.cos(t * 0.3),
        };
      },
      show(k, { t, x }) {
        if (t > 44 && t < 126 && t % 12 === 0) k.fx.dust(x, 2, 0.6);
      },
    },
  ],
};
