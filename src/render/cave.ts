import * as THREE from 'three/webgpu';
import {
  attribute,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  normalView,
  positionWorld,
  sin,
  smoothstep,
  varying,
  vec3,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Kit, N } from './lands/kit';
import { ripple } from './quake';
import type { Seat } from './growth';

/** What has grown in the cave under the lake: columns of dripping clay, roots that dive in and out of the floor, lamps of mushrooms, lumps of amber. */

const AMBER: N = vec3(1.25, 0.5, 0.09),
  LAKE: N = vec3(0.1, 0.55, 0.72);

/** A body turned round its axis whose radius swells and shrinks as if it had dripped; `up` = it stands on the floor, otherwise it hangs. */
function drip(high: number, wide: number, up: boolean, rnd: () => number) {
  const pts: THREE.Vector2[] = [],
    a = rnd() * 9,
    tall = 26;
  for (let i = 0; i <= tall; i++) {
    const u = i / tall,
      thin = up ? (1 - u) ** 1.35 : (1 - u) ** 1.7,
      ring = 1 + 0.13 * Math.sin(u * 17 + a) + 0.07 * Math.sin(u * 41 + a * 2);
    pts.push(
      new THREE.Vector2(Math.max(0.004, wide * (thin * ring * 0.86 + (up ? 0.3 * Math.exp(-u * 14) : 0.4 * Math.exp(-u * 9)))), u * high),
    );
  }
  const g = new THREE.LatheGeometry(pts, 15),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      f = 1 + 0.16 * Math.sin(Math.atan2(z, x) * 3 + a + y * 0.9) + 0.08 * Math.sin(Math.atan2(z, x) * 5 + y * 2.3);
    p.setXYZ(i, x * f, y, z * f);
  }
  g.computeVertexNormals();
  return up ? g : g.rotateX(Math.PI);
}
/** Columns and teeth of clay on both sides; the farther, the taller. */
export function columns(k: Kit, rnd: () => number) {
  const list: THREE.BufferGeometry[] = [];
  const stand = (x: number, z: number, h: number, w: number) => {
    list.push(drip(h, w, true, rnd).translate(x, -0.25, z));
    // its other half comes down to meet it
    if (h > 1.5) list.push(drip(10.5 - h * (0.9 + rnd() * 0.5), w * 1.15, false, rnd).translate(x + 0.1, 11, z));
  };
  for (const [x, z, h, w] of [
    [-8.6, -6.4, 3.3, 0.72],
    [-7.3, -7.6, 1.7, 0.46],
    [9.2, -6.2, 3.7, 0.78],
    [7.7, -7.1, 1.3, 0.42],
    [-4.6, -10.6, 2.5, 0.6],
    [4.2, -11.4, 3, 0.7],
    [-12.4, -10, 4.4, 1.05],
    [13, -10.4, 4.6, 1.1],
    [-2, -14.5, 2, 0.66],
    [8.2, -14, 3.9, 0.95],
    [-8.4, -14.6, 3.6, 0.9],
  ])
    stand(x, z, h, w);
  for (let i = 0; i < 26; i++) {
    const s = i % 2 ? 1 : -1,
      z = -4.6 - rnd() * 9;
    list.push(drip(0.2 + rnd() ** 2 * 1, 0.09 + rnd() * 0.16, true, rnd).translate(s * (3.4 + rnd() * 9), -0.12, z));
  }
  const m = new THREE.MeshStandardNodeMaterial(),
    p: N = positionWorld,
    lump: N = mx_fractal_noise_float(p.mul(vec3(2.1, 0.8, 2.1)), 3),
    // layers of clay, each year another
    band: N = sin(p.y.mul(9).add(lump.mul(5)))
      .mul(0.5)
      .add(0.5),
    vein: N = smoothstep(0.06, 0, mx_noise_float(p.mul(vec3(1.1, 0.42, 1.1)).add(3)).abs()),
    edge: N = (normalView as N).z.abs().oneMinus(),
    breath: N = sin(k.t.mul(0.9).sub(p.y.mul(1.4)).add(p.x))
      .mul(0.4)
      .add(0.6);
  m.colorNode = mix(vec3(0.13, 0.09, 0.13), vec3(0.5, 0.35, 0.33), band.mul(0.55).add(lump.mul(0.4)).add(0.2)).mul(
    smoothstep(-0.2, 1.3, p.y).mul(0.4).add(0.6),
  );
  m.emissiveNode = AMBER.mul(vein.mul(breath.mul(0.42).add(ripple(k.blows, p, 1.8, 1.1).mul(1.6)))).add(LAKE.mul(edge.pow(3)).mul(0.13));
  m.roughnessNode = mix(0.34, 0.75, band);
  m.normalNode = (normalView as N).add(vec3(lump.mul(0.35), mx_noise_float(p.mul(6)).mul(0.2), 0)).normalize();
  m.envMapIntensity = 0.7;
  const o = new THREE.Mesh(mergeGeometries(list), m);
  o.castShadow = o.receiveShadow = true;
  k.g.add(o);
}

