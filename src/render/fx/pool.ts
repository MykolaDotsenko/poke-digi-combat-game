import type { Glow } from '../gleam';
import {
  attribute,
  float,
  instanceIndex,
  length,
  materialColor,
  mix,
  mx_fractal_noise_float,
  smoothstep,
  uniform,
  uv,
  vec3,
} from 'three/tsl';
import * as THREE from 'three/webgpu';
import type { Element } from '../../sim/types';

/** Building blocks of the effects: pools of particles, ribbons behind fast limbs, burning and glowing materials. */

export type N = any;
export const clock: N = uniform(0);
export const glowMat = (o: THREE.MeshBasicNodeMaterialParameters = {}) =>
  new THREE.MeshBasicNodeMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    ...o,
  });
/** Sprite materials: turbulent fire, a soft spark, lit smoke. */
export const fireMat = () => {
  const m = glowMat({ blending: THREE.NormalBlending }),
    u: N = uv(),
    id: N = float(instanceIndex).mul(1.73);
  const n: N = mx_fractal_noise_float(vec3(u.x.mul(3.6).add(id), u.y.mul(1.9).sub(clock.mul(2.9)), id), 4),
    x: N = u.x.sub(0.5).mul(2).add(n.mul(u.y).mul(0.5)),
    y: N = u.y;
  const d: N = x.abs().mul(y.mul(1.5).add(1.0)).add(y.sub(0.3).abs().mul(1.15)).sub(n.mul(0.55)),
    edge: N = smoothstep(0, 0.2, y)
      .mul(smoothstep(1, 0.7, y))
      .mul(smoothstep(1, 0.7, u.x.sub(0.5).mul(2).abs()));
  const q: N = smoothstep(0.7, 0.0, d);
  m.opacityNode = smoothstep(0.9, 0.15, d).mul(edge).mul(0.95);
  m.colorNode = vec3(q.mul(1.5).add(0.7), q.mul(1.9).add(0.3), q.mul(1.5).add(0.12));
  return m;
};
export const sparkMat = () => {
  const m = glowMat(),
    d: N = length(uv().sub(0.5)).mul(2);
  m.opacityNode = smoothstep(1, 0, d);
  m.colorNode = vec3(1, 1, 1).mul(smoothstep(0.6, 0, d).mul(2).add(0.6));
  return m;
};
export const smokeMat = () => {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }),
    u: N = uv(),
    id: N = float(instanceIndex).mul(2.31);
  const n: N = mx_fractal_noise_float(vec3(u.mul(2.6), id.add(clock.mul(0.5))), 3)
      .mul(0.5)
      .add(0.5),
    d: N = length(u.sub(0.5)).mul(2);
  m.opacityNode = smoothstep(1, 0.15, d.add(n.mul(0.6).sub(0.25))).mul(0.42);
  m.colorNode = vec3(1, 1, 1).mul(n.mul(0.7).add(u.y.mul(0.5)).add(0.25));
  return m;
};

