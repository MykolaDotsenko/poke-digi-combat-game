import { describe, expect, it } from 'vitest';
import { create, resume, save, settle, step, type Quest } from '../src/quest';
import { meadows } from '../src/quest/levels/meadows';
import { forest } from '../src/quest/levels/forest';
import { ground, top } from '../src/quest/land';
import { walker } from './walker';

/** The whole road, walked by somebody who only knows what can be seen. */
function walk(q: Quest, most: number, until: (q: Quest) => boolean, press = walker()) {
  const seen: Record<string, number> = {};
  let hash = 0;
  for (let i = 0; i < most && !until(q); i++) {
    step(q, press(q));
    for (const e of [...q.events, ...q.w.events]) seen[e.type] = (seen[e.type] ?? 0) + 1;
    if (q.phase === 'talk') resume(q);
    if (q.phase === 'duel') settle(q, true);
    const f = q.w.f[0];
    hash = (Math.imul(hash, 31) + f.x + (q.floor + f.y) * 7 + f.hp * 13) | 0;
  }
  return { seen, hash };
}
const run = (most = 60000) => {
  const q = create(meadows);
  return { q, ...walk(q, most, (k) => k.phase === 'done') };
};
const first = run();

describe('the adventure', () => {
  it('can be walked from the first step to the last meeting', () => {
    const { q, seen } = first;
    if (process.env.V)
      console.log(
        q.phase,
        q.w.f[0].x,
        q.ticks,
        q.ticks / 3600,
        'falls',
        q.falls,
        'baba',
        q.baba,
        'purse',
        q.purse,
        [...q.done].join(' '),
        seen,
      );
    expect(q.phase).toBe('done');
    expect(q.baba).toBe(meadows.babas.length - 1);
    expect(q.done.has('choir')).toBe(true);
    expect(q.grains.size).toBeGreaterThan(meadows.grains.length * 0.4);
  });
  it('is the same road for the same presses', () => {
    expect(run().hash).toBe(first.hash);
  });
  it('keeps whole numbers only', () => {
    const f = first.q.w.f[0];
    for (const v of [f.x, f.y, f.vx, f.vy, f.hp, first.q.floor]) expect(Number.isInteger(v)).toBe(true);
  });
  it('goes on from the last stone woman after the page has been closed', () => {
    const q = create(meadows);
    walk(q, 60000, (k) => k.baba === 2);
    const again = create(meadows, JSON.parse(JSON.stringify(save(q))));
    expect(again.w.f[0].x).toBe(meadows.babas[2].x + 900);
    expect(again.purse).toBe(q.purse);
    expect(again.done).toEqual(q.done);
  });
  it('gives strength back beside the stone woman when he has fallen', () => {
    const q = create(meadows);
    walk(q, 60000, (k) => k.baba === 1);
    q.w.f[0].hp = 0;
    q.w.f[0].state = 'ko';
    for (let i = 0; i < 200; i++) step(q, 0);
    expect(q.phase).toBe('play');
    expect(q.falls).toBe(1);
    expect(q.w.f[0].hp).toBeGreaterThan(900);
  });
  it('shows the hidden planks only while a howl rings', () => {
    const q = create(meadows),
      n = meadows.planks.findIndex((p) => p.shape === 'moon'),
      p = meadows.planks[n],
      f = q.w.f[0];
    const fall = (echo: number) => {
      f.x = p.x + (p.w >> 1);
      q.floor = ground(meadows, f.x);
      f.y = top(p, q.planks[n]) + 700 - q.floor;
      f.vy = 0;
      f.state = 'air';
      q.echo = echo;
      for (let i = 0; i < 30; i++) step(q, 0);
      return q.on;
    };
    expect(fall(400)).toBe(n);
    expect(fall(0)).toBe(-1);
  });
  it('keeps everything on firm ground', () => {
    for (const b of meadows.babas) expect(Math.abs(b.y - ground(meadows, b.x))).toBeLessThan(120);
    for (const s of meadows.spawns) expect(ground(meadows, s.x)).toBeGreaterThan(-500);
    for (const t of meadows.triggers) expect(ground(meadows, t.x)).toBeGreaterThan(-500);
    for (const c of meadows.cables) expect(Math.abs(c.y - ground(meadows, c.x))).toBeLessThan(200);
  });
});

describe('the walking forest', () => {
  const q = create(forest),
    { seen } = walk(q, 70000, (k) => k.phase === 'done');
  it('can be walked to its master and past him', () => {
    if (process.env.V)
      console.log(
        q.phase,
        q.w.f[0].x,
        q.floor,
        q.ticks / 3600,
        'falls',
        q.falls,
        'baba',
        q.baba,
        'grains',
        q.grains.size,
        [...q.done].join(' '),
        seen,
      );
    expect(q.phase).toBe('done');
    expect(q.baba).toBe(forest.babas.length - 1);
  });
  it('keeps everything on firm ground', () => {
    for (const b of forest.babas) expect(Math.abs(b.y - ground(forest, b.x))).toBeLessThan(120);
    for (const t of forest.triggers) expect(ground(forest, t.x)).toBeGreaterThan(-500);
    // both ends of a circle look alike, or one would see the seam
    for (const l of forest.loops) expect(ground(forest, l.x)).toBe(ground(forest, l.x - l.back));
  });
  it('lets a plain blow reach everybody who stands on the ground beside him', () => {
    for (const [level, kinds] of [
      [forest, ['stump', 'boar', 'weaver', 'leshy']],
      [meadows, ['roller', 'straw']],
    ] as const)
      for (const kind of kinds) {
        const q = create(level),
          e = q.foes.find((o) => o.kind === kind)!,
          f = q.w.f[0];
        for (const t of level.triggers) q.done.add(t.id);
        q.foes = [e];
        f.x = q.firm = 9000;
        q.floor = ground(level, f.x);
        f.y = 0;
        q.look = f.facing = 1;
        // out of breath, right in front of him
        Object.assign(e, { state: kind === 'leshy' ? 'found' : 'rest', t: 0, x: f.x + 1100, y: q.floor });
        const before = e.hp;
        for (let i = 0; i < 14; i++) step(q, i < 2 ? 16 : 0);
        expect(e.hp, kind).toBeLessThan(before);
      }
  });
  it('moves its trees only behind his back', () => {
    const k = create(forest),
      f = k.w.f[0],
      n = forest.planks.findIndex((p) => p.shy);
    f.x = k.firm = 102000;
    k.floor = ground(forest, f.x);
    for (const t of forest.triggers) k.done.add(t.id);
    k.foes = [];
    for (let i = 0; i < 60; i++) step(k, 0);
    expect(k.planks[n].t).toBe(0);
    step(k, 1);
    for (let i = 0; i < 60; i++) step(k, 0);
    expect(k.planks[n].t).toBeGreaterThan(50);
  });
  it('leads in a circle until he takes the right storey', () => {
    const k = create(forest),
      f = k.w.f[0],
      [l] = forest.loops;
    for (const t of forest.triggers) k.done.add(t.id);
    k.foes = [];
    f.x = l.x - 300;
    k.floor = ground(forest, f.x);
    let back = 0;
    for (let i = 0; i < 40; i++) back += step(k, 2).events.filter((e) => e.type === 'astray').length;
    expect(back).toBe(1);
    expect(f.x).toBeLessThan(l.x - l.back + 4000);
  });
});
