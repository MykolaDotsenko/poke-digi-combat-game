import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { poses } from '../cast/veles/poses';

/** The hood on his head has ears. She is nearly sure that they moved. */
const G = gestures(EASE),
  V = gestures(poses.ease);
const doze = mix(poses.rests, { head: [-16, 0, -4], chest: [-20, 0, 8] }, { squint: 1 });

const grown = duet(
  'Шапка дихає',
  620,
  {
    way: [
      [40, 0],
      [150, 1.8],
      [268, 1.8],
      [300, 0.6],
      [440, 0.6],
      [540, 0],
    ],
    mood: [
      [0, 'keen'],
      [160, 'awe'],
      [268, 'dread'],
      [340, 'awe'],
      [420, 'glad'],
    ],
    sounds: [
      [166, 'sniff'],
      [270, 'crackle'],
      [280, 'mew'],
      [424, 'purr'],
    ],
    keys: [
      [0, EASE],
      [30, G.peer],
      [60, G.sneak],
      [140, G.sneak],
      [168, G.lift],
      [220, G.lift],
      [244, G.peer],
      [266, G.peer],
      [274, G.jolt],
      [306, G.hug],
      [350, G.hug],
      [384, G.peer],
      [424, G.laugh],
      [460, G.laugh],
      [500, G.aloof],
      [540, G.aloof],
      [620, EASE],
    ],
    move: (t, out) => bend(out, 2, 3 * span(t, [422, 430, 458, 466]) * Math.sin(t * 0.8)),
    gaze: (t) => span(t, [16, 34, 542, 560]) * 0.8,
    show(k, { t, core: c, d }) {
      if (t !== 270) return;
      k.fx.fleck({ x: c.x + d * 0.2, y: c.y, z: 0.25 }, 14, '#7dffe0', 3);
      k.bolt = Math.max(k.bolt, 0.25);
    },
  },
  {
    mood: [
      [0, 'calm'],
      [40, 'out'],
      [230, 'keen'],
      [268, 'rage'],
      [296, 'glad'],
    ],
    sounds: [
      [50, 'snooze'],
      [166, 'snooze'],
      [266, 'snort'],
      [302, 'chuckle'],
      [330, 'chuckle'],
    ],
    keys: [
      [0, V.ease],
      [30, poses.rests],
      [56, doze],
      [228, doze],
      [250, poses.rests],
      [268, poses.roar],
      [284, poses.roar],
      [304, V.laugh],
      [360, V.laugh],
      [400, V.offer],
      [450, V.offer],
      [490, V.nod],
      [540, V.nod],
      [620, V.ease],
    ],
    move: (t, out) => bend(out, 2, 3 * span(t, [302, 310, 358, 366]) * Math.sin(t * 0.8)),
    gaze: (t) => span(t, [286, 304, 572, 590]) * 0.8,
    show(k, { t, x }) {
      if (t === 268) k.fx.leaves(x, 1.4, 9, 3);
    },
  },
);

/** She has caught it. Now it wants to know who she is, and why, and why. */
const cub = duet<Whim>(
  'Впіймала питання',
  440,
  {
    way: [
      [20, 0],
      [80, 1.0],
      [130, 1.0],
      [146, 1.5],
      [300, 1.5],
      [400, 0],
    ],
    mood: [
      [0, 'keen'],
      [146, 'awe'],
      [200, 'keen'],
      [280, 'glad'],
    ],
    sounds: [
      [20, 'mew'],
      [146, 'mew'],
      [216, 'mew'],
      [290, 'giggle'],
    ],
    frames: [
      [0, {}],
      [20, kid.lurk],
      [126, kid.lurk],
      [138, { ...kid.fly, y: 0.4 }],
      [148, kid.land],
      [176, { bend: 12, nod: 14, tilt: 16 }],
      [230, { bend: 12, nod: 14, tilt: -16 }],
      [286, kid.giggle],
      [310, kid.giggle],
      [440, {}],
    ],
    move: (t) => ({ wag: 26 * span(t, [20, 30, 116, 126]) * Math.sin(t * 0.6) }),
  },
  {
    mood: [
      [0, 'calm'],
      [60, 'keen'],
      [146, 'dread'],
      [180, 'awe'],
      [270, 'glad'],
    ],
    sounds: [
      [60, 'peep'],
      [148, 'tock'],
      [196, 'peep'],
      [236, 'peep'],
      [280, 'giggle'],
    ],
    frames: [
      [0, {}],
      [40, { look: 30, nod: 6 }],
      [90, { look: -30, nod: 6 }],
      [130, { nod: 8 }],
      [148, { sq: 0.68, nod: -24, shut: 1 }],
      [180, { sq: 0.8, nod: -6 }],
      [200, { sq: 1.04, tilt: 22, jaw: 0.5 }],
      [240, { sq: 1.04, tilt: -22, jaw: 0.5 }],
      [280, { ...kid.giggle, wing: 0.6 }],
      [350, { ...kid.giggle, wing: 0.5 }],
      [440, {}],
    ],
    show(k, { t, x }) {
      if (t === 148) k.fx.leaves(x, 0.9, 7, 2);
    },
  },
);
export default { grown, cub } satisfies Scenes;
