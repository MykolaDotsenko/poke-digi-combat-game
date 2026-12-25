import { EASE, mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Breathers } from '../../render/breather';

/** She is out of breath and would rather bite than admit it. */
const spent = mix(
  EASE,
  {
    hips: [-30, 0, 30],
    spine: [-12],
    chest: [-10, 0, 14],
    head: [2, 0, -6],
    jaw: [-16],
    armN: [44, 16],
    foreN: [34],
    armF: [50, 12],
    foreF: [30],
    legN: [26, 12],
    shinN: [-44],
    legF: [40, 8],
    shinF: [-46],
  },
  { squint: 0.4 },
);
const hiss = mix(spent, {
  hips: [-18, 0, 34],
  spine: [-4],
  chest: [-2, 0, 18],
  head: [22, 0, -14],
  jaw: [-26],
  armN: [18, 34],
  foreN: [84],
  handN: [-24],
  armF: [36, 30],
  foreF: [78],
  handF: [-24],
});
/** Light on her toes, one paw calls. */
const bounce = mix(EASE, {
  hips: [-6, 0, 34],
  chest: [-2, 0, 20],
  head: [4, 0, -18],
  armN: [34, 14],
  foreN: [96],
  armF: [40, 12],
  foreF: [92],
  legN: [12, 10],
  shinN: [-34],
  legF: [30, 8],
  shinF: [-42],
});
const call = mix(bounce, { chest: [2, 0, 24], head: [12, 8, -12], armN: [82, 10], foreN: [22], handN: [34] });
const curl = mix(call, { foreN: [62], handN: [-52] });
const charge = mix(bounce, {
  hips: [-20, 0, 30],
  spine: [-6],
  chest: [-10, 0, 12],
  head: [14, 0, -10],
  armN: [44, 4],
  foreN: [104],
  armF: [50, 4],
  foreF: [100],
});
const flare = mix(charge, {
  hips: [-10, 0, 30],
  chest: [8, 0, 14],
  head: [18, 0, -14],
  jaw: [-20],
  armN: [-6, 46],
  foreN: [70],
  armF: [6, 44],
  foreF: [70],
});

