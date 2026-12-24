import { F } from '../../sim/ploys';
import { D, GUARD } from '../../sim/types';
import type { Temper } from '../../sim/temper';

/** The desman from under the ice: knocks first, then waits for somebody to come and see who it was. */
export const desman: Temper = {
  way: 'Заманює: лишає стук у підлозі, відходить і чекає. Хто підійде впритул, того обіймає й кидає.',
  answer: 'Дивись під ноги й перестрибуй стук. Бий здалека або забігай їй за спину, але не стій поруч.',
  super: 2100,
  guard: 104,
  punish: 105,
  pause: 72,
  slip: 88,
  evade: { sink: 34, leap: 4 },
  rest: (s) => (s.restless ? F : s.dist < 1900 ? (s.w.tick & 64 ? 0 : GUARD | (s.w.tick & 32 ? D : 0)) : 0),
  near: (s) =>
    s.shut
      ? { grab: 40, low: 14, jab: 14, crown: 10, sweep: 8, blow: 8 }
      : { grab: 21, jab: 21, blow: 16, rise: 12, low: 10, sweep: 9, lift: 8, shield: 6 },
  mid: (s) =>
    s.restless
      ? { stalk: 34, rush: 22, seize: 14, blow: 14, lunge: 12, shot: 8 }
      : { trap: 34, lure: 20, still: 15, blow: 18, shot: 11, rush: s.dist > 1900 ? 17 : 4, lunge: 7 },
  far: (s) => (s.restless ? { stalk: 40, rush: 24, shot: 24 } : { trap: 30, shot: 18, rush: s.dist < 4300 ? 40 : 0, still: 14, stalk: 14 }),
  down: () => ({ trap: 50, loom: 14, retreat: 18, still: 14 }),
  stopped: () => ({ grab: 30, shield: 26, jab: 18, low: 14 }),
};
