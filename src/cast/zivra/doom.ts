import type { Fate } from '../../render/doom';
import { least } from '../../render/desk';
import { mix } from '../../render/poses';
import * as THREE from 'three/webgpu';

const from = new THREE.Vector3(),
  to = new THREE.Vector3();
/** Where lightning strikes sand, it leaves glass. She lets it strike three times, and touches the glass with one claw. */
export default {
  matter: 'glass',
  when: [56, 112],
  away: 190,
  winner: (g) => ({
    mood: [
      [0, 'keen'],
      [40, 'rage'],
      [122, 'calm'],
      [176, 'proud'],
    ],
    sounds: [
      [6, 'ruffle'],
      [150, 'purr'],
    ],
    keys: [
      [0, g.ease],
      [
        22,
        mix(g.ease, {
          hips: [-16, 0, 26],
          chest: [-14, 0, 10],
          head: [-10, 0, -6],
          armN: [-30, 30],
          foreN: [70],
          armF: [-24, 30],
          foreF: [70],
          legN: [24, 12],
          shinN: [-52],
          legF: [30, 10],
          shinF: [-50],
        }),
      ],
      [
        46,
        mix(g.ease, {
          hips: [8, 0, 26],
          chest: [12, 0, 14],
          head: [18, 0, -8],
          armN: [168, 14],
          foreN: [20],
          armF: [158, 22],
          foreF: [24],
        }),
      ],
      [
        104,
        mix(g.ease, {
          hips: [6, 0, 26],
          chest: [10, 0, 14],
          head: [14, 0, -8],
          armN: [160, 18],
          foreN: [24],
          armF: [150, 26],
          foreF: [28],
        }),
      ],
      [128, g.lift],
      [168, mix(g.touch, { chest: [0, 0, -6], armN: [66, 0], foreN: [70], handN: [-24] })],
      [184, mix(g.touch, { hips: [-18, 0, 8], legN: [30, 8], shinN: [-40] })],
      [206, g.aloof],
      [234, g.aloof],
      [260, g.ease],
    ],
    gaze: (t) => (t < 196 ? 1 : 0),
  }),
  loser: (g) => ({
    mood: [
      [0, 'out'],
      [44, 'dread'],
    ],
    sounds: [],
    keys: [
      [0, mix(g.ease, { hips: [-12, 0, 24], head: [-20, 0, -4] })],
      [44, g.lift],
      [56, g.jolt],
      [1e6, g.jolt],
    ],
  }),
  show({ k, t, hand, vx, high }) {
    if (t === 24) k.fx.jolt(hand.x, hand.y, false);
    // the sky answers her claws
    if (t > 26 && t < 104 && t % 7 === 0) {
      from.set(hand.x + (Math.random() - 0.5) * 2.5, hand.y + 4, -0.6);
      k.fx.bolt(from, to.set(hand.x, hand.y, 0.2), 0.035, '#8fe9ff', 0.16);
    }
    for (const [i, at] of [52, 78, 104].entries())
      if (t === at) {
        k.fx.thunder(vx + [-0.12, 0.14, 0][i], 0.9 + i * 0.25);
        least(k, 'bolt', 1);
        least(k, 'shake', 0.2 + i * 0.1);
        least(k, 'punch', 0.5);
        k.hop(2);
      }
    // sparks still run through the glass
    if (t > 112 && t < 186 && t % 9 === 0) {
      from.set(vx - 0.35 + Math.random() * 0.7, high * 0.2, 0.45);
      to.set(vx - 0.35 + Math.random() * 0.7, high * 0.8, 0.45);
      k.fx.bolt(from, to, 0.02, '#8fe9ff', 0.12);
    }
    if (t === 178) k.fx.shock(hand.x, hand.y, '#dff6ff', 0.6, 0.3);
    if (t === 190) {
      k.fx.shatter(vx, high * 0.5, '#9fe6ff');
      for (const y of [0.25, 0.5, 0.75]) k.fx.splinters(vx, high * y, 34, 0, 7);
      k.fx.spray(vx, high * 0.5, 40, '#7fd8ff', 9, 3, 0.7);
      least(k, 'shake', 0.35);
      least(k, 'punch', 0.9);
    }
  },
} satisfies Fate;
