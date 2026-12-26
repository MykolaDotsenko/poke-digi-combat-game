import { F } from '../../sim/ploys';
import { GUARD } from '../../sim/types';
import type { Temper } from '../../sim/temper';

/** The god of thunder: one heavy blow, and then the sky repeats it. He loves to be looked at while he lifts the axe. */
export const god: Temper = {
  way: 'Б’є рідко й страшно: довгий замах, а за мить туди ж падає грім. Кличе хмари, які самі йдуть на тебе.',
  answer: 'Замах видно здалека — перебий його швидким ударом. Після влучання відступи: грім б’є туди, де ти стояв.',
  super: 5200,
  guard: 100,
  punish: 110,
  pause: 62,
  slip: 92,
  evade: { hop: 8, brave: 6 },
  rest: (s) => (s.dist > s.reach * 0.95 ? (s.w.tick & 48 ? F : 0) : s.w.tick & 32 ? 0 : GUARD),
  near: (s) =>
    s.shut || s.pinned
      ? { grab: 21, jab: 20, low: 16, sweep: 13, crown: 13, blow: 9, lift: 6 }
      : { jab: 26, low: 14, blow: 15, sweep: 11, lift: 10, grab: 12, hop: 8 },
  mid: (s) => ({ blow: 22, lunge: 15, rush: 12, trick: 13, stalk: 18, still: 8, rise: s.dist < 2500 ? 6 : 0, seize: s.shut ? 14 : 2 }),
  far: () => ({ trick: 26, shot: 32, stalk: 32, still: 6 }),
  down: () => ({ trick: 40, loom: 28, stalk: 18, still: 8 }),
  stopped: () => ({ jab: 26, shield: 22, low: 16, hop: 14, grab: 16 }),
};
