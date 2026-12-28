import { describe, expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { berried, ledges } from '../src/render/growth';
import { dice } from '../src/render/lands/kit';

const box = () => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 2));
  m.position.set(5, 0.5, -3);
  return m;
};

describe('what grows on an arena', () => {
  it('settles only on what looks to the sky, and there where the stone stands', () => {
    const seats = ledges([box()], dice(3), 20, [0.1, 0.3]);
    expect(seats.length).toBeGreaterThan(10);
    for (const { at, up, size } of seats) {
      expect(at.y).toBeCloseTo(1);
      expect(Math.abs(at.x - 5)).toBeLessThanOrEqual(1.001);
      expect(Math.abs(at.z + 3)).toBeLessThanOrEqual(1.001);
      expect(up.y).toBeCloseTo(1);
      expect(size).toBeGreaterThanOrEqual(0.1);
      expect(size).toBeLessThanOrEqual(0.3);
    }
  });
  it('grows the same way on every visit', () => {
    const look = () => ledges([box()], dice(8), 6, [0.1, 0.2]).map(({ at }) => at.toArray());
    expect(look()).toEqual(look());
  });
  it('hangs berries into a bush without losing a leaf', () => {
    const leaves = new THREE.BoxGeometry(1, 1, 1),
      n = leaves.attributes.position.count;
    leaves.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    const full = berried(leaves, dice(5), 4),
      { position, normal, color, uv } = full.attributes;
    expect(position.count).toBeGreaterThan(36);
    for (const a of [normal, color, uv]) expect(a.count).toBe(position.count);
    expect(Array.from(position.array).every(Number.isFinite)).toBe(true);
  });
});
