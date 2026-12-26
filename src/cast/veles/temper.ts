import { F } from '../../sim/ploys';
import { GUARD } from '../../sim/types';
import type { Temper } from '../../sim/temper';

/** The lord of the forest: never hurries, sends the ground ahead, and collects a toll from everybody who comes near. */
const temper: Partial<Temper> = {
  way: 'Не поспішає: шле по землі коріння, чекає, доки підійдеш, і кожним важким ударом краде твою шкалу.',
  answer: 'Не стій на місці, коли він здіймає долоню: коріння росте там, де ти був. Земляний горбок перестрибни й бий згори.',
  super: 3000,
  guard: 125,
  punish: 125,
  pause: 74,
  slip: 88,
  evade: { hop: 4, leap: 16, brave: 18 },
  rest: (s) => (s.dist > s.reach * 1.1 ? (s.w.tick & 32 ? F : 0) : s.w.tick & 48 ? GUARD : 0),
  near: (s) =>
    s.shut || s.pinned
      ? { grab: 25, jab: 18, low: 16, sweep: 13, crown: 12, blow: 11, lift: 5 }
      : { jab: 25, low: 15, blow: 17, sweep: 13, lift: 9, grab: 15, hop: 6 },
  mid: (s) => ({ blow: 25, lunge: 13, rush: 13, trick: 15, stalk: 15, still: 9, rise: s.dist < 2400 ? 5 : 0, seize: s.shut ? 16 : 4 }),
  far: () => ({ trick: 22, shot: 24, stalk: 40, still: 14 }),
  down: () => ({ trick: 42, loom: 28, stalk: 16, still: 10 }),
};
export default temper;