export const hot = (c: THREE.ColorRepresentation, k = 1) => new THREE.Color(c).multiplyScalar(k);
export const PALETTE: Record<Element, { core: string; mid: string; deep: string }> = {
  storm: { core: '#f2fffb', mid: '#4dffc3', deep: '#7b5cff' },
  ember: { core: '#fff6cf', mid: '#ffa22e', deep: '#ff4326' },
  frost: { core: '#ffffff', mid: '#8fdcff', deep: '#4a7dff' },
  hum: { core: '#fff3fa', mid: '#ff9fd2', deep: '#b06bff' },
  thunder: { core: '#fffbe6', mid: '#ffe27a', deep: '#5a55e0' },
  root: { core: '#f8ffd8', mid: '#b6ee5c', deep: '#3f8f3a' },
  sun: { core: '#fffdf0', mid: '#ffd04a', deep: '#ff8a1e' },
  thread: { core: '#fff4e0', mid: '#ff5a78', deep: '#c01c4a' },
  forge: { core: '#fff6d8', mid: '#ff8a3c', deep: '#5a5ea8' },
  pack: { core: '#f4f7ff', mid: '#9db8ff', deep: '#34406e' },
  honey: { core: '#fff8dc', mid: '#ffc23a', deep: '#c26a12' },
  resin: { core: '#fff3c8', mid: '#ffb02e', deep: '#c4520e' },
  hush: { core: '#fbfaff', mid: '#c3bcff', deep: '#5a4bb8' },
  amber: { core: '#fff4d0', mid: '#ffb43c', deep: '#c0581e' },
  void: { core: '#f2fbff', mid: '#9fd8e6', deep: '#3a5a94' },
};
/** The light an element throws on others: fuller in colour than its flash, which is nearly white. Where its dark tone is of another colour, the two are not mixed: orange and blue only make pink. */
export function lightOf({ mid, deep }: { mid: string; deep: string }) {
  const c = new THREE.Color(mid),
    d = new THREE.Color(deep),
    a = c.getHSL({ h: 0, s: 0, l: 0 }),
    b = d.getHSL({ h: 0, s: 0, l: 0 }),
    off = Math.abs(a.h - b.h);
  return Math.min(off, 1 - off) < 0.13 ? c.lerp(d, 0.38) : c.setHSL(a.h, Math.min(1, a.s * 1.15 + 0.05), a.l * 0.86);
}
/** What crumbles off when one of them breaks out of its old shape. */
export const SOIL: Record<Element, string> = {
  storm: '#59466f',
  ember: '#6b3a20',
  frost: '#5b7796',
  hum: '#7d5468',
  thunder: '#7a5a34',
  root: '#7a5a34',
  sun: '#7a5a34',
  thread: '#7a5a34',
  forge: '#5a4a52',
  pack: '#3d4668',
  resin: '#4a3b2e',
  honey: '#4f3a26',
  hush: '#565a7c',
  amber: '#6b3a20',
  void: '#3f5a68',
};
/** What sinks around it afterwards: often this, seldom that. */
export const DOWN: Record<Element, readonly [string, string]> = {
  storm: ['#9affe0', '#c9b8ff'],
  ember: ['#ffb347', '#ff6a24'],
  frost: ['#bfe8ff', '#ffd2c4'],
  hum: ['#ffc4e2', '#d3ecff'],
  thunder: ['#ffe9a8', '#fff8e2'],
  root: ['#c4f07a', '#f4ffd8'],
  sun: ['#ffe9a8', '#fff8e2'],
  thread: ['#ff9ab0', '#fff0dc'],
  forge: ['#ffb45a', '#ffe9b8'],
  pack: ['#c4d4ff', '#ffd08a'],
  resin: ['#ffcf6a', '#b8e08a'],
  honey: ['#ffd978', '#ffd4e2'],
  hush: ['#f4f2ff', '#c8b8ff'],
  amber: ['#9affe0', '#c9b8ff'],
  void: ['#bfe6ff', '#ffd9a0'],
};

interface Bit {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  g: number;
  drag: number;
  life: number;
  max: number;
  size: number;
  long: number;
  rot: number;
  spin: number;
  bounce: boolean;
}

