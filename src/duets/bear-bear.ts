import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { EASE, mix } from '../render/poses';
import { laughs } from './gestures';
import { B, doze, seat, snores, stretch } from './honey';
import { line, looks } from './news';

/** Two of them, one sleep. Whoever opens an eye first has lost, and both have opened one. */
const grown = duet(
  'Хто довше спить',
  700,
  {
    mood: [
      [0, 'calm'],
      [70, 'weary'],
      [300, 'keen'],
      [380, 'awe'],
      [470, 'glad'],
    ],
    sounds: [
      [50, 'yawn'],
      [120, 'snooze'],
      [210, 'snooze'],
      [386, 'huff'],
      [500, 'grumble'],
      [560, 'huff'],
    ],
    keys: line(
      700,
      EASE,
      [40, 76, stretch],
      [110, 284, doze],
      [310, 350, mix(doze, { head: [-20, 0, 10] }, { squint: 0.4 })],
      [384, 410, B.jolt],
      [470, 540, B.laugh],
      [590, 630, B.nod],
    ),
    move(t, out) {
      snores(110, 290)(t, out);
      laughs(470, 542)(t, out);
    },
    gaze: looks([300, 650]),
  },
  {
    way: [
      [430, 0],
      [470, 0.5],
      [600, 0.5],
      [660, 0],
    ],
    mood: [
      [0, 'calm'],
      [90, 'weary'],
      [340, 'keen'],
      [380, 'awe'],
      [480, 'glad'],
    ],
    sounds: [
      [80, 'yawn'],
      [165, 'snooze'],
      [255, 'snooze'],
      [386, 'huff'],
      [520, 'grumble'],
    ],
    keys: line(
      700,
      EASE,
      [70, 106, stretch],
      [140, 320, doze],
      [340, 366, mix(doze, { head: [-20, 0, 10] }, { squint: 0.4 })],
      [384, 410, B.jolt],
      [480, 560, B.offer],
      [600, 630, B.nod],
    ),
    move: snores(140, 326),
    gaze: looks([330, 650]),
  },
);
/** Where one of them ends is known to nobody, least of all to them. */
const cub = duet<Whim>(
  'Гора з двох',
  430,
  {
    way: [
      [60, 0],
      [120, 0.9],
      [330, 0.9],
      [400, 0],
    ],
    mood: [
      [0, 'keen'],
      [120, 'awe'],
      [190, 'glad'],
    ],
    sounds: [
      [64, 'honk'],
      [120, 'thud'],
      [200, 'giggle'],
      [300, 'pop'],
    ],
    frames: [
      [0, {}],
      [60, { sq: 0.8, bend: -12 }],
      [118, { nod: -20, sq: 1.04 }],
      [134, seat],
      [200, { ...seat, tilt: 16, jaw: 0.6 }],
      [290, { ...seat, tilt: 16, shut: 1 }],
      [330, {}],
      [430, {}],
    ],
  },
  {
    way: [
      [60, 0],
      [120, 0.9],
      [330, 0.9],
      [400, 0],
    ],
    mood: [
      [0, 'glad'],
      [120, 'awe'],
      [190, 'glad'],
    ],
    sounds: [
      [70, 'honk'],
      [122, 'thud'],
      [230, 'giggle'],
      [310, 'huff'],
    ],
    frames: [
      [0, {}],
      [60, { sq: 0.8, bend: -12 }],
      [118, { nod: -20, sq: 1.04 }],
      [134, seat],
      [200, { ...seat, tilt: 16, shut: 1 }],
      [290, { ...seat, tilt: 16, jaw: 0.6 }],
      [330, {}],
      [430, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
