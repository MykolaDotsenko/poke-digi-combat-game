import { F } from '../../sim/ploys';
import { GUARD } from '../../sim/types';
import type { Temper } from '../../sim/temper';

/** He who works: lets the opponent hammer on his guard until his own hammer is ready, and then uses it once. */
const temper: Partial<Temper> = {
  way: 'Стоїть у блоці, поки молот розпечеться, і віддає весь жар одним важким ударом.',
  answer: 'Не лупцюй у блок: ти гартуєш його молот. Хапай, підсікай або чекай: за кілька секунд жар спадає.',
  super: 5000,
  guard: 138,
  punish: 118,
  pause: 94,
  slip: 88,
  evade: { hop: 8, brave: 14 },
  rest: (s) => (s.dist > 2700 ? (s.w.tick & 24 ? F : GUARD) : s.w.tick & 40 ? GUARD : 0),
  near: (s) =>
    s.f.heat >= 2
      ? { blow: 26, crown: 14, lift: 14, jab: 14, sweep: 12, grab: 12, low: 10 }
      : { jab: 28, low: 18, grab: 18, sweep: 12, shield: 10, blow: 8, hop: 8 },
  mid: (s) => ({
    still: 16,
    stalk: 16,
    trick: s.f.heat < 2 ? 14 : 2,
    shield: s.f.heat < 2 ? 10 : 0,
    blow: s.f.heat ? 26 : 12,
    lunge: s.f.heat ? 8 : 2,
    rush: 6,
    sting: 8,
    seize: s.shut ? 16 : 6,
  }),
  // Far away there is time for the anvil.
  far: (s) => ({ trick: s.f.heat < 3 && s.dist > 3000 ? 26 : 0, shot: 26, stalk: 34, rush: 12, lunge: 10, run: 8 }),
  down: (s) => ({ trick: s.f.heat < 3 ? 34 : 0, loom: 34, stalk: 24, still: 12 }),
};
export default temper;
