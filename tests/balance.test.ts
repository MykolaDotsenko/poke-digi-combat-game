import { describe, expect, it } from 'vitest';
import { Ai } from '../src/sim/ai';
import { CAST, type CharId } from '../src/sim/types';
import { createWorld, step } from '../src/sim/world';
import { once } from './once';

describe('balance', () => {
  const N = 30,
    /** how many fights the beast on the left takes from each of the others */
    taken = once((a: CharId) =>
      CAST.map((b) => {
        let won = 0;
        for (let s = 1; a !== b && s <= N; s++) {
          const w = createWorld(a, b, { seed: s * 13 }),
            x = new Ai(0, 2, s * 31 + 1),
            y = new Ai(1, 2, s * 77 + 5);
          for (let k = 0; w.phase !== 'end' && k < 30000; k++) step(w, x.think(w), y.think(w));
          if (w.f[0].rounds > w.f[1].rounds) won++;
        }
        return won;
      }),
    );
  it.each(CAST)('%s wins and loses', (a) => {
    const won = taken(a).reduce((x, y) => x + y);
    expect(won).toBeGreaterThan(0);
    expect(won).toBeLessThan(N * (CAST.length - 1));
  });
  it('nobody is a match for nobody, and nobody beats everybody', () => {
    const won = Object.fromEntries(CAST.map((c) => [c, 0]));
    for (const a of CAST)
      taken(a).forEach((n, i) => {
        if (CAST[i] === a) return;
        won[a] += n;
        won[CAST[i]] += N - n;
      });
    for (const c of CAST) {
      const share = won[c] / (N * (CAST.length - 1) * 2);
      expect(share, c).toBeGreaterThan(0.38);
      expect(share, c).toBeLessThan(0.62);
    }
  });
});
