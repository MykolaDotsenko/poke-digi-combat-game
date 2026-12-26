import { EASE, mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Habits } from '../../render/habit';

/** He counts those who are not here, and scratches the ear that was torn at the threshold. */
const stand = mix(EASE, {
  hips: [-8, 0, 28],
  chest: [-4, 0, 14],
  head: [18, 0, -14],
  armN: [14, 16],
  foreN: [34],
  armF: [26, 14],
  foreF: [30],
});
const breath = mix(stand, {
  hips: [-18, 0, 26],
  spine: [-14],
  chest: [-12, 0, 12],
  head: [18, 0, -6],
  armN: [6, 26],
  foreN: [48],
  armF: [20, 24],
  foreF: [44],
  legN: [8, 13],
  shinN: [-46],
  legF: [44, 10],
  shinF: [-52],
});
const howl = mix(
  stand,
  {
    hips: [4, 0, 26],
    spine: [8],
    chest: [15, 0, 12],
    head: [50, 0, -10],
    jaw: [-28],
    armN: [-24, 34],
    foreN: [36],
    armF: [-12, 34],
    foreF: [32],
  },
  { squint: 0.9 },
);
const listen = mix(stand, { chest: [2, 0, 12], head: [20, 14, 16] });
const heard = mix(stand, { chest: [4, 0, 12], head: [10, 0, 26], jaw: [-4] });

const low = mix(EASE, {
  hips: [-44, 0, 28],
  spine: [-18],
  chest: [-12, 0, 12],
  head: [26, 0, -10],
  armN: [66, 16],
  foreN: [18],
  armF: [84, 12],
  foreF: [12],
  legN: [36, 14],
  shinN: [-110],
  legF: [100, 10],
  shinF: [-104],
});
const trail = mix(low, { head: [44, 0, 20], chest: [-10, 0, 22] });
const found = mix(stand, { chest: [6, 0, 14], head: [30, 0, -22], armN: [18, 14], foreN: [40] });

const itch = mix(
  EASE,
  {
    hips: [-10, 0, 30],
    spine: [-6],
    chest: [-6, 14, 14],
    head: [2, 30, 6],
    armN: [118, 40],
    foreN: [116],
    legN: [18, 12],
    shinN: [-40],
    legF: [34, 8],
    shinF: [-42],
  },
  { squint: 0.9 },
);

