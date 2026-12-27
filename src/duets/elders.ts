import type { CharId, Kin } from '../sim/types';
import { poses } from '../kin/crane/poses';
import { EASE, mix } from '../render/poses';
import { bend, twist } from '../render/body';
import { span } from '../render/units';
import type { Habit, Whim } from '../render/habit';
import { duet, type Duet } from './score';
import { KNEEL, gestures, kid } from './gestures';
import { bear, squirrel, wolf } from './first';
import { dazhboh, god, mokosha, svaroh, veles } from './elder';

/** What each of the grown ones is like with somebody small: anybody's child, their own too. */
const G = gestures(EASE),
  C = gestures(poses.ease);
const lick = mix(EASE, { hips: [0, 0, 32], chest: [-6, 0, 14], head: [-14, 8, 0], armN: [58, 14], foreN: [112], handN: [-20] });
const wash = { pitch: 16, sq: 0.94, fr: 88, br: 22, bl: 22, nod: -24, tilt: 8, wing: 0.2 } as const;
const rub = { ...wash, fr: 118, nod: -34, tilt: 20, shut: 1, ear: -20, wing: 0.45 } as const;

/** A lesson: first the paw, then behind the ear. The pupil is all ears and no balance. */
const lynx = duet<Habit, Whim>(
  'Урок чистоти',
  640,
  {
    way: [
      [360, 0],
      [430, 1.5],
      [560, 1.5],
      [630, 0],
    ],
    mood: [
      [0, 'calm'],
      [180, 'proud'],
      [286, 'awe'],
      [340, 'weary'],
      [444, 'glad'],
    ],
    sounds: [
      [36, 'lick'],
      [56, 'lick'],
      [76, 'lick'],
      [180, 'lick'],
      [200, 'lick'],
      [450, 'purr'],
    ],
    keys: [
      [0, EASE],
      [28, lick],
      [96, lick],
      [122, G.nod],
      [156, G.nod],
      [176, lick],
      [250, lick],
      [280, G.nod],
      [300, G.lift],
      [330, G.shy],
      [360, EASE],
      [438, mix(G.peer, { hips: [-22, 0, 24], head: [-14, 0, -4] })],
      [540, mix(G.peer, { hips: [-22, 0, 24], head: [-14, 0, -4] })],
      [570, EASE],
      [640, EASE],
    ],
    move(t, out) {
      bend(out, 3, -5 * (span(t, [28, 36, 88, 96]) + span(t, [176, 184, 240, 250])) * Math.max(0, Math.sin((t - 30) * 0.314)));
    },
    touch: [
      { limb: 'armN', to: 'eyes', at: (t) => [0.27, -0.09 + 0.05 * Math.sin((t - 30) * 0.314), 0.05], when: [10, 30, 92, 110] },
      { limb: 'armN', to: 'eyes', at: (t) => [0.27, -0.09 + 0.05 * Math.sin((t - 30) * 0.314), 0.05], when: [158, 178, 244, 262] },
      {
        limb: 'armN',
        to: 'mate',
        on: 'mouth',
        at: (t) => [-0.05 + 0.08 * Math.sin(t * 0.16), 0.26 + 0.03 * Math.cos(t * 0.16), 0.08],
        when: [428, 450, 530, 552],
      },
    ],
  },
  {
    way: [
      [560, 0],
      [561, 0],
    ],
    mood: [
      [0, 'awe'],
      [120, 'keen'],
      [272, 'dread'],
      [330, 'awe'],
      [444, 'glad'],
    ],
    sounds: [
      [98, 'peep'],
      [286, 'thud'],
      [330, 'peep'],
      [470, 'giggle'],
    ],
    frames: [
      [0, {}],
      [40, { nod: 14, tilt: 10 }],
      [92, { nod: 14, tilt: -10 }],
      [126, wash],
      [186, wash],
      [206, rub],
      [256, rub],
      // one leg too few on the floor
      [272, { ...rub, roll: -34 }],
      [286, { roll: -70, sq: 0.86, fr: 40, fl: 20, br: -30, bl: -10, wide: 16, ear: 20, wing: 0.8 }],
      [318, { roll: -70, sq: 0.94, fr: 20, fl: 34, br: -10, bl: -28, wide: 16, wing: 0.4 }],
      [350, { sq: 0.86 }],
      [420, { nod: 20 }],
      [452, { ...kid.sit, nod: 4, shut: 0.9 }],
      [534, { ...kid.sit, nod: 4, shut: 0.9 }],
      [570, { nod: 14, jaw: 0.4 }],
      [640, {}],
    ],
    move(t) {
      const w = span(t, [126, 134, 180, 190]) + span(t, [206, 212, 250, 258]);
      return { fr: 14 * w * Math.sin(t * 0.3), nod: 8 * w * Math.sin(t * 0.3) + 5 * span(t, [450, 460, 524, 534]) * Math.sin(t * 0.16) };
    },
    show(k, { t, x }) {
      if (t === 286) k.fx.dust(x, 5, 0.5);
    },
  },
);

