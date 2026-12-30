import { describe, expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { berries, ledges } from '../src/render/growth';
import { detailAt, slim } from '../src/render/light';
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
  it('hangs berries only into the upper leaves of a bush', () => {
    const leaves = new THREE.BoxGeometry(1, 1, 1),
      { position, normal, color, uv } = berries(leaves, dice(5), 4).attributes;
    expect(position.count).toBe(4 * 9 * 60);
    for (const a of [normal, color, uv]) expect(a.count).toBe(position.count);
    for (let i = 0; i < position.count; i++) expect(position.getY(i)).toBeGreaterThan(0.1);
  });
});

describe('how much of a thing is drawn', () => {
  it('spares what is near on a rich picture and never grows with the distance', () => {
    expect(detailAt(1, 0, 3)).toBe(0);
    expect(detailAt(1, 0, 0.2)).toBe(0);
    for (const share of [1, 0.55, 0.25])
      for (const wide of [0.3, 2])
        for (let far = 1; far < 40; far++) expect(detailAt(share, far, wide)).toBeGreaterThanOrEqual(detailAt(share, far - 1, wide));
    expect(detailAt(0.55, 0, 3)).toBe(1);
    expect(detailAt(0.25, 0, 3)).toBe(2);
  });
  it('gives every caster a plain twin that only the lamp sees, and lists that can be changed', () => {
    const g = new THREE.SphereGeometry(1, 32, 16),
      part = (n: number) => new THREE.Uint16BufferAttribute(Array.from(g.index!.array).slice(0, n), 1);
    g.userData.lists = [part(300), part(90)];
    const root = new THREE.Group(),
      o = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
    o.castShadow = true;
    root.add(o);
    const thin = slim(root),
      twin = o.children[0] as THREE.Mesh;
    expect(o.castShadow).toBe(false);
    expect(twin.castShadow).toBe(true);
    expect(twin.geometry.index!.count).toBe(90);
    thin.set(0.55);
    expect(o.geometry.index!.count).toBe(300);
    thin.set(1);
    expect(o.geometry).toBe(g);
  });
});
