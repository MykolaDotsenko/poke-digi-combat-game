import { mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Habits } from '../../render/habit';
import { poses } from './poses';

/** Alone he is exactly as he is in company, only the company is missing, and he looks around for it. */
const ease = poses.ease,
  stand = poses.idle;
const mirror = mix(stand, {
  hips: [0, 0, 12],
  chest: [6, 0, 2],
  head: [6, 0, 6],
  armF: [84, 10],
  foreF: [40],
  handF: [-20],
  armN: [10, 18],
  foreN: [50],
});
const upHigh = mix(mirror, { head: [28, 0, 0], armF: [112, 14], foreF: [22] });
const polish = mix(stand, {
  hips: [-6, 0, 10],
  chest: [-8, 0, 0],
  head: [-12, 0, 4],
  armF: [44, -8],
  foreF: [84],
  armN: [46, -10],
  foreN: [80],
  handN: [30],
});
const admire = mix(polish, { chest: [2, 0, 0], head: [4, 14, 4], armF: [70, -6], foreF: [60] });
const wave = mix(ease, { chest: [6, 0, 4], head: [14, 0, -4], armF: [150, 24], foreF: [24], handF: [10] });
const hush = mix(stand, { hips: [-10, 0, 20], chest: [-6, 0, 16], head: [-4, 0, -18], armF: [60, 4], foreF: [60] });

const habits: Partial<Habits> = {
  grown: [
    {
      name: 'Пускає зайчика',
      time: 320,
      mood: [
        [0, 'keen'],
        [120, 'awe'],
        [196, 'glad'],
      ],
      sounds: [
        [40, 'glint'],
        [92, 'glint'],
        [150, 'whistle'],
        [214, 'laugh'],
      ],
      keys: [
        [0, ease],
        [30, mirror],
        [108, mirror],
        [140, upHigh],
        [214, upHigh],
        [250, mirror],
        [320, ease],
      ],
      move(t, out) {
        const w = span(t, [30, 44, 230, 250]);
        // the shield turns a little, and the spot of light runs half a street
        bend(out, 9, 12 * w * Math.sin(t * 0.09), 10 * w * Math.cos(t * 0.07));
        bend(out, 3, 5 * w * Math.sin(t * 0.09 - 0.6), 8 * w * Math.sin(t * 0.07));
        bend(out, 2, 3 * span(t, [212, 218, 240, 250]) * Math.abs(Math.sin(t * 0.3)));
      },
      show(k, { t, x, d, size }) {
        const w = t > 40 && t < 240;
        if (w && t % 3 === 0)
          k.fx.fleck(
            { x: x + d * (1.7 + 0.7 * Math.sin(t * 0.07)), y: (1.5 + (t > 120 ? 0.9 : 0) + 0.5 * Math.cos(t * 0.09)) * size, z: 0.2 },
            2,
            '#fff0b0',
            0.8,
            2,
          );
      },
    },
    {
      name: 'Полірує щит',
      time: 300,
      mood: [
        [0, 'calm'],
        [160, 'proud'],
        [226, 'glad'],
      ],
      sounds: [
        [34, 'knock'],
        [150, 'glint'],
        [228, 'laugh'],
      ],
      keys: [
        [0, ease],
        [32, polish],
        [140, polish],
        [166, admire],
        [246, admire],
        [300, ease],
      ],
      move(t, out) {
        const w = span(t, [30, 42, 132, 146]);
        bend(out, 5, 9 * w * Math.sin(t * 0.3));
        bend(out, 6, 9 * w * Math.cos(t * 0.3));
        // left cheek; right cheek; both are excellent
        const v = span(t, [170, 178, 236, 246]);
        bend(out, 3, 0, 16 * v * Math.sin((t - 170) * 0.09));
      },
      show(k, { t, x, d, size }) {
        if (t === 150) k.fx.dawn(x + d * 0.5, 1.45 * size, 0.8, 0.4, 0.7);
      },
    },
    {
      name: 'Вітається з усіма',
      time: 300,
      mood: [
        [0, 'glad'],
        [110, 'keen'],
        [170, 'glad'],
      ],
      sounds: [
        [26, 'hail'],
        [96, 'laugh'],
        [176, 'hail'],
      ],
      keys: [
        [0, ease],
        [26, wave],
        [92, wave],
        [122, hush],
        [156, hush],
        [180, wave],
        [240, wave],
        [300, ease],
      ],
      move(t, out) {
        const w = span(t, [24, 32, 84, 94]) + span(t, [178, 186, 230, 240]);
        bend(out, 8, 22 * w * Math.sin(t * 0.26));
        bend(out, 3, 3 * w * Math.sin(t * 0.13), 14 * w * Math.sin(t * 0.045));
        twist(out, 2, 5 * w * Math.sin(t * 0.045));
      },
      gaze: (t) => span(t, [118, 130, 156, 170]),
    },
  ],
  cub: [
    {
      name: 'Будить сусідів',
      time: 240,
      mood: [
        [0, 'glad'],
        [100, 'keen'],
        [150, 'glad'],
      ],
      sounds: [
        [24, 'peep'],
        [48, 'peep'],
        [154, 'giggle'],
      ],
      frames: [
        [0, {}],
        [18, { sq: 0.8, wing: 0.2, nod: -6 }],
        [26, { y: 0.34, sq: 1.12, wing: 1, jaw: 0.9, nod: 16 }],
        [40, { sq: 0.82, wing: 0.5 }],
        [50, { y: 0.34, sq: 1.12, wing: 1, jaw: 0.9, nod: 16, look: 30 }],
        [64, { sq: 0.86, wing: 0.4 }],
        [100, { nod: 4, tilt: 24, look: 28, wing: 0.2 }],
        [134, { nod: 4, tilt: -24, look: -28, wing: 0.2 }],
        [156, { y: 0.2, sq: 1.08, wing: 1, jaw: 0.8, nod: 12, shut: 0.6 }],
        [174, { sq: 0.88, wing: 0.7, jaw: 0.5 }],
        [240, {}],
      ],
      show(k, { t, x }) {
        if (t === 26 || t === 50) k.fx.glints(x, 1, 5, 2);
      },
    },
    {
      name: 'Доганяє зайчика',
      time: 250,
      mood: [
        [0, 'keen'],
        [130, 'awe'],
        [180, 'glad'],
      ],
      sounds: [
        [30, 'peep'],
        [96, 'tock'],
        [186, 'giggle'],
      ],
      frames: [
        [0, {}],
        [24, { sq: 0.8, nod: -16, look: 20, wing: 0.1, wide: 4 }],
        [54, { sq: 0.78, nod: -16, look: -20, wing: 0.1, wide: 4 }],
        [80, { sq: 0.7, nod: -10, wing: 0.7 }],
        [92, { x: 0.3, y: 0.3, pitch: -30, wing: 1, jaw: 0.5 }],
        [104, { x: 0.36, sq: 0.68, pitch: -10, nod: -12, wing: 0.2 }],
        [150, { x: 0.3, sq: 0.86, nod: -24, wing: 0.1, tilt: 14 }],
        [184, { x: 0.12, sq: 1.08, nod: 16, wing: 1, jaw: 0.8, shut: 0.7 }],
        [206, { sq: 0.94, wing: 0.7, jaw: 0.5 }],
        [250, {}],
      ],
      show(k, { t, x, d }) {
        if (t > 14 && t < 92 && t % 4 === 0)
          k.fx.fleck({ x: x + d * (0.9 + 0.3 * Math.sin(t * 0.12)), y: 0.12, z: 0.3 }, 2, '#fff0b0', 0.6, 2);
      },
    },
  ],
};
export default habits;
