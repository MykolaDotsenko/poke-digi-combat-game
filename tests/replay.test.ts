import { describe, expect, it } from 'vitest';
import { Ai } from '../src/sim/ai';
import { CAST, type CharId } from '../src/sim/types';
import { createWorld, step } from '../src/sim/world';

/**
 * Whole fights between two computers, folded into one number each. A change of the code that is not meant to change
 * the rules must leave them alone. After a wanted change of the rules: npx vitest run -u
 */
const fold = (h: number, s: string) => {
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h;
};
function replay(a: CharId, b: CharId, seed: number) {
  const w = createWorld(a, b, { seed }),
    minds = [new Ai(0, 2, seed), new Ai(1, 2, seed + 1)];
  let h = 2166136261,
    n = 0;
  for (; n < 12000 && !(w.phase === 'end' && w.phaseT > 120); n++) {
    step(w, minds[0].think(w), minds[1].think(w));
    if (n % 6 === 0) h = fold(h, JSON.stringify(w));
  }
  return `${n} ticks, ${w.f.map((f) => f.rounds).join(':')}, ${(h >>> 0).toString(36)}`;
}
describe('Recorded fights', () => {
  it('go exactly the way they went before', () => {
    const all = CAST.flatMap((a, i) => CAST.map((b, j) => [`${a} - ${b}`, replay(a, b, 100 + i * 10 + j)]));
    expect(Object.fromEntries(all)).toMatchSnapshot();
  }, 60000);
});
