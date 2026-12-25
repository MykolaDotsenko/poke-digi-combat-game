import { mix } from '../../render/poses';
import { bend } from '../../render/body';
import { span } from '../../render/units';
import type { Endings } from '../score';
import { KNEEL, kid } from '../gestures';

/** What happens when one of the two is a cub, or both. */
export const lynxYoung: Omit<Endings, 'over'> = {
  /** One is not enough. */
  cub: {
    name: 'Ще раз!',
    time: 320,
    up: 92,
    gap: 1.3,
    winner: () => ({
      mood: [
        [0, 'keen'],
        [66, 'awe'],
        [130, 'glad'],
      ],
      sounds: [
        [24, 'mew'],
        [70, 'sniff'],
        [140, 'mew'],
        [152, 'thud'],
        [214, 'thud'],
        [236, 'giggle'],
      ],
      frames: [
        [0, {}],
        [20, kid.lurk],
        [36, { ...kid.fly, y: 0.3 }],
        [46, { ...kid.land, x: 0.4 }],
        [66, { ...kid.peek, x: 0.6, nod: -10 }],
        [104, { ...kid.peek, x: 0.6, nod: -10, tilt: 16 }],
        [126, { x: 0.5, sq: 0.74 }],
        [140, { ...kid.fly, x: 0, y: 0.34 }],
        [152, { ...kid.lurk, x: -0.4 }],
        [190, { ...kid.lurk, x: -0.4 }],
        [203, { ...kid.fly, x: 0, y: 0.4 }],
        [214, { ...kid.land, x: 0.2 }],
        [236, kid.giggle],
        [286, kid.giggle],
        [320, {}],
      ],
      move(t) {
        const w = span(t, [20, 24, 30, 34]) + span(t, [152, 158, 184, 190]);
        return {
          roll: 6 * w * Math.sin(t * 0.9),
          wag: 40 * w * Math.sin(t * 0.7),
          sq: 0.05 * span(t, [236, 244, 276, 286]) * Math.sin(t * 0.9),
        };
      },
      show(k, { t, x }) {
        if (t === 152 || t === 214) k.fx.dust(x, 4, 0.5);
      },
    }),
    loser: () => ({
      mood: [
        [134, 'awe'],
        [196, 'glad'],
      ],
      sounds: [
        [130, 'ruffle'],
        [178, 'peep'],
        [214, 'thud'],
        [244, 'giggle'],
      ],
      frames: [
        [0, {}],
        [128, { sq: 0.9 }],
        [152, { nod: 10, tilt: 14 }],
        [184, { sq: 0.72 }],
        [200, { ...kid.fly, y: 0.36 }],
        [214, kid.land],
        [242, kid.giggle],
        [288, kid.giggle],
        [320, {}],
      ],
      move: (t) => ({
        look: 30 * span(t, [126, 130, 142, 150]) * Math.sin(t * 0.95),
        sq: 0.05 * span(t, [242, 250, 278, 288]) * Math.sin(t * 0.9 + 1),
      }),
    }),
  },
  /** A small one never lets go of a paw that has touched it. */
  small: {
    name: 'Чіпке маля',
    time: 370,
    up: 100,
    gap: 1.45,
    winner(g) {
      const low = mix(g.kneel, { head: [-12, 0, -4] });
      return {
        feet: [...KNEEL],
        mood: [
          [0, 'calm'],
          [40, 'dread'],
          [140, 'awe'],
          [210, 'glad'],
        ],
        sounds: [
          [60, 'mew'],
          [150, 'mew'],
          [230, 'purr'],
        ],
        keys: [
          [0, g.ease],
          [48, low],
          [250, low],
          [286, low],
          [326, g.nod],
          [370, g.ease],
        ],
        move: (t, out) => bend(out, 3, 3 * span(t, [150, 156, 200, 210]) * Math.sin(t * 0.35)),
        touch: [
          { limb: 'armN', to: 'mate', on: 'core', at: (t) => [-0.06 + 0.05 * Math.sin(t * 0.4), 0.16, 0.12], when: [40, 58, 104, 124] },
          { limb: 'armN', to: 'mate', on: 'mouth', at: (t) => [-0.04, 0.02 + 0.05 * Math.sin(t * 0.35), 0.1], when: [132, 146, 206, 222] },
          {
            limb: 'armN',
            to: 'mate',
            on: 'mouth',
            at: (t) => [0.04 + 0.07 * Math.sin(t * 0.16), 0.24 + 0.03 * Math.cos(t * 0.16), 0.06],
            when: [226, 242, 290, 312],
          },
        ],
      };
    },
    loser: () => ({
      mood: [
        [138, 'keen'],
        [210, 'glad'],
      ],
      sounds: [
        [142, 'peep'],
        [176, 'peep'],
        [250, 'giggle'],
      ],
      frames: [
        [0, {}],
        [136, { sq: 0.9 }],
        [148, { x: 0.35, pitch: 22, bend: 12, fr: 92, fl: 86, jaw: 0.6 }],
        [200, { x: 0.35, pitch: 22, bend: 12, fr: 92, fl: 86, jaw: 0.6 }],
        [224, { x: 0.2 }],
        [244, { ...kid.sit, x: 0.2, shut: 0.9 }],
        [292, { ...kid.sit, x: 0.2, shut: 0.9 }],
        [320, { nod: 16 }],
        [370, {}],
      ],
      move: (t) => ({
        roll: 8 * span(t, [146, 152, 194, 202]) * Math.sin(t * 0.35),
        wag: 30 * span(t, [146, 160, 280, 300]) * Math.sin(t * 0.3),
      }),
    }),
  },
  /** The summit has been conquered. The summit is laughing. */
  big: {
    name: 'На вершині',
    time: 370,
    up: 132,
    gap: 1.5,
    winner: () => ({
      mood: [
        [0, 'keen'],
        [66, 'proud'],
        [136, 'awe'],
        [216, 'glad'],
      ],
      sounds: [
        [20, 'mew'],
        [62, 'thud'],
        [80, 'mew'],
        [128, 'thud'],
        [240, 'purr'],
      ],
      frames: [
        [0, {}],
        [16, kid.lurk],
        [38, kid.lurk],
        [50, { ...kid.fly, x: 1.7, y: 0.95 }],
        [62, { x: 3, y: 0.52, sq: 0.8, tail: 20 }],
        [78, { x: 3, y: 0.56, pitch: 12, bend: 14, nod: 22, tail: 50, ear: 24 }],
        [108, { x: 3, y: 0.56, pitch: 12, bend: 14, nod: 22, tail: 50, ear: 24 }],
        [118, { ...kid.fly, x: 1.6, y: 0.8 }],
        [128, { ...kid.land, x: 0.6 }],
        [160, { x: 0.6, nod: 20 }],
        [216, { x: 0.6, nod: 16 }],
        [240, { ...kid.sit, x: 0.6, shut: 0.9 }],
        [300, { ...kid.sit, x: 0.6, shut: 0.9 }],
        [330, { nod: 10 }],
        [370, {}],
      ],
      move(t) {
        const w = span(t, [18, 24, 34, 38]);
        return { roll: 6 * w * Math.sin(t * 0.9), wag: 40 * w * Math.sin(t * 0.7) };
      },
      show(k, { t, x, d }) {
        if (t === 62) k.fx.dust(x + d * 1.5, 4, 0.5);
      },
    }),
    loser: (g) => ({
      feet: [...KNEEL],
      mood: [
        [172, 'awe'],
        [196, 'glad'],
      ],
      sounds: [[190, 'giggle']],
      keys: [
        [0, g.ease],
        [168, g.nod],
        [190, g.laugh],
        [204, g.laugh],
        [234, mix(g.kneel, { head: [-12, 0, -4] })],
        [300, mix(g.kneel, { head: [-12, 0, -4] })],
        [334, g.nod],
        [370, g.ease],
      ],
      touch: [
        {
          limb: 'armN',
          to: 'mate',
          on: 'mouth',
          at: (t) => [0.04 + 0.07 * Math.sin(t * 0.16), 0.24 + 0.03 * Math.cos(t * 0.16), 0.06],
          when: [214, 240, 294, 316],
        },
      ],
    }),
  },
};
