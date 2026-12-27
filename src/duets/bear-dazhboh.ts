import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { EASE, mix } from '../render/poses';
import { gestures, kid, laughs } from './gestures';
import { B, doze, seat, snores, stretch } from './honey';
import { line, looks } from './news';
import { poses } from '../cast/dazhboh/poses';

const D = gestures(poses.ease);
/** He has promised to shine only through the tiniest of chinks. He does not know how that is done. */
const grown = duet(
  'Крізь шпаринку',
  720,
  {
    mood: [
      [0, 'weary'],
      [180, 'awe'],
      [300, 'weary'],
      [430, 'glad'],
    ],
    sounds: [
      [60, 'snooze'],
      [130, 'snooze'],
      [190, 'grumble'],
      [320, 'huff'],
      [430, 'yawn'],
      [570, 'hum'],
    ],
    keys: line(
      720,
      EASE,
      [30, 160, doze],
      [190, 250, B.deaf],
      [290, 380, mix(B.aloof, { head: [-10, 6, 56] }, { squint: 1 })],
      [424, 470, stretch],
      [520, 580, B.offer],
      [620, 660, B.bow],
    ),
    move: snores(30, 168),
    gaze: looks([470, 690]),
    show(k, { t, x, d, size }) {
      if (t > 520 && t < 620 && t % 12 === 0) k.fx.swarm(x + d * 0.3, 1.2 * size, 2, 0.7, 1.6);
    },
  },
  {
    mood: [
      [0, 'glad'],
      [150, 'keen'],
      [230, 'dread'],
      [420, 'glad'],
    ],
    sounds: [
      [40, 'whistle'],
      [170, 'glint'],
      [300, 'glint'],
      [440, 'laugh'],
      [590, 'laugh'],
    ],
    keys: line(
      720,
      D.ease,
      [40, 100, D.laugh],
      [150, 220, D.reach],
      [250, 300, D.shy],
      [330, 390, D.sneak],
      [430, 510, D.give],
      [580, 640, D.laugh],
    ),
    move: laughs(580, 642),
    gaze: looks([100, 400], [470, 690]),
    show(k, { t, hand: h }) {
      if ((t > 160 && t < 220) || (t > 430 && t < 510)) if (t % 6 === 0) k.fx.glints(h.x, h.y, 2, 0.8);
    },
  },
);
/** It sits on the belly, it is warm, and it cannot be eaten. He has tried. */
const cub = duet<Whim>(
  'Зайчик на пузі',
  430,
  {
    mood: [
      [0, 'calm'],
      [80, 'awe'],
      [150, 'keen'],
      [280, 'glad'],
    ],
    sounds: [
      [90, 'sniff'],
      [150, 'slurp'],
      [210, 'clap'],
      [300, 'giggle'],
    ],
    frames: [
      [0, {}],
      [50, seat],
      [90, { ...seat, nod: -24 }],
      [140, { ...seat, nod: -34, jaw: 0.6 }],
      [180, { ...seat, nod: -10, tilt: 16 }],
      [210, { ...seat, fr: 70, fl: 70, nod: -20 }],
      [240, { ...seat, nod: -20 }],
      [300, { ...seat, jaw: 0.6, shut: 1 }],
      [360, { ...seat, jaw: 0.6, shut: 1 }],
      [430, {}],
    ],
    show(k, { t, x }) {
      if (t > 70 && t < 280 && t % 10 === 0) k.fx.glints(x + 0.15 * Math.sin(t * 0.06), 0.5, 1, 0.2);
    },
  },
  {
    mood: [
      [0, 'proud'],
      [150, 'glad'],
    ],
    sounds: [
      [66, 'glint'],
      [230, 'glint'],
      [320, 'giggle'],
    ],
    frames: [
      [0, {}],
      [66, { sq: 1.08, nod: 10, fr: 60 }],
      [140, { tilt: 14, fr: 50 }],
      [200, { tilt: -14, fr: 60 }],
      [270, { tilt: 14, fr: 50 }],
      [320, kid.giggle],
      [370, kid.giggle],
      [430, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
