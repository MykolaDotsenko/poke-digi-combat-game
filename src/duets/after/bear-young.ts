import { mix } from '../../render/poses';
import type { Endings } from '../score';
import { KNEEL, kid } from '../gestures';
import { seat } from '../honey';
import { line, looks } from '../news';

/** What happens when one of the two is a cub, or both. */
export const bearYoung: Omit<Endings, 'over'> = {
  /** Falling down is hungry work, on both sides. */
  cub: {
    name: 'Мед лікує все',
    time: 380,
    up: 86,
    gap: 1,
    winner: () => ({
      mood: [
        [0, 'dread'],
        [60, 'keen'],
        [170, 'glad'],
      ],
      sounds: [
        [14, 'huff'],
        [70, 'sniff'],
        [150, 'pop'],
        [220, 'slurp'],
        [290, 'giggle'],
      ],
      frames: [
        [0, {}],
        [16, { sq: 0.86, ear: 20 }],
        [66, { bend: 8, nod: -14 }],
        [120, { bend: 8, nod: -14 }],
        [150, seat],
        [180, { ...seat, fr: 80, nod: 6 }],
        [250, { ...seat, fr: 80, nod: 6 }],
        [290, { ...seat, jaw: 0.6, shut: 1 }],
        [336, { ...seat, jaw: 0.6, shut: 1 }],
        [380, {}],
      ],
    }),
    loser: () => ({
      mood: [
        [126, 'weary'],
        [170, 'keen'],
        [230, 'glad'],
      ],
      sounds: [
        [130, 'peep'],
        [190, 'sniff'],
        [300, 'giggle'],
      ],
      frames: [
        [0, {}],
        [124, { sq: 0.9 }],
        [170, { nod: 14, tilt: 14 }],
        [210, { nod: 6, bend: 10, jaw: 0.4 }],
        [260, { nod: 6, bend: 10, jaw: 0.4, shut: 1 }],
        [300, kid.giggle],
        [340, kid.giggle],
        [380, {}],
      ],
    }),
  },
  /** He sits down, so as to be only twice as large, and lets it win the next one. */
  small: {
    name: 'Тепер ти мене',
    time: 440,
    up: 80,
    gap: 1.4,
    winner: (g) => ({
      feet: [...KNEEL],
      mood: [
        [0, 'dread'],
        [80, 'calm'],
        [230, 'awe'],
        [300, 'glad'],
      ],
      sounds: [
        [14, 'huff'],
        [110, 'hum'],
        [240, 'honk'],
        [320, 'grumble'],
      ],
      keys: line(
        440,
        g.ease,
        [16, 50, g.peer],
        [80, 210, g.kneel],
        [238, 280, mix(g.kneel, { hips: [-10, 0, 20], chest: [10, 0, 10], head: [34, 0, -6], jaw: [-20] }, { squint: 1 })],
        [320, 380, g.heed],
      ),
      gaze: looks([10, 420]),
    }),
    loser: () => ({
      mood: [
        [118, 'weary'],
        [170, 'keen'],
        [220, 'proud'],
        [280, 'glad'],
      ],
      sounds: [
        [124, 'peep'],
        [226, 'hop'],
        [310, 'giggle'],
      ],
      frames: [
        [0, {}],
        [116, { sq: 0.9, nod: -10 }],
        [160, { nod: 10, tilt: 12 }],
        [204, { sq: 0.78, bend: -10 }],
        [226, { x: 0.3, y: 0.22, bend: 10, fr: 80, fl: 60 }],
        [246, { sq: 0.84 }],
        [270, { nod: 22, sq: 1.08 }],
        [310, kid.giggle],
        [370, kid.giggle],
        [440, {}],
      ],
    }),
  },
  /** He has won, and at once he has fallen asleep on it. Somebody will have to carry him. */
  big: {
    name: 'Переможець заснув',
    time: 440,
    up: 96,
    gap: 1.3,
    winner: () => ({
      mood: [
        [0, 'proud'],
        [70, 'weary'],
        [310, 'awe'],
        [350, 'glad'],
      ],
      sounds: [
        [16, 'honk'],
        [60, 'yawn'],
        [130, 'snooze'],
        [220, 'snooze'],
        [316, 'huff'],
        [360, 'giggle'],
      ],
      frames: [
        [0, {}],
        [18, { pitch: 50, br: 10, bl: 10, fr: 90, fl: 90, jaw: 0.9 }],
        [44, { pitch: 50, br: 10, bl: 10, fr: 90, fl: 90, jaw: 0.5 }],
        [70, { ...seat, jaw: 1, shut: 1 }],
        [110, kid.nap],
        [296, kid.nap],
        [318, { sq: 1.06, ear: 30, nod: 12 }],
        [356, kid.giggle],
        [396, kid.giggle],
        [440, {}],
      ],
    }),
    loser: (g) => ({
      mood: [
        [136, 'awe'],
        [230, 'glad'],
      ],
      sounds: [[330, 'giggle']],
      keys: line(440, g.ease, [134, 180, g.peer], [206, 290, g.kneel], [320, 380, g.laugh]),
      gaze: looks([140, 420]),
    }),
  },
};
