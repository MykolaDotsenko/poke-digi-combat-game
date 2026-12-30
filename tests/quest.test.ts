import { maxHp } from '../src/sim/fighter';
import { describe, expect, it } from 'vitest';
import { create, resume, save, settle, step, type Quest } from '../src/quest';
import { meadows } from '../src/quest/levels/meadows';
import { forest } from '../src/quest/levels/forest';
import { bridge } from '../src/quest/levels/bridge';
import { nava } from '../src/quest/levels/nava';
import { firm, ground, top } from '../src/quest/land';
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
    expect(q.w.f[0].hp).toBe(maxHp(q.w.f[0]));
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
      [bridge, ['warden', 'toad', 'serpent']],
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

describe('the bridge over the river of fire', () => {
  const q = create(bridge),
    { seen } = walk(q, 80000, (k) => k.phase === 'done');
  it('can be walked to the one who lives under it, and past him', () => {
    if (process.env.V)
      console.log(q.phase, q.w.f[0].x, q.floor, q.ticks / 3600, 'falls', q.falls, 'baba', q.baba, 'grains', q.grains.size, seen);
    expect(q.phase).toBe('done');
    expect(q.baba).toBe(bridge.babas.length - 1);
  });
  it('keeps everything on firm ground', () => {
    for (const b of bridge.babas) expect(Math.abs(b.y - ground(bridge, b.x))).toBeLessThan(120);
    for (const t of bridge.triggers) expect(ground(bridge, t.x)).toBeGreaterThan(-500);
    for (const s of bridge.spawns) expect(ground(bridge, s.x)).toBeGreaterThan(-500);
  });
  /** Alone at one place, with nobody around but `kinds`. */
  const alone = (x: number, ...kinds: string[]) => {
    const k = create(bridge),
      f = k.w.f[0];
    for (const t of bridge.triggers) k.done.add(t.id);
    k.foes = kinds.map((n) => k.foes.find((e) => e.kind === n)!);
    f.x = k.firm = x;
    k.floor = ground(bridge, x);
    return { k, f };
  };
  it('has a river that listens to a howl', () => {
    const v = bridge.vents![0],
      spouts = (echo: number) => {
        const { k } = alone(v.x - 3000);
        let n = 0;
        for (let i = 0; i < 400; i++) {
          if (echo) k.echo = echo;
          n += step(k, 0).events.filter((e) => e.type === 'spout').length;
        }
        return n;
      };
    expect(spouts(0)).toBeGreaterThan(0);
    expect(spouts(400)).toBe(0);
  });
  it('lets a struck coal burst among its own', () => {
    const { k, f } = alone(284000, 'cinder', 'warden'),
      [coal, guard] = k.foes;
    Object.assign(coal, { x: f.x + 1100, y: k.floor, state: 'roam' });
    Object.assign(guard, { x: f.x + 4600, y: ground(bridge, f.x + 4600), state: 'roam', face: -1 });
    k.look = f.facing = 1;
    const before = guard.hp;
    for (let i = 0; i < 90; i++) step(k, i < 2 ? 16 : 0);
    expect(coal.state).toBe('dead');
    expect(guard.hp).toBeLessThan(before);
    expect(f.hp).toBeGreaterThan(900);
  });
  it('stops a plain blow at the iron door and gives way to a heavy one', () => {
    const after = (button: number) => {
      const { k, f } = alone(284000, 'warden'),
        [e] = k.foes;
      Object.assign(e, { x: f.x + 1200, y: k.floor, state: 'roam', face: -1, t: -200 });
      k.look = f.facing = 1;
      for (let i = 0; i < 40; i++) step(k, i < 2 ? button : 0);
      return e;
    };
    expect(after(16)).toMatchObject({ state: 'roam', hp: 280 });
    expect(after(32).state).toBe('rest');
  });
  it('chokes the breath of the serpent with a howl, and only then', () => {
    const states = (howl: boolean) => {
      const { k, f } = alone(415000, 'serpent'),
        [e] = k.foes,
        seen = new Set<string>();
      k.locked = true;
      Object.assign(e, { state: 'inhale', t: 0, x: f.x + 5000, y: k.floor + 700 });
      for (let i = 0; i < 110; i++) {
        step(k, howl && i > 20 && i < 23 ? 64 : 0);
        seen.add(e.state);
      }
      return seen;
    };
    expect(states(true)).toContain('choke');
    expect(states(true)).not.toContain('blaze');
    expect(states(false)).toContain('blaze');
  });
});

