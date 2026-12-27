import { describe, expect, it } from 'vitest';
import { CHARS } from '../src/sim/chars';
import { CAST, GUARD, HEAVY, L, LIGHT, R, SPECIAL, type CharId, type World } from '../src/sim/types';
import { createWorld, step } from '../src/sim/world';

/** The bear: he falls asleep in the middle of a fight, and whoever wakes him gets all of it back. */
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
/** He lies down, and somebody strikes him in the meantime. */
const nap = (theirs: number): [number, number, number][] => [
  [L | SPECIAL, 0, 2],
  [0, 0, 8],
  [0, theirs, 2],
  [0, 0, 20],
];

describe('Medobir', () => {
  it('has nearly the most to lose of all, and is in no hurry', () => {
    const tougher = CAST.filter((c) => CHARS[c].hp > CHARS.medobir.hp);
    expect(tougher.length).toBeLessThanOrEqual(3);
    const slower = CAST.filter((c) => CHARS[c].walk < CHARS.medobir.walk);
    expect(slower.length).toBeLessThanOrEqual(3);
  });
  it('in his den he feels less than half of a blow, and stays where he is', () => {
    const hurt = (asleep: boolean) => {
      const w = ready('medobir', 'kordrak', 1300),
        hp = w.f[0].hp,
        ev = run(w, asleep ? nap(HEAVY) : nap(HEAVY).map(([, b, n]) => [0, b, n]));
      expect(count(ev, 'doze')).toBe(asleep ? 1 : 0);
      return hp - w.f[0].hp;
    };
    expect(hurt(false)).toBeGreaterThan(0);
    expect(hurt(true)).toBeGreaterThan(0);
    expect(hurt(true)).toBeLessThan(hurt(false) * 0.5);
  });
  it('gives back what he has slept through, and only once', () => {
    const wake = (knocked: boolean) => {
      const w = ready('medobir', 'kordrak', 1300);
      run(w, nap(knocked ? HEAVY : 0));
      const { lair } = w.f[0],
        hp = w.f[1].hp;
      expect(lair > 0).toBe(knocked);
      const ev = run(w, [
        [HEAVY, 0, 2],
        [0, 0, 40],
      ]);
      expect(count(ev, 'rouse')).toBe(1);
      expect(w.f[0].lair).toBe(0);
      return hp - w.f[1].hp;
    };
    const plain = wake(false);
    expect(plain).toBeGreaterThan(0);
    expect(wake(true)).toBeGreaterThan(plain + 40);
  });
  it('wakes by himself when he has slept through enough', () => {
    const w = ready('medobir', 'kordrak', 1300);
    run(w, [
      [L | SPECIAL, 0, 2],
      [0, 0, 9],
    ]);
    w.f[0].lair = 260;
    expect(count(run(w, [[0, 0, 3]]), 'rouse')).toBe(1);
    expect(w.f[0].move).toBe('wake');
  });
  it('a throw does not ask whether he is asleep', () => {
    const w = ready('medobir', 'kordrak', 900),
      hp = w.f[0].hp;
    const ev = run(w, [
      [L | SPECIAL, 0, 2],
      [0, 0, 8],
      [0, GUARD | LIGHT, 2],
      [0, 0, 90],
    ]);
    expect(count(ev, 'doze')).toBe(0);
    expect(hp - w.f[0].hp).toBeGreaterThan(60);
  });
  it('sends three bees that arrive one after another', () => {
    const w = ready('medobir', 'kordrak', 3600);
    const ev = run(w, [
      [SPECIAL, 0, 2],
      [0, 0, 110],
    ]);
    expect(count(ev, 'hit')).toBe(3);
  });
  it('gallops on all fours farther than any of the big ones can reach', () => {
    const w = ready('medobir', 'kordrak', 6000),
      x = w.f[0].x;
    run(w, [
      [R, 0, 2],
      [0, 0, 2],
      [R, 0, 4],
      [R | HEAVY, 0, 2],
      [0, 0, 40],
    ]);
    expect(w.f[0].x - x).toBeGreaterThan(900);
  });
});
