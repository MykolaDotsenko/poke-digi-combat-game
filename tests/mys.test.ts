import { describe, expect, it } from 'vitest';
import { Ai } from '../src/sim/ai';
import { CHARS } from '../src/sim/chars';
import { STAGE } from '../src/sim/constants';
import { CAST, D, GUARD, HEAVY, L, LIGHT, R, SPECIAL, SURGE, U, type CharId, type World } from '../src/sim/types';
import { createWorld, step } from '../src/sim/world';

/** The squirrel with the sabres: resin on her claws, the edge of the ring for a trunk, and very little health. */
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
const cone: [number, number, number][] = [
  [SPECIAL, 0, 2],
  [0, 0, 50],
];

describe('Mys', () => {
  it('is the quickest on her feet and has the least to lose of all the grown ones', () => {
    for (const c of CAST.filter((c) => c !== 'mys')) {
      expect(CHARS.mys.walk, c).toBeGreaterThanOrEqual(CHARS[c].walk);
      expect(CHARS.mys.hp, c).toBeLessThanOrEqual(CHARS[c].hp);
    }
  });
  it('a cone sticks, and whoever is sticky walks a shorter way', () => {
    const way = (sticky: boolean) => {
      const w = ready('mys', 'kordrak', 3000);
      const ev = run(w, sticky ? cone : [[0, 0, 52]]);
      expect(count(ev, 'gum')).toBe(sticky ? 1 : 0);
      run(w, [[0, 0, 30]]);
      const x = w.f[1].x;
      run(w, [[0, R, 30]]);
      return w.f[1].x - x;
    };
    expect(way(true)).toBeGreaterThan(0);
    expect(way(true)).toBeLessThan(way(false) * 0.85);
  });
  it('the resin dries by itself', () => {
    const w = ready('mys', 'kordrak', 3000);
    run(w, cone);
    expect(w.f[1].gum).toBeGreaterThan(0);
    expect(count(run(w, [[0, 0, 320]]), 'dry')).toBe(1);
    expect(w.f[1].gum).toBe(0);
  });
  it('a heavy blow cracks it like amber, once, and hurts more for it', () => {
    const hurt = (sticky: boolean) => {
      const w = ready('mys', 'kordrak', 3000);
      if (sticky) run(w, cone);
      w.f[0].x = -600;
      w.f[1].x = 600;
      const before = w.f[1].hp,
        ev = run(w, [
          [HEAVY, 0, 2],
          [0, 0, 60],
        ]);
      expect(count(ev, 'crack')).toBe(sticky ? 1 : 0);
      expect(w.f[1].gum).toBe(0);
      return before - w.f[1].hp;
    };
    expect(hurt(true) / hurt(false)).toBeGreaterThan(1.15);
    expect(hurt(true) / hurt(false)).toBeLessThan(1.4);
  });
  it('whoever guards gets half of the resin', () => {
    const gum = (guard: boolean) => {
      const w = ready('mys', 'kordrak', 3000),
        g = guard ? GUARD : 0;
      let most = 0;
      for (let n = 0; n < 60; n++) {
        step(w, n < 2 ? SPECIAL : 0, g);
        most = Math.max(most, w.f[1].gum);
      }
      return most;
    };
    expect(gum(true)).toBeGreaterThan(0);
    expect(gum(true)).toBeLessThanOrEqual(gum(false) / 2 + 1);
  });
  it('kicks off the edge of the ring and comes back; nobody else can', () => {
    const flight = (who: CharId) => {
      const w = ready(who, 'kordrak', 1200);
      w.f[0].x = -STAGE + 200;
      w.f[1].x = 0;
      const ev = run(w, [
        [U | L, 0, 14],
        [0, 0, 2],
        [U | R, 0, 3],
        [R, 0, 14],
      ]);
      return { kicks: count(ev, 'kick'), x: w.f[0].x };
    };
    expect(flight('mys').kicks).toBe(1);
    expect(flight('mys').x).toBeGreaterThan(-STAGE + 900);
    expect(flight('zivra').kicks).toBe(0);
  });
  it('glides as long as the jump is held', () => {
    const air = (held: boolean) => {
      const w = ready('mys', 'kordrak', 6000);
      let n = 0;
      run(w, [[U, 0, 12]]);
      while (w.f[0].y > 0 && n < 400) {
        step(w, held ? U : 0, 0);
        n++;
      }
      return n;
    };
    expect(air(true)).toBeGreaterThan(air(false) + 15);
  });
  it('her run goes through him and comes back, and leaves her on her feet', () => {
    for (const from of [-4000, 0, 3000]) {
      const w = ready('mys', 'kordrak', 1800);
      w.f[0].x = from;
      w.f[1].x = from + 1500;
      w.f[0].meter = 500;
      const ev = run(w, [
        [D | SURGE, 0, 2],
        [0, 0, 170],
      ]);
      expect(ev.filter((e) => e.type === 'hit' && e.by === 0).length, `${from}`).toBeGreaterThan(2);
      expect(w.f[0].state, `${from}`).not.toBe('attack');
      expect(Math.abs(w.f[0].x)).toBeLessThanOrEqual(STAGE);
    }
  });
  it('the same fight goes the same way twice', () => {
    const fight = () => {
      const w = createWorld('mys', 'mys', { seed: 5 }),
        a = new Ai(0, 2, 5),
        b = new Ai(1, 2, 9);
      for (let n = 0; n < 2400; n++) step(w, a.think(w), b.think(w));
      return JSON.stringify(w);
    };
    expect(fight()).toBe(fight());
  });
  it('a light blow reaches somebody small', () => {
    const w = createWorld('mys', 'zivra', { young: [false, true] } as never);
    while (w.phase !== 'fight') step(w, 0, 0);
    w.f[0].x = -550;
    w.f[1].x = 550;
    const hp = w.f[1].hp;
    run(w, [
      [LIGHT, 0, 2],
      [0, 0, 20],
    ]);
    expect(w.f[1].hp).toBeLessThan(hp);
  });
});
