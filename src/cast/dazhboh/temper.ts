import { F } from '../../sim/ploys';
import { GUARD } from '../../sim/types';
import type { Temper } from '../../sim/temper';

/** The giver of sunlight: keeps everybody at the end of his spear, and is hurt by nothing that flies. */
const temper: Partial<Temper> = {
  way: 'Тримає на відстані списа, коле й відступає. Постріли ловить щитом і повертає.',
  answer: 'Не стріляй у щит. Увійди впритул, хапай і бий: здоров’я в нього найменше з богів. Вогонь за конем перестрибуй.',
  super: 4200,
  guard: 110,
  punish: 115,
  pause: 68,
  slip: 96,
  evade: { hop: 22, leap: 5, brave: 6 },
  rest: (s) => (s.dist < s.reach * 0.7 ? s.back : s.dist > 2600 ? (s.w.tick & 16 ? F : GUARD) : 0),
  near: (s) =>
    s.shut || s.pinned
      ? { grab: 22, jab: 22, low: 18, sweep: 12, crown: 10, trick: 12, lift: 6 }
      : { jab: 26, low: 14, blow: 14, sweep: 10, lift: 9, trick: 15, hop: 10, grab: 10 },
  mid: (s) => ({
    blow: 32,
    lunge: 12,
    rush: 12,
    trick: 10,
    retreat: 6,
    still: 10,
    sting: 16,
    rise: s.dist < 2100 ? 4 : 0,
    seize: s.shut ? 14 : 5,
  }),
  far: () => ({ shot: 44, stalk: 14, run: 10, lunge: 16, still: 14 }),
  down: () => ({ shot: 22, stalk: 26, loom: 26, still: 26 }),
};
export default temper;
