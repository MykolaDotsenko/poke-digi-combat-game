import * as THREE from 'three/webgpu';
import { attribute, cross, mix, sin, smoothstep, vec3 } from 'three/tsl';
import { toView, type Kit, type N } from './lands/kit';

/** Small neighbours of the arenas: birds that sit on the ruins and flee from a heavy blow, fish that burst apart. */

/** A bird in 12 triangles: body, tail and two wings of two parts. `wing` = how far a point is from the shoulder. */
function bird() {
  const p: number[] = [],
    w: number[] = [],
    tri = (...v: [number, number, number, number][]) => {
      for (const [x, y, z, k] of v) {
        p.push(x, y, z);
        w.push(k);
      }
    };
  // body along +z, beak in front
  const nose: [number, number, number, number] = [0, 0.02, 0.62, 0],
    end: [number, number, number, number] = [0, 0.03, -0.42, 0],
    top: [number, number, number, number] = [0, 0.15, 0.12, 0],
    low: [number, number, number, number] = [0, -0.13, 0.08, 0];
  for (const s of [-1, 1]) {
    const side: [number, number, number, number] = [s * 0.13, 0.02, 0.1, 0];
    tri(nose, top, side);
    tri(nose, side, low);
    tri(end, side, top);
    tri(end, low, side);
    tri([0, 0.03, -0.3, 0], [s * 0.15, 0.03, -0.82, 0], [0, 0.03, -0.7, 0]);
    // wing: arm and hand
    tri([s * 0.08, 0.06, 0.26, 0], [s * 0.55, 0.06, 0.2, 0.5], [s * 0.08, 0.06, -0.16, 0]);
    tri([s * 0.55, 0.06, 0.2, 0.5], [s * 0.5, 0.06, -0.14, 0.46], [s * 0.08, 0.06, -0.16, 0]);
    tri([s * 0.55, 0.06, 0.2, 0.5], [s * 1.15, 0.06, -0.12, 1], [s * 0.5, 0.06, -0.14, 0.46]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('wing', new THREE.Float32BufferAttribute(w, 1));
  g.computeVertexNormals();
  return g;
}

interface One {
  home: THREE.Vector3;
  turn: number;
  size: number;
  /** seconds in the air, below 0 = it has yet to notice */
  t: number;
  long: number;
  /** the loop it flies: to the side, up, away */
  way: THREE.Vector3;
  lot: number;
}
/** Where stones offer a seat: points on top of the given meshes. */
export function perches(on: THREE.Object3D[], rnd: () => number, each = 2): THREE.Vector3[] {
  const ray = new THREE.Raycaster(),
    out: THREE.Vector3[] = [],
    box = new THREE.Box3();
  for (const o of on) {
    o.updateMatrixWorld(true);
    box.setFromObject(o);
    const c = box.getCenter(new THREE.Vector3()),
      r = Math.min(box.max.x - box.min.x, box.max.z - box.min.z) * 0.3;
    for (let i = 0; i < each; i++) {
      ray.set(new THREE.Vector3(c.x + (rnd() - 0.5) * r, box.max.y + 1, c.z + rnd() * r * 0.6), new THREE.Vector3(0, -1, 0));
      const hit = ray.intersectObject(o)[0];
      if (hit) out.push(hit.point.clone());
    }
  }
  return out;
}
/** Many small bodies, each with its own place, turn and size, and two numbers that bend it. `bend` works on the body before it is placed. */
class Crowd {
  readonly mesh: THREE.InstancedMesh;
  private at: THREE.InstancedBufferAttribute;
  private turn: THREE.InstancedBufferAttribute;
  private own: THREE.InstancedBufferAttribute;
  constructor(geo: THREE.BufferGeometry, m: THREE.MeshStandardNodeMaterial, n: number, bend: (p: N, own: N) => N) {
    const list = (size: number) => new THREE.InstancedBufferAttribute(new Float32Array(n * size), size).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('at', (this.at = list(4) as THREE.InstancedBufferAttribute));
    geo.setAttribute('turn', (this.turn = list(4) as THREE.InstancedBufferAttribute));
    geo.setAttribute('own', (this.own = list(2) as THREE.InstancedBufferAttribute));
    const at: N = attribute('at', 'vec4'),
      q: N = attribute('turn', 'vec4'),
      spin = (v: N): N => v.add(cross(q.xyz, cross(q.xyz, v).add(v.mul(q.w))).mul(2));
    m.positionNode = at.xyz.add(spin(bend(attribute('position', 'vec3'), attribute('own', 'vec2'))).mul(at.w));
    m.normalNode = toView(spin(attribute('normal', 'vec3')).normalize());
    this.mesh = new THREE.InstancedMesh(geo, m, n);
    const I = new THREE.Matrix4();
    for (let i = 0; i < n; i++) this.mesh.setMatrixAt(i, I);
    this.mesh.frustumCulled = false;
  }
  put(i: number, o: THREE.Object3D, size: number, a: number, b: number) {
    const { x, y, z } = o.position;
    this.at.setXYZW(i, x, y, z, size);
    this.turn.setXYZW(i, o.quaternion.x, o.quaternion.y, o.quaternion.z, o.quaternion.w);
    this.own.setXY(i, a, b);
  }
  done() {
    this.at.needsUpdate = this.turn.needsUpdate = this.own.needsUpdate = true;
  }
}
/** Seconds since the last call, never a leap. */
const beat = () => {
  let last = 0;
  return (time: number) => {
    const dt = Math.min(0.1, Math.max(0, time - last));
    last = time;
    return dt;
  };
};
const rgb = (c: string): N => {
  const { r, g, b } = new THREE.Color(c);
  return vec3(r, g, b);
};

/** Birds on their seats. A hard blow sends them up, the nearest first; they circle over the arena and come back. */
export function birds(k: Kit, seats: THREE.Vector3[], o: { back: string; belly: string; glow?: string; size?: number }, rnd: () => number) {
  if (!seats.length) return;
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.75 }),
    w: N = attribute('wing', 'float');
  m.colorNode = mix(rgb(o.belly), rgb(o.back), smoothstep(-0.05, 0.07, attribute('position', 'vec3').y as N)).mul(w.mul(-0.35).add(1));
  m.emissiveNode = rgb(o.glow ?? '#000000').mul(smoothstep(0.55, 1, w));
  // own.x = how high the wings are raised, own.y = how far they are spread; a folded wing lies along the back
  const crowd = new Crowd(bird(), m, seats.length, (p, own) =>
    vec3(p.x.mul(mix(1, mix(0.26, 1, own.y), smoothstep(0, 0.4, w))), p.y.add(own.x.mul(w)), p.z.sub(w.mul(own.y.oneMinus()).mul(0.5))),
  );
  const all: One[] = seats.map((home) => ({
    home,
    turn: rnd() * 6.28,
    size: (o.size ?? 0.5) * (0.85 + rnd() * 0.35),
    t: 1e9,
    long: 6,
    way: new THREE.Vector3(1, 1, 0),
    lot: rnd() * 6.28,
  }));
  const q = new THREE.Object3D(),
    to = new THREE.Vector3(),
    tick = beat(),
    place = (b: One, u: number, out: THREE.Vector3) => {
      const s = Math.sin(Math.PI * u);
      return out.set(
        b.home.x + b.way.x * s + Math.sin(Math.PI * 2 * u) * 2.6 * Math.sign(b.way.x),
        b.home.y + b.way.y * s ** 0.7,
        b.home.z + b.way.z * s,
      );
    };
  k.struck.push((x, power) => {
    if (power < 0.75) return;
    let gone = 0,
      where = 0;
    for (const b of all) {
      if (b.t < b.long) continue;
      const d = Math.abs(b.home.x - x);
      if (power < 1.4 && Math.sin(b.lot * 97 + x * 13) * 0.5 + 0.5 < d / 14) continue; // the far ones only look up
      b.t = -0.04 * d - rnd() * 0.18;
      b.long = 5.5 + rnd() * 3.5;
      gone++;
      where += b.home.x;
      b.way.set((b.home.x < x ? -1 : 1) * (1.5 + rnd() * 4), 1.6 + rnd() * 2.2, -1.5 - rnd() * 5);
    }
    if (gone) k.sign('flock', where / gone, Math.min(1, 0.3 + gone / 8));
  });
  k.live.push((time) => {
    const dt = tick(time);
    all.forEach((b, i) => {
      b.t += dt;
      if (b.t > 0 && b.t < b.long) {
        const u = b.t / b.long,
          glide = u > 0.42 && u < 0.9 && Math.sin(time * 1.3 + b.lot) > 0.25;
        place(b, u, q.position);
        place(b, Math.min(1, u + 0.012), to);
        to.y = q.position.y + (to.y - q.position.y) * 0.45;
        if (to.distanceToSquared(q.position) > 1e-6) q.lookAt(to);
        crowd.put(i, q, b.size, glide ? 0.16 : Math.sin(time * (u < 0.15 ? 34 : 21) + b.lot) * 0.85 + 0.1, 1);
      } else {
        // it looks about, and hops a little now and then
        const look = Math.floor(time * 0.7 + b.lot),
          hop = Math.sin(look * 7.7) > 0.86 ? Math.abs(Math.sin(time * 9)) * 0.05 : 0;
        q.position.copy(b.home);
        q.position.y += b.size * 0.15 + hop;
        q.rotation.set(-0.32, b.turn + Math.sin(look * 12.9) * 0.9, 0);
        crowd.put(i, q, b.size, 0, 0);
      }
    });
    crowd.done();
  });
  k.g.add(crowd.mesh);
}

