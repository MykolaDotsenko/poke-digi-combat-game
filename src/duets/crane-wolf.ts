import { poses } from '../kin/crane/poses';
import { EASE } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { W, nose, they } from './grey';

/** He saw them go. Tonight he shows where. */
const C = gestures(poses.ease),
  STEPS = [170, 194, 218, 242, 266, 290, 330];
const grown = duet(
  'Сім слідів на снігу',
  680,
  {
    mood: [
      [0, 'calm'],
      [60, 'weary'],
      [170, 'keen'],
      [360, 'weary'],
      [500, 'calm'],
      [560, 'glad'],
    ],
    sounds: [[40, 'unfold'], [150, 'preen'], ...STEPS.map((t) => [t, 'peck'] as const), [540, 'ruffle']],
    keys: [
      [0, C.ease],
      [50, C.aloof],
      [100, C.aloof],
      [150, C.reach],
      [300, C.reach],
      [340, C.offer],
      [390, C.offer],
      [440, C.bow],
      [500, C.bow],
      [550, C.nod],
      [600, C.nod],
      [680, C.ease],
    ],
    gaze: (t) => span(t, [108, 126, 420, 440]) * 0.7 + span(t, [510, 528, 636, 654]) * 0.8,
    show(k, { t, x, d }) {
      const i = STEPS.indexOf(t);
      if (i >= 0) k.fx.breathe(x + d * (0.6 + i * 0.16), 0.12, 5, 0);
    },
  },
  {
    mood: [
      [0, 'calm'],
      [150, 'keen'],
      [300, 'awe'],
      [400, 'weary'],
      [470, 'awe'],
      [570, 'glad'],
    ],
    sounds: [
      [196, 'sniff'],
      [244, 'sniff'],
      [292, 'sniff'],
      [470, 'answer'],
      [590, 'huff'],
    ],
    keys: [
      [0, EASE],
      [130, EASE],
      [180, nose],
      [310, nose],
      [350, W.lift],
      [400, W.lift],
      [440, W.nod],
      [470, W.jolt],
      [500, W.lift],
      [560, W.lift],
      [600, W.bow],
      [630, W.bow],
      [680, EASE],
    ],
    move: (t, out) => bend(out, 3, 3 * span(t, [180, 190, 296, 310]) * Math.sin(t * 0.5)),
    gaze: (t) => span(t, [60, 80, 160, 176]) * 0.8 + span(t, [560, 578, 640, 656]) * 0.8,
    show: (k, s) => they(k, s, 462, 610, 3),
  },
);
/** One ear stands, the other one does not. A feather helps. For a moment. */
const cub = duet<Whim>(
  'Підпірка для вуха',
  420,
  {
    way: [
      [30, 0],
      [80, 1.1],
      [250, 1.1],
      [330, 0],
    ],
    mood: [
      [0, 'calm'],
      [60, 'keen'],
      [180, 'proud'],
      [240, 'awe'],
      [290, 'glad'],
    ],
    sounds: [
      [96, 'peep'],
      [150, 'peck'],
      [300, 'giggle'],
    ],
    frames: [
      [0, {}],
      [84, { nod: 12, tilt: 14 }],
      [110, { nod: 12, tilt: -14 }],
      [130, { wing: 0.8, nod: -6 }],
      [150, { x: 0.12, nod: 16, wing: 0.3, sq: 1.06 }],
      [180, { nod: 18, sq: 1.08 }],
      [230, { nod: 8, tilt: 16 }],
      [300, kid.giggle],
      [350, kid.giggle],
      [420, {}],
    ],
  },
  {
    mood: [
      [0, 'calm'],
      [90, 'awe'],
      [160, 'proud'],
      [226, 'pain'],
      [270, 'glad'],
    ],
    sounds: [
      [100, 'whine'],
      [172, 'yip'],
      [232, 'sneeze'],
      [310, 'giggle'],
    ],
    frames: [
      [0, {}],
      [96, { nod: -8, ear: -30 }],
      [150, { sq: 0.92, nod: -4, ear: -30 }],
      [168, { nod: 16, ear: 40, sq: 1.08, tail: 30 }],
      [210, { nod: 18, ear: 40, sq: 1.08, tail: 30 }],
      [222, { nod: 22, ear: 30, shut: 0.7 }],
      [232, { bend: -14, nod: -28, ear: -40, shut: 1, sq: 0.84, jaw: 0.6 }],
      [262, { nod: 6, ear: -20, tilt: 12 }],
      [310, { ...kid.giggle, ear: 10 }],
      [356, { ...kid.giggle, ear: 10 }],
      [420, {}],
    ],
    show(k, { t, mouth: m, d }) {
      if (t === 232) k.fx.breathe(m.x, m.y + 0.2, 6, d);
    },
  },
);
export default { grown, cub } satisfies Scenes;
