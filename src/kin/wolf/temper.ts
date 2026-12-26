import { B, F } from '../../sim/ploys';
import type { Temper } from '../../sim/temper';

/** The grey wolf: follows, keeps his distance, and calls the others when there is time for it. Wounded, he stops waiting. */
export const wolf: Temper = {
  way: 'Іде слідом і вичікує. Завиє, і тоді кожен його удар кусає двічі. Що менше в нього здоров’я, то лютіший.',
  answer: 'Не давай йому вити: бий, щойно задере голову. Поранить себе, тоді не міняйся ударами, а тримай блок.',
  super: 4200,
  guard: 98,
  punish: 104,
  pause: 78,
  slip: 92,
  evade: { hop: 8, leap: 8 },
  // round and round, never closer than he wants
  rest: (s) => (s.dist < s.reach * 1.5 ? B : s.dist > 3000 ? F : (s.w.tick >> 4) % 4 < 2 ? F : B),
  near: (s) =>
    s.shut
      ? { jab: 12, low: 18, crown: 13, grab: 17, over: 8, hop: 10, sweep: 10 }
      : { jab: 34, low: 17, blow: 14, sweep: 8, lift: 9, rise: 7, hop: 5, grab: 6 },
  mid: (s) => ({ trick: s.f.pack ? 0 : 20, sting: 22, lunge: 16, rush: 12, shot: 12, blow: 8, leap: 6, stalk: s.f.pack ? 14 : 6 }),
  far: (s) => ({ trick: s.f.pack ? 0 : 42, shot: 26, run: 24, stalk: 16, leap: 4 }),
  down: (s) => ({ trick: s.f.pack ? 0 : 46, loom: 26, stalk: 26, bait: 12 }),
  stopped: () => ({ low: 20, jab: 18, hop: 26, grab: 14, shield: 14 }),
};
