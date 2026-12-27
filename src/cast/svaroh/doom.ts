import type { Fate } from '../../render/doom';
import { least } from '../../render/desk';
import { mix } from '../../render/poses';

const BLOWS = [90, 122, 154];
/** Bad iron does not exist, he says, only iron that has not been forged often enough. */
export default {
  matter: 'iron',
  when: [22, 78],
  away: 156,
  winner: (g) => {
    const up = mix(g.ease, {
        hips: [10, 0, 28],
        chest: [16, 0, 18],
        head: [4, 0, -8],
        armN: [178, 8],
        foreN: [50],
        armF: [40, 10],
        foreF: [50],
      }),
      down = mix(g.ease, {
        hips: [-24, 0, 10],
        chest: [-20, 0, -16],
        head: [0, 0, -6],
        armN: [72, 4],
        foreN: [6],
        armF: [20, 14],
        foreF: [50],
        legN: [34, 12],
        shinN: [-52],
        legF: [-12, 10],
        shinF: [-26],
      });
    return {
      mood: [
        [0, 'keen'],
        [84, 'strike'],
        [160, 'awe'],
        [204, 'glad'],
      ],
      sounds: [
        [14, 'bellows'],
        [212, 'laugh'],
      ],
      keys: [
        [0, g.ease],
        [30, mix(g.touch, { armN: [70, 0], foreN: [30] })],
        [62, g.touch],
        [82, up],
        [90, down],
        [112, up],
        [122, down],
        [144, up],
        [154, down],
        [180, down],
        [208, g.peer],
        [234, g.laugh],
        [270, g.ease],
      ],
      gaze: () => 1,
    };
  },
  shape: (t) => ({
    tall: BLOWS.reduce((n, at, i) => (t >= at ? 1 - [0.24, 0.46, 0.8][i] - 0.12 * Math.exp(-(t - at) / 5) : n), 1),
  }),
  show({ k, t, vx, high }) {
    const { fx } = k,
      n = BLOWS.indexOf(t);
    if (t > 12 && t < 90 && t % 2 === 0) fx.embers(vx, 0.3 + (high * 0.6 * t) / 90, 2, 0.5);
    if (t === 22) fx.shock(vx, 0.05, '#ff8a2a', 2.4, 0.6, true);
    if (n >= 0) {
      const y = high * [0.86, 0.66, 0.4][n];
      fx.clang(vx, y, 1.1 + n * 0.45);
      fx.sparks(vx, y, 26 + n * 14, 7 + n * 2);
      fx.debris(vx, 4 + n * 6);
      least(k, 'shake', 0.18 + n * 0.12);
      least(k, 'punch', 0.45 + n * 0.25);
      least(k, 'bolt', 0.4 + n * 0.2);
      k.hop(1 + n);
    }
    if (t === 156) {
      fx.spark8(vx, 0.8, 1.6, 0.6);
      fx.sparks(vx, 0.5, 60, 11);
      fx.embers(vx, 0.6, 40, 1.2);
      fx.spray(vx, 0.5, 40, '#ffb347', 10, 5, 0.7);
    }
    if (t > 156 && t < 220 && t % 3 === 0) fx.embers(vx, 0.5, 1, 0.8);
  },
} satisfies Fate;
