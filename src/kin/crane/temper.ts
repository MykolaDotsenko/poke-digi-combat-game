import { B } from '../../sim/ploys';
import type { Temper } from '../../sim/temper';

/** The ice crane: a statue at the distance of one long blow. Whoever comes to him has already made the mistake. */
export const crane: Temper = {
  way: 'Тримає відстань: завмирає, чекає і б’є крилом здалека. Підійдеш близько — відступить. Карає кожен промах.',
  answer: 'Не махай здалека. Підійди під блоком, зажени на край і не відпускай.',
  super: 2700,
  guard: 98,
  punish: 145,
  pause: 90,
  slip: 78,
  evade: { hop: 22, leap: 8 },
  rest: (s) => (s.dist < 1900 && !s.cornered ? B : 0),
  near: (s) =>
    s.cornered
      ? { over: 14, rush: 14, sweep: 10, lift: 14, jab: 26, low: 14, mirror: 12, grab: 9 }
      : { hop: 20, sweep: 12, jab: 26, retreat: 8, mirror: 11, lift: 11, low: 13, blow: 6 },
  mid: (s) =>
    s.restless
      ? { stalk: 34, rush: 20, blow: 20, lunge: 14, shot: 12 }
      : s.dist > 2150
        ? { still: 28, blow: 20, shot: 17, rise: 18, retreat: 8, mirror: 3, rush: 5 }
        : { blow: 28, retreat: 18, hop: 16, sweep: 13, still: 10, mirror: 5, lunge: 4 },
  far: (s) => (s.restless ? { stalk: 44, shot: 30, run: 16 } : { shot: 38, rise: 26, still: 18, stalk: 16 }),
  down: () => ({ retreat: 32, rise: 30, still: 22, shot: 10 }),
  stopped: () => ({ hop: 42, retreat: 20, sweep: 12, jab: 10 }),
};
