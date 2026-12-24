import { EASE, mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Habits } from '../../render/habit';

/** A furnace with good manners: warms his own hands first, lets the steam off aside, and blushes in smoke. */
const cup = mix(EASE, {
  hips: [-2, 0, 30],
  chest: [-6, 0, 10],
  head: [-16, 0, -4],
  armN: [44, 4],
  foreN: [98],
  armF: [50, 4],
  foreF: [94],
});
const blow = mix(cup, { chest: [-9, 0, 10], head: [-20, 0, -4], jaw: [-15] });

const shy = mix(
  EASE,
  { hips: [-3, 0, 34], chest: [-6, 4, 18], head: [-22, 8, 20], armN: [120, 62], foreN: [138], armF: [2, 8], foreF: [30] },
  { squint: 0.35 },
);

const sag = mix(EASE, {
  hips: [-14, 0, 26],
  spine: [-10],
  chest: [-18, 0, 10],
  head: [-8, 0, -8],
  armN: [10, 26],
  foreN: [22],
  armF: [20, 24],
  foreF: [22],
});
const vent = mix(
  EASE,
  {
    hips: [4, 0, 28],
    spine: [6],
    chest: [14, 0, 10],
    head: [20, 0, -6],
    jaw: [-22],
    armN: [-26, 34],
    foreN: [44],
    armF: [-14, 32],
    foreF: [44],
  },
  { squint: 0.8 },
);