export const lynx: Breathers = {
  grown: {
    behind: {
      name: 'Відсапується',
      time: 116,
      mood: [
        [0, 'weary'],
        [70, 'rage'],
      ],
      sounds: [
        [6, 'pant'],
        [38, 'pant'],
        [74, 'spit'],
      ],
      keys: [
        [0, spent],
        [64, spent],
        [76, hiss],
        [100, hiss],
        [116, EASE],
      ],
      feet: [0.34, -0.26],
      move(t, out) {
        const w = 1 - span(t, [60, 72, 999, 1000]);
        bend(out, 2, 5 * w * Math.sin(t * 0.36));
        bend(out, 1, 2 * w * Math.sin(t * 0.36 - 0.5));
        twist(out, 3, 5 * (1 - w) * Math.sin(t * 1.5) * span(t, [74, 80, 92, 104]));
      },
      gaze: (t) => span(t, [62, 74, 999, 1000]),
      show(k, { t, x, core: c }) {
        if (t > 74 && t < 100 && t % 5 === 0) k.fx.fleck({ x: c.x, y: c.y + 0.3, z: 0.1 }, 3, '#ffe66b', 1.8);
        if (t === 75) k.fx.dust(x, 3, 0.6);
      },
    },
    ahead: {
      name: 'Манить лапою',
      time: 116,
      mood: [
        [0, 'keen'],
        [34, 'proud'],
      ],
      sounds: [
        [12, 'hop'],
        [28, 'hop'],
        [62, 'mew'],
        [84, 'hop'],
      ],
      keys: [
        [0, bounce],
        [34, bounce],
        [48, call],
        [57, curl],
        [66, call],
        [75, curl],
        [88, bounce],
        [116, bounce],
      ],
      move(t, out) {
        const h = Math.abs(Math.sin((t - 4) * 0.196)),
          w = 1 - 0.65 * span(t, [38, 48, 76, 88]);
        out.lift += 0.07 * h * w;
        bend(out, 2, 2 * h * w);
        twist(out, 1, 6 * w * Math.sin(t * 0.098));
      },
      gaze: () => 1,
      show(k, { t, x }) {
        if (t === 12 || t === 28 || t === 92) k.fx.dust(x, 1, 0.4);
      },
    },
    even: {
      name: 'Збирає грозу',
      time: 116,
      mood: [
        [0, 'keen'],
        [58, 'rage'],
      ],
      sounds: [
        [8, 'static'],
        [32, 'static'],
        [60, 'crackle'],
      ],
      keys: [
        [0, bounce],
        [22, charge],
        [54, charge],
        [64, flare],
        [92, flare],
        [116, bounce],
      ],
      move(t, out) {
        const w = span(t, [20, 40, 54, 58]),
          s = span(t, [60, 64, 80, 96]);
        twist(out, 2, 1.6 * w * Math.sin(t * 2.1));
        bend(out, 3, 2 * s * Math.sin(t * 1.7));
      },
      gaze: () => 1,
      show(k, { t, x, core: c, hand: h }) {
        if (t > 14 && t < 58 && t % 5 === 0) k.fx.fleck({ x: h.x, y: h.y, z: h.z + 0.05 }, 2, '#ffe66b', 1.2);
        if (t === 60) {
          k.fx.shock(c.x, 0.05, '#ffe66b', 1.3, 0.4, true);
          k.fx.fleck({ x: c.x, y: c.y, z: 0.2 }, 18, '#fff3b0', 3.2);
          k.fx.dust(x, 4, 0.8);
        }
      },
    },
  },
  cub: {
    behind: {
      name: 'Пирхає',
      time: 112,
      mood: [
        [0, 'weary'],
        [44, 'rage'],
      ],
      sounds: [
        [8, 'ruffle'],
        [50, 'thud'],
        [62, 'thud'],
        [76, 'spit'],
      ],
      frames: [
        [0, { sq: 0.84, bend: -12, nod: -18, ear: 26, tail: 20 }],
        [34, { sq: 0.84, bend: -12, nod: -18, ear: 26, tail: 20, shut: 1 }],
        [46, { sq: 0.98, bend: 4, nod: 2, ear: -20 }],
        [70, { sq: 0.94, bend: -4, nod: 0, ear: -30, tail: -20 }],
        [78, { sq: 1.04, bend: 14, nod: 10, ear: -46, tail: -40, jaw: 0.9, wide: 14, x: 0.12 }],
        [96, { sq: 1.04, bend: 14, nod: 10, ear: -46, tail: -40, jaw: 0.7, wide: 14, x: 0.12 }],
        [112, {}],
      ],
      move(t) {
        const w = span(t, [6, 12, 28, 36]),
          s = span(t, [46, 50, 66, 70]);
        return {
          look: 26 * w * Math.sin(t * 0.9),
          roll: 8 * w * Math.sin(t * 0.9 - 0.6),
          fr: 40 * s * Math.max(0, Math.sin((t - 46) * 0.52)),
        };
      },
      show(k, { t, x, d }) {
        if (t === 50 || t === 62) k.fx.dust(x + d * 0.2, 1, 0.4);
      },
    },
    ahead: {
      name: 'Скаче довкола себе',
      time: 112,
      mood: [
        [0, 'glad'],
        [70, 'proud'],
      ],
      sounds: [
        [10, 'hop'],
        [30, 'hop'],
        [50, 'hop'],
        [76, 'mew'],
      ],
      frames: [
        [0, { sq: 0.86 }],
        [12, { y: 0.24, yaw: 120, tail: -30, jaw: 0.4, fr: 30, fl: 30, br: -30, bl: -30 }],
        [21, { sq: 0.84, yaw: 150 }],
        [32, { y: 0.24, yaw: 250, tail: -30, jaw: 0.4, fr: 30, fl: 30, br: -30, bl: -30 }],
        [41, { sq: 0.84, yaw: 280 }],
        [52, { y: 0.28, yaw: 350, tail: -30, jaw: 0.5, fr: 30, fl: 30, br: -30, bl: -30 }],
        [62, { sq: 0.8, yaw: 360, wide: 10 }],
        [74, { yaw: 360, bend: 12, nod: 14, tail: -34, jaw: 0.5, ear: -14 }],
        [96, { yaw: 360, bend: 12, nod: 14, tail: -34, ear: -14, shut: 0.7 }],
        [112, { yaw: 360 }],
      ],
      show(k, { t, x }) {
        if (t === 21 || t === 41 || t === 62) k.fx.dust(x, 1, 0.4);
      },
    },
    even: {
      name: 'Готується стрибнути',
      time: 112,
      mood: [[0, 'keen']],
      sounds: [
        [24, 'static'],
        [64, 'static'],
      ],
      frames: [
        [0, {}],
        [18, { sq: 0.78, bend: -18, nod: 14, ear: -24, tail: -30, fr: 30, fl: 26, br: 16, bl: 16 }],
        [94, { sq: 0.76, bend: -20, nod: 16, ear: -30, tail: -36, fr: 34, fl: 30, br: 16, bl: 16 }],
        [112, {}],
      ],
      move(t) {
        const w = span(t, [22, 34, 86, 96]);
        return {
          roll: 7 * w * Math.sin(t * 0.62),
          wag: 34 * w * Math.sin(t * 0.31),
          br: 9 * w * Math.sin(t * 0.62),
          bl: -9 * w * Math.sin(t * 0.62),
        };
      },
      show(k, { t, core: c }) {
        if (t > 24 && t < 92 && t % 9 === 0) k.fx.fleck({ x: c.x, y: c.y + 0.15, z: 0.1 }, 2, '#ffe66b', 1.1);
      },
    },
  },
};
