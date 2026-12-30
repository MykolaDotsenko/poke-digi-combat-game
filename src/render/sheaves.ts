import * as THREE from 'three/webgpu';
import { attribute, mix, mx_noise_float, positionLocal, sin, smoothstep, varying, vec3 } from 'three/tsl';
import type { Kit, N } from './lands/kit';

/** Sheaves of the last harvest, tied by hand and left standing on the field of the meadows. */

/** One sheaf: straws that lean together at the band and open into ears above it. `at` = how far along the straw, its own number, 1 = the band. */
function sheaf(rnd: () => number) {
  const p: number[] = [],
    n: number[] = [],
    at: number[] = [];
  const quad = (a: THREE.Vector3, b: THREE.Vector3, w0: number, w1: number, u0: number, u1: number, lot: number, out: THREE.Vector3) => {
    const side = new THREE.Vector3(-out.z, 0, out.x);
    for (const [q, s, w, u] of [
      [a, -1, w0, u0],
      [a, 1, w0, u0],
      [b, 1, w1, u1],
      [a, -1, w0, u0],
      [b, 1, w1, u1],
      [b, -1, w1, u1],
    ] as [THREE.Vector3, number, number, number][]) {
      p.push(q.x + side.x * s * w, q.y, q.z + side.z * s * w);
      n.push(out.x * 0.86, 0.5, out.z * 0.86);
      at.push(u, lot, 0);
    }
  };
  const ring = (a: number, r: number, y: number) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
  for (let i = 0; i < 190; i++) {
    const a = rnd() * 6.283,
      lot = rnd(),
      deep = 0.55 + 0.45 * Math.sqrt(rnd()),
      out = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)),
      twist = a + (rnd() - 0.5) * 0.5,
      top = 1.18 + rnd() * 0.24,
      foot = ring(a, 0.36 * deep, 0),
      band = ring(a + 0.06, 0.17 * deep, 0.7),
      open = ring(twist, 0.3 * deep, top),
      ear = ring(twist + 0.05, 0.47 * deep, top + 0.1 - deep * 0.13);
    quad(foot, band, 0.016, 0.014, 0, 0.5, lot, out);
    quad(band, open, 0.014, 0.012, 0.5, 0.85, lot, out);
    quad(open, ear, 0.032, 0.008, 0.86, 1, lot, out);
  }
  const tie = new THREE.TorusGeometry(0.175, 0.034, 6, 18)
    .rotateX(Math.PI / 2)
    .translate(0, 0.7, 0)
    .toNonIndexed();
  for (let i = 0; i < tie.attributes.position.count; i++) {
    p.push(tie.attributes.position.getX(i), tie.attributes.position.getY(i), tie.attributes.position.getZ(i));
    n.push(tie.attributes.normal.getX(i), tie.attributes.normal.getY(i), tie.attributes.normal.getZ(i));
    at.push(0.5, 0.5, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('at', new THREE.Float32BufferAttribute(at, 3));
  return g;
}
/** Where they stand: three and three together, as reapers leave them. */
const STOOKS: [x: number, z: number, size: number][] = [
  [-3.3, -8.2, 1.15],
  [2.6, -8.9, 1.15],
  [9.6, -8.4, 1.1],
  [-9.9, -8.8, 1.15],
  [0.2, -13.2, 1.3],
];
export function sheaves(k: Kit, height: (x: number, z: number) => number, rnd: () => number) {
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.75 }),
    at: N = varying(attribute('at', 'vec3') as N),
    q: N = positionLocal,
    y: N = attribute('position', 'vec3').y;
  m.positionNode = q.add(vec3(sin(k.t.mul(1.6).add(q.x.mul(2))).mul(0.03), 0, 0).mul(smoothstep(0.8, 1.4, y)));
  const straw: N = mix(vec3(0.42, 0.25, 0.07), vec3(1.05, 0.78, 0.3), smoothstep(-0.2, 0.8, at.x.add(at.y.sub(0.5).mul(0.5))));
  m.colorNode = mix(straw.mul(mx_noise_float(q.mul(4)).mul(0.2).add(1)), vec3(0.62, 0.045, 0.04), at.z);
  // the low sun shines through the straws
  m.emissiveNode = straw
    .mul(at.z.oneMinus())
    .mul(smoothstep(0.2, 1.4, y))
    .mul(0.4);
  m.envMapIntensity = 0.4;
  const spots: [number, number, number][] = STOOKS.flatMap(([x, z, s]) =>
      [0, 1, 2].map((i): [number, number, number] => {
        const a = i * 2.094 + x;
        return [x + Math.cos(a) * 0.52 * s, z + Math.sin(a) * 0.42 * s, s * (0.92 + rnd() * 0.16)];
      }),
    ),
    mesh = new THREE.InstancedMesh(sheaf(rnd), m, spots.length),
    o = new THREE.Object3D();
  spots.forEach(([x, z, s], i) => {
    o.position.set(x, height(x, z) - 0.04, z);
    // they lean on one another
    const a = (i % 3) * 2.094 + STOOKS[Math.floor(i / 3)][0];
    o.rotation.set(-Math.sin(a) * 0.14, i, Math.cos(a) * 0.14);
    o.scale.setScalar(s);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  k.g.add(mesh);
}
