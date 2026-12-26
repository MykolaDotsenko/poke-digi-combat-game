import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { W, nose } from './grey';

/** There is a line in the grass. She puts a paw over it, and looks at him. Of course she does. */
const G = gestures(EASE);
const paw = mix(G.sneak, { legN: [58, 6], shinN: [-20], head: [14, 0, -16] });
const post = mix(EASE, {
  hips: [2, 0, 26],
  chest: [8, 0, 10],
  head: [12, 0, -14],
  armN: [-12, 16],
  foreN: [40],
  armF: [2, 14],
  foreF: [40],
});
const grown = duet(
  'Лапа за межею',
  680,
  {
    way: [
      [60, 0],
      [100, 0.4],
      [170, 0.4],
      [200, 0],
      [250, 0],
      [290, 0.5],
      [360, 0.5],
      [386, 0],
      [600, 0],
    ],
    mood: [
      [0, 'keen'],
      [100, 'proud'],
      [176, 'awe'],
      [260, 'keen'],
      [366, 'dread'],
      [450, 'awe'],
      [540, 'glad'],
    ],
    sounds: [
      [104, 'mew'],
      [176, 'static'],
      [300, 'mew'],
      [368, 'static'],
      [560, 'purr'],
    ],
    keys: [
      [0, EASE],
      [60, G.sneak],
      [104, paw],
      [166, paw],
      [180, G.jolt],
      [210, G.aloof],
      [250, G.aloof],
      [294, paw],
      [356, paw],
      [370, G.jolt],
      [410, G.shy],
      [460, G.shy],
      [500, G.lift],
      [540, G.laugh],
      [580, G.laugh],
      [620, G.nod],
      [680, EASE],
    ],
    move: (t, out) => bend(out, 2, 3 * span(t, [540, 548, 578, 588]) * Math.sin(t * 0.8)),
    gaze: (t) => span(t, [100, 112, 190, 206]) * 0.9 + span(t, [280, 298, 640, 658]) * 0.8,
  },
  {
    mood: [
      [0, 'calm'],
      [110, 'keen'],
      [168, 'rage'],
      [230, 'calm'],
      [356, 'rage'],
      [430, 'weary'],
      [490, 'glad'],
    ],
    sounds: [
      [166, 'growl'],
      [240, 'huff'],
      [360, 'growl'],
      [470, 'huff'],
      [560, 'yip'],
    ],
    keys: [
      [0, EASE],
      [60, post],
      [120, post],
      [164, nose],
      [200, nose],
      [240, post],
      [330, post],
      [356, nose],
      [392, nose],
      [440, W.lift],
      [480, W.offer],
      [540, W.offer],
      [580, W.laugh],
      [612, W.laugh],
      [680, EASE],
    ],
    move: (t, out) => bend(out, 2, 3 * span(t, [580, 588, 606, 616]) * Math.sin(t * 0.8 + 1)),
    gaze: () => 0.9,
    show(k, { t, x, d }) {
      if (t === 164 || t === 356) k.fx.dust(x + d * 0.5, 4, 0.7);
    },
  },
);
/** Both of them have a tail each, and it is always somebody else's that is more interesting. */
const cub = duet<Whim>(
  'Чий хвіст кращий',
  430,
  {
    mood: [
      [0, 'keen'],
      [100, 'glad'],
      [210, 'awe'],
      [280, 'glad'],
    ],
    sounds: [
      [60, 'mew'],
      [140, 'thud'],
      [300, 'purr'],
    ],
    frames: [
      [0, {}],
      [50, { ...kid.lurk, wag: 20 }],
      [90, { ...kid.lurk, wag: -20 }],
      [120, { ...kid.fly, x: 0.4, y: 0.4 }],
      [140, { ...kid.land, x: 0.5 }],
      [180, { x: 0.4, yaw: 180, tail: 40 }],
      [230, { x: 0.3, yaw: 360, nod: 10 }],
      [300, { ...kid.giggle, yaw: 360 }],
      [350, { ...kid.giggle, yaw: 360 }],
      [430, { yaw: 360 }],
    ],
    move: (t) => ({ wag: 26 * span(t, [180, 190, 340, 380]) * Math.sin(t * 0.5) }),
  },
  {
    mood: [
      [0, 'glad'],
      [110, 'awe'],
      [180, 'keen'],
      [260, 'glad'],
    ],
    sounds: [
      [40, 'yip'],
      [146, 'yip'],
      [210, 'pant'],
      [310, 'giggle'],
    ],
    frames: [
      [0, {}],
      [40, { look: 30, tail: 40 }],
      [100, { look: 30, tail: 40 }],
      [126, { x: -0.1, sq: 0.76, ear: -40 }],
      [150, { x: -0.2, y: 0.3, yaw: 90, jaw: 0.6 }],
      [170, { x: -0.2, yaw: 180, sq: 0.86 }],
      [210, { x: -0.1, yaw: 360, look: 30, jaw: 0.5 }],
      [260, { yaw: 360, nod: 10, tail: 30 }],
      [310, { ...kid.giggle, yaw: 360 }],
      [360, { ...kid.giggle, yaw: 360 }],
      [430, { yaw: 360 }],
    ],
    move: (t) => ({ wag: 40 * span(t, [30, 40, 100, 116]) * Math.sin(t * 0.8) + 40 * span(t, [250, 262, 350, 380]) * Math.sin(t * 0.8) }),
  },
);
export default { grown, cub } satisfies Scenes;
