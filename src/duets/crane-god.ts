import { poses } from '../kin/crane/poses';
import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';

/** One of them has never been quiet for a whole minute. The other one counts. */
const G = gestures(EASE),
  C = gestures(poses.ease);
const lips = mix(EASE, { hips: [-2, 0, 24], chest: [2, 0, 12], head: [2, 0, -6], armN: [70, 4], foreN: [120], armF: [4, 10], foreF: [30] });
const burst = mix(G.laugh, { armN: [120, 40], foreN: [40], armF: [110, 40], foreF: [40], head: [28, 0, -6] });

const grown = duet(
  'Хвилина тиші',
  640,
  {
    mood: [
      [0, 'calm'],
      [60, 'calm'],
      [330, 'awe'],
      [380, 'weary'],
      [440, 'glad'],
    ],
    sounds: [
      [30, 'ruffle'],
      [334, 'unfold'],
      [394, 'preen'],
      [470, 'giggle'],
    ],
    keys: [
      [0, C.ease],
      [40, C.nod],
      [76, C.lift],
      [150, C.lift],
      [176, C.ease],
      [300, C.ease],
      [332, C.jolt],
      [356, C.jolt],
      [390, C.deaf],
      [424, C.deaf],
      [462, C.laugh],
      [500, C.laugh],
      [534, C.bow],
      [566, C.bow],
      [640, C.ease],
    ],
    move(t, out) {
      bend(out, 3, -4 * span(t, [176, 184, 290, 300]) * Math.max(0, Math.sin((t - 176) * 0.21)));
      bend(out, 2, 2 * span(t, [460, 468, 492, 502]) * Math.sin(t * 0.8));
    },
    gaze: () => 0.8,
  },
  {
    mood: [
      [0, 'proud'],
      [96, 'keen'],
      [190, 'pain'],
      [328, 'glad'],
      [390, 'awe'],
      [440, 'glad'],
    ],
    sounds: [
      [20, 'far'],
      [230, 'hum'],
      [328, 'far'],
      [336, 'rumble'],
      [404, 'cough'],
    ],
    keys: [
      [0, EASE],
      [24, burst],
      [54, burst],
      [90, G.peer],
      [130, lips],
      [180, lips],
      [250, mix(lips, { chest: [10, 0, 12], head: [10, 0, -6] })],
      [316, mix(lips, { hips: [-8, 0, 24], chest: [14, 0, 12], head: [14, 0, -6] })],
      [328, burst],
      [366, burst],
      [396, G.shy],
      [446, G.shy],
      [470, G.laugh],
      [506, G.laugh],
      [540, G.bow],
      [572, G.bow],
      [640, EASE],
    ],
    move(t, out) {
      // it wants out
      const w = span(t, [190, 300, 320, 328]);
      bend(out, 2, 1.6 * w * Math.sin(t * 1.9));
      bend(out, 3, 2 * w * Math.sin(t * 2.3));
    },
    gaze: (t) => span(t, [60, 90, 190, 230]) * 0.8 + span(t, [370, 390, 600, 630]) * 0.7,
    show(k, { t, x, mouth: m }) {
      if (t === 328) {
        k.fx.thunder(x - 1.9 * Math.sign(x || 1) * -1, 0.6);
        k.fx.shock(m.x, m.y, '#ffe27a', 1.6, 0.4);
        k.shake = Math.max(k.shake, 0.16);
        k.bolt = Math.max(k.bolt, 0.5);
      }
    },
  },
);

/** There is a leaf on his head, and somebody is very careful not to be hungry. */
const cub = duet<Whim>(
  'Листок не їсти',
  440,
  {
    way: [
      [20, 0],
      [84, 1.5],
      [300, 1.5],
      [380, 0],
    ],
    mood: [
      [0, 'calm'],
      [90, 'keen'],
      [150, 'awe'],
      [186, 'pain'],
      [250, 'glad'],
    ],
    sounds: [
      [100, 'peep'],
      [148, 'peck'],
      [190, 'ruffle'],
      [262, 'giggle'],
    ],
    frames: [
      [0, {}],
      [90, { nod: 16 }],
      [116, { nod: 22, tilt: 16, x: 0.1 }],
      [138, { nod: 22, tilt: -16, x: 0.1 }],
      [150, { x: 0.25, pitch: -20, nod: 4, jaw: 0.2 }],
      [160, { x: 0, sq: 0.9, nod: 10 }],
      [190, { yaw: 60, nod: -10, wing: 0.4 }],
      [226, { yaw: 60, nod: -10, wing: 0.4 }],
      [250, { nod: 8 }],
      [270, { ...kid.giggle, wing: 0.5 }],
      [304, { ...kid.giggle, wing: 0.4 }],
      [440, {}],
    ],
  },
  {
    mood: [
      [0, 'proud'],
      [96, 'keen'],
      [150, 'dread'],
      [206, 'rage'],
      [246, 'awe'],
      [270, 'glad'],
    ],
    sounds: [
      [36, 'hum'],
      [150, 'tock'],
      [206, 'rumble'],
      [300, 'creak'],
    ],
    frames: [
      [0, {}],
      [30, { nod: -8, wing: 0.2, roll: 8 }],
      [60, { nod: -8, wing: 0.2, roll: -8 }],
      [96, { nod: 4, look: 20 }],
      [146, { nod: -4 }],
      [152, { sq: 0.78, wing: 0.9, jaw: 0.8, shut: 1 }],
      [180, { sq: 0.86, wing: 1, look: 60 }],
      [208, { sq: 1.06, wing: 1, jaw: 1, nod: 16 }],
      [228, { sq: 1.04, wing: 0.8, jaw: 0.5, nod: 12 }],
      [252, { wing: 0.3, tilt: 14 }],
      [284, { nod: -20, wing: 0.6, bend: -8 }],
      [320, { nod: -20, wing: 0.6, bend: -8 }],
      [350, { nod: 8, wing: 0.3 }],
      [440, {}],
    ],
    show(k, { t, x, mouth: m }) {
      if (t === 208) k.fx.shock(x, 0.7, '#ffe27a', 0.6, 0.3);
      if (t === 150) k.fx.fleck({ x: m.x, y: m.y + 0.5, z: 0.1 }, 4, '#8fd46a', 1, 3);
    },
  },
);
export default { grown, cub } satisfies Scenes;
