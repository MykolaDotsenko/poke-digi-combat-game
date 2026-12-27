import { EASE, mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Breathers } from '../../render/breather';
import { stand } from './habits';

/** Behind, he sits down for a moment and gets up as somebody who has had enough. Ahead, he yawns. When all is even, he counts his bees. */
const down = mix(EASE, {
  hips: [-30, 0, 26],
  spine: [-20],
  chest: [-16, 0, 10],
  head: [-6, 0, -4],
  armN: [54, 16],
  foreN: [40],
  armF: [62, 14],
  foreF: [34],
  legN: [24, 18],
  shinN: [-86],
  legF: [76, 14],
  shinF: [-90],
});
const up = mix(EASE, {
  hips: [6, 0, 24],
  spine: [10],
  chest: [14, 0, 12],
  head: [30, 0, -14],
  jaw: [-46],
  armN: [96, 60],
  foreN: [44],
  handN: [20],
  armF: [100, 60],
  foreF: [44],
  handF: [20],
});
const yawn = mix(
  EASE,
  {
    hips: [6, 0, 24],
    spine: [10],
    chest: [14, 0, 10],
    head: [40, 0, -8],
    jaw: [-44],
    armN: [140, 44],
    foreN: [84],
    armF: [150, 40],
    foreF: [76],
  },
  { squint: 1 },
);
const beckon = mix(stand, { armN: [62, 14], foreN: [54], handN: [-20], head: [14, 0, -20] });
const count = mix(stand, {
  hips: [-10, 0, 30],
  chest: [-6, 0, 22],
  head: [-6, 12, -10],
  armN: [30, 10],
  foreN: [96],
  armF: [40, 6],
  foreF: [84],
});

