import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Habit, Whim } from '../render/habit';
import { duet, type Duet } from './score';
import { gestures, kid } from './gestures';

/** For those who have no scene of their own yet, and for the young who meet themselves. */
const G = gestures(EASE);

/** Strangers: a bow, a careful paw, and each goes home. */
const polite = () => ({
  way: [
    [20, 0],
    [100, 0.95],
    [330, 0.95],
    [410, 0],
  ] as const,
  mood: [
    [0, 'calm'],
    [120, 'awe'],
    [230, 'glad'],
  ] as const,
  sounds: [[228, 'thud']] as const,
  keys: [
    [0, EASE],
    [104, EASE],
    [134, G.bow],
    [164, G.bow],
    [198, G.peer],
    [226, G.reach],
    [262, G.reach],
    [300, G.nod],
    [330, EASE],
    [440, EASE],
  ] as const,
  gaze: (t: number) => span(t, [170, 196, 380, 420]) * 0.7,
  touch: [{ limb: 'armN', to: 'mate', on: 'hand', at: () => [-0.05, 0.03, 0.04] as const, when: [204, 228, 258, 284] }] as const,
});
const grown = duet<Habit>('Знайомство', 440, polite(), { ...polite(), sounds: [] });

/** The same hop, the same look, the same idea: a mirror that pushes back. */
const twin = (late: number): Omit<Whim, 'name' | 'time'> & { way: Duet['a']['way'] } => ({
  way: [
    [20, 0],
    [80, 0.86],
    [380, 0.86],
    [440, 0],
  ],
  mood: [
    [0, 'calm'],
    [84, 'awe'],
    [196, 'keen'],
    [272, 'pain'],
    [316, 'glad'],
  ],
  sounds: [
    [188 + late, 'peep'],
    [272, 'thud'],
    [330 + late, 'giggle'],
  ],
  frames: [
    [0, {}],
    [84, {}],
    [104 + late, { tilt: 24, nod: 8 }],
    [122 + late, { tilt: 24, nod: 8 }],
    [140 + late, { tilt: -24, nod: 8 }],
    [156 + late, { tilt: -24, nod: 8 }],
    [174, { sq: 0.72 }],
    [186, { ...kid.fly, y: 0.44 }],
    [198, kid.land],
    [222, { sq: 0.8, bend: -10, nod: 6, wag: 30 }],
    [252, { sq: 0.72, bend: -14, wag: -30 }],
    // both had the same idea at the same time
    [264, { ...kid.fly, x: 0.15, y: 0.2 }],
    [272, { x: 0.4, y: 0.14, sq: 0.84, shut: 1, bend: -6 }],
    [286, { x: -0.3, pitch: 26, sq: 0.8, br: 36, bl: 36, wide: 14, shut: 1 }],
    [312, { x: -0.3, pitch: 20, sq: 0.88, br: 30, bl: 30, wide: 12 }],
    [330 + late, { ...kid.giggle, x: -0.3 }],
    [366, { ...kid.giggle, x: -0.3 }],
    [384, {}],
    [460, {}],
  ],
  move: (t) => ({
    tilt: 12 * span(t, [288, 296, 310, 324]) * Math.sin(t * 0.24),
    sq: 0.05 * span(t, [330, 338, 356, 366]) * Math.sin(t * 0.9 + late),
  }),
  show(k, { t, mouth: m, d }) {
    if (t === 272) k.fx.fleck({ x: m.x + d * 0.1, y: m.y, z: m.z + 0.1 }, 8, '#fff3c9', 2);
    if (t === 286) k.fx.dust(m.x - d * 0.4, 4, 0.5);
  },
});
const cub = duet<Whim>('Двійник', 460, twin(0), twin(9));

/** Somebody grown and somebody small, whoever they are. */
const elder = duet<Habit, Whim>(
  'Малий гість',
  400,
  {
    mood: [
      [0, 'calm'],
      [100, 'awe'],
      [170, 'glad'],
    ],
    sounds: [],
    keys: [
      [0, EASE],
      [90, G.nod],
      [140, G.kneel],
      [170, mix(G.kneel, { head: [-8, 0, -4] })],
      [270, G.kneel],
      [330, EASE],
      [400, EASE],
    ],
    move(t, out) {
      bend(out, 3, 2 * Math.sin(t * 0.06));
    },
    touch: [
      { limb: 'armN', to: 'mate', on: 'mouth', at: (t) => [0.02, 0.4 + 0.04 * Math.sin(t * 0.17), 0.05], when: [150, 176, 262, 288] },
    ],
  },
  {
    way: [
      [20, 0],
      [120, 2.2],
      [300, 2.2],
      [390, 0],
    ],
    mood: [
      [0, 'awe'],
      [180, 'glad'],
    ],
    sounds: [
      [130, 'peep'],
      [200, 'giggle'],
    ],
    frames: [
      [0, {}],
      [130, { nod: 18 }],
      [180, { ...kid.sit, nod: 6, shut: 0.8 }],
      [270, { ...kid.sit, nod: 6, shut: 0.8 }],
      [300, {}],
      [400, {}],
    ],
    move: (t) => ({ nod: 5 * span(t, [180, 190, 260, 270]) * Math.sin(t * 0.17), wag: 24 * Math.sin(t * 0.2) }),
  },
);
export const anybody = { grown, cub, elder };
