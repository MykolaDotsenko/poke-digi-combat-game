import type { Fate } from '../../render/doom';
import { least } from '../../render/desk';
import { mix } from '../../render/poses';

const TAPS = [128, 142, 154],
  SMALL = 176,
  HERE = 204;
/** A fly in amber is worth something. A whole opponent in amber is a treasure, and treasures are carried off. */
export default {
  matter: 'amber',
  when: [28, 108],
  down: true,
  away: HERE + 14,
  winner: (g) => {
    const tap = g.touch,
      off = mix(g.touch, { chest: [-2, 0, -8], armN: [70, 0], foreN: [62], handN: [-20] });
    return {
      mood: [
        [0, 'keen'],
        [40, 'awe'],
        [116, 'keen'],
        [206, 'glad'],
      ],
      sounds: [
        [10, 'chatter'],
        [204, 'catch'],
        [226, 'chatter'],
      ],
      keys: [
        [0, g.ease],
        [22, mix(g.ease, { chest: [10, 0, 14], head: [26, 0, -8], armN: [164, 12], foreN: [20], armF: [150, 20], foreF: [26] })],
        [40, g.lift],
        [104, g.peer],
        [120, off],
        [128, tap],
        [135, off],
        [142, tap],
        [148, off],
        [154, tap],
        [172, g.peer],
        [196, mix(g.give, { armN: [70, 6], foreN: [40], armF: [74, 6], foreF: [40] })],
        [206, mix(g.give, { hips: [-8, 0, 26], armN: [52, 4], foreN: [84], armF: [56, 4], foreF: [80] })],
        [222, g.hug],
        [252, g.hug],
        [284, g.ease],
      ],
      gaze: (t) => (t < 200 ? 1 : 0.3),
    };
  },
  shape: (t) => {
    const u = Math.max(0, Math.min(1, (t - 158) / (SMALL - 158))),
      w = Math.max(0, Math.min(1, (t - SMALL) / (HERE - SMALL)));
    // hops into her paws; she stands two metres and a half away
    return { size: 1 - 0.84 * u, up: 0.9 * w + 1.5 * Math.sin(w * Math.PI), out: -1.35 * w, turn: 360 * w, z: 0.25 * w };
  },
  show({ k, t, hand, vx, high }) {
    const { fx } = k;
    if (t > 14 && t < 108) {
      if (t % 2 === 0) fx.drip(vx, high + 0.6 - ((t - 14) / 94) * high * 0.8, 3, 0.7);
      if (t % 12 === 0) fx.needles(vx, high + 0.8, 4, 1.4);
    }
    if (t > 60 && t < 158) fx.gummed(0, vx, 0, Math.min(1, (t - 60) / 40));
    if (TAPS.includes(t)) {
      fx.shock(hand.x, hand.y, '#ffd27a', 0.7, 0.25);
      fx.amber(hand.x, hand.y, 5, 0, 3);
      least(k, 'punch', 0.2);
    }
    if (t === 160) {
      fx.amber(vx, high * 0.5, 40, 0, 6);
      fx.shock(vx, high * 0.5, '#ffc65a', 2.4, 0.45);
      least(k, 'shake', 0.2);
      least(k, 'punch', 0.6);
    }
    if (t === HERE) fx.shock(hand.x, hand.y, '#ffd27a', 1, 0.35);
    if (t === HERE + 14) fx.amber(hand.x, hand.y, 14, 0, 2.5);
  },
} satisfies Fate;
