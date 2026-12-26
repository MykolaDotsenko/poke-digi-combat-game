import { EASE, mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Habits } from '../../render/habit';

/** She reads letters that are not hers, washes, and keeps an eye on everything at once. */
const stand = mix(EASE, {
  hips: [-4, 0, 26],
  spine: [-6],
  chest: [-4, 0, 14],
  head: [12, 0, -12],
  armN: [30, 8],
  foreN: [116],
  handN: [-26],
  armF: [38, 6],
  foreF: [108],
  handF: [-26],
});
const read = mix(stand, {
  chest: [-8, 0, 10],
  head: [-16, 0, -6],
  armN: [58, -4],
  foreN: [96],
  handN: [20],
  armF: [62, -4],
  foreF: [92],
  handF: [20],
});
const caught = mix(stand, {
  hips: [2, 0, 22],
  chest: [6, 0, 8],
  head: [16, 0, 30],
  armN: [-24, 20],
  foreN: [70],
  armF: [-20, 20],
  foreF: [74],
});
const innocent = mix(
  stand,
  { chest: [6, 0, 8], head: [20, 10, 44], armN: [-22, 14], foreN: [40], armF: [-18, 12], foreF: [40] },
  { squint: 0.4 },
);

const low = mix(EASE, {
  hips: [-30, 0, 24],
  spine: [-18],
  chest: [-12, 0, 8],
  head: [30, 0, -8],
  legN: [40, 18],
  shinN: [-124],
  legF: [104, 12],
  shinF: [-118],
  armN: [60, 0],
  foreN: [104],
  armF: [64, 0],
  foreF: [100],
});
const wash = mix(low, { head: [2, 0, -4], armN: [104, 6], foreN: [122], armF: [104, 6], foreF: [122] }, { squint: 1 });
const comb = mix(low, {
  hips: [-22, 0, 34],
  chest: [-8, 0, 40],
  head: [6, 0, 54],
  armN: [10, 36],
  foreN: [80],
  armF: [40, 10],
  foreF: [90],
});

const high = mix(EASE, {
  hips: [6, 0, 30],
  spine: [6],
  chest: [10, 0, 14],
  head: [18, 0, -20],
  armN: [24, 6],
  foreN: [132],
  handN: [-40],
  armF: [30, 6],
  foreF: [128],
  handF: [-40],
  legN: [-4, 8],
  shinN: [-8],
  footN: [-24],
  legF: [12, 6],
  shinF: [-14],
  footF: [-22],
});
const hush = mix(stand, { hips: [-14, 0, 24], chest: [-10, 0, 6], head: [14, 0, 4], jaw: [-10], armN: [84, -14], foreN: [126] });