/** One instanced pool. Sprites shrink instead of fading, as drawn effects do. */
export class Pool {
  readonly mesh: THREE.InstancedMesh;
  private bits: (Bit | undefined)[];
  private next = 0;
  private o = new THREE.Object3D();
  private v = new THREE.Vector3();
  constructor(
    geo: THREE.BufferGeometry,
    private n: number,
    mat: THREE.Material = new THREE.MeshBasicNodeMaterial(),
  ) {
    this.mesh = new THREE.InstancedMesh(geo, mat, n);
    this.mesh.frustumCulled = false;
    this.bits = new Array(n);
    this.o.scale.setScalar(0);
    this.o.updateMatrix();
    for (let i = 0; i < n; i++) {
      this.mesh.setMatrixAt(i, this.o.matrix);
      this.mesh.setColorAt(i, new THREE.Color('#fff'));
    }
  }
  add(c: THREE.Color, b: Partial<Bit> & { x: number; y: number; z: number; life: number; size: number }) {
    const i = this.next;
    this.next = (i + 1) % this.n;
    this.bits[i] = { vx: 0, vy: 0, vz: 0, g: 0, drag: 1, long: 0, rot: Math.random() * 6.28, spin: 0, bounce: false, max: b.life, ...b };
    this.mesh.setColorAt(i, c);
    this.mesh.instanceColor!.needsUpdate = true;
  }
  /** Everything in the air goes up or down together with the world. */
  shift(dy: number) {
    for (const b of this.bits) if (b) b.y += dy;
  }
  update(dt: number) {
    for (let i = 0; i < this.n; i++) {
      const b = this.bits[i];
      if (!b) continue;
      b.life -= dt;
      if (b.life <= 0) {
        this.bits[i] = undefined;
        this.o.scale.setScalar(0);
        this.o.updateMatrix();
        this.mesh.setMatrixAt(i, this.o.matrix);
        continue;
      }
      const k = b.drag ** (dt * 60);
      b.vx *= k;
      b.vy = b.vy * k - b.g * dt;
      b.vz *= k;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.rot += b.spin * dt;
      if (b.bounce && b.y < b.size * 0.5) {
        b.y = b.size * 0.5;
        b.vy = Math.abs(b.vy) * 0.42;
        b.vx *= 0.7;
        b.spin *= 0.6;
      }
      const s = b.size * Math.min(1, (b.life / b.max) * 1.6);
      this.o.position.set(b.x, b.y, b.z);
      if (b.long) {
        this.v.set(b.vx, b.vy, 0);
        this.o.rotation.set(0, 0, Math.atan2(b.vy, b.vx));
        this.o.scale.set(s * (1 + this.v.length() * b.long), s, s);
      } else {
        this.o.rotation.set(b.bounce ? b.rot : 0, b.bounce ? b.rot * 0.7 : 0, b.rot);
        this.o.scale.setScalar(s);
      }
      this.o.updateMatrix();
      this.mesh.setMatrixAt(i, this.o.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** A broken stone: flat faces, no two sides alike. */
export function shard() {
  const g = new THREE.IcosahedronGeometry(1, 1),
    p = g.attributes.position,
    v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    // cut by a few planes: whatever stands out beyond them is gone
    for (const [x, y, z, d] of [
      [0.6, 0.7, 0.39, 0.55],
      [-0.75, 0.3, 0.59, 0.62],
      [0.1, -0.86, 0.5, 0.5],
      [0.45, -0.2, -0.87, 0.6],
      [-0.5, 0.65, -0.57, 0.48],
    ]) {
      const out = v.x * x + v.y * y + v.z * z - d;
      if (out > 0) v.set(v.x - x * out, v.y - y * out, v.z - z * out);
    }
    p.setXYZ(i, v.x * 1.25, v.y * 0.8, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/** One feather, or one splinter of a blade, that sinks through the air. */
export function quill() {
  const g = new THREE.BufferGeometry(),
    p: number[] = [],
    u: number[] = [],
    ix: number[] = [];
  for (let i = 0; i <= 6; i++) {
    const v = i / 6,
      w = 0.24 * Math.sin(Math.PI * Math.min(1, v * 0.92 + 0.06)) ** 0.8;
    for (const s of [-1, 1]) {
      p.push(s * w + Math.sin(v * 2) * 0.12, v * 2 - 1, 0);
      u.push(s * 0.5 + 0.5, v);
    }
    if (i < 6) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  g.setIndex(ix);
  return g;
}
export const quillMat = () => {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }),
    x: N = uv().x.sub(0.5).abs().mul(2);
  m.colorNode = vec3(1, 1, 1).mul(smoothstep(0.22, 0, x).mul(0.7).add(0.75));
  m.opacityNode = smoothstep(1, 0.75, x).mul(0.85);
  return m;
};
export type Kind = 'glow' | 'ring' | 'disc' | 'flare' | 'slash' | 'orb' | 'beam';
export interface Timed {
  o: THREE.Object3D;
  t: number;
  life: number;
  tick: (o: THREE.Object3D, k: number) => void;
}
export class Orb {
  group = new THREE.Group();
  used = false;
  /** the light it throws around itself */ glow?: Glow;
  /** moves its parts, once per frame */ live?: () => void;
}

/** Light a striking limb leaves in the air: a ribbon through the last places of its joint and tip. */
export class Ribbon {
  static N = 12;
  private pos = new THREE.BufferAttribute(new Float32Array(Ribbon.N * 6), 3);
  private fade = new THREE.BufferAttribute(new Float32Array(Ribbon.N * 4), 2);
  private past: { a: THREE.Vector3; b: THREE.Vector3; age: number }[] = [];
  readonly mesh: THREE.Mesh;
  constructor() {
    const g = new THREE.BufferGeometry(),
      idx: number[] = [];
    g.setAttribute('position', this.pos.setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('fade', this.fade.setUsage(THREE.DynamicDrawUsage));
    for (let i = 0; i < Ribbon.N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(idx);
    // Interpolation can dip below zero, and a power of that is not a number: one such pixel blooms into a blot.
    const m = glowMat(),
      f: N = (attribute('fade', 'vec2') as N).clamp(0, 1);
    m.opacityNode = f.x.pow(2.4).mul(f.y).mul(0.7);
    m.colorNode = mix(materialColor, vec3(1.4, 1.4, 1.4), f.x.pow(9).mul(f.y));
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
  }
  shift(dy: number) {
    for (const p of this.past) {
      p.a.y += dy;
      p.b.y += dy;
    }
  }
  update(on: boolean, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Color, ticks: number) {
    if (!ticks) return;
    for (const p of this.past) p.age += ticks;
    this.past = this.past.filter((p) => p.age < 9);
    if (on) {
      this.past.unshift({ a: a.clone(), b: b.clone(), age: 0 });
      this.past.length = Math.min(this.past.length, Ribbon.N);
    }
    (this.mesh.material as THREE.MeshBasicNodeMaterial).color.copy(c);
    for (let i = 0; i < Ribbon.N; i++) {
      const p = this.past[Math.min(i, this.past.length - 1)],
        k = p && i < this.past.length ? 1 - p.age / 9 : 0;
      if (p) {
        this.pos.setXYZ(i * 2, p.a.x, p.a.y, p.a.z);
        this.pos.setXYZ(i * 2 + 1, p.b.x, p.b.y, p.b.z);
      }
      this.fade.setXY(i * 2, 0, k);
      this.fade.setXY(i * 2 + 1, 1, k);
    }
    this.pos.needsUpdate = this.fade.needsUpdate = true;
  }
}
