import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Whim } from '../render/habit';
import { duet, type Scenes } from './score';
import { kid } from './gestures';
import { S, tap, taps } from './smith';
import { W, nose, wary } from './grey';

/** It is round, it is iron, and it is not a collar. It takes a while until that is clear. */
const HITS = [70, 96, 122];
const hang = mix(W.nod, { armN: [36, -4], foreN: [104], head: [-24, 0, 0] });
const grown = duet(
  'Це не нашийник',
  700,
  {
    mood: [
      [0, 'keen'],
      [150, 'proud'],
      [250, 'awe'],
      [380, 'calm'],
      [560, 'glad'],
    ],
    sounds: [...HITS.map((t) => [t, 'clink'] as const), [160, 'hum'], [300, 'cough'], [570, 'laugh']],
    keys: [
      [0, S.ease],
      [44, tap],
      [128, tap],
      [170, S.offer],
      [250, S.offer],
      [290, S.shy],
      [330, S.shy],
      [370, S.give],
      [450, S.give],
      [490, S.nod],
      [560, S.laugh],
      [600, S.laugh],
      [630, S.nod],
      [652, S.nod],
      [700, S.ease],
    ],
    move(t, out) {
      taps(HITS, 36)(t, out);
      bend(out, 2, 3 * span(t, [558, 566, 596, 606]) * Math.sin(t * 0.8));
    },
    gaze: (t) => span(t, [136, 154, 664, 682]) * 0.8,
    show(k, { t, x, d }) {
      if (HITS.includes(t)) k.fx.sparks(x + d * 0.8, 0.5, 6, 3);
      if (t > 370 && t < 440 && t % 12 === 0) k.fx.glints(x + d * 0.75, 1.4, 2, 0.8);
    },
  },
  {
    way: [
      [370, 0],
      [410, 0.6],
      [560, 0.6],
      [630, 0],
    ],
    mood: [
      [0, 'calm'],
      [170, 'rage'],
      [290, 'keen'],
      [420, 'awe'],
      [540, 'glad'],
    ],
    sounds: [
      [176, 'growl'],
      [320, 'sniff'],
      [346, 'sniff'],
      [450, 'lick'],
      [560, 'yip'],
    ],
    keys: [
      [0, EASE],
      [50, W.peer],
      [130, W.peer],
      [172, wary],
      [260, wary],
      [310, nose],
      [370, nose],
      [410, W.reach],
      [440, W.reach],
      [470, hang],
      [520, hang],
      [556, W.lift],
      [600, W.lift],
      [634, W.nod],
      [654, W.nod],
      [700, EASE],
    ],
    gaze: (t) => span(t, [20, 38, 450, 466]) * 0.8 + span(t, [540, 558, 664, 682]) * 0.8,
    show(k, { t, core: c }) {
      if (t === 486) k.fx.glints(c.x, c.y, 8, 1.4);
    },
  },
);
/** The world is dark, round, and rings when it walks into something. */
const cub = duet<Whim>(
  'Хто вимкнув день?',
  430,
  {
    mood: [
      [0, 'calm'],
      [90, 'awe'],
      [180, 'keen'],
      [260, 'glad'],
    ],
    sounds: [
      [96, 'clank'],
      [150, 'peep'],
      [214, 'clank'],
      [310, 'giggle'],
    ],
    frames: [
      [0, {}],
      [80, { nod: -8 }],
      [96, { sq: 1.1, nod: 14 }],
      [140, { x: 0.1, nod: 10, tilt: 14 }],
      [190, { x: 0.2, wing: 1, sq: 1.06 }],
      [214, { x: 0.24, wing: 0.4, pitch: 12, sq: 0.94 }],
      [250, { nod: 12 }],
      [310, kid.giggle],
      [356, kid.giggle],
      [430, {}],
    ],
    show(k, { t, x, d }) {
      if (t === 96 || t === 214) k.fx.sparks(x + d * 0.7, 0.6, 5, 2.4);
    },
  },
  {
    mood: [
      [0, 'keen'],
      [100, 'dread'],
      [216, 'awe'],
      [280, 'glad'],
    ],
    sounds: [
      [60, 'sniff'],
      [104, 'whine'],
      [160, 'whine'],
      [220, 'yip'],
      [320, 'giggle'],
    ],
    frames: [
      [0, {}],
      [60, { nod: -14, x: 0.2 }],
      [90, { nod: -24, x: 0.3, sq: 0.86 }],
      [104, { nod: -20, x: 0.2, sq: 0.74, shut: 1, ear: -60 }],
      [140, { x: 0.1, look: 34, sq: 0.8, shut: 1, ear: -60 }],
      [180, { x: 0.1, look: -34, sq: 0.8, shut: 1, ear: -60 }],
      [214, { x: -0.1, sq: 1.12, nod: 16, ear: 40 }],
      [240, { x: -0.1, sq: 0.9, nod: 4 }],
      [320, kid.giggle],
      [366, kid.giggle],
      [430, {}],
    ],
  },
);
export default { grown, cub } satisfies Scenes;
