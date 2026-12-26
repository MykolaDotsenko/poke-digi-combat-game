import type { Endings } from '../score';
import { alert, hush, line, looks, read, tale, talks } from '../news';

/** She has won against somebody very old, or against somebody who stands guard. */
export const squirrelMore: Endings['over'] = {
  /** The sun is down. Somebody has to tell it that it is morning. */ dazhboh: {
    name: 'Прокидайтеся, ранок!',
    time: 420,
    up: 90,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'dread'],
        [60, 'keen'],
        [180, 'glad'],
        [300, 'proud'],
      ],
      sounds: [
        [16, 'gasp'],
        [70, 'tap'],
        [184, 'chitter'],
        [310, 'chirr'],
      ],
      keys: line(420, g.ease, [16, 50, g.jolt], [70, 150, g.sneak], [184, 250, tale], [300, 350, g.bow]),
      move: talks([182, 256]),
      gaze: looks([10, 400]),
    }),
    loser: (g) => ({
      mood: [
        [130, 'glad'],
        [220, 'awe'],
        [300, 'glad'],
      ],
      sounds: [
        [136, 'laugh'],
        [240, 'glint'],
        [310, 'laugh'],
      ],
      keys: line(420, g.ease, [132, 180, g.laugh], [230, 270, g.offer], [306, 350, g.laugh]),
      gaze: looks([130, 400]),
    }),
  },
  /** This was not in the pattern. Even she knows better than to say so aloud, and says it in a whisper. */ mokosha: {
    name: 'Цього не напряли',
    time: 440,
    up: 90,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'awe'],
        [70, 'glad'],
        [210, 'dread'],
        [330, 'glad'],
      ],
      sounds: [
        [20, 'gasp'],
        [76, 'whisper'],
        [214, 'tsk'],
        [340, 'giggle'],
      ],
      keys: line(440, g.ease, [20, 50, g.jolt], [76, 160, hush], [210, 270, g.shy], [326, 372, g.laugh]),
      move: talks([74, 164]),
      gaze: looks([10, 420]),
    }),
    loser: (g) => ({
      mood: [
        [140, 'calm'],
        [220, 'proud'],
        [330, 'glad'],
      ],
      sounds: [
        [150, 'hum'],
        [230, 'pluck'],
        [344, 'laugh'],
      ],
      keys: line(440, g.ease, [140, 190, g.aloof], [226, 280, g.reach], [334, 380, g.laugh]),
      gaze: looks([200, 420]),
    }),
  },
  /** His beard has gone out. She blows on it, from a distance. */ svaroh: {
    name: 'Борода погасла',
    time: 430,
    up: 94,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'keen'],
        [60, 'dread'],
        [170, 'proud'],
        [300, 'glad'],
      ],
      sounds: [
        [20, 'gasp'],
        [80, 'huff'],
        [120, 'huff'],
        [310, 'giggle'],
      ],
      keys: line(430, g.ease, [20, 56, alert], [76, 150, g.sneak], [180, 240, g.lift], [300, 350, g.laugh]),
      gaze: looks([10, 410]),
    }),
    loser: (g) => ({
      mood: [
        [140, 'weary'],
        [220, 'awe'],
        [310, 'glad'],
      ],
      sounds: [
        [150, 'cough'],
        [230, 'heat'],
        [320, 'laugh'],
      ],
      keys: line(430, g.ease, [140, 180, g.shy], [224, 270, g.lift], [310, 356, g.laugh]),
      gaze: looks([150, 410]),
    }),
  },
  /** She has a message for him from the seven. She made it up this very moment, and it is true. */ wolf: {
    name: 'Вони тобою пишаються',
    time: 440,
    up: 88,
    gap: 1.5,
    winner: (g) => ({
      mood: [
        [0, 'glad'],
        [60, 'dread'],
        [170, 'keen'],
        [320, 'glad'],
      ],
      sounds: [
        [14, 'chirr'],
        [70, 'gasp'],
        [176, 'tube'],
        [210, 'whisper'],
        [340, 'chitter'],
      ],
      keys: line(440, g.ease, [14, 44, g.lift], [70, 120, g.sneak], [176, 206, read], [214, 290, hush], [330, 370, g.nod]),
      move: talks([212, 294]),
      gaze: looks([10, 170], [206, 420]),
    }),
    loser: (g) => ({
      mood: [
        [140, 'weary'],
        [230, 'awe'],
        [310, 'glad'],
      ],
      sounds: [
        [150, 'whine'],
        [240, 'huff'],
        [320, 'answer'],
      ],
      keys: line(440, g.ease, [136, 200, g.hug], [236, 290, g.lift], [316, 370, g.bow]),
      gaze: looks([200, 420]),
    }),
  },
  /** For once there is one who knew it before anybody has told it. */ squirrel: {
    name: 'Нікому не кажемо',
    time: 420,
    up: 82,
    gap: 1.4,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [80, 'dread'],
        [200, 'keen'],
        [300, 'glad'],
      ],
      sounds: [
        [20, 'chitter'],
        [90, 'gasp'],
        [206, 'whisper'],
        [310, 'giggle'],
      ],
      keys: line(420, g.ease, [20, 66, tale], [90, 130, g.jolt], [204, 270, hush], [304, 356, g.laugh]),
      move: talks([18, 72], [202, 274]),
      gaze: looks([10, 400]),
    }),
    loser: (g) => ({
      mood: [
        [130, 'rage'],
        [220, 'keen'],
        [300, 'glad'],
      ],
      sounds: [
        [136, 'tsk'],
        [230, 'whisper'],
        [316, 'giggle'],
      ],
      keys: line(420, g.ease, [130, 180, g.aloof], [220, 280, hush], [306, 358, g.laugh]),
      gaze: looks([190, 400]),
    }),
  },
};