/** A little fish: a body like a lens and a forked tail. */
function fish() {
  const p: number[] = [],
    ring = [
      [0.62, 0],
      [0.34, 0.17],
      [0, 0.22],
      [-0.34, 0.12],
      [-0.6, 0.03],
    ];
  for (let i = 0; i < ring.length - 1; i++) {
    const [z, r] = ring[i],
      [z1, r1] = ring[i + 1];
    for (const s of [-1, 1])
      for (const v of [-1, 1]) {
        const a = [0, v * r, z],
          b = [s * r * 0.42, 0, z],
          c = [0, v * r1, z1],
          d = [s * r1 * 0.42, 0, z1];
        p.push(...a, ...b, ...c, ...b, ...d, ...c);
      }
  }
  p.push(0, 0, -0.56, 0, 0.27, -0.96, 0, 0.03, -0.78, 0, 0, -0.56, 0, 0.03, -0.78, 0, -0.27, -0.96);
  p.push(0, 0.18, 0.14, 0, 0.36, -0.16, 0, 0.14, -0.24);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
}
/** A shoal that wanders behind the ring; a blow in the ice tears it apart, and it gathers again. */
export function shoal(k: Kit, n: number, o: { back: string; side: string; glow: string }, rnd: () => number) {
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.25, metalness: 0.35 }),
    y: N = attribute('position', 'vec3').y;
  m.colorNode = mix(rgb(o.side), rgb(o.back), smoothstep(-0.02, 0.1, y));
  m.emissiveNode = rgb(o.glow).mul(smoothstep(0.05, 0, y.abs()).mul(0.9).add(0.12));
  // own.x = beat of the tail, own.y = how hard it swims
  const crowd = new Crowd(fish(), m, n, (p, own) =>
    vec3(
      p.x.add(
        sin(own.x.add(p.z.mul(3.4)))
          .mul(smoothstep(0.4, -0.9, p.z))
          .mul(own.y),
      ),
      p.y,
      p.z,
    ),
  );
  const all = Array.from({ length: n }, () => ({
      off: new THREE.Vector3((rnd() - 0.5) * 2.6, (rnd() - 0.5) * 1.1, (rnd() - 0.5) * 1.5),
      flee: new THREE.Vector3(),
      size: 0.17 + rnd() * 0.13,
      late: rnd() * 0.12,
      lot: rnd() * 6.28,
      was: new THREE.Vector3(),
    })),
    q = new THREE.Object3D(),
    ahead = new THREE.Vector3(),
    tick = beat();
  let way = 0,
    fear = 0,
    since = 99;
  const lead = (u: number, out: THREE.Vector3) => out.set(Math.sin(u) * 6.6, 3 + Math.sin(u * 1.7) * 0.75, -6.2 + Math.cos(u) * 2.1);
  k.struck.push((x, power) => {
    if (power < 0.75) return;
    if (since > 1.5) k.sign('flock', all[0].was.x, Math.min(1, power));
    fear = Math.min(1.3, power);
    since = 0;
    for (const f of all)
      f.flee
        .set((f.was.x < x ? -1 : 1) * (0.8 + rnd() * 2) + (rnd() - 0.5) * 2, (rnd() - 0.25) * 2.2, (rnd() - 0.7) * 2.6)
        .multiplyScalar(fear);
  });
  k.live.push((time) => {
    const dt = tick(time);
    since += dt;
    fear *= Math.exp(-dt * 0.8);
    way += dt * (0.13 + fear * 0.22);
    all.forEach((f, i) => {
      // out in a flash, back at leisure
      const t = Math.max(0, since - f.late),
        far = (1 - Math.exp(-t * 7)) * Math.exp(-t * 0.55);
      lead(way + f.off.x * 0.05, q.position);
      q.position.add(f.off).addScaledVector(f.flee, far);
      q.position.y += Math.sin(time * 1.1 + f.lot) * 0.1;
      ahead.copy(q.position).sub(f.was);
      if (ahead.lengthSq() > 1e-7) q.lookAt(ahead.normalize().add(q.position));
      f.was.copy(q.position);
      crowd.put(i, q, f.size, -time * (7 + fear * 14) + f.lot, 0.13 + fear * 0.12);
    });
    crowd.done();
  });
  k.g.add(crowd.mesh);
}
