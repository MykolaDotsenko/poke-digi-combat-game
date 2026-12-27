import { describe, expect, it } from 'vitest';
import { create, step } from '../src/quest';
import type { Foe, FoeKind } from '../src/quest';
import { ground, top } from '../src/quest/land';
import { lukomore } from '../src/quest/levels/lukomore';
import { FOAM, SWELL, gushing } from '../src/quest/tide';
import { CHAIN, DRAW, GATHER, flung } from '../src/quest/vyr';
import { script } from '../src/tale/quest/lukomore';

/** The shore at the end of the land: a tide that comes when it is called, those it has left behind, and the first wave of all. */

const CALL = 64,
  HEAVY = 32;
/** Alone at one place, with nobody around but `kinds`. */
const alone = (x: number, ...kinds: FoeKind[]) => {
  const k = create(lukomore),
    f = k.w.f[0];
  for (const t of lukomore.triggers) k.done.add(t.id);
  k.foes = kinds.map((n) => k.foes.find((e) => e.kind === n)!);
  f.x = k.firm = x;
  k.floor = ground(lukomore, x);
  k.look = f.facing = 1;
  return { k, f };
};
type Q = ReturnType<typeof create>;
/** Steps with a pause after the press, so that a second one counts as new. */
const press = (k: Q, button: number, after = 20) => {
  const all: string[] = [];
  for (let i = 0; i < after; i++)
    for (const e of step(k, i < 2 ? button : 0).events) all.push('what' in e ? `${e.type} ${e.what}` : e.type);
  return all;
};
/** The lord of the last field, already in the middle of something. */
const court = (state: Foe['state'], more: Partial<Foe> = {}) => {
  const mid = (lukomore.field[0] + lukomore.field[1]) >> 1,
    all = alone(mid - 9000, 'vyr'),
    [e] = all.k.foes;
  all.k.locked = true;
  Object.assign(e, { state, t: 0, x: mid, y: all.k.floor, head: 0, ...more });
  return { ...all, e, mid };
};

describe('the shore the sea has gone from', () => {
  it('keeps everything on firm ground', () => {
    for (const b of lukomore.babas) expect(Math.abs(b.y - ground(lukomore, b.x)), `beacon ${b.x}`).toBeLessThan(120);
    for (const t of lukomore.triggers) expect(ground(lukomore, t.x), t.id).toBeGreaterThan(-500);
    for (const s of lukomore.spawns)
      if (s.kind !== 'eel' && s.kind !== 'diver') expect(ground(lukomore, s.x), `${s.kind} ${s.x}`).toBeGreaterThan(-500);
  });
  it('lifts every boat when he calls, and lets it down again', () => {
    const { k } = alone(20000),
      i = lukomore.planks.findIndex((p) => p.shape === 'float'),
      p = lukomore.planks[i],
      low = top(p, k.planks[i]);
    const seen = press(k, CALL, SWELL + 20);
    expect(seen).toContain('tide in');
    expect(top(p, k.planks[i]) - low).toBeGreaterThan(p.dy * 0.85);
    for (let t = 0; t < 700; t++) step(k, 0);
    expect(Math.abs(top(p, k.planks[i]) - low)).toBeLessThan(150);
  });
  it('shows where water is about to break out, and carries whoever trusts it', () => {
    const d = lukomore.drafts![0],
      { k, f } = alone(d.x + (d.w >> 1));
    k.ticks = d.off! - FOAM + 2;
    const foams = gushing(k, d);
    expect(foams).toBeGreaterThan(0);
    expect(foams).toBeLessThanOrEqual(1);
    k.ticks = d.off! + 2;
    expect(gushing(k, d)).toBe(2);
    k.floor = 0;
    f.y = 300;
    let high = 0;
    for (let t = 0; t < 110; t++) {
      step(k, 0);
      f.x = d.x + (d.w >> 1);
      high = Math.max(high, k.floor + f.y);
    }
    expect(high).toBeGreaterThan(4000);
  });
  it('has crabs that a heavy blow turns over, jug and all', () => {
    const { k, f } = alone(45000, 'crab'),
      [e] = k.foes;
    Object.assign(e, { state: 'roam', t: 0, x: f.x + 1200, y: k.floor, face: -1 });
    const full = e.hp;
    press(k, HEAVY, 40);
    expect(e.state === 'rest' || e.hp < full).toBe(true);
    if (e.state === 'rest') expect(e.n).toBe(1);
  });
  it('has divers that stay in the sand with their beaks', () => {
    const { k, f } = alone(75000, 'diver'),
      [e] = k.foes;
    Object.assign(e, { state: 'fly', t: 0, x: f.x + 1500, y: k.floor + 4600, face: -1 });
    let stuck = false;
    for (let t = 0; t < 600 && !stuck; t++) {
      f.hp = 1000;
      // he runs on, as anybody would
      step(k, e.state === 'strike' ? 2 : 0);
      stuck = e.state === 'rest';
    }
    expect(stuck).toBe(true);
    expect(Math.abs(e.y - ground(lukomore, e.x))).toBeLessThan(200);
  });
  it('never harms by a jelly that is not lit', () => {
    const { k, f } = alone(133000, 'jelly'),
      [e] = k.foes;
    Object.assign(e, { state: 'roam', t: 0, x: f.x, y: k.floor + 600 });
    const hp = f.hp;
    for (let t = 0; t < 12; t++) step(k, 0);
    expect(f.hp).toBe(hp);
  });
});

describe('Vyrovii', () => {
  it('throws his anchor out and gets it back', () => {
    expect(flung(0)).toBe(0);
    expect(flung(18)).toBe(CHAIN);
    expect(flung(49)).toBeLessThan(CHAIN / 3);
  });
  it('is stopped by an answer from below while he draws the sea in', () => {
    const { k, e } = court('inhale');
    const seen = press(k, CALL, 30);
    expect(seen).toContain('vyr choke');
    expect(e.state).toBe('choke');
  });
  it('raises the sea if nobody stops him, and the sea can be sent back', () => {
    const { k, e, f } = court('lift');
    for (let t = 0; t < GATHER + 6; t++) {
      f.hp = 1000;
      step(k, 0);
    }
    expect(k.hazards.some((h) => h.kind === 'surge')).toBe(true);
    press(k, CALL, 24);
    expect(k.hazards.some((h) => h.kind === 'surge')).toBe(false);
    expect(e.state).toBe('choke');
  });
  it('is dangerous only near his own whirl', () => {
    const { k, e, f, mid } = court('inhale', { t: DRAW - 1 });
    const hp = f.hp;
    f.x = k.firm = mid - 9000;
    step(k, 0);
    step(k, 0);
    expect(e.state).toBe('blaze');
    expect(f.hp).toBe(hp);
  });
  it('kneels instead of dying, and there are two ways to answer him', () => {
    const { k, e } = court('drift');
    e.hp = 0;
    const seen = press(k, 0, 4);
    expect(seen).toContain('vyr kneel');
    expect(e.state).toBe('kneel');
    const ways = script.choice!.ways;
    expect(ways.map((w) => w.id).sort()).toEqual(['lull', 'wake']);
    for (const w of ways) expect(w.first.length).toBeGreaterThan(1);
  });
});
