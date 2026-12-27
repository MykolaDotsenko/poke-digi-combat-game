import type { End } from '../score';
import { mix } from '../../render/poses';
import { hive, sip, stretch } from '../honey';
import { line, looks, talks, tale } from '../news';
import type { CharId, Kin } from '../../sim/types';

/** He has lost. It is hard to say whether he lies there or sleeps there. How the others bear it. */
export const medobirBeaten: Partial<Record<Kin | CharId, End>> = {
  /** He has fallen asleep on her tail. It is warm there, and she has somewhere to be. */ lynx: {
    name: 'Хвіст затисло!',
    time: 430,
    up: 130,
    gap: 1.2,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [50, 'dread'],
        [140, 'rage'],
        [270, 'glad'],
      ],
      sounds: [
        [20, 'mew'],
        [60, 'spit'],
        [110, 'mew'],
        [290, 'purr'],
      ],
      keys: line(430, g.ease, [16, 40, g.lift], [56, 120, g.jolt], [166, 220, g.aloof], [280, 340, g.laugh]),
      gaze: looks([40, 150], [250, 410]),
    }),
    loser: (g) => ({
      mood: [
        [168, 'weary'],
        [224, 'awe'],
        [296, 'glad'],
      ],
      sounds: [
        [172, 'yawn'],
        [234, 'huff'],
        [308, 'grumble'],
      ],
      keys: line(430, g.ease, [168, 200, stretch], [224, 270, g.shy], [296, 350, g.offer]),
      gaze: looks([204, 410]),
    }),
  },
  /** It would be a pity to wake him. So he makes it warm all round him, and waits. */ drake: {
    name: 'Гріє бік',
    time: 450,
    up: 140,
    gap: 1.4,
    winner: (g) => ({
      mood: [
        [0, 'dread'],
        [60, 'calm'],
        [210, 'glad'],
      ],
      sounds: [
        [20, 'grumble'],
        [70, 'warm'],
        [130, 'puff'],
        [290, 'coo'],
      ],
      keys: line(450, g.ease, [20, 50, g.peer], [70, 160, g.kneel], [210, 260, g.offer], [300, 360, g.nod]),
      gaze: looks([10, 430]),
    }),
    loser: (g) => ({
      mood: [
        [178, 'weary'],
        [236, 'awe'],
        [310, 'glad'],
      ],
      sounds: [
        [182, 'yawn'],
        [246, 'huff'],
        [322, 'slurp'],
      ],
      keys: line(450, g.ease, [178, 210, stretch], [236, 280, g.lift], [310, 370, sip]),
      gaze: looks([216, 430]),
    }),
  },
  /** A hill has appeared where there was none. He goes round it, and bows to it, just in case. */ crane: {
    name: 'Новий пагорб',
    time: 440,
    up: 112,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'awe'],
        [80, 'calm'],
        [230, 'glad'],
      ],
      sounds: [
        [30, 'startle'],
        [120, 'preen'],
        [250, 'ruffle'],
      ],
      keys: line(440, g.ease, [24, 70, g.peer], [100, 150, g.bow], [190, 230, g.jolt], [260, 330, g.offer]),
      gaze: looks([10, 420]),
    }),
    loser: (g) => ({
      mood: [
        [150, 'weary'],
        [214, 'awe'],
        [310, 'glad'],
      ],
      sounds: [
        [154, 'huff'],
        [224, 'hum'],
        [322, 'grumble'],
      ],
      keys: line(440, g.ease, [150, 190, g.lift], [214, 260, g.offer], [310, 360, g.bow]),
      gaze: looks([194, 420]),
    }),
  },
  /** He snores in a minor key. She hums the other voice until he wakes up from so much beauty. */ desman: {
    name: 'Колискова на два голоси',
    time: 450,
    up: 140,
    gap: 1.5,
    winner: (g) => ({
      mood: [
        [0, 'keen'],
        [80, 'calm'],
        [230, 'glad'],
      ],
      sounds: [
        [30, 'tap'],
        [90, 'answer'],
        [140, 'answer'],
        [260, 'giggle'],
      ],
      keys: line(450, g.ease, [24, 70, g.hark], [90, 190, mix(g.lift, {}, { squint: 1 })], [226, 270, g.reach], [300, 350, g.laugh]),
      gaze: looks([200, 430]),
    }),
    loser: (g) => ({
      mood: [
        [178, 'weary'],
        [230, 'awe'],
        [320, 'glad'],
      ],
      sounds: [
        [182, 'yawn'],
        [240, 'hum'],
        [332, 'grumble'],
      ],
      keys: line(450, g.ease, [178, 206, stretch], [230, 290, hive], [320, 376, g.laugh]),
      gaze: looks([210, 430]),
    }),
  },
  /** He has thundered him to sleep. That has never happened to him before. */ god: {
    name: 'Приспав громом',
    time: 440,
    up: 120,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [70, 'awe'],
        [180, 'dread'],
        [280, 'glad'],
      ],
      sounds: [
        [16, 'rumble'],
        [90, 'cough'],
        [300, 'hum'],
      ],
      keys: line(440, g.ease, [14, 60, g.laugh], [86, 150, g.peer], [186, 240, g.sneak], [290, 350, g.laugh]),
      gaze: looks([60, 420]),
    }),
    loser: (g) => ({
      mood: [
        [158, 'weary'],
        [216, 'awe'],
        [304, 'glad'],
      ],
      sounds: [
        [162, 'yawn'],
        [226, 'huff'],
        [316, 'grumble'],
      ],
      keys: line(440, g.ease, [158, 190, stretch], [216, 260, g.nod], [304, 356, g.bow]),
      gaze: looks([196, 420]),
    }),
  },
  /** It is spring, and somebody large is still lying in bed. He throws the curtains open with both arms. */ dazhboh: {
    name: 'Весна! Підйом!',
    time: 430,
    up: 108,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'glad'],
        [90, 'keen'],
        [190, 'glad'],
      ],
      sounds: [
        [20, 'laugh'],
        [70, 'glint'],
        [110, 'whistle'],
        [300, 'laugh'],
      ],
      keys: line(430, g.ease, [16, 60, g.lift], [80, 150, g.give], [200, 250, g.offer], [296, 350, g.laugh]),
      gaze: looks([10, 410]),
    }),
    loser: (g) => ({
      mood: [
        [146, 'weary'],
        [210, 'awe'],
        [300, 'glad'],
      ],
      sounds: [
        [150, 'grumble'],
        [220, 'yawn'],
        [312, 'huff'],
      ],
      keys: line(430, g.ease, [146, 190, g.deaf], [210, 240, stretch], [300, 350, g.nod]),
      gaze: looks([190, 410]),
    }),
  },
  /** A dream has slipped off him. She picks it up, shakes it out, and lays it back over his shoulders. */ mokosha: {
    name: 'Сон зісковзнув',
    time: 450,
    up: 130,
    gap: 1.4,
    winner: (g) => ({
      mood: [
        [0, 'calm'],
        [60, 'awe'],
        [210, 'proud'],
        [310, 'glad'],
      ],
      sounds: [
        [20, 'hum'],
        [80, 'lull'],
        [230, 'pluck'],
        [330, 'laugh'],
      ],
      keys: line(450, g.ease, [20, 60, g.peer], [80, 130, g.kneel], [170, 250, g.give], [320, 370, g.nod]),
      gaze: looks([10, 430]),
    }),
    loser: (g) => ({
      mood: [
        [168, 'weary'],
        [236, 'awe'],
        [320, 'glad'],
      ],
      sounds: [
        [172, 'yawn'],
        [246, 'hum'],
        [332, 'grumble'],
      ],
      keys: line(450, g.ease, [168, 210, g.hug], [236, 280, g.shy], [320, 376, g.bow]),
      gaze: looks([216, 430]),
    }),
  },
  /** He taps him with one finger, as he does with a finished pot. It does not ring. It is sound asleep. */ svaroh: {
    name: 'Не дзвенить',
    time: 440,
    up: 120,
    gap: 1.5,
    winner: (g) => ({
      mood: [
        [0, 'keen'],
        [90, 'awe'],
        [220, 'proud'],
        [310, 'glad'],
      ],
      sounds: [
        [30, 'clink'],
        [80, 'clink'],
        [240, 'cough'],
        [320, 'laugh'],
      ],
      keys: line(440, g.ease, [20, 110, g.kneel], [150, 190, g.nod], [226, 280, g.offer], [316, 366, g.laugh]),
      gaze: looks([120, 420]),
    }),
    loser: (g) => ({
      mood: [
        [158, 'weary'],
        [220, 'awe'],
        [310, 'glad'],
      ],
      sounds: [
        [162, 'yawn'],
        [230, 'huff'],
        [322, 'grumble'],
      ],
      keys: line(440, g.ease, [158, 190, stretch], [220, 270, g.reach], [310, 360, g.nod]),
      gaze: looks([200, 420]),
    }),
  },
  /** He has beaten his own coat. It lies there and snores, and he feels a draught. */ veles: {
    name: 'Шуба хропе',
    time: 440,
    up: 130,
    gap: 1.5,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [70, 'keen'],
        [180, 'weary'],
        [300, 'glad'],
      ],
      sounds: [
        [20, 'chuckle'],
        [90, 'scratch'],
        [200, 'snort'],
        [320, 'chuckle'],
      ],
      keys: line(440, g.ease, [16, 60, g.lift], [80, 140, g.peer], [186, 240, g.hug], [310, 364, g.laugh]),
      gaze: looks([60, 420]),
    }),
    loser: (g) => ({
      mood: [
        [168, 'weary'],
        [220, 'awe'],
        [310, 'glad'],
      ],
      sounds: [
        [172, 'yawn'],
        [230, 'huff'],
        [322, 'grumble'],
      ],
      keys: line(440, g.ease, [168, 196, stretch], [220, 270, g.give], [310, 364, g.laugh]),
      gaze: looks([200, 420]),
    }),
  },
  /** The bear lies across the border, all of it. Nobody has ever guarded it so thoroughly. */ wolf: {
    name: 'Ліг упоперек межі',
    time: 450,
    up: 126,
    gap: 1.5,
    winner: (g) => ({
      mood: [
        [0, 'calm'],
        [70, 'awe'],
        [200, 'glad'],
      ],
      sounds: [
        [30, 'huff'],
        [110, 'sniff'],
        [220, 'answer'],
        [330, 'whine'],
      ],
      keys: line(450, g.ease, [24, 60, g.lift], [90, 160, mix(g.kneel, { head: [-6, 0, 0] })], [210, 260, g.nod], [316, 370, g.offer]),
      gaze: looks([10, 430]),
    }),
    loser: (g) => ({
      mood: [
        [164, 'weary'],
        [230, 'awe'],
        [316, 'glad'],
      ],
      sounds: [
        [168, 'huff'],
        [240, 'hum'],
        [328, 'grumble'],
      ],
      keys: line(450, g.ease, [164, 196, g.shy], [230, 280, g.offer], [316, 376, g.bow]),
      gaze: looks([210, 430]),
    }),
  },
  /** Everybody has to hear it, but he is asleep, and one does not shout next to somebody who sleeps. It is terrible. */ squirrel: {
    name: 'Новина пошепки',
    time: 440,
    up: 130,
    gap: 1.4,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [50, 'dread'],
        [180, 'keen'],
        [280, 'glad'],
      ],
      sounds: [
        [20, 'chitter'],
        [60, 'gasp'],
        [90, 'whisper'],
        [200, 'chitter'],
        [310, 'giggle'],
      ],
      keys: line(
        440,
        g.ease,
        [14, 44, tale],
        [56, 150, mix(g.sneak, { armN: [84, -14], foreN: [126] })],
        [190, 260, tale],
        [300, 350, g.laugh],
      ),
      move: talks([12, 46], [188, 264]),
      gaze: looks([40, 420]),
    }),
    loser: (g) => ({
      mood: [
        [168, 'weary'],
        [220, 'awe'],
        [306, 'glad'],
      ],
      sounds: [
        [172, 'yawn'],
        [230, 'huff'],
        [318, 'grumble'],
      ],
      keys: line(440, g.ease, [168, 196, stretch], [220, 270, g.peer], [306, 360, g.nod]),
      gaze: looks([200, 420]),
    }),
  },
};
