import type { Fate } from '../../render/doom';
import { least } from '../../render/desk';
import { mix } from '../../render/poses';

const KNOCKS = [40, 78, 116];
/** She knocks three times. Whoever stands above the lake becomes its bell, and a bell can not stand still. */
export default {
  matter: 'bronze',
  when: [42, 118],
  away: 164,
  winner: (g) => {
    const up = mix(g.ease, { hips: [-10, 0, 26], chest: [-6, 0, 12], armN: [130, 10], foreN: [50], armF: [30, 10], foreF: [50] }),
      down = mix(g.kneel, { hips: [-40, 0, 30], armN: [46, 6], foreN: [6], head: [-10, 0, -4] });
    return {
      mood: [
        [0, 'keen'],
        [126, 'awe'],
        [172, 'glad'],
      ],
      sounds: [
        [8, 'chirp'],
        [200, 'giggle'],
      ],
      keys: [
        [0, g.ease],
        [26, up],
        [40, down],
        [62, up],
        [78, down],
        [100, up],
        [116, down],
        [138, g.hark],
        [172, g.hark],
        [196, g.laugh],
        [226, g.laugh],
        [262, g.ease],
      ],
      gaze: (t) => (t > 120 && t < 160 ? 1 : 0.4),
    };
  },
  shape: (t) => {
    const ring = KNOCKS.reduce((n, at) => (t >= at ? n * 0.4 + Math.exp(-(t - at) / 26) : n), 0),
      wild = Math.max(0, (t - 118) / 46);
    return { lean: (4 * ring + 9 * wild) * Math.sin(t * (0.5 + wild * 0.5)), up: 0.02 * wild };
  },
  show({ k, t, x, d, vx, high }) {
    const { fx } = k,
      n = KNOCKS.indexOf(t);
    if (n >= 0) {
      fx.knock(x + d * 0.6, 0.7 + n * 0.3);
      least(k, 'shake', 0.1 + n * 0.06);
      least(k, 'punch', 0.3);
    }
    const heard = KNOCKS.indexOf(t - 5);
    if (heard >= 0) fx.bell(vx, high * 0.55, 0.6 + heard * 0.25);
    if (t > 118 && t < 164 && t % 7 === 0) fx.toll(vx, high * 0.55, 1.2 + (t - 118) * 0.03, 2);
    if (t === 164) {
      fx.bell(vx, high * 0.5, 1.6);
      fx.splash(vx, 1.6);
      for (const y of [0.2, 0.5, 0.8]) fx.bubbles(vx, high * y, 26, 0.5, 1.8);
      least(k, 'shake', 0.35);
      least(k, 'punch', 0.9);
    }
  },
} satisfies Fate;
