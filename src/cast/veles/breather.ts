import { mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Breathers } from '../../render/breather';
import { poses } from './poses';

/** Between two rounds: he never looks as if he had been hit; he looks as if he had been thinking. */
const { ease, rests } = poses;
const bow = mix(rests, {
  hips: [-24, 0, 24],
  chest: [-22, 0, 8],
  head: [-16, 0, -4],
  legN: [6, 14],
  shinN: [-54],
  legF: [50, 10],
  shinF: [-60],
});
const rise = mix(poses.idle, {
  hips: [2, 0, 18],
  chest: [6, 0, 12],
  head: [14, 0, -16],
  armN: [30, 22],
  foreN: [70],
  handN: [10],
  armF: [20, 34],
  foreF: [60],
});
const palm = mix(poses.idle, { chest: [2, 0, 22], head: [-6, 0, -18], armF: [58, 0], foreF: [78], handF: [30] });
const pocket = mix(poses.idle, { chest: [-2, 0, 22], head: [10, 0, -22], armF: [6, 6], foreF: [96] });
const wag = mix(poses.idle, { hips: [-10, 0, 20], chest: [-4, 0, 14], head: [14, 8, -16], armF: [84, 4], foreF: [64], handF: [0] });

const breather: Partial<Breathers> = {
  grown: {
    behind: {
      name: 'Росте наново',
      time: 116,
      mood: [
        [0, 'weary'],
        [50, 'keen'],
        [84, 'glad'],
      ],
      sounds: [
        [8, 'pant'],
        [52, 'creak'],
        [88, 'chuckle'],
      ],
      keys: [
        [0, bow],
        [42, bow],
        [74, rise],
        [100, rise],
        [116, ease],
      ],
      feet: [0.3, -0.26],
      move(t, out) {
        bend(out, 2, 5 * (1 - span(t, [30, 46, 999, 1000])) * Math.sin(t * 0.24));
      },
      gaze: (t) => span(t, [52, 72, 999, 1000]),
      show(k, { t, x }) {
        if (t === 52) k.fx.thicket(x, 0.6, 0.55);
        if (t > 52 && t < 92 && t % 6 === 0) k.fx.leaves(x, 0.6, 2, 2.4);
      },
    },
    ahead: {
      name: 'Ховає здобич',
      time: 116,
      mood: [
        [0, 'keen'],
        [44, 'proud'],
        [72, 'glad'],
      ],
      sounds: [
        [10, 'pluck'],
        [48, 'snort'],
        [76, 'chuckle'],
      ],
      keys: [
        [0, ease],
        [16, palm],
        [44, palm],
        [62, pocket],
        [92, pocket],
        [116, ease],
      ],
      move(t, out) {
        // tosses something small and bright on his palm
        bend(out, 8, 9 * span(t, [14, 18, 38, 44]) * Math.sin(t * 0.36));
        bend(out, 8, 6 * span(t, [62, 66, 82, 88]) * Math.sin(t * 0.8));
      },
      gaze: (t) => 0.9 * span(t, [56, 66, 999, 1000]),
      show(k, { t, x, d, size }) {
        if (t > 12 && t < 46 && t % 4 === 0) k.fx.fleck({ x: x + d * 0.62, y: 1.62 * size, z: 0.3 }, 2, '#d8f59a', 0.9, 3);
      },
    },
    even: {
      name: 'Остання загадка',
      time: 116,
      mood: [
        [0, 'calm'],
        [24, 'keen'],
        [70, 'strike'],
      ],
      sounds: [
        [12, 'tock'],
        [40, 'hum'],
        [78, 'tock'],
      ],
      keys: [
        [0, ease],
        [12, rests],
        [24, rests],
        [40, wag],
        [68, wag],
        [82, rests],
        [98, rests],
        [116, ease],
      ],
      move(t, out) {
        bend(out, 9, 14 * span(t, [36, 42, 62, 70]) * Math.sin(t * 0.4));
        bend(out, 4, -6 * (span(t, [8, 11, 13, 16]) + span(t, [74, 77, 79, 82])));
        twist(out, 2, 1.5 * Math.sin(t * 0.1));
      },
      gaze: () => 1,
      show(k, { t, x, d }) {
        if (t === 12 || t === 78) k.fx.shock(x + d * 0.4, 0.05, '#b6ee5c', t === 78 ? 1.8 : 0.8, 0.35, true);
      },
    },
  },
  cub: {
    behind: {
      name: 'Поправляє гриба',
      time: 112,
      mood: [
        [0, 'weary'],
        [60, 'keen'],
      ],
      sounds: [
        [6, 'tock'],
        [40, 'creak'],
        [70, 'peep'],
      ],
      frames: [
        [0, { sq: 0.8, pitch: 10, nod: -22, tilt: 18, wing: 0.1 }],
        [28, { sq: 0.88, nod: -14, tilt: 22, wing: 0.7 }],
        [48, { sq: 0.94, nod: -4, tilt: -10, wing: 0.9 }],
        [66, { sq: 1.04, nod: 10, wing: 0.6, jaw: 0.5 }],
        [90, { nod: 8, wing: 0.3 }],
        [112, {}],
      ],
      show(k, { t, x }) {
        if (t === 48) k.fx.leaves(x, 0.9, 4, 1.4);
      },
    },
    ahead: {
      name: 'Питає, хто переміг',
      time: 112,
      mood: [
        [0, 'keen'],
        [56, 'awe'],
        [76, 'glad'],
      ],
      sounds: [
        [12, 'peep'],
        [42, 'peep'],
        [80, 'giggle'],
      ],
      frames: [
        [0, {}],
        [12, { tilt: 22, look: 26, jaw: 0.5 }],
        [40, { tilt: -22, look: -26, jaw: 0.5 }],
        [60, { nod: 6, sq: 1.08, wide: 4 }],
        [80, { y: 0.2, sq: 1.08, wing: 1, jaw: 0.9, nod: 14 }],
        [92, { sq: 0.88, wing: 0.6, jaw: 0.5 }],
        [112, {}],
      ],
    },
    even: {
      name: 'Думає дуже сильно',
      time: 112,
      mood: [
        [0, 'keen'],
        [66, 'awe'],
        [84, 'rage'],
      ],
      sounds: [
        [20, 'creak'],
        [50, 'creak'],
        [70, 'tock'],
      ],
      frames: [
        [0, {}],
        [20, { sq: 0.8, nod: -8, shut: 0.9, wing: 0.1 }],
        [60, { sq: 0.72, nod: -12, shut: 1, wing: 0.1 }],
        [70, { y: 0.18, sq: 1.14, nod: 18, wing: 0.9, jaw: 0.7 }],
        [90, { nod: 10, wing: 0.5 }],
        [112, {}],
      ],
      move: (t) => ({ roll: 3 * span(t, [30, 44, 58, 66]) * Math.sin(t * 1.2) }),
      show(k, { t, x }) {
        if (t === 70) k.fx.leaves(x, 1.1, 5, 2);
      },
    },
  },
};
export default breather;
