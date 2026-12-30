import { poses } from './poses';
import { mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Habits } from '../../render/habit';

/** He would rather be taken for a statue. The feathers and the sleep give him away. */
const EASE = poses.ease;
const preen = mix(
  EASE,
  { hips: [2, 0, 26], chest: [-4, 6, 20], head: [-46, 14, 42], armN: [44, 58], foreN: [74], handN: [-10] },
  { squint: 0.7 },
);
const under = mix(preen, { chest: [-8, 10, 24], head: [-60, 16, 58], armN: [58, 76] }, { squint: 0.9 });
const fluff = mix(EASE, {
  hips: [0, 0, 22],
  chest: [6, 0, 10],
  head: [12, 0, -14],
  armN: [22, 46],
  foreN: [60],
  armF: [30, 44],
  foreF: [62],
});

const doze = mix(
  EASE,
  {
    hips: [0, 0, 24],
    spine: [-2],
    chest: [2, 0, 10],
    head: [-22, 0, 26],
    armN: [2, 12],
    foreN: [34],
    armF: [8, 12],
    foreF: [36],
    legN: [-1, 2],
    shinN: [-2],
    legF: [66, 8],
    shinF: [-128],
    footF: [20],
  },
  { squint: 0.5, up: 'F' },
);
const asleep = mix(doze, { chest: [-3, 0, 14], head: [-44, 0, 44] }, { squint: 1, up: 'F' });
/** One step before the floor. */
const tip = mix(
  doze,
  {
    hips: [-13, 0, 24],
    chest: [-6, 0, 10],
    head: [18, 0, -10],
    armN: [96, 62],
    foreN: [24],
    armF: [-40, 62],
    foreF: [20],
    legF: [38, 14],
    shinF: [-70],
  },
  { squint: 0, up: 'F' },
);
const statue = mix(EASE, { hips: [3, 0, 20], chest: [10, 0, 10], head: [12, 0, -18] });

const spread = mix(EASE, {
  hips: [2, 0, 34],
  chest: [12, 0, 20],
  head: [16, 0, -20],
  armN: [66, 84],
  foreN: [16],
  handN: [-6],
  armF: [66, 84],
  foreF: [16],
  handF: [-6],
});
const bow = mix(EASE, {
  hips: [-30, 0, 26],
  spine: [-12],
  chest: [-20, 0, 12],
  head: [-14, 0, -10],
  armN: [-20, 72],
  foreN: [14],
  armF: [-10, 72],
  foreF: [14],
  legN: [16, 6],
  shinN: [-14],
  legF: [46, 4],
  shinF: [-20],
});

