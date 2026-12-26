import { span } from '../render/units';
import { duet, type Scenes } from './score';
import { S, hammer, strikes } from './smith';

/** Two hammers on one piece of iron: one never strikes while the other does, and nobody has to count. */
const AT = [120, 160, 200, 240, 280, 320, 360],
  LAST = 420;
const part = (off: number) => {
  const mine = [...AT.map((t) => t + off), LAST];
  return {
    feet: [0.34, -0.3] as const,
    mood: [
      [0, 'calm'],
      [100, 'keen'],
      [430, 'awe'],
      [500, 'proud'],
    ] as const,
    sounds: [...mine.map((t) => [t, off ? 'clink' : 'clank'] as const), [470, off ? 'hum' : 'tock'], [560 + off, 'laugh']] as const,
    keys: [
      [0, S.ease],
      [50, S.nod],
      [90, hammer],
      [424, hammer],
      [460, S.heed],
      [520, S.lift],
      [560, S.nod],
      [610, S.nod],
      [680, S.ease],
    ] as const,
    move: strikes(mine),
    gaze: (t: number) => span(t, [20, 38, 80, 96]) * 0.8 + span(t, [500, 518, 632, 650]) * 0.8,
  };
};
const grown = duet(
  'У чотири руки',
  680,
  {
    ...part(0),
    show(k, { t, x, d }) {
      const at = x + d * 0.85;
      if (AT.includes(t) || AT.includes(t - 20)) k.fx.sparks(at, 0.55, 10, 4);
      if (t === LAST) {
        k.fx.spark8(at, 0.8, 1.2, 0.5);
        k.fx.clang(at, 0.55, 1.2);
      }
    },
  },
  part(20),
);
export default { grown } satisfies Partial<Scenes>;
