import { EASE } from '../render/poses';
import { span } from '../render/units';
import { duet, type Scenes } from './score';
import { W, breath, howl, nose, rings, sing, they } from './grey';

/** Two who both thought they were the only one left. First one howls, then the other, then neither can say who began. */
const part = (off: number) => {
  const a = 150 + off;
  return {
    mood: [
      [0, 'keen'],
      [100, 'calm'],
      [a + 90, 'awe'],
      [430, 'proud'],
      [580, 'glad'],
    ] as const,
    sounds: [
      [50 + off * 0.2, 'sniff'],
      [a, 'howling'],
      [430, 'howling'],
      [600 + off * 0.2, 'huff'],
    ] as const,
    keys: [
      [0, EASE],
      [40, nose],
      [84, nose],
      [112, W.lift],
      [a - 16, breath],
      [a + 4, howl],
      [a + 78, howl],
      [a + 104, W.lift],
      [404, breath],
      [430, howl],
      [530, howl],
      [570, W.nod],
      [620, W.bow],
      [650, W.bow],
      [720, EASE],
    ] as const,
    move: (t: number, out: Parameters<ReturnType<typeof sing>>[1]) => (sing(a, a + 84)(t, out), sing(430, 536)(t, out)),
    gaze: (t: number) => span(t, [20, 36, 124, 134]) * 0.8 + span(t, [560, 578, 672, 690]) * 0.8,
  };
};
const grown = duet(
  'Дві луни',
  720,
  {
    ...part(0),
    show(k, s) {
      rings(k, s, 154, 228);
      rings(k, s, 430, 524);
      they(k, s, 440, 660, 3);
    },
  },
  {
    ...part(120),
    show(k, s) {
      rings(k, s, 274, 348);
      rings(k, s, 437, 524);
      they(k, s, 440, 660, 3);
    },
  },
);
export default { grown } satisfies Partial<Scenes>;
