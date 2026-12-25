import { poses } from './poses';
import { mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Breathers } from '../../render/breather';

/** Losing is information, winning is a nap. Only the last round gets both wings. */
const EASE = poses.ease;
const droop = mix(
  EASE,
  {
    hips: [-16, 0, 26],
    spine: [-10],
    chest: [-14, 0, 12],
    head: [-22, 0, -2],
    armN: [16, 30],
    foreN: [30],
    armF: [24, 28],
    foreF: [30],
    legN: [16, 8],
    shinN: [-30],
    legF: [30, 6],
    shinF: [-36],
  },
  { squint: 0.6 },
);
const fluff = mix(droop, {
  hips: [-4, 0, 24],
  spine: [0],
  chest: [6, 0, 10],
  head: [8, 0, -10],
  armN: [24, 48],
  foreN: [60],
  armF: [32, 46],
  foreF: [62],
});
const stare = mix(EASE, {
  hips: [4, 0, 24],
  chest: [12, 0, 12],
  head: [16, 0, -18],
  armN: [-8, 20],
  foreN: [30],
  armF: [4, 18],
  foreF: [30],
});

const doze = mix(
  EASE,
  { hips: [0, 0, 26], chest: [2, 0, 12], head: [-30, 0, 20], legN: [-1, 2], shinN: [-2], legF: [66, 8], shinF: [-128], footF: [20] },
  { squint: 1, up: 'F' },
);
const peek = mix(doze, { head: [-6, 6, -10] }, { squint: 0.35, up: 'F' });

const bow = mix(EASE, {
  hips: [-26, 0, 26],
  spine: [-12],
  chest: [-14, 0, 12],
  head: [-12, 0, -8],
  armN: [10, 40],
  foreN: [40],
  armF: [18, 38],
  foreF: [40],
});
const open = mix(EASE, {
  hips: [0, 0, 32],
  chest: [12, 0, 18],
  head: [14, 0, -18],
  jaw: [-10],
  armN: [70, 86],
  foreN: [14],
  handN: [-6],
  armF: [70, 86],
  foreF: [14],
  handF: [-6],
});

