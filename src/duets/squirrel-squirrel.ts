import { EASE } from '../render/poses';
import { duet, type Scenes } from './score';
import { kid, laughs } from './gestures';
import { Q, glances, line, looks, tale, talks } from './news';

/** Both have the same news, both want to be first, and neither listens. Then both have nothing left to tell. */
const part = (off: number) => ({
  mood: [
    [0, 'keen'],
    [90, 'glad'],
    [270 + off, 'awe'],
    [380, 'dread'],
    [480, 'glad'],
  ] as const,
  sounds: [
    [50 + off, 'gasp'],
    [96 + off * 0.5, 'chitter'],
    [150 + off * 0.5, 'chitter'],
    [208 + off * 0.5, 'chitter'],
    [392 + off, 'tsk'],
    [492 + off * 0.4, 'giggle'],
  ] as const,
  keys: line(
    640,
    EASE,
    [50 + off, 78, Q.jolt],
    [96, 250, tale],
    [276 + off, 350, Q.peer],
    [386, 440, Q.aloof],
    [486, 540, Q.laugh],
    [574, 596, Q.nod],
  ),
  move(t: number, out: Parameters<ReturnType<typeof talks>>[1]) {
    talks([94, 256])(t, out);
    glances(290, 352)(t, out);
    laughs(484, 542, off * 0.05)(t, out);
  },
  gaze: looks([40, 268], [462, 616]),
});
const grown = duet('Я перша скажу!', 640, part(0), part(22));
/** One letter, four paws. */
const cub = duet(
  'Чий це лист?',
  430,
  {
    mood: [
      [0, 'proud'],
      [110, 'dread'],
      [250, 'glad'],
    ],
    sounds: [
      [40, 'peep'],
      [118, 'rustle'],
      [170, 'chitter'],
      [306, 'giggle'],
    ],
    frames: [
      [0, {}],
      [40, { bend: 26, nod: 10, sq: 1.08, fr: 40, fl: 40 }],
      [100, { bend: 26, nod: 10, sq: 1.08, fr: 40, fl: 40 }],
      [120, { x: -0.12, sq: 0.86, look: 30, tail: 60 }],
      [170, { bend: 22, jaw: 0.7, nod: 6, fr: 50, fl: 20 }],
      [220, { bend: 22, jaw: 0.7, nod: 6, fr: 20, fl: 50 }],
      [306, kid.giggle],
      [356, kid.giggle],
      [430, {}],
    ],
  },
  {
    way: [
      [90, 0],
      [118, 0.7],
      [250, 0.7],
      [390, 0],
    ],
    mood: [
      [0, 'keen'],
      [130, 'proud'],
      [250, 'glad'],
    ],
    sounds: [
      [86, 'hop'],
      [180, 'chitter'],
      [310, 'giggle'],
    ],
    frames: [
      [0, {}],
      [70, { ...kid.lurk, wag: 24 }],
      [104, { ...kid.fly, y: 0.36 }],
      [120, kid.land],
      [176, { bend: 22, jaw: 0.7, nod: 6, fr: 20, fl: 50 }],
      [226, { bend: 22, jaw: 0.7, nod: 6, fr: 50, fl: 20 }],
      [310, kid.giggle],
      [360, kid.giggle],
      [430, {}],
    ],
  },
) satisfies Scenes['cub'];
export default { grown, cub } satisfies Scenes;
