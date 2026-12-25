import { EASE, mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Breathers } from '../../render/breather';

/** There is water in her ear, an apology on her tongue, and one more knock in her fists. */
const daze = mix(
  EASE,
  {
    hips: [-14, 0, 28],
    spine: [-6],
    chest: [-8, 8, 14],
    head: [-10, 26, 8],
    armN: [16, 14],
    foreN: [40],
    armF: [20, 12],
    foreF: [40],
    legN: [16, 12],
    shinN: [-34],
    legF: [32, 8],
    shinF: [-38],
  },
  { squint: 0.7 },
);
const tap = mix(daze, { head: [-6, 34, 6], armN: [104, 50], foreN: [122], handN: [-10] }, { squint: 1 });
const set = mix(EASE, {
  hips: [-12, 0, 30],
  chest: [-4, 0, 16],
  head: [10, 0, -10],
  armN: [30, 24],
  foreN: [92],
  armF: [36, 22],
  foreF: [90],
  legN: [14, 14],
  shinN: [-34],
  legF: [34, 12],
  shinF: [-42],
});
const oops = mix(
  EASE,
  { hips: [-6, 0, 30], chest: [-10, 4, 16], head: [-16, 10, 10], armN: [54, 4], foreN: [112], armF: [58, 4], foreF: [108] },
  { squint: 0.3 },
);
const wave = mix(oops, { chest: [0, 0, 18], head: [2, 8, -6], armN: [96, 34], foreN: [84], handN: [10] });
const wide = mix(set, { chest: [2, 0, 16], armN: [58, 50], foreN: [74], armF: [58, 50], foreF: [74] });
const knock = mix(set, { chest: [-8, 0, 14], armN: [62, -2], foreN: [70], armF: [62, -2], foreF: [70] }, { squint: 0.4 });

