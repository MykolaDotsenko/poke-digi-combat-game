import { mix } from '../../render/poses';
import { bend } from '../../render/body';
import { span } from '../../render/units';
import type { Endings } from '../score';
import { KNEEL, kid } from '../gestures';

/** What happens when one of the two is a cub, or both. */
export const godYoung: Omit<Endings, 'over'> = {
  /** He gives the other one shade, and is very proud of having some. */
  cub: {
    name: 'Під моїм листком',
    time: 330,
    up: 76,
    gap: 1.2,
    winner: () => ({
      mood: [
        [0, 'proud'],
        [40, 'awe'],
        [100, 'keen'],
        [190, 'glad'],
      ],
      sounds: [
        [16, 'tock'],
        [100, 'creak'],
        [140, 'rumble'],
        [214, 'giggle'],
      ],
      frames: [
        [0, {}],
        [16, { y: 0.12, wing: 0.9, jaw: 0.7, nod: 12 }],
        [28, { sq: 0.88, wing: 0.6 }],
        [60, { nod: -10, tilt: 12, wing: 0.3 }],
        [100, { x: 0.2, nod: -4, bend: -6, wing: 0.7 }],
        [140, { x: 0.2, sq: 1.1, wing: 1, nod: -8 }],
        [194, { x: 0.2, sq: 1.1, wing: 1, nod: -8 }],
        [216, { ...kid.giggle, x: 0.1, wing: 0.7 }],
        [274, { ...kid.giggle, wing: 0.6 }],
        [330, {}],
      ],
      move: (t) => ({ roll: 5 * span(t, [214, 222, 264, 276]) * Math.sin(t * 0.5) }),
      show(k, { t, x, mouth: m }) {
        if (t === 28) k.fx.dust(x, 4, 0.6);
        if (t === 140) k.fx.fleck({ x: m.x, y: m.y + 0.5, z: 0.1 }, 8, '#8fd46a', 1.2, 3);
      },
    }),
    loser: () => ({
      mood: [
        [114, 'awe'],
        [180, 'calm'],
        [216, 'glad'],
      ],
      sounds: [
        [120, 'peep'],
        [228, 'giggle'],
      ],
      frames: [
        [0, {}],
        [112, { sq: 0.92 }],
        [146, { nod: 20, tilt: 12 }],
        [190, { nod: 10, shut: 1, sq: 0.94 }],
        [208, { nod: 6 }],
        [230, kid.giggle],
        [284, kid.giggle],
        [330, {}],
      ],
      move: (t) => ({ sq: 0.05 * span(t, [228, 236, 274, 284]) * Math.sin(t * 0.9) }),
    }),
  },
  /** Somebody that small has stood up to thunder. That deserves a salute. */
  small: {
    name: 'Салют малому',
    time: 400,
    up: 74,
    gap: 1.6,
    winner(g) {
      const axe = mix(g.kneel, { chest: [6, 0, 12], head: [16, 0, -6], armN: [166, 10], foreN: [8], handN: [-70] });
      return {
        feet: [...KNEEL],
        mood: [
          [0, 'proud'],
          [36, 'dread'],
          [120, 'awe'],
          [190, 'proud'],
          [270, 'glad'],
        ],
        sounds: [
          [40, 'cough'],
          [204, 'far'],
          [222, 'far'],
          [300, 'hum'],
        ],
        keys: [
          [0, g.ease],
          [30, g.jolt],
          [70, g.kneel],
          [150, g.heed],
          [194, axe],
          [240, axe],
          [280, g.heed],
          [326, g.heed],
          [400, g.ease],
        ],
        move: (t, out) => bend(out, 3, -5 * span(t, [120, 130, 160, 172]) * Math.max(0, Math.sin((t - 120) * 0.25))),
        gaze: (t) => span(t, [50, 70, 180, 194]) * 0.8 + span(t, [250, 270, 370, 390]) * 0.8,
        show(k, { t, x, d }) {
          if (t !== 204 && t !== 222) return;
          k.fx.thunder(x - d * (t === 204 ? 1.4 : 2.4), 0.5);
          k.bolt = Math.max(k.bolt, 0.4);
        },
      };
    },
    loser: () => ({
      mood: [
        [112, 'awe'],
        [150, 'calm'],
        [206, 'awe'],
        [256, 'glad'],
      ],
      sounds: [
        [120, 'peep'],
        [262, 'giggle'],
        [300, 'thud'],
      ],
      frames: [
        [0, {}],
        [112, { sq: 0.92 }],
        [150, { nod: 14 }],
        [200, { nod: 14 }],
        [208, { sq: 0.76, ear: -30, shut: 0.7 }],
        [236, { nod: 24, ear: 20, wide: 8 }],
        [264, kid.giggle],
        [284, { sq: 0.8 }],
        [292, { y: 0.24, wing: 1, fr: 40, fl: 40, jaw: 0.6 }],
        [301, kid.land],
        [330, kid.giggle],
        [400, {}],
      ],
      move: (t) => ({ wag: 28 * span(t, [240, 256, 340, 370]) * Math.sin(t * 0.3) }),
      show(k, { t, x }) {
        if (t === 301) k.fx.dust(x, 3, 0.4);
      },
    }),
  },
  /** He stands guard before the one he has beaten. That one is five times his size. */
  big: {
    name: 'Стою на варті',
    time: 360,
    up: 96,
    gap: 1.4,
    winner: () => ({
      mood: [
        [0, 'proud'],
        [40, 'keen'],
        [130, 'awe'],
        [190, 'glad'],
      ],
      sounds: [
        [18, 'tock'],
        [60, 'creak'],
        [110, 'creak'],
        [150, 'rumble'],
        [250, 'giggle'],
      ],
      frames: [
        [0, {}],
        [18, { yaw: 180, sq: 0.9 }],
        [44, { yaw: 180, sq: 1.06, nod: 6 }],
        [62, { yaw: 180, sq: 1.06, look: 36 }],
        [84, { yaw: 180, sq: 1.06, look: 36 }],
        [104, { yaw: 180, sq: 1.06, look: -36 }],
        [126, { yaw: 180, sq: 1.06, look: -36 }],
        [148, { yaw: 360, sq: 0.94, nod: 16 }],
        [170, { yaw: 360, y: 0.12, wing: 1, jaw: 0.9, sq: 1.08, nod: 20 }],
        [184, { yaw: 360, sq: 0.88, wing: 0.7 }],
        [210, { yaw: 360, nod: 22 }],
        [252, { ...kid.giggle, yaw: 360, wing: 0.6 }],
        [306, { ...kid.giggle, yaw: 360, wing: 0.5 }],
        [360, { yaw: 360 }],
      ],
      show(k, { t, x }) {
        if (t === 184) k.fx.dust(x, 4, 0.6);
      },
    }),
    loser: (g) => ({
      mood: [
        [136, 'awe'],
        [196, 'glad'],
      ],
      sounds: [[222, 'giggle']],
      keys: [
        [0, g.ease],
        [134, g.peer],
        [178, g.peer],
        [200, g.nod],
        [224, g.laugh],
        [256, g.laugh],
        [290, g.bow],
        [320, g.bow],
        [360, g.ease],
      ],
      move: (t, out) => bend(out, 2, 2.5 * span(t, [222, 230, 248, 258]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [140, 156, 330, 350]) * 0.6,
    }),
  },
};