export const wolf: Habits = {
  grown: [
    {
      name: 'Виє і слухає',
      time: 400,
      mood: [
        [0, 'calm'],
        [60, 'proud'],
        [170, 'awe'],
        [250, 'weary'],
        [300, 'keen'],
      ],
      sounds: [
        [56, 'howling'],
        [262, 'answer'],
      ],
      keys: [
        [0, EASE],
        [36, breath],
        [58, howl],
        [140, howl],
        [168, listen],
        [258, listen],
        [282, heard],
        [340, heard],
        [400, EASE],
      ],
      move(t, out) {
        const w = span(t, [56, 66, 130, 148]);
        bend(out, 3, 2.4 * w * Math.sin(t * 0.14));
        twist(out, 3, 14 * span(t, [170, 190, 240, 262]) * Math.sin(t * 0.05));
      },
      show(k, { t, mouth: m, d, x, size }) {
        if (t > 60 && t < 136 && t % 14 === 0) k.fx.howl(m.x, m.y + 0.1, d, 1, 0.9 * size);
        // they are behind him, and he does not turn round
        if (t > 256 && t < 336)
          for (let i = 0; i < 3; i++)
            k.fx.hound(`far${i}`, {
              x: x - d * (0.9 + i * 0.75) * size,
              z: -0.9 - i * 0.35,
              facing: d,
              size: 0.8 * size,
              gone: 0.42 + 0.58 * (1 - span(t, [256, 280, 306, 336])),
              hold: 2,
            });
      },
    },
    {
      name: 'Читає слід',
      time: 300,
      mood: [
        [0, 'keen'],
        [160, 'awe'],
        [210, 'proud'],
      ],
      sounds: [
        [52, 'sniff'],
        [82, 'sniff'],
        [116, 'sniff'],
        [204, 'huff'],
      ],
      feet: [0.4, -0.34],
      keys: [
        [0, EASE],
        [40, low],
        [90, trail],
        [136, low],
        [186, found],
        [246, found],
        [300, EASE],
      ],
      move(t, out) {
        bend(out, 3, 3 * span(t, [44, 54, 124, 136]) * Math.sin(t * 0.55));
      },
      touch: [{ limb: 'armF', to: 'floor', at: () => [0.5, 0.05, -0.2], when: [18, 42, 134, 158] }],
      show(k, { t, x, d, size }) {
        if (t > 60 && t < 180 && t % 12 === 0) k.fx.dusk(x + d * (0.6 + (t - 60) * 0.012) * size, 0.06, 4, 0.7);
      },
    },
    {
      name: 'Чеше порване вухо',
      time: 230,
      mood: [
        [0, 'calm'],
        [40, 'glad'],
        [150, 'weary'],
      ],
      sounds: [
        [48, 'scratch'],
        [84, 'scratch'],
        [120, 'scratch'],
        [170, 'shake'],
      ],
      keys: [
        [0, EASE],
        [38, itch],
        [142, itch],
        [166, mix(stand, { head: [10, 0, 0] })],
        [230, EASE],
      ],
      move(t, out) {
        const w = span(t, [42, 50, 132, 144]),
          s = span(t, [162, 170, 186, 200]);
        bend(out, 3, 3 * w * Math.sin(t * 1.1), 4 * w * Math.sin(t * 1.1));
        bend(out, 10, 6 * w * Math.sin(t * 1.1));
        twist(out, 3, 26 * s * Math.sin(t * 0.95));
        twist(out, 2, 9 * s * Math.sin(t * 0.95 - 0.8));
      },
      touch: [{ limb: 'armN', to: 'eyes', at: (t) => [-0.2, 0.17 + 0.05 * Math.sin(t * 1.1), 0.2], when: [18, 40, 134, 156] }],
    },
  ],
  cub: [
    {
      name: 'Вчиться вити',
      time: 260,
      mood: [
        [0, 'keen'],
        [40, 'proud'],
        [96, 'awe'],
        [140, 'glad'],
      ],
      sounds: [
        [44, 'yip'],
        [92, 'howlet'],
        [178, 'answer'],
      ],
      frames: [
        [0, {}],
        [30, { sq: 0.9, bend: -6, nod: -8 }],
        [44, { bend: 16, nod: 30, jaw: 0.6, sq: 1.04, ear: -20 }],
        [58, { sq: 0.9, bend: -6, nod: -6, tilt: 14 }],
        [80, { sq: 0.84, bend: -10, nod: -14, br: 20, bl: 20 }],
        [92, { bend: 26, nod: 40, jaw: 0.8, sq: 1.08, ear: -40, tail: 20, shut: 1 }],
        [146, { bend: 26, nod: 40, jaw: 0.8, sq: 1.08, ear: -40, tail: 20, shut: 1 }],
        [172, { nod: 8, tilt: 18, ear: 30 }],
        [210, { y: 0, nod: 14, jaw: 0.5, ear: 30, tail: 40 }],
        [260, {}],
      ],
      move(t) {
        return { wag: 34 * span(t, [176, 188, 226, 246]) * Math.sin(t * 0.8), nod: 2 * span(t, [92, 100, 136, 150]) * Math.sin(t * 0.2) };
      },
      show(k, { t, mouth: m, d, size }) {
        if (t === 44) k.fx.howl(m.x, m.y, d, 1, 0.4 * size);
        if (t > 92 && t < 146 && t % 14 === 0) k.fx.howl(m.x, m.y, d, 1, 0.75 * size);
      },
    },
    {
      name: 'Ловить свій хвіст',
      time: 200,
      mood: [
        [0, 'keen'],
        [120, 'glad'],
        [150, 'weary'],
      ],
      sounds: [
        [24, 'yip'],
        [70, 'yip'],
        [134, 'thud'],
        [150, 'pant'],
      ],
      frames: [
        [0, {}],
        [20, { bend: -6, look: 40, nod: 6, tail: 30 }],
        [40, { yaw: 60, look: 44, sq: 0.9, tail: 30, jaw: 0.6 }],
        [130, { yaw: 720, look: 44, sq: 0.9, tail: 30, jaw: 0.6 }],
        [140, { yaw: 720, sq: 0.7, wide: 24, fr: 30, fl: 30, br: 34, bl: 34, jaw: 0.7, tail: -10 }],
        [176, { yaw: 720, sq: 0.78, wide: 18, fr: 24, fl: 24, br: 28, bl: 28, jaw: 0.6 }],
        [200, { yaw: 720 }],
      ],
      move(t) {
        const w = span(t, [30, 40, 126, 134]);
        return { y: 0.05 * w * Math.abs(Math.sin(t * 0.4)), roll: -8 * w };
      },
      show(k, { t, x }) {
        if (t > 44 && t < 128 && t % 16 === 0) k.fx.dust(x, 2, 0.5);
        if (t === 134) k.fx.dust(x, 6, 0.8);
      },
    },
  ],
};