/** The warmest place in the terraces, and its owner who no longer dares to move. */
const crouched = mix(G.kneel, { head: [-10, 0, -2], armN: [58, 10], foreN: [40], armF: [30, 12], foreF: [60] });
const still = mix(crouched, { head: [8, 4, 40], chest: [-6, 0, 16] });
const drake = duet<Habit, Whim>(
  'Не розбудити',
  720,
  {
    feet: [...KNEEL],
    mood: [
      [0, 'calm'],
      [70, 'awe'],
      [170, 'glad'],
      [330, 'dread'],
      [440, 'glad'],
      [560, 'awe'],
      [590, 'glad'],
    ],
    sounds: [
      [120, 'grumble'],
      [186, 'warm'],
      [270, 'warm'],
      [600, 'coo'],
    ],
    keys: [
      [0, EASE],
      [70, G.nod],
      [116, G.nod],
      [160, crouched],
      [306, crouched],
      [336, still],
      [410, still],
      [446, crouched],
      [550, crouched],
      [566, mix(crouched, { head: [16, 0, 0] })],
      [620, crouched],
      [670, EASE],
      [720, EASE],
    ],
    move(t, out) {
      // he breathes with half of his chest
      bend(out, 2, 0.8 * span(t, [160, 200, 540, 560]) * Math.sin(t * 0.06));
    },
    touch: [{ limb: 'armN', to: 'mate', on: 'core', at: () => [0.08, 0.26, 0.22], when: [196, 236, 540, 570] }],
    show(k, { t, hand: h, core: c, d }) {
      if (t > 180 && t < 540 && t % 13 === 0) k.fx.wisp({ x: c.x + d * 0.3, y: c.y, z: 0.35 }, 1, '#ffcf9e', d * 0.2, 0.5, 0.09);
      if (t > 230 && t < 540 && t % 17 === 0) k.fx.fleck(h, 1, '#ffd27a', 0.4);
    },
  },
  {
    way: [
      [40, 0],
      [160, 1.98],
      [600, 1.98],
      [700, 0],
    ],
    mood: [
      [0, 'weary'],
      [150, 'awe'],
      [196, 'glad'],
      [270, 'weary'],
      [556, 'awe'],
      [592, 'glad'],
    ],
    sounds: [
      [172, 'peep'],
      [330, 'snooze'],
      [430, 'snooze'],
      [554, 'sneeze'],
      [606, 'giggle'],
    ],
    frames: [
      [0, { nod: -8, sq: 0.96 }],
      [160, { nod: -4 }],
      [180, { nod: 22 }],
      [206, { nod: 14, tilt: 14 }],
      [236, { x: 0.3, sq: 0.84, bend: -8, nod: -6, shut: 0.5 }],
      [280, { ...kid.nap, x: 0.4 }],
      [530, { ...kid.nap, x: 0.4 }],
      [546, { x: 0.3, nod: 26, bend: 12, sq: 0.98, shut: 1, jaw: 0.5 }],
      [554, { x: 0.1, nod: -26, bend: -12, sq: 0.82, shut: 1, jaw: 0.9 }],
      [576, { nod: 20, y: 0.05, sq: 1.03 }],
      [604, { ...kid.giggle }],
      [632, {}],
      [720, {}],
    ],
    move: (t) => ({
      sq: 0.035 * span(t, [280, 300, 510, 530]) * Math.sin(t * 0.06),
      wag: 20 * span(t, [180, 190, 240, 260]) * Math.sin(t * 0.3),
    }),
    show(k, { t, mouth: m, d }) {
      if (t > 300 && t < 520 && t % 44 === 0) k.fx.wisp({ x: m.x + d * 0.1, y: m.y + 0.1, z: 0.3 }, 1, '#ffffff', 0, 0.4, 0.06);
      if (t === 554) k.fx.wisp({ x: m.x + d * 0.15, y: m.y, z: m.z }, 5, '#ffffff', d * 1.2, 0.3, 0.09);
    },
  },
);

