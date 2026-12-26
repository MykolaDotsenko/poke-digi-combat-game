import { EASE, mix } from '../render/poses';
import { bend } from '../render/body';
import { span } from '../render/units';
import type { Habit, Whim } from '../render/habit';
import { duet } from './score';
import { KNEEL, gestures, kid } from './gestures';

/** What the gods are like with somebody small. The beasts have theirs in elders.ts. */
const G = gestures(EASE);
const boom = mix(G.kneel, { chest: [6, 0, 12], head: [20, 0, -4], armN: [40, 30], foreN: [50], armF: [30, 30], foreF: [50], jaw: [-18] });
/** He teaches how to thunder. The pupil is better at it than he would like. */
export const god = duet<Habit, Whim>(
  'Урок грому',
  640,
  {
    feet: [...KNEEL],
    mood: [
      [0, 'calm'],
      [70, 'proud'],
      [200, 'keen'],
      [330, 'dread'],
      [400, 'awe'],
      [470, 'glad'],
    ],
    sounds: [
      [74, 'cough'],
      [120, 'far'],
      [396, 'hum'],
      [500, 'hum'],
    ],
    keys: [
      [0, EASE],
      [50, G.kneel],
      [96, G.heed],
      [118, boom],
      [150, boom],
      [190, G.heed],
      [320, G.heed],
      [332, G.kneeDeaf],
      [376, G.kneeDeaf],
      [410, G.heed],
      [470, G.kneel],
      [580, G.kneel],
      [640, EASE],
    ],
    move(t, out) {
      bend(out, 3, -5 * span(t, [200, 212, 290, 304]) * Math.max(0, Math.sin((t - 200) * 0.2)));
      bend(out, 2, 1.5 * span(t, [470, 484, 560, 580]) * Math.sin(t * 0.16));
    },
    gaze: (t) => span(t, [40, 60, 326, 336]) * 0.8 + span(t, [390, 410, 590, 620]) * 0.8,
    touch: [
      // the hand could cover all of the pupil
      {
        limb: 'armN',
        to: 'mate',
        on: 'mouth',
        at: (t) => [0.3, 0.3 + 0.04 * Math.abs(Math.sin(t * 0.11)), 0],
        when: [470, 496, 556, 580],
      },
    ],
    show(k, { t, x }) {
      if (t === 120) k.fx.shock(x, 1.6, '#ffe27a', 0.8, 0.3);
    },
  },
  {
    way: [
      [410, 0],
      [470, 1.5],
      [566, 1.5],
      [630, 0],
    ],
    mood: [
      [0, 'calm'],
      [120, 'awe'],
      [220, 'keen'],
      [328, 'strike'],
      [352, 'awe'],
      [384, 'glad'],
    ],
    sounds: [
      [226, 'peep'],
      [262, 'peep'],
      [330, 'thud'],
      [390, 'giggle'],
    ],
    frames: [
      [0, {}],
      [116, { nod: 8 }],
      [124, { sq: 0.8, ear: -30, shut: 0.7 }],
      [160, { sq: 0.96, nod: 8, ear: 10 }],
      [214, { nod: -10 }],
      [227, { nod: 14, jaw: 0.3, sq: 1.04 }],
      [246, { nod: -4 }],
      [263, { nod: 16, jaw: 0.4, sq: 1.05 }],
      [290, { nod: -12, bend: -8, sq: 0.92 }],
      [320, { nod: -20, bend: -14, sq: 0.76, tail: -20 }],
      [330, { y: 0.14, nod: 20, bend: 10, sq: 1.1, jaw: 1, wing: 1, ear: 20 }],
      [346, { sq: 0.86, jaw: 0.9, wing: 0.8 }],
      [366, { sq: 0.94, tilt: 14, ear: 10 }],
      [390, kid.giggle],
      [420, kid.giggle],
      [470, { nod: 8 }],
      [500, { nod: 4, sq: 0.94, shut: 1 }],
      [552, { nod: 4, sq: 0.94, shut: 1 }],
      [576, {}],
      [640, {}],
    ],
    move: (t) => ({ wag: 26 * span(t, [380, 396, 560, 576]) * Math.sin(t * 0.3) }),
    show(k, { t, x }) {
      if (t !== 330) return;
      k.fx.shock(x, 0.6, '#ffe27a', 1.8, 0.45);
      k.fx.dust(x, 8, 0.8);
      k.shake = Math.max(k.shake, 0.2);
      k.bolt = Math.max(k.bolt, 0.5);
    },
  },
);
