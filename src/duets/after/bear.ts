import type { Endings } from '../score';
import { mix } from '../../render/poses';
import { hive, knocks, quiet, stretch } from '../honey';
import { line, looks, talks, tale } from '../news';
import { bearMore } from './bear-gods';
import { bend } from '../../render/body';
import { span } from '../../render/units';

/** The bear has won. It was not his intention to be so loud, and he would like to make up for it. */
export const bear: Endings['over'] = {
  /** She has fallen asleep for the first time in her life, he thinks. He waits, so as not to wake her. */ lynx: {
    name: 'Нехай поспить',
    time: 430,
    up: 96,
    gap: 1.5,
    winner: (g) => ({
      mood: [
        [0, 'awe'],
        [60, 'calm'],
        [210, 'glad'],
      ],
      sounds: [
        [30, 'hum'],
        [130, 'yawn'],
        [230, 'grumble'],
        [330, 'huff'],
      ],
      keys: line(430, g.ease, [24, 100, quiet], [126, 160, stretch], [220, 270, g.offer], [320, 370, g.nod]),
      gaze: looks([10, 120], [200, 410]),
    }),
    loser: (g) => ({
      mood: [
        [134, 'rage'],
        [200, 'awe'],
        [290, 'glad'],
      ],
      sounds: [
        [140, 'spit'],
        [220, 'mew'],
        [310, 'purr'],
      ],
      keys: line(430, g.ease, [134, 180, g.aloof], [214, 260, g.peer], [300, 360, g.shy]),
      gaze: looks([200, 410]),
    }),
  },
  /** Two heavy ones, two polite ones. It takes a while until both have finished apologising. */ drake: {
    name: 'Ні, це ви пробачте',
    time: 440,
    up: 96,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'dread'],
        [90, 'awe'],
        [220, 'glad'],
      ],
      sounds: [
        [20, 'huff'],
        [100, 'grumble'],
        [240, 'huff'],
        [340, 'grumble'],
      ],
      keys: line(440, g.ease, [20, 70, g.peer], [96, 150, g.bow], [230, 280, g.bow], [330, 380, g.laugh]),
      gaze: looks([10, 420]),
    }),
    loser: (g) => ({
      mood: [
        [140, 'awe'],
        [180, 'weary'],
        [300, 'glad'],
      ],
      sounds: [
        [150, 'puff'],
        [190, 'grumble'],
        [340, 'coo'],
      ],
      keys: line(440, g.ease, [136, 166, g.lift], [186, 226, g.bow], [290, 320, g.bow], [336, 380, g.laugh]),
      gaze: looks([136, 420]),
    }),
  },
  /** Something has fallen softly. He sweeps the snow off it with a paw, so that it does not catch cold. */ crane: {
    name: 'Струшує сніг',
    time: 440,
    up: 92,
    gap: 1.4,
    winner: (g) => ({
      mood: [
        [0, 'calm'],
        [60, 'awe'],
        [200, 'glad'],
      ],
      sounds: [
        [40, 'hum'],
        [180, 'rub'],
        [320, 'grumble'],
      ],
      keys: line(440, g.ease, [30, 90, g.peer], [160, 250, g.reach], [320, 370, g.nod]),
      move: (t, out) => bend(out, 5, 12 * span(t, [164, 176, 236, 250]) * Math.sin(t * 0.4)),
      gaze: looks([10, 420]),
    }),
    loser: (g) => ({
      mood: [
        [132, 'dread'],
        [200, 'awe'],
        [300, 'calm'],
      ],
      sounds: [
        [136, 'ruffle'],
        [210, 'preen'],
        [320, 'peck'],
      ],
      keys: line(440, g.ease, [130, 150, g.jolt], [180, 250, g.lift], [310, 360, g.bow]),
      gaze: looks([170, 420]),
    }),
  },
  /** She lies with her ear on the ground. It is not clear whether she has lost or found something. */ desman: {
    name: 'Чує, як ростуть корені',
    time: 440,
    up: 130,
    gap: 1.5,
    winner: (g) => ({
      mood: [
        [0, 'awe'],
        [60, 'keen'],
        [220, 'glad'],
      ],
      sounds: [
        [30, 'huff'],
        [120, 'hum'],
        [240, 'grumble'],
      ],
      keys: line(440, g.ease, [24, 60, g.peer], [80, 190, g.hark], [230, 280, g.lift], [320, 370, g.laugh]),
      gaze: looks([10, 70], [210, 420]),
    }),
    loser: (g) => ({
      mood: [
        [170, 'keen'],
        [230, 'glad'],
      ],
      sounds: [
        [176, 'answer'],
        [240, 'tap'],
        [340, 'giggle'],
      ],
      keys: line(440, g.ease, [170, 220, g.kneel], [250, 300, g.nod], [330, 376, g.laugh]),
      gaze: looks([200, 420]),
    }),
  },
  /** He falls loudly and gets up loudly. In between there was a moment of peace, and the bees will remember it. */ god: {
    name: 'Хвилина тиші',
    time: 430,
    up: 110,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'dread'],
        [40, 'glad'],
        [160, 'awe'],
        [260, 'glad'],
      ],
      sounds: [
        [20, 'hum'],
        [170, 'huff'],
        [290, 'grumble'],
      ],
      keys: line(430, g.ease, [20, 120, quiet], [160, 190, g.jolt], [210, 250, g.shy], [290, 350, g.laugh]),
      gaze: looks([10, 130], [200, 410]),
    }),
    loser: (g) => ({
      mood: [
        [146, 'rage'],
        [200, 'glad'],
      ],
      sounds: [
        [156, 'rumble'],
        [230, 'cough'],
        [320, 'hum'],
      ],
      keys: line(430, g.ease, [150, 200, g.lift], [226, 270, g.shy], [310, 360, g.laugh]),
      gaze: looks([150, 410]),
    }),
  },
  /** No news today. He looks into the tube to see whether she is in there. */ squirrel: {
    name: 'Чи є хто вдома?',
    time: 430,
    up: 92,
    gap: 1.3,
    winner: (g) => ({
      mood: [
        [0, 'awe'],
        [50, 'dread'],
        [180, 'glad'],
      ],
      sounds: [
        [20, 'huff'],
        [60, 'knockknock'],
        [200, 'grumble'],
        [330, 'huff'],
      ],
      keys: line(430, g.ease, [20, 100, hive], [136, 170, g.jolt], [200, 250, g.offer], [330, 370, g.nod]),
      move: knocks(56, 84),
      gaze: looks([10, 410]),
    }),
    loser: (g) => ({
      mood: [
        [130, 'awe'],
        [170, 'proud'],
        [290, 'glad'],
      ],
      sounds: [
        [136, 'chitter'],
        [180, 'chitter'],
        [310, 'giggle'],
      ],
      keys: line(430, g.ease, [130, 220, tale], [240, 280, g.aloof], [306, 356, g.laugh]),
      move: talks([128, 224]),
      gaze: looks([130, 230], [280, 410]),
    }),
  },
  /** Nobody has ever carried a wolf off his watch. He is asked first. */ wolf: {
    name: 'Ходи додому',
    time: 440,
    up: 98,
    gap: 1.4,
    winner: (g) => ({
      mood: [
        [0, 'calm'],
        [70, 'awe'],
        [200, 'glad'],
      ],
      sounds: [
        [30, 'huff'],
        [150, 'hum'],
        [260, 'grumble'],
      ],
      keys: line(
        440,
        g.ease,
        [24, 100, g.kneel],
        [150, 220, g.offer],
        [260, 310, mix(g.lift, { hips: [2, 0, 40], head: [6, 0, 34] })],
        [340, 380, g.nod],
      ),
      gaze: looks([10, 240], [320, 420]),
    }),
    loser: (g) => ({
      mood: [
        [138, 'weary'],
        [220, 'awe'],
        [310, 'glad'],
      ],
      sounds: [
        [150, 'whine'],
        [230, 'huff'],
        [330, 'answer'],
      ],
      keys: line(440, g.ease, [138, 190, g.shy], [220, 270, g.lift], [320, 370, g.bow]),
      gaze: looks([180, 420]),
    }),
  },
  ...bearMore,
};
