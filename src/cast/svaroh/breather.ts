import { mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Breathers } from '../../render/breather';
import { poses } from './poses';

/** Between two rounds: the work is looked at, and either it holds or it goes back into the fire. */
const { ease, idle, crouch } = poses;
const leant = mix(crouch, {
  hips: [-26, 0, 20],
  spine: [-14],
  chest: [-10, 0, 8],
  head: [16, 0, -10],
  armN: [40, 26],
  foreN: [30],
  handN: [-20],
  armF: [58, 8],
  foreF: [44],
  legN: [-6, 22],
  shinN: [-46],
  legF: [62, 16],
  shinF: [-66],
});
const swell = mix(idle, {
  hips: [2, 0, 12],
  spine: [6],
  chest: [16, 0, 8],
  head: [12, 0, -8],
  armN: [20, 40],
  foreN: [70],
  armF: [20, 40],
  foreF: [70],
});
const point = mix(idle, {
  hips: [-6, 0, -8],
  chest: [-4, 0, -14],
  head: [4, 0, 14],
  armF: [84, 0],
  foreF: [16],
  handF: [10],
  armN: [30, 30],
  foreN: [130],
});
const weigh = mix(idle, {
  hips: [-6, 0, 12],
  chest: [-2, 0, 0],
  head: [-4, 0, 0],
  armN: [62, 10],
  foreN: [70],
  handN: [-20],
  armF: [58, 12],
  foreF: [66],
});

const breather: Partial<Breathers> = {
  grown: {
    behind: {
      name: 'Роздмухує жар',
      time: 114,
      mood: [
        [0, 'weary'],
        [44, 'keen'],
        [84, 'strike'],
      ],
      sounds: [
        [6, 'pant'],
        [44, 'bellows'],
        [88, 'clank'],
      ],
      keys: [
        [0, leant],
        [30, leant],
        [54, swell],
        [70, swell],
        [92, poses.guard],
        [114, ease],
      ],
      feet: [0.34, -0.34],
      move(t, out) {
        bend(out, 2, 6 * (1 - span(t, [24, 40, 999, 1000])) * Math.sin(t * 0.24));
      },
      gaze: (t) => span(t, [60, 80, 999, 1000]),
      show(k, { t, x, d, size }) {
        if (t > 44 && t < 76 && t % 4 === 0) k.fx.embers(x + d * 0.3, 1.5 * size, 2, 0.4);
        if (t === 88) k.fx.sparks(x + d * 0.6, 1.4 * size, 14, 5);
      },
    },
    ahead: {
      name: 'Приймає роботу',
      time: 114,
      mood: [
        [0, 'calm'],
        [30, 'keen'],
        [72, 'proud'],
      ],
      sounds: [
        [26, 'tock'],
        [40, 'tock'],
        [76, 'hum'],
      ],
      keys: [
        [0, ease],
        [20, point],
        [54, point],
        [74, poses.verdict],
        [92, poses.verdict],
        [114, ease],
      ],
      move(t, out) {
        const w = span(t, [18, 24, 46, 54]);
        bend(out, 8, 12 * w * Math.sin(t * 0.42));
        bend(out, 3, 4 * span(t, [72, 80, 92, 100]) * Math.sin(t * 0.3));
      },
      gaze: () => 1,
    },
    even: {
      name: 'Зважує молот',
      time: 114,
      mood: [
        [0, 'keen'],
        [84, 'strike'],
      ],
      sounds: [
        [24, 'catch'],
        [50, 'catch'],
        [86, 'clank'],
      ],
      keys: [
        [0, ease],
        [18, weigh],
        [66, weigh],
        [86, poses.guard],
        [100, poses.guard],
        [114, ease],
      ],
      move(t, out) {
        const w = span(t, [16, 22, 60, 68]);
        bend(out, 5, 14 * w * Math.max(0, Math.sin(t * 0.24)));
        twist(out, 2, 3 * w * Math.sin(t * 0.12));
      },
      gaze: () => 1,
      show(k, { t, x, d, size }) {
        if (t === 86) k.fx.sparks(x + d * 0.6, 1.4 * size, 12, 5);
      },
    },
  },
  cub: {
    behind: {
      name: 'Рівняє казанок',
      time: 110,
      mood: [
        [0, 'weary'],
        [44, 'keen'],
        [80, 'strike'],
      ],
      sounds: [
        [8, 'tock'],
        [50, 'clink'],
        [80, 'peep'],
      ],
      frames: [
        [0, { sq: 0.8, nod: -24, tilt: 16, wing: 0.1, shut: 0.7 }],
        [26, { sq: 0.82, nod: -20, tilt: 14, wing: 0.1, shut: 0.5 }],
        [40, { sq: 0.86, nod: -16, tilt: 10, wing: 0.9 }],
        [52, { sq: 1.06, nod: 4, tilt: 0, wing: 1 }],
        [80, { sq: 1.08, nod: 10, wing: 0.8, jaw: 0.6 }],
        [110, {}],
      ],
    },
    ahead: {
      name: 'Сам себе хвалить',
      time: 110,
      mood: [
        [0, 'proud'],
        [60, 'glad'],
      ],
      sounds: [
        [20, 'clink'],
        [36, 'clink'],
        [72, 'giggle'],
      ],
      frames: [
        [0, {}],
        [14, { sq: 1.06, wing: 1 }],
        [22, { sq: 0.96, wing: 0, nod: 8 }],
        [30, { sq: 1.06, wing: 1 }],
        [38, { sq: 0.96, wing: 0, nod: 8 }],
        [60, { sq: 1.06, nod: 16, wing: 0.4, shut: 0.8, jaw: 0.4 }],
        [88, { nod: 10, wing: 0.3, jaw: 0.3 }],
        [110, {}],
      ],
    },
    even: {
      name: 'Молоточком об молоточок',
      time: 110,
      mood: [
        [0, 'keen'],
        [70, 'strike'],
      ],
      sounds: [
        [22, 'clink'],
        [42, 'clink'],
        [62, 'clank'],
      ],
      frames: [
        [0, {}],
        [14, { wing: 0.9, nod: -4 }],
        [22, { wing: 0, nod: -8, sq: 0.94 }],
        [34, { wing: 0.9, nod: -4 }],
        [42, { wing: 0, nod: -8, sq: 0.92 }],
        [54, { wing: 1, nod: 4, sq: 1.06 }],
        [62, { wing: 0, nod: -12, sq: 0.84, shut: 0.7 }],
        [82, { sq: 0.86, nod: -10, wing: 0.7, wide: 6 }],
        [110, {}],
      ],
      show(k, { t, x, d }) {
        if (t === 22 || t === 42) k.fx.sparks(x + d * 0.3, 0.6, 3, 2);
        if (t === 62) k.fx.sparks(x + d * 0.3, 0.6, 10, 3.4);
      },
    },
  },
};
export default breather;
