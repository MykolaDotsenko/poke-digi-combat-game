import { EASE, mix } from '../render/poses';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { poses } from '../cast/mokosha/poses';

/** She holds up an empty frame of threads, and he breathes on it, once. Neither of them says that it is beautiful. */
const G = gestures(EASE),
  M = gestures(poses.ease);
const frame = mix(M.give, { head: [2, 0, -6], armN: [80, 26], foreN: [34], armF: [82, 26], foreF: [34] });
const blow = mix(G.peer, { head: [12, 0, -6], jaw: [-12] });
const admire = mix(frame, { chest: [8, 0, 6], head: [20, 0, -4], armN: [104, 26], armF: [106, 26] });
const grown = duet(
  'Мереживо з інею',
  660,
  {
    way: [
      [90, 0],
      [160, 0.7],
      [440, 0.7],
      [560, 0],
    ],
    mood: [
      [0, 'calm'],
      [80, 'keen'],
      [250, 'awe'],
      [390, 'glad'],
    ],
    sounds: [
      [30, 'preen'],
      [200, 'hush'],
      [300, 'ruffle'],
      [410, 'giggle'],
    ],
    keys: [
      [0, EASE],
      [30, G.nod],
      [70, G.nod],
      [100, G.peer],
      [180, G.peer],
      [206, blow],
      [250, blow],
      [290, G.lift],
      [350, G.lift],
      [390, G.shy],
      [440, G.shy],
      [480, G.bow],
      [530, G.bow],
      [660, EASE],
    ],
    gaze: (t) => span(t, [40, 58, 612, 630]) * 0.8,
    show(k, { t, mouth, d }) {
      if (t > 206 && t < 256 && t % 3 === 0) k.fx.powder(mouth.x + d * 0.3, mouth.y, 0.2, 2, 0.6);
    },
  },
  {
    mood: [
      [0, 'calm'],
      [120, 'keen'],
      [250, 'awe'],
      [340, 'glad'],
    ],
    sounds: [
      [40, 'pluck'],
      [110, 'pluck'],
      [250, 'harp'],
      [360, 'lull'],
      [480, 'laugh'],
    ],
    keys: [
      [0, M.ease],
      [40, M.nod],
      [80, M.nod],
      [120, frame],
      [290, frame],
      [330, admire],
      [420, admire],
      [460, M.hug],
      [500, M.hug],
      [540, poses.bow],
      [580, poses.bow],
      [660, M.ease],
    ],
    gaze: (t) => span(t, [60, 78, 110, 126]) * 0.8 + span(t, [430, 448, 612, 630]) * 0.8,
    show(k, { t, x, d }) {
      if (t < 120 || t > 440) return;
      const y = 1.45 + 0.4 * span(t, [290, 330, 500, 520]);
      if (t === 124 || t === 250) k.fx.stitch(x + d * 0.75, y, 0.42, t === 250 ? 1.4 : 0.8);
      if (t > 250 && t % 9 === 0) k.fx.powder(x + d * 0.75, y, 0.2, 2, 0.5, '#f4f8ff', true);
    },
  },
);

/** It snows on the smallest spool. The spool finds out that snow can be wound. */
const cub = duet<Whim>(
  'Сніг на котушку',
  430,
  {
    mood: [
      [0, 'calm'],
      [90, 'weary'],
      [190, 'awe'],
      [270, 'glad'],
    ],
    sounds: [
      [60, 'sniff'],
      [194, 'peep'],
      [280, 'giggle'],
    ],
    frames: [
      [0, {}],
      [40, { nod: 26 }],
      [80, { sq: 0.84, nod: -10, shut: 0.7 }],
      [160, { sq: 0.84, nod: -8, shut: 0.7 }],
      [196, { sq: 1.04, nod: 10, tilt: 12 }],
      [240, { nod: 10, tilt: -12 }],
      [280, kid.giggle],
      [350, kid.giggle],
      [430, {}],
    ],
    show(k, { t, mate }) {
      if (mate && t > 50 && t < 300 && t % 5 === 0) k.fx.powder(mate.mouth.x, mate.mouth.y + 0.8, 0.15, 1, 0.5, '#f4f8ff', true);
    },
  },
  {
    mood: [
      [0, 'calm'],
      [70, 'awe'],
      [150, 'keen'],
      [270, 'glad'],
    ],
    sounds: [
      [74, 'peep'],
      [170, 'hum'],
      [276, 'giggle'],
    ],
    frames: [
      [0, {}],
      [70, { nod: 28, tilt: 8 }],
      [110, { nod: 28, tilt: -8 }],
      [146, { sq: 0.82, yaw: -30, wing: 0.1 }],
      [200, { sq: 1.06, yaw: 360, wing: 0.9 }],
      [250, { y: 0.04, sq: 1.04, yaw: 720, wing: 1, jaw: 0.5 }],
      [280, { ...kid.giggle, yaw: 720, wing: 0.6 }],
      [350, { ...kid.giggle, yaw: 720 }],
      [430, { yaw: 720 }],
    ],
    show(k, { t, x }) {
      if (t > 150 && t < 254 && t % 4 === 0) k.fx.fluff(x, 0.7, 1, 1.6);
    },
  },
);
export default { grown, cub } satisfies Scenes;
