import { EASE, mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Habits } from '../../render/habit';

/** He has slept a thousand years as a piece of oak: everything is new, and the thunder still answers late. */
const up = mix(EASE, {
  hips: [4, 0, 24],
  spine: [4],
  chest: [12, 0, 14],
  head: [26, 0, -8],
  armN: [172, 10],
  foreN: [8],
  handN: [-74],
  armF: [-8, 22],
  foreF: [30],
});
const listen = mix(up, { head: [20, 12, 14], armN: [150, 20], foreN: [40] }, { squint: 0.4 });
const cough = mix(EASE, {
  hips: [-4, 0, 28],
  chest: [-8, 0, 18],
  head: [-14, 0, 4],
  armF: [66, 0],
  foreF: [124],
  armN: [-6, 22],
  foreN: [40],
});
const hold = mix(EASE, {
  hips: [-6, 0, 24],
  chest: [-8, 0, 12],
  head: [-20, 0, 4],
  armN: [42, 0],
  foreN: [84],
  handN: [-20],
  armF: [54, -4],
  foreF: [72],
});
const look = mix(hold, { head: [-8, 0, 6], armN: [70, 8], foreN: [92], handN: [-70], armF: [20, 14], foreF: [50] }, { squint: 0.3 });
const doze = mix(
  EASE,
  {
    hips: [0, 0, 18],
    spine: [0],
    chest: [0, 0, 8],
    head: [-10, 0, -8],
    armN: [2, 6],
    foreN: [10],
    armF: [2, 6],
    foreF: [10],
    legN: [0, 5],
    shinN: [0],
    legF: [0, 5],
    shinF: [0],
  },
  { squint: 1 },
);
const start = mix(EASE, {
  hips: [6, 0, 20],
  chest: [10, 0, 8],
  head: [16, 0, -10],
  armN: [50, 40],
  foreN: [70],
  armF: [60, 40],
  foreF: [70],
  legN: [-20, 14],
  shinN: [-20],
  legF: [36, 10],
  shinF: [-44],
});

