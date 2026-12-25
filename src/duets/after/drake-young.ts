import { mix } from '../../render/poses';
import { bend } from '../../render/body';
import { span } from '../../render/units';
import type { Endings } from '../score';
import { KNEEL, kid } from '../gestures';

/** What happens when one of the two is a cub, or both. */
export const drakeYoung: Omit<Endings, 'over'> = {
  /** His first thought is always whether anybody is cold. */
  cub: {
    name: 'Тепла допомога',
    time: 320,
    up: 86,
    gap: 1.15,
    winner: () => ({
      mood: [
        [0, 'awe'],
        [36, 'keen'],
        [130, 'proud'],
        [176, 'pain'],
        [204, 'glad'],
      ],
      sounds: [
        [40, 'warm'],
        [140, 'coo'],
        [180, 'sneeze'],
        [220, 'giggle'],
      ],
      frames: [
        [0, {}],
        [20, { ...kid.peek, nod: -6 }],
        [36, { nod: 20, bend: 10, sq: 1.06 }],
        [46, { x: 0.3, nod: -14, bend: -8, jaw: 0.8 }],
        [92, { x: 0.3, nod: -14, bend: -8, jaw: 0.7 }],
        [112, { nod: 6 }],
        [136, { pitch: 14, bend: 12, nod: 18, sq: 1.04, tail: 20 }],
        [158, { pitch: 14, bend: 12, nod: 18, sq: 1.04, tail: 20 }],
        [174, { nod: 36, bend: 18, sq: 1.08, shut: 1, jaw: 0.7 }],
        [181, { nod: -32, bend: -16, sq: 0.8, shut: 1, jaw: 1, x: -0.4 }],
        [204, { x: -0.4, sq: 0.95, tilt: 12 }],
        [224, { ...kid.giggle, x: -0.3 }],
        [280, { ...kid.giggle, x: -0.3 }],
        [320, {}],
      ],
      move: (t) => ({ sq: 0.05 * span(t, [224, 232, 270, 280]) * Math.sin(t * 0.9) }),
      show(k, { t, mouth: m, d, size }) {
        if (t > 46 && t < 92 && t % 5 === 0) k.fx.wisp({ x: m.x + d * 0.15, y: m.y, z: m.z }, 1, '#ffb066', d * 1.3, 0, 0.08);
        if (t !== 181) return;
        k.fx.wisp({ x: m.x + d * 0.15, y: m.y, z: m.z }, 9, '#8b7f86', d * 2.4, 0.4, 0.2 * size + 0.05);
        k.fx.fleck({ x: m.x + d * 0.15, y: m.y, z: m.z }, 9, '#ff9a3c', 2.2);
      },
    }),
    loser: () => ({
      mood: [
        [126, 'awe'],
        [184, 'dread'],
        [214, 'glad'],
      ],
      sounds: [
        [128, 'peep'],
        [190, 'thud'],
        [232, 'giggle'],
      ],
      frames: [
        [0, {}],
        [124, { sq: 0.92 }],
        [140, { nod: 10, tilt: 12 }],
        [178, { nod: 10, tilt: -8 }],
        [190, { x: -0.6, y: 0.04, sq: 0.8, pitch: 22, shut: 1, br: 30, bl: 30, wing: 0.8 }],
        [212, { x: -0.6, pitch: 16, sq: 0.88, br: 26, bl: 26 }],
        [234, { ...kid.giggle, x: -0.5 }],
        [284, { ...kid.giggle, x: -0.5 }],
        [320, {}],
      ],
      move: (t) => ({ sq: 0.05 * span(t, [234, 242, 274, 284]) * Math.sin(t * 0.9 + 1) }),
    }),
  },
  /** The palm is larger than the visitor. */
  small: {
    name: 'Велика долоня',
    time: 390,
    up: 80,
    gap: 1.5,
    winner(g) {
      const low = mix(g.kneel, { head: [-14, 0, -2] });
      return {
        feet: [...KNEEL],
        mood: [
          [0, 'calm'],
          [30, 'dread'],
          [150, 'awe'],
          [200, 'glad'],
        ],
        sounds: [
          [44, 'grumble'],
          [190, 'coo'],
          [260, 'warm'],
        ],
        keys: [
          [0, g.ease],
          [50, low],
          [296, low],
          [344, g.nod],
          [390, g.ease],
        ],
        move: (t, out) => bend(out, 2, 0.8 * Math.sin(t * 0.07)),
        touch: [
          { limb: 'armN', to: 'floor', at: (t) => [0.78, 0.16 + 0.05 * span(t, [156, 170, 270, 290]), 0.16], when: [36, 62, 290, 320] },
        ],
        show(k, { t, hand: h }) {
          if (t > 60 && t < 290 && t % 15 === 0) k.fx.wisp({ x: h.x, y: h.y + 0.1, z: h.z + 0.05 }, 1, '#ffcf9e', 0, 0.5, 0.07);
        },
      };
    },
    loser: () => ({
      mood: [
        [120, 'awe'],
        [170, 'glad'],
      ],
      sounds: [
        [124, 'sniff'],
        [160, 'thud'],
        [184, 'giggle'],
        [250, 'peep'],
      ],
      frames: [
        [0, {}],
        [118, { sq: 0.92 }],
        [134, { ...kid.peek, nod: -14 }],
        [148, { sq: 0.72 }],
        [156, { ...kid.fly, x: 0.4, y: 0.3 }],
        [166, { x: 0.75, y: 0.16, pitch: 14, bend: 10, fr: 74, fl: 70 }],
        [186, { x: 0.75, y: 0.12, pitch: 14, bend: 8, fr: 70, fl: 66, nod: 22 }],
        [280, { x: 0.75, y: 0.12, pitch: 14, bend: 8, fr: 70, fl: 66, nod: -4, shut: 1 }],
        [300, { x: 0.3, y: 0.05 }],
        [330, { nod: 18, jaw: 0.4 }],
        [390, {}],
      ],
      move: (t) => ({
        wag: 30 * span(t, [160, 176, 270, 290]) * Math.sin(t * 0.26),
        tilt: 8 * span(t, [180, 200, 260, 280]) * Math.sin(t * 0.1),
      }),
    }),
  },
  /** If he does not get up by himself, he has to be pulled. */
  big: {
    name: 'Тягну-тягну',
    time: 360,
    up: 104,
    gap: 1.35,
    winner: () => ({
      mood: [
        [0, 'awe'],
        [34, 'strike'],
        [108, 'dread'],
        [180, 'awe'],
        [230, 'glad'],
      ],
      sounds: [
        [14, 'sniff'],
        [44, 'grumble'],
        [72, 'grumble'],
        [106, 'thud'],
        [236, 'giggle'],
      ],
      frames: [
        [0, {}],
        [18, { ...kid.peek, x: 0.5, nod: -12 }],
        [34, { x: 1.2, nod: -20, bend: -10, jaw: 0.7 }],
        [48, { x: 0.7, nod: -4, bend: 12, pitch: 16, fr: 44, fl: 44, br: -30, bl: -30, shut: 1 }],
        [62, { x: 0.9, nod: -10, bend: 4, pitch: 8, fr: 34, fl: 34, br: -20, bl: -20 }],
        [78, { x: 0.5, nod: -2, bend: 14, pitch: 18, fr: 48, fl: 48, br: -34, bl: -34, shut: 1 }],
        [94, { x: 0.4, nod: 0, bend: 16, pitch: 22, fr: 52, fl: 52, br: -36, bl: -36, shut: 1 }],
        [106, { x: -0.6, y: 0.06, pitch: 120, sq: 0.84, fr: 50, fl: 40, br: 10, bl: 20, ear: 30, jaw: 0.8, wing: 0.8 }],
        [118, { x: -0.8, pitch: 180, sq: 0.9, fr: 36, fl: 24, br: -24, bl: -12, wide: 14 }],
        [150, { x: -0.8, pitch: 180, sq: 0.94, fr: 26, fl: 32, br: -16, bl: -26, wide: 14 }],
        [172, { x: -0.6, pitch: 360, sq: 0.86 }],
        [206, { x: -0.4, pitch: 360, nod: 18 }],
        [238, { ...kid.giggle, x: -0.3, pitch: 374 }],
        [300, { ...kid.giggle, x: -0.3, pitch: 374 }],
        [330, { pitch: 360 }],
        [360, { pitch: 360 }],
      ],
      move: (t) => ({
        x: 0.05 * span(t, [40, 46, 90, 98]) * Math.sin(t * 0.9),
        wag: 24 * Math.sin(t * 0.2) * span(t, [180, 200, 330, 350]),
      }),
      show(k, { t, x, d }) {
        if (t > 44 && t < 98 && t % 9 === 0) k.fx.dust(x, 2, 0.4);
        if (t === 108) k.fx.dust(x - d * 0.4, 7, 0.7);
      },
    }),
    loser: (g) => ({
      mood: [
        [144, 'awe'],
        [200, 'glad'],
      ],
      sounds: [[214, 'giggle']],
      keys: [
        [0, g.ease],
        [140, g.peer],
        [180, g.peer],
        [210, g.laugh],
        [246, g.laugh],
        [280, g.bow],
        [310, g.bow],
        [360, g.ease],
      ],
      move: (t, out) => bend(out, 2, 2.5 * span(t, [208, 216, 238, 248]) * Math.sin(t * 0.8)),
      gaze: (t) => span(t, [250, 270, 330, 350]) * 0.4,
    }),
  },
};
