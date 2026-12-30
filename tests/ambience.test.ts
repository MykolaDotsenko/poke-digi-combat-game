import { describe, expect, it } from 'vitest';
import { ambience, bright, hueOf, warmth } from '../src/render/skin/ambience';
import { cast } from '../src/render/soles';
import { LANDS } from '../src/render/lands';

const all = Object.entries(LANDS);

describe('the light of a place on those who stand in it', () => {
  it('turns a colour without dimming it', () => {
    for (const hex of ['#a8381a', '#1a3a40', '#8fb0c8', '#ffffff', '#000000']) {
      const c = hueOf(hex, 0.5);
      expect(Math.min(...c)).toBeGreaterThan(0);
      expect(bright(c)).toBeGreaterThan(0.6);
      expect(bright(c)).toBeLessThan(1.05);
    }
    expect(hueOf('#ffffff', 1).every((v) => Math.abs(v - 1) < 0.01)).toBe(true);
  });
  it.each(all)('%s keeps the beasts readable', (_, land) => {
    const a = ambience(land.air);
    for (const c of [a.light, a.shade, a.below, a.over, a.key, a.back, a.wrap])
      for (const v of c) {
        expect(Number.isFinite(v)).toBe(true);
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThan(2.6);
      }
    // the shadow side never goes black, and the ground never outshines the sun
    expect(bright(a.shade)).toBeGreaterThan(0.65);
    expect(bright(a.below)).toBeLessThan(1.2);
    expect(Math.hypot(...a.side)).toBeCloseTo(1);
  });
  it('is not the same everywhere', () => {
    const seen = new Set(
      all.map(([, l]) =>
        ambience(l.air)
          .shade.map((v) => v.toFixed(2))
          .join(),
      ),
    );
    expect(seen.size).toBeGreaterThan(all.length - 3);
  });
  it('lets coals dye a coat, but not grass', () => {
    expect(warmth('#a8381a')).toBeGreaterThan(0.7);
    expect(warmth('#5c7a34')).toBe(0);
    expect(warmth('#8fb0c8')).toBe(0);
  });
});

describe('the dark under a foot', () => {
  const foot = { wide: 0.36, dark: 0.85 };
  it('is full on the ground, wide and pale above it, and gone in a jump', () => {
    const on = cast({ ...foot, high: 0 }),
      up = cast({ ...foot, high: 0.2 });
    expect(on).toEqual(foot);
    expect(up.wide).toBeGreaterThan(on.wide);
    expect(up.dark).toBeLessThan(on.dark);
    expect(cast({ ...foot, high: 1 }).dark).toBe(0);
    expect(cast({ ...foot, high: -0.1 })).toEqual(foot);
  });
  it('does not hang in the air when somebody falls into a ravine', () => {
    expect(cast({ ...foot, high: -0.5 }).dark).toBe(0);
  });
});
