import * as THREE from 'three/webgpu';
import type { Fate } from '../../render/doom';
import { least } from '../../render/desk';
import { mix } from '../../render/poses';

/** He only wanted to warm somebody up. What was clay stays clay; and then his nose begins to tickle. */
const at = new THREE.Vector3();
export default {
  matter: 'clay',
  when: [58, 116],
  away: 194,
  winner: (g) => ({
    mood: [
      [0, 'keen'],
      [44, 'rage'],
      [118, 'awe'],
      [160, 'dread'],
      [204, 'weary'],
      [236, 'glad'],
    ],
    sounds: [
      [10, 'inhale'],
      [128, 'grumble'],
      [212, 'puff'],
    ],
    keys: [
      [0, g.ease],
      [
        36,
        mix(g.ease, {
          hips: [12, 0, 24],
          spine: [6],
          chest: [18, 0, 12],
          head: [22, 0, -6],
          armN: [-20, 34],
          foreN: [60],
          armF: [-14, 34],
          foreF: [60],
        }),
      ],
      [
        52,
        mix(g.ease, {
          hips: [-20, 0, 24],
          chest: [-16, 0, 10],
          head: [-2, 0, -4],
          jaw: [-34],
          armN: [-34, 34],
          foreN: [40],
          armF: [-26, 34],
          foreF: [40],
          legN: [26, 12],
          shinN: [-46],
          legF: [-10, 10],
          shinF: [-24],
        }),
      ],
      [
        108,
        mix(g.ease, {
          hips: [-20, 0, 24],
          chest: [-16, 0, 10],
          head: [-2, 0, -4],
          jaw: [-34],
          armN: [-34, 34],
          foreN: [40],
          armF: [-26, 34],
          foreF: [40],
          legN: [26, 12],
          shinN: [-46],
          legF: [-10, 10],
          shinF: [-24],
        }),
      ],
      [138, g.peer],
      [160, mix(g.ease, { chest: [10, 0, 12], head: [26, 0, -6], jaw: [-16], armN: [60, 14], foreN: [110] })],
      [180, mix(g.ease, { chest: [16, 0, 12], head: [32, 0, -6], jaw: [-26], armN: [60, 14], foreN: [116] })],
      [
        190,
        mix(g.ease, {
          hips: [-30, 0, 24],
          chest: [-26, 0, 8],
          head: [-24, 0, -4],
          jaw: [-30],
          armN: [30, 20],
          foreN: [60],
          armF: [30, 20],
          foreF: [60],
        }),
      ],
      [214, g.shy],
      [244, g.shy],
      [280, g.ease],
    ],
    gaze: (t) => (t < 120 ? 1 : 0.5),
  }),
  loser: (g) => ({
    mood: [
      [0, 'out'],
      [40, 'dread'],
    ],
    sounds: [],
    keys: [
      [0, mix(g.ease, { hips: [-12, 0, 24], head: [-20, 0, -4] })],
      [42, g.lift],
      [58, mix(g.deaf, { hips: [8, 0, 20], chest: [10, 0, 6] })],
      [1e6, mix(g.deaf, { hips: [8, 0, 20], chest: [10, 0, 6] })],
    ],
  }),
  show({ k, t, d, mouth, vx, high }) {
    const { fx } = k,
      m = at.set(mouth.x, mouth.y, mouth.z);
    if (t > 8 && t < 46 && t % 2 === 0) fx.gather(m, 'ember', t / 46);
    if (t >= 52 && t < 106) {
      fx.breath(m, d, vx, high * 0.42);
      least(k, 'bolt', 0.5);
      least(k, 'shake', 0.06);
    }
    if (t > 60 && t < 170 && t % 4 === 0) fx.embers(vx, high * 0.4, 1, 0.5);
    if (t === 190) {
      fx.shock(m.x, m.y, '#ffd9a0', 1.6, 0.3);
      least(k, 'shake', 0.3);
      least(k, 'punch', 0.7);
    }
    if (t === 194) {
      for (const y of [0.2, 0.45, 0.7]) fx.gush(vx, high * y, 0.1, 26, 3.5, ['#c8754c', '#5a2415'], 0.6);
      fx.debris(vx, 34);
      fx.dust(vx, 30, 2);
    }
    if (t > 194 && t < 230 && t % 2 === 0) fx.dust(vx, 1, 1.4);
  },
} satisfies Fate;
