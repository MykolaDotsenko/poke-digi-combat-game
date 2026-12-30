import { describe, expect, it } from 'vitest';
import { Shades, near, shut } from '../src/render/shades';

const at = (x: number, y: number, z = 0) => ({ x, y, z });
describe('shadows of a flash', () => {
  const lamp = at(0, 2, -2),
    leg = [at(0, 0, 0), 0.1, at(0, 1, 0), 0.1] as const;
  it('fall away from the light, not towards it', () => {
    expect(shut(lamp, at(0, 0, 0.6), ...leg)).toBeGreaterThan(0.9);
    expect(shut(lamp, at(0, 0, -0.6), ...leg)).toBe(0);
    expect(shut(lamp, at(1, 0, 0.6), ...leg)).toBe(0);
  });
  it('are as long as the light is low', () => {
    const p = at(0, 0, 3.4);
    expect(shut(at(0, 4, -2), p, ...leg)).toBe(0);
    expect(shut(at(0, 1.4, -2), p, ...leg)).toBeGreaterThan(0.9);
  });
  it('grow softer the farther they reach', () => {
    const edge = (z: number) => {
      let n = 0;
      for (let x = 0; x < 1.5; x += 0.005) {
        const d = shut(at(0, 1.2, -2), at(x, 0, z), ...leg);
        if (d > 0.05 && d < 0.95) n++;
      }
      return n;
    };
    expect(edge(4)).toBeGreaterThan(edge(0.4) * 1.5);
  });
  it('a body that the light touches does not put it out', () => {
    expect(shut(at(0, 0.8, 0), at(3, 0, 0), ...leg)).toBeLessThan(0.05);
  });
  it('take no more limbs than there is room for, and forget them in the next picture', () => {
    const s = new Shades();
    s.begin();
    for (let i = 0; i < 90; i++) s.add(at(i, 0), 0.1, at(i, 1), 0.1);
    s.end();
    expect(s.size).toBe(40);
    s.begin();
    s.end();
    expect(s.size).toBe(0);
  });
  it('part when two stand breast to breast, and only then', () => {
    expect(near(0.8)).toBe(1);
    expect(near(3.4)).toBe(0);
    expect(near(1.6)).toBeGreaterThan(near(2.2));
    const s = new Shades();
    s.part(-0.4, 0.6);
    expect(s.pair.value.x).toBeCloseTo(0.1);
    expect(s.pair.value.y).toBe(1);
  });
  it('of a giant come from above his back, so they end inside the ring', () => {
    const s = new Shades();
    s.part(-0.4, 0.6, true);
    const { y, z } = s.pair.value,
      back = [at(-1, 1.3, 0), 0.6, at(1, 1.3, 0), 0.6] as const;
    expect(y).toBe(0);
    expect(shut(at(0, z, -2), at(0, 0, 1), ...back)).toBeGreaterThan(0.5);
    expect(shut(at(0, z, -2), at(0, 0, 5), ...back)).toBe(0);
  });
});