describe('under the roots of the Oak', () => {
  const q = create(nava),
    { seen } = walk(q, 90000, (k) => k.phase === 'done');
  it('can be walked to the shadow of the old leader, and past it', () => {
    if (process.env.V)
      console.log(q.phase, q.w.f[0].x, q.floor, q.ticks / 3600, 'falls', q.falls, 'baba', q.baba, 'grains', q.grains.size, seen);
    expect(q.phase).toBe('done');
    expect(q.baba).toBe(nava.babas.length - 1);
  });
  it('keeps everything on firm ground', () => {
    for (const b of nava.babas) expect(Math.abs(b.y - ground(nava, b.x))).toBeLessThan(120);
    for (const t of nava.triggers) expect(ground(nava, t.x)).toBeGreaterThan(-500);
    for (const s of nava.spawns) if (s.kind !== 'moth') expect(ground(nava, s.x), `${s.kind} ${s.x}`).toBeGreaterThan(-500);
  });
  /** Alone at one place, with nobody around but `kinds`. */
  const alone = (x: number, ...kinds: string[]) => {
    const k = create(nava),
      f = k.w.f[0];
    for (const t of nava.triggers) k.done.add(t.id);
    k.foes = kinds.map((n) => k.foes.find((e) => e.kind === n)!);
    f.x = k.firm = x;
    k.floor = ground(nava, x);
    k.look = f.facing = 1;
    return { k, f };
  };
  /** Steps with pauses, so that a second press counts as a new one. */
  const press = (k: ReturnType<typeof create>, button: number, after = 20) => {
    const all: string[] = [];
    for (let i = 0; i < after; i++) all.push(...step(k, i < 2 ? button : 0).events.map((e) => e.type));
    return all;
  };
  it('has darkness that carries until somebody howls, and light that carries until somebody stops', () => {
    const k = create(nava),
      dark = nava.planks.findIndex((p) => p.shape === 'shade'),
      moon = nava.planks.findIndex((p) => p.shape === 'moon');
    for (const echo of [0, 400]) {
      k.echo = echo;
      expect(firm(k, nava.planks[dark], k.planks[dark])).toBe(!echo);
      expect(firm(k, nava.planks[moon], k.planks[moon])).toBe(!!echo);
    }
  });
  it('lets a second howl put the light out', () => {
    const { k } = alone(9000);
    press(k, 64, 60);
    expect(k.echo).toBeGreaterThan(0);
    expect(press(k, 64, 60)).toContain('hush');
    expect(k.echo).toBe(0);
  });
  it('gives a shadow a body only while it is light', () => {
    const struck = (echo: number) => {
      const { k, f } = alone(9000, 'umbra'),
        [e] = k.foes,
        before = e.hp;
      Object.assign(e, { state: 'rest', t: 0, x: f.x + 1000, y: k.floor });
      k.echo = echo;
      const seen = press(k, 16, 14);
      return { hurt: before - e.hp, seen };
    };
    expect(struck(0)).toMatchObject({ hurt: 0 });
    expect(struck(0).seen).toContain('smoke');
    expect(struck(400).hurt).toBeGreaterThan(0);
  });
  it('lets a plain blow reach the head of the mare and the hand of the roots', () => {
    for (const kind of ['mare', 'hand', 'shadow']) {
      const { k, f } = alone(kind === 'shadow' ? 446000 : 9000, kind),
        [e] = k.foes,
        before = e.hp;
      if (kind === 'shadow') k.locked = true;
      k.echo = 400;
      Object.assign(e, { state: 'rest', t: 0, x: f.x + 1100, y: k.floor });
      press(k, 16, 14);
      expect(e.hp, kind).toBeLessThan(before);
    }
  });
  it('opens the roots when every lamp of the row burns, and lets souls carry him up', () => {
    const [row] = nava.lamps!,
      { k, f } = alone(row.at[0].x - 900);
    row.at.slice(1).forEach((_, i) => k.done.add(`${row.sign}${i + 1}`));
    expect(k.done.has(row.sign)).toBe(false);
    f.y = Math.max(0, row.at[0].y - k.floor - 1000);
    press(k, 16, 14);
    expect(k.done.has(row.sign)).toBe(true);
    const d = nava.drafts![0],
      up = alone(d.x + (d.w >> 1));
    let top = 0;
    for (let i = 0; i < 90; i++) {
      step(up.k, 0);
      top = Math.max(top, up.k.floor + up.f.y);
    }
    expect(top).toBeGreaterThan(d.to - 600);
  });
  it('chokes the shadow on a howl, and only then', () => {
    const states = (howl: boolean) => {
      const { k, f } = alone(446000, 'shadow'),
        [e] = k.foes,
        seen = new Set<string>();
      k.locked = true;
      Object.assign(e, { state: 'inhale', t: 0, x: f.x + 5000, y: k.floor });
      for (let i = 0; i < 130; i++) {
        step(k, howl && i > 20 && i < 23 ? 64 : 0);
        seen.add(e.state);
      }
      return seen;
    };
    expect(states(true)).toContain('choke');
    expect(states(true)).not.toContain('blaze');
    expect(states(false)).toContain('blaze');
  });
});
