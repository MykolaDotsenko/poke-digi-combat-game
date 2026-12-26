import * as THREE from 'three/webgpu';
import { abs, float, mix, mx_noise_float, smoothstep, uniform, uv, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** What people have left in the meadows and what is simple enough to be made on the spot: masts, wires, soft lights. */

type N = any;
export const glow = () =>
  new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
/** Soft round light. */
export const halo = (tint: string, k: N) => {
  const m = glow(),
    d: N = uv().sub(0.5).length().mul(2);
  m.colorNode = (uniform(new THREE.Color(tint)) as N).mul(1.3);
  m.opacityNode = smoothstep(1, 0, d).pow(2.4).mul(k);
  return m;
};
/** Bars and wires get the two lists that `stuff` reads: what they are made of, and their colour. */
export function dressed(g: THREE.BufferGeometry, kind: number, tint: string) {
  const n = g.attributes.position.count,
    c = new THREE.Color(tint);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [0, 1 - kind]).flat(), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
  return g.index ? g.toNonIndexed() : g;
}
/** A mast of the dead weather network: four legs, two arms, and porcelain that still catches the light. */
export function pylon() {
  const all: THREE.BufferGeometry[] = [],
    a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    up = new THREE.Vector3(0, 1, 0);
  const bar = (p: number[], q: number[], r = 0.045, tint = '#6d6a74') => {
    a.set(p[0], p[1], p[2]);
    b.set(q[0], q[1], q[2]);
    const g = new THREE.BoxGeometry(r * 2, a.distanceTo(b), r * 2),
      m = new THREE.Matrix4().compose(
        a.clone().add(b).multiplyScalar(0.5),
        new THREE.Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize()),
        new THREE.Vector3(1, 1, 1),
      );
    all.push(dressed(g.applyMatrix4(m), 2, tint));
  };
  const H = 9.6,
    half = (y: number) => 0.85 - 0.066 * y;
  for (const [sx, sz] of [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ])
    bar([sx * half(0), -0.6, sz * half(0)], [sx * half(H), H, sz * half(H)], 0.055);
  for (let y = 0.4, s = 1; y < H - 1; y += 1.35, s = -s) {
    const p = half(y),
      q = half(y + 1.35);
    for (const z of [-1, 1]) bar([s * p, y, z * p], [-s * q, y + 1.35, z * q], 0.026, '#8a5a40');
    for (const x of [-1, 1]) bar([x * p, y, s * p], [x * q, y + 1.35, -s * q], 0.026, '#7a5444');
  }
  for (const [y, w] of [
    [7.1, 2.3],
    [8.8, 1.7],
  ])
    for (const s of [-1, 1]) {
      bar([0, y, 0], [0, y + 0.12, s * w], 0.05);
      bar([0, y - 0.55, 0], [0, y + 0.1, s * w], 0.03, '#8a5a40');
      for (let i = 0; i < 3; i++) {
        const g = new THREE.CylinderGeometry(0.1, 0.13, 0.07, 10).translate(0, y - 0.05 - i * 0.1, s * w);
        all.push(dressed(g, 1, '#8fd8cc'));
      }
    }
  return mergeGeometries(all)!;
}
/** What hangs between two masts. */
export const cord = (a: THREE.Vector3, b: THREE.Vector3, sag: number, r = 0.018) =>
  dressed(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(
        Array.from({ length: 9 }, (_, i) => {
          const u = i / 8;
          return a
            .clone()
            .lerp(b, u)
            .setY(a.y + (b.y - a.y) * u - sag * 4 * u * (1 - u));
        }),
      ),
      18,
      r,
      5,
    ),
    1,
    '#23242e',
  );
/** Lightning that runs along a cable `w` metres long; `k` = how strong it is now. */
export function spark(w: number, shift: number, time: N, k: N) {
  const m = glow(),
    u: N = uv(),
    t: N = time,
    id = float(shift);
  const line = (f: number, v: number): N => {
    const h: N = mx_noise_float(vec3(u.x.mul(w * 2.6), t.mul(v).add(f), id))
      .mul(0.36)
      .mul(k)
      .add(0.16);
    return smoothstep(0.055, 0, abs(u.y.sub(h)));
  };
  const all: N = line(1, 9).add(line(5, 13)).add(line(9, 7).mul(0.8));
  m.colorNode = mix(vec3(0.3, 1, 0.9), vec3(1.2, 1.4, 1.5), all.clamp(0, 1).pow(3)).mul(1.4);
  m.opacityNode = all
    .add(smoothstep(0.6, 0, u.y).mul(0.3))
    .mul(k)
    .mul(smoothstep(0, 0.05, u.x).mul(smoothstep(1, 0.95, u.x)))
    .clamp(0, 1);
  return m;
}
/** Gives back the memory of everything under `g`. */
export function release(g: THREE.Object3D) {
  const seen = new Set<{ dispose(): void }>();
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    seen.add(m.geometry);
    seen.add(m.material as THREE.Material);
  });
  for (const s of seen) s.dispose();
}
