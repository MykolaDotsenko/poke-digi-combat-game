import { B, F } from '../../sim/ploys';
import type { Temper } from '../../sim/temper';

/** The black squirrel: never where one has just looked. Sticks something to the opponent first, and only then comes near. */
export const squirrel: Temper = {
  way: 'Швидша за всіх: ліпить живицю здалека, вкусить двічі й відскочить. Загнана в кут, зіскакує з краю тобі на голову.',
  answer: 'Вона легка: одна твоя серія варта двох її. Блокуй шишки, лови її в повітрі ударом угору й не бий навздогін.',
  super: 3600,
  guard: 100,
  punish: 104,
  pause: 50,
  slip: 96,
  evade: { hop: 18, leap: 16 },
  // a step in, a step out, and a look to both sides
  rest: (s) => (s.dist < s.reach * 1.35 ? B : s.dist > 3000 ? F : (s.w.tick >> 3) % 5 < 2 ? F : (s.w.tick >> 3) % 5 === 2 ? 0 : B),
  near: (s) =>
    s.cornered
      ? { spring: 40, over: 18, jab: 16, trick: 12, low: 10, grab: 6 }
      : s.shut
        ? { low: 20, crown: 9, grab: 15, over: 20, hop: 18, jab: 10, trick: 8 }
        : s.e.gum
          ? { blow: 26, lift: 12, jab: 22, sweep: 12, low: 10, over: 8 }
          : { jab: 30, low: 16, trick: 14, lift: 8, over: 12, hop: 14, sweep: 6 },
  mid: (s) =>
    s.e.gum
      ? { sting: 26, lunge: 18, rush: 16, blow: 12, leap: 12, over: 6 }
      : { shot: 24, sting: 22, trick: 8, lunge: 10, rush: 9, leap: 12, retreat: 6 },
  far: (s) => (s.e.gum ? { run: 34, rush: 14, leap: 14, stalk: 10, shot: 16 } : { shot: 46, run: 18, stalk: 8, leap: 6 }),
  down: () => ({ shot: 24, hop: 14, loom: 14, bait: 18, stalk: 20 }),
  stopped: () => ({ hop: 34, low: 16, over: 16, grab: 10, shield: 8, jab: 8 }),
};
