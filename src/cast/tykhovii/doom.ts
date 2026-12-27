import type { Fate } from '../../render/doom';
import { least } from '../../render/desk';
import { mix } from '../../render/poses';

/** The first winter is silent. One flake is enough, if it falls in the right place. */
export default {
  matter: 'ice',
  when: [44, 108],
  away: 186,
  winner: (g) => ({
    mood: [
      [0, 'calm'],
      [30, 'keen'],
      [116, 'calm'],
    ],
    sounds: [
      [14, 'ruffle'],
      [34, 'pass'],
    ],
    keys: [
      [0, g.ease],
      [
        28,
        mix(g.ease, { hips: [6, 0, 26], chest: [10, 0, 14], head: [10, 0, -8], armN: [96, 60], foreN: [16], armF: [96, 60], foreF: [16] }),
      ],
      [
        44,
        mix(g.ease, {
          hips: [-14, 0, 12],
          chest: [-14, 0, -4],
          head: [-6, 0, -6],
          armN: [112, 10],
          foreN: [6],
          armF: [112, 10],
          foreF: [6],
        }),
      ],
      [
        92,
        mix(g.ease, {
          hips: [-12, 0, 12],
          chest: [-12, 0, -4],
          head: [-4, 0, -6],
          armN: [106, 14],
          foreN: [8],
          armF: [106, 14],
          foreF: [8],
        }),
      ],
      [124, g.lift],
      [160, g.lift],
      [178, g.nod],
      [214, g.bow],
      [240, g.bow],
      [270, g.ease],
    ],
    gaze: (t) => (t < 200 ? 1 : 0.3),
  }),
  show({ k, t, d, x, vx, high }) {
    const { fx } = k;
    if (t > 20 && t < 100 && t % 3 === 0) {
      fx.breathe(x + d * 0.7 + ((t % 24) / 24) * Math.abs(vx - x) * d, 0.5, 2, d);
      fx.flake(vx + (Math.random() - 0.5) * 2.4, 3 + Math.random());
    }
    if (t === 46) fx.shackle(vx, 0, 2.2);
    if (t === 84) fx.bloom(vx, 1.1, 10, 1.7);
    // the one flake: it takes its time
    if (t > 128 && t <= 180) {
      const u = (t - 128) / 52;
      fx.orb(vx + 0.35 * Math.sin(u * 9) * (1 - u), high + 2 - 2 * u, 0.4, 0.07, '#ffffff', true);
    }
    if (t === 180) fx.shock(vx, high, '#e6f8ff', 0.8, 0.35);
    if (t === 186) {
      for (const y of [0.2, 0.5, 0.8]) fx.splinters(vx, high * y, 40, 0, 6);
      fx.shatter(vx, high * 0.5, '#cfeeff');
      for (let i = 0; i < 30; i++) fx.flake(vx + (Math.random() - 0.5) * 3, high * (0.4 + Math.random()));
      fx.breathe(vx, 0.4, 26, 0);
      least(k, 'shake', 0.2);
      least(k, 'punch', 0.8);
    }
    if (t > 190 && t % 5 === 0) fx.flake(vx + (Math.random() - 0.5) * 4, 3.4);
  },
} satisfies Fate;
