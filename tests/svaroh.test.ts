import { describe, expect, it } from 'vitest';
import { Ai } from '../src/sim/ai';
import { CHARS } from '../src/sim/chars';
import { COOL, HOT, STAGE } from '../src/sim/constants';
import { isBoss, D, GUARD, HEAVY, L, LIGHT, SPECIAL, SURGE, type CharId, type World } from '../src/sim/types';
import { createWorld, step } from '../src/sim/world';

/** The hammer that every blow on his guard makes hotter, and the falcon that comes back. */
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
  hits = (ev: World['events'], by: 0 | 1 = 0) => ev.flatMap((e) => (e.type === 'hit' && e.by === by ? [e] : []));
/** His guard has been hit `n` times. */
function hammered(n: number, me: CharId = 'svaroh') {
  const w = ready(me, 'kordrak', 1250),
    ev = run(w, [[GUARD, 0, 20]]);
  for (let i = 0; i < n; i++) {
    w.f[0].x = -625;
    w.f[1].x = 625;
    ev.push(
      ...run(w, [
        [GUARD, LIGHT, 2],
        [GUARD, 0, 58],
      ]),
    );
  }
  return { w, ev };
}
const strike = (heat: number, guard = false) => {
  const w = ready('svaroh', 'kordrak', 1300);
  w.f[0].heat = heat;
  w.f[0].heatT = heat ? COOL : 0;
  const ev = run(w, [
    [0, guard ? GUARD : 0, 8],
    [HEAVY, guard ? GUARD : 0, 2],
    [0, guard ? GUARD : 0, 40],
  ]);
  return { w, ev };
};

describe('Svaroh', () => {
  it('is heated by every blow on his guard, three times and no more', () => {
    for (const n of [1, 2, 3, 5]) {
      const { w, ev } = hammered(n);
      expect(count(ev, 'block') + count(ev, 'parry')).toBe(n);
      expect(w.f[0].heat, `${n}`).toBe(Math.min(HOT, n));
    }
    expect(hammered(3, 'perun').w.f[0].heat).toBe(0);
  });
  it('cools down by himself', () => {
    const { w } = hammered(2);
    w.f[1].x = 4000;
    run(w, [[0, 0, COOL + 2]]);
    expect(w.f[0].heat).toBe(0);
  });
  it('gives all of it back with one heavy blow, and is cold afterwards', () => {
    const hurt = [0, 1, 2, 3].map((h) => {
      const { w, ev } = strike(h);
      expect(count(ev, 'vent')).toBe(h ? 1 : 0);
      expect(w.f[0].heat).toBe(0);
      return CHARS.kordrak.hp - w.f[1].hp;
    });
    expect([...hurt].sort((a, b) => a - b)).toEqual(hurt);
    expect(hurt[3] / hurt[0]).toBeGreaterThan(1.35);
    expect(hurt[3] / hurt[0]).toBeLessThan(1.6);
  });
  it('throws up whoever meets a white-hot hammer', () => {
    expect(strike(2).ev.length).toBeGreaterThan(0);
    const high = (h: number) => {
      const w = ready('svaroh', 'kordrak', 1300);
      Object.assign(w.f[0], { heat: h, heatT: h ? COOL : 0 });
      let top = 0;
      run(w, [[HEAVY, 0, 2]]);
      for (let i = 0; i < 70; i++) {
        run(w, [[0, 0, 1]]);
        top = Math.max(top, w.f[1].y);
      }
      return top;
    };
    expect(high(0)).toBe(0);
    expect(high(3)).toBeGreaterThan(200);
  });
  it('quick blows keep the heat, and a guard takes it', () => {
    const w = ready('svaroh', 'kordrak', 1250);
    Object.assign(w.f[0], { heat: 2, heatT: COOL });
    const ev = run(w, [
      [LIGHT, 0, 2],
      [0, 0, 30],
    ]);
    expect(hits(ev).length).toBe(1);
    expect(w.f[0].heat).toBe(2);
    const held = strike(3, true);
    expect(count(held.ev, 'block')).toBe(1);
    expect(held.w.f[0].heat).toBe(0);
  });
  it('heats the hammer himself, if he is given the time', () => {
    const w = ready('svaroh', 'kordrak', 5000),
      ev = run(w, [
        [L | SPECIAL, 0, 2],
        [0, 0, 50],
      ]);
    expect(count(ev, 'heat')).toBe(1);
    expect(w.f[0].heat).toBe(1);
  });
  it('the falcon goes through the ring and comes back, from any place in it', () => {
    for (const from of [-4200, 0, 3000]) {
      const w = ready('svaroh', 'kordrak', 1400);
      w.f[0].x = from;
      w.f[1].x = from + 1400;
      w.f[0].meter = 500;
      let far = from,
        back = 0;
      const ev = run(w, [[D | SURGE, 0, 2]]);
      for (let i = 0; i < 170; i++) {
        ev.push(...run(w, [[0, 0, 1]]));
        far = Math.max(far, w.f[0].x);
        back = far - w.f[0].x;
      }
      expect(far, `${from}`).toBeGreaterThan(STAGE - 700);
      expect(back, `${from}`).toBeGreaterThan(1500);
      expect(hits(ev).filter((e) => e.special).length, `${from}`).toBeGreaterThanOrEqual(1);
      expect(w.f[0].state).not.toBe('attack');
    }
  });
  it('strikes once on the way there and once on the way back', () => {
    const w = ready('svaroh', 'kordrak', 2400);
    w.f[0].meter = 500;
    const ev = run(w, [
      [D | SURGE, GUARD, 2],
      [0, GUARD, 170],
    ]);
    // the burning floor under him is blocked too, but low
    const wings = ev.filter((e) => e.type === 'block' && e.y > 900);
    expect(wings.length).toBe(2);
  });
  it('is the slowest of all, and the toughest', () => {
    const others = Object.values(CHARS).filter((c) => c.id !== 'svaroh' && !isBoss(c.id)),
      me = CHARS.svaroh;
    expect(me.walk).toBeLessThan(Math.min(...others.map((c) => c.walk)));
    expect(me.hp).toBeGreaterThan(Math.max(...others.map((c) => c.hp)));
  });
  it('the same fight goes the same way twice', () => {
    const fight = () => {
      const w = createWorld('svaroh', 'zivra', { seed: 5 }),
        a = new Ai(0, 2, 5),
        b = new Ai(1, 2, 9);
      for (let n = 0; n < 2400; n++) step(w, a.think(w), b.think(w));
      return JSON.stringify(w);
    };
    expect(fight()).toBe(fight());
  });
});
