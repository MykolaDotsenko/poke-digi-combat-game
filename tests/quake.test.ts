import { describe, expect, it } from 'vitest';
import { PLACES } from '../src/lands';
import { LANDS } from '../src/render/lands';
import { Quake } from '../src/render/quake';
import type { Fx } from '../src/render/fx';

/** Counts what an arena throws up, without drawing anything. */
const counter = () => {
  const seen: Record<string, number> = {},
    fx = new Proxy({}, { get: (_, k: string) => () => (seen[k] = (seen[k] ?? 0) + 1) }) as Fx;
  return { seen, fx, all: () => Object.values(seen).reduce((a, b) => a + b, 0) };
};

describe('Living arenas', () => {
  it('every arena has its own ground, its own cracks and an answer to a blow', () => {
    for (const p of PLACES) {
      const { ground, wound, struck } = LANDS[p];
      for (const c of [ground.dust, ...ground.crumbs, wound.dark, wound.glow]) expect(c, p).toMatch(/^#[0-9a-f]{6}$/);
      expect(wound.heal, p).toBeGreaterThan(wound.cool);
      const soft = counter(),
        hard = counter();
      for (let i = 0; i < 20; i++) {
        struck(soft.fx, 1.2, 0.35);
        struck(hard.fx, 1.2, 1.6);
      }
      expect(soft.all(), p).toBeGreaterThan(0);
      expect(hard.all(), p).toBeGreaterThan(soft.all());
    }
    expect(new Set(PLACES.map((p) => LANDS[p].ground.dust)).size).toBe(PLACES.length);
  });
  it('the floor remembers the last blows and calms down', () => {
    const q = new Quake(),
      list = (q as unknown as { list: { x: number; y: number; z: number }[] }).list;
    for (let i = 0; i < list.length + 1; i++) {
      q.strike(i, 0.8);
      q.update(0.1);
    }
    expect(list.map((v) => v.x).sort()).toEqual(list.map((_, i) => i + 1)); // the oldest one made room
    q.strike(0, 0.35);
    expect(q.jolt).toBeGreaterThan(0.5); // a light step does not drown a heavy fall
    for (let i = 0; i < 120; i++) q.update(1 / 60);
    expect(q.jolt).toBeLessThan(0.01);
    q.still();
    expect(list.every((v) => v.y > 9)).toBe(true);
  });
});
