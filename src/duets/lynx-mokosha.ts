import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { poses } from '../cast/mokosha/poses';

/** A thread is moving on the floor. She is a storm of high rank and will not look. She has looked. */
const G = gestures(EASE),
  M = gestures(poses.ease);
const leap = mix(G.sneak, { hips: [-44, 0, 20], head: [34, 0, -4], armN: [92, 6], foreN: [10], armF: [84, 6], foreF: [14] });
const tease = mix(M.reach, { hips: [-14, 0, 22], head: [-6, 0, -8], armN: [60, 10], foreN: [20], handN: [-20] });
const end = (t: number) => 1.75 - 0.75 * span(t, [270, 300, 420, 440]) + 0.12 * Math.sin(t * 0.13);
const grown = duet(
  'Тільки не нитка',
  680,
  {
    way: [
      [190, 0],
      [250, 0.4],
      [318, 0.4],
      [336, 1.1],
      [420, 1.1],
      [540, 0],
    ],
    mood: [
      [0, 'proud'],
      [110, 'keen'],
      [250, 'strike'],
      [350, 'awe'],
      [410, 'dread'],
      [470, 'glad'],
    ],
    sounds: [
      [40, 'mew'],
      [200, 'sniff'],
      [326, 'leap'],
      [344, 'thud'],
      [420, 'mew'],
      [500, 'purr'],
    ],
    keys: [
      [0, EASE],
      [36, G.aloof],
      [100, G.aloof],
      [130, mix(G.aloof, { head: [2, 0, -4] })],
      [160, G.aloof],
      [200, G.sneak],
      [312, G.sneak],
      [330, leap],
      [352, G.sneak],
      [390, G.peer],
      [414, G.jolt],
      [450, G.aloof],
      [500, G.aloof],
      [540, G.shy],
      [590, G.shy],
      [680, EASE],
    ],
    move: (t, out) => bend(out, 0, 0, 7 * span(t, [270, 280, 306, 312]) * Math.sin(t * 0.7)),
    gaze: (t) => span(t, [560, 578, 632, 650]) * 0.8,
    show(k, { t, x, d }) {
      if (t === 344) k.fx.dust(x + d * 0.5, 6, 0.6);
    },
  },
  {
    mood: [
      [0, 'calm'],
      [120, 'keen'],
      [340, 'glad'],
      [440, 'calm'],
      [520, 'glad'],
    ],
    sounds: [
      [90, 'pluck'],
      [180, 'lull'],
      [350, 'laugh'],
      [430, 'tie'],
      [560, 'lull'],
    ],
    keys: [
      [0, M.ease],
      [80, tease],
      [330, tease],
      [356, M.laugh],
      [400, M.laugh],
      [436, M.offer],
      [500, M.offer],
      [540, M.nod],
      [600, M.nod],
      [680, M.ease],
    ],
    move(t, out) {
      bend(out, 6, 12 * span(t, [84, 100, 310, 330]) * Math.sin(t * 0.13));
      bend(out, 2, 2.5 * span(t, [354, 362, 396, 404]) * Math.sin(t * 0.8));
    },
    gaze: (t) => span(t, [30, 48, 632, 650]) * 0.8,
    show(k, { t, x, d, hand }) {
      if (t > 80 && t < 430) k.fx.strand('mouse', hand, { x: x + d * end(t), y: 0.05, z: 0.5 }, 0.5);
    },
  },
);

/** She has run around her friend four times. Now neither of them can go home. */
const cub = duet<Whim>(
  'Заплуталися вдвох',
  450,
  {
    way: [
      [30, 0],
      [80, 1.1],
      [330, 1.1],
      [400, 0],
    ],
    mood: [
      [0, 'glad'],
      [190, 'awe'],
      [240, 'keen'],
      [300, 'glad'],
    ],
    sounds: [
      [20, 'hop'],
      [100, 'peep'],
      [200, 'thud'],
      [310, 'giggle'],
    ],
    frames: [
      [0, {}],
      [20, { ...kid.fly, y: 0.14 }],
      [34, kid.land],
      [90, { yaw: 40 }],
      [120, { y: 0.05, yaw: 130, wing: 0.6 }],
      [150, { yaw: 230, wing: 0.6 }],
      [186, { yaw: 360 }],
      [202, { ...kid.sit, yaw: 360, sq: 0.84, ear: -20 }],
      [250, { ...kid.sit, yaw: 360, tilt: 14 }],
      [312, { ...kid.giggle, yaw: 360 }],
      [370, { ...kid.giggle, yaw: 360 }],
      [450, { yaw: 360 }],
    ],
    show(k, { t, x, d }) {
      if (t > 100 && t < 330) k.fx.loops('muddle', x + d * 0.35, 0.45, 0.4, 0.62, span(t, [100, 190, 310, 330]), 4);
    },
  },
  {
    mood: [
      [0, 'calm'],
      [90, 'keen'],
      [190, 'awe'],
      [300, 'glad'],
    ],
    sounds: [
      [110, 'hum'],
      [204, 'knot'],
      [260, 'tock'],
      [318, 'giggle'],
    ],
    frames: [
      [0, {}],
      [90, { nod: 4, look: 20 }],
      [150, { nod: 4, look: -20, wing: 0.4 }],
      [200, { sq: 0.86, wing: 0, nod: 4 }],
      [240, { sq: 0.86, wing: 0, tilt: 14 }],
      [270, { sq: 0.86, wing: 0, tilt: -14 }],
      [318, { ...kid.giggle, wing: 0.2 }],
      [370, { ...kid.giggle, wing: 0.5 }],
      [450, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
