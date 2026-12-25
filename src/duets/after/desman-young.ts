import { mix } from '../../render/poses';
import { bend, twist } from '../../render/body';
import { span } from '../../render/units';
import type { Endings } from '../score';
import { KNEEL, kid } from '../gestures';

/** What happens when one of the two is a cub, or both. */
const RAP = [30, 46];
export const desmanYoung: Omit<Endings, 'over'> = {
  /** Knock, knock: get up, there is so much floor left to jump on. */
  cub: {
    name: 'Тук-тук, вставай',
    time: 310,
    up: 62,
    gap: 1.25,
    winner: () => ({
      mood: [
        [0, 'awe'],
        [100, 'glad'],
        [170, 'keen'],
        [230, 'glad'],
      ],
      sounds: [...RAP.map((t) => [t, 'tap'] as const), [106, 'peep'], [130, 'thud'], [182, 'thud'], [236, 'giggle']],
      frames: [
        [0, {}],
        ...RAP.flatMap(
          (t) =>
            [
              [t - 9, { x: 0.2, fr: 84, bend: 8, nod: -6 }],
              [t, { x: 0.2, fr: 18, bend: -8, nod: -16, sq: 0.9 }],
            ] as const,
        ),
        [64, { x: 0.2, nod: -10, tilt: 14 }],
        [98, { x: 0.2, nod: 8 }],
        [108, { sq: 0.72 }],
        [119, { ...kid.fly, y: 0.36 }],
        [130, kid.land],
        [160, { sq: 0.72 }],
        [171, { ...kid.fly, y: 0.44 }],
        [182, kid.land],
        [236, kid.giggle],
        [276, kid.giggle],
        [310, {}],
      ],
      move: (t) => ({ sq: 0.05 * span(t, [236, 244, 266, 276]) * Math.sin(t * 0.9) }),
      show(k, { t, x, d }) {
        if (RAP.includes(t)) k.fx.toll(x + d * 0.4, 0.05, 1.7, 2, true);
        if (t === 182) k.fx.toll(x, 0.05, 2.4, 3, true);
      },
    }),
    loser: () => ({
      mood: [
        [102, 'awe'],
        [140, 'glad'],
      ],
      sounds: [
        [104, 'ruffle'],
        [156, 'thud'],
        [208, 'thud'],
        [244, 'giggle'],
      ],
      frames: [
        [0, {}],
        [100, { sq: 0.92 }],
        [118, { nod: 10 }],
        [134, { sq: 0.72 }],
        [145, { ...kid.fly, y: 0.36 }],
        [156, kid.land],
        [186, { sq: 0.72 }],
        [197, { ...kid.fly, y: 0.46 }],
        [208, kid.land],
        [240, kid.giggle],
        [278, kid.giggle],
        [310, {}],
      ],
      move: (t) => ({
        look: 28 * span(t, [98, 102, 112, 120]) * Math.sin(t * 0.95),
        sq: 0.05 * span(t, [240, 248, 268, 278]) * Math.sin(t * 0.9 + 1),
      }),
      show(k, { t, x }) {
        if (t === 156 || t === 208) k.fx.dust(x, 4, 0.5);
      },
    }),
  },
  /** Nobody can lie there defeated and be tickled at the same time. */
  small: {
    name: 'Лоскіт',
    time: 370,
    up: 120,
    gap: 1.45,
    winner(g) {
      const low = mix(g.kneel, { head: [-10, 0, -4] });
      return {
        feet: [...KNEEL],
        mood: [
          [0, 'awe'],
          [40, 'keen'],
          [76, 'glad'],
        ],
        sounds: [
          [40, 'sniff'],
          [110, 'giggle'],
          [240, 'giggle'],
        ],
        keys: [
          [0, g.ease],
          [44, low],
          [150, low],
          [200, g.heed],
          [240, mix(g.heed, { chest: [4, 0, 10], jaw: [-16] }, { squint: 1 })],
          [290, mix(g.heed, { chest: [4, 0, 10], jaw: [-16] }, { squint: 1 })],
          [330, g.nod],
          [370, g.ease],
        ],
        move: (t, out) => bend(out, 2, 3 * span(t, [236, 244, 280, 292]) * Math.sin(t * 0.9)),
        touch: [
          { limb: 'armN', to: 'mate', on: 'core', at: (t) => [0.07 * Math.sin(t * 0.7), 0.18, 0.12], when: [40, 56, 114, 128] },
          { limb: 'armF', to: 'mate', on: 'core', at: (t) => [0.07 * Math.sin(t * 0.7 + 2), 0.18, -0.06], when: [44, 60, 114, 128] },
        ],
      };
    },
    loser: () => ({
      mood: [[158, 'glad']],
      sounds: [
        [62, 'giggle'],
        [96, 'giggle'],
        [160, 'peep'],
        [184, 'thud'],
        [250, 'giggle'],
      ],
      frames: [
        [0, {}],
        [156, { sq: 0.92 }],
        [168, { sq: 0.72 }],
        [176, { ...kid.fly, x: 0.4, y: 0.3 }],
        [186, { x: 0.7, pitch: 18, bend: 12, fr: 88, fl: 84, nod: 8 }],
        [250, { x: 0.7, pitch: 18, bend: 12, fr: 88, fl: 84, nod: 8, shut: 1 }],
        [290, { x: 0.7, pitch: 18, bend: 12, fr: 88, fl: 84, nod: 8, shut: 1 }],
        [320, { nod: 14, jaw: 0.4 }],
        [370, {}],
      ],
      move: (t) => ({
        wag: 30 * span(t, [186, 200, 280, 300]) * Math.sin(t * 0.3),
        sq: 0.04 * span(t, [240, 250, 280, 290]) * Math.sin(t * 0.9),
      }),
    }),
  },
  /** What nobody sees, nobody has done. */
  big: {
    name: 'Мене тут немає',
    time: 360,
    up: 58,
    gap: 1.5,
    winner: () => ({
      mood: [
        [0, 'awe'],
        [66, 'dread'],
        [214, 'awe'],
        [244, 'glad'],
      ],
      sounds: [
        [20, 'peep'],
        [66, 'thud'],
        [214, 'peep'],
        [250, 'giggle'],
      ],
      frames: [
        [0, {}],
        [20, { ...kid.peek, x: 0.4, nod: -8 }],
        [54, { ...kid.peek, x: 0.4, nod: -8, tilt: 14 }],
        [66, { sq: 0.7, bend: -16, nod: -20, shut: 1, ear: -40, tail: 20 }],
        [206, { sq: 0.7, bend: -16, nod: -20, shut: 1, ear: -40, tail: 20 }],
        [216, { sq: 1.04, y: 0.12, nod: 20, ear: 20 }],
        [228, kid.land],
        [252, kid.giggle],
        [314, kid.giggle],
        [360, {}],
      ],
      move: (t) => ({
        roll: 1.6 * span(t, [68, 76, 196, 206]) * Math.sin(t * 1.7),
        sq: 0.05 * span(t, [252, 260, 304, 314]) * Math.sin(t * 0.9),
      }),
    }),
    loser(g) {
      const low = mix(g.kneel, { head: [-10, 0, -4] });
      return {
        feet: [...KNEEL],
        mood: [
          [98, 'awe'],
          [150, 'keen'],
          [218, 'glad'],
        ],
        sounds: [[258, 'giggle']],
        keys: [
          [0, g.ease],
          [96, g.peer],
          [138, g.peer],
          [176, low],
          [226, low],
          [258, g.laugh],
          [300, g.laugh],
          [360, g.ease],
        ],
        move: (t, out) => {
          twist(out, 3, 18 * span(t, [104, 112, 130, 140]) * Math.sin(t * 0.18));
          bend(out, 2, 2.5 * span(t, [256, 264, 292, 302]) * Math.sin(t * 0.9));
        },
        touch: [{ limb: 'armN', to: 'mate', on: 'mouth', at: () => [0, 0.04, 0.04], when: [186, 212, 220, 238] }],
      };
    },
  },
};
