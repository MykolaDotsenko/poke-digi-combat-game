import type { Endings } from '../score';
import { doze, snores, stretch } from '../honey';
import { line, looks } from '../news';

/** He has won against somebody very old, or against himself. */
export const bearMore: Endings['over'] = {
  /** It has gone dark. He knows what one does then: nothing, and one waits for the morning. */ dazhboh: {
    name: 'Уранці зійде',
    time: 440,
    up: 110,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'calm'],
        [30, 'weary'],
        [160, 'awe'],
        [250, 'glad'],
      ],
      sounds: [
        [20, 'yawn'],
        [70, 'snooze'],
        [170, 'huff'],
        [280, 'grumble'],
      ],
      keys: line(440, g.ease, [14, 36, stretch], [56, 140, doze], [164, 200, g.deaf], [270, 330, g.offer]),
      move: snores(56, 146),
      gaze: looks([210, 420]),
    }),
    loser: (g) => ({
      mood: [
        [148, 'keen'],
        [170, 'glad'],
      ],
      sounds: [
        [156, 'glint'],
        [200, 'laugh'],
        [330, 'laugh'],
      ],
      keys: line(440, g.ease, [150, 220, g.give], [250, 290, g.laugh], [320, 370, g.bow]),
      gaze: looks([150, 420]),
    }),
  },
  /** She is covered with the blanket she has mended herself, and he tucks it in on all sides, as he was taught. */ mokosha: {
    name: 'Підіткнув ковдру',
    time: 450,
    up: 120,
    gap: 1.4,
    winner: (g) => ({
      mood: [
        [0, 'awe'],
        [50, 'calm'],
        [210, 'glad'],
      ],
      sounds: [
        [40, 'hum'],
        [110, 'rub'],
        [230, 'grumble'],
      ],
      keys: line(450, g.ease, [30, 140, g.kneel], [170, 210, g.lift], [230, 290, g.shy], [330, 380, g.bow]),
      gaze: looks([10, 430]),
    }),
    loser: (g) => ({
      mood: [
        [160, 'awe'],
        [230, 'proud'],
        [320, 'glad'],
      ],
      sounds: [
        [166, 'hum'],
        [240, 'pluck'],
        [340, 'laugh'],
      ],
      keys: line(450, g.ease, [158, 200, g.lift], [236, 290, g.reach], [334, 384, g.laugh]),
      gaze: looks([160, 430]),
    }),
  },
  /** He lifts the hammer to hand it back, and nods at it for a long time: this is a paw, too. */ svaroh: {
    name: 'Добра лапа',
    time: 440,
    up: 100,
    gap: 1.6,
    winner: (g) => ({
      mood: [
        [0, 'calm'],
        [60, 'keen'],
        [140, 'awe'],
        [270, 'glad'],
      ],
      sounds: [
        [50, 'huff'],
        [150, 'hum'],
        [290, 'grumble'],
      ],
      keys: line(440, g.ease, [40, 100, g.kneel], [136, 220, g.give], [280, 330, g.nod], [350, 390, g.bow]),
      gaze: looks([100, 420]),
    }),
    loser: (g) => ({
      mood: [
        [140, 'weary'],
        [200, 'proud'],
        [300, 'glad'],
      ],
      sounds: [
        [150, 'cough'],
        [220, 'clink'],
        [320, 'laugh'],
      ],
      keys: line(440, g.ease, [140, 180, g.nod], [206, 260, g.reach], [310, 370, g.laugh]),
      gaze: looks([140, 420]),
    }),
  },
  /** A riddle: who wears the coat now? They have both forgotten. */ veles: {
    name: 'Шуба на двох',
    time: 440,
    up: 104,
    gap: 1.5,
    winner: (g) => ({
      mood: [
        [0, 'proud'],
        [80, 'keen'],
        [210, 'awe'],
        [300, 'glad'],
      ],
      sounds: [
        [20, 'growlup'],
        [110, 'huff'],
        [320, 'grumble'],
      ],
      keys: line(440, g.ease, [16, 70, g.lift], [100, 170, g.peer], [210, 260, g.hug], [310, 370, g.laugh]),
      gaze: looks([80, 420]),
    }),
    loser: (g) => ({
      mood: [
        [144, 'keen'],
        [220, 'proud'],
        [320, 'glad'],
      ],
      sounds: [
        [150, 'snort'],
        [230, 'chuckle'],
        [330, 'chuckle'],
      ],
      keys: line(440, g.ease, [142, 190, g.peer], [224, 280, g.hug], [324, 376, g.laugh]),
      gaze: looks([142, 420]),
    }),
  },
  /** One is asleep on the floor. The other looks at the place next to it. It is a good place. */ bear: {
    name: 'Посунься',
    time: 470,
    up: 170,
    gap: 1.4,
    winner: (g) => ({
      mood: [
        [0, 'calm'],
        [60, 'keen'],
        [110, 'weary'],
        [260, 'glad'],
      ],
      sounds: [
        [20, 'yawn'],
        [120, 'snooze'],
        [230, 'huff'],
        [330, 'grumble'],
      ],
      keys: line(470, g.ease, [14, 40, stretch], [64, 90, g.peer], [114, 216, doze], [236, 270, g.jolt], [320, 380, g.laugh]),
      move: snores(114, 224),
      gaze: looks([230, 450]),
    }),
    loser: (g) => ({
      mood: [
        [210, 'weary'],
        [260, 'awe'],
        [330, 'glad'],
      ],
      sounds: [
        [216, 'yawn'],
        [270, 'huff'],
        [350, 'grumble'],
      ],
      keys: line(470, g.ease, [208, 240, stretch], [264, 310, g.shy], [340, 390, g.laugh]),
      gaze: looks([250, 450]),
    }),
  },
};
