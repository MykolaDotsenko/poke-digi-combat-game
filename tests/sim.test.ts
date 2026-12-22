import { describe, expect, it } from 'vitest';
import { Ai } from '../src/sim/ai';
import { CHARS } from '../src/sim/chars';
import { D, GUARD, HEAVY, LIGHT, R, SPECIAL, SURGE, U, type CharId, type World } from '../src/sim/types';
import { METER, STAGE, createWorld, step } from '../src/sim/world';

function ready(a: CharId = 'zivra', b: CharId = 'kordrak', gap = 1000): World {
  const w = createWorld(a, b);
  while (w.phase !== 'fight') step(w, 0, 0);
  w.f[0].x = -gap / 2; w.f[1].x = gap / 2;
  return w;
}
/** Runs scripted inputs [buttons, ticks]; collects every event. */
function run(w: World, p1: [number, number][], p2 = 0) {
  const ev: World['events'] = [];
  for (const [b, n] of p1) for (let i = 0; i < n; i++) { step(w, b, p2); ev.push(...w.events); }
  return ev;
}
function match(seed: number, a: CharId, b: CharId, la: 0 | 1 | 2 = 2, lb: 0 | 1 | 2 = 2) {
  const w = createWorld(a, b), x = new Ai(0, la, seed), y = new Ai(1, lb, seed * 7 + 3);
  let maxCombo = 0, maxDamage = 0, n = 0, nano = 0, divine = 0;
  for (; w.phase !== 'end' && n < 60 * 60 * 6; n++) {
    step(w, x.think(w), y.think(w));
    for (const e of w.events) if (e.type === 'surge') { if (w.f[e.by].form === 2) divine++; else nano++; }
    for (const f of w.f) { maxCombo = Math.max(maxCombo, f.combo); maxDamage = Math.max(maxDamage, f.comboDamage); }
  }
  return { w, n, maxCombo, maxDamage, nano, divine };
}

describe('combat rules', () => {
  it('a light attack hits once', () => {
    const w = ready();
    const ev = run(w, [[LIGHT, 2], [0, 40]]);
    expect(ev.filter((e) => e.type === 'hit')).toHaveLength(1);
    expect(w.f[1].hp).toBe(CHARS.kordrak.hp - CHARS.zivra.moves.light.damage);
  });
  it('guard stops a mid, crouch guard stops a low, standing guard does not', () => {
    const a = ready(); run(a, [[LIGHT, 2], [0, 30]], GUARD);
    expect(a.f[1].hp).toBe(CHARS.kordrak.hp);
    const b = ready(); run(b, [[D | LIGHT, 2], [0, 30]], GUARD | D);
    expect(b.f[1].hp).toBe(CHARS.kordrak.hp);
    const c = ready(); run(c, [[D | LIGHT, 2], [0, 30]], GUARD);
    expect(c.f[1].hp).toBeLessThan(CHARS.kordrak.hp);
  });
  it('a throw beats guard', () => {
    const w = ready('zivra', 'kordrak', 760);
    const ev = run(w, [[GUARD, 3], [GUARD | LIGHT, 2], [0, 40]], GUARD);
    expect(ev.some((e) => e.type === 'throw')).toBe(true);
  });
  it('strings chain into a launcher and an air follow-up', () => {
    const w = ready();
    let best = 0;
    for (const [b, n] of [[LIGHT, 2], [0, 9], [LIGHT, 2], [0, 9], [R | HEAVY, 2], [0, 14], [U | R, 6], [0, 5], [LIGHT, 2], [0, 9], [HEAVY, 2], [0, 20]] as const)
      for (let i = 0; i < n; i++) { step(w, b, 0); best = Math.max(best, w.f[1].combo); }
    expect(best).toBeGreaterThanOrEqual(4);
  });
  it('only one shot per fighter is in flight', () => {
    const w = ready('zivra', 'kordrak', 6000);
    let max = 0;
    for (let i = 0; i < 200; i++) { step(w, i % 6 < 2 ? SPECIAL : 0, GUARD); max = Math.max(max, w.shots.length); }
    expect(max).toBe(1);
  });
  it('surge needs a full meter and unlocks the finale', () => {
    const w = ready();
    run(w, [[SURGE, 2], [0, 5]]);
    expect(w.f[0].surge).toBe(0);
    w.f[0].meter = METER;
    run(w, [[SURGE, 2], [0, 95]]);
    expect(w.f[0].surge).toBeGreaterThan(0);
    const ev = run(w, [[SURGE, 2], [0, 260]]);
    expect(ev.some((e) => e.type === 'finale')).toBe(true);
    const dealt = CHARS.kordrak.hp - w.f[1].hp;
    expect(dealt).toBeGreaterThan(130);
    expect(dealt).toBeLessThan(420);
  });
  it('a second full meter while evolved reaches the divine stage, then everything fades', () => {
    const w = ready('zivra', 'kordrak', 5000);
    w.f[0].meter = METER; run(w, [[SURGE, 2], [0, 95]]);
    expect(w.f[0].form).toBe(1);
    w.f[0].meter = METER; run(w, [[SURGE, 2], [0, 95]]);
    expect(w.f[0].form).toBe(2);
    expect(w.f[0].meter).toBe(0);
    w.f[0].meter = METER; const ev = run(w, [[SURGE, 2], [0, 400]]);
    expect(ev.some((e) => e.type === 'finale')).toBe(true);
    expect(w.f[0].form).toBe(0); expect(w.f[0].surge).toBe(0);
  });
  it('armour absorbs one hit', () => {
    const w = ready('kordrak', 'zivra', 1500);
    let armor = false;
    for (let i = 0; i < 40; i++) { step(w, i < 2 ? R | SPECIAL : 0, i > 3 && i < 7 ? HEAVY : 0); armor ||= w.events.some((e) => e.type === 'armor'); }
    expect(armor).toBe(true);
  });
});

