import * as THREE from 'three/webgpu';
import { LEVEL } from './river';
import type { Parts } from './stuff';
import type { Line, Waters } from './terrain';

/** The bridge itself: beams of viburnum that burn and do not burn away, laid along the line one walks on. */

/** Metres of one piece of the deck, and where its rail stands. */
const PIECE = 4,
  RAIL = -1.95;
/** Unbroken stretches of the line inside of its bridges, straight ones only: x and height of both ends. */
export function stretches(line: Line, decks: NonNullable<Waters['decks']>) {
  const all: [a: number, p: number, b: number, q: number][] = [];
  for (let i = 1; i < line.length; i++) {
    const [a, p] = line[i - 1],
      [b, q] = line[i];
    if (b > a && Math.min(p, q) > -5 && decks.some(([from, to]) => a >= from && b <= to)) all.push([a, p, b, q]);
  }
  return all;
}
/** Builds every stretch: planks, rail, chains and the piers that stand in the river. */
export function span(
  things: Parts,
  mat: THREE.Material,
  runs: ReturnType<typeof stretches>,
  free: readonly (readonly [number, number])[] = [],
) {
  const g = new THREE.Group(),
    lists = new Map<string, THREE.Matrix4[]>(),
    o = new THREE.Object3D();
  const put = (name: string, x: number, y: number, z: number, turn = 0, tilt = 0, sx = 1, sy = 1) => {
    o.position.set(x, y, z);
    o.rotation.set(0, turn, tilt);
    o.scale.set(sx, sy, 1);
    o.updateMatrix();
    if (!lists.has(name)) lists.set(name, []);
    lists.get(name)!.push(o.matrix.clone());
  };
  let step = 0;
  for (const [a, p, b, q] of runs) {
    const n = Math.max(1, Math.round((b - a) / PIECE)),
      long = (b - a) / n,
      tilt = Math.atan2(q - p, b - a);
    for (let i = 0; i <= n; i++) {
      const x = a + long * i,
        y = p + ((q - p) * i) / n;
      if (i < n) {
        put('deck', x + long / 2, y + (q - p) / n / 2, 0, step % 2 ? Math.PI : 0, step % 2 ? -tilt : tilt, long / PIECE / Math.cos(tilt));
        if (!free.some(([c, d]) => x + long > c && x < d)) put('chain', x, y + 0.98, RAIL, 0, tilt, long / PIECE);
        step++;
      }
      if (!free.some(([c, d]) => x > c && x < d)) put('post', x, y, RAIL);
      // a broken end needs a pier as much as the middle does
      if (i % 2 === 0 || i === n)
        put('pier', x + (i === 0 ? 0.6 : i === n ? -0.6 : 0), y, 0, 0, 0, 1, Math.max(0.6, (y - LEVEL + 0.6) / 8.6));
    }
  }
  // parts of the same kind are drawn together, but only as far as one can see: every sixty metres begins a new bundle
  for (const [name, all] of lists) {
    const bundles = new Map<number, THREE.Matrix4[]>();
    for (const m of all) {
      const k = Math.floor(m.elements[12] / 60);
      if (!bundles.has(k)) bundles.set(k, []);
      bundles.get(k)!.push(m);
    }
    for (const list of bundles.values()) {
      const mesh = new THREE.InstancedMesh(things.get(name)!, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.castShadow = name !== 'pier';
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      g.add(mesh);
    }
  }
  return g;
}