export const desman: Breathers = {
  grown: {
    behind: {
      name: 'Витрушує воду з вуха',
      time: 116,
      mood: [
        [0, 'weary'],
        [30, 'pain'],
        [74, 'brace'],
      ],
      sounds: [
        [6, 'pant'],
        [38, 'plop'],
        [52, 'plop'],
        [78, 'ruffle'],
      ],
      keys: [
        [0, daze],
        [22, daze],
        [34, tap],
        [64, tap],
        [80, set],
        [116, EASE],
      ],
      feet: [0.32, -0.26],
      move(t, out) {
        const w = span(t, [32, 36, 56, 64]);
        bend(out, 3, 5 * w * Math.max(0, Math.sin((t - 34) * 0.449)), 6 * w * Math.max(0, Math.sin((t - 34) * 0.449)));
        const s = span(t, [76, 80, 92, 102]);
        twist(out, 2, 7 * s * Math.sin(t * 0.95));
        twist(out, 3, 10 * s * Math.sin(t * 0.95 - 0.8));
      },
      touch: [
        {
          limb: 'armN',
          to: 'eyes',
          at: (t) => [-0.04, 0.12 + 0.07 * Math.max(0, Math.sin((t - 34) * 0.449)), 0.26],
          when: [24, 34, 60, 72],
        },
      ],
      gaze: (t) => span(t, [68, 78, 999, 1000]),
      show(k, { t, mouth: m, core: c, d }) {
        if (t === 38 || t === 52) k.fx.spray(m.x - d * 0.2, m.y - 0.05, 5, '#ffe3f2', 0.6, 0.4);
        if (t > 78 && t < 94 && t % 3 === 0) k.fx.spray(c.x, c.y + 0.3, 3, '#ffe3f2', 2.2, 1.2);
      },
    },
    ahead: {
      name: 'Вибачається',
      time: 116,
      mood: [
        [0, 'awe'],
        [48, 'glad'],
      ],
      sounds: [
        [8, 'sniff'],
        [60, 'peep'],
      ],
      keys: [
        [0, EASE],
        [16, oops],
        [44, oops],
        [58, wave],
        [90, wave],
        [116, EASE],
      ],
      move(t, out) {
        const w = span(t, [56, 62, 82, 92]);
        bend(out, 4, 0, 12 * w * Math.sin(t * 0.42));
        twist(out, 1, 4 * Math.sin(t * 0.12));
      },
      touch: [
        { limb: 'armN', to: 'eyes', at: () => [0.24, -0.16, 0.08], when: [6, 18, 40, 52] },
        { limb: 'armF', to: 'eyes', at: () => [0.24, -0.16, -0.08], when: [6, 18, 72, 90] },
      ],
      gaze: () => 0.7,
    },
    even: {
      name: 'Стукає кулаками',
      time: 116,
      mood: [
        [0, 'keen'],
        [56, 'strike'],
      ],
      sounds: [
        [28, 'tap'],
        [44, 'tap'],
        [64, 'answer'],
      ],
      keys: [
        [0, set],
        [20, wide],
        [28, knock],
        [36, wide],
        [44, knock],
        [54, wide],
        [64, knock],
        [92, knock],
        [116, EASE],
      ],
      touch: [
        { limb: 'armN', to: 'chest', at: (t) => [0.5, 0, fists(t)], when: [10, 24, 88, 100] },
        { limb: 'armF', to: 'chest', at: (t) => [0.5, 0, -fists(t)], when: [10, 24, 88, 100] },
      ],
      gaze: () => 1,
      show(k, { t, x, hand: h, size }) {
        if (t === 28 || t === 44) k.fx.toll(h.x, h.y, 0.5 * size, 2);
        if (t === 64) {
          k.fx.toll(h.x, h.y, 1.1 * size, 3);
          k.fx.toll(x, 0.04, 1.4 * size, 3, true);
        }
      },
    },
  },
  cub: {
    behind: {
      name: 'Мотає головою',
      time: 112,
      mood: [
        [0, 'weary'],
        [70, 'brace'],
      ],
      sounds: [
        [4, 'thud'],
        [30, 'shake'],
        [84, 'tap'],
      ],
      frames: [
        [0, { sq: 0.8, wide: 18, fr: 28, fl: 28, br: 32, bl: 32, pitch: 10 }],
        [24, { sq: 0.86, wide: 14, fr: 20, fl: 20, br: 28, bl: 28, pitch: 8, tilt: 20 }],
        [32, { sq: 0.92, shut: 1, wide: 12 }],
        [62, { sq: 0.92, shut: 1, wide: 12 }],
        [78, { fr: 76, bend: 6, nod: -4 }],
        [84, { fr: 16, bend: -8, nod: -10, sq: 0.9 }],
        [112, {}],
      ],
      move(t) {
        const w = span(t, [28, 34, 56, 66]),
          s = span(t, [4, 10, 20, 28]);
        return {
          look: 34 * w * Math.sin(t * 0.95),
          roll: 14 * w * Math.sin(t * 0.95 - 0.9) + 8 * s * Math.sin(t * 0.3),
          wag: 40 * w * Math.sin(t * 0.95 - 1.8),
        };
      },
      show(k, { t, x, d, core: c, size }) {
        if (t > 32 && t < 60 && t % 3 === 0) k.fx.spray(c.x, c.y + 0.15 * size, 2, '#ffe3f2', 1.8, 0.8);
        if (t === 84) k.fx.toll(x + d * 0.3, 0.04, 0.6, 2, true);
      },
    },
    ahead: {
      name: 'Барабанить',
      time: 112,
      mood: [[0, 'glad']],
      sounds: [
        [20, 'tap'],
        [30, 'tap'],
        [40, 'tap'],
        [50, 'tap'],
        [76, 'giggle'],
      ],
      frames: [
        [0, {}],
        [14, { sq: 0.94, bend: -4, nod: -6 }],
        [58, { sq: 0.94, bend: -4, nod: -6, jaw: 0.3 }],
        [74, { pitch: 12, nod: 14, jaw: 0.7, shut: 1, br: 16, bl: 16 }],
        [94, { pitch: 12, nod: 14, jaw: 0.6, shut: 1, br: 16, bl: 16 }],
        [112, {}],
      ],
      move(t) {
        const w = span(t, [12, 18, 52, 60]),
          a = Math.sin((t - 15) * 0.314);
        return {
          fr: 50 * w * Math.max(0, a),
          fl: 50 * w * Math.max(0, -a),
          roll: 5 * w * a,
          sq: 0.02 * span(t, [72, 76, 90, 98]) * Math.sin(t * 0.9),
        };
      },
      show(k, { t, x, d }) {
        if (t === 20 || t === 30 || t === 40 || t === 50) k.fx.toll(x + d * 0.3, 0.04, 0.45, 2, true);
      },
    },
    even: {
      name: 'Нюхає перемогу',
      time: 112,
      mood: [
        [0, 'awe'],
        [58, 'keen'],
      ],
      sounds: [
        [14, 'sniff'],
        [34, 'sniff'],
        [66, 'tap'],
        [76, 'tap'],
      ],
      frames: [
        [0, {}],
        [14, { nod: 22, bend: 10, look: 16, sq: 1.02 }],
        [36, { nod: 24, bend: 12, look: -10, sq: 1.02 }],
        [56, { sq: 0.86, bend: -8, nod: 6, tail: -14 }],
        [62, { fr: 70, bend: 4, nod: 2 }],
        [66, { fr: 14, bend: -8, nod: 2, sq: 0.9 }],
        [72, { fr: 70, bend: 4, nod: 2 }],
        [76, { fr: 14, bend: -8, nod: 2, sq: 0.9 }],
        [94, { sq: 0.88, bend: -8, nod: 8, tail: -16 }],
        [112, {}],
      ],
      show(k, { t, x, d }) {
        if (t === 66 || t === 76) k.fx.toll(x + d * 0.3, 0.04, t === 66 ? 0.5 : 0.8, 2, true);
      },
    },
  },
};
/** Half the distance between the two fists: three times they meet. */
function fists(t: number) {
  const near = Math.max(span(t, [24, 28, 29, 35]), span(t, [40, 44, 45, 52]), span(t, [58, 64, 90, 98]));
  return 0.34 - 0.26 * near;
}
