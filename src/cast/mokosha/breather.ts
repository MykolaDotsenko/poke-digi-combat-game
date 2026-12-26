import { mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Breathers } from '../../render/breather';
import { poses } from './poses';

/** Between two rounds: a thread has been torn, or it has not; in both cases one looks at the end of it. */
const { ease, idle, tie, bow } = poses;
const torn = mix(idle, {
  hips: [-20, 0, 22],
  spine: [-10],
  chest: [-10, 0, 8],
  head: [-14, 0, -2],
  armN: [40, 14],
  foreN: [50],
  armF: [44, 6],
  foreF: [60],
  legN: [0, 12],
  shinN: [-44],
  legF: [48, 9],
  shinF: [-50],
});
const mend = mix(idle, {
  hips: [-2, 0, 16],
  chest: [-2, 0, 4],
  head: [-10, 0, 0],
  armN: [70, -4],
  foreN: [80],
  handN: [-50],
  armF: [70, -4],
  foreF: [80],
  handF: [0],
});
const drawn = mix(mend, { chest: [6, 0, 4], head: [4, 0, -6], armN: [72, 44], foreN: [40], armF: [72, 40], foreF: [40] });
const along = mix(idle, {
  hips: [0, 0, 10],
  chest: [2, 0, -4],
  head: [2, 0, 6],
  armN: [86, 6],
  foreN: [22],
  handN: [-70],
  armF: [40, 10],
  foreF: [100],
});

const breather: Partial<Breathers> = {
  grown: {
    behind: {
      name: 'Зв’язує кінці',
      time: 114,
      mood: [
        [0, 'weary'],
        [40, 'keen'],
        [84, 'calm'],
      ],
      sounds: [
        [6, 'pant'],
        [46, 'pluck'],
        [74, 'knot'],
      ],
      keys: [
        [0, torn],
        [26, torn],
        [48, mend],
        [66, mend],
        [76, drawn],
        [92, drawn],
        [114, ease],
      ],
      feet: [0.26, -0.24],
      move(t, out) {
        bend(out, 2, 5 * (1 - span(t, [20, 36, 999, 1000])) * Math.sin(t * 0.26));
        const w = span(t, [44, 50, 62, 70]);
        bend(out, 5, 12 * w * Math.sin(t * 0.5), 10 * w * Math.cos(t * 0.5));
        bend(out, 8, 12 * w * Math.sin(t * 0.5 + 3), 10 * w * Math.cos(t * 0.5 + 3));
      },
      gaze: (t) => span(t, [80, 96, 999, 1000]),
      show(k, { t, x, d, size }) {
        if (t === 75) k.fx.stitch(x + d * 0.6, 1.5 * size, 0.45, 0.4);
      },
    },
    ahead: {
      name: 'Так і було видно',
      time: 114,
      mood: [
        [0, 'calm'],
        [30, 'proud'],
        [82, 'glad'],
      ],
      sounds: [
        [18, 'hum'],
        [50, 'lull'],
      ],
      keys: [
        [0, ease],
        [18, tie],
        [48, tie],
        [66, bow],
        [84, bow],
        [114, ease],
      ],
      move(t, out) {
        const w = span(t, [14, 22, 42, 52]);
        bend(out, 5, 12 * w * Math.sin(t * 0.3), 12 * w * Math.cos(t * 0.3));
        bend(out, 8, 12 * w * Math.sin(t * 0.3 + 3), 12 * w * Math.cos(t * 0.3 + 3));
      },
      gaze: (t) => span(t, [62, 78, 999, 1000]),
    },
    even: {
      name: 'Зважує нитку',
      time: 114,
      mood: [
        [0, 'keen'],
        [60, 'awe'],
        [86, 'strike'],
      ],
      sounds: [
        [20, 'pluck'],
        [44, 'pluck'],
        [84, 'harp'],
      ],
      keys: [
        [0, ease],
        [22, along],
        [64, along],
        [82, poses.guard],
        [98, poses.guard],
        [114, ease],
      ],
      move(t, out) {
        const w = span(t, [22, 28, 58, 66]);
        bend(out, 4, 5 * w * Math.sin(t * 0.13));
        bend(out, 7, 4 * w * Math.sin(t * 0.13 + 3));
        twist(out, 2, 2 * Math.sin(t * 0.1));
      },
      gaze: () => 1,
      show(k, { t, x, d, size }) {
        if (t === 84) k.fx.stitch(x + d * 0.7, 1.5 * size, 0.6, 0.35);
      },
    },
  },
  cub: {
    behind: {
      name: 'Змотується назад',
      time: 110,
      mood: [
        [0, 'weary'],
        [50, 'keen'],
        [82, 'proud'],
      ],
      sounds: [
        [6, 'tock'],
        [40, 'peep'],
        [80, 'tock'],
      ],
      frames: [
        [0, { sq: 0.8, nod: -20, tilt: 16, wing: 0.1, shut: 0.5 }],
        [28, { sq: 0.82, nod: -18, tilt: -14, wing: 0.1, shut: 0.3 }],
        [40, { sq: 0.9, yaw: 0, wing: 0.05 }],
        [78, { sq: 1.02, yaw: -720, wing: 0.05, shut: 0.7 }],
        [90, { sq: 1.04, yaw: -720, nod: 10, wing: 0.4 }],
        [110, { yaw: -720 }],
      ],
    },
    ahead: {
      name: 'А я казала',
      time: 110,
      mood: [
        [0, 'proud'],
        [60, 'glad'],
      ],
      sounds: [
        [16, 'peep'],
        [36, 'peep'],
        [74, 'giggle'],
      ],
      frames: [
        [0, {}],
        [16, { nod: 14, wing: 0.5, jaw: 0.6 }],
        [26, { nod: 2, wing: 0.3 }],
        [38, { nod: 14, wing: 0.5, jaw: 0.6, look: 20 }],
        [54, { nod: 16, wing: 0.1, shut: 0.9, sq: 1.04 }],
        [76, { y: 0.1, nod: 10, wing: 0.7, jaw: 0.6, shut: 0.5 }],
        [92, { sq: 0.92, wing: 0.3 }],
        [110, {}],
      ],
    },
    even: {
      name: 'Приміряє нитку',
      time: 110,
      mood: [
        [0, 'keen'],
        [70, 'strike'],
      ],
      sounds: [
        [18, 'tock'],
        [44, 'tock'],
        [76, 'peep'],
      ],
      frames: [
        [0, {}],
        [18, { yaw: 24, nod: -10, wing: 0.8, tilt: 10 }],
        [44, { yaw: -24, nod: -10, wing: 0.8, tilt: -10 }],
        [62, { sq: 0.9, wing: 0.3 }],
        [78, { y: 0.1, sq: 1.08, wing: 1, jaw: 0.7, nod: 8 }],
        [94, { sq: 0.86, nod: -10, wing: 0.7, wide: 6 }],
        [110, {}],
      ],
    },
  },
};
export default breather;
