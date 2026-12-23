import { SWINGS } from '../src/audio/foley';
import { describe, expect, it } from 'vitest';
import { Ai } from '../src/sim/ai';
import { CHARS } from '../src/sim/chars';
import { D, GUARD, HEAVY, LIGHT, R, SPECIAL, SURGE, U, type CharId, type World } from '../src/sim/types';
import { PLACES, ROAD, foeOf, gather, offer, sum, wave } from '../src/journey';
import { ASCEND, BURST, GUARD_MAX, METER, STAGE, createWorld, step, rite } from '../src/sim/world';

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
  let maxCombo = 0, maxDamage = 0, n = 0, nano = 0, divine = 0; const seen: Record<string, number> = {};
  for (; w.phase !== 'end' && n < 60 * 60 * 6; n++) {
    step(w, x.think(w), y.think(w));
    for (const e of w.events) seen[e.type] = (seen[e.type] ?? 0) + 1;
    for (const e of w.events) if (e.type === 'surge') { if (w.f[e.by].form === 2) divine++; else nano++; }
    for (const f of w.f) { maxCombo = Math.max(maxCombo, f.combo); maxDamage = Math.max(maxDamage, f.comboDamage); }
  }
  return { w, n, maxCombo, maxDamage, nano, divine, seen };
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
  it('a throw carries the victim, hurts once and stays inside the ring', () => {
    for (const me of ['zivra', 'kordrak'] as const) for (const x of [-STAGE + 460, 0, STAGE - 460]) {
      const w = ready(me, me === 'zivra' ? 'kordrak' : 'zivra', 900); w.f[0].x = x - 450; w.f[1].x = x + 450; for (let i = 0; i < 3; i++) step(w, 0, 0);
      const hp = w.f[1].hp, hits: number[] = []; let held = 0, far = 0;
      for (const [b, n] of [[GUARD, 3], [GUARD | LIGHT, 2], [0, 110]] as const) for (let i = 0; i < n; i++) {
        step(w, b, GUARD); if (w.f[1].state === 'thrown') held++;
        for (const e of w.events) if (e.type === 'hit') hits.push(e.damage);
        far = Math.max(far, Math.abs(w.f[0].x), Math.abs(w.f[1].x));
      }
      expect(held).toBeGreaterThan(30); expect(hits.filter((d) => d > 0)).toHaveLength(1);
      expect(hp - w.f[1].hp).toBe(hits.reduce((s, d) => s + d, 0)); expect(far).toBeLessThanOrEqual(STAGE);
      expect(w.sceneOn).toBe(false); expect(Math.abs(w.f[0].x - w.f[1].x)).toBeGreaterThan(300);
    }
  });
  it('the ascension runs undisturbed and lets nobody act', () => {
    const w = ready('zivra', 'kordrak', 1500); w.f[0].form = 1; w.f[0].surge = 600; w.f[0].meter = METER; run(w, [[SURGE, 1]]);
    expect(w.f[0].form).toBe(2); expect(w.freeze).toBe(ASCEND); const hp = w.f.map((f) => f.hp), clock = w.clock, seen: number[] = [];
    while (w.freeze > 0) { seen.push(rite(w)); step(w, HEAVY, HEAVY); }
    expect(seen).toEqual(Array.from({ length: ASCEND }, (_, i) => i + 1)); expect(w.f.map((f) => f.hp)).toEqual(hp); expect(w.clock).toBe(clock); expect(w.f[1].state).toBe('idle'); expect(rite(w)).toBe(0);
    const nano = ready(); nano.f[0].meter = METER; run(nano, [[SURGE, 1]]); expect(nano.f[0].form).toBe(1); expect(rite(nano)).toBe(0);
  });
  it('the road and survival lead through every arena', () => {
    const road = new Set(Object.values(ROAD).flatMap((r) => r.map((t) => t.place))), waves = new Set(Array.from({ length: 10 }, (_, i) => wave(i, 'zivra', 1).place));
    for (const p of PLACES) { expect(road.has(p), p).toBe(true); expect(waves.has(p), p).toBe(true); }
  });
  it('every move has a sound of its own', () => {
    const heard = new Set<string>();
    for (const c of ['zivra', 'kordrak'] as const) for (const id of Object.keys(CHARS[c].moves)) if (id !== 'finale') {
      const log: string[] = [], put = (...a: unknown[]) => { log.push(JSON.stringify(a)); for (const v of a.flat()) if (typeof v === 'number') expect(Number.isFinite(v)).toBe(true); };
      expect(SWINGS[c][id], `${c} ${id}`).toBeTypeOf('function'); SWINGS[c][id]({ tone: put, air: put, cry: put }, CHARS[c].moves[id].startup / 60);
      expect(log.length).toBeGreaterThan(0); heard.add(log.join());
    }
    expect(heard.size).toBe(Object.keys(CHARS.zivra.moves).length * 2 - 2);
  });
  it('a throw can finish the round', () => {
    const w = ready('kordrak', 'zivra', 900); w.f[1].hp = 20;
    const ev = run(w, [[GUARD, 3], [GUARD | LIGHT, 2], [0, 90]], GUARD);
    expect(ev.filter((e) => e.type === 'ko')).toHaveLength(1); expect(w.winner).toBe(0);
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
  it('a finale that lands plays its scene to the last blow, wherever it starts', () => {
    for (const me of ['zivra', 'kordrak'] as const) for (const at of [-5200, 0, 3600]) {
      const foe = me === 'zivra' ? 'kordrak' : 'zivra', w = ready(me, foe, 1600); w.f[0].x = at; w.f[1].x = at + 1600; w.f[0].form = 1; w.f[0].surge = 600;
      let crash = 0, high = 0; const hp = w.f[1].hp;
      for (let i = 0; i < 330; i++) {
        step(w, i < 2 ? SURGE : i % 2 ? LIGHT : 0, i % 2 ? SURGE : 0); high = Math.max(high, w.f[1].y);
        for (const f of w.f) { expect(Math.abs(f.x)).toBeLessThanOrEqual(STAGE); expect([f.x, f.y, f.vx, f.vy].every(Number.isInteger)).toBe(true); }
        if (w.events.some((e) => e.type === 'beat' && e.id === 'crash')) { crash++; expect(w.f[0].y).toBe(0); expect(hp - w.f[1].hp).toBeGreaterThan(170); expect(hp - w.f[1].hp).toBeLessThan(230); }
      }
      expect(crash).toBe(1); expect(high).toBeGreaterThan(1800); expect(w.sceneOn).toBe(false); expect(w.f[0].form).toBe(0);
    }
  });
  it('a finale kills only with its last blow, and a guard stops it at the door', () => {
    const w = ready('kordrak', 'zivra', 1600); w.f[0].form = 1; w.f[0].surge = 600; w.f[1].hp = 5;
    let ko = -1, crash = -2; for (let i = 0; i < 330 && ko < 0; i++) { step(w, i < 2 ? SURGE : 0, 0); if (w.events.some((e) => e.type === 'beat' && e.id === 'crash')) crash = i; if (w.events.some((e) => e.type === 'ko')) ko = i; }
    expect(ko).toBe(crash); expect(w.f[1].state).toBe('ko');
    const g = ready('zivra', 'kordrak', 1600), hp = g.f[1].hp; g.f[0].form = 1; g.f[0].surge = 600; run(g, [[SURGE, 2]]); let broke = 0; for (let i = 0; i < 200; i++) { step(g, 0, GUARD); if (w.scene || g.events.some((e) => e.type === 'break')) broke++; }
    expect(g.sceneOn).toBe(false); expect(hp - g.f[1].hp).toBeLessThan(20); expect(broke).toBe(1);
  });
  it('a second full meter while evolved reaches the divine stage, then everything fades', () => {
    const w = ready('zivra', 'kordrak', 5000);
    w.f[0].meter = METER; run(w, [[SURGE, 2], [0, 95]]);
    expect(w.f[0].form).toBe(1);
    w.f[0].meter = METER; run(w, [[SURGE, 2], [0, 95 + ASCEND - 48]]);   // this ceremony lasts longer than the first one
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

describe('comfort', () => {
  const moves = (w: World, p1: [number, number][], p2 = 0) => { const out: string[] = []; for (const [b, n] of p1) for (let i = 0; i < n; i++) { step(w, b, p2); for (const e of w.events) if (e.type === 'swing' && e.by === 0) out.push(e.move); } return out; };
  it('tapping one button plays the whole string, and stops on a guard', () => {
    const taps = Array.from({ length: 12 }, () => [[LIGHT, 2], [0, 5]] as [number, number][]).flat();
    expect(moves(ready(), taps).slice(0, 4)).toEqual(['light', 'light2', 'heavy', 'rush']);
    expect(moves(ready(), taps, GUARD).slice(0, 4)).not.toContain('rush');
  });
  it('holding away blocks high and mid, and low when crouching', () => {
    const a = ready(); run(a, [[HEAVY, 2], [0, 30]], R); expect(a.f[1].hp).toBeGreaterThan(CHARS.kordrak.hp - 20);
    const b = ready(); run(b, [[D | LIGHT, 2], [0, 30]], R); expect(b.f[1].hp).toBeLessThan(CHARS.kordrak.hp);
    const c = ready(); run(c, [[D | LIGHT, 2], [0, 30]], R | D); expect(c.f[1].hp).toBe(CHARS.kordrak.hp);
  });
  it('a held guard has no gap between two blows', () => {
    for (const hold of [GUARD, R]) { const w = ready(); for (let i = 0; i < 300; i++) { w.f[1].guard = GUARD_MAX; w.f[0].x = w.f[1].x - 1200; step(w, i % 7 < 2 ? LIGHT : 0, hold); } expect(w.f[1].combo).toBe(0); expect(w.f[1].hp).toBeGreaterThan(CHARS.kordrak.hp - 200); }
  });
  it('a direction counts when it comes slightly before or after the button', () => {
    expect(moves(ready(), [[R, 4], [0, 2], [SPECIAL, 2], [0, 4]])).toEqual(['rush']);
    expect(moves(ready(), [[HEAVY, 2], [HEAVY | R, 2], [0, 4]]).pop()).toBe('lift');
    expect(moves(ready('zivra', 'kordrak', 800), [[LIGHT, 1], [LIGHT | GUARD, 2], [0, 4]]).pop()).toBe('throw');
    expect(moves(ready(), [[R, 30], [0, 10], [HEAVY, 2], [0, 4]])).toEqual(['heavy']);
    expect(moves(ready(), [[GUARD, 20], [LIGHT, 2], [0, 4]])).toEqual(['light']);   // letting the guard go is not a throw
  });
  it('forward and light grabs a guarding opponent and only then', () => {
    expect(moves(ready('zivra', 'kordrak', 1200), [[0, 3], [R | LIGHT, 2], [0, 3]], GUARD)).toEqual(['throw']);
    expect(moves(ready('zivra', 'kordrak', 1200), [[R | LIGHT, 2], [0, 3]])).toEqual(['light']);
  });
  it('a press gets a fallen fighter up sooner', () => {
    const up = (press: number) => { const w = ready(); let n = 0; w.f[0].state = 'down'; w.f[0].t = 0; for (; w.f[0].state === 'down' || w.f[0].state === 'getup'; n++) step(w, n % 4 < 2 ? press : 0, 0); return n; };
    expect(up(U)).toBeLessThan(up(0));
  });
});

describe('defence', () => {
  const hitAt = (w: World, raise: number) => { const ev: World['events'] = []; for (let i = 0; i < 40; i++) { step(w, i < 2 ? HEAVY : 0, i >= raise ? GUARD : 0); ev.push(...w.events); } return ev; };
  it('a guard raised at the last moment parries, an early one only blocks', () => {
    const at = CHARS.zivra.moves.heavy.startup, a = ready(), late = hitAt(a, at - 2);
    expect(late.some((e) => e.type === 'parry')).toBe(true); expect(a.f[1].hp).toBe(CHARS.kordrak.hp);
    const early = hitAt(ready(), 0); expect(early.some((e) => e.type === 'parry')).toBe(false); expect(early.some((e) => e.type === 'block')).toBe(true);
  });
  it('a parried shot flies back', () => {
    const w = ready('zivra', 'kordrak', 3000); let back = false;
    for (let i = 0; i < 120; i++) { const s = w.shots[0]; step(w, i < 2 ? SPECIAL : 0, s && w.f[1].x - s.x < 900 ? GUARD : 0); back ||= w.shots.some((x) => x.owner === 1 && x.vx < 0); }
    expect(back).toBe(true);
  });
  it('a worn-out guard breaks', () => {
    const w = ready(); w.f[1].guard = 5; const ev = hitAt(w, 0);
    expect(ev.some((e) => e.type === 'break')).toBe(true); expect(w.f[1].guard).toBeLessThanOrEqual(GUARD_MAX);
  });
  it('part of the meter buys a breaker', () => {
    const w = ready(); w.f[1].meter = BURST; let burst = false;
    for (let i = 0; i < 40; i++) { step(w, i < 2 ? HEAVY : 0, w.f[1].state === 'hit' && w.f[1].t === 2 ? SURGE : 0); burst ||= w.events.some((e) => e.type === 'burst'); }
    expect(burst).toBe(true); expect(w.f[1].meter).toBeLessThan(BURST);
  });
  it('a body thrown at the edge bounces back once', () => {
    const w = ready(); w.f[0].x = STAGE - 1100; w.f[1].x = STAGE - 100; let walls = 0;
    for (let i = 0; i < 90; i++) { step(w, i < 2 ? R | SPECIAL : 0, 0); walls += w.events.filter((e) => e.type === 'wall').length; }
    expect(walls).toBeLessThanOrEqual(1);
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
    let z = 0, maxDmg = 0, ticks = 0, nano = 0, divine = 0; const N = 120, all: Record<string, number> = {};
    for (let s = 1; s <= N; s++) {
      const side = s % 2 === 0;
      const r = match(s * 13, side ? 'zivra' : 'kordrak', side ? 'kordrak' : 'zivra');
      expect(r.w.phase).toBe('end');
      const win = r.w.f[0].rounds > r.w.f[1].rounds ? 0 : 1;
      if (r.w.f[win].char === 'zivra') z++;
      maxDmg = Math.max(maxDmg, r.maxDamage); ticks += r.n; nano += r.nano; divine += r.divine; for (const k in r.seen) all[k] = (all[k] ?? 0) + r.seen[k];
    }
    console.info(`zivra ${z}/${N}, max combo damage ${maxDmg}, average match ${(ticks / N / 60).toFixed(0)} s, per match: nano ${(nano / N).toFixed(2)}, divine ${(divine / N).toFixed(2)}`);
    console.info(['parry', 'break', 'wall', 'burst', 'block', 'hit'].map((k) => `${k} ${((all[k] ?? 0) / N).toFixed(2)}`).join(', '));
    for (const k of ['parry', 'break', 'wall', 'burst']) expect(all[k] ?? 0).toBeGreaterThan(0);
    expect(z / N).toBeGreaterThan(0.35); expect(z / N).toBeLessThan(0.65);
    expect(maxDmg).toBeLessThan(620);
  });
  it('a harder computer beats an easier one', () => {
    let hard = 0;
    for (let s = 1; s <= 40; s++) { const r = match(s * 31, 'zivra', 'zivra', 2, 0); if (r.w.f[0].rounds > r.w.f[1].rounds) hard++; }
    expect(hard).toBeGreaterThan(28);
  });
});

describe('gifts and trials', () => {
  it('every trial can be won and lost, and never stalls', () => {
    for (const me of ['zivra', 'kordrak'] as const) ROAD[me].forEach((t, n) => {
      let won = 0; const N = 24, picks = ['fang', 'hide', 'core', 'thirst', 'fang'].slice(0, n);
      for (let s = 1; s <= N; s++) {
        const w = createWorld(me, foeOf(me, t), { mods: [sum(gather(picks), t.both), sum(sum({}, t.both), t.mods)], wins: t.wins }), x = new Ai(0, 1, s * 7), y = new Ai(1, t.level, s * 31);
        let k = 0; for (; w.phase !== 'end' && k < 21600; k++) step(w, x.think(w), y.think(w));
        expect(w.phase).toBe('end'); if (w.f[0].rounds > w.f[1].rounds) won++;
      }
      console.info(`${me} ${n + 1} ${t.title}: ${won}/${N}`);
    });
  });
  it('a second breath saves once', () => {
    const w = createWorld('zivra', 'kordrak', { mods: [{ power: 9000 }, { breath: 1 }] }); while (w.phase !== 'fight') step(w, 0, 0); w.f[0].x = -500; w.f[1].x = 500;
    const ev = run(w, [[LIGHT, 2], [0, 30]]); expect(ev.some((e) => e.type === 'breath')).toBe(true); expect(w.f[1].hp).toBeGreaterThan(0); expect(w.phase).toBe('fight');
  });
  it('a fixed form never fades and pays for its finale', () => {
    const w = createWorld('zivra', 'kordrak', { mods: [{ fixed: 2 }, {}] }); while (w.phase !== 'fight') step(w, 0, 0); run(w, [[0, 900]]); expect(w.f[0].form).toBe(2);
    expect(run(w, [[SURGE, 2], [0, 5]]).some((e) => e.type === 'finale')).toBe(false); w.f[0].meter = METER; expect(run(w, [[SURGE, 2], [0, 200]]).some((e) => e.type === 'finale')).toBe(true); expect(w.f[0].form).toBe(2); expect(w.f[0].meter).toBeLessThan(METER);
  });
  it('offers three different gifts and respects their limits', () => {
    expect(new Set(offer([]).map((b) => b.id)).size).toBe(3); expect(offer(['breath', 'breath'], () => .999).some((b) => b.id === 'breath')).toBe(false);
  });
});
