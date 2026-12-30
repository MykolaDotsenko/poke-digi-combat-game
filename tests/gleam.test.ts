import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { Gleams, SLOTS, fade, heads } from '../src/render/gleam';
import { PALETTE, lightOf } from '../src/render/fx/pool';

const strength = (g: Gleams, i: number) => Math.max(...(g.hue[i].value as THREE.Vector3).toArray());
const lit = (g: Gleams) => g.hue.filter((_, i) => strength(g, i) > 0).length;
const blow = { c: '#ff8000', power: 1, reach: 4 };

describe('light of blows', () => {
  it('is brightest at once and goes out by itself', () => {
    const g = new Gleams();
    g.burst(0, 1, blow, 0.3);
    g.update(0.1);
    const first = strength(g, 0);
    g.update(0.1);
    const second = strength(g, 0);
    expect(first).toBeCloseTo(1, 5);
    expect(second).toBeLessThan(first);
    for (let i = 0; i < 4; i++) g.update(0.1);
    expect(lit(g)).toBe(0);
    expect(g.any.value).toBe(0);
    expect(g.dusk.value).toBe(0);
    expect(fade(0.3, 0.3)).toBe(0);
  });
  it('keeps the colour, however bright the flare was painted', () => {
    const g = new Gleams();
    g.burst(0, 1, { ...blow, c: new THREE.Color(3, 1.5, 0) });
    g.update(0);
    expect(g.hue[0].value.toArray()).toEqual([1, 0.5, 0]);
  });
  it('gathers flares of one place into one light, and lets a weak one not dim a strong one', () => {
    const g = new Gleams();
    g.burst(0, 1, blow);
    g.burst(0.2, 1.1, { ...blow, power: 0.2 });
    g.update(0);
    expect(lit(g)).toBe(1);
    expect(strength(g, 0)).toBeCloseTo(1, 5);
  });
  it('shows the strongest when there are too many', () => {
    const g = new Gleams();
    for (let i = 0; i < 30; i++) g.burst(i * 2, 1, { ...blow, power: 0.1 + (i % 10) * 0.1 });
    g.update(0);
    expect(lit(g)).toBe(SLOTS);
    expect(strength(g, 0)).toBeGreaterThan(0.9);
  });
  it('follows what flies and forgets it soon after it is gone', () => {
    const g = new Gleams(),
      shot = {};
    for (let i = 0; i < 20; i++) {
      g.hold(shot, i, 1, blow);
      g.update(0.016);
    }
    expect(lit(g)).toBe(1);
    expect(g.at[0].value.x).toBe(19);
    for (let i = 0; i < 12; i++) g.update(0.016);
    expect(lit(g)).toBe(0);
  });
  it('is calmer for those who asked for calm', () => {
    const g = new Gleams();
    g.limit = 0.4;
    g.burst(0, 1, { ...blow, power: 3 });
    g.update(0);
    expect(strength(g, 0)).toBeLessThanOrEqual(1.6 * 0.4 + 1e-6);
    expect(g.dusk.value).toBeLessThanOrEqual(0.4);
  });
  it('leaves nothing behind in the next arena', () => {
    const g = new Gleams();
    g.burst(0, 1, blow);
    g.hold('shot', 0, 1, blow);
    g.clear();
    expect(lit(g)).toBe(0);
  });
  // A lamp of three.js in an effect changes every program on the set, and the picture stops while they are built anew.
  it('no effect carries a lamp of its own', () => {
    for (const f of readdirSync('src/render/fx'))
      expect(readFileSync(`src/render/fx/${f}`, 'utf8'), f).not.toMatch(/new THREE\.(Point|Spot)Light/);
  });
});

describe('colour of the light on others', () => {
  it('is that of the element: no pink from orange and blue', () => {
    for (const [name, p] of Object.entries(PALETTE)) {
      const hue = (c: THREE.Color) => c.getHSL({ h: 0, s: 0, l: 0 }).h,
        off = Math.abs(hue(lightOf(p)) - hue(new THREE.Color(p.mid)));
      expect(Math.min(off, 1 - off), name).toBeLessThan(0.09);
    }
  });
});

describe('faces in the light of a flash', () => {
  it('there is a place for both fighters and the third, and nobody is there at first', () => {
    expect(heads).toHaveLength(3);
    for (const h of heads) {
      expect(h.value.w).toBeLessThan(0.02);
      expect(h.value.y).toBeLessThan(0);
    }
  });
});
