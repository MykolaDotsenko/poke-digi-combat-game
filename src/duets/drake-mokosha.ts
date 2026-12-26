import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { poses } from '../cast/mokosha/poses';

/** She takes his measure. There is more of him than thread. */
const G = gestures(EASE),
  M = gestures(poses.ease);
const measure = mix(M.reach, { head: [14, 0, -4], armN: [112, 10], foreN: [14], armF: [84, 14], foreF: [30] });
const stiff = mix(G.lift, { head: [30, 0, -6], armN: [8, 26], foreN: [16], armF: [8, 26], foreF: [16] });
const grown = duet(
  'Шарф на виріст',
  700,
  {
    mood: [
      [0, 'calm'],
      [120, 'awe'],
      [300, 'dread'],
      [420, 'awe'],
      [470, 'glad'],
    ],
    sounds: [
      [60, 'grumble'],
      [310, 'puff'],
      [440, 'warm'],
      [500, 'grumble'],
    ],
    keys: [
      [0, EASE],
      [70, G.peer],
      [120, G.peer],
      [156, stiff],
      [380, stiff],
      [420, G.nod],
      [460, G.nod],
      [496, G.hug],
      [580, G.hug],
      [620, G.nod],
      [640, G.nod],
      [700, EASE],
    ],
    move: (t, out) => bend(out, 2, 1.2 * span(t, [160, 190, 360, 380]) * Math.sin(t * 0.07)),
    gaze: (t) => span(t, [40, 58, 130, 148]) * 0.8 + span(t, [560, 578, 652, 670]) * 0.8,
    show(k, { t, mouth: m, d }) {
      if (t === 312) k.fx.wisp({ x: m.x + d * 0.2, y: m.y, z: 0.3 }, 6, '#ffcf9e', d * 0.6, 0.6, 0.1);
    },
  },
  {
    way: [
      [130, 0],
      [200, 1.4],
      [400, 1.4],
      [500, 0],
    ],
    mood: [
      [0, 'keen'],
      [230, 'awe'],
      [330, 'keen'],
      [440, 'glad'],
    ],
    sounds: [
      [60, 'pluck'],
      [230, 'hum'],
      [316, 'cough'],
      [420, 'knot'],
      [500, 'laugh'],
    ],
    keys: [
      [0, M.ease],
      [50, M.peer],
      [110, M.peer],
      [220, measure],
      [300, measure],
      [318, M.jolt],
      [340, M.shy],
      [370, measure],
      [400, measure],
      [430, M.nod],
      [500, M.laugh],
      [540, M.laugh],
      [590, poses.bow],
      [630, poses.bow],
      [700, M.ease],
    ],
    move: (t, out) => {
      bend(out, 5, 14 * span(t, [220, 232, 290, 300]) * Math.sin(t * 0.14));
      bend(out, 2, 2.5 * span(t, [498, 506, 536, 544]) * Math.sin(t * 0.8));
    },
    gaze: (t) => span(t, [30, 48, 652, 670]) * 0.8,
    show(k, { t, hand, mate }) {
      if (!mate || t < 210 || t > 640) return;
      const w = span(t, [210, 300, 620, 640]);
      k.fx.loops('scarf', mate.mouth.x, mate.mouth.y - 0.42, 0.22, 0.34, w, 3);
      if (t < 420) k.fx.strand('scarf0', hand, { x: mate.mouth.x, y: mate.mouth.y - 0.4, z: 0.3 }, 0.12);
    },
  },
);

/** Something soft, something warm, and a sneeze between them. */
const cub = duet<Whim>(
  'Вата в носі',
  430,
  {
    way: [
      [60, 0],
      [110, 0.7],
      [320, 0.7],
      [390, 0],
    ],
    mood: [
      [0, 'keen'],
      [120, 'awe'],
      [170, 'dread'],
      [250, 'glad'],
    ],
    sounds: [
      [122, 'sniff'],
      [140, 'sniff'],
      [190, 'sneeze'],
      [256, 'giggle'],
    ],
    frames: [
      [0, {}],
      [118, { bend: 8, nod: 6 }],
      [150, { bend: 10, nod: 10 }],
      [176, { nod: 28, sq: 1.06, shut: 0.9, jaw: 0.6 }],
      [190, { nod: -26, bend: -14, sq: 0.78, shut: 1, jaw: 1 }],
      [212, { nod: 10 }],
      [256, kid.giggle],
      [320, kid.giggle],
      [430, {}],
    ],
    show(k, { t, mouth: m, d }) {
      if (t === 190) k.fx.wisp({ x: m.x + d * 0.2, y: m.y, z: m.z }, 6, '#ffcf9e', d * 1.2, 0.4, 0.1);
    },
  },
  {
    mood: [
      [0, 'calm'],
      [110, 'keen'],
      [192, 'awe'],
      [260, 'glad'],
    ],
    sounds: [
      [40, 'hum'],
      [196, 'peep'],
      [262, 'giggle'],
    ],
    frames: [
      [0, {}],
      [40, { sq: 1.04, yaw: 30, wing: 0.6 }],
      [90, { sq: 1.04, yaw: -30, wing: 0.6 }],
      [120, { nod: 6, wing: 0.4 }],
      [186, { nod: 8, tilt: 10, wing: 0.3 }],
      [200, { x: -0.2, sq: 1.1, yaw: 200, wing: 1, jaw: 0.8 }],
      [226, { x: -0.16, sq: 0.84, yaw: 360, wing: 0.7, wide: 8 }],
      [262, { ...kid.giggle, yaw: 360, wing: 0.6 }],
      [330, { ...kid.giggle, yaw: 360 }],
      [430, { yaw: 360 }],
    ],
    show(k, { t, x }) {
      if (t === 192) k.fx.fluff(x, 0.7, 14, 3);
    },
  },
);
export default { grown, cub } satisfies Scenes;
