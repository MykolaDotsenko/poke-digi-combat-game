import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  attribute,
  float,
  mix,
  mx_noise_float,
  normalView,
  normalWorld,
  positionGeometry,
  positionLocal,
  sin,
  smoothstep,
  uniform,
  uv,
  vec3,
} from 'three/tsl';
import type { Shot } from '../../sim/types';
import { MM } from '../units';
import { Pack } from './pack';
import { Orb, PALETTE, hot, type N } from './pool';

const P = PALETTE.resin;
const rnd = (k: number) => (Math.random() - 0.5) * k;

/** A pine cone: scales on the golden spiral, each with its tip lifted. `uv.y` = way along the scale. */
function cone() {
  const parts: THREE.BufferGeometry[] = [],
    core = new THREE.SphereGeometry(0.62, 12, 10);
  core.scale(0.72, 1.36, 0.72);
  parts.push(core);
  const o = new THREE.Object3D();
  for (let i = 0; i < 58; i++) {
    const u = (i + 0.5) / 58,
      y = 1 - u * 1.9,
      r = 0.6 * Math.sin(Math.PI * (0.06 + 0.9 * u)) ** 0.7,
      a = i * 2.39996,
      g = new THREE.SphereGeometry(0.2, 7, 5);
    g.translate(0, 0.17, 0);
    g.scale(1.05, 1.15, 0.36);
    o.position.set(Math.cos(a) * r * 0.74, y * 0.82, Math.sin(a) * r * 0.74);
    o.rotation.set(0, Math.PI / 2 - a, 0);
    o.rotateX(0.95 - u * 0.5);
    o.scale.setScalar(0.75 + 0.55 * Math.sin(Math.PI * u));
    o.updateMatrix();
    g.applyMatrix4(o.matrix);
    parts.push(g);
  }
  const g = mergeGeometries(parts.map((p) => p.toNonIndexed()));
  const tip = new Float32Array(g.attributes.position.count),
    first = parts[0].toNonIndexed().attributes.position.count;
  for (let i = first; i < tip.length; i++) tip[i] = g.attributes.uv.getY(i);
  g.setAttribute('tip', new THREE.BufferAttribute(tip, 1));
  return g;
}
/** Wood outside, and resin that has run out between the scales. */
function coneMat() {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.55 }),
    tip: N = attribute('tip', 'float'),
    rim: N = (normalView as N).z.abs().oneMinus().clamp(0, 1),
    grain: N = mx_noise_float((positionGeometry as N).mul(vec3(9, 26, 9)));
  m.colorNode = mix(vec3(0.09, 0.035, 0.02), vec3(0.52, 0.25, 0.1), smoothstep(0.25, 0.85, tip)).mul(grain.mul(0.25).add(1));
  m.emissiveNode = vec3(1.5, 0.62, 0.08)
    .mul(
      smoothstep(0.62, 0.98, tip)
        .mul(0.55)
        .add(smoothstep(0.3, 0, tip).mul(0.5)),
    )
    .add(vec3(1, 0.6, 0.2).mul(rim.pow(3)).mul(0.5));
  return m;
}
/** Amber: dark where it is deep, burning at the rim, a hard white point on top. */
function amberMat() {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.12 }),
    n: N = normalView,
    rim: N = n.z.abs().oneMinus().clamp(0, 1),
    q: N = mx_noise_float((positionLocal as N).mul(7));
  m.colorNode = mix(vec3(0.62, 0.2, 0.02), vec3(1, 0.62, 0.12), rim.add(q.mul(0.2)));
  m.emissiveNode = mix(vec3(0.34, 0.09, 0.005), vec3(1.5, 0.72, 0.12), rim.pow(1.6)).add(
    vec3(1, 0.94, 0.78)
      .mul(smoothstep(0.93, 0.98, (normalWorld as N).dot(vec3(-0.36, 0.86, 0.36))))
      .mul(1.6),
  );
  return m;
}
interface Column {
  m: THREE.Mesh;
  left: number;
}