describe('entrances', () => {
  it('play once, before round one, and an attack button skips them', () => {
    const w = createWorld('zivra', 'kordrak'); let roars = 0, n = 0;
    for (; w.phase !== 'fight'; n++) { step(w, 0, 0); roars += w.events.filter((e) => e.type === 'roar').length; }
    expect(roars).toBe(2);
    const q = createWorld('zivra', 'kordrak'); let m = 0;
    for (; q.phase !== 'fight'; m++) step(q, m === 5 ? LIGHT : 0, 0);
    expect(m).toBeLessThan(n - 100);
  });
});

describe('whole matches', () => {
  it('same seed gives an identical match', () => {
    expect(JSON.stringify(match(11, 'zivra', 'kordrak').w)).toBe(JSON.stringify(match(11, 'zivra', 'kordrak').w));
  });
  it('state stays integer and inside the stage', () => {
    const w = createWorld('zivra', 'kordrak'), x = new Ai(0, 2, 5), y = new Ai(1, 2, 9);
    for (let i = 0; i < 6000; i++) {
      step(w, x.think(w), y.think(w));
      for (const f of w.f) {
        expect([f.x, f.y, f.vx, f.vy, f.hp, f.meter].every(Number.isInteger)).toBe(true);
        expect(Math.abs(f.x)).toBeLessThanOrEqual(STAGE);
      }
    }
  });
  it('matches end, no combo is infinite, and the pair is balanced', () => {
    let z = 0, maxDmg = 0, ticks = 0, nano = 0, divine = 0; const N = 120;
    for (let s = 1; s <= N; s++) {
      const side = s % 2 === 0;
      const r = match(s * 13, side ? 'zivra' : 'kordrak', side ? 'kordrak' : 'zivra');
      expect(r.w.phase).toBe('end');
      const win = r.w.f[0].rounds > r.w.f[1].rounds ? 0 : 1;
      if (r.w.f[win].char === 'zivra') z++;
      maxDmg = Math.max(maxDmg, r.maxDamage); ticks += r.n; nano += r.nano; divine += r.divine;
    }
    console.info(`zivra ${z}/${N}, max combo damage ${maxDmg}, average match ${(ticks / N / 60).toFixed(0)} s, per match: nano ${(nano / N).toFixed(2)}, divine ${(divine / N).toFixed(2)}`);
    expect(z / N).toBeGreaterThan(0.35); expect(z / N).toBeLessThan(0.65);
    expect(maxDmg).toBeLessThan(620);
  });
  it('a harder computer beats an easier one', () => {
    let hard = 0;
    for (let s = 1; s <= 40; s++) { const r = match(s * 31, 'zivra', 'zivra', 2, 0); if (r.w.f[0].rounds > r.w.f[1].rounds) hard++; }
    expect(hard).toBeGreaterThan(28);
  });
});