export const drake: Habits = {
  grown: [
    {
      name: 'Гріє долоні',
      time: 280,
      mood: [
        [0, 'calm'],
        [96, 'glad'],
      ],
      sounds: [
        [46, 'warm'],
        [106, 'rub'],
        [138, 'rub'],
        [186, 'warm'],
      ],
      keys: [
        [0, EASE],
        [32, cup],
        [46, blow],
        [84, blow],
        [98, cup],
        [172, cup],
        [186, blow],
        [224, blow],
        [280, EASE],
      ],
      move(t, out) {
        bend(out, 2, 1.5 * Math.sin(t * 0.1));
        twist(out, 2, 3 * span(t, [96, 108, 160, 172]) * Math.sin(t * 0.42));
      },
      touch: [
        {
          limb: 'armN',
          to: 'eyes',
          at: (t) => [0.52 + 0.05 * span(t, [96, 108, 160, 172]) * Math.sin(t * 0.42), -0.3, 0.09],
          when: [8, 32, 236, 266],
        },
        {
          limb: 'armF',
          to: 'eyes',
          at: (t) => [0.52 - 0.05 * span(t, [96, 108, 160, 172]) * Math.sin(t * 0.42), -0.3, -0.09],
          when: [8, 32, 236, 266],
        },
      ],
      show(k, { t, mouth: m, hand: h }) {
        const on = (t > 48 && t < 86) || (t > 188 && t < 226),
          at = { x: m.x + (h.x - m.x) * 0.5, y: m.y + (h.y - m.y) * 0.5, z: Math.max(m.z, h.z) },
          palm = { x: h.x, y: h.y + 0.06, z: h.z + 0.05 };
        if (on && t % 4 === 0) k.fx.wisp(at, 1, '#ffb066', 0, -0.35, 0.05);
        if (on && t % 5 === 0) k.fx.fleck(palm, 2, '#ff9a3c', 0.5);
        if (t > 60 && t < 240 && t % 14 === 0) k.fx.fleck(palm, 1, '#ffd27a', 0.4);
      },
    },
    {
      name: 'Соромиться',
      time: 250,
      mood: [
        [0, 'awe'],
        [26, 'weary'],
        [120, 'glad'],
      ],
      sounds: [
        [50, 'scratch'],
        [72, 'scratch'],
        [96, 'puff'],
        [160, 'puff'],
      ],
      keys: [
        [0, EASE],
        [34, shy],
        [130, shy],
        [150, mix(shy, { head: [-12, 6, -8] })],
        [196, mix(shy, { head: [-20, 8, 26] })],
        [250, EASE],
      ],
      move(t, out) {
        const w = span(t, [40, 48, 96, 110]);
        bend(out, 3, 2.5 * w * Math.sin(t * 0.55));
        twist(out, 1, 4 * Math.sin(t * 0.045));
      },
      touch: [
        {
          limb: 'armN',
          to: 'eyes',
          at: (t) => [-0.36 + 0.03 * Math.sin(t * 0.55), -0.3 + 0.07 * span(t, [40, 48, 200, 212]) * Math.sin(t * 0.55), 0.3],
          when: [8, 36, 204, 236],
        },
      ],
      show(k, { t, mouth: m, d }) {
        // the smoke gives him away
        if (((t > 96 && t < 122) || (t > 160 && t < 182)) && t % 3 === 0)
          k.fx.wisp({ x: m.x - d * 0.34, y: m.y - 0.06, z: m.z + 0.3 }, 1, '#8b7f86', -d * 1.1, 0.3, 0.05);
      },
    },
    {
      name: 'Випускає жар',
      time: 230,
      mood: [
        [0, 'weary'],
        [84, 'proud'],
      ],
      sounds: [
        [28, 'grumble'],
        [82, 'steam'],
        [160, 'ruffle'],
      ],
      keys: [
        [0, EASE],
        [40, sag],
        [66, sag],
        [86, vent],
        [140, vent],
        [164, mix(sag, { hips: [-6, 0, 26], chest: [-8, 0, 10] })],
        [230, EASE],
      ],
      move(t, out) {
        const r = span(t, [82, 90, 126, 142]);
        bend(out, 2, 1.6 * r * Math.sin(t * 1.3));
        const s = span(t, [158, 164, 184, 200]);
        twist(out, 2, 9 * s * Math.sin(t * 0.62));
        twist(out, 3, 12 * s * Math.sin(t * 0.62 - 0.9));
      },
      show(k, { t, core: c, d, size }) {
        // the plates along his back open like the lids of a kettle
        if (t > 84 && t < 140 && t % 2 === 0)
          k.fx.wisp(
            { x: c.x - d * (0.34 + Math.random() * 0.12) * size, y: c.y + (Math.random() - 0.35) * 0.9 * size, z: -0.45 },
            1,
            '#e8dcd6',
            -d * 0.8,
            1.5,
            0.13 * size,
          );
        if (t > 84 && t < 140 && t % 6 === 0) k.fx.fleck({ x: c.x - d * 0.4 * size, y: c.y + 0.4 * size, z: 0 }, 2, '#ff8a3c', 1);
      },
    },
  ],
  cub: [
    {
      name: 'Чхає димом',
      time: 170,
      mood: [
        [0, 'awe'],
        [60, 'pain'],
        [84, 'awe'],
        [120, 'glad'],
      ],
      sounds: [
        [24, 'sniff'],
        [44, 'sniff'],
        [72, 'sneeze'],
      ],
      frames: [
        [0, {}],
        [26, { nod: 16, bend: 8, look: 6, shut: 0.5 }],
        [44, { nod: 24, bend: 14, sq: 1.04, jaw: 0.4, shut: 0.7 }],
        [66, { nod: 38, bend: 22, sq: 1.08, jaw: 0.7, shut: 1, pitch: 8 }],
        [73, { nod: -34, bend: -20, sq: 0.8, jaw: 0.9, shut: 1, pitch: -10, x: -0.2, tail: 30, fr: 20, fl: 20 }],
        [84, { nod: 10, sq: 0.96, y: 0.16, x: -0.34, fr: 30, fl: 30, br: -20, bl: -20, ear: 20 }],
        [96, { x: -0.3, sq: 0.9, nod: 4 }],
        [134, { x: -0.16, nod: -8, tilt: 18 }],
        [170, {}],
      ],
      show(k, { t, mouth: m, d, size }) {
        if (t === 73) {
          k.fx.wisp({ x: m.x + d * 0.1, y: m.y, z: m.z }, 7, '#8b7f86', d * 1.8, 0.4, 0.16 * size);
          k.fx.fleck({ x: m.x + d * 0.12, y: m.y, z: m.z }, 9, '#ff9a3c', 1.8);
        }
        if (t > 90 && t < 130 && t % 9 === 0) k.fx.wisp({ x: m.x + d * 0.08, y: m.y + 0.05, z: m.z }, 1, '#a59aa0', 0, 0.5, 0.07);
      },
    },
    {
      name: 'Гріє черевце',
      time: 220,
      mood: [
        [0, 'calm'],
        [40, 'glad'],
      ],
      sounds: [
        [30, 'thud'],
        [60, 'coo'],
        [130, 'coo'],
      ],
      frames: [
        [0, {}],
        [20, { sq: 0.8, bend: -10, roll: 20 }],
        [42, { pitch: 180, roll: 8, fr: 40, fl: 34, br: -20, bl: -26, wide: 16, sq: 0.92, shut: 1, jaw: 0.2 }],
        [172, { pitch: 180, roll: -8, fr: 40, fl: 34, br: -20, bl: -26, wide: 16, sq: 0.92, shut: 1, jaw: 0.2 }],
        [198, { pitch: 360, sq: 0.84, bend: -8 }],
        [220, { pitch: 360 }],
      ],
      move(t) {
        const w = span(t, [40, 56, 156, 172]),
          a = Math.sin(t * 0.16);
        return { fr: 22 * w * a, fl: -22 * w * a, br: -20 * w * a, bl: 20 * w * a, roll: 12 * w * Math.sin(t * 0.08), wag: 20 * w * a };
      },
      show(k, { t, core: c }) {
        if (t > 60 && t < 170 && t % 12 === 0) k.fx.wisp({ x: c.x, y: c.y + 0.25, z: 0.1 }, 1, '#ffcf9e', 0, 0.6, 0.08);
      },
    },
  ],
};