export const god: Habits = {
  grown: [
    {
      name: 'Кличе грім',
      time: 300,
      mood: [
        [0, 'proud'],
        [90, 'keen'],
        [150, 'weary'],
        [196, 'awe'],
        [226, 'glad'],
      ],
      sounds: [
        [150, 'cough'],
        [198, 'far'],
      ],
      keys: [
        [0, EASE],
        [36, up],
        [84, up],
        [104, listen],
        [128, listen],
        [152, cough],
        [180, cough],
        [204, start],
        [226, mix(EASE, { chest: [6, 0, 14], head: [10, 0, -8] })],
        [300, EASE],
      ],
      move(t, out) {
        bend(out, 5, 3 * span(t, [40, 50, 74, 84]) * Math.sin(t * 0.5));
        bend(out, 3, -5 * span(t, [150, 154, 172, 180]) * Math.max(0, Math.sin((t - 150) * 0.33)));
      },
      gaze: (t) => span(t, [226, 250, 999, 1000]),
      show(k, { t, x, d }) {
        if (t === 40) k.fx.shock(x + d * 0.2, 2.9, '#ffe27a', 0.5, 0.3);
        // better late than never
        if (t > 198 && t < 226 && t % 4 === 0) k.fx.aura(x, 1.4, 1.6, 'thunder', true);
      },
    },
    {
      name: 'Гострить сокиру',
      time: 270,
      mood: [
        [0, 'calm'],
        [40, 'keen'],
        [186, 'proud'],
      ],
      sounds: [
        [48, 'whet'],
        [82, 'whet'],
        [116, 'whet'],
        [150, 'whet'],
        [200, 'hum'],
      ],
      keys: [
        [0, EASE],
        [38, hold],
        [164, hold],
        [192, look],
        [226, look],
        [270, EASE],
      ],
      move(t, out) {
        const w = span(t, [36, 46, 156, 168]);
        bend(out, 7, 10 * w * Math.sin(((t - 48) / 34) * Math.PI * 2));
        bend(out, 8, 8 * w * Math.sin(((t - 48) / 34) * Math.PI * 2));
        twist(out, 2, 2 * w * Math.sin(((t - 48) / 34) * Math.PI * 2));
      },
      show(k, { t, x, d, size }) {
        if (t > 46 && t < 160 && (t - 48) % 34 < 14 && t % 4 === 0)
          k.fx.fleck({ x: x + d * 0.52, y: 1.3 * size, z: 0.3 }, 2, '#ffe9a8', 1.3, 5);
        if (t === 204) k.fx.shock(x + d * 0.5, 1.8 * size, '#fffbe6', 0.35, 0.25);
      },
    },
    {
      name: 'Згадує, як був ідолом',
      time: 280,
      mood: [
        [0, 'calm'],
        [50, 'calm'],
        [176, 'awe'],
        [214, 'glad'],
      ],
      sounds: [
        [40, 'creak'],
        [80, 'snooze'],
        [176, 'cough'],
      ],
      keys: [
        [0, EASE],
        [44, doze],
        [170, doze],
        [182, start],
        [204, start],
        [236, mix(EASE, { head: [-4, 0, 6], armF: [40, 40], foreF: [130] })],
        [280, EASE],
      ],
      move(t, out) {
        const w = span(t, [70, 100, 160, 170]);
        bend(out, 0, 2.4 * w * Math.sin(t * 0.05), 2 * w * Math.sin(t * 0.04));
        bend(out, 3, -4 * w * (0.5 + 0.5 * Math.sin(t * 0.075)));
      },
      feet: [0.1, -0.1],
      show(k, { t, x, core: c }) {
        if (t === 178) k.fx.fleck({ x: c.x, y: c.y + 0.4, z: 0.2 }, 10, '#b98a52', 1.6, 6);
        if (t === 180) k.fx.dust(x, 3, 0.7);
      },
    },
  ],
  cub: [
    {
      name: 'Прикидається ідолом',
      time: 240,
      mood: [
        [0, 'calm'],
        [130, 'keen'],
        [176, 'glad'],
      ],
      sounds: [
        [14, 'tock'],
        [132, 'creak'],
        [178, 'giggle'],
      ],
      frames: [
        [0, {}],
        [14, { sq: 1.06, wing: 0, nod: 4 }],
        [120, { sq: 1.06, wing: 0, nod: 4 }],
        [134, { sq: 1.04, wing: 0, nod: 4, look: 30 }],
        [156, { sq: 1.04, wing: 0, nod: 4, look: -30 }],
        [178, { sq: 0.92, wing: 0.8, nod: 14, jaw: 0.9, shut: 0.8 }],
        [206, { sq: 0.94, wing: 0.6, nod: 12, jaw: 0.7, shut: 0.8 }],
        [240, {}],
      ],
      move: (t) => ({ roll: 8 * span(t, [174, 180, 204, 214]) * Math.sin(t * 0.5) }),
    },
    {
      name: 'Гуркоче животом',
      time: 220,
      mood: [
        [0, 'keen'],
        [50, 'awe'],
        [112, 'glad'],
      ],
      sounds: [
        [46, 'rumble'],
        [96, 'rumble'],
        [124, 'peep'],
      ],
      frames: [
        [0, {}],
        [30, { sq: 0.9, nod: -10, wing: 0.3 }],
        [50, { sq: 0.96, nod: -20, wing: 0.5, wide: 4 }],
        [90, { sq: 0.98, nod: -22, tilt: 16, wing: 0.4 }],
        [124, { y: 0.26, sq: 1.1, nod: 18, wing: 1, jaw: 0.9, br: -14, bl: -14 }],
        [136, { sq: 0.82, wing: 0.7, jaw: 0.6 }],
        [168, { nod: 12, wing: 0.5, jaw: 0.3 }],
        [220, {}],
      ],
      move: (t) => ({ roll: 3 * (span(t, [44, 48, 62, 70]) + span(t, [94, 98, 108, 114])) * Math.sin(t * 1.4) }),
      show(k, { t, x, d }) {
        if (t === 46 || t === 96) k.fx.shock(x + d * 0.1, 0.4, '#ffe27a', 0.4, 0.3);
      },
    },
    {
      name: 'Махає хмарам',
      time: 230,
      mood: [
        [0, 'keen'],
        [40, 'glad'],
        [150, 'awe'],
        [196, 'glad'],
      ],
      sounds: [
        [36, 'peep'],
        [168, 'giggle'],
      ],
      frames: [
        [0, {}],
        [30, { sq: 1.05, nod: 16, nearUp: 1.25, nearOut: 10, tilt: -8, jaw: 0.4 }],
        [104, { sq: 1.05, nod: 18, nearUp: 1.25, nearOut: 10, tilt: 8, jaw: 0.4 }],
        [140, { nod: 24, look: 18, farUp: 0.3, farOut: 60, elbow: 60 }],
        [168, { y: 0.18, sq: 1.1, nod: 18, wing: 1.25, jaw: 0.8 }],
        [184, { sq: 0.86, wing: 0.6, jaw: 0.5 }],
        [230, {}],
      ],
      move: (t) => ({ nearOut: 26 * span(t, [28, 38, 98, 108]) * Math.sin(t * 0.34) }),
    },
  ],
};
