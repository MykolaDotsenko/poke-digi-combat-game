import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import { gestures, kid, laughs } from './gestures';
import { B, doze, seat, sip, snores, stretch } from './honey';
import { line, looks } from './news';
import type { Shape } from '../render/body';

const G = gestures(EASE),
  lick = mix(EASE, { chest: [-6, 0, 14], head: [-14, 8, 0], armN: [62, 12], foreN: [118], handN: [-20] }, { squint: 0.8 });
/** She has only wanted to see whether they are really in there. They are, and now her whiskers are sweet. */
const grown = duet(
  'Липкі вуса',
  700,
  {
    mood: [
      [0, 'weary'],
      [60, 'calm'],
      [250, 'keen'],
      [360, 'awe'],
      [440, 'glad'],
    ],
    sounds: [
      [30, 'yawn'],
      [90, 'snooze'],
      [170, 'snooze'],
      [256, 'huff'],
      [370, 'grumble'],
      [540, 'slurp'],
    ],
    keys: line(700, EASE, [20, 50, stretch], [80, 236, doze], [256, 280, B.jolt], [320, 390, B.shy], [440, 500, B.laugh], [540, 600, sip]),
    move(t, out) {
      snores(80, 240)(t, out);
      laughs(440, 502)(t, out);
    },
    gaze: looks([250, 430], [600, 670]),
    show(k, { t, x, d, size }) {
      if (t === 246) k.fx.swarm(x + d * 0.3, 1.1 * size, 16, 0.6, 2.4);
      if (t > 540 && t < 600 && t % 16 === 0) k.fx.spill(x + d * 0.4, 1.7 * size, 1, 0.2);
    },
  },
  {
    way: [
      [110, 0],
      [180, 0.9],
      [242, 0.9],
      [262, 0],
    ],
    mood: [
      [0, 'keen'],
      [180, 'glad'],
      [244, 'dread'],
      [330, 'awe'],
      [420, 'glad'],
    ],
    sounds: [
      [60, 'sniff'],
      [206, 'mew'],
      [246, 'spit'],
      [340, 'lick'],
      [400, 'lick'],
      [520, 'purr'],
    ],
    keys: line(
      700,
      EASE,
      [60, 180, G.sneak],
      [206, 238, mix(G.sneak, { armN: [92, 2], foreN: [16] })],
      [252, 300, G.jolt],
      [330, 460, lick],
      [520, 600, G.nod],
    ),
    move: (t: number, out: Shape) => bend(out, 5, 12 * span(t, [336, 346, 446, 458]) * Math.sin(t * 0.3)),
    gaze: looks([40, 240], [470, 670]),
  },
);
/** Two have been stroking each other for a minute, and one of them is sticky. Now both are. */
const cub = duet<Whim>(
  'Злиплися',
  430,
  {
    way: [
      [60, 0],
      [110, 0.85],
      [300, 0.85],
      [340, 0.1],
      [400, 0],
    ],
    mood: [
      [0, 'glad'],
      [150, 'awe'],
      [300, 'glad'],
    ],
    sounds: [
      [90, 'huff'],
      [160, 'pop'],
      [230, 'pop'],
      [302, 'thud'],
      [350, 'giggle'],
    ],
    frames: [
      [0, {}],
      [110, { bend: 6, fr: 60, fl: 60 }],
      [160, { sq: 1.06, bend: -12 }],
      [190, { sq: 0.94, bend: 8 }],
      [230, { sq: 1.06, bend: -16 }],
      [290, { sq: 1.1, bend: -20 }],
      [304, seat],
      [350, { ...seat, jaw: 0.6, shut: 1 }],
      [390, seat],
      [430, {}],
    ],
  },
  {
    way: [
      [60, 0],
      [110, 0.85],
      [300, 0.85],
      [340, 0.1],
      [400, 0],
    ],
    mood: [
      [0, 'glad'],
      [150, 'dread'],
      [300, 'glad'],
    ],
    sounds: [
      [80, 'mew'],
      [156, 'spit'],
      [236, 'mew'],
      [304, 'hop'],
      [360, 'giggle'],
    ],
    frames: [
      [0, {}],
      [110, { bend: 6, fr: 50, fl: 50 }],
      [160, { sq: 1.08, bend: -14, ear: -40 }],
      [190, { sq: 0.94, bend: 6 }],
      [230, { sq: 1.08, bend: -18, ear: -40 }],
      [290, { sq: 1.12, bend: -22, ear: -40 }],
      [306, { ...kid.land }],
      [350, kid.giggle],
      [390, kid.giggle],
      [430, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
