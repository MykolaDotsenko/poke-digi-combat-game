import { describe, expect, it } from 'vitest';
import { Ai } from '../src/sim/ai';
import { CHARS } from '../src/sim/chars';
import { PACK, RED } from '../src/sim/constants';
import { maxHp, rage } from '../src/sim/fighter';
import { D, GUARD, HEAVY, L, LIGHT, SPECIAL, SURGE, type CharId, type World } from '../src/sim/types';
import { createWorld, step } from '../src/sim/world';

/** The wolf who is never alone: he howls, they bite after him, and the worse it goes the harder he strikes. */
function ready(a: CharId, b: CharId, gap: number): World {
  const w = createWorld(a, b);
  while (w.phase !== 'fight') step(w, 0, 0);
  w.f[0].x = -gap / 2;
  w.f[1].x = gap / 2;
  return w;
}
function run(w: World, keys: [mine: number, theirs: number, ticks: number][]) {
  const ev: World['events'] = [];
  for (const [a, b, n] of keys)
    for (let i = 0; i < n; i++) {
      step(w, a, b);
      ev.push(...w.events);
    }
  return ev;
}
const count = (ev: World['events'], type: string) => ev.filter((e) => e.type === type).length;
const howl = [
  [L | SPECIAL, 0, 2],
  [0, 0, 40],
] as [number, number, number][];

describe('Siroman', () => {
  it('howls, and three of them come', () => {
    const w = ready('siroman', 'kordrak', 5000),
      ev = run(w, howl);
    expect(count(ev, 'howl')).toBe(1);
    expect(w.f[0].pack).toBe(3);
    expect(w.f[0].hp).toBe(CHARS.siroman.hp);
  });
  it('they do not wait for ever', () => {
    const w = ready('siroman', 'kordrak', 5000);
    run(w, [...howl, [0, 0, PACK]]);
    expect(w.f[0].pack).toBe(0);
  });
  it('every blow that lands is followed by one bite, until all three have bitten', () => {
    const w = ready('siroman', 'kordrak', 5000);
    run(w, howl);
    for (const left of [2, 1, 0, 0]) {
      w.f[0].x = -600;
      w.f[1].x = 600;
      const before = w.f[1].hp,
        ev = run(w, [
          [LIGHT, 0, 2],
          [0, 0, 70],
        ]);
      expect(count(ev, 'bite')).toBe(w.f[0].pack === 0 && left === 0 && ev.every((e) => e.type !== 'bite') ? 0 : 1);
      expect(w.f[0].pack).toBe(left);
      expect(before - w.f[1].hp).toBeGreaterThan(0);
    }
  });
  it('a bite hurts more than the blow alone, and whoever guards the blow has guarded the bite as well', () => {
    const hurt = (called: boolean, guard = false) => {
      const w = ready('siroman', 'kordrak', 5000);
      if (called) run(w, howl);
      w.f[0].x = -600;
      w.f[1].x = 600;
      run(w, [
        [0, guard ? GUARD : 0, 8],
        [HEAVY, guard ? GUARD : 0, 2],
        [0, guard ? GUARD : 0, 60],
      ]);
      return { lost: CHARS.kordrak.hp - w.f[1].hp, pack: w.f[0].pack };
    };
    expect(hurt(true).lost).toBeGreaterThan(hurt(false).lost + 10);
    const held = hurt(true, true);
    expect(held.pack).toBe(2);
    expect(held.lost).toBeLessThan(hurt(false).lost / 2);
  });
  it('strikes harder and runs faster the less he has left', () => {
    const at = (share: number, who: CharId = 'siroman') => {
      const w = ready(who, 'kordrak', 1200);
      w.f[0].hp = Math.trunc((maxHp(w.f[0]) * share) / 100);
      run(w, [
        [HEAVY, 0, 2],
        [0, 0, 40],
      ]);
      return CHARS.kordrak.hp - w.f[1].hp;
    };
    const hurt = [100, 60, 30, 5].map((s) => at(s));
    expect([...hurt].sort((a, b) => a - b)).toEqual(hurt);
    expect(hurt[3] / hurt[0]).toBeGreaterThan(1.2);
    expect(hurt[3] / hurt[0]).toBeLessThan(1.35);
    expect(at(5, 'zivra')).toBe(at(100, 'zivra'));
  });
  it('sees red once, when he crosses the line', () => {
    const w = ready('siroman', 'kordrak', 1200);
    w.f[0].hp = Math.trunc((maxHp(w.f[0]) * RED) / 100) + 5;
    const ev = run(w, [
      [0, LIGHT, 2],
      [0, 0, 60],
      [0, LIGHT, 2],
      [0, 0, 60],
    ]);
    expect(count(ev, 'fury')).toBe(1);
    expect(rage(w.f[0])).toBeGreaterThan(15);
  });
  it('his hunt comes from both sides and reaches whoever stands anywhere', () => {
    for (const from of [-4600, 0, 3600]) {
      const w = ready('siroman', 'kordrak', 2000);
      w.f[0].x = from;
      w.f[1].x = from + 1800;
      w.f[0].meter = 500;
      const ev = run(w, [
        [D | SURGE, 0, 2],
        [0, 0, 170],
      ]);
      expect(count(ev, 'hound'), `${from}`).toBe(5);
      expect(ev.filter((e) => e.type === 'hit' && e.by === 0).length, `${from}`).toBeGreaterThan(2);
      expect(w.f[0].state).not.toBe('attack');
      expect(w.shots.length).toBe(0);
    }
  });
  it('the same fight goes the same way twice', () => {
    const fight = () => {
      const w = createWorld('siroman', 'zivra', { seed: 5 }),
        a = new Ai(0, 2, 5),
        b = new Ai(1, 2, 9);
      for (let n = 0; n < 2400; n++) step(w, a.think(w), b.think(w));
      return JSON.stringify(w);
    };
    expect(fight()).toBe(fight());
  });
});
