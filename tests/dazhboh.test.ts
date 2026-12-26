import { describe, expect, it } from 'vitest';
import { Ai } from '../src/sim/ai';
import { CHARS } from '../src/sim/chars';
import { PLOYS, type Sight } from '../src/sim/ploys';
import { D, GUARD, R, SPECIAL, SURGE, U, type CharId, type World } from '../src/sim/types';
import { createWorld, step } from '../src/sim/world';

/** The shield that sends light back, and the horse that leaves fire behind. */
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

describe('Dazhboh', () => {
  it('sends a shot home from behind his guard, and it hurts the one who has let it go', () => {
    const w = ready('dazhboh', 'zivra', 4200),
      full = w.f.map((f) => f.hp);
    // the guard has been up for long: this is not a parry
    const ev = run(w, [
      [GUARD, 0, 20],
      [GUARD, SPECIAL, 3],
      [GUARD, 0, 160],
    ]);
    expect(count(ev, 'glance')).toBe(1);
    expect(w.f[0].hp).toBe(full[0]);
    expect(w.f[1].hp).toBeLessThan(full[1]);
  });
  it('nobody else does: a guard is only a guard', () => {
    const w = ready('kordrak', 'zivra', 4200),
      full = w.f[1].hp,
      ev = run(w, [
        [GUARD, 0, 20],
        [GUARD, SPECIAL, 3],
        [GUARD, 0, 160],
      ]);
    expect(count(ev, 'glance')).toBe(0);
    expect(count(ev, 'block')).toBeGreaterThan(0);
    expect(w.f[1].hp).toBe(full);
  });
  it('two shields do not throw one ray to and fro for ever', () => {
    const w = ready('dazhboh', 'dazhboh', 3600),
      ev = run(w, [
        [SPECIAL, GUARD, 3],
        [GUARD, GUARD, 900],
      ]);
    expect(count(ev, 'glance')).toBeGreaterThan(0);
    expect(w.shots.length).toBe(0);
  });
  it('gallops through the ring; the floor burns behind him, and then goes out', () => {
    const w = ready('dazhboh', 'kordrak', 3000),
      full = w.f[1].hp;
    w.f[0].x = -4000;
    w.f[1].x = 0;
    w.f[0].meter = 500;
    const ev = run(w, [
      [D | SURGE, 0, 3],
      [0, 0, 110],
    ]);
    expect(count(ev, 'kindle')).toBeGreaterThan(8);
    expect(w.f[0].x).toBeGreaterThan(2000);
    expect(w.f[1].hp).toBeLessThan(full - 100);
    expect(w.shots.some((s) => s.move === 'blaze')).toBe(true);
    run(w, [[0, 0, 200]]);
    expect(w.shots.some((s) => s.move === 'blaze')).toBe(false);
  });
  it('can be jumped over with his fire', () => {
    const w = ready('dazhboh', 'kordrak', 3000),
      full = w.f[1].hp;
    w.f[1].x = 1500;
    w.f[1].y = 3400;
    w.f[1].state = 'air';
    w.f[0].meter = 500;
    let least = 9999;
    for (let i = 0; i < 40; i++) {
      step(w, i < 3 ? D | SURGE : 0, U | R);
      least = Math.min(least, w.f[1].hp);
    }
    expect(least).toBe(full);
  });
  it('the computer does not shoot into the shield', () => {
    const w = ready('zivra', 'dazhboh', 4000),
      sight = (shut: boolean) => ({ w, f: w.f[0], e: w.f[1], shut, roll: () => 0 }) as unknown as Sight;
    expect(PLOYS.shot(sight(true))).toBeFalsy();
    expect(PLOYS.shot(sight(false))).toBeTruthy();
  });
  it('has the thinnest skin of all the grown ones but the squirrel', () => {
    for (const c of Object.values(CHARS)) if (c.id !== 'dazhboh' && c.id !== 'mys') expect(c.hp).toBeGreaterThan(CHARS.dazhboh.hp);
  });
  it('fights the same fight twice', () => {
    const play = () => {
      const w = createWorld('dazhboh', 'veles', { seed: 7 }),
        a = new Ai(0, 2, 3),
        b = new Ai(1, 2, 4);
      for (let k = 0; w.phase !== 'end' && k < 9000; k++) step(w, a.think(w), b.think(w));
      return JSON.stringify(w);
    };
    expect(play()).toBe(play());
  });
});
