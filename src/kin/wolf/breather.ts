import { EASE, mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Breathers } from '../../render/breather';

/** Behind, he shakes it off like water. Ahead, he does not come nearer. When all is even, he shows his teeth. */
const worn = mix(EASE, {
  hips: [-22, 0, 26],
  spine: [-12],
  chest: [-10, 0, 10],
  head: [4, 0, 0],
  armN: [30, 14],
  foreN: [30],
  armF: [38, 12],
  foreF: [26],
  legN: [20, 13],
  shinN: [-52],
  legF: [48, 10],
  shinF: [-58],
});
const shaken = mix(worn, { hips: [-14, 0, 24], head: [10, 0, 0], armN: [14, 34], foreN: [24], armF: [18, 32], foreF: [24] }, { squint: 1 });
const up = mix(EASE, {
  hips: [-10, 0, 28],
  chest: [2, 0, 14],
  head: [24, 0, -16],
  armN: [30, 24],
  foreN: [70],
  armF: [44, 20],
  foreF: [62],
  legN: [4, 13],
  shinN: [-36],
  legF: [44, 10],
  shinF: [-50],
});
const watch = mix(EASE, {
  hips: [-10, 0, 34],
  spine: [-8],
  chest: [-6, 0, 20],
  head: [22, 0, -34],
  armN: [10, 14],
  foreN: [24],
  armF: [22, 12],
  foreF: [22],
  legN: [2, 13],
  shinN: [-28],
  legF: [36, 9],
  shinF: [-40],
});
const nod = mix(watch, { head: [8, 0, -34], chest: [-10, 0, 20] });
const bare = mix(EASE, {
  hips: [-30, 0, 28],
  spine: [-16],
  chest: [-12, 0, 16],
  head: [38, 0, -24],
  jaw: [-14],
  armN: [40, 30],
  foreN: [54],
  handN: [-24],
  armF: [70, 24],
  foreF: [44],
  handF: [-24],
  legN: [0, 15],
  shinN: [-66],
  legF: [66, 10],
  shinF: [-72],
});

export const wolf: Breathers = {
  grown: {
    behind: {
      name: 'Струшує з себе',
      time: 116,
      mood: [
        [0, 'weary'],
        [30, 'pain'],
        [70, 'rage'],
      ],
      sounds: [
        [4, 'pant'],
        [34, 'ruffle'],
        [74, 'growl'],
      ],
      keys: [
        [0, worn],
        [26, worn],
        [36, shaken],
        [62, shaken],
        [78, up],
        [116, EASE],
      ],
      feet: [0.4, -0.34],
      move(t, out) {
        const w = span(t, [32, 38, 56, 66]);
        twist(out, 3, 30 * w * Math.sin(t * 0.95));
        twist(out, 2, 16 * w * Math.sin(t * 0.95 - 0.8));
        twist(out, 1, 8 * w * Math.sin(t * 0.95 - 1.5));
      },
      gaze: (t) => span(t, [66, 78, 999, 1000]),
      show(k, { t, core: c }) {
        if (t > 34 && t < 62 && t % 3 === 0) k.fx.dusk(c.x, c.y + 0.2, 3, 3);
      },
    },
    ahead: {
      name: 'Чекає, доки встане',
      time: 116,
      mood: [
        [0, 'proud'],
        [40, 'calm'],
      ],
      sounds: [
        [12, 'huff'],
        [66, 'hop'],
      ],
      keys: [
        [0, EASE],
        [20, watch],
        [56, watch],
        [68, nod],
        [82, watch],
        [116, EASE],
      ],
      move(t, out) {
        bend(out, 2, 1.6 * Math.sin(t * 0.13));
      },
      gaze: () => 1,
    },
    even: {
      name: 'Шкірить ікла',
      time: 116,
      mood: [
        [0, 'keen'],
        [26, 'rage'],
      ],
      sounds: [
        [24, 'growl'],
        [78, 'huff'],
      ],
      keys: [
        [0, EASE],
        [28, bare],
        [88, bare],
        [116, EASE],
      ],
      feet: [0.46, -0.4],
      move(t, out) {
        const w = span(t, [24, 32, 78, 92]);
        bend(out, 2, 1.4 * w * Math.sin(t * 1.3));
        bend(out, 6, 14 * w * Math.sin(t * 0.3));
        bend(out, 9, 14 * w * Math.sin(t * 0.3 + 1.6));
      },
      gaze: () => 1,
      show(k, { t, x, d }) {
        if (t === 40 || t === 58) k.fx.dust(x + d * 0.3, 3, 0.6);
      },
    },
  },
  cub: {
    behind: {
      name: 'Зализує лапу',
      time: 112,
      mood: [
        [0, 'weary'],
        [64, 'brace'],
      ],
      sounds: [
        [8, 'whine'],
        [34, 'lick'],
        [48, 'lick'],
        [82, 'yip'],
      ],
      frames: [
        [0, { sq: 0.82, wide: 10, br: 30, bl: 30, pitch: 10 }],
        [22, { sq: 0.86, br: 30, bl: 30, pitch: 12, fr: 60, nod: -26, bend: -8, ear: -40 }],
        [58, { sq: 0.86, br: 30, bl: 30, pitch: 12, fr: 60, nod: -26, bend: -8, ear: -40 }],
        [74, { bend: 6, nod: 4, ear: 10 }],
        [84, { bend: 12, nod: 12, jaw: 0.7, fr: 24, ear: -30 }],
        [112, {}],
      ],
      move(t) {
        return { nod: 5 * span(t, [24, 30, 54, 60]) * Math.sin(t * 0.45) };
      },
    },
    ahead: {
      name: 'Припадає на лапи',
      time: 112,
      mood: [[0, 'glad']],
      sounds: [
        [18, 'yip'],
        [44, 'yip'],
        [70, 'hop'],
      ],
      frames: [
        [0, {}],
        [16, { pitch: -20, bend: -6, nod: 22, fr: 66, fl: 66, br: -8, bl: -8, tail: 50, jaw: 0.6, sq: 0.9 }],
        [66, { pitch: -20, bend: -6, nod: 22, fr: 66, fl: 66, br: -8, bl: -8, tail: 50, jaw: 0.6, sq: 0.9 }],
        [76, { y: 0.3, x: 0.05, pitch: 8, fr: 40, fl: 40, br: -40, bl: -40, ear: 40 }],
        [86, { sq: 0.8, wide: 14 }],
        [112, {}],
      ],
      move(t) {
        return { wag: 44 * span(t, [14, 22, 60, 72]) * Math.sin(t * 0.85) };
      },
    },
    even: {
      name: 'Гарчить басом',
      time: 112,
      mood: [
        [0, 'keen'],
        [22, 'rage'],
        [70, 'awe'],
      ],
      sounds: [
        [24, 'growlet'],
        [70, 'sneeze'],
      ],
      frames: [
        [0, {}],
        [20, { sq: 0.86, bend: -8, nod: 8, jaw: 0.3, ear: -50, wide: 12, tail: 40 }],
        [60, { sq: 0.86, bend: -8, nod: 8, jaw: 0.3, ear: -50, wide: 12, tail: 40 }],
        [70, { bend: -16, nod: -26, jaw: 0.6, shut: 1, sq: 0.84 }],
        [80, { nod: 10, tilt: 12, ear: 30 }],
        [112, {}],
      ],
      move(t) {
        return { roll: 1.6 * span(t, [20, 26, 54, 62]) * Math.sin(t * 1.6) };
      },
    },
  },
};
