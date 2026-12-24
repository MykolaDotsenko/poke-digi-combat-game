import { EASE, mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Habits } from '../../render/habit';

/** She knows a room by its echo, a stranger by the smell, and never enters without a knock, not even her own thoughts. */
const kneel = mix(EASE, {
  hips: [-34, 0, 34],
  spine: [-14],
  chest: [-16, 0, 14],
  head: [4, 0, -4],
  armN: [84, 12],
  foreN: [30],
  armF: [40, 10],
  foreF: [70],
  legN: [62, 16],
  shinN: [-104],
  legF: [104, 12],
  shinF: [-96],
});
const hark = mix(kneel, { chest: [-22, 16, 22], head: [-22, 34, 30], armN: [70, 20], foreN: [44] }, { squint: 1 });
const heard = mix(kneel, { hips: [-26, 0, 32], head: [18, 0, 6], armN: [50, 14], foreN: [90] });

const up = mix(
  EASE,
  {
    hips: [2, 0, 24],
    chest: [8, 0, 10],
    head: [24, 0, 10],
    armN: [26, 8],
    foreN: [96],
    handN: [-40],
    armF: [30, 8],
    foreF: [92],
    handF: [-40],
  },
  { squint: 0.8 },
);
const nearly = mix(up, { chest: [16, 0, 10], head: [34, 0, 0], jaw: [-12] }, { squint: 1 });
const achoo = mix(up, { hips: [-16, 0, 24], chest: [-20, 0, 10], head: [-30, 0, 0], jaw: [-20] }, { squint: 1 });

const wet = mix(
  EASE,
  {
    hips: [-10, 0, 26],
    spine: [-6],
    chest: [-8, 0, 10],
    head: [-6, 0, 0],
    armN: [12, 34],
    foreN: [30],
    armF: [18, 32],
    foreF: [30],
    legN: [18, 12],
    shinN: [-40],
    legF: [34, 10],
    shinF: [-46],
  },
  { squint: 1 },
);

