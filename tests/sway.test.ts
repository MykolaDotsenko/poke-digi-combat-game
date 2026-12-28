import { describe, expect, it } from 'vitest';
import { Vector4 } from 'three/webgpu';
import { SPEED, gust } from '../src/render/quake';
import { PLANTS } from '../src/render/quest/stuff';

/** A heavy blow at the middle of the ring; `s` = seconds since. */
const blow = (s: number, power = 1) => new Vector4(0, s, power, 0);
/** When the front of the gust reaches a tree so far away. */
const when = (d: number) => d / (SPEED * 1.15);

describe('Trees and blows', () => {
  it('bow away from the blow, on both sides', () => {
    expect(gust(blow(when(5)), 5, 0)[0]).toBeGreaterThan(0.2);
    expect(gust(blow(when(5)), -5, 0)[0]).toBeLessThan(-0.2);
    expect(gust(blow(when(5)), 0, -5)[1]).toBeLessThan(-0.2);
  });
  it('do not feel it before it comes, long after, or far away', () => {
    expect(Math.abs(gust(blow(0), 6, 0)[0])).toBeLessThan(1e-6);
    expect(Math.abs(gust(blow(3), 6, 0)[0])).toBeLessThan(1e-6);
    expect(Math.abs(gust(blow(when(14)), 14, 0)[0])).toBeLessThan(1e-6);
  });
  it('bow deeper to a stronger blow', () => {
    expect(gust(blow(when(5), 1), 5, 0)[0]).toBeGreaterThan(gust(blow(when(5), 0.4), 5, 0)[0]);
  });
  it('only things with a root sway', () => {
    for (const n of ['pine', 'oak', 'birch', 'pear']) expect(PLANTS.test(n)).toBe(true);
    for (const n of ['idol', 'log', 'tower', 'stack', 'fence']) expect(PLANTS.test(n)).toBe(false);
  });
});