/** Roots as thick as an arm. They leave the floor, arch over it and dive back; light runs through them from one end to the other. */
export function arches(k: Kit, rnd: () => number) {
  const list: THREE.BufferGeometry[] = [];
  const arch = (x: number, z: number, long: number, high: number, w: number, turn: number) => {
    const lot = rnd(),
      pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const u = i / 8,
        s = (u - 0.5) * long,
        side = Math.sin(u * 5 + lot * 6) * 0.16 * long * 0.3;
      pts.push(
        new THREE.Vector3(
          x + Math.cos(turn) * s - Math.sin(turn) * side,
          Math.sin(u * Math.PI) ** 0.8 * high * (1 + 0.18 * Math.sin(u * 9 + lot * 5)) - 0.12,
          z + Math.sin(turn) * s + Math.cos(turn) * side,
        ),
      );
    }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, w, 9),
      { uv: q, position: p, normal: n } = g.attributes,
      at = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const u = q.getX(i),
        // knots, and two strands wound round each other
        f = w * (0.22 * Math.sin(u * 23 + lot * 9) + 0.2 * Math.sin(q.getY(i) * 12.566 + u * 26));
      p.setXYZ(i, p.getX(i) + n.getX(i) * f, p.getY(i) + n.getY(i) * f, p.getZ(i) + n.getZ(i) * f);
      at.set([u, lot], i * 2);
    }
    g.computeVertexNormals();
    g.setAttribute('at', new THREE.BufferAttribute(at, 2));
    list.push(g);
  };
  for (const [x, z, long, high, w, turn] of [
    [-6.2, -4.3, 3, 1, 0.13, 0.35],
    [-5.1, -5.1, 2.1, 0.55, 0.09, -0.5],
    [6.9, -4.6, 3.4, 1.2, 0.15, -0.3],
    [5.4, -5.4, 2.2, 0.6, 0.1, 0.6],
    [0.4, -8.4, 4.4, 0.8, 0.16, 0.12],
    [-9.4, -3, 2.6, 0.9, 0.14, 1],
    [10, -2.8, 2.8, 0.8, 0.14, -1],
    // in front of the ring they stay low
    [-7.2, 3.5, 3.2, 0.3, 0.11, 0.14],
    [-1.4, 4, 2.6, 0.17, 0.08, -0.12],
    [3.4, 3.8, 2.4, 0.22, 0.09, 0.2],
    [8.6, 3.5, 3.2, 0.32, 0.12, -0.14],
  ])
    arch(x, z, long, high, w, turn);
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.6 }),
    a: N = varying(attribute('at', 'vec2') as N),
    p: N = positionWorld,
    bark: N = mx_noise_float(p.mul(vec3(14, 5, 14)))
      .mul(0.5)
      .add(0.5),
    go: N = k.t.mul(0.16).add(a.y.mul(5)).fract().mul(1.3).sub(0.15),
    run: N = smoothstep(0.09, 0, a.x.sub(go).abs()),
    crack: N = smoothstep(0.05, 0, mx_noise_float(vec3(a.x.mul(9), p.y.mul(5), a.y.mul(31))).abs());
  m.colorNode = mix(vec3(0.085, 0.05, 0.075), vec3(0.4, 0.23, 0.17), bark);
  m.emissiveNode = AMBER.mul(
    crack
      .mul(run.mul(3).add(0.24))
      .add(run.mul(0.16))
      .add(ripple(k.blows, p, 1.8, 1).mul(crack).mul(2)),
  ).add(LAKE.mul((normalView as N).z.abs().oneMinus().pow(3)).mul(0.16));
  const o = new THREE.Mesh(mergeGeometries(list), m);
  o.castShadow = o.receiveShadow = true;
  k.g.add(o);
}

