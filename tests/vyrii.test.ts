import { describe, expect, it } from 'vitest';
import { GROWN, create, resume, settle, step } from '../src/quest';
import { SOFT, TINDER, blowing } from '../src/quest/sky';
import { firm, ground, top } from '../src/quest/land';
import { vyrii } from '../src/quest/levels/vyrii';
import { script } from '../src/tale/quest/vyrii';
import { walker } from './walker';

/** The last chapter: clouds, birds that carry, a wind, a great hearth, and somebody nobody has made room for. */

/** Alone at one place, with nobody around but `kinds`. */
const alone = (x: number, ...kinds: string[]) => {
  const k = create(vyrii),
    f = k.w.f[0];
  for (const t of vyrii.triggers) k.done.add(t.id);
  k.done.add(GROWN);
  k.foes = kinds.map((n) => k.foes.find((e) => e.kind === n)!);
  f.x = k.firm = x;
  k.floor = ground(vyrii, x);
  k.look = f.facing = 1;
  return { k, f };
};
/** Steps with a pause after the press, so that a second one counts as new. */
const press = (k: ReturnType<typeof create>, button: number, after = 20) => {
  const all: string[] = [];
  for (let i = 0; i < after; i++) all.push(...step(k, i < 2 ? button : 0).events.map((e) => e.type));
  return all;
};

