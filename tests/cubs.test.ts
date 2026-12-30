import { describe, expect, it } from 'vitest';
import { HEROES } from '../src/quest';
import { SCRIPTS, script } from '../src/tale/quest/book';
import { CUBS, small, type Small } from '../src/tale/quest/cubs';
import { TURNS } from '../src/tale/quest/growth';
import { DEX } from '../src/story';

const lines = (c: Small) => [c.here, ...c.open, c.choir, c.sign, c.first, c.gust, c.wires, c.mound];

describe('the first mission in the mouth of the little one', () => {
  it.each(HEROES.map((h) => [h]))('%s has words of his own for everything he meets before he grows', (hero) => {
    const big = script(0, hero),
      s = small(big, hero),
      { growth, triggers } = big.level;
    if (!growth || !('x' in growth)) throw new Error('nobody grows here');
    const grown = new Set([...Object.values(big.talks), big.peace, big.spring].flat().map(([, t]) => t));
    for (const a of Object.values(big.asides)) if (a.who === 'me') grown.add(a.text);
    grown.add(big.signs['']);
    for (const t of triggers) {
      if (t.x >= growth.x) {
        // from here on he is big, and nothing may have changed
        if (t.talk) expect(s.talks[t.talk], t.id).toBe(big.talks[t.talk]);
        if (t.aside) expect(s.asides[t.aside], t.id).toBe(big.asides[t.aside]);
        continue;
      }
      const said = [...(t.talk ? s.talks[t.talk] : []), ...(t.aside ? [[s.asides[t.aside].who, s.asides[t.aside].text]] : [])];
      expect(said.length, t.id).toBeGreaterThan(0);
      for (const [who, text] of said) if (who === 'me') expect(grown.has(text!), text).toBe(false);
    }
    expect(s.signs['']).not.toBe(big.signs['']);
    // the teller calls him by the name he has now, and still tells what has happened
    expect(CUBS[hero].here).toContain(DEX[hero].stages[0].name);
    expect(s.talks.open.slice(0, 3)).toEqual(SCRIPTS[0].talks.open.slice(0, 3));
    expect(s.talks.open.filter(([who]) => who === 'me')).toHaveLength(3);
  });
  it('gives nobody the words of another, and none too long to be read on the way', () => {
    const all = HEROES.flatMap((h) => lines(CUBS[h]));
    expect(new Set(all).size).toBe(all.length);
    const vows = new Set(HEROES.flatMap((h) => TURNS[h].flatMap((t) => [t.cry, t.vow])));
    for (const t of all) {
      expect(vows.has(t), t).toBe(false);
      expect(t.length, t).toBeLessThanOrEqual(110);
      expect(t, t).toMatch(/[.!?]$/);
      expect(t, t).not.toMatch(/[[\]{}'"]/);
    }
    for (const h of HEROES)
      for (const k of ['sign', 'first', 'gust', 'wires', 'mound'] as const) expect(CUBS[h][k].length, CUBS[h][k]).toBeLessThanOrEqual(72);
  });
});
