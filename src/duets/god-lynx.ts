import { EASE, mix } from '../render/poses';
import { bend, twist } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';

/** Something of his rumbles inside of her. He puts his ear to it, and it answers him. */
const G = gestures(EASE);
const listen = mix(G.peer, { hips: [-26, 0, 26], spine: [-10], chest: [-12, 8, 10], head: [-6, 22, 18], armN: [20, 16], foreN: [70] });
const sky = mix(EASE, { chest: [10, 0, 12], head: [26, 0, -8], armN: [168, 12], foreN: [10], handN: [-70], armF: [-6, 24], foreF: [36] });

const grown = duet(
  'Чий це грім?',
  640,
  {
    way: [
      [40, 0],
      [130, 1.75],
      [452, 1.75],
      [580, 0],
    ],
    mood: [
      [0, 'keen'],
      [150, 'calm'],
      [222, 'awe'],
      [272, 'glad'],
      [340, 'proud'],
      [420, 'glad'],
    ],
    sounds: [
      [26, 'far'],
      [270, 'cough'],
      [346, 'far'],
      [430, 'hum'],
    ],
    keys: [
      [0, EASE],
      [24, G.peer],
      [44, EASE],
      [132, EASE],
      [160, listen],
      [218, listen],
      [226, G.jolt],
      [252, G.jolt],
      [282, G.laugh],
      [318, G.laugh],
      [344, sky],
      [386, sky],
      [420, G.nod],
      [450, G.offer],
      [476, EASE],
      [640, EASE],
    ],
    move(t, out) {
      bend(out, 2, 3 * span(t, [278, 286, 310, 320]) * Math.sin(t * 0.8));
      bend(out, 3, -5 * span(t, [414, 422, 440, 450]) * Math.max(0, Math.sin((t - 414) * 0.35)));
    },
    gaze: (t) => span(t, [10, 24, 330, 344]) * 0.7 + span(t, [396, 412, 570, 600]) * 0.7,
    show(k, { t, x }) {
      if (t > 346 && t < 384 && t % 5 === 0) k.fx.aura(x, 1.3, 1.6, 'thunder', false);
    },
  },
  {
    mood: [
      [0, 'calm'],
      [28, 'dread'],
      [140, 'awe'],
      [216, 'dread'],
      [250, 'awe'],
      [350, 'keen'],
      [392, 'glad'],
      [480, 'proud'],
    ],
    sounds: [
      [30, 'mew'],
      [180, 'purr'],
      [216, 'crackle'],
      [352, 'static'],
      [392, 'crackle'],
      [440, 'purr'],
    ],
    keys: [
      [0, EASE],
      [28, G.jolt],
      [50, G.hug],
      [120, G.hug],
      [150, G.lift],
      [212, G.lift],
      [218, G.jolt],
      [244, G.shy],
      [330, G.shy],
      [356, G.peer],
      [392, sky],
      [418, sky],
      [446, G.nod],
      [500, G.aloof],
      [540, G.aloof],
      [590, EASE],
      [640, EASE],
    ],
    move(t, out) {
      twist(out, 2, 2 * span(t, [50, 60, 110, 124]) * Math.sin(t * 1.5));
    },
    gaze: (t) => span(t, [46, 70, 470, 496]) * 0.8,
    show(k, { t, core: c, x, d }) {
      if (t === 216 || t === 392) {
        k.fx.fleck({ x: c.x + d * 0.2, y: c.y, z: 0.25 }, 16, '#7dffe0', 3);
        k.bolt = Math.max(k.bolt, 0.3);
      }
      if (t === 392) k.fx.shock(x + d * 0.2, 2.6, '#7dffe0', 0.9, 0.3);
    },
  },
);

/** The post stands still. The kitten is sure it has moved. */
const cub = duet<Whim>(
  'Воно ворухнулося!',
  460,
  {
    mood: [
      [0, 'calm'],
      [120, 'keen'],
      [170, 'calm'],
      [292, 'glad'],
    ],
    sounds: [
      [10, 'tock'],
      [124, 'creak'],
      [292, 'rumble'],
      [330, 'giggle'],
    ],
    frames: [
      [0, {}],
      [12, { sq: 1.06, nod: 4 }],
      [116, { sq: 1.06, nod: 4 }],
      [128, { sq: 1.04, nod: 4, look: 34 }],
      [146, { sq: 1.04, nod: 4, look: 34 }],
      [156, { sq: 1.06, nod: 4 }],
      [284, { sq: 1.06, nod: 4 }],
      [292, { sq: 1.12, y: 0.16, wing: 1, jaw: 1, nod: 16 }],
      [304, { sq: 0.86, wing: 0.8, jaw: 0.7 }],
      [330, { ...kid.giggle, wing: 0.7 }],
      [400, { ...kid.giggle, wing: 0.6 }],
      [460, {}],
    ],
    move: (t) => ({ roll: 7 * span(t, [326, 334, 390, 402]) * Math.sin(t * 0.5) }),
    show(k, { t, x }) {
      if (t === 292) k.fx.shock(x, 0.7, '#ffe27a', 0.8, 0.3);
      if (t === 304) k.fx.dust(x, 4, 0.6);
    },
  },
  {
    way: [
      [20, 0],
      [76, 1.55],
      [294, 1.55],
      [318, 0.3],
      [360, 0.3],
      [410, 0],
    ],
    mood: [
      [0, 'keen'],
      [90, 'calm'],
      [132, 'awe'],
      [180, 'keen'],
      [294, 'dread'],
      [344, 'glad'],
    ],
    sounds: [
      [90, 'mew'],
      [136, 'static'],
      [230, 'mew'],
      [295, 'crackle'],
      [350, 'giggle'],
    ],
    frames: [
      [0, {}],
      [16, kid.lurk],
      [78, kid.lurk],
      [96, { bend: 10, nod: 14, tilt: 14 }],
      [118, { yaw: 60, nod: 6 }],
      [134, { yaw: 60, look: -50, ear: 14 }],
      [150, { bend: 12, nod: 10, ear: 10 }],
      [190, { bend: 14, nod: 4, tilt: -16, x: 0.1 }],
      [226, { bend: 14, nod: 4, tilt: 16, x: 0.1 }],
      [244, { fr: 84, bend: 12, x: 0.15 }],
      [262, { fr: 50, bend: 10, x: 0.1 }],
      [280, { fr: 84, bend: 12, x: 0.15 }],
      [294, { y: 0.5, fr: 60, fl: 60, br: -40, bl: -40, ear: 30, tail: -40, jaw: 0.9 }],
      [318, { sq: 0.72, ear: -40, tail: -30 }],
      [340, { sq: 0.86, ear: 10, tilt: 10 }],
      [362, kid.giggle],
      [410, kid.giggle],
      [460, {}],
    ],
    move: (t) => ({ wag: 26 * span(t, [20, 30, 70, 80]) * Math.sin(t * 0.6) }),
    show(k, { t, x }) {
      if (t === 294) k.fx.fleck({ x, y: 0.7, z: 0.2 }, 10, '#7dffe0', 2);
    },
  },
);
export default { grown, cub } satisfies Scenes;