/** Snow begins just over the smallest one, as it always does. There is a wing for that. */
const roof = mix(poses.ease, {
  hips: [-10, 0, 20],
  chest: [-4, 0, 10],
  head: [-26, 0, -4],
  armN: [104, 34],
  foreN: [6],
  handN: [-14],
  armF: [96, 30],
  foreF: [10],
  handF: [-14],
});
const crane = duet<Habit, Whim>(
  'Під крилом',
  660,
  {
    way: [
      [120, 0],
      [210, 1.72],
      [560, 1.72],
      [640, 0],
    ],
    mood: [
      [0, 'calm'],
      [60, 'awe'],
      [240, 'glad'],
      [430, 'proud'],
    ],
    sounds: [
      [216, 'unfold'],
      [470, 'ruffle'],
    ],
    keys: [
      [0, poses.ease],
      [56, C.peer],
      [116, C.peer],
      [214, poses.ease],
      [246, roof],
      [450, roof],
      [476, C.lift],
      [540, mix(C.nod, { head: [-34, 0, -4] })],
      [580, poses.ease],
      [660, poses.ease],
    ],
    move(t, out) {
      const w = span(t, [240, 256, 440, 452]);
      bend(out, 3, 5 * w * Math.sin(t * 0.04));
      const s = span(t, [452, 460, 476, 490]);
      for (const i of [4, 7]) bend(out, i, 14 * s * Math.sin(t * 0.9));
    },
    touch: [{ limb: 'armN', to: 'mate', on: 'mouth', at: () => [0.1, 0.66, 0.1], when: [216, 246, 444, 462] }],
    show(k, { t, mate }) {
      if (!mate) return;
      const { x, y } = mate.mouth;
      if (t > 24 && t < 450 && t % 5 === 0)
        k.fx.powder(x + (Math.random() - 0.5) * 0.5, t > 246 ? y + 0.95 : y + 0.85, 0.15, 1, 0.5, '#f4f8ff', true);
      if (t === 464) k.fx.powder(x, y + 0.9, 0.2, 18, 0.9);
    },
  },
  {
    mood: [
      [0, 'awe'],
      [60, 'weary'],
      [250, 'awe'],
      [320, 'glad'],
      [466, 'awe'],
      [500, 'glad'],
    ],
    sounds: [
      [64, 'sniff'],
      [120, 'ruffle'],
      [300, 'peep'],
      [500, 'giggle'],
    ],
    frames: [
      [0, {}],
      [40, { nod: 30 }],
      [70, { nod: 34, tilt: 10 }],
      [100, { sq: 0.82, bend: -12, nod: -14, shut: 0.9 }],
      [232, { sq: 0.8, bend: -12, nod: -14, shut: 0.9 }],
      [262, { sq: 0.96, nod: 30 }],
      [310, { nod: 26, tilt: 16 }],
      [350, { ...kid.sit, x: 0.3, nod: 14 }],
      [440, { ...kid.sit, x: 0.3, nod: 14 }],
      [470, { nod: 24 }],
      [492, { sq: 0.74 }],
      [504, { ...kid.fly, y: 0.44 }],
      [516, kid.land],
      [540, { nod: 18, jaw: 0.5 }],
      [660, {}],
    ],
    move: (t) => ({
      look: 26 * span(t, [104, 112, 140, 154]) * Math.sin(t * 1.3),
      roll: 1.5 * span(t, [100, 110, 220, 236]) * Math.sin(t * 1.8),
    }),
  },
);

