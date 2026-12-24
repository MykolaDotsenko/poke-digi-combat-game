import { F } from '../../sim/ploys';
import { GUARD } from '../../sim/types';
import type { Temper } from '../../sim/temper';

/** The ember lizard: walks forward. That is the whole plan, and it is a good one. */
export const drake: Temper = {
  way: 'Тисне: іде вперед, заганяє на край і хапає тих, хто сидить у блоці. Назад не відступає ніколи.',
  answer: 'Не ховайся в блоці на краю. Перестрибни його або зустрінь ударом, доки він підходить.',
  super: 3300,
  guard: 102,
  punish: 90,
  pause: 35,
  slip: 100,
  evade: { brave: 12 },
  rest: (s) => (s.dist > s.reach * 0.8 ? F : s.w.tick & 32 ? 0 : GUARD),
  near: (s) =>
    s.shut || s.pinned
      ? { grab: 27, low: 15, crown: 13, jab: 17, sweep: 10, blow: 12, rise: 5 }
      : { jab: 24, blow: 18, low: 13, grab: 13, sweep: 9, lift: 9, rise: 4, rush: 6 },
  mid: (s) => ({ stalk: 40, lunge: 9, rush: 12, trick: 13, rise: s.dist < 2900 ? 9 : 0, seize: s.shut ? 18 : 4, blow: 10 }),
  far: () => ({ stalk: 64, shot: 32, run: 4 }),
  down: () => ({ loom: 50, stalk: 50 }),
  stopped: () => ({ jab: 26, grab: 28, low: 18, stalk: 14, shield: 14 }),
};