export const crane: Habits = {
  grown: [
    {
      name: 'Чистить пір’я',
      time: 290,
      mood: [
        [0, 'calm'],
        [214, 'proud'],
      ],
      sounds: [
        [44, 'preen'],
        [88, 'preen'],
        [132, 'preen'],
        [206, 'ruffle'],
      ],
      keys: [
        [0, EASE],
        [38, preen],
        [84, preen],
        [104, under],
        [168, under],
        [196, fluff],
        [236, fluff],
        [290, EASE],
      ],
      move(t, out) {
        // the beak goes down a feather in small bites
        const w = span(t, [38, 48, 164, 180]);
        bend(out, 3, w * (6 * Math.sin(t * 0.14) + 2.4 * Math.sin(t * 0.9)));
        bend(out, 7, w * 5 * Math.sin(t * 0.14 + 0.5));
        const s = span(t, [200, 206, 224, 240]);
        twist(out, 2, 10 * s * Math.sin(t * 0.8));
        twist(out, 3, 12 * s * Math.sin(t * 0.8 - 0.9));
      },
      show(k, { t, mouth: m }) {
        if (t === 92 || t === 150) k.fx.powder(m.x, m.y - 0.05, 0.35, 2, 0.3, '#ffffff', true);
        if (t === 208) k.fx.powder(m.x, m.y - 0.7, 0.2, 9, 0.5, '#f4f8ff', true);
      },
    },
    {
      name: 'Спить на одній нозі',
      time: 400,
      mood: [
        [0, 'calm'],
        [76, 'weary'],
        [262, 'dread'],
        [312, 'proud'],
      ],
      sounds: [
        [110, 'snooze'],
        [186, 'snooze'],
        [264, 'startle'],
        [270, 'ruffle'],
      ],
      feet: [0.05, 0.02],
      keys: [
        [0, EASE],
        [44, doze],
        [100, asleep],
        [240, asleep],
        [258, mix(asleep, { hips: [-9, 0, 24] })],
        [268, tip],
        [290, tip],
        [322, statue],
        [368, statue],
        [400, EASE],
      ],
      move(t, out) {
        const s = span(t, [90, 130, 236, 256]);
        bend(out, 0, 1.6 * s * Math.sin(t * 0.05), 1.8 * s * Math.sin(t * 0.037));
        bend(out, 3, 3 * s * Math.sin(t * 0.083));
        const flap = span(t, [264, 268, 286, 304]);
        for (const i of [4, 7]) bend(out, i, 24 * flap * Math.sin(t * 0.75));
      },
      show(k, { t, x, mouth: m, d }) {
        if (t > 110 && t < 240 && t % 38 === 0) k.fx.wisp({ x: m.x + d * 0.3, y: m.y - 0.05, z: 0.2 }, 2, '#dcefff', d * 0.25, 0.25, 0.07);
        if (t === 270) k.fx.powder(x, 1.5, 0.2, 12, 0.6, '#f4f8ff', true);
      },
    },
    {
      name: 'Вітається з озером',
      time: 260,
      mood: [
        [0, 'proud'],
        [110, 'calm'],
      ],
      sounds: [
        [30, 'unfold'],
        [150, 'unfold'],
      ],
      keys: [
        [0, EASE],
        [52, spread],
        [92, spread],
        [138, bow],
        [182, bow],
        [260, EASE],
      ],
      move(t, out) {
        const s = span(t, [48, 60, 90, 110]);
        for (const i of [4, 7]) bend(out, i, 3 * s * Math.sin(t * 0.11));
      },
      show(k, { t, hand: h }) {
        if (t > 40 && t < 180 && t % 11 === 0) k.fx.fleck(h, 1, '#cfeeff', 0.4);
      },
    },
  ],
  cub: [
    {
      name: 'Вчиться літати',
      time: 230,
      mood: [
        [0, 'keen'],
        [130, 'awe'],
        [176, 'glad'],
      ],
      sounds: [
        [24, 'flap'],
        [62, 'flap'],
        [98, 'flap'],
        [150, 'thud'],
      ],
      frames: [
        [0, {}],
        [20, { sq: 0.78, bend: -10, wing: 0.7 }],
        [34, { y: 0.24, wing: 1, br: -30, bl: -30, nod: 10 }],
        [48, { sq: 0.8, wing: 0.5 }],
        [58, { sq: 0.74, bend: -12, wing: 0.7 }],
        [74, { y: 0.4, wing: 1, br: -36, bl: -36, nod: 14 }],
        [90, { sq: 0.78, wing: 0.5 }],
        [98, { sq: 0.7, bend: -14, wing: 0.8 }],
        [122, { y: 0.66, wing: 1, br: -40, bl: -40, nod: 18, jaw: 0.6 }],
        [138, { y: 0.58, wing: 1, pitch: -26, br: 20, bl: 30, jaw: 0.8 }],
        [150, { pitch: -66, sq: 0.8, wing: 0.9, br: -50, bl: -50, shut: 1, tail: 40 }],
        [180, { pitch: -60, sq: 0.84, wing: 0.7, br: -40, bl: -40, nod: 34, tail: 30 }],
        [206, { sq: 0.86, wing: 0.4 }],
        [230, {}],
      ],
      show(k, { t, x }) {
        if (t === 150) k.fx.powder(x, 0.15, 0.1, 9, 0.5, '#f4f8ff');
      },
    },
    {
      name: 'Клює носом',
      time: 240,
      mood: [
        [0, 'calm'],
        [30, 'weary'],
        [168, 'awe'],
        [204, 'calm'],
      ],
      sounds: [
        [80, 'snooze'],
        [166, 'startle'],
      ],
      frames: [
        [0, {}],
        [44, { nod: -14, sq: 0.95, shut: 0.7, wing: 0.05 }],
        [70, { nod: 2, sq: 0.97, shut: 0.4 }],
        [118, { nod: -30, sq: 0.9, shut: 1, tilt: 10 }],
        [156, { nod: -44, pitch: -16, sq: 0.88, shut: 1, tilt: 14 }],
        [166, { y: 0.2, nod: 20, wing: 1, sq: 1.08, jaw: 0.6, br: -20, bl: -20 }],
        [184, { nod: 14, sq: 1.04, wing: 0.2, look: 26 }],
        [208, { nod: 8, look: -26, wing: 0.05 }],
        [240, {}],
      ],
    },
    {
      // the first real feathers have to be counted every day
      name: 'Лічить пір’їни',
      time: 250,
      mood: [
        [0, 'keen'],
        [120, 'awe'],
        [180, 'proud'],
      ],
      sounds: [
        [40, 'ruffle'],
        [84, 'ruffle'],
        [186, 'flap'],
      ],
      frames: [
        [0, {}],
        [26, { nearUp: 0.62, nearOut: 30, elbow: 30, look: -34, nod: -16, tilt: 10 }],
        [70, { nearUp: 0.66, nearOut: 34, elbow: 34, look: -38, nod: -24, tilt: 16 }],
        [104, { farUp: 0.62, farOut: 30, elbow: 30, look: 34, nod: -16, tilt: -10 }],
        [140, { farUp: 0.66, farOut: 34, elbow: 34, look: 38, nod: -22, tilt: -14 }],
        [168, { sq: 0.86, wing: 0.1, nod: 4 }],
        [186, { sq: 1.12, wing: 1.1, nod: 16, jaw: 0.6 }],
        [216, { sq: 1.08, wing: 1, nod: 14 }],
        [250, {}],
      ],
      move: (t) => ({ nod: 5 * (t > 30 && t < 146 ? Math.sin(t * 0.5) : 0) }),
    },
  ],
};
