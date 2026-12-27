import type { Fate } from '../../render/doom';
import { least } from '../../render/desk';
import { mix } from '../../render/poses';

const UP = 126,
  THERE = 204;
/** There is always one more place in the sun. He asks it down for a moment, and it takes the guest along. */
export default {
  matter: 'gold',
  when: [46, 112],
  away: THERE,
  winner: (g) => ({
    mood: [
      [0, 'glad'],
      [30, 'proud'],
      [130, 'awe'],
      [210, 'glad'],
    ],
    sounds: [
      [16, 'whistle'],
      [222, 'laugh'],
    ],
    keys: [
      [0, g.ease],
      [
        30,
        mix(g.ease, {
          hips: [6, 0, 26],
          chest: [10, 0, 14],
          head: [20, 0, -10],
          armN: [160, 16],
          foreN: [14],
          armF: [24, 20],
          foreF: [40],
        }),
      ],
      [
        58,
        mix(g.ease, { hips: [-8, 0, 10], chest: [-2, 0, -14], head: [2, 0, -8], armN: [88, 6], foreN: [10], armF: [24, 20], foreF: [40] }),
      ],
      [
        112,
        mix(g.ease, {
          hips: [-6, 0, 10],
          chest: [0, 0, -14],
          head: [4, 0, -8],
          armN: [84, 6],
          foreN: [14],
          handN: [30],
          armF: [24, 20],
          foreF: [40],
        }),
      ],
      [
        170,
        mix(g.ease, {
          hips: [6, 0, 26],
          chest: [12, 0, 14],
          head: [26, 0, -10],
          armN: [148, 10],
          foreN: [12],
          armF: [30, 20],
          foreF: [40],
        }),
      ],
      [
        206,
        mix(g.ease, {
          hips: [6, 0, 26],
          chest: [12, 0, 14],
          head: [28, 0, -10],
          armN: [112, 30],
          foreN: [110],
          armF: [30, 20],
          foreF: [40],
        }),
      ],
      [236, g.laugh],
      [270, g.ease],
    ],
    gaze: (t) => (t < 126 ? 1 : 0),
  }),
  loser: (g) => ({
    mood: [
      [0, 'out'],
      [30, 'awe'],
    ],
    sounds: [],
    keys: [
      [0, mix(g.ease, { hips: [-12, 0, 24], head: [-20, 0, -4] })],
      [40, g.lift],
      [1e6, g.lift],
    ],
  }),
  shape: (t) => {
    const u = Math.max(0, Math.min(1, (t - UP) / (THERE - UP))),
      e = u * u;
    return { up: 4.1 * e, turn: 540 * e, size: 1 - 0.9 * u ** 3 };
  },
  show({ k, t, vx }) {
    const { fx } = k,
      up = 4.9;
    if (t > 14 && t < THERE + 22) fx.second(vx, up, Math.min(1, (t - 14) / 60) * (t > THERE ? 1 + 0.4 * Math.sin((t - THERE) * 0.3) : 1));
    if (t === 44) {
      fx.noon(vx, 0.9, 1.4);
      least(k, 'punch', 0.4);
    }
    if (t > 50 && t < THERE && t % 3 === 0) fx.glints(vx, 0.4 + Math.random() * 2, 2, 1.6);
    if (t > UP && t < THERE && t % 6 === 0) fx.beam(vx, 0.05, 0.25, '#ffe9a0');
    if (t === THERE) {
      fx.dawn(vx, up, 4.2, 0.9);
      fx.glints(vx, up, 40, 7);
      least(k, 'bolt', 0.7);
      least(k, 'punch', 0.6);
    }
  },
  film: (t) => {
    const u = Math.max(0, Math.min(1, (t - UP + 10) / 60));
    return { high: 1.5 + 1.3 * u, near: 1 + 0.38 * u, up: -0.1 - 0.5 * u };
  },
} satisfies Fate;