export const crane: Breathers = {
  grown: {
    behind: {
      name: 'Струшує поразку',
      time: 116,
      mood: [
        [0, 'weary'],
        [40, 'pain'],
        [72, 'brace'],
      ],
      sounds: [
        [8, 'pant'],
        [38, 'ruffle'],
      ],
      keys: [
        [0, droop],
        [28, droop],
        [40, fluff],
        [62, fluff],
        [78, stare],
        [100, stare],
        [116, EASE],
      ],
      move(t, out) {
        const s = span(t, [36, 42, 58, 68]);
        bend(out, 2, 4 * (1 - span(t, [26, 36, 999, 1000])) * Math.sin(t * 0.28));
        twist(out, 2, 10 * s * Math.sin(t * 0.95));
        twist(out, 3, 14 * s * Math.sin(t * 0.95 - 0.8));
      },
      gaze: (t) => span(t, [66, 78, 999, 1000]),
      show(k, { t, x, core: c }) {
        if (t > 38 && t < 62 && t % 6 === 0) k.fx.powder(c.x + (Math.random() - 0.5) * 0.6, c.y + 0.3, 0.15, 3, 0.4, '#f4f8ff', true);
        if (t === 78) k.fx.powder(x, 0.1, 0.1, 4, 0.4);
      },
    },
    ahead: {
      name: 'Дрімає',
      time: 116,
      mood: [
        [0, 'calm'],
        [66, 'keen'],
        [88, 'calm'],
      ],
      sounds: [
        [14, 'snooze'],
        [72, 'peck'],
      ],
      keys: [
        [0, doze],
        [60, doze],
        [70, peek],
        [90, peek],
        [102, doze],
        [116, EASE],
      ],
      move(t, out) {
        bend(out, 3, 5 * span(t, [10, 20, 50, 62]) * Math.sin(t * 0.09));
      },
      gaze: (t) => span(t, [60, 72, 88, 98]),
      show(k, { t, mouth: m, d }) {
        if (t === 30 || t === 46) k.fx.wisp({ x: m.x + d * 0.08, y: m.y + 0.04, z: m.z }, 2, '#eaf6ff', d * 0.25, 0.3, 0.07);
      },
    },
    even: {
      name: 'Розгортає крила',
      time: 116,
      mood: [
        [0, 'calm'],
        [46, 'strike'],
      ],
      sounds: [
        [40, 'unfold'],
        [62, 'startle'],
      ],
      keys: [
        [0, EASE],
        [22, bow],
        [40, bow],
        [58, open],
        [94, open],
        [116, EASE],
      ],
      move(t, out) {
        const w = span(t, [58, 64, 84, 98]);
        bend(out, 4, 5 * w * Math.sin(t * 0.22));
        bend(out, 7, 5 * w * Math.sin(t * 0.22));
      },
      gaze: (t) => span(t, [40, 52, 999, 1000]),
      show(k, { t, x, core: c }) {
        if (t === 56) {
          k.fx.powder(x, 0.12, 0.15, 14, 0.9);
          k.fx.shock(c.x, 0.05, '#d8f2ff', 1.4, 0.45, true);
        }
        if (t > 56 && t < 92 && t % 7 === 0) k.fx.powder(c.x + (Math.random() - 0.5) * 1.6, c.y + 0.6, 0.1, 2, 0.3, '#f4f8ff', true);
      },
    },
  },
  cub: {
    behind: {
      name: 'Встає так, ніби так і було',
      time: 112,
      mood: [
        [0, 'pain'],
        [34, 'awe'],
        [66, 'brace'],
      ],
      sounds: [
        [10, 'peep'],
        [34, 'ruffle'],
        [70, 'peck'],
      ],
      frames: [
        [0, { sq: 0.72, bend: -16, nod: -20, shut: 1, wing: 0.7, wide: 14, br: 30, bl: 30 }],
        [24, { sq: 0.74, bend: -16, nod: -14, shut: 0.6, wing: 0.6, wide: 14, br: 30, bl: 30 }],
        [36, { sq: 1.02, bend: 8, nod: 6, wing: 0.5 }],
        [58, { sq: 1, bend: 6, nod: 4, wing: 0.4 }],
        [72, { sq: 1.04, bend: 14, nod: 14, look: 30, shut: 0.5 }],
        [94, { sq: 1.04, bend: 14, nod: 14, look: 30, shut: 0.5 }],
        [112, {}],
      ],
      move(t) {
        const w = span(t, [32, 38, 54, 62]);
        return { roll: 12 * w * Math.sin(t * 1.05), wag: 40 * w * Math.sin(t * 1.05 - 1) };
      },
      show(k, { t, x }) {
        if (t === 36 || t === 44 || t === 52) k.fx.powder(x, 0.3, 0.15, 4, 0.4, '#f4f8ff', true);
      },
    },
    ahead: {
      name: 'Майже літає',
      time: 112,
      mood: [
        [0, 'keen'],
        [20, 'glad'],
        [80, 'proud'],
      ],
      sounds: [
        [14, 'flap'],
        [44, 'flap'],
        [78, 'thud'],
      ],
      frames: [
        [0, { sq: 0.82, bend: -8, wing: 0.5 }],
        [18, { y: 0.24, wing: 1, bend: 12, nod: 10, br: -24, bl: -24, jaw: 0.4 }],
        [34, { y: 0.1, wing: 0.8, bend: 8 }],
        [50, { y: 0.36, wing: 1, bend: 14, nod: 14, br: -30, bl: -30, jaw: 0.6 }],
        [68, { y: 0.3, wing: 1, bend: 12, nod: 14, br: -30, bl: -30, jaw: 0.6 }],
        [78, { sq: 0.72, wing: 0.4, wide: 12, br: 20, bl: 20 }],
        [92, { sq: 1.02, bend: 14, nod: 14, wing: 0.2 }],
        [112, {}],
      ],
      show(k, { t, x }) {
        if (t === 14 || t === 78) k.fx.powder(x, 0.1, 0.1, 7, 0.6);
      },
    },
    even: {
      name: 'Лякає',
      time: 112,
      mood: [
        [0, 'keen'],
        [40, 'rage'],
        [84, 'awe'],
      ],
      sounds: [
        [40, 'startle'],
        [84, 'peep'],
      ],
      frames: [
        [0, {}],
        [26, { sq: 0.76, bend: -14, nod: 6, wing: 0.1 }],
        [42, { sq: 1.14, bend: 16, nod: 6, wing: 1, wide: 14, jaw: 0.9, x: 0.14 }],
        [76, { sq: 1.12, bend: 16, nod: 6, wing: 1, wide: 14, jaw: 0.8, x: 0.14 }],
        [88, { sq: 0.96, wing: 0.3, tilt: 18, x: 0.08 }],
        [112, {}],
      ],
      move: (t) => ({ roll: 5 * span(t, [42, 48, 70, 78]) * Math.sin(t * 0.8) }),
      show(k, { t, x }) {
        if (t === 42) k.fx.powder(x, 0.12, 0.15, 12, 0.8);
      },
    },
  },
};
