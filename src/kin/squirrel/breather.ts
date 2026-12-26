import { EASE, mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Breathers } from '../../render/breather';

/** Behind, she puts her fur in order: first things first. Ahead, she has a word about it. When all is even, she taps her foot. */
const worn = mix(EASE, {
  hips: [-24, 0, 24],
  spine: [-14],
  chest: [-12, 0, 8],
  head: [6, 0, -4],
  armN: [50, 6],
  foreN: [60],
  armF: [56, 6],
  foreF: [54],
  legN: [18, 14],
  shinN: [-64],
  legF: [60, 10],
  shinF: [-74],
});
const sleek = mix(
  worn,
  { hips: [-10, 0, 26], head: [0, 0, 0], armN: [110, 30], foreN: [130], armF: [110, 30], foreF: [130] },
  { squint: 1 },
);
const set = mix(EASE, {
  hips: [-14, 0, 26],
  spine: [-8],
  chest: [-6, 0, 14],
  head: [24, 0, -16],
  armN: [44, 12],
  foreN: [96],
  armF: [62, 8],
  foreF: [84],
  legN: [-2, 14],
  shinN: [-56],
  legF: [58, 9],
  shinF: [-66],
});
const tell = mix(EASE, {
  hips: [2, 0, 30],
  chest: [6, 0, 18],
  head: [14, 0, -30],
  armN: [66, -8],
  foreN: [122],
  handN: [-10],
  armF: [10, 26],
  foreF: [104],
  handF: [-30],
});
const no = mix(tell, { head: [10, 0, -30], armN: [76, 4], foreN: [78] }, { squint: 0.6 });
const wait = mix(EASE, {
  hips: [0, 0, 28],
  chest: [4, 0, 14],
  head: [12, 0, -20],
  armN: [40, -16],
  foreN: [116],
  armF: [44, -16],
  foreF: [110],
  legN: [0, 10],
  shinN: [-20],
  legF: [22, 8],
  shinF: [-26],
});

export const squirrel: Breathers = {
  grown: {
    behind: {
      name: 'Спершу зачіска',
      time: 116,
      mood: [
        [0, 'weary'],
        [30, 'brace'],
        [78, 'rage'],
      ],
      sounds: [
        [4, 'pant'],
        [30, 'wash'],
        [56, 'wash'],
        [82, 'huff'],
      ],
      keys: [
        [0, worn],
        [22, worn],
        [32, sleek],
        [70, sleek],
        [84, set],
        [116, EASE],
      ],
      feet: [0.36, -0.32],
      move(t, out) {
        const w = span(t, [28, 34, 64, 72]);
        bend(out, 5, 15 * w * Math.sin(t * 0.55));
        bend(out, 8, 15 * w * Math.sin(t * 0.55 + 0.5));
        bend(out, 3, -5 * w * Math.sin(t * 0.55));
      },
      gaze: (t) => span(t, [74, 86, 999, 1000]),
      show(k, { t, core: c }) {
        if (t === 34 || t === 58) k.fx.dust(c.x, 2, 0.5);
      },
    },
    ahead: {
      name: 'Вставляє слово',
      time: 116,
      mood: [
        [0, 'glad'],
        [50, 'proud'],
      ],
      sounds: [
        [14, 'chitter'],
        [60, 'tsk'],
      ],
      keys: [
        [0, EASE],
        [16, tell],
        [48, tell],
        [58, no],
        [86, no],
        [116, EASE],
      ],
      move(t, out) {
        bend(out, 3, 3 * span(t, [14, 18, 42, 48]) * Math.sin(t * 1.1));
        const w = span(t, [56, 62, 80, 88]);
        twist(out, 3, 13 * w * Math.sin(t * 0.7));
        bend(out, 5, 13 * w * Math.sin(t * 0.7));
      },
      gaze: () => 1,
    },
    even: {
      name: 'Тупає лапкою',
      time: 116,
      mood: [
        [0, 'keen'],
        [40, 'calm'],
      ],
      sounds: [
        [22, 'tap'],
        [38, 'tap'],
        [54, 'tap'],
        [82, 'huff'],
      ],
      keys: [
        [0, EASE],
        [18, wait],
        [86, wait],
        [116, EASE],
      ],
      move(t, out) {
        const w = span(t, [18, 22, 64, 70]);
        bend(out, 15, 14 * w * Math.max(0, Math.sin((t - 22) * 0.393)));
        bend(out, 3, 2 * w * Math.sin(t * 0.393));
      },
      gaze: () => 1,
    },
  },
  cub: {
    behind: {
      name: 'Ховається за хвіст',
      time: 112,
      mood: [
        [0, 'weary'],
        [60, 'brace'],
      ],
      sounds: [
        [8, 'peep'],
        [52, 'rustle'],
        [80, 'hop'],
      ],
      frames: [
        [0, { sq: 0.78, wide: 10, bend: -10, nod: -20 }],
        [18, { sq: 0.74, bend: -18, nod: -22, tail: 80, shut: 1, fr: 30, fl: 30 }],
        [48, { sq: 0.74, bend: -18, nod: -22, tail: 80, shut: 1, fr: 30, fl: 30 }],
        [58, { sq: 0.8, bend: -8, nod: 8, look: 20, tail: 70, ear: 10 }],
        [80, { y: 0.18, bend: 16, nod: 8, ear: 36, tail: -6 }],
        [90, { sq: 0.82 }],
        [112, {}],
      ],
    },
    ahead: {
      name: 'Сальто з місця',
      time: 112,
      mood: [[0, 'glad']],
      sounds: [
        [16, 'peep'],
        [44, 'hop'],
        [66, 'giggle'],
      ],
      frames: [
        [0, {}],
        [16, { sq: 0.7, bend: -14, ear: -30 }],
        [22, { y: 0.4, pitch: 90, sq: 0.94, fr: 60, fl: 60, tail: -40 }],
        [32, { y: 0.62, pitch: 210, sq: 0.94, fr: 60, fl: 60, tail: -40 }],
        [44, { pitch: 360, sq: 0.74, wide: 12, fr: 26, fl: 26 }],
        [66, { pitch: 374, nod: 14, jaw: 0.7, shut: 1 }],
        [90, { pitch: 374, nod: 14, jaw: 0.7, shut: 1 }],
        [112, { pitch: 360 }],
      ],
      move(t) {
        return { wag: 28 * span(t, [48, 56, 94, 106]) * Math.sin(t * 0.85) };
      },
    },
    even: {
      name: 'Тарабанить лапками',
      time: 112,
      mood: [
        [0, 'keen'],
        [70, 'rage'],
      ],
      sounds: [
        [20, 'tap'],
        [36, 'tap'],
        [52, 'tap'],
        [74, 'chitter'],
      ],
      frames: [
        [0, {}],
        [16, { bend: -6, nod: 10, sq: 0.92, ear: -20 }],
        [66, { bend: -6, nod: 10, sq: 0.92, ear: -20 }],
        [76, { bend: 22, nod: 8, jaw: 0.7, sq: 1.08, ear: -40, tail: 50 }],
        [94, { bend: 22, nod: 8, jaw: 0.7, sq: 1.08, ear: -40, tail: 50 }],
        [112, {}],
      ],
      move(t) {
        const w = span(t, [16, 20, 58, 64]) * 26,
          s = Math.sin((t - 20) * 0.393);
        return { fr: w * Math.max(0, s), fl: w * Math.max(0, -s) };
      },
    },
  },
};
