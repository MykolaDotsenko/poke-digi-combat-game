import { mix } from '../../render/poses';
import type { Endings } from '../score';
import { KNEEL, kid } from '../gestures';
import { line, looks, talks } from '../news';

/** What happens when one of the two is a cub, or both. */
export const squirrelYoung: Omit<Endings, 'over'> = {
  /** The tail is large enough for two, if one of them is lying down anyway. */
  cub: {
    name: 'Накрию хвостом',
    time: 360,
    up: 92,
    gap: 0.9,
    winner: () => ({
      mood: [
        [0, 'dread'],
        [70, 'keen'],
        [150, 'glad'],
      ],
      sounds: [
        [12, 'peep'],
        [70, 'rustle'],
        [150, 'chitter'],
        [250, 'giggle'],
      ],
      frames: [
        [0, {}],
        [14, { y: 0.16, ear: 30 }],
        [28, { sq: 0.84, nod: -8 }],
        [66, { yaw: 180, tail: -30, sq: 0.86 }],
        [120, { yaw: 180, tail: -30, sq: 0.86, look: 30 }],
        [150, { yaw: 360, bend: 20, jaw: 0.6 }],
        [200, { yaw: 360, bend: 20, jaw: 0.6 }],
        [250, { ...kid.giggle, yaw: 360 }],
        [310, { ...kid.giggle, yaw: 360 }],
        [360, { yaw: 360 }],
      ],
    }),
    loser: () => ({
      mood: [
        [130, 'awe'],
        [190, 'keen'],
        [250, 'glad'],
      ],
      sounds: [
        [136, 'sneeze'],
        [260, 'giggle'],
      ],
      frames: [
        [0, {}],
        [130, { sq: 0.9 }],
        [138, { sq: 0.84, nod: -20, shut: 1 }],
        [156, { nod: 12 }],
        [220, { nod: 8, tilt: 12 }],
        [260, kid.giggle],
        [312, kid.giggle],
        [360, {}],
      ],
    }),
  },
  /** The very first secret of a life is told in a whisper, and it is that one may lose. */
  small: {
    name: 'Перша таємниця',
    time: 420,
    up: 78,
    gap: 1.3,
    winner: (g) => ({
      feet: [...KNEEL],
      mood: [
        [0, 'awe'],
        [100, 'keen'],
        [160, 'glad'],
        [300, 'glad'],
      ],
      sounds: [
        [16, 'gasp'],
        [130, 'whisper'],
        [190, 'whisper'],
        [310, 'giggle'],
      ],
      keys: line(
        420,
        g.ease,
        [16, 50, g.peer],
        [90, 120, g.kneel],
        [134, 250, mix(g.heed, { armN: [84, -14], foreN: [126] })],
        [310, 356, g.laugh],
      ),
      move: talks([132, 254]),
      gaze: looks([10, 400]),
    }),
    loser: () => ({
      mood: [
        [116, 'weary'],
        [160, 'keen'],
        [240, 'awe'],
        [310, 'glad'],
      ],
      sounds: [
        [122, 'peep'],
        [250, 'hop'],
        [320, 'giggle'],
      ],
      frames: [
        [0, {}],
        [116, { sq: 0.9, nod: -12 }],
        [150, { nod: 8, tilt: 16 }],
        [226, { nod: 8, tilt: 16 }],
        [250, { y: 0.16, sq: 1.1, nod: 14, ear: 30 }],
        [266, { sq: 0.86 }],
        [320, kid.giggle],
        [366, kid.giggle],
        [420, {}],
      ],
    }),
  },
  /** She has to tell somebody at once, and the only one here is the one it is about. */
  big: {
    name: 'Ви не повірите!',
    time: 390,
    up: 98,
    gap: 1.4,
    winner: () => ({
      mood: [
        [0, 'awe'],
        [50, 'proud'],
        [160, 'glad'],
        [260, 'dread'],
        [310, 'glad'],
      ],
      sounds: [
        [12, 'gasp'],
        [50, 'hop'],
        [90, 'chitter'],
        [160, 'chitter'],
        [264, 'gasp'],
        [320, 'giggle'],
      ],
      frames: [
        [0, {}],
        [12, { sq: 1.1, ear: 40, nod: 12 }],
        [40, { sq: 0.76 }],
        [54, { y: 0.44, pitch: 180, fr: 60, fl: 60, tail: -40 }],
        [70, { pitch: 360, sq: 0.8 }],
        [96, { pitch: 360, bend: 24, jaw: 0.7, fr: 50, fl: 20 }],
        [150, { pitch: 360, bend: 24, jaw: 0.7, fr: 20, fl: 50 }],
        [220, { pitch: 360, bend: 24, jaw: 0.7, fr: 50, fl: 20 }],
        [264, { pitch: 360, x: -0.1, sq: 0.84, nod: 16, ear: -30 }],
        [290, { pitch: 360, x: -0.1, sq: 0.84, nod: 16, ear: -30 }],
        [322, { ...kid.giggle, pitch: 374 }],
        [350, { ...kid.giggle, pitch: 374 }],
        [390, { pitch: 360 }],
      ],
    }),
    loser: (g) => ({
      mood: [
        [138, 'awe'],
        [260, 'glad'],
      ],
      sounds: [[300, 'giggle']],
      keys: line(390, g.ease, [136, 220, g.peer], [256, 290, g.reach], [310, 346, g.laugh]),
      gaze: looks([140, 376]),
    }),
  },
};
