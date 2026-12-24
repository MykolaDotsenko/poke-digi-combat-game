import { B, F } from '../../sim/ploys';
import type { Temper } from '../../sim/temper';

/** The storm lynx: never stands, stings twice and is gone, comes from behind. */
export const lynx: Temper = {
  way: 'Кружляє й жалить: влітає ривком, б’є двічі й відскакує. Любить перестрибнути й ударити в спину.',
  answer: 'Не женися за нею. Тримай блок, а щойно відскочить, бий далеким ударом.',
  super: 2300,
  guard: 98,
  punish: 100,
  pause: 70,
  slip: 88,
  evade: { hop: 6, leap: 10 },
  // a cat before the jump: to and fro, to and fro
  rest: (s) => (s.dist < s.reach ? B : s.dist > 3200 ? F : (s.w.tick >> 3) % 5 < 3 ? F : B),
  near: (s) =>
    s.shut
      ? { jab: 12, low: 14, over: 20, crown: 6, grab: 12, hop: 14, sweep: 8 }
      : { jab: 30, low: 20, blow: 7, sweep: 9, lift: 9, over: 6, hop: 9, rise: 8, grab: 3 },
  mid: (s) =>
    s.snare
      ? { rush: 30, trick: 25, shot: 30, leap: 15 }
      : { sting: 38, lunge: 13, bait: 6, rush: 6, trick: 6, leap: 7, shot: 24, stalk: 6 },
  far: () => ({ run: 28, sting: 24, shot: 32, leap: 8, stalk: 8 }),
  down: () => ({ over: 26, bait: 20, stalk: 24, hop: 14, shot: 10 }),
  stopped: (s) => ({ hop: 44, over: s.cornered ? 40 : 20, low: 14, jab: 14, grab: 4 }),
};
