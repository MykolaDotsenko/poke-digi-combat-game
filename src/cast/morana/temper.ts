import { F } from '../../sim/ploys';
import { GUARD } from '../../sim/types';
import type { Temper } from '../../sim/temper';

/** She does not hurry and does not want to hurt: a feather, a song, a feather, and when the eyes close, one blow, as one puts out a candle. */
const temper: Partial<Temper> = {
  way: 'Заколисує: пір’ям здалека, брязкальцем зблизька. Кожен її удар додає дрімоти. Заснеш — підійде й ударить найважчим.',
  answer: 'Бий сам: кожне твоє влучання струшує дрімоту. Не стій у захисті — сон проходить і крізь нього. Заснув — тисни всі кнопки.',
  super: 4600,
  guard: 108,
  punish: 118,
  pause: 96,
  slip: 60,
  evade: { hop: 14, brave: 4 },
  rest: (s) => (s.e.asleep ? F : s.dist > s.reach * 1.1 ? (s.w.tick & 32 ? F : 0) : s.w.tick & 16 ? 0 : GUARD),
  near: (s) =>
    s.e.asleep
      ? { crown: 70, blow: 30 }
      : s.shut || s.pinned
        ? { trick: 24, grab: 20, jab: 18, low: 14, sweep: 10, crown: 8 }
        : { jab: 24, low: 14, blow: 13, trick: 16, sweep: 10, lift: 8, grab: 10, hop: 8 },
  mid: (s) =>
    s.e.asleep
      ? { stalk: 100 }
      : {
          trick: s.e.drowse > 50 ? 30 : 20,
          blow: 16,
          lunge: 12,
          rush: 9,
          shot: 14,
          stalk: 14,
          still: 8,
          rise: s.dist < 2300 ? 5 : 0,
          seize: s.shut ? 12 : 2,
        },
  far: (s) => (s.e.asleep ? { stalk: 100 } : { shot: 44, stalk: 26, trick: 8, still: 12 }),
  down: () => ({ shot: 20, loom: 30, stalk: 24, still: 26 }),
  stopped: () => ({ trick: 26, jab: 22, shield: 20, low: 14, hop: 12, grab: 12 }),
};
export default temper;