describe('the crown of the Oak', () => {
  it('can be walked from the golden door to the great hearth', () => {
    const q = create(vyrii),
      by = walker();
    for (let i = 0; i < 90000 && q.phase !== 'done'; i++) {
      step(q, by(q));
      if (q.phase === 'talk') resume(q);
      if (q.phase === 'duel') settle(q, true);
    }
    expect(q.phase).toBe('done');
    expect(q.baba).toBe(vyrii.babas.length - 1);
    // whoever wins stands by a fire that burns
    expect(q.hearth!.lit).toBe(true);
  });
  it('keeps everything on firm ground', () => {
    for (const b of vyrii.babas) expect(Math.abs(b.y - ground(vyrii, b.x)), `nest ${b.x}`).toBeLessThan(120);
    for (const t of vyrii.triggers) expect(ground(vyrii, t.x), t.id).toBeGreaterThan(-500);
    for (const s of vyrii.spawns) if (s.kind !== 'raven') expect(ground(vyrii, s.x), `${s.kind} ${s.x}`).toBeGreaterThan(-500);
  });
  it('has clouds that let him through when he stays too long, and come back', () => {
    const { k, f } = alone(5000),
      i = vyrii.planks.findIndex((p) => p.shape === 'cloud'),
      p = vyrii.planks[i],
      s = k.planks[i];
    f.x = k.firm = p.x + (p.w >> 1);
    k.floor = top(p, s);
    k.on = i;
    const seen = press(k, 0, SOFT + 4);
    expect(seen).toContain('puff');
    expect(firm(k, p, s)).toBe(false);
    f.x = k.firm = 5000;
    k.floor = 0;
    f.y = 0;
    k.on = -1;
    for (let n = 0; n < SOFT * 2; n++) step(k, 0);
    expect(firm(k, p, s)).toBe(true);
    expect(s.dy).toBeCloseTo(0);
  });
  it('calls birds with a howl; they carry only as long as it rings', () => {
    const i = vyrii.planks.findIndex((p) => p.shape === 'flock'),
      p = vyrii.planks[i],
      { k, f } = alone(p.x - 1500),
      s = k.planks[i];
    expect(firm(k, p, s)).toBe(false);
    press(k, 64, 60);
    expect(firm(k, p, s)).toBe(true);
    f.x = k.firm = p.x + s.dx + (p.w >> 1);
    f.y = 0;
    k.floor = top(p, s);
    k.on = i;
    const from = f.x;
    for (let n = 0; n < 60; n++) step(k, 0);
    expect(f.x - from).toBeGreaterThan(2000);
    k.echo = 1;
    step(k, 0);
    step(k, 0);
    expect(firm(k, p, s)).toBe(false);
  });
  it('blows him along only while he is in the air', () => {
    const w = vyrii.winds![0],
      after = (up: number) => {
        const { k, f } = alone(w.x + 1);
        f.y = up;
        const from = f.x;
        for (let n = 0; n < 6; n++) step(k, 0);
        return f.x - from;
      };
    expect(blowing(create(vyrii), w)).toBe(w.push);
    expect(after(4000)).toBeGreaterThan(w.push * 4);
    expect(after(0)).toBe(0);
  });
  it('has a man of leaves who falls into a heap under light blows, and only weight blows the heap away', () => {
    const { k, f } = alone(204000, 'sere'),
      [e] = k.foes,
      strike = (button: number) => {
        f.hp = 1000;
        f.stun = 0;
        f.x = k.firm = e.x - 900;
        k.look = f.facing = 1;
        press(k, button, 24);
      };
    Object.assign(e, { state: 'rest', t: 0, x: f.x + 1000, y: k.floor });
    for (let n = 0; n < 8 && (e.state as string) !== 'sink'; n++) strike(16);
    expect(e.state).toBe('sink');
    e.t = 0;
    strike(16);
    expect(e.state).toBe('sink');
    e.t = 0;
    strike(32);
    expect(e.state).toBe('dead');
  });
  it('warms a fire that has gone out instead of killing it', () => {
    const { k, f } = alone(204000, 'doused'),
      [e] = k.foes,
      seen: string[] = [];
    Object.assign(e, { state: 'roam', t: 0, x: f.x + 1000, y: k.floor });
    for (let n = 0; n < 30 && e.state !== 'blaze'; n++) {
      f.hp = 1000;
      f.x = k.firm = e.x - 900;
      seen.push(...press(k, 16, 24));
    }
    expect(e.state).toBe('blaze');
    expect(seen).toContain('warm');
    // from now on it does no harm
    f.x = k.firm = e.x;
    f.hp = 900;
    press(k, 0, 120);
    expect(f.hp).toBeGreaterThanOrEqual(900);
  });
  /** With him on the last field; `head` = how far the fight has come. */
  const field = (head: number, state: string, more = {}) => {
    const all = alone(vyrii.hearth!.x - 1000, 'cloak'),
      [e] = all.k.foes;
    all.k.locked = true;
    e.hp = [e.max, Math.trunc(e.max * 0.6), Math.trunc(e.max * 0.3)][head];
    Object.assign(e, { head, state, t: 0, x: vyrii.hearth!.x + 2600, y: all.k.floor, ...more });
    return { ...all, e };
  };
  it('lets the fire be blown out, and lit again by three blows, which he cannot bear', () => {
    const { k, f, e } = field(1, 'lift');
    let out = false;
    for (let n = 0; n < 160 && !out; n++) {
      f.hp = 1000;
      out = step(k, 0).events.some((o) => o.type === 'snuffed');
    }
    expect(out).toBe(true);
    expect(k.hearth!.lit).toBe(false);
    const seen = new Set<string>();
    for (let n = 0; n < TINDER * 3 && !k.hearth!.lit; n++) {
      f.hp = 1000;
      f.stun = 0;
      f.x = k.firm = vyrii.hearth!.x - 900;
      k.look = f.facing = 1;
      Object.assign(e, { state: 'drift', t: 0, x: vyrii.hearth!.x + 9000 });
      press(k, 16, 24).forEach((t) => seen.add(t));
    }
    expect(k.hearth!.lit).toBe(true);
    expect([...seen]).toEqual(expect.arrayContaining(['tinder', 'kindled']));
    expect(['choke', 'rest']).toContain(e.state);
  });
  it('has a breath that only a howl stops', () => {
    const states = (howl: boolean) => {
      const { k, f, e } = field(2, 'inhale'),
        seen = new Set<string>();
      for (let n = 0; n < 140; n++) {
        f.hp = 1000;
        step(k, howl && n > 20 && n < 23 ? 64 : 0);
        seen.add(e.state);
      }
      return seen;
    };
    expect(states(true)).toContain('choke');
    expect(states(true)).not.toContain('blaze');
    expect(states(false)).toContain('blaze');
  });
  it('ends as he chooses: two ways, each with its own name, song and last word', () => {
    const { ways } = script.choice!;
    expect(ways).toHaveLength(2);
    for (const key of ['id', 'name', 'label', 'ending', 'song'] as const) expect(new Set(ways.map((w) => w[key])).size, key).toBe(2);
    for (const w of ways) expect(w.first.length * w.last.length).toBeGreaterThan(0);
  });
});