/** Mushrooms that have learnt to shine: blue as the lake above, the only cold light of the cave. A blow makes them blink. */
export function lanterns(k: Kit, seats: Seat[]) {
  const stem = new THREE.CylinderGeometry(0.05, 0.085, 1, 7, 4, true).translate(0, 0.5, 0),
    cap = new THREE.LatheGeometry(
      [
        [0, 1.2],
        [0.12, 1.18],
        [0.26, 1.1],
        [0.36, 0.96],
        [0.39, 0.84],
        [0.35, 0.85],
        [0.18, 0.93],
        [0.05, 0.95],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      14,
    ),
    parts = [stem, cap].map((g, i) => {
      g.setAttribute('cap', new THREE.Float32BufferAttribute(Array(g.attributes.position.count).fill(i), 1));
      return g;
    }),
    m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.35 }),
    is: N = attribute('cap', 'float'),
    y: N = varying((attribute('position', 'vec3') as N).y),
    p: N = positionWorld,
    under: N = smoothstep(1.0, 0.84, y),
    pulse: N = sin(k.t.mul(1.3).add(p.x.mul(1.9)).add(p.z))
      .mul(0.22)
      .add(0.8)
      .add(ripple(k.blows, p, 2, 1.2).mul(1.8)),
    spot: N = smoothstep(0.32, 0.5, mx_noise_float(p.mul(26)));
  m.colorNode = mix(vec3(0.36, 0.42, 0.5), mix(vec3(0.05, 0.2, 0.32), vec3(0.5, 0.8, 0.9), spot), is);
  m.emissiveNode = LAKE.mul(mix(y.mul(0.35), under.mul(1.5).add(spot.mul(0.7)).add(0.16), is)).mul(pulse);
  const mesh = new THREE.InstancedMesh(mergeGeometries(parts), m, seats.length),
    o = new THREE.Object3D(),
    UP = new THREE.Vector3(0, 1, 0);
  seats.forEach(({ at, up, size }, i) => {
    o.position.copy(at).addScaledVector(up, -size * 0.06);
    o.quaternion.setFromUnitVectors(UP, up.clone().lerp(UP, 0.6).normalize());
    o.rotateZ(0.2 * Math.sin(i * 2.1));
    o.scale.set(size * (0.8 + (i % 4) * 0.12), size, size * (0.8 + (i % 4) * 0.12));
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  k.lush.push((n) => (mesh.count = Math.round(seats.length * (n * 0.6 + 0.4))));
  k.g.add(mesh);
}

/** Lumps of amber half sunk in the clay, lit from inside; each keeps something dark in it. */
export function amber(k: Kit, seats: Seat[]) {
  const g = new THREE.IcosahedronGeometry(1, 2),
    q = g.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const [x, y, z] = [q.getX(i), q.getY(i), q.getZ(i)],
      f = 1 + 0.14 * Math.sin(x * 3 + 1) * Math.cos(z * 2.6) + 0.1 * Math.sin(y * 4 + x * 2);
    q.setXYZ(i, x * f, y * f * 0.82, z * f * 0.9);
  }
  g.computeVertexNormals();
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.12 }),
    p: N = positionWorld,
    face: N = (normalView as N).z.abs(),
    cloud: N = mx_fractal_noise_float(p.mul(5), 3),
    seed: N = smoothstep(0.2, 0.42, mx_noise_float(p.mul(3.3).add(5))),
    pulse: N = sin(k.t.mul(1.15).add(p.x))
      .mul(0.14)
      .add(0.86)
      .add(ripple(k.blows, p, 1.8, 1.1).mul(1.6));
  m.colorNode = vec3(0.6, 0.22, 0.03);
  m.emissiveNode = mix(vec3(0.72, 0.13, 0.008), vec3(1.5, 0.72, 0.12), face.mul(face).add(cloud.mul(0.45)))
    .mul(seed.mul(-0.75).add(1))
    .mul(pulse)
    .mul(0.85);
  m.envMapIntensity = 1.6;
  const mesh = new THREE.InstancedMesh(g, m, seats.length),
    o = new THREE.Object3D();
  seats.forEach(({ at, size }, i) => {
    o.position.copy(at);
    o.position.y += size * 0.12;
    o.rotation.set(i * 1.3, i * 2.1, i * 0.7);
    o.scale.setScalar(size);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.castShadow = true;
  mesh.computeBoundingSphere();
  k.g.add(mesh);
}
