import { describe, expect, it } from 'vitest';
import { Ai } from '../src/sim/ai';
import { CHARS } from '../src/sim/chars';
import { D, HEAVY, GUARD, L, R, SPECIAL, SURGE, type CharId, type World } from '../src/sim/types';
import { createWorld, step } from '../src/sim/world';

/** The thread that holds, and the flock that nobody turns back. */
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
const count = (ev: World['events'], type: string) => ev.filter((e) => e.type === type).length,
  away = (w: World) => Math.abs(w.f[1].x - w.f[0].x);
/** The clew has been thrown and has hit. */
function tied(foe: CharId = 'kordrak') {
  const w = ready('mokosha', foe, 3000),
    ev = run(w, [[SPECIAL, 0, 3]]);
  for (let i = 0; i < 90 && !w.f[1].tied; i++) ev.push(...run(w, [[0, 0, 1]]));
  return { w, ev };
}

describe('Mokosha', () => {
  it('leaves a thread on whoever her clew has hit, and it wears off by itself', () => {
    const { w, ev } = tied();
    expect(count(ev, 'tie')).toBe(1);
    expect(w.f[1].tied).toBeGreaterThan(100);
    run(w, [[0, 0, 220]]);
    expect(w.f[1].tied).toBe(0);
  });
  it('a guard keeps the thread off', () => {
    const w = ready('mokosha', 'kordrak', 3000),
      ev = run(w, [
        [0, GUARD, 20],
        [SPECIAL, GUARD, 3],
        [0, GUARD, 110],
      ]);
    expect(count(ev, 'block')).toBeGreaterThan(0);
    expect(count(ev, 'tie')).toBe(0);
    expect(w.f[1].tied).toBe(0);
  });
  it('the tied one does not get far', () => {
    const flee = (thread: boolean) => {
      const { w } = tied();
      run(w, [[0, 0, 30]]);
      if (!thread) w.f[1].tied = 0;
      run(w, [[0, R, 80]]);
      return away(w);
    };
    expect(flee(true)).toBeLessThan(flee(false) - 400);
  });
  it('back + Element hauls the tied one in from afar; nobody else feels it', () => {
    const { w } = tied();
    w.f[1].x = w.f[0].x + 4200;
    run(w, [[0, 0, 24]]);
    const before = away(w);
    run(w, [
      [L | SPECIAL, 0, 3],
      [0, 0, 40],
    ]);
    expect(away(w)).toBeLessThan(before - 1200);
    const free = ready('mokosha', 'kordrak', 4600),
      hp = free.f[1].hp;
    run(free, [
      [L | SPECIAL, 0, 3],
      [0, 0, 40],
    ]);
    expect(free.f[1].hp).toBe(hp);
    expect(away(free)).toBeGreaterThan(4000);
  });
  it('one heavy blow of the tied one tears it', () => {
    const { w } = tied();
    run(w, [[0, 0, 30]]);
    w.f[1].x = w.f[0].x + 1100;
    w.f[1].tied = 150;
    const ev = run(w, [
      [0, HEAVY, 2],
      [0, 0, 40],
    ]);
    expect(count(ev, 'snap')).toBe(1);
    expect(w.f[1].tied).toBe(0);
  });
  const call = (foe: CharId, theirs = 0) => {
    const w = ready('mokosha', foe, 3000);
    w.f[0].meter = 500;
    return { w, full: w.f[1].hp, ev: run(w, [[D | SURGE, theirs, 3], [0, theirs, 240]]) }; // prettier-ignore
  };
  it('calls a whole flock, and it leaves the ring by itself', () => {
    const { w, full, ev } = call('kordrak');
    expect(count(ev, 'ewe')).toBeGreaterThan(4);
    expect(w.f[1].hp).toBeLessThan(full - 100);
    expect(w.shots.length).toBe(0);
  });
  it('the sun shield does not turn sheep round', () => {
    const { ev } = call('dazhboh', GUARD);
    expect(count(ev, 'ewe')).toBeGreaterThan(4);
    expect(count(ev, 'glance')).toBe(0);
  });
  it('is slow to strike at arm’s length, and hard to wear down', () => {
    const all = Object.values(CHARS).filter((c) => c.id !== 'mokosha' && c.id !== 'nadrohryz'),
      mean = (f: (c: (typeof all)[number]) => number) => all.reduce((n, c) => n + f(c), 0) / all.length,
      me = CHARS.mokosha;
    expect(me.moves.light.startup).toBeGreaterThanOrEqual(mean((c) => c.moves.light.startup));
    expect(me.hp).toBeGreaterThan(mean((c) => c.hp));
  });
  it('the same fight goes the same way twice', () => {
    const fight = () => {
      const w = createWorld('mokosha', 'dazhboh', { seed: 5 }),
        a = new Ai(0, 2, 5),
        b = new Ai(1, 2, 9);
      for (let n = 0; n < 2400; n++) step(w, a.think(w), b.think(w));
      return JSON.stringify(w);
    };
    expect(fight()).toBe(fight());
  });
});
