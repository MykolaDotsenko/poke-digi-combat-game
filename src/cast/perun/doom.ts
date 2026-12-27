import type { Fate } from '../../render/doom';
import { least } from '../../render/desk';
import { mix } from '../../render/poses';

/** Whoever stood up to thunder deserves a monument. It has one flaw: he builds with the same hammer he tests with. */
export default {
  matter: 'stone',
  when: [38, 92],
  away: 158,
  winner: (g) => ({
    mood: [
      [0, 'keen'],
      [40, 'rage'],
      [98, 'proud'],
      [130, 'rage'],
      [164, 'awe'],
      [206, 'calm'],
    ],
    sounds: [[36, 'call']],
    keys: [
      [0, g.ease],
      [
        26,
        mix(g.ease, { hips: [8, 0, 26], chest: [12, 0, 14], head: [16, 0, -8], armN: [172, 8], foreN: [10], armF: [-10, 24], foreF: [30] }),
      ],
      [
        40,
        mix(g.ease, {
          hips: [-16, 0, 10],
          chest: [-12, 0, -14],
          head: [-8, 0, -6],
          armN: [70, 6],
          foreN: [6],
          armF: [-20, 24],
          foreF: [30],
        }),
      ],
      [
        88,
        mix(g.ease, {
          hips: [-14, 0, 10],
          chest: [-10, 0, -14],
          head: [-6, 0, -6],
          armN: [74, 6],
          foreN: [6],
          armF: [-20, 24],
          foreF: [30],
        }),
      ],
      [112, g.lift],
      [
        140,
        mix(g.ease, {
          hips: [12, 0, 28],
          chest: [18, 0, 18],
          head: [14, 0, -10],
          armN: [186, 6],
          foreN: [36],
          armF: [150, 10],
          foreF: [40],
          legN: [-14, 10],
          legF: [24, 8],
          shinF: [-30],
        }),
      ],
      [
        152,
        mix(g.ease, {
          hips: [-34, 0, 12],
          chest: [-26, 0, -10],
          head: [6, 0, -6],
          armN: [52, 4],
          foreN: [4],
          armF: [50, 6],
          foreF: [20],
          legN: [46, 12],
          shinN: [-66],
          legF: [-16, 10],
          shinF: [-30],
        }),
      ],
      [
        178,
        mix(g.ease, {
          hips: [-34, 0, 12],
          chest: [-26, 0, -10],
          head: [6, 0, -6],
          armN: [52, 4],
          foreN: [4],
          armF: [50, 6],
          foreF: [20],
          legN: [46, 12],
          shinN: [-66],
          legF: [-16, 10],
          shinF: [-30],
        }),
      ],
      [208, g.offer],
      [236, g.offer],
      [264, g.ease],
    ],
    gaze: (t) => (t < 170 ? 1 : 0.4),
  }),
  show({ k, t, hand, vx, high }) {
    const { fx } = k;
    if (t < 150 && t % 2 === 0) fx.loom(vx, Math.min(1, t / 90));
    if (t > 10 && t < 38 && t % 3 === 0) fx.jolt(hand.x, hand.y + 0.3, false);
    if (t > 40 && t < 92 && t % 3 === 0) fx.crumble(vx + (Math.random() - 0.5) * 0.9, Math.random() * high, 0.4, 2);
    if (t === 40) {
      fx.shock(vx, 0.05, '#cdd6ff', 2.6, 0.5, true);
      least(k, 'shake', 0.15);
    }
    if (t === 152) {
      fx.thunder(vx, 1.6);
      least(k, 'bolt', 1);
      least(k, 'shake', 0.5);
      least(k, 'punch', 1);
      k.hop(3);
    }
    if (t === 158) {
      fx.debris(vx, 40);
      for (const y of [0.25, 0.5, 0.75]) for (let i = 0; i < 6; i++) fx.crumble(vx + (Math.random() - 0.5) * 0.8, high * y, 0.3, 4);
      fx.dust(vx, 34, 2.2);
      fx.spray(vx, high * 0.4, 30, '#ffe08a', 8, 4, 0.6);
    }
  },
} satisfies Fate;