export const desman: Habits = {
  grown: [
    {
      name: 'Слухає підлогу',
      time: 330,
      mood: [
        [0, 'calm'],
        [100, 'keen'],
        [214, 'awe'],
        [246, 'glad'],
      ],
      sounds: [
        [58, 'tap'],
        [74, 'tap'],
        [208, 'answer'],
        [222, 'answer'],
      ],
      feet: [0.34, -0.3],
      keys: [
        [0, EASE],
        [48, kneel],
        [86, kneel],
        [114, hark],
        [204, hark],
        [222, heard],
        [262, heard],
        [330, EASE],
      ],
      move(t, out) {
        bend(out, 3, 2 * span(t, [120, 140, 190, 204]) * Math.sin(t * 0.07));
      },
      touch: [
        {
          limb: 'armN',
          to: 'floor',
          // twice down, then the palm stays and feels
          at: (t) => [0.62, 0.16 + 0.2 * Math.abs(Math.sin(((t - 58) / 16) * Math.PI)) * (t > 42 && t < 90 ? 1 : 0), 0.24],
          when: [22, 48, 200, 226],
        },
      ],
      show(k, { t, x, d }) {
        if (t === 58 || t === 74) k.fx.toll(x + d * 0.66, 0.05, 0.8, 2, true);
        if (t === 208 || t === 222) {
          k.fx.toll(x + d * 0.9, 0.05, 1.5, 3, true);
          k.fx.bubbles(x + d * 0.9, 0.1, 4, 0.25, 0.8);
        }
      },
    },
    {
      name: 'Нюхає повітря',
      time: 240,
      mood: [
        [0, 'calm'],
        [40, 'awe'],
        [126, 'pain'],
        [160, 'awe'],
        [186, 'glad'],
      ],
      sounds: [
        [34, 'sniff'],
        [56, 'sniff'],
        [78, 'sniff'],
        [148, 'sneeze'],
      ],
      keys: [
        [0, EASE],
        [32, up],
        [104, up],
        [140, nearly],
        [148, achoo],
        [162, achoo],
        [188, mix(EASE, { head: [6, 0, 10], armN: [40, 8], foreN: [112] })],
        [240, EASE],
      ],
      move(t, out) {
        const w = span(t, [30, 44, 100, 118]);
        twist(out, 3, 24 * w * Math.sin(t * 0.055));
        bend(out, 3, 3.5 * w * Math.sin(t * 0.57));
      },
      show(k, { t, mouth: m, d }) {
        if (t === 148) k.fx.fleck({ x: m.x + d * 0.35, y: m.y, z: m.z }, 9, '#ffd9ee', 1.6, 7);
      },
    },
    {
      name: 'Обтрушується',
      time: 180,
      mood: [
        [0, 'weary'],
        [98, 'glad'],
      ],
      sounds: [[34, 'shake']],
      keys: [
        [0, EASE],
        [30, wet],
        [94, wet],
        [122, mix(EASE, { chest: [6, 0, 12], head: [8, 0, -6] })],
        [180, EASE],
      ],
      move(t, out) {
        // the wave starts at the nose and leaves by the tail
        const w = span(t, [30, 42, 82, 98]),
          a = t * 0.95;
        twist(out, 3, 34 * w * Math.sin(a));
        twist(out, 2, 20 * w * Math.sin(a - 0.8));
        twist(out, 1, 12 * w * Math.sin(a - 1.5));
        for (const i of [4, 7]) bend(out, i, 0, 9 * w * Math.sin(a - 1.2));
      },
      show(k, { t, core: c, size }) {
        if (t > 36 && t < 92 && t % 2 === 0)
          k.fx.fleck(
            { x: c.x + (Math.random() - 0.5) * 0.5 * size, y: c.y + (Math.random() - 0.2) * 0.8 * size, z: 0.2 },
            3,
            '#ffe3f2',
            3.4 * size,
            9,
            0.024,
          );
      },
    },
  ],
  cub: [
    {
      name: 'Стукає й тікає',
      time: 220,
      mood: [
        [0, 'keen'],
        [64, 'awe'],
        [96, 'dread'],
        [156, 'glad'],
      ],
      sounds: [
        [26, 'tap'],
        [38, 'tap'],
        [96, 'answer'],
        [112, 'thud'],
      ],
      frames: [
        [0, {}],
        [20, { x: 0.1, fr: 80, bend: 6, nod: -10 }],
        [26, { x: 0.1, fr: 20, bend: -8, nod: -18, sq: 0.92 }],
        [32, { x: 0.1, fr: 80, bend: 6, nod: -10 }],
        [38, { x: 0.1, fr: 20, bend: -8, nod: -18, sq: 0.92 }],
        [56, { x: 0.1, bend: -14, nod: -28, tilt: 26, sq: 0.86, tail: 20 }],
        [94, { x: 0.1, bend: -16, nod: -30, tilt: 28, sq: 0.84, tail: 24 }],
        [104, { x: -0.3, y: 0.42, pitch: 22, fr: 60, fl: 60, br: -30, bl: -30, wide: 20, jaw: 0.8, tail: -20 }],
        [113, { x: -0.6, sq: 0.7, fr: 24, fl: 24, wide: 20, nod: 6, tail: 40 }],
        [146, { x: -0.6, sq: 0.8, nod: 0, wide: 12, tail: 30, shut: 0.6 }],
        [186, { x: -0.2, nod: 8, sq: 0.96 }],
        [220, {}],
      ],
      show(k, { t, x, d, size }) {
        if (t === 26 || t === 38) k.fx.toll(x + d * 0.45 * size, 0.04, 0.5 * size + 0.2, 2, true);
        if (t === 96) k.fx.toll(x + d * 0.45 * size, 0.04, 1.3 * size + 0.3, 3, true);
      },
    },
    {
      name: 'Обтрушується',
      time: 140,
      mood: [
        [0, 'weary'],
        [80, 'glad'],
      ],
      sounds: [
        [24, 'shake'],
        [92, 'thud'],
      ],
      frames: [
        [0, {}],
        [20, { sq: 0.92, bend: -8, nod: -10, shut: 1, wide: 12 }],
        [74, { sq: 0.92, bend: -8, nod: -10, shut: 1, wide: 12 }],
        [92, { sq: 0.82, wide: 20, fr: 30, fl: 30, br: 34, bl: 34, pitch: 10 }],
        [112, { sq: 0.88, wide: 16, fr: 20, fl: 20, br: 30, bl: 30, pitch: 10, nod: 10 }],
        [140, {}],
      ],
      move(t) {
        const w = span(t, [20, 30, 66, 78]),
          a = t * 0.95;
        return { look: 40 * w * Math.sin(a), roll: 18 * w * Math.sin(a - 0.9), wag: 60 * w * Math.sin(a - 1.8) };
      },
      show(k, { t, core: c, size }) {
        if (t > 26 && t < 74 && t % 2 === 0)
          k.fx.fleck({ x: c.x, y: c.y + 0.15 * size, z: 0.15 }, 2, '#ffe3f2', 2.6 * size + 0.6, 8, 0.018);
      },
    },
  ],
};
