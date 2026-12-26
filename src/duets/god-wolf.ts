import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { W, breath, howl, rings, sing, wary } from './grey';

/** Both of them are heard three valleys away. They try it together, and somewhere a valley moves out. */
const G = gestures(EASE);
const roar = mix(G.laugh, { armN: [120, 40], foreN: [40], armF: [110, 40], foreF: [40], head: [28, 0, -6] });
const grown = duet(
  'На два голоси',
  680,
  {
    mood: [
      [0, 'proud'],
      [120, 'keen'],
      [250, 'awe'],
      [330, 'proud'],
      [480, 'awe'],
      [540, 'glad'],
    ],
    sounds: [
      [60, 'cough'],
      [100, 'far'],
      [342, 'far'],
      [350, 'rumble'],
      [560, 'hum'],
    ],
    keys: [
      [0, EASE],
      [56, G.nod],
      [92, roar],
      [124, roar],
      [160, G.peer],
      [300, G.peer],
      [336, roar],
      [430, roar],
      [470, G.jolt],
      [496, G.shy],
      [540, G.laugh],
      [580, G.laugh],
      [614, G.bow],
      [630, G.bow],
      [680, EASE],
    ],
    move: (t, out) => bend(out, 2, 3 * span(t, [540, 548, 576, 586]) * Math.sin(t * 0.8)),
    gaze: (t) => span(t, [130, 148, 310, 326]) * 0.8 + span(t, [490, 508, 646, 662]) * 0.8,
    show(k, { t, x, d }) {
      if (t === 100) k.bolt = Math.max(k.bolt, 0.35);
      if (t === 350) {
        k.fx.thunder(x + d * 0.9, 0.6);
        k.bolt = Math.max(k.bolt, 0.5);
        k.shake = Math.max(k.shake, 0.14);
      }
    },
  },
  {
    mood: [
      [0, 'calm'],
      [100, 'dread'],
      [170, 'keen'],
      [230, 'proud'],
      [470, 'awe'],
      [540, 'glad'],
    ],
    sounds: [
      [106, 'yip'],
      [214, 'howling'],
      [346, 'howling'],
      [480, 'answer'],
      [560, 'huff'],
    ],
    keys: [
      [0, EASE],
      [90, EASE],
      [104, wary],
      [140, wary],
      [170, W.lift],
      [196, breath],
      [216, howl],
      [290, howl],
      [316, W.nod],
      [330, breath],
      [348, howl],
      [440, howl],
      [480, W.jolt],
      [506, W.aloof],
      [540, W.laugh],
      [580, W.laugh],
      [614, W.nod],
      [634, W.nod],
      [680, EASE],
    ],
    move(t, out) {
      sing(214, 292)(t, out);
      sing(346, 444)(t, out);
    },
    gaze: (t) => span(t, [30, 48, 172, 186]) * 0.8 + span(t, [560, 576, 646, 662]) * 0.8,
    show(k, s) {
      rings(k, s, 218, 288);
      rings(k, s, 348, 436);
    },
  },
);
/** One is made of wood. The other one is made of the wish to carry wood. */
const cub = duet<Whim>(
  'Я не паличка!',
  430,
  {
    mood: [
      [0, 'proud'],
      [110, 'dread'],
      [190, 'rage'],
      [280, 'glad'],
    ],
    sounds: [
      [40, 'cough'],
      [120, 'peep'],
      [200, 'thud'],
      [300, 'giggle'],
    ],
    frames: [
      [0, {}],
      [40, { nod: 18, sq: 1.08 }],
      [90, { nod: 18, sq: 1.08 }],
      [112, { x: -0.1, sq: 0.8, nod: 8 }],
      [130, { x: -0.1, roll: 14, sq: 0.84 }],
      [160, { x: -0.1, roll: -14, sq: 0.84 }],
      [186, { sq: 1.1, wing: 1 }],
      [200, { sq: 0.78, wing: 0, nod: -10 }],
      [240, { nod: 10, tilt: 12 }],
      [300, kid.giggle],
      [350, kid.giggle],
      [430, {}],
    ],
    show(k, { t, x }) {
      if (t === 200) k.fx.dust(x, 5, 0.7);
    },
  },
  {
    way: [
      [60, 0],
      [106, 1.2],
      [180, 1.2],
      [214, 0.5],
      [340, 0.5],
      [410, 0],
    ],
    mood: [
      [0, 'keen'],
      [60, 'glad'],
      [202, 'dread'],
      [260, 'glad'],
    ],
    sounds: [
      [50, 'yip'],
      [118, 'growlet'],
      [204, 'yip'],
      [310, 'pant'],
    ],
    frames: [
      [0, {}],
      [40, { ...kid.lurk, ear: 40, wag: 20 }],
      [104, { nod: -4, jaw: 0.9, ear: 10 }],
      [120, { nod: -12, jaw: 0.2, look: 14, sq: 0.92 }],
      [148, { nod: -12, jaw: 0.2, look: -14, sq: 0.92 }],
      [178, { nod: -8, jaw: 0.2, tail: 40 }],
      [204, { ...kid.fly, x: -0.1, y: 0.3, ear: -60 }],
      [220, kid.land],
      [262, { pitch: -18, nod: 20, fr: 60, fl: 60, tail: 50, jaw: 0.6 }],
      [340, { pitch: -18, nod: 20, fr: 60, fl: 60, tail: 50, jaw: 0.6 }],
      [430, {}],
    ],
    move: (t) => ({ wag: 44 * span(t, [250, 266, 340, 370]) * Math.sin(t * 0.85) }),
  },
);
export default { grown, cub } satisfies Scenes;
