import { F } from '../../sim/ploys';
import { GUARD } from '../../sim/types';
import type { Temper } from '../../sim/temper';

/** The bear: in no hurry at all. He comes, he hugs; and whoever hits him first is asked to wait until he has slept on it. */
export const bear: Temper = {
  way: 'Іде поволі й просто крізь удари. Коли на нього насідають, лягає спати, а прокидається з усім, що назбирав.',
  answer: 'Не бий сплячого. Схопи його або відійди й дочекайся, доки він позіхне: тоді він відкритий.',
  super: 3600,
  guard: 88,
  punish: 92,
  pause: 62,
  slip: 96,
  evade: { brave: 10 },
  rest: (s) => (s.dist > s.reach * 1.7 ? (s.w.tick & 48 ? F : GUARD) : s.w.tick & 40 ? GUARD : F),
  near: (s) =>
    s.shut || s.pinned
      ? { grab: 34, low: 13, crown: 16, jab: 12, sweep: 10, blow: 10 }
      : { jab: 20, blow: 18, grab: 19, low: 11, sweep: 9, lift: 9, rise: 6, den: 6 },
  mid: (s) => ({ stalk: 34, lunge: 13, rush: 13, den: 7, seize: s.shut ? 24 : 10, blow: 10, shot: 9 }),
  far: () => ({ shot: 40, stalk: 46, run: 10, lunge: 6 }),
  down: () => ({ loom: 46, stalk: 30, shot: 22 }),
  stopped: () => ({ den: 24, grab: 26, jab: 18, low: 16, shield: 14 }),
};