export const bear: Breathers = {
  grown: {
    behind: {
      name: 'Досить з нього',
      time: 116,
      mood: [
        [0, 'weary'],
        [44, 'brace'],
        [70, 'rage'],
      ],
      sounds: [
        [4, 'pant'],
        [40, 'grumble'],
        [70, 'growlup'],
      ],
      keys: [
        [0, down],
        [40, down],
        [68, up],
        [96, up],
        [116, EASE],
      ],
      feet: [0.42, -0.36],
      move(t, out) {
        const w = 1 - span(t, [34, 46, 999, 1000]);
        bend(out, 2, 5 * w * Math.sin(t * 0.24));
        bend(out, 3, 2 * span(t, [66, 70, 90, 98]) * Math.sin(t * 1.5));
      },
      gaze: (t) => span(t, [44, 60, 999, 1000]),
      show(k, { t, x }) {
        if (t === 68) {
          k.fx.dust(x, 9, 1.2);
          k.shake = Math.max(k.shake, 0.06);
        }
      },
    },
    ahead: {
      name: 'Позіхає',
      time: 116,
      mood: [
        [0, 'glad'],
        [24, 'weary'],
        [72, 'glad'],
      ],
      sounds: [
        [18, 'yawn'],
        [84, 'huff'],
      ],
      keys: [
        [0, EASE],
        [24, yawn],
        [58, yawn],
        [80, beckon],
        [100, beckon],
        [116, EASE],
      ],
      move(t, out) {
        bend(out, 6, 26 * span(t, [78, 82, 96, 102]) * Math.sin(t * 0.55));
        twist(out, 2, 5 * span(t, [20, 30, 54, 62]) * Math.sin(t * 0.2));
      },
      gaze: (t) => span(t, [66, 78, 999, 1000]),
    },
    even: {
      name: 'Перелічує бджіл',
      time: 116,
      mood: [
        [0, 'keen'],
        [70, 'proud'],
      ],
      sounds: [
        [10, 'knockknock'],
        [30, 'hum'],
        [84, 'huff'],
      ],
      keys: [
        [0, EASE],
        [18, count],
        [72, count],
        [90, stand],
        [116, EASE],
      ],
      move(t, out) {
        const w = span(t, [20, 26, 64, 72]);
        bend(out, 5, 9 * w * Math.sin(t * 0.5));
        bend(out, 3, 3 * w * Math.abs(Math.sin(t * 0.25)));
      },
      gaze: (t) => span(t, [78, 90, 999, 1000]),
      show(k, { t, x, d, size }) {
        if (t === 26) k.fx.swarm(x + d * 0.35 * size, 1.4 * size, 6, 0.7 * size, 1.2, 0.5);
      },
    },
  },
  cub: {
    behind: {
      name: 'Тре лоба',
      time: 112,
      mood: [
        [0, 'awe'],
        [30, 'weary'],
        [76, 'rage'],
      ],
      sounds: [
        [4, 'thud'],
        [34, 'rub'],
        [80, 'honk'],
      ],
      frames: [
        [0, { pitch: 40, br: 48, bl: 48, wide: 14, fr: 30, fl: 30, sq: 0.9 }],
        [26, { pitch: 40, br: 48, bl: 48, wide: 14, fr: 104, fl: 30, nod: -14, shut: 0.8 }],
        [62, { pitch: 40, br: 48, bl: 48, wide: 14, fr: 104, fl: 30, nod: -14, shut: 0.8 }],
        [80, { sq: 1.04, bend: 10, nod: 14, jaw: 0.8, ear: -30, wide: 8 }],
        [96, { bend: 8, nod: 10, jaw: 0.4, ear: -30, wide: 8 }],
        [112, {}],
      ],
      move(t) {
        return { fr: 8 * span(t, [26, 32, 56, 64]) * Math.sin(t * 0.5) };
      },
      show(k, { t, x }) {
        if (t === 4) k.fx.dust(x, 3, 0.6);
      },
    },
    ahead: {
      name: 'Сидить і плескає',
      time: 112,
      mood: [[0, 'glad']],
      sounds: [
        [28, 'clap'],
        [40, 'clap'],
        [52, 'clap'],
        [64, 'clap'],
        [80, 'giggle'],
      ],
      frames: [
        [0, {}],
        [20, { pitch: 42, br: 50, bl: 50, wide: 12, fr: 60, fl: 60, jaw: 0.5, ear: 16 }],
        [86, { pitch: 42, br: 50, bl: 50, wide: 12, fr: 60, fl: 60, jaw: 0.6, ear: 20 }],
        [112, {}],
      ],
      move(t) {
        const w = span(t, [22, 26, 66, 72]),
          a = Math.cos(((t - 28) / 12) * Math.PI * 2);
        return { fr: 16 * w * a, fl: 16 * w * a, nod: 4 * w * a };
      },
    },
    even: {
      name: 'Міряється зростом',
      time: 112,
      mood: [
        [0, 'keen'],
        [40, 'proud'],
      ],
      sounds: [
        [18, 'sniff'],
        [44, 'huff'],
        [82, 'thud'],
      ],
      frames: [
        [0, {}],
        [30, { pitch: 58, bend: 10, br: 10, bl: 10, fr: 50, fl: 50, nod: 10, ear: 10 }],
        [48, { pitch: 66, y: 0.03, bend: 14, br: 4, bl: 4, fr: 100, fl: 50, nod: 20, ear: 20, sq: 1.08 }],
        [74, { pitch: 66, y: 0.03, bend: 14, br: 4, bl: 4, fr: 100, fl: 50, nod: 20, ear: 20, sq: 1.08 }],
        [84, { sq: 0.8, wide: 12, fr: 20, fl: 20, br: 16, bl: 16, jaw: 0.4 }],
        [112, {}],
      ],
      move: (t) => ({ roll: 6 * span(t, [34, 42, 70, 78]) * Math.sin(t * 0.3) }),
      show(k, { t, x }) {
        if (t === 84) k.fx.dust(x, 4, 0.7);
      },
    },
  },
};