export const squirrel: Habits = {
  grown: [
    {
      name: 'Читає чужого листа',
      time: 340,
      mood: [
        [0, 'keen'],
        [70, 'glad'],
        [150, 'awe'],
        [206, 'dread'],
        [236, 'calm'],
      ],
      sounds: [
        [34, 'tube'],
        [70, 'rustle'],
        [124, 'giggle'],
        [152, 'gasp'],
        [206, 'rustle'],
        [226, 'tube'],
        [262, 'tsk'],
      ],
      keys: [
        [0, EASE],
        [34, stand],
        [64, read],
        [192, read],
        [208, caught],
        [226, caught],
        [246, innocent],
        [300, innocent],
        [340, EASE],
      ],
      move(t, out) {
        // the eyes run along the lines, and the head with them
        const w = span(t, [66, 74, 186, 196]),
          line = ((t - 66) % 24) / 24;
        twist(out, 3, w * (line < 0.8 ? 11 - 27 * line : -11 + 110 * (line - 0.8)));
        bend(out, 3, w * -Math.min(9, (t - 66) * 0.07));
        bend(out, 2, 2.6 * span(t, [120, 126, 142, 150]) * Math.sin(t * 0.9));
      },
    },
    {
      name: 'Чепуриться',
      time: 320,
      mood: [
        [0, 'calm'],
        [40, 'glad'],
        [250, 'proud'],
      ],
      sounds: [
        [46, 'wash'],
        [88, 'wash'],
        [160, 'brush'],
        [206, 'brush'],
        [258, 'chirr'],
      ],
      feet: [0.36, -0.32],
      keys: [
        [0, EASE],
        [30, low],
        [44, wash],
        [122, wash],
        [150, comb],
        [232, comb],
        [262, stand],
        [292, stand],
        [320, EASE],
      ],
      move(t, out) {
        const w = span(t, [42, 50, 116, 126]),
          c = span(t, [150, 160, 224, 236]);
        bend(out, 5, 13 * w * Math.sin(t * 0.62));
        bend(out, 8, 13 * w * Math.sin(t * 0.62));
        bend(out, 3, 7 * w * Math.sin(t * 0.62 + 0.6));
        bend(out, 4, 16 * c * Math.sin(t * 0.16));
        bend(out, 7, 12 * c * Math.sin(t * 0.16 + 0.8));
      },
      show(k, { t, x, d, size }) {
        if (t > 156 && t < 228 && t % 14 === 0) k.fx.needles(x - d * 0.6 * size, 1.2 * size, 1, 0.8);
      },
    },
    {
      name: 'Має новину',
      time: 300,
      mood: [
        [0, 'calm'],
        [24, 'awe'],
        [96, 'keen'],
        [140, 'glad'],
        [220, 'proud'],
      ],
      sounds: [
        [22, 'gasp'],
        [58, 'tap'],
        [140, 'whisper'],
        [186, 'chitter'],
        [234, 'tsk'],
      ],
      keys: [
        [0, EASE],
        [22, high],
        [94, high],
        [130, hush],
        [214, hush],
        [246, innocent],
        [270, innocent],
        [300, EASE],
      ],
      move(t, out) {
        const w = span(t, [24, 28, 88, 96]),
          n = Math.floor(t / 17) % 4;
        twist(out, 3, w * [34, -26, 12, -44][n]);
        bend(out, 3, 2.6 * span(t, [138, 144, 206, 214]) * Math.sin(t * 0.8));
      },
      gaze: (t) => span(t, [118, 134, 214, 226]),
    },
  ],
  cub: [
    {
      name: 'Губиться у власному хвості',
      time: 240,
      mood: [
        [0, 'glad'],
        [60, 'awe'],
        [120, 'dread'],
        [170, 'glad'],
      ],
      sounds: [
        [30, 'rustle'],
        [74, 'peep'],
        [122, 'peep'],
        [168, 'hop'],
        [190, 'giggle'],
      ],
      frames: [
        [0, {}],
        [30, { sq: 0.72, bend: -26, nod: -30, tail: 84, shut: 1, fr: 40, fl: 40, br: 30, bl: 30 }],
        [66, { sq: 0.72, bend: -26, nod: -30, tail: 84, shut: 1, fr: 40, fl: 40, br: 30, bl: 30 }],
        [78, { sq: 0.8, bend: -10, nod: 4, look: 40, tail: 80, ear: 20 }],
        [100, { sq: 0.8, bend: -10, nod: 4, look: -40, tail: 80, ear: 20 }],
        [124, { yaw: 180, sq: 0.86, look: 20, tail: 70, ear: -30 }],
        [150, { yaw: 360, sq: 0.8, tail: 60 }],
        [168, { yaw: 360, y: 0.42, sq: 1.1, tail: -10, ear: 40, fr: 50, fl: 50, jaw: 0.6 }],
        [182, { yaw: 360, sq: 0.78, tail: 20 }],
        [204, { yaw: 360, pitch: 14, nod: 14, jaw: 0.7, shut: 1 }],
        [240, { yaw: 360 }],
      ],
      move(t) {
        return { wag: 24 * span(t, [184, 192, 220, 234]) * Math.sin(t * 0.8) };
      },
    },
    {
      name: 'Доставляє першу вість',
      time: 230,
      mood: [
        [0, 'proud'],
        [70, 'keen'],
        [120, 'awe'],
        [160, 'glad'],
      ],
      sounds: [
        [18, 'peep'],
        [46, 'hop'],
        [72, 'chitter'],
        [124, 'gasp'],
        [164, 'chitter'],
      ],
      frames: [
        [0, {}],
        [18, { bend: 28, nod: 14, sq: 1.12, ear: 30, fr: 30, fl: 30 }],
        [44, { x: 0.2, y: 0.3, fr: 60, fl: 60, br: -50, bl: -50, tail: -20 }],
        [54, { x: 0.3, sq: 0.8 }],
        [72, { x: 0.3, bend: 26, nod: 10, sq: 1.08, jaw: 0.6, fr: 60, fl: 20 }],
        [90, { x: 0.3, bend: 26, nod: 10, sq: 1.08, jaw: 0.6, fr: 20, fl: 60 }],
        [108, { x: 0.3, bend: 26, nod: 10, sq: 1.08, jaw: 0.6, fr: 60, fl: 20 }],
        // what was it again?
        [124, { x: 0.3, sq: 0.94, nod: 20, tilt: 18, ear: -20 }],
        [150, { x: 0.3, sq: 0.94, nod: 20, tilt: -18, ear: 20 }],
        [166, { x: 0.2, y: 0.24, bend: 20, jaw: 0.8, ear: 40, fr: 70, fl: 70 }],
        [182, { x: 0.1, sq: 0.86, jaw: 0.6 }],
        [230, {}],
      ],
      move(t) {
        return { wag: 26 * span(t, [160, 168, 200, 218]) * Math.sin(t * 0.8), nod: 5 * span(t, [70, 76, 108, 116]) * Math.sin(t * 0.9) };
      },
    },
  ],
};
