import { EASE, mix } from '../render/poses';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { gestures, kid } from './gestures';
import { S, hammer, strikes } from './smith';
import { poses } from '../cast/svaroh/poses';
const E0 = gestures(EASE);

/** Hot iron, cold breath: it takes exactly two to make a good blade. */
const HITS = [130, 166, 202];
const breath = mix(E0.peer, { head: [-8, 0, -4], jaw: [-20], chest: [-10, 0, 8] });
const grown = duet(
  'Гарт на подиху',
  660,
  {
    mood: [
      [0, 'calm'],
      [120, 'keen'],
      [300, 'awe'],
      [430, 'glad'],
    ],
    sounds: [
      [70, 'preen'],
      [260, 'flap'],
      [440, 'ruffle'],
    ],
    keys: [
      [0, EASE],
      [90, E0.lift],
      [170, E0.aloof],
      [220, E0.aloof],
      [260, breath],
      [340, breath],
      [390, E0.peer],
      [440, E0.nod],
      [500, E0.bow],
      [560, E0.bow],
      [660, EASE],
    ],
    gaze: (t) => span(t, [230, 248, 612, 630]) * 0.8,
    show(k, { t, mouth, mate }) {
      if (mate && t > 262 && t < 336 && t % 5 === 0) k.fx.breathe((mouth.x * 2 + mate.hand.x) / 3, mouth.y - 0.1, 1, 0);
    },
  },
  {
    mood: [
      [0, 'keen'],
      [280, 'awe'],
      [380, 'proud'],
      [500, 'glad'],
    ],
    sounds: [...HITS.map((t) => [t, 'clank'] as const), [270, 'quench'], [400, 'clink'], [510, 'hum']],
    keys: [
      [0, S.ease],
      [70, hammer],
      [212, hammer],
      [250, S.reach],
      [340, S.reach],
      [390, poses.verdict],
      [450, poses.verdict],
      [500, S.bow],
      [560, S.bow],
      [660, S.ease],
    ],
    feet: [0.34, -0.3],
    move: strikes(HITS),
    gaze: (t) => span(t, [230, 248, 350, 368]) * 0.8 + span(t, [460, 478, 612, 630]) * 0.8,
    show(k, { t, x, d, hand }) {
      if (HITS.includes(t)) k.fx.sparks(x + d * 0.8, 0.6, 12, 4);
      if (t > 230 && t < 270 && t % 4 === 0) k.fx.embers(hand.x, hand.y, 1, 0.15);
    },
  },
);

/** A pot is a very good place to sit under when somebody keeps making it snow. */
const cub = duet<Whim>(
  'Сніг на казанку',
  430,
  {
    mood: [
      [0, 'calm'],
      [100, 'keen'],
      [250, 'awe'],
      [300, 'glad'],
    ],
    sounds: [
      [90, 'peck'],
      [160, 'peep'],
      [310, 'giggle'],
    ],
    frames: [
      [0, {}],
      [70, { x: 0.12, nod: 10 }],
      [90, { x: 0.22, nod: -16 }],
      [110, { x: 0.12, nod: 10, tilt: 12 }],
      [160, { sq: 1.06, nod: 18, wing: 0.8, jaw: 0.6 }],
      [230, { sq: 0.96, nod: 6, wing: 0.4 }],
      [310, kid.giggle],
      [376, kid.giggle],
      [430, {}],
    ],
    show(k, { t, x, d }) {
      if (t > 150 && t < 220 && t % 8 === 0) k.fx.breathe(x + d * 0.8, 1.1, 1, 0);
    },
  },
  {
    mood: [
      [0, 'keen'],
      [92, 'awe'],
      [170, 'pain'],
      [260, 'proud'],
      [310, 'glad'],
    ],
    sounds: [
      [92, 'clink'],
      [180, 'peep'],
      [262, 'clank'],
      [320, 'giggle'],
    ],
    frames: [
      [0, {}],
      [92, { sq: 0.86, shut: 0.8 }],
      [120, { nod: 14, tilt: -10 }],
      [180, { sq: 0.72, nod: -26, shut: 1, wing: 0 }],
      [234, { sq: 0.74, nod: -26, shut: 1, wing: 0 }],
      [262, { y: 0.12, sq: 1.12, nod: 18, wing: 1, jaw: 0.7 }],
      [320, kid.giggle],
      [380, kid.giggle],
      [430, {}],
    ],
    show(k, { t, x }) {
      if (t === 262) k.fx.embers(x, 0.9, 10, 0.3);
    },
  },
);
export default { grown, cub } satisfies Scenes;