/** What comes out of a pine: cones, drops, amber; and the trunk of the Oak, for as long as somebody runs up it. */
export class Resin extends Pack {
  private pine?: { g: THREE.BufferGeometry; m: THREE.Material };
  private lumps?: THREE.InstancedMesh;
  private clung = [0, 0];
  private oak?: Column;
  private drop = new THREE.Object3D();
  /** Drops that fall and leave a thread behind them. */
  drip(x: number, y: number, n: number, v = 1) {
    for (let i = 0; i < n; i++)
      this.streak.add(hot(i % 3 ? P.mid : P.core, 1.15), {
        x: x + rnd(0.35),
        y: y + rnd(0.35),
        z: 0.35 + rnd(0.5),
        vx: rnd(2.4 * v),
        vy: 0.4 * v + Math.random() * 1.6 * v,
        g: 11,
        life: 0.3 + Math.random() * 0.35,
        size: 0.022 + Math.random() * 0.03,
        long: 0.35,
      });
  }
  /** Struck hard, it is a stone after all. */
  amber(x: number, y: number, n: number, dir: number, v = 6) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28,
        s = v * (0.3 + Math.random() * 0.8);
      this.rock.add(hot(['#ff9a1e', '#ffc65a', '#d9620c'][i % 3], 1.5), {
        x: x + Math.cos(a) * 0.2,
        y: y + Math.sin(a) * 0.3,
        z: 0.4 + rnd(0.6),
        vx: Math.cos(a) * s * 0.8 + dir * v * 0.45,
        vy: Math.sin(a) * s * 0.7 + 2.4,
        vz: rnd(3),
        g: 14,
        drag: 0.98,
        life: 0.5 + Math.random() * 0.7,
        size: 0.03 + Math.random() * 0.06,
        spin: rnd(24),
        bounce: true,
      });
    }
    for (let i = 0; i < n; i++)
      this.streak.add(hot(i % 2 ? P.mid : P.core, 1.6), {
        x,
        y,
        z: 0.8,
        vx: rnd(2 * v) + dir * v * 0.6,
        vy: rnd(1.6 * v) + 1,
        g: 7,
        drag: 0.93,
        life: 0.24 + Math.random() * 0.3,
        size: 0.02 + Math.random() * 0.03,
        long: 0.6,
      });
  }
  /** Needles: green, light, and in no hurry. */
  needles(x: number, y: number, n: number, v: number, dir = 0) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28,
        s = v * (0.3 + Math.random() * 0.8);
      this.streak.add(new THREE.Color(['#3f7a3c', '#5f9c4a', '#8ec465', '#ffd070'][Math.floor(Math.random() * 4)]), {
        x: x + rnd(0.5),
        y: y + rnd(0.6),
        z: 0.2 + rnd(1),
        vx: Math.cos(a) * s * 0.7 + dir * v * 0.5,
        vy: Math.sin(a) * s * 0.6 + 0.6,
        g: 1.6,
        drag: 0.94,
        life: 0.5 + Math.random() * 0.7,
        size: 0.011 + Math.random() * 0.007,
        long: 2.2,
      });
    }
  }
  /** Resin round the feet of fighter `i`; `k` 0..1 = how much of it is left. Asked for every tick it is there. */
  gummed(i: number, x: number, y: number, k: number) {
    const m = (this.lumps ??= this.puddle());
    this.clung[i] = 3;
    const t = this.time.value;
    for (let n = 0; n < 9; n++) {
      const a = n * 2.4 + i,
        r = 0.12 + (n % 3) * 0.13,
        high = n < 4,
        s = (high ? 0.055 : 0.085) * (0.45 + 0.55 * k) * (1 + 0.08 * Math.sin(t * 4 + n * 1.7));
      this.drop.position.set(x + Math.cos(a) * r * 1.5, high ? y + 0.12 + n * 0.075 : 0.02, 0.22 + Math.sin(a) * r);
      this.drop.rotation.set(0, a, 0);
      this.drop.scale.set(s * (high ? 0.8 : 1.9), s * (high ? 1.5 : 0.42), s * (high ? 0.8 : 1.5));
      this.drop.updateMatrix();
      m.setMatrixAt(i * 9 + n, this.drop.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }
  private puddle() {
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), amberMat(), 18);
    m.frustumCulled = false;
    this.drop.scale.setScalar(0);
    this.drop.updateMatrix();
    for (let i = 0; i < 18; i++) m.setMatrixAt(i, this.drop.matrix);
    this.group.add(m);
    return m;
  }
  /** The Oak comes for a moment: a trunk of light, `on` 0..1, with resin running up it. */
  trunk(x: number, on: number, r = 0.62) {
    if (!this.oak) {
      const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }),
        o: N = uniform(0),
        u: N = uv(),
        rim: N = (normalView as N).z.abs(),
        q: N = vec3(u.x.mul(18), u.y.mul(16).sub(this.time.mul(0.3)), 0),
        crack: N = smoothstep(0.16, 0.02, mx_noise_float(q.add(mx_noise_float(q.mul(0.5)).mul(1.4))).abs()),
        run: N = sin(
          u.y
            .mul(46)
            .sub(this.time.mul(13))
            .add(mx_noise_float(vec3(u.x.mul(9), 0, 1)).mul(9)),
        )
          .mul(0.5)
          .add(0.5)
          .pow(5);
      m.colorNode = mix(vec3(0.42, 0.13, 0.03), vec3(1.5, 0.78, 0.2), crack).add(vec3(1.4, 1.05, 0.5).mul(run).mul(crack).mul(1.2));
      m.opacityNode = o
        .mul(crack.mul(0.62).add(0.12))
        .mul(smoothstep(0, 0.35, rim))
        .mul(smoothstep(1, 0.55, u.y))
        .mul(float(1).sub(smoothstep(0.04, 0, u.y).mul(0.6)));
      m.userData.o = o;
      const g = new THREE.CylinderGeometry(0.86, 1.3, 11, 40, 1, true);
      g.translate(0, 5.5, 0);
      this.oak = { m: new THREE.Mesh(g, m), left: 0 };
      this.oak.m.frustumCulled = false;
      this.group.add(this.oak.m);
    }
    const { m } = this.oak;
    this.oak.left = 3;
    m.visible = on > 0.01;
    m.position.set(x, 0, 0);
    m.scale.set(r, 1, r);
    m.rotation.y = this.time.value * 0.4;
    (m.material as THREE.Material).userData.o.value = on;
  }
  protected harden(dt: number) {
    if (this.oak && this.oak.left > 0 && (this.oak.left -= dt * 60) <= 0) this.oak.m.visible = false;
    this.clung.forEach((c, i) => {
      if (c <= 0) return;
      this.clung[i] = c - dt * 60;
      if (this.clung[i] > 0) return;
      this.drop.scale.setScalar(0);
      this.drop.updateMatrix();
      for (let n = 0; n < 9; n++) this.lumps!.setMatrixAt(i * 9 + n, this.drop.matrix);
      this.lumps!.instanceMatrix.needsUpdate = true;
    });
  }
  /** What she throws. */
  protected coneShot(s: Shot): Orb {
    const o = new Orb(),
      p = (this.pine ??= { g: cone(), m: coneMat() }),
      m = new THREE.Mesh(p.g, p.m),
      side = Math.sign(s.vx) || 1,
      big = s.r * MM * (s.vy ? 0.95 : 0.98);
    m.scale.setScalar(big);
    m.castShadow = true;
    o.group.add(m);
    const lamp = new THREE.PointLight(P.mid, 9, 5, 1.8);
    lamp.position.z = 0.6;
    o.group.add(lamp);
    let n = 0;
    o.live = () => {
      n++;
      m.rotation.set(0.5, n * 0.1, -side * n * 0.34);
      if (n % 2 === 0) this.drip((s.x - side * s.r * 0.5) * MM, s.y * MM, 1, 0.5);
    };
    this.group.add(o.group);
    return o;
  }
}
