import type { Fate } from '../../render/doom';
import { least } from '../../render/desk';
import { mix } from '../../render/poses';

/** The grove has room for everybody. Roots first, then bark, then leaves; autumn comes to it sooner than to others. */
export default {
  matter: 'wood',
  when: [40, 112],
  away: 200,
  winner: (g) => ({
    mood: [
      [0, 'calm'],
      [26, 'keen'],
      [120, 'proud'],
      [210, 'glad'],
    ],
    sounds: [
      [18, 'grow'],
      [136, 'pluck'],
      [222, 'chuckle'],
    ],
    keys: [
      [0, g.ease],
      [18, mix(g.ease, { armN: [120, 8], foreN: [40], head: [8, 0, -10] })],
      [28, mix(g.ease, { hips: [-14, 0, 26], chest: [-8, 0, 10], armN: [56, 8], foreN: [20], head: [-8, 0, -8] })],
      [66, mix(g.ease, { hips: [-6, 0, 26], armN: [80, 10], foreN: [40], handN: [30], armF: [30, 14], foreF: [60] })],
      [
        112,
        mix(g.ease, {
          hips: [4, 0, 26],
          chest: [6, 0, 14],
          head: [12, 0, -10],
          armN: [130, 12],
          foreN: [40],
          handN: [30],
          armF: [30, 14],
          foreF: [60],
        }),
      ],
      [150, g.lift],
      [186, mix(g.touch, { armN: [96, 0], foreN: [24], handN: [-30] })],
      [200, g.touch],
      [232, g.nod],
      [286, g.ease],
    ],
    gaze: (t) => (t < 230 ? 1 : 0.3),
  }),
  loser: (g) => ({
    mood: [
      [0, 'out'],
      [34, 'awe'],
    ],
    sounds: [],
    keys: [
      [0, mix(g.ease, { hips: [-12, 0, 24], head: [-20, 0, -4] })],
      [34, g.nod],
      [
        70,
        mix(g.ease, {
          hips: [2, 0, 26],
          chest: [8, 0, 14],
          head: [16, 0, -10],
          armN: [140, 44],
          foreN: [30],
          armF: [128, 52],
          foreF: [36],
        }),
      ],
      [
        1e6,
        mix(g.ease, {
          hips: [2, 0, 26],
          chest: [8, 0, 14],
          head: [16, 0, -10],
          armN: [140, 44],
          foreN: [30],
          armF: [128, 52],
          foreF: [36],
        }),
      ],
    ],
  }),
  show({ k, t, x, d, vx, high }) {
    const { fx } = k;
    if (t === 28) {
      fx.knock(x + d * 0.5, 0.5);
      least(k, 'shake', 0.12);
    }
    if (t > 26 && t < 120 && t % 4 === 0) fx.stir(vx, 0.7);
    if (t === 40) fx.thicket(vx, 2.6, 0.8);
    if (t === 74) fx.thicket(vx, 2, 1.1);
    if (t > 96 && t < 196 && t % 3 === 0) fx.leaves(vx, high * (0.75 + Math.random() * 0.3), 2, 0.9);
    if (t > 120 && t < 196 && t % 8 === 0) fx.murk(vx, 1, 1.4);
    if (t === 200) {
      for (const y of [0.25, 0.5, 0.75, 1]) fx.leaves(vx, high * y, 34, 4.5);
      fx.dust(vx, 14, 1.4);
      least(k, 'punch', 0.6);
    }
    if (t > 206 && t % 4 === 0) fx.leaves(vx, high, 1, 1.6);
  },
} satisfies Fate;
