import { mix } from '../../render/poses';
import type { End } from '../score';
import type { CharId, Kin } from '../../sim/types';
import { alert, line, looks, read, tale, talks } from '../news';

/** She has lost, and for a moment there is no news. How the others bear it. */
export const mysBeaten: Partial<Record<Kin | CharId, End>> = {
  /** Caught at last. It wriggles, it talks, and one cannot be angry with it. */ lynx: {
    name: 'Спіймала. І що тепер?',
    time: 420,
    up: 78,
    gap: 1.4,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [90, 'awe'],
        [220, 'glad'],
      ],
      sounds: [
        [20, 'mew'],
        [110, 'ruffle'],
        [240, 'purr'],
      ],
      keys: line(420, g.ease, [20, 80, g.lift], [110, 160, g.peer], [196, 230, g.shy], [270, 330, g.laugh]),
      gaze: looks([80, 400]),
    }),
    loser: (g) => ({
      mood: [
        [114, 'rage'],
        [180, 'proud'],
        [270, 'glad'],
      ],
      sounds: [
        [120, 'huff'],
        [160, 'brush'],
        [190, 'chitter'],
        [286, 'giggle'],
      ],
      keys: line(420, g.ease, [116, 160, g.aloof], [186, 246, tale], [276, 334, g.laugh]),
      move: talks([184, 252]),
      gaze: looks([170, 400]),
    }),
  },
  /** She lies there without a word. That frightens him more than any roar. */ drake: {
    name: 'Скажіть щось!',
    time: 430,
    up: 96,
    gap: 1.5,
    winner: (g) => ({
      mood: [
        [0, 'dread'],
        [120, 'awe'],
        [220, 'glad'],
      ],
      sounds: [
        [20, 'grumble'],
        [90, 'puff'],
        [240, 'coo'],
      ],
      keys: line(430, g.ease, [20, 90, g.peer], [110, 160, g.offer], [230, 290, g.nod], [320, 360, g.laugh]),
      gaze: looks([10, 410]),
    }),
    loser: (g) => ({
      mood: [
        [134, 'weary'],
        [190, 'glad'],
        [310, 'glad'],
      ],
      sounds: [
        [140, 'peep'],
        [200, 'chitter'],
        [250, 'chitter'],
        [320, 'chirr'],
      ],
      keys: line(430, g.ease, [134, 170, g.hug], [196, 290, tale], [316, 366, g.nod]),
      move: talks([194, 296]),
      gaze: looks([180, 410]),
    }),
  },
  /** Silence. He has waited for it for years, and finds that something is missing. */ crane: {
    name: 'Занадто тихо',
    time: 440,
    up: 92,
    gap: 1.5,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [70, 'calm'],
        [150, 'dread'],
        [260, 'glad'],
      ],
      sounds: [
        [30, 'preen'],
        [160, 'ruffle'],
        [280, 'peck'],
      ],
      keys: line(440, g.ease, [24, 100, g.aloof], [150, 200, g.peer], [240, 290, g.offer], [330, 370, g.bow]),
      gaze: looks([140, 420]),
    }),
    loser: (g) => ({
      mood: [
        [132, 'weary'],
        [230, 'awe'],
        [300, 'glad'],
      ],
      sounds: [
        [250, 'gasp'],
        [300, 'chitter'],
        [360, 'giggle'],
      ],
      keys: line(440, g.ease, [132, 210, g.shy], [246, 276, g.jolt], [300, 380, tale]),
      move: talks([298, 386]),
      gaze: looks([220, 420]),
    }),
  },
  /** She has counted every step. The last one was missing, and she knows whose it is. */ desman: {
    name: 'Сто восьмий крок',
    time: 420,
    up: 84,
    gap: 1.5,
    winner: (g) => ({
      mood: [
        [0, 'keen'],
        [100, 'awe'],
        [220, 'glad'],
      ],
      sounds: [
        [30, 'tap'],
        [130, 'answer'],
        [280, 'giggle'],
      ],
      keys: line(420, g.ease, [24, 90, g.hark], [120, 180, g.reach], [214, 250, g.nod], [276, 334, g.laugh]),
      gaze: looks([100, 400]),
    }),
    loser: (g) => ({
      mood: [
        [118, 'awe'],
        [180, 'keen'],
        [280, 'glad'],
      ],
      sounds: [
        [124, 'gasp'],
        [190, 'tap'],
        [290, 'giggle'],
      ],
      keys: line(420, g.ease, [118, 160, alert], [186, 230, g.kneel], [284, 340, g.laugh]),
      gaze: looks([170, 400]),
    }),
  },
  /** He is going to tell everybody. She holds her ears in good time. */ god: {
    name: 'РОЗКАЖИ ВСІМ!',
    time: 430,
    up: 94,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [110, 'keen'],
        [220, 'dread'],
        [310, 'glad'],
      ],
      sounds: [
        [20, 'rumble'],
        [40, 'far'],
        [230, 'cough'],
        [320, 'hum'],
      ],
      keys: line(430, g.ease, [20, 90, g.laugh], [130, 180, g.offer], [226, 280, g.shy], [320, 360, g.nod]),
      gaze: looks([110, 410]),
    }),
    loser: (g) => ({
      mood: [
        [130, 'dread'],
        [210, 'keen'],
        [310, 'glad'],
      ],
      sounds: [
        [134, 'gasp'],
        [214, 'tube'],
        [240, 'rustle'],
        [330, 'chitter'],
      ],
      keys: line(430, g.ease, [132, 180, g.deaf], [212, 290, read], [320, 366, g.bow]),
      gaze: looks([120, 200], [290, 410]),
    }),
  },
  /** Now it is she who does not know something. He enjoys that for exactly as long as is decent. */ veles: {
    name: 'А тепер ти відгадай',
    time: 430,
    up: 92,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'glad'],
        [100, 'proud'],
        [260, 'glad'],
      ],
      sounds: [
        [20, 'chuckle'],
        [130, 'cough'],
        [290, 'chuckle'],
      ],
      keys: line(430, g.ease, [20, 70, g.laugh], [110, 200, g.offer], [280, 330, g.nod]),
      gaze: looks([10, 410]),
    }),
    loser: (g) => ({
      mood: [
        [130, 'keen'],
        [220, 'dread'],
        [290, 'awe'],
        [340, 'glad'],
      ],
      sounds: [
        [136, 'gasp'],
        [220, 'tap'],
        [296, 'gasp'],
        [340, 'giggle'],
      ],
      keys: line(430, g.ease, [130, 200, g.peer], [216, 270, g.sneak], [294, 320, g.jolt], [340, 376, g.laugh]),
      gaze: looks([120, 410]),
    }),
  },
  /** He apologises to the tail first. */ dazhboh: {
    name: 'Хвіст підсмажився!',
    time: 420,
    up: 90,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'dread'],
        [110, 'awe'],
        [260, 'glad'],
      ],
      sounds: [
        [20, 'hail'],
        [130, 'whistle'],
        [280, 'laugh'],
      ],
      keys: line(420, g.ease, [16, 60, g.jolt], [110, 190, g.give], [270, 330, g.laugh]),
      gaze: looks([10, 400]),
    }),
    loser: (g) => ({
      mood: [
        [128, 'dread'],
        [200, 'rage'],
        [280, 'glad'],
      ],
      sounds: [
        [134, 'gasp'],
        [160, 'brush'],
        [210, 'tsk'],
        [290, 'giggle'],
      ],
      keys: line(
        420,
        g.ease,
        [128, 180, mix(g.lift, { chest: [4, 0, 30], head: [6, 0, 54], armN: [10, 36], foreN: [80] })],
        [206, 240, g.aloof],
        [280, 332, g.laugh],
      ),
      gaze: looks([196, 400]),
    }),
  },
  /** One small knot, so that she remembers what it is one does not tell. */ mokosha: {
    name: 'Вузлик на згадку',
    time: 430,
    up: 90,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'calm'],
        [110, 'keen'],
        [250, 'glad'],
      ],
      sounds: [
        [30, 'lull'],
        [150, 'knot'],
        [290, 'laugh'],
      ],
      keys: line(430, g.ease, [20, 80, g.lift], [120, 200, g.reach], [240, 270, g.nod], [284, 330, g.laugh]),
      gaze: looks([10, 410]),
    }),
    loser: (g) => ({
      mood: [
        [128, 'weary'],
        [180, 'awe'],
        [240, 'dread'],
        [310, 'glad'],
      ],
      sounds: [
        [156, 'gasp'],
        [240, 'tsk'],
        [320, 'chirr'],
      ],
      keys: line(430, g.ease, [128, 200, g.peer], [236, 280, g.shy], [314, 360, g.bow]),
      gaze: looks([120, 410]),
    }),
  },
  /** He looks at the sabres, at the crack in one of them, and at his smallest file. */ svaroh: {
    name: 'Підточу, не бійся',
    time: 430,
    up: 94,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'calm'],
        [110, 'keen'],
        [230, 'proud'],
        [320, 'glad'],
      ],
      sounds: [
        [30, 'cough'],
        [150, 'clink'],
        [176, 'clink'],
        [330, 'laugh'],
      ],
      keys: line(430, g.ease, [20, 80, g.peer], [120, 200, g.reach], [236, 280, g.lift], [320, 366, g.laugh]),
      gaze: looks([10, 410]),
    }),
    loser: (g) => ({
      mood: [
        [132, 'dread'],
        [220, 'awe'],
        [300, 'proud'],
        [350, 'glad'],
      ],
      sounds: [
        [136, 'peep'],
        [230, 'tap'],
        [310, 'chitter'],
      ],
      keys: line(430, g.ease, [132, 200, g.hug], [226, 270, g.lift], [306, 370, tale]),
      move: talks([304, 374]),
      gaze: looks([120, 410]),
    }),
  },
  /** A guard walks round whoever has fallen until they get up. Even round somebody as loud as this. */ wolf: {
    name: 'Постережу твій лист',
    time: 430,
    up: 88,
    gap: 1.5,
    winner: (g) => ({
      mood: [
        [0, 'calm'],
        [110, 'keen'],
        [240, 'calm'],
        [320, 'glad'],
      ],
      sounds: [
        [30, 'huff'],
        [130, 'sniff'],
        [330, 'huff'],
      ],
      keys: line(430, g.ease, [20, 90, g.lift], [120, 180, g.peer], [210, 270, g.offer], [320, 360, g.nod]),
      gaze: looks([100, 410]),
    }),
    loser: (g) => ({
      mood: [
        [126, 'dread'],
        [200, 'awe'],
        [280, 'glad'],
      ],
      sounds: [
        [130, 'gasp'],
        [150, 'tube'],
        [210, 'chirr'],
        [300, 'chitter'],
      ],
      keys: line(430, g.ease, [126, 180, g.jolt], [206, 250, read], [290, 360, tale]),
      move: talks([288, 366]),
      gaze: looks([180, 206], [250, 410]),
    }),
  },
};
