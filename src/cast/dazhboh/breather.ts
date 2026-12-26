import { mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Breathers } from '../../render/breather';
import { poses } from './poses';

/** Between two rounds: a lost one is a small cloud, a won one is everybody's holiday. */
const { ease, idle, roar, bow } = poses;
const spent = mix(idle, {
  hips: [-26, 0, 22],
  spine: [-12],
  chest: [-14, 0, 8],
  head: [-10, 0, -6],
  armN: [44, 6],
  foreN: [50],
  handN: [10],
  armF: [10, 16],
  foreF: [30],
  legN: [2, 14],
  shinN: [-50],
  legF: [54, 10],
  shinF: [-54],
});
const smooth = mix(idle, {
  hips: [0, 0, 14],
  chest: [6, 0, 6],
  head: [8, 0, -10],
  armF: [70, 0],
  foreF: [112],
  handF: [20],
  armN: [22, 16],
  foreN: [58],
});
const measure = mix(idle, {
  hips: [-8, 0, 6],
  chest: [0, 0, -16],
  head: [10, 0, 14],
  armN: [84, 0],
  foreN: [10],
  handN: [-86],
  armF: [10, 24],
  foreF: [70],
});

const breather: Partial<Breathers> = {
  grown: {
    behind: {
      name: 'Хмарка минула',
      time: 114,
      mood: [
        [0, 'weary'],
        [52, 'keen'],
        [82, 'glad'],
      ],
      sounds: [
        [8, 'pant'],
        [58, 'glint'],
        [88, 'laugh'],
      ],
      keys: [
        [0, spent],
        [40, spent],
        [64, smooth],
        [92, smooth],
        [114, ease],
      ],
      feet: [0.3, -0.28],
      move(t, out) {
        bend(out, 2, 6 * (1 - span(t, [26, 42, 999, 1000])) * Math.sin(t * 0.28));
        // the curl has to lie as it did
        bend(out, 9, 10 * span(t, [62, 68, 84, 92]) * Math.sin(t * 0.5));
      },
      gaze: (t) => span(t, [54, 72, 999, 1000]),
      show(k, { t, x, size }) {
        if (t === 58) k.fx.dawn(x, 1.7 * size, 1.4, 0.6, -0.5);
        if (t > 58 && t < 90 && t % 6 === 0) k.fx.glints(x, 1.6 * size, 1, 1.4);
      },
    },
    ahead: {
      name: 'Княжий уклін',
      time: 114,
      mood: [
        [0, 'glad'],
        [36, 'proud'],
        [84, 'glad'],
      ],
      sounds: [
        [8, 'hail'],
        [44, 'twirl'],
        [90, 'laugh'],
      ],
      keys: [
        [0, ease],
        [14, roar],
        [32, roar],
        [52, bow],
        [78, bow],
        [114, ease],
      ],
      move(t, out) {
        bend(out, 6, 24 * span(t, [10, 16, 30, 38]) * Math.sin(t * 0.55));
        bend(out, 3, 0, 12 * span(t, [54, 60, 72, 80]) * Math.sin(t * 0.2));
      },
      gaze: (t) => span(t, [56, 74, 999, 1000]),
      show(k, { t, x, size }) {
        if (t === 16) k.fx.dawn(x, 2.9 * size, 0.9, 0.4);
      },
    },
    even: {
      name: 'Міряє на око',
      time: 114,
      mood: [
        [0, 'keen'],
        [56, 'strike'],
        [80, 'proud'],
      ],
      sounds: [
        [14, 'twirl'],
        [56, 'glint'],
        [78, 'knock'],
      ],
      keys: [
        [0, ease],
        [22, measure],
        [68, measure],
        [84, poses.guard],
        [98, poses.guard],
        [114, ease],
      ],
      move(t, out) {
        bend(out, 6, 4 * span(t, [22, 28, 60, 68]) * Math.sin(t * 0.18), 5 * span(t, [22, 28, 60, 68]) * Math.cos(t * 0.18));
        twist(out, 2, 2 * Math.sin(t * 0.12));
      },
      gaze: () => 1,
      show(k, { t, x, d, size }) {
        if (t === 56) k.fx.dawn(x + d * 1.9, 1.7 * size, 0.6, 0.35, 0.7);
        if (t === 78) k.fx.shock(x + d * 0.6, 1.4 * size, '#ffd04a', 1, 0.3);
      },
    },
  },
  cub: {
    behind: {
      name: 'Сонце за хмаркою',
      time: 110,
      mood: [
        [0, 'weary'],
        [54, 'awe'],
        [76, 'glad'],
      ],
      sounds: [
        [6, 'tock'],
        [56, 'peep'],
        [80, 'giggle'],
      ],
      frames: [
        [0, { sq: 0.78, nod: -26, wing: 0.05, pitch: 8, shut: 0.6 }],
        [34, { sq: 0.8, nod: -24, wing: 0.05, shut: 0.4 }],
        [56, { sq: 0.98, nod: 10, wing: 0.4, jaw: 0.4 }],
        [74, { y: 0.24, sq: 1.12, nod: 16, wing: 1, jaw: 0.9 }],
        [88, { sq: 0.86, wing: 0.7, jaw: 0.5 }],
        [110, {}],
      ],
      show(k, { t, x }) {
        if (t === 74) k.fx.glints(x, 1, 8, 2.4);
      },
    },
    ahead: {
      name: 'Обіймає повітря',
      time: 110,
      mood: [
        [0, 'glad'],
        [60, 'proud'],
      ],
      sounds: [
        [10, 'giggle'],
        [50, 'peep'],
        [82, 'giggle'],
      ],
      frames: [
        [0, {}],
        [14, { y: 0.26, sq: 1.1, wing: 1, jaw: 0.9, nod: 14 }],
        [28, { sq: 0.82, wing: 0.05, shut: 1, nod: -8 }],
        [54, { sq: 0.86, wing: 0.05, shut: 1, tilt: 14, nod: -4 }],
        [72, { y: 0.26, sq: 1.1, wing: 1, jaw: 0.9, nod: 14 }],
        [86, { sq: 0.86, wing: 0.7, jaw: 0.6 }],
        [110, {}],
      ],
    },
    even: {
      name: 'Кличе на бій',
      time: 110,
      mood: [
        [0, 'keen'],
        [40, 'glad'],
        [80, 'strike'],
      ],
      sounds: [
        [14, 'peep'],
        [36, 'peep'],
        [58, 'peep'],
      ],
      frames: [
        [0, {}],
        [16, { y: 0.14, sq: 1.06, wing: 0.9, jaw: 0.7 }],
        [26, { sq: 0.9, wing: 0.4 }],
        [38, { y: 0.14, sq: 1.06, wing: 0.9, jaw: 0.7 }],
        [48, { sq: 0.9, wing: 0.4 }],
        [60, { y: 0.2, sq: 1.1, wing: 1, jaw: 0.9, nod: 12 }],
        [76, { sq: 0.8, nod: -14, wing: 0.7, wide: 6 }],
        [94, { sq: 0.84, nod: -14, wing: 0.7, wide: 6 }],
        [110, {}],
      ],
    },
  },
};
export default breather;
