import { F } from '../../sim/ploys';
import { GUARD } from '../../sim/types';
import type { Temper } from '../../sim/temper';

/** She who has time: a thread first, then a pull, then the long blow that has been waiting there. Up close she would rather be somewhere else. */
const temper: Partial<Temper> = {
  way: 'Кидає клубок, прив’язує й підтягує просто під довгий удар. Зблизька відскакує.',
  answer: 'Прив’язала — бий важким: він рве нитку. Перестрибни клубок і тримайся впритул: там вона повільна.',
  super: 5000,
  guard: 112,
  punish: 105,
  pause: 90,
  slip: 95,
  evade: { hop: 26, brave: 6 },
  rest: (s) => (s.dist < s.reach * 0.8 ? s.back : s.dist > 3000 && s.w.tick & 32 ? F : s.w.tick & 16 ? 0 : GUARD),
  near: (s) =>
    s.shut || s.pinned
      ? { grab: 22, jab: 20, low: 18, sweep: 13, crown: 10, rush: 8, lift: 6 }
      : { jab: 24, low: 14, blow: 12, sweep: 11, lift: 9, hop: 18, grab: 11 },
  mid: (s) => ({
    blow: 32,
    trick: s.e.tied ? 24 : 14,
    rush: 11,
    lunge: 10,
    retreat: 7,
    still: 8,
    sting: 9,
    rise: s.dist < 2100 ? 4 : 0,
    seize: s.shut ? 14 : 4,
  }),
  // The one on the thread comes by himself, or is fetched.
  far: (s) => (s.e.tied ? { trick: 46, still: 22, shot: 12, lunge: 14 } : { shot: 46, stalk: 18, lunge: 10, still: 10, run: 6 }),
  down: () => ({ shot: 24, loom: 28, stalk: 22, still: 22 }),
};
export default temper;
