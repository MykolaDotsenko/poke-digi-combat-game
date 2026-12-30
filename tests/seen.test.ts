import { describe, expect, it } from 'vitest';
import { HEROES, rival } from '../src/quest';
import { script } from '../src/tale/quest/book';
import { SEEN, greet } from '../src/tale/quest/seen';
import { ruling, turns } from '../src/telling';

describe('the others see that he has grown', () => {
  it('everybody is met with words that are said to nobody else', () => {
    const all = HEROES.flatMap((h) => [...SEEN[h].hail, SEEN[h].serpent, SEEN[h].cloak]);
    expect(new Set(all).size).toBe(all.length);
    for (const t of all) {
      expect(t, t).toMatch(/^[^[\]{}'"]+[.!?]$/);
      expect(t.length, t).toBeLessThanOrEqual(100);
    }
  });
  it.each(HEROES.map((h) => [h]))('%s is hailed by the one who bars the way, and then it goes on as it was', (hero) => {
    const s = script(0, hero),
      foe = rival(s.level, hero) as (typeof HEROES)[number],
      words = greet(hero, foe, s.talks.lynx);
    expect(words.map(([w]) => w).slice(0, 3)).toEqual([foe, 'me', foe]);
    expect(words.slice(2)).toEqual(s.talks.lynx);
    // at least two heads have something to say about him, and nobody has to listen for long
    expect(new Set(turns(SEEN[hero].serpent, 0).map((t) => t.head)).size).toBeGreaterThan(1);
    expect(ruling('serpent', SEEN[hero].serpent).p.dur).toBeLessThan(8.5);
    expect(ruling('cloak', SEEN[hero].cloak).p.dur).toBeLessThan(7);
  });
});
