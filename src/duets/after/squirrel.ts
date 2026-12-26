import type { Endings } from '../score';
import { alert, hush, line, looks, read, tale, talks } from '../news';
import { squirrelMore } from './squirrel-gods';

/** The squirrel has won. By tomorrow everybody will know; the one on the floor may hear it first. */
export const squirrel: Endings['over'] = {
  /** It is a great piece of news that she has won. It would be a pity if nobody checked whether the other one is well. */ lynx: {
    name: 'Перша гілка моя',
    time: 420,
    up: 82,
    gap: 1.5,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [90, 'glad'],
        [200, 'awe'],
        [300, 'glad'],
      ],
      sounds: [
        [20, 'chitter'],
        [110, 'tsk'],
        [220, 'gasp'],
        [320, 'giggle'],
      ],
      keys: line(420, g.ease, [20, 80, tale], [110, 150, g.aloof], [220, 260, g.offer], [310, 356, g.laugh]),
      move: talks([18, 86]),
      gaze: looks([10, 100], [190, 400]),
    }),
    loser: (g) => ({
      mood: [
        [130, 'rage'],
        [220, 'keen'],
        [310, 'glad'],
      ],
      sounds: [
        [140, 'spit'],
        [240, 'mew'],
        [330, 'purr'],
      ],
      keys: line(420, g.ease, [130, 180, g.aloof], [230, 270, g.reach], [310, 356, g.laugh]),
      gaze: looks([200, 400]),
    }),
  },
  /** He is so large that she has to run along him to see whether he is asleep. */ drake: {
    name: 'Гора дихає',
    time: 440,
    up: 96,
    gap: 1.5,
    winner: (g) => ({
      mood: [
        [0, 'awe'],
        [60, 'keen'],
        [180, 'glad'],
        [320, 'glad'],
      ],
      sounds: [
        [24, 'gasp'],
        [70, 'tap'],
        [190, 'chitter'],
        [330, 'chirr'],
      ],
      keys: line(440, g.ease, [24, 60, g.jolt], [80, 150, g.sneak], [190, 260, tale], [320, 370, g.bow]),
      move: talks([188, 266]),
      gaze: looks([10, 420]),
    }),
    loser: (g) => ({
      mood: [
        [140, 'weary'],
        [220, 'awe'],
        [300, 'glad'],
      ],
      sounds: [
        [150, 'puff'],
        [240, 'steam'],
        [320, 'coo'],
      ],
      keys: line(440, g.ease, [140, 190, g.peer], [230, 270, g.nod], [306, 370, g.offer]),
      gaze: looks([150, 420]),
    }),
  },
  /** He has said something at last. It was “ouch”, but she will treasure it. */ crane: {
    name: 'Він сказав «ой»',
    time: 430,
    up: 90,
    gap: 1.5,
    winner: (g) => ({
      mood: [
        [0, 'awe'],
        [70, 'proud'],
        [200, 'glad'],
        [320, 'calm'],
      ],
      sounds: [
        [20, 'gasp'],
        [80, 'chitter'],
        [210, 'giggle'],
        [320, 'whisper'],
      ],
      keys: line(430, g.ease, [20, 60, g.jolt], [80, 150, tale], [204, 250, g.laugh], [310, 360, hush]),
      move: talks([78, 156]),
      gaze: looks([10, 410]),
    }),
    loser: (g) => ({
      mood: [
        [140, 'dread'],
        [220, 'weary'],
        [340, 'glad'],
      ],
      sounds: [
        [150, 'ruffle'],
        [240, 'preen'],
        [350, 'peck'],
      ],
      keys: line(430, g.ease, [136, 180, g.shy], [220, 290, g.aloof], [340, 376, g.nod]),
      gaze: looks([300, 410]),
    }),
  },
  /** Whoever hears everything has heard her coming as well, and lost all the same. That needs a rap on the floor. */ desman: {
    name: 'Постукаю ще',
    time: 420,
    up: 82,
    gap: 1.5,
    winner: (g) => ({
      mood: [
        [0, 'glad'],
        [90, 'keen'],
        [190, 'awe'],
        [280, 'glad'],
      ],
      sounds: [
        [16, 'chitter'],
        [100, 'tap'],
        [124, 'tap'],
        [290, 'giggle'],
      ],
      keys: line(420, g.ease, [16, 60, tale], [96, 150, g.kneel], [190, 240, alert], [284, 340, g.laugh]),
      move: talks([14, 66]),
      gaze: looks([10, 90], [180, 400]),
    }),
    loser: (g) => ({
      mood: [
        [130, 'keen'],
        [190, 'awe'],
        [280, 'glad'],
      ],
      sounds: [
        [180, 'tap'],
        [210, 'answer'],
        [300, 'giggle'],
      ],
      keys: line(420, g.ease, [130, 160, g.hark], [180, 230, g.heed], [290, 344, g.laugh]),
      gaze: looks([170, 400]),
    }),
  },
  /** Thunder has fallen down. She is the first to know, and she knows for how long that will be news. */ god: {
    name: 'Грім упав, пишу',
    time: 430,
    up: 92,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [80, 'keen'],
        [190, 'dread'],
        [310, 'glad'],
      ],
      sounds: [
        [20, 'tube'],
        [60, 'rustle'],
        [196, 'gasp'],
        [320, 'giggle'],
      ],
      keys: line(430, g.ease, [24, 150, read], [190, 240, g.deaf], [310, 360, g.laugh]),
      gaze: looks([4, 30], [170, 410]),
    }),
    loser: (g) => ({
      mood: [
        [140, 'proud'],
        [240, 'awe'],
        [310, 'glad'],
      ],
      sounds: [
        [150, 'cough'],
        [190, 'far'],
        [320, 'hum'],
      ],
      keys: line(430, g.ease, [140, 170, g.lift], [186, 240, g.laugh], [290, 350, g.offer]),
      gaze: looks([150, 410]),
    }),
  },
  /** She has the answer to every riddle except why he is smiling. */ veles: {
    name: 'Чого він сміється?',
    time: 430,
    up: 92,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [130, 'keen'],
        [220, 'dread'],
        [330, 'glad'],
      ],
      sounds: [
        [20, 'chitter'],
        [140, 'gasp'],
        [230, 'tap'],
        [340, 'giggle'],
      ],
      keys: line(430, g.ease, [20, 90, tale], [136, 190, g.peer], [226, 280, g.sneak], [330, 370, g.laugh]),
      move: talks([18, 96]),
      gaze: looks([10, 410]),
    }),
    loser: (g) => ({
      mood: [
        [130, 'glad'],
        [240, 'keen'],
        [320, 'glad'],
      ],
      sounds: [
        [140, 'chuckle'],
        [250, 'snort'],
        [340, 'chuckle'],
      ],
      keys: line(430, g.ease, [136, 200, g.laugh], [244, 290, g.offer], [330, 370, g.nod]),
      gaze: looks([120, 410]),
    }),
  },
  ...squirrelMore,
};