/** Hide and seek with somebody who sees with her ears: she always wins, except against a tickled nose. */
const HIDE = [60, 76, 330, 346];
const drum = (t: number) => Math.min(0.2, ...HIDE.map((a) => 0.2 * Math.min(1, Math.abs(t - a) / 7)));
const low = mix(G.heed, { hips: [-34, 0, 30], head: [-4, 0, 0] });
const desman = duet<Habit, Whim>(
  'Лоскотливий ніс',
  680,
  {
    feet: [...KNEEL],
    mood: [
      [0, 'calm'],
      [80, 'keen'],
      [160, 'glad'],
      [420, 'awe'],
      [446, 'pain'],
      [500, 'awe'],
      [530, 'glad'],
    ],
    sounds: [...HIDE.map((t) => [t, 'tap'] as const), [430, 'sniff'], [444, 'sniff'], [470, 'sneeze'], [540, 'giggle']],
    keys: [
      [0, EASE],
      [44, G.kneel],
      [86, G.kneel],
      [110, G.hark],
      [140, G.hark],
      [170, G.heed],
      [290, G.heed],
      [318, G.kneel],
      [354, G.kneel],
      [384, low],
      [424, low],
      [462, mix(low, { hips: [-20, 0, 30], chest: [10, 0, 8], head: [30, 0, 0], jaw: [-12] }, { squint: 1 })],
      [470, mix(low, { hips: [-40, 0, 30], chest: [-22, 0, 8], head: [-26, 0, 0], jaw: [-20] }, { squint: 1 })],
      [484, low],
      [516, G.heed],
      [550, mix(G.heed, { chest: [4, 0, 10], jaw: [-16] }, { squint: 1 })],
      [590, mix(G.heed, { chest: [4, 0, 10], jaw: [-16] }, { squint: 1 })],
      [640, EASE],
      [680, EASE],
    ],
    move(t, out) {
      bend(out, 3, 3 * span(t, [424, 430, 452, 462]) * Math.sin(t * 0.9));
      bend(out, 2, 3 * span(t, [548, 556, 584, 594]) * Math.sin(t * 0.9));
      twist(out, 3, 5 * span(t, [180, 200, 280, 296]) * Math.sin(t * 0.07));
    },
    touch: [{ limb: 'armN', to: 'floor', at: (t) => [0.62, 0.15 + drum(t), 0.24], when: [26, 46, 356, 380] }],
    show(k, { t, x, d, mouth: m }) {
      if (HIDE.includes(t)) k.fx.toll(x + d * 0.66, 0.05, 1.5, 3, true);
      if (t === 470) {
        k.fx.fleck({ x: m.x + d * 0.2, y: m.y, z: m.z }, 14, '#ffd9ee', 2.4, 6);
        k.fx.bubbles(m.x + d * 0.3, m.y, 6, 0.3, 1);
      }
    },
  },
  {
    way: [
      [180, 0],
      [300, 1.5],
      [560, 1.5],
      [650, 0],
    ],
    mood: [
      [0, 'calm'],
      [62, 'awe'],
      [120, 'dread'],
      [180, 'keen'],
      [420, 'glad'],
      [472, 'dread'],
      [520, 'glad'],
    ],
    sounds: [
      [70, 'peep'],
      [94, 'thud'],
      [346, 'peep'],
      [398, 'thud'],
      [480, 'peep'],
      [502, 'thud'],
      [540, 'giggle'],
    ],
    frames: [
      [0, {}],
      [62, { ear: 20, nod: 8 }],
      [72, { sq: 0.74 }],
      [83, { ...kid.fly, y: 0.4 }],
      [94, kid.land],
      // if I do not breathe, I am not here
      [118, { sq: 0.7, bend: -16, nod: -20, shut: 1, ear: -40, tail: 20 }],
      [166, { sq: 0.7, bend: -16, nod: -20, shut: 1, ear: -40, tail: 20 }],
      [184, { nod: 4 }],
      [300, { nod: 4 }],
      [340, { nod: -8 }],
      [372, kid.lurk],
      [386, { ...kid.fly, x: 0.6, y: 0.3 }],
      [398, { x: 1.1, pitch: 18, bend: 12, fr: 88, nod: 4 }],
      [462, { x: 1.1, pitch: 18, bend: 12, fr: 88, nod: 4 }],
      [472, { x: 0.8, sq: 0.84, shut: 1, nod: 10, ear: -50, wing: 0.8 }],
      [500, { x: -0.9, y: 0.05, pitch: 360, sq: 0.8, shut: 1, wing: 0.9, ear: -50 }],
      [512, { x: -1.1, pitch: 360, sq: 0.74, wide: 14 }],
      [548, { ...kid.giggle, x: -1.1, pitch: 374 }],
      [592, { ...kid.giggle, x: -0.8, pitch: 374 }],
      [624, { pitch: 360 }],
      [680, { pitch: 360 }],
    ],
    move: (t) => ({
      fr: 14 * span(t, [400, 406, 456, 462]) * Math.sin(t * 0.7),
      sq: 0.05 * span(t, [548, 556, 582, 592]) * Math.sin(t * 0.9 + 1),
    }),
    show(k, { t, x, d }) {
      if (t === 94) k.fx.dust(x, 4, 0.5);
      if (t === 504) k.fx.dust(x - d * 0.4, 7, 0.8);
    },
  },
);
export const elders: Partial<Record<Kin | CharId, Duet<Habit, Whim>>> = {
  lynx,
  drake,
  crane,
  desman,
  god,
  veles,
  dazhboh,
  mokosha,
  svaroh,
  wolf,
  squirrel,
  bear,
};
