import type { Fate } from '../../render/doom';
import { least } from '../../render/desk';
import { mix } from '../../render/poses';
import type { Hour } from '../../render/doom';

/** when each of the four comes through, from which side, how deep in the ring */
const RUNS = [
  [96, 1, -0.5],
  [112, -1, 0.7],
  [128, 1, 0.3],
  [142, -1, -0.2],
] as const;
/** He calls once. Whoever has no pack is taken along by his, until morning. */
export default {
  matter: 'shade',
  when: [38, 98],
  away: 146,
  winner: (g) => ({
    mood: [
      [0, 'keen'],
      [18, 'awe'],
      [84, 'rage'],
      [160, 'calm'],
    ],
    sounds: [
      [22, 'howl'],
      [88, 'growl'],
    ],
    keys: [
      [0, g.ease],
      [
        20,
        mix(g.ease, {
          hips: [8, 0, 26],
          spine: [6],
          chest: [14, 0, 14],
          head: [52, 0, -8],
          jaw: [-18],
          armN: [-20, 24],
          foreN: [40],
          armF: [-16, 24],
          foreF: [40],
        }),
      ],
      [
        76,
        mix(g.ease, {
          hips: [8, 0, 26],
          spine: [6],
          chest: [16, 0, 14],
          head: [56, 0, -8],
          jaw: [-22],
          armN: [-24, 26],
          foreN: [40],
          armF: [-20, 26],
          foreF: [40],
        }),
      ],
      [92, mix(g.heed, { armN: [70, 6], foreN: [20] })],
      [150, mix(g.heed, { armN: [70, 6], foreN: [20] })],
      [186, g.ease],
      [214, mix(g.lift, { head: [30, 0, -8] })],
      [244, mix(g.lift, { head: [30, 0, -8] })],
      [270, g.ease],
    ],
    gaze: (t) => (t > 84 && t < 160 ? 1 : 0),
  }),
  loser: (g) => ({
    mood: [
      [0, 'out'],
      [30, 'dread'],
    ],
    sounds: [],
    keys: [
      [0, mix(g.ease, { hips: [-12, 0, 24], head: [-20, 0, -4] })],
      [40, mix(g.jolt, { head: [6, 0, 40] })],
      [70, mix(g.jolt, { head: [6, 0, -40] })],
      [1e6, mix(g.jolt, { head: [6, 0, -40] })],
    ],
  }),
  show(h: Hour) {
    const { k, t, d, mouth, vx, high } = h,
      { fx } = k;
    if (t > 10 && t < 230) least(k, 'night', 1);
    if (t > 22 && t < 76 && t % 14 === 0) fx.howl(mouth.x, mouth.y, d, 3, 1.2);
    if (t > 38 && t < 98 && t % 3 === 0) fx.dusk(vx, Math.random() * high, 3, 1.4);
    RUNS.forEach(([at, side, z], i) => {
      const u = (t - at + 14) / 30,
        way = side * d;
      if (u >= 0 && u <= 1) fx.hound(`doom${i}`, { x: vx + way * (u - 0.5) * 9, y: 0.25 * Math.sin(u * Math.PI), z, facing: way, gone: Math.abs(u - 0.5) > 0.4 ? (Math.abs(u - 0.5) - 0.4) * 10 : 0, hold: 0 }); // prettier-ignore
      if (t === at) {
        fx.dusk(vx, high * 0.5, 26, 5, way);
        fx.claws(vx, high * 0.55, way, 0.8);
        least(k, 'shake', 0.12);
        least(k, 'punch', 0.35);
      }
    });
    if (t === 146) {
      for (const y of [0.2, 0.5, 0.8]) fx.dusk(vx, high * y, 60, 4, 0);
      fx.shock(vx, high * 0.5, '#8fa2ff', 2.4, 0.5);
    }
  },
} satisfies Fate;
