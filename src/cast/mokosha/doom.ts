import type { Fate } from '../../render/doom';
import { least } from '../../render/desk';
import { mix } from '../../render/poses';

const SPIN = 112,
  BALL = 176;
/** Every thread ends somewhere. She winds this one up neatly, so that it can be used again. */
export default {
  matter: 'wool',
  when: [36, 110],
  away: 206,
  winner: (g) => ({
    mood: [
      [0, 'calm'],
      [30, 'keen'],
      [180, 'proud'],
      [214, 'glad'],
    ],
    sounds: [
      [22, 'draw'],
      [120, 'hum'],
      [186, 'knot'],
    ],
    keys: [
      [0, g.ease],
      [22, mix(g.ease, { chest: [4, 0, 16], armN: [30, 10], foreN: [96], armF: [60, 8], foreF: [60] })],
      [36, g.touch],
      [70, mix(g.ease, { chest: [-2, 0, 14], armN: [70, 22], foreN: [50], armF: [56, 10], foreF: [70] })],
      [100, mix(g.touch, { armN: [80, 0], foreN: [26] })],
      [128, mix(g.ease, { chest: [2, 0, 14], armN: [60, 20], foreN: [70], armF: [66, 10], foreF: [60] })],
      [168, mix(g.ease, { chest: [0, 0, 14], armN: [74, 8], foreN: [40], armF: [60, 10], foreF: [70] })],
      [192, g.offer],
      [204, mix(g.ease, { hips: [8, 0, 28], chest: [10, 0, 18], armN: [20, 24], foreN: [110], handN: [-20] })],
      [236, g.nod],
      [276, g.ease],
    ],
    gaze: (t) => (t < 210 ? 1 : 0.4),
  }),
  loser: (g) => ({
    mood: [
      [0, 'out'],
      [34, 'awe'],
    ],
    sounds: [],
    keys: [
      [0, mix(g.ease, { hips: [-12, 0, 24], head: [-20, 0, -4] })],
      [36, mix(g.ease, { armN: [4, 0], foreN: [10], armF: [4, 0], foreF: [10], head: [6, 0, -8] })],
      [1e6, mix(g.ease, { armN: [4, 0], foreN: [10], armF: [4, 0], foreF: [10], head: [6, 0, -8] })],
    ],
  }),
  shape: (t) => {
    const u = Math.max(0, Math.min(1, (t - SPIN) / (BALL - SPIN))),
      e = u * u * (3 - 2 * u);
    // spun faster and faster, and wound up into a ball at the height of her hand
    return {
      turn: 1440 * u * u,
      tall: 1 - 0.4 * e,
      size: Math.max(0.01, 1 - 1.02 * e ** 1.5),
      up: 1.3 * e + (t > BALL ? 0.05 * Math.sin((t - BALL) * 0.2) : 0),
    };
  },
  show({ k, t, hand, vx, high }) {
    const { fx } = k,
      wound = Math.min(1, Math.max(0, (t - 30) / 80)),
      ball = Math.max(0, Math.min(1, (t - SPIN) / (BALL - SPIN)));
    if (t > 26 && t < 204) {
      const y = t < 110 ? high * wound : high * 0.5 * (1 - ball) + 1.3 * ball;
      fx.strand('doom', hand, { x: vx, y, z: 0.35 }, 0.12, 0.03);
      if (ball > 0.35) fx.clew(vx, y, 0.1, (high < 1.5 ? 0.26 : 0.4) * Math.min(1, (ball - 0.35) * 2.2));
      if (ball < 0.9) fx.loops('doom coil', vx, 0.1 + 1.0 * ball, high * (1 - 0.8 * ball), 0.62 * (1 - 0.62 * ball), wound, 9);
    }
    if (t > 40 && t % 5 === 0 && t < 200) fx.fluff(vx, 0.4 + Math.random() * high * 0.6 * (1 - ball) + ball, 1, 1.2);
    if (t === BALL) {
      fx.stitch(vx, 1.3, 0.7, 0.6);
      fx.shock(vx, 1.3, '#ffd9c0', 1.2, 0.4);
    }
    if (t === 206) {
      fx.snap(vx, 1.3);
      fx.fluff(vx, 1.3, 60, 5);
      fx.stitch(vx, 1.3, 1.5, 0.8);
      least(k, 'punch', 0.6);
    }
  },
  film: (t) => (t > SPIN ? { near: 0.92 } : {}),
} satisfies Fate;
