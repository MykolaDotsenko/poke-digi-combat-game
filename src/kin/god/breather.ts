import { EASE, mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Breathers } from '../../render/breather';

/** Leans on the axe, remembers who he is, and the sky remembers with him. */
const lean = mix(EASE, {
  hips: [-18, 0, 26],
  spine: [-12],
  chest: [-14, 0, 14],
  head: [-14, 0, -6],
  armN: [34, 12],
  foreN: [16],
  handN: [-60],
  armF: [44, 4],
  foreF: [30],
  legN: [10, 14],
  shinN: [-44],
  legF: [44, 10],
  shinF: [-50],
});
const tall = mix(EASE, {
  hips: [3, 0, 24],
  spine: [4],
  chest: [10, 0, 14],
  head: [18, 0, -10],
  armN: [160, 14],
  foreN: [12],
  handN: [-70],
  armF: [-10, 24],
  foreF: [40],
});
const stroke = mix(EASE, { chest: [4, 0, 18], head: [6, 0, -6], armF: [64, 6], foreF: [118], armN: [-6, 26], foreN: [60], handN: [-30] });
const rest = mix(stroke, { armF: [20, 16], foreF: [60], head: [2, 0, -12] });
const weigh = mix(EASE, {
  hips: [-6, 0, 26],
  chest: [-4, 0, 18],
  head: [-8, 0, -4],
  armN: [44, 2],
  foreN: [76],
  handN: [-20],
  armF: [56, 0],
  foreF: [66],
});
const point = mix(EASE, {
  hips: [-8, 0, 30],
  chest: [0, 0, 32],
  head: [10, 0, -34],
  armN: [92, -4],
  foreN: [4],
  handN: [-84],
  armF: [-8, 28],
  foreF: [60],
  legN: [-26, 14],
  shinN: [-16],
  legF: [34, 10],
  shinF: [-40],
});

export const god: Breathers = {
  grown: {
    behind: {
      name: 'Кличе хмару',
      time: 116,
      mood: [
        [0, 'weary'],
        [44, 'brace'],
        [70, 'rage'],
      ],
      sounds: [
        [6, 'pant'],
        [70, 'far'],
      ],
      keys: [
        [0, lean],
        [40, lean],
        [66, tall],
        [98, tall],
        [116, EASE],
      ],
      feet: [0.34, -0.26],
      move(t, out) {
        bend(out, 2, 5 * (1 - span(t, [30, 44, 999, 1000])) * Math.sin(t * 0.26));
      },
      gaze: (t) => span(t, [40, 60, 999, 1000]),
      show(k, { t, x, d }) {
        if (t > 62 && t < 100 && t % 5 === 0) k.fx.aura(x - d * 0.1, 1.2, 2, 'thunder', t > 70);
      },
    },
    ahead: {
      name: 'Гладить вуса',
      time: 116,
      mood: [
        [0, 'proud'],
        [66, 'glad'],
      ],
      sounds: [
        [20, 'hum'],
        [72, 'cough'],
      ],
      keys: [
        [0, EASE],
        [18, stroke],
        [58, stroke],
        [76, rest],
        [116, EASE],
      ],
      move(t, out) {
        const w = span(t, [16, 22, 52, 62]);
        bend(out, 8, 9 * w * Math.sin(t * 0.2));
        bend(out, 3, 3 * w * Math.sin(t * 0.1));
      },
      touch: [{ limb: 'armF', to: 'eyes', at: (t) => [0.05, -0.15 - 0.05 * Math.sin(t * 0.2), -0.1], when: [10, 20, 52, 66] }],
      gaze: () => 0.8,
    },
    even: {
      name: 'Важить сокиру',
      time: 116,
      mood: [
        [0, 'keen'],
        [54, 'strike'],
      ],
      sounds: [
        [14, 'whet'],
        [32, 'whet'],
        [58, 'far'],
      ],
      keys: [
        [0, EASE],
        [14, weigh],
        [44, weigh],
        [58, point],
        [94, point],
        [116, EASE],
      ],
      move(t, out) {
        const w = span(t, [10, 16, 40, 48]);
        bend(out, 5, 7 * w * Math.sin(t * 0.34));
        bend(out, 8, 7 * w * Math.sin(t * 0.34 + 0.4));
        twist(out, 2, 3 * w * Math.sin(t * 0.17));
      },
      gaze: () => 1,
      show(k, { t, x, d, size }) {
        if (t > 14 && t < 40 && t % 6 === 0) k.fx.fleck({ x: x + d * 0.5, y: 1.35 * size, z: 0.3 }, 3, '#ffe9a8', 1.4, 4);
        if (t === 58) k.fx.shock(x + d * 1.5, 1.6 * size, '#ffe27a', 0.8, 0.3);
      },
    },
  },
  cub: {
    behind: {
      name: 'Поправляє чуба',
      time: 112,
      mood: [
        [0, 'weary'],
        [54, 'rage'],
      ],
      sounds: [
        [4, 'tock'],
        [36, 'creak'],
        [60, 'rumble'],
      ],
      frames: [
        [0, { sq: 0.88, pitch: 12, nod: -12, wing: 0.1 }],
        [26, { sq: 0.94, pitch: 6, nod: -8, wing: 0.7, tilt: 14 }],
        [48, { sq: 0.96, nod: 2, wing: 0.8, tilt: -10 }],
        [60, { sq: 1.03, nod: 14, wing: 0.9, jaw: 0.8, ear: 24 }],
        [92, { nod: 10, wing: 0.7, jaw: 0.4, ear: 20 }],
        [112, {}],
      ],
      show(k, { t, x }) {
        if (t > 58 && t < 90 && t % 6 === 0) k.fx.aura(x, 0.2, 0.9, 'thunder', false);
      },
    },
    ahead: {
      name: 'Стоїть, як ідол',
      time: 112,
      mood: [
        [0, 'proud'],
        [80, 'glad'],
      ],
      sounds: [
        [12, 'tock'],
        [82, 'giggle'],
      ],
      frames: [
        [0, {}],
        [12, { sq: 1.05, nod: 8, wing: 0, shut: 0.5 }],
        [70, { sq: 1.05, nod: 8, wing: 0, shut: 0.5 }],
        [84, { sq: 0.96, nod: 12, wing: 0.7, jaw: 0.8 }],
        [112, {}],
      ],
      move: (t) => ({ roll: 7 * span(t, [78, 84, 98, 108]) * Math.sin(t * 0.5) }),
    },
    even: {
      name: 'Кличе свій грім',
      time: 112,
      mood: [
        [0, 'keen'],
        [44, 'rage'],
        [74, 'awe'],
      ],
      sounds: [
        [40, 'rumble'],
        [74, 'tock'],
      ],
      frames: [
        [0, {}],
        [20, { sq: 0.86, nod: -6, wing: 0.2 }],
        [40, { sq: 1.08, nod: 26, wing: 1, jaw: 1, ear: 30 }],
        [66, { sq: 1.06, nod: 26, wing: 1, jaw: 0.8, ear: 30 }],
        [76, { sq: 0.84, nod: -10, wing: 0.3, wide: 8 }],
        [112, {}],
      ],
      show(k, { t, x, d }) {
        if (t === 66) k.fx.shock(x + d * 0.1, 1.4, '#ffe27a', 0.5, 0.25);
        if (t > 40 && t < 66 && t % 8 === 0) k.fx.aura(x, 0.2, 1, 'thunder', false);
      },
    },
  },
};
