import { mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Habits } from '../../render/habit';
import { poses } from './poses';

/** Alone she works; it is hard to say where the work ends and the thinking begins. */
const { ease, idle } = poses;
/** Drawn up over the head, and let down to the knee. */
const high = mix(idle, {
  chest: [6, 0, 24],
  head: [20, 0, -26],
  armN: [130, 24],
  foreN: [30],
  handN: [-30],
  armF: [50, 6],
  foreF: [80],
});
const down = mix(idle, { chest: [-4, 0, 14], head: [-12, 0, -16], armN: [0, 18], foreN: [20], handN: [-10], armF: [86, 8], foreF: [60] });
/** Something is written on the thread. */
const read = mix(idle, {
  hips: [-2, 0, 18],
  chest: [-2, 0, 4],
  head: [-14, 0, 2],
  armN: [58, 20],
  foreN: [76],
  handN: [-50],
  armF: [58, 16],
  foreF: [76],
  handF: [-10],
});
const far = mix(read, { chest: [6, 0, -6], head: [12, 0, 10] });
const sew = mix(idle, {
  hips: [-6, 0, 16],
  chest: [-8, 0, 0],
  head: [-20, 0, 8],
  armF: [48, -8],
  foreF: [74],
  handF: [30],
  armN: [52, -6],
  foreN: [84],
  handN: [-40],
});
const smooth = mix(sew, { chest: [2, 0, 0], head: [-2, 0, 4], armF: [66, -4], foreF: [40] });

const habits: Partial<Habits> = {
  grown: [
    {
      name: 'Пряде',
      time: 340,
      mood: [
        [0, 'calm'],
        [200, 'glad'],
        [270, 'calm'],
      ],
      sounds: [
        [36, 'hum'],
        [96, 'lull'],
        [170, 'hum'],
        [236, 'lull'],
      ],
      keys: [
        [0, ease],
        [44, high],
        [96, down],
        [150, high],
        [204, down],
        [258, high],
        [340, ease],
      ],
      move(t, out) {
        const w = span(t, [24, 44, 280, 310]);
        bend(out, 6, 8 * w * Math.sin(t * 0.5), 8 * w * Math.cos(t * 0.5));
        bend(out, 3, 3 * w * Math.sin(t * 0.06), 5 * w * Math.sin(t * 0.045));
        twist(out, 2, 4 * w * Math.sin(t * 0.06));
      },
    },
    {
      name: 'Читає нитку',
      time: 320,
      mood: [
        [0, 'keen'],
        [130, 'awe'],
        [196, 'glad'],
      ],
      sounds: [
        [40, 'pluck'],
        [84, 'pluck'],
        [136, 'harp'],
        [206, 'laugh'],
      ],
      keys: [
        [0, ease],
        [34, read],
        [122, read],
        [146, far],
        [190, far],
        [214, read],
        [262, read],
        [320, ease],
      ],
      move(t, out) {
        const w = span(t, [30, 44, 118, 130]);
        // finger by finger along the thread
        bend(out, 7, 0, 9 * w * Math.sin(t * 0.07));
        bend(out, 3, 0, 12 * w * Math.sin(t * 0.07 - 0.3));
        bend(out, 9, 8 * w * Math.abs(Math.sin(t * 0.14)));
      },
      show(k, { t, x, d, size }) {
        if (t === 136) k.fx.stitch(x + d * 0.7, 1.5 * size, 0.4, 0.6);
      },
    },
    {
      name: 'Вузлик на згадку',
      time: 300,
      mood: [
        [0, 'keen'],
        [120, 'calm'],
        [186, 'glad'],
      ],
      sounds: [
        [52, 'pluck'],
        [98, 'pluck'],
        [146, 'knot'],
      ],
      keys: [
        [0, ease],
        [32, sew],
        [144, sew],
        [170, smooth],
        [240, smooth],
        [300, ease],
      ],
      move(t, out) {
        const w = span(t, [30, 40, 132, 146]);
        // needle in, and the long way out
        bend(out, 4, 12 * w * Math.max(0, Math.sin(t * 0.137)), 18 * w * Math.max(0, Math.sin(t * 0.137)));
        bend(out, 5, -30 * w * Math.max(0, Math.sin(t * 0.137)));
        const v = span(t, [172, 180, 226, 238]);
        bend(out, 5, 8 * v * Math.sin(t * 0.2));
      },
    },
  ],
  cub: [
    {
      name: 'Рахує стібки',
      time: 250,
      mood: [
        [0, 'keen'],
        [150, 'awe'],
        [184, 'glad'],
      ],
      sounds: [
        [30, 'tock'],
        [60, 'tock'],
        [90, 'tock'],
        [186, 'giggle'],
      ],
      frames: [
        [0, {}],
        [20, { nod: -18, tilt: 12, wing: 0.1 }],
        [32, { nod: -24, tilt: 12, wing: 0.4 }],
        [46, { nod: -16, tilt: 0, wing: 0.1 }],
        [62, { nod: -24, tilt: 0, wing: 0.4 }],
        [76, { nod: -16, tilt: -12, wing: 0.1 }],
        [92, { nod: -24, tilt: -12, wing: 0.4 }],
        [150, { nod: 16, look: 24, wing: 0.2, sq: 1.04 }],
        [186, { nod: 6, sq: 1.06, wing: 0.9, jaw: 0.7, shut: 0.5 }],
        [210, { sq: 0.92, wing: 0.5 }],
        [250, {}],
      ],
    },
    {
      name: 'Розмотується',
      time: 240,
      mood: [
        [0, 'calm'],
        [60, 'glad'],
        [140, 'awe'],
        [196, 'glad'],
      ],
      sounds: [
        [28, 'peep'],
        [132, 'tock'],
        [200, 'giggle'],
      ],
      frames: [
        [0, {}],
        [22, { sq: 0.82, yaw: -30, wing: 0.1 }],
        [64, { y: 0.06, sq: 1.08, yaw: 360, wing: 1, jaw: 0.6 }],
        [104, { y: 0.03, sq: 1.02, yaw: 660, wing: 0.9, jaw: 0.4 }],
        [130, { sq: 0.8, yaw: 720, tilt: 18, wing: 0.6, wide: 8, nod: -10 }],
        [160, { sq: 0.86, yaw: 720, tilt: -16, wing: 0.5, wide: 8, nod: 6 }],
        [200, { sq: 1.02, yaw: 720, nod: 12, wing: 0.7, jaw: 0.6, shut: 0.6 }],
        [240, { yaw: 720 }],
      ],
      show(k, { t, x }) {
        if (t > 30 && t < 110 && t % 5 === 0) k.fx.fluff(x, 0.7, 1, 2);
      },
    },
  ],
};
export default habits;
