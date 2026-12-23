import * as THREE from 'three/webgpu';
import {
  attribute,
  atan,
  cos,
  exp,
  float,
  instanceIndex,
  length,
  materialColor,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  normalView,
  positionLocal,
  sin,
  smoothstep,
  uniform,
  uv,
  vec2,
  vec3,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MM } from './rig';
import type { Element, Shot } from '../sim/types';

type N = any;
const clock: N = uniform(0);
const glowMat = (o: THREE.MeshBasicNodeMaterialParameters = {}) =>
  new THREE.MeshBasicNodeMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    ...o,
  });
/** Sprite materials: turbulent fire, a soft spark, lit smoke. */
const fireMat = () => {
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
const sparkMat = () => {
  const m = glowMat(),
    d: N = length(uv().sub(0.5)).mul(2);
  m.opacityNode = smoothstep(1, 0, d);
  m.colorNode = vec3(1, 1, 1).mul(smoothstep(0.6, 0, d).mul(2).add(0.6));
  return m;
};
const smokeMat = () => {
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

const hot = (c: THREE.ColorRepresentation, k = 1) => new THREE.Color(c).multiplyScalar(k);
export const PALETTE: Record<Element, { core: string; mid: string; deep: string }> = {
  storm: { core: '#f2fffb', mid: '#4dffc3', deep: '#7b5cff' },
  ember: { core: '#fff6cf', mid: '#ffa22e', deep: '#ff4326' },
  frost: { core: '#ffffff', mid: '#8fdcff', deep: '#4a7dff' },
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
class Pool {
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

/** One feather, or one splinter of a blade, that sinks through the air. */
function quill() {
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
const quillMat = () => {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }),
    x: N = uv().x.sub(0.5).abs().mul(2);
  m.colorNode = vec3(1, 1, 1).mul(smoothstep(0.22, 0, x).mul(0.7).add(0.75));
  m.opacityNode = smoothstep(1, 0.75, x).mul(0.85);
  return m;
};
type Kind = 'glow' | 'ring' | 'disc' | 'flare' | 'slash' | 'orb' | 'beam';
interface Timed {
  o: THREE.Object3D;
  t: number;
  life: number;
  tick: (o: THREE.Object3D, k: number) => void;
}
class Orb {
  group = new THREE.Group();
  used = false;
}

/** Light a striking limb leaves in the air: a ribbon through the last places of its joint and tip. */
class Ribbon {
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

export class Fx {
  private ribbons = [new Ribbon(), new Ribbon()];
  swipe(i: number, on: boolean, a: THREE.Vector3, b: THREE.Vector3, el: Element, ticks: number) {
    this.ribbons[i].update(on, a, b, hot(PALETTE[el].mid, 1.1), ticks);
  }
  readonly group = new THREE.Group();
  private streak = new Pool(new THREE.PlaneGeometry(2, 2), 420, sparkMat());
  private puff = new Pool(new THREE.PlaneGeometry(4, 4), 130, smokeMat());
  private flame = new Pool(new THREE.PlaneGeometry(3, 3.6), 260, fireMat());
  private quill = new Pool(quill(), 70, quillMat());
  private rock = new Pool(new THREE.DodecahedronGeometry(1), 90, new THREE.MeshStandardNodeMaterial({ roughness: 0.9 }));
  private timed: Timed[] = [];
  private time = clock;
  private ring = new THREE.PlaneGeometry(2.3, 2.3);
  private disc = new THREE.PlaneGeometry(2, 2);
  private ringMat() {
    const m = glowMat({ side: THREE.DoubleSide }),
      d: N = length(uv().sub(0.5)).mul(2.3);
    const o: N = uniform(1);
    m.opacityNode = smoothstep(0.88, 0.995, d)
      .pow(2)
      .mul(smoothstep(1.03, 1, d))
      .mul(o);
    m.userData.o = o;
    return m;
  }
  private discMat() {
    const m = glowMat(),
      d: N = length(uv().sub(0.5)).mul(2),
      o: N = uniform(1);
    m.colorNode = materialColor;
    m.opacityNode = smoothstep(1, 0, d).pow(2.2).mul(o);
    m.userData.o = o;
    return m;
  }
  /** White-hot core, torn rays and a long thin glint: how a camera sees a hard flash. */
  private flareMat() {
    const m = glowMat(),
      seed: N = uniform(0),
      p: N = uv().sub(0.5).mul(2),
      d: N = length(p),
      a: N = atan(p.y, p.x),
      o: N = uniform(1),
      fall: N = smoothstep(1, 0.1, d);
    const rays: N = mx_noise_float(vec3(cos(a).mul(4.5), sin(a).mul(4.5), seed))
        .mul(0.5)
        .add(0.5)
        .max(0)
        .pow(3)
        .mul(fall.pow(1.6))
        .mul(2.4),
      core: N = exp(d.mul(-9)).mul(5),
      glint: N = exp(p.y.abs().mul(-70))
        .mul(smoothstep(1, 0, p.x.abs()).pow(2))
        .mul(1.1);
    const v: N = rays.add(core).add(glint);
    m.colorNode = mix(materialColor, vec3(1.6, 1.6, 1.6), smoothstep(0.9, 3, v));
    m.opacityNode = v.mul(fall).mul(o).clamp(0, 1);
    m.userData.o = o;
    m.userData.seed = seed;
    return m;
  }
  /** A shell of bent air: thin bright front, faint body. */
  private slash = this.crescent();
  private orbs = new Map<Shot, Orb>();

  constructor() {
    this.group.add(...this.ribbons.map((r) => r.mesh), this.puff.mesh, this.rock.mesh, this.quill.mesh, this.flame.mesh, this.streak.mesh);
    const seed = new THREE.Mesh(this.vane, this.iceMat);
    seed.scale.setScalar(0.0005);
    seed.frustumCulled = false;
    this.group.add(seed); /* keeps the shader of the ice feather ready */
  }

  private crescent() {
    return new THREE.RingGeometry(0.62, 1, 40, 1, -1.2, 2.5);
  }
  private slashMat() {
    const m = glowMat({ side: THREE.DoubleSide }),
      p: N = positionLocal,
      r: N = length(p.xy),
      a: N = atan(p.y, p.x).add(1.2).div(2.5),
      o: N = uniform(1),
      n: N = mx_noise_float(vec3(r.mul(34), a.mul(1.6), 2))
        .mul(0.5)
        .add(0.5);
    const edge: N = smoothstep(0.62, 0.98, r)
        .pow(2.2)
        .mul(smoothstep(1, 0.985, r)),
      tail: N = smoothstep(0, 0.85, a).mul(smoothstep(1, 0.93, a));
    m.colorNode = mix(materialColor, vec3(1.5, 1.5, 1.5), smoothstep(0.75, 1, edge.mul(tail)));
    m.opacityNode = edge.mul(tail).mul(n.mul(0.8).add(0.35)).mul(o);
    m.userData.o = o;
    return m;
  }
  /** Finished materials wait here for the next effect: building a shader in the middle of a blow would drop frames. */
  private spare: Record<Kind, THREE.MeshBasicNodeMaterial[]> = { glow: [], ring: [], disc: [], flare: [], slash: [], orb: [], beam: [] };
  private build: Record<Kind, () => THREE.MeshBasicNodeMaterial> = {
    glow: () => glowMat({ side: THREE.DoubleSide }),
    ring: () => this.ringMat(),
    disc: () => this.discMat(),
    flare: () => this.flareMat(),
    slash: () => this.slashMat(),
    orb: () => this.orbMat(),
    beam: () => this.beamMat(),
  };
  private take(kind: Kind) {
    const m = this.spare[kind].pop() ?? this.build[kind]();
    m.userData.kind = kind;
    if (m.userData.seed) m.userData.seed.value = Math.random() * 50;
    return m;
  }
  /** Puts one of everything in front of the camera, invisibly small, so that all shaders are ready before the first blow. */
  warm() {
    const tiny = (o: THREE.Object3D) => {
        o.scale.setScalar(0.0005);
      },
      c = new THREE.Color('#fff');
    for (let i = 0; i < 3; i++) for (const k of Object.keys(this.build) as Kind[]) this.temp(this.disc, c, 0, 1.5, 0.5, 0.2, tiny, k);
  }
  private temp(
    geo: THREE.BufferGeometry,
    c: THREE.Color,
    x: number,
    y: number,
    z: number,
    life: number,
    tick: Timed['tick'],
    kind: Kind = 'glow',
  ) {
    const mat = this.take(kind);
    mat.color.copy(c);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.renderOrder = 5;
    this.group.add(m);
    this.timed.push({ o: m, t: 0, life, tick });
    tick(m, 0);
    return m;
  }

  impact(x: number, y: number, el: Element, power: number, dir: number) {
    const p = PALETTE[el],
      z = 0.75,
      size = 0.36 + power * 0.32;
    x += dir * 0.16; // the flash sits behind the point of contact, so the limb stays in view
    const light = (o: THREE.Object3D, k: number) => {
      o.scale.setScalar(size * 2.1 * (1 + k * 0.3));
      ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.32 * (1 - k) ** 2;
    };
    this.temp(this.disc, hot(p.deep, 0.9), x, y, -0.7, 0.3, light, 'disc');
    const flare = this.temp(
      this.disc,
      hot(p.mid, 1.7),
      x,
      y,
      z + 0.05,
      0.17,
      (o, k) => {
        o.scale.setScalar(size * (0.85 + k * 0.85));
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.9 * (1 - k) ** 1.6;
      },
      'flare',
    );
    flare.rotation.z = (Math.random() - 0.5) * 0.5;
    for (let i = 0; i < 2 + power * 4; i++)
      this.puff.add(new THREE.Color('#6a5a64'), {
        x,
        y,
        z: 0.5,
        vx: dir * (0.6 + Math.random() * 2),
        vy: 0.4 + Math.random() * 1.2,
        drag: 0.93,
        life: 0.5 + Math.random() * 0.4,
        size: 0.16 + power * 0.16,
      });
    if (power > 0.95) this.shock(x, y, p.mid, 0.3 + power * 0.7, 0.2);
    if (power > 0.5) this.shock(x, 0.04, p.mid, 1 + power, 0.32, true);
    const n = Math.round(16 + power * 34);
    for (let i = 0; i < n; i++) {
      const a = (dir > 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 2.7,
        v = 4 + Math.random() * (7 + power * 9);
      const r = size * (0.25 + Math.random() * 0.5); // sparks start on a ring around the contact, not on top of the body
      this.streak.add(hot(i % 3 ? p.mid : p.core, 1.35), {
        x: x + Math.cos(a) * r,
        y: y + Math.sin(a) * r,
        z: z + 0.1,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v + 1.5,
        g: 9,
        drag: 0.93,
        life: 0.22 + Math.random() * 0.3,
        size: 0.03 + Math.random() * 0.05,
        long: 0.55,
      });
    }
    if (el === 'ember')
      for (let i = 0; i < 5 + power * 9; i++)
        this.flame.add(hot(i % 2 ? p.deep : p.mid, 1.2), {
          x: x + (Math.random() - 0.5) * 0.5,
          y: y + (Math.random() - 0.5) * 0.5,
          z: 0.6,
          vx: (Math.random() - 0.3) * dir * 3,
          vy: 1.5 + Math.random() * 3,
          drag: 0.93,
          life: 0.3 + Math.random() * 0.3,
          size: 0.13 + Math.random() * 0.2,
          rot: (Math.random() - 0.5) * 0.6,
        });
    else if (el === 'frost') {
      this.splinters(x, y, Math.round(5 + power * 14), dir, 3 + power * 5);
      this.breathe(x, y, 2 + power * 4, dir);
    } else
      for (let i = 0; i < 2 + power * 4; i++)
        this.bolt(
          new THREE.Vector3(x, y, 0.7),
          new THREE.Vector3(x + (Math.random() - 0.5) * 2.6, y + (Math.random() - 0.5) * 2.4, 0.7),
          0.011,
          i % 2 ? p.mid : p.core,
          0.16,
        );
  }
  shock(x: number, y: number, c: string, r: number, life: number, flat = false) {
    const m = this.temp(
      this.ring,
      hot(c, 1.3),
      x,
      y,
      flat ? 0 : 0.7,
      life,
      (o, k) => {
        const e = 1 - (1 - k) ** 3;
        o.scale.setScalar(0.2 + r * e);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.75 * (1 - k) ** 1.5;
      },
      'ring',
    );
    if (flat) m.rotation.x = -Math.PI / 2;
  }
  block(x: number, y: number) {
    this.shock(x, y, '#bfe9ff', 0.75, 0.2);
    this.temp(
      this.disc,
      hot('#bfe4ff', 1.5),
      x,
      y,
      0.75,
      0.14,
      (o, k) => {
        o.scale.setScalar(0.75 + k * 0.4);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 1 - k;
      },
      'flare',
    );
    for (let i = 0; i < 9; i++) {
      const a = Math.random() * 6.28;
      this.streak.add(hot('#d6f3ff', 1.1), {
        x,
        y,
        z: 0.8,
        vx: Math.cos(a) * 6,
        vy: Math.sin(a) * 6,
        drag: 0.9,
        life: 0.2,
        size: 0.035,
        long: 0.3,
      });
    }
  }
  /** Parry: a hard white burst and a ring that stands in the air. */
  parry(x: number, y: number) {
    this.temp(
      this.disc,
      hot('#ffffff', 2),
      x,
      y,
      0.8,
      0.34,
      (o, k) => {
        o.scale.setScalar(1.5 + k * 1.6);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = (1 - k) ** 1.5;
      },
      'flare',
    );
    this.shock(x, y, '#e8fbff', 1.7, 0.4);
    this.shock(x, y, '#ffd98a', 1, 0.3);
    this.shock(x, 0.05, '#bfe9ff', 2.2, 0.4, true);
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * 6.28,
        v = 5 + Math.random() * 9;
      this.streak.add(hot(i % 3 ? '#eafcff' : '#ffd98a', 1.7), {
        x,
        y,
        z: 0.85,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        g: 5,
        drag: 0.92,
        life: 0.3 + Math.random() * 0.3,
        size: 0.025 + Math.random() * 0.03,
        long: 0.6,
      });
    }
  }
  /** Guard shattered or combo broken: splinters of light fly out. */
  shatter(x: number, y: number, c: string) {
    this.shock(x, y, c, 2.6, 0.4);
    this.shock(x, 0.05, c, 3, 0.5, true);
    for (let i = 0; i < 46; i++) {
      const a = Math.random() * 6.28,
        v = 4 + Math.random() * 8;
      this.streak.add(hot(c, 1.5), {
        x: x + Math.cos(a) * 0.4,
        y: y + Math.sin(a) * 0.6,
        z: 0.7,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v + 2,
        g: 11,
        drag: 0.95,
        life: 0.4 + Math.random() * 0.4,
        size: 0.03 + Math.random() * 0.06,
        long: 0.3,
      });
    }
  }
  arc(x: number, y: number, dir: number, size: number, tilt: number, el: Element) {
    this.temp(
      this.slash,
      hot(PALETTE[el].mid, 1.05),
      x,
      y,
      0.5,
      0.15,
      (o, k) => {
        o.scale.set(size * dir * (0.82 + k * 0.3), size * (1 - k * 0.75), 1);
        o.rotation.z = tilt * dir + k * 0.5 * dir;
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 1 - k;
      },
      'slash',
    );
  }
  /** Lightning by halving: every split bends the path a little less, and some splits grow a twig. */
  bolt(a: THREE.Vector3, b: THREE.Vector3, w: number, c: string, life = 0.12, twigs = 2) {
    let path = [
      [a.x, a.y],
      [b.x, b.y],
    ];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1,
      pts: number[] = [],
      idx: number[] = [];
    for (let s = 0, k = 0.17; s < 5; s++, k *= 0.5)
      path = path.flatMap((p, i) => {
        const q = path[i + 1];
        if (!q) return [p];
        const o = (Math.random() - 0.5) * 2 * k * len,
          dx = q[0] - p[0],
          dy = q[1] - p[1],
          l = Math.hypot(dx, dy) || 1;
        return [p, [(p[0] + q[0]) / 2 - (dy / l) * o, (p[1] + q[1]) / 2 + (dx / l) * o]];
      });
    path.forEach(([x, y], i) => {
      const p = path[Math.max(0, i - 1)],
        q = path[Math.min(path.length - 1, i + 1)],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1,
        nx = -(q[1] - p[1]) / l,
        ny = (q[0] - p[0]) / l,
        ww = w * (1 - (i / path.length) * 0.75);
      pts.push(x - nx * ww, y - ny * ww, a.z, x + nx * ww, y + ny * ww, a.z);
      if (i < path.length - 1) {
        const k = i * 2;
        idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    g.setIndex(idx);
    const m = this.temp(g, hot(c, 2), 0, 0, 0.1, life, (o, k) => {
      o.visible = Math.floor(k * 6) % 3 !== 1;
    });
    m.userData.own = true;
    for (let i = 0; i < twigs; i++) {
      const [x, y] = path[4 + Math.floor(Math.random() * 20)],
        t = new THREE.Vector3(x, y, a.z);
      this.bolt(
        t,
        new THREE.Vector3(
          x + (b.x - a.x) * 0.22 + (Math.random() - 0.5) * len * 0.34,
          y + (b.y - a.y) * 0.22 + (Math.random() - 0.5) * len * 0.34,
          a.z,
        ),
        w * 0.5,
        c,
        life,
        0,
      );
    }
  }
  dust(x: number, n: number, spread = 1) {
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? 1 : -1;
      this.puff.add(new THREE.Color('#8d7a80'), {
        x: x + s * 0.15,
        y: 0.1,
        z: 0.35 + Math.random() * 0.3,
        vx: s * (1 + Math.random() * 2.6) * spread,
        vy: 0.3 + Math.random() * 0.9,
        drag: 0.9,
        life: 0.3 + Math.random() * 0.25,
        size: 0.13 + Math.random() * 0.2,
      });
    }
  }
  debris(x: number, n: number) {
    for (let i = 0; i < n; i++)
      this.rock.add(new THREE.Color(i % 2 ? '#5f5260' : '#3e3442'), {
        x: x + (Math.random() - 0.5) * 1.2,
        y: 0.1,
        z: (Math.random() - 0.5) * 1.4,
        vx: (Math.random() - 0.5) * 6,
        vy: 3 + Math.random() * 5,
        vz: (Math.random() - 0.5) * 2,
        g: 15,
        life: 0.9 + Math.random() * 0.5,
        size: 0.05 + Math.random() * 0.12,
        spin: 8,
        bounce: true,
      });
  }
  aura(x: number, y: number, h: number, el: Element, strong: boolean) {
    const p = PALETTE[el];
    if (el === 'frost') {
      // Cold does not blaze: mist sinks along the body and flakes turn in it.
      for (let i = 0; i < (strong ? 3 : 1); i++) {
        const a = Math.random() * 6.28,
          r = 0.6 + Math.random() * 0.5;
        if (Math.random() < 0.3)
          this.puff.add(new THREE.Color('#a9d4ee'), {
            x: x + Math.cos(a) * r,
            y: y + h * (0.3 + Math.random() * 0.6),
            z: Math.sin(a) * 0.6 - 0.3,
            vx: -Math.sin(a) * 0.8,
            vy: -0.5 - Math.random() * 0.5,
            drag: 0.97,
            life: 0.6 + Math.random() * 0.4,
            size: 0.12 + Math.random() * 0.12,
          });
        this.streak.add(hot(i % 2 ? p.mid : p.core, 1.4), {
          x: x + Math.cos(a) * r,
          y: y + Math.random() * h,
          z: Math.sin(a) * 0.6,
          vx: -Math.sin(a) * 2.2,
          vy: 0.5 + Math.random() * 1.2,
          drag: 0.98,
          life: 0.5 + Math.random() * 0.4,
          size: 0.014 + Math.random() * 0.022,
          long: 0.12,
        });
      }
      return;
    }
    for (let i = 0; i < (strong ? 4 : 1); i++) {
      const s = (Math.random() - 0.5) * 1.3;
      this.flame.add(hot(Math.random() < 0.5 ? p.mid : p.deep, 1.15), {
        x: x + s,
        y: y + Math.random() * h * 0.6,
        z: -0.65 - Math.random() * 0.3,
        vx: -s * 0.8,
        vy: 2.4 + Math.random() * 2.5,
        drag: 0.98,
        life: 0.32 + Math.random() * 0.25,
        size: 0.15 + Math.random() * (strong ? 0.34 : 0.2),
        rot: (Math.random() - 0.5) * 0.3,
      });
    }
    if (el === 'storm' && Math.random() < (strong ? 0.6 : 0.14)) {
      const a = new THREE.Vector3(x + (Math.random() - 0.5), y + Math.random() * h, 0.55);
      this.bolt(a, a.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.1, (Math.random() - 0.5) * 1.1, 0)), 0.009, p.core, 0.1, 1);
    }
  }
  trail(x: number, y: number, el: Element) {
    const p = PALETTE[el];
    if (el === 'ember')
      this.flame.add(hot(Math.random() < 0.5 ? p.deep : p.mid, 1.15), {
        x,
        y: y + (Math.random() - 0.5) * 0.4,
        z: -0.1,
        vx: 0,
        vy: 1 + Math.random(),
        drag: 0.96,
        life: 0.35,
        size: 0.16 + Math.random() * 0.16,
        rot: (Math.random() - 0.5) * 0.5,
      });
    else
      this.streak.add(hot(p.mid, 1.3), {
        x,
        y: y + (Math.random() - 0.5) * 0.5,
        z: 0.1,
        vx: (Math.random() - 0.5) * 3,
        vy: (Math.random() - 0.5) * 3,
        life: 0.22,
        size: 0.04,
        long: 0.3,
      });
  }
  /** Sparks of a fallen echo, drawn to the one who beat it. */
  motes(x: number, to: number, el: Element) {
    const p = PALETTE[el];
    for (let i = 0; i < 5; i++) {
      const a = x + (Math.random() - 0.5) * 2.4,
        y = 0.1 + Math.random() * 1.1;
      this.streak.add(hot(i % 2 ? p.mid : p.core, 1.6), {
        x: a,
        y,
        z: (Math.random() - 0.5) * 0.9,
        vx: (to - a) * 0.85,
        vy: 1.6 + Math.random() * 1.6,
        g: 1.7,
        drag: 0.995,
        life: 0.9 + Math.random() * 0.5,
        size: 0.018 + Math.random() * 0.03,
        long: 0.1,
      });
    }
  }
  /** A steady brazier flame, and embers on the wind. */
  brazier(x: number, y: number, z: number) {
    for (let i = 0; i < 2; i++)
      this.flame.add(hot(i ? '#ff5a1c' : '#ffb04a', 1), {
        x: x + (Math.random() - 0.5) * 0.3,
        y: y + 0.1,
        z: z + 0.12,
        vx: (Math.random() - 0.4) * 0.3,
        vy: 1.2 + Math.random() * 1.1,
        drag: 0.98,
        life: 0.4 + Math.random() * 0.3,
        size: 0.13 + Math.random() * 0.13,
        rot: (Math.random() - 0.5) * 0.25,
      });
  }
  ember(x: number) {
    this.streak.add(hot(Math.random() < 0.75 ? '#ff7a2a' : '#3fe8d0', 1.6), {
      x: x + (Math.random() - 0.5) * 15,
      y: Math.random() * 1.5,
      z: -4 + Math.random() * 5.5,
      vx: 0.5 + Math.random() * 1.2,
      vy: 0.5 + Math.random() * 1.1,
      drag: 0.999,
      life: 2 + Math.random() * 2,
      size: 0.016 + Math.random() * 0.02,
    });
  }
  /** A small discharge crawling over a lightning rod. */
  spark(x: number, y: number, z: number) {
    const p = PALETTE.storm,
      r = () => (Math.random() - 0.5) * 0.9;
    this.bolt(new THREE.Vector3(x, y + 0.3, z + 0.1), new THREE.Vector3(x + r(), y - 0.3 + r(), z + 0.3), 0.012, p.mid, 0.09, 2);
  }
  firefly(x: number) {
    if (Math.random() < 0.4)
      this.streak.add(hot(Math.random() < 0.7 ? '#ffd27a' : '#3fe8d0', 1.4), {
        x: x + (Math.random() - 0.5) * 15,
        y: 0.1 + Math.random() * 2,
        z: -5 + Math.random() * 5,
        vx: 0.5 + Math.random() * 0.9,
        vy: (Math.random() - 0.4) * 0.5,
        drag: 0.999,
        life: 2 + Math.random() * 2,
        size: 0.012 + Math.random() * 0.014,
      });
  }
  /** Ice dust that catches the light, or sparks sinking upwards into the Core. */
  mote(x: number, rift: boolean) {
    if (Math.random() < 0.5)
      this.streak.add(
        hot(rift ? (Math.random() < 0.6 ? '#4dffe0' : '#b890ff') : Math.random() < 0.6 ? '#dff6ff' : '#ffd9c0', rift ? 1.6 : 1.3),
        {
          x: x + (Math.random() - 0.5) * 15,
          y: Math.random() * (rift ? 1.2 : 3),
          z: -5 + Math.random() * 6,
          vx: (Math.random() - 0.3) * 0.6,
          vy: rift ? 0.4 + Math.random() * 1.1 : (Math.random() - 0.6) * 0.3,
          drag: 0.999,
          life: 1.6 + Math.random() * 2,
          size: 0.011 + Math.random() * 0.014,
        },
      );
  }
  /** A flat streak of light burnt into the floor, fading slowly. */
  scar(x: number, z: number, long: number, wide: number, c: string, life: number, turn = 0) {
    const m = this.temp(
      this.disc,
      hot(c, 1.5),
      x,
      0.035,
      z,
      life,
      (o, k) => {
        o.scale.set(long * Math.min(1, 0.3 + k * 9), wide, 1);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = (1 - k) ** 1.4;
      },
      'disc',
    );
    m.rotation.set(-Math.PI / 2, 0, turn);
  }
  spray(x: number, y: number, n: number, c: string, v: number, up: number, life = 0.5) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28,
        s = v * (0.35 + Math.random() * 0.65);
      this.streak.add(hot(i % 3 ? c : '#ffffff', 1.5), {
        x: x + Math.cos(a) * 0.25,
        y: y + Math.abs(Math.sin(a)) * 0.2,
        z: 0.4 + Math.random() * 0.5,
        vx: Math.cos(a) * s,
        vy: Math.abs(Math.sin(a)) * s + up,
        g: 12,
        drag: 0.95,
        life: life * (0.6 + Math.random() * 0.7),
        size: 0.03 + Math.random() * 0.05,
        long: 0.45,
      });
    }
  }
  /** Someone stood in the melt. */
  scorch(x: number, y: number, held: boolean) {
    if (held) {
      this.block(x, y);
      this.pillar(x, 8, 0.4);
      return;
    }
    this.impact(x, y, 'ember', 1, 0);
    this.pillar(x, 22, 0.7);
    this.spray(x, 0.3, 20, '#ffb04a', 7, 6, 0.7);
    this.scar(x, 0.1, 1.5, 0.5, '#ff7a2a', 1);
  }
  /** Someone's feet closed the circuit: threads of light climb the body. */
  jolt(x: number, y: number, held: boolean) {
    if (held) {
      this.block(x, y);
      this.crawl(x, 0.9, 0.03, 1);
      return;
    }
    this.impact(x, y + 0.3, 'storm', 0.55, 0);
    for (let i = 0; i < 6; i++) {
      const s = (i / 5 - 0.5) * 1.1;
      this.bolt(
        new THREE.Vector3(x + s, 0.05, 0.5),
        new THREE.Vector3(x + s * 0.5 + (Math.random() - 0.5) * 0.5, 0.9 + Math.random() * 1.3, 0.55),
        0.034,
        i % 2 ? '#4dffe0' : '#b890ff',
        0.22,
        2,
      );
    }
  }
  /** A spark that runs along the floor and stays low, so that it can be jumped over. */
  crawl(x: number, long: number, w: number, k: number) {
    const z = -1.1 + Math.random() * 2.1,
      s = Math.random() < 0.5 ? -1 : 1;
    x += long / 2;
    this.bolt(
      new THREE.Vector3(x - (s * long) / 2, 0.05 + Math.random() * 0.12, z),
      new THREE.Vector3(x + (s * long) / 2, 0.05 + Math.random() * 0.26 * k, z),
      w,
      Math.random() < 0.35 + k * 0.4 ? '#5dffea' : '#a878ff',
      0.13,
      1,
    );
  }
  /** Claws lose their hold on clear ice. */
  skid(x: number, v: number) {
    const d = Math.sign(v);
    for (let i = 0; i < 2; i++)
      this.streak.add(hot(i ? '#ffffff' : '#bfeaff', 1.1), {
        x: x + (Math.random() - 0.5) * 0.6,
        y: 0.05,
        z: 0.1 + Math.random() * 0.5,
        vx: d * (1.5 + Math.random() * 3),
        vy: 0.5 + Math.random() * 1.7,
        g: 9,
        life: 0.25 + Math.random() * 0.25,
        size: 0.018 + Math.random() * 0.022,
        long: 0.3,
      });
    if (Math.random() < 0.3)
      this.puff.add(new THREE.Color('#dbe9f5'), { x, y: 0.1, z: 0.4, vx: d * 0.8, vy: 0.4, drag: 0.92, life: 0.4, size: 0.12 });
  }
  // ---- ice ----
  private iceMat = this.glassy();
  private shard = this.chips();
  private spires: {
    x: number;
    y: number;
    z: number;
    tall: number;
    wide: number;
    lean: number;
    tip: number;
    turn: number;
    t: number;
    hold: number;
    big: boolean;
  }[] = [];
  private nextSpire = 0;
  private spire = this.crystals();
  private glassy() {
    // Clear in the middle, white along every edge, with old cracks inside.
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.12, metalness: 0, flatShading: true }),
      n: N = normalView,
      rim: N = n.z.abs().oneMinus().clamp(0, 1),
      q: N = positionLocal,
      vein: N = smoothstep(0.09, 0, mx_noise_float(q.mul(vec3(5, 3, 5))).abs());
    const deep: N = mix(vec3(0.1, 0.32, 0.6), vec3(0.42, 0.72, 0.92), smoothstep(-0.2, 1, q.y));
    m.colorNode = mix(deep, vec3(0.85, 0.95, 1), vein.mul(0.45));
    m.emissiveNode = deep
      .mul(0.32)
      .add(vec3(0.55, 0.85, 1).mul(rim.pow(2.2)).mul(0.8))
      .add(vec3(0.7, 0.9, 1).mul(vein).mul(0.22));
    m.envMapIntensity = 1.8;
    return m;
  }
  private chips() {
    const p = new Pool(new THREE.OctahedronGeometry(1).scale(0.42, 1.35, 0.3), 150, this.iceMat);
    this.group.add(p.mesh);
    return p;
  }
  private crystals() {
    const g = new THREE.CylinderGeometry(0.13, 0.19, 0.74, 6, 1).translate(0, 0.37, 0),
      tip = new THREE.ConeGeometry(0.13, 0.28, 6, 1).translate(0, 0.88, 0),
      both = mergeGeometries([g.toNonIndexed(), tip.toNonIndexed()])!;
    const mesh = new THREE.InstancedMesh(both, this.iceMat, 48);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    this.group.add(mesh);
    const o = new THREE.Object3D();
    o.scale.setScalar(0);
    o.updateMatrix();
    for (let i = 0; i < 48; i++) mesh.setMatrixAt(i, o.matrix);
    return mesh;
  }
  /** One crystal; it shoots up, stands and bursts. `lean` tips it sideways, `tip` towards the camera. */
  private grow(
    x: number,
    y: number,
    z: number,
    tall: number,
    wide: number,
    lean: number,
    tip: number,
    wait: number,
    hold: number,
    big = false,
  ) {
    this.spires[this.nextSpire] = { x, y, z, tall, wide, lean, tip, turn: Math.random() * 6.28, t: -wait, hold, big };
    this.nextSpire = (this.nextSpire + 1) % 48;
  }
  private growIce(dt: number) {
    if (!this.spires.some(Boolean)) return;
    this.spires.forEach((s, i) => {
      if (!s) return;
      s.t += dt;
      const up = Math.max(0, Math.min(1, s.t / 0.08)),
        over = s.t >= s.hold,
        h = over ? 0 : s.tall * (1 - (1 - up) ** 3) * (1 + 0.1 * Math.sin(Math.min(1, s.t / 0.2) * Math.PI));
      this.fo.position.set(s.x, s.y, s.z);
      this.fo.rotation.set(s.tip, s.turn, s.lean, 'ZXY');
      this.fo.scale.set(h ? s.wide : 0, h, h ? s.wide : 0);
      this.fo.updateMatrix();
      this.spire.setMatrixAt(i, this.fo.matrix);
      if (over) {
        for (let k = 0; k < (s.big ? 3 : 1); k++)
          this.splinters(s.x - Math.sin(s.lean) * s.tall * k * 0.3, s.y + s.tall * (0.25 + k * 0.28), s.big ? 5 : 3, 0, 3);
        delete this.spires[i];
      }
    });
    this.spire.instanceMatrix.needsUpdate = true;
  }
  splinters(x: number, y: number, n: number, dir: number, v: number) {
    for (let i = 0; i < n; i++) {
      const a = dir ? (dir > 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 2.6 : Math.random() * 6.28,
        s = v * (0.35 + Math.random() * 0.9);
      this.shard.add(new THREE.Color(i % 3 ? '#cfeeff' : '#ffffff'), {
        x: x + Math.cos(a) * 0.15,
        y: y + Math.sin(a) * 0.2,
        z: 0.3 + Math.random() * 0.5,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s + 2.4,
        vz: (Math.random() - 0.3) * 2,
        g: 14,
        drag: 0.985,
        life: 0.5 + Math.random() * 0.6,
        size: 0.025 + Math.random() * 0.065,
        spin: (Math.random() - 0.5) * 22,
        bounce: true,
      });
    }
  }
  /** Cold breath: pale mist that stays low. */
  breathe(x: number, y: number, n: number, dir: number) {
    for (let i = 0; i < n; i++)
      this.puff.add(new THREE.Color(i % 2 ? '#b9dcf2' : '#e6f4ff'), {
        x: x + (Math.random() - 0.5) * 0.5,
        y: Math.max(0.08, y + (Math.random() - 0.5) * 0.5),
        z: (Math.random() - 0.3) * 0.9,
        vx: dir * (0.6 + Math.random() * 2) + (dir ? 0 : (Math.random() - 0.5) * 4),
        vy: Math.random() * 0.7,
        drag: 0.92,
        life: 0.6 + Math.random() * 0.6,
        size: 0.14 + Math.random() * 0.22,
      });
  }
  /** A ring of crystals opens like a flower. */
  bloom(x: number, tall: number, n: number, hold: number) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28 + Math.random() * 0.4,
        r = 0.25 + Math.random() * 0.45;
      this.grow(
        x + Math.cos(a) * r,
        -0.05,
        Math.sin(a) * r * 0.8,
        tall * (0.45 + Math.random() * 0.6),
        tall * (0.45 + Math.random() * 0.3),
        -Math.cos(a) * (0.35 + Math.random() * 0.4),
        Math.sin(a) * (0.3 + Math.random() * 0.4),
        Math.random() * 0.05,
        hold * (0.8 + Math.random() * 0.5),
      );
    }
  }
  /** Frost gathers where the pillar will rise: rings close in, needles tremble. */
  omen(x: number, k: number) {
    const p = PALETTE.frost;
    if (Math.random() < 0.5)
      this.scar(
        x + (Math.random() - 0.5) * 0.3,
        0.1 + (Math.random() - 0.5) * 0.4,
        0.5 + k * 0.5,
        0.035,
        Math.random() < 0.5 ? p.core : p.mid,
        0.35,
        Math.random() * 3.14,
      );
    this.temp(
      this.ring,
      hot(p.mid, 1.2),
      x,
      0.045,
      0,
      0.1,
      (o) => {
        o.scale.setScalar(1.35 - k * 0.55);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.35 + k * 0.5;
      },
      'ring',
    ).rotation.x = -Math.PI / 2;
    for (let i = 0; i < 1 + k * 3; i++) {
      const a = Math.random() * 6.28,
        r = 0.9;
      this.streak.add(hot(p.core, 1.5), {
        x: x + Math.cos(a) * r,
        y: 0.06,
        z: Math.sin(a) * r * 0.7,
        vx: -Math.cos(a) * 2.4,
        vy: 0.4 + k * 2,
        life: 0.34,
        size: 0.02,
        long: 0.2,
      });
    }
  }
  /** The pillar itself: one great crystal in a crown of small ones. */
  column(x: number) {
    const p = PALETTE.frost;
    this.grow(x, -0.1, 0, 2.5, 1.9, 0.05, 0.02, 0, 0.42, true);
    this.grow(x - 0.24, -0.1, 0.18, 1.75, 1.5, 0.24, 0.1, 0.012, 0.4, true);
    this.grow(x + 0.27, -0.1, 0.1, 1.95, 1.4, -0.2, 0.06, 0.02, 0.41, true);
    this.grow(x + 0.05, -0.1, -0.25, 2.1, 1.5, -0.05, -0.16, 0.008, 0.4);
    this.bloom(x, 0.9, 8, 0.42);
    this.shock(x, 0.05, p.mid, 2.4, 0.4, true);
    this.shock(x, 1.2, p.core, 1.6, 0.24);
    this.splinters(x, 0.3, 16, 0, 7);
    this.breathe(x, 0.2, 12, 0);
    this.spray(x, 0.2, 18, p.mid, 6, 6, 0.5);
  }
  /** Ice closes over the feet and climbs: `long` seconds. */
  shackle(x: number, y: number, long: number) {
    const p = PALETTE.frost;
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * 6.28,
        r = 0.34 + Math.random() * 0.2;
      this.grow(
        x + Math.cos(a) * r,
        y - 0.05,
        Math.sin(a) * r,
        0.55 + Math.random() * 0.75,
        0.8 + Math.random() * 0.4,
        Math.cos(a) * -0.2,
        Math.sin(a) * 0.2,
        i * 0.012,
        long * (0.92 + Math.random() * 0.1),
      );
    }
    this.shock(x, 0.05, p.mid, 2, 0.4, true);
    this.shock(x, y + 1.1, p.core, 1.6, 0.3);
    this.breathe(x, y + 0.4, 10, 0);
  }
  /** Still water answers a blow: a round pane stands in the air and shatters towards the attacker. */
  pane(x: number, y: number, dir: number) {
    const p = PALETTE.frost;
    this.temp(
      this.disc,
      hot('#dff4ff', 1.6),
      x + dir * 0.35,
      y,
      0.7,
      0.3,
      (o, k) => {
        o.scale.set(0.75 + k * 0.4, 1.5 + k * 0.5, 1);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = (1 - k) ** 1.4;
      },
      'disc',
    );
    this.shock(x + dir * 0.35, y, p.core, 1.7, 0.34);
    this.shock(x + dir * 0.35, y, p.mid, 1.1, 0.24);
    this.splinters(x + dir * 0.4, y, 34, dir, 9);
    this.parry(x + dir * 0.3, y);
  }
  /** The lake takes the floor: a sheet of light runs out and stays white for a while. */
  hush(x: number) {
    const p = PALETTE.frost;
    this.shock(x, 0.05, p.core, 9, 1.1, true);
    this.shock(x, 0.06, p.mid, 6, 0.8, true);
    this.breathe(x, 0.15, 26, 0);
    for (let i = 0; i < 18; i++)
      this.scar(
        x + (Math.random() - 0.5) * 5,
        (Math.random() - 0.5) * 1.6,
        1 + Math.random() * 2.2,
        0.03,
        i % 2 ? p.core : p.mid,
        1.9 + Math.random() * 0.8,
        Math.random() * 3.14,
      );
  }
  /** The sky lies under the divine crane like water, and every step rings in it. */
  sky(x: number, y: number, ring: boolean) {
    const far = Math.max(0, 1 - y * 0.4);
    if (!far) return;
    this.temp(
      this.disc,
      hot('#8fb4ff', 0.9),
      x,
      0.04,
      0,
      0.1,
      (o) => {
        o.scale.set(1.9, 1.15, 1);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.16 * far;
      },
      'disc',
    ).rotation.x = -Math.PI / 2;
    if (ring) this.shock(x, 0.05, Math.random() < 0.5 ? '#ffd2c4' : '#bcd9ff', 1.7, 0.9, true);
  }
  /** One straight white line: the whole of the blow. */
  line(from: number, to: number, y: number) {
    this.temp(
      this.disc,
      hot('#ffffff', 2),
      (from + to) / 2,
      y,
      0.65,
      0.5,
      (o, k) => {
        o.scale.set(Math.abs(to - from) * 0.75, 0.05 * (1 - k * 0.8), 1);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 1 - k ** 2;
      },
      'disc',
    );
    this.scar((from + to) / 2, 0.1, Math.abs(to - from) * 0.9, 0.08, PALETTE.frost.mid, 1.6);
    this.breathe(to, 0.3, 8, 0);
  }
  /** Cracks jump through something that is no longer flesh. */
  crackle(x: number, y: number) {
    const p = PALETTE.frost,
      v = (a: number, r: number) => new THREE.Vector3(x + Math.cos(a) * r, y + Math.sin(a) * r * 1.3, 0.55);
    for (let i = 0; i < 4; i++) {
      const a = Math.random() * 6.28;
      this.bolt(v(a, 0.05), v(a, 0.6 + Math.random() * 0.4), 0.012, i % 2 ? p.core : p.mid, 0.34, 2);
    }
    this.splinters(x, y, 6, 0, 3);
    this.shock(x, y, p.core, 0.8, 0.18);
  }
  /** A feather of ice: a long thin blade that turns about its own axis. */
  private quillShot(s: Shot): Orb {
    const o = new Orb(),
      p = PALETTE.frost,
      r = s.r * MM,
      blade = new THREE.Mesh(this.vane, this.iceMat);
    blade.scale.set(Math.sign(s.vx) * r * 3.4, r * 1.35, r * 1.35);
    o.group.add(blade);
    blade.onBeforeRender = () => {
      blade.rotation.x += 0.22;
    };
    const mat = this.take('orb');
    mat.color.copy(hot(p.mid, 0.9));
    mat.userData.o.value = 0.45;
    const glow = new THREE.Mesh(this.disc, mat);
    glow.scale.set(Math.sign(s.vx) * r * 3, r * 1.1, 1);
    glow.position.set(-Math.sign(s.vx) * r * 0.8, 0, -0.1);
    o.group.add(glow);
    const lamp = new THREE.PointLight(p.mid, 3, 4, 1.6);
    lamp.position.set(Math.sign(s.vx) * 0.5, 0, 0.7);
    o.group.add(lamp);
    this.group.add(o.group);
    return o;
  }
  private vane = this.featherShape();
  private featherShape() {
    const g = new THREE.BufferGeometry(),
      pos: number[] = [],
      N2 = 9,
      w = (u: number) => Math.sin(Math.min(1, u * 1.25) ** 0.8 * Math.PI * 0.5) * (1 - u ** 4) * 0.5; // the point is at +x
    for (const [sy, sz] of [
      [1, 0.12],
      [-1, 0.12],
      [1, -0.12],
      [-1, -0.12],
    ])
      for (let i = 0; i < N2; i++) {
        const a = i / N2,
          b = (i + 1) / N2,
          X = (u: number) => u * 1.6 - 0.8,
          A = [X(a), 0, sz * (1 - a)],
          B = [X(b), 0, sz * (1 - b)],
          C = [X(a) - 0.06, w(a) * sy, 0],
          E2 = [X(b) - 0.06 * (1 - b), w(b) * sy, 0];
        const f = sy * sz > 0;
        pos.push(...A, ...(f ? B : C), ...(f ? C : B), ...B, ...(f ? E2 : C), ...(f ? C : E2));
      }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  }
  // ---- stone fangs that burst from the floor ----
  private fangs: { x: number; z: number; tall: number; lean: number; turn: number; t: number; hold: number }[] = [];
  private fang = this.stone();
  private fo = new THREE.Object3D();
  private nextFang = 0;
  private stone() {
    // A crooked, faceted tooth, still glowing where it left the ground.
    const g = new THREE.ConeGeometry(0.21, 1, 6, 5),
      p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) + 0.5,
        a = Math.atan2(p.getZ(i), p.getX(i)),
        k = 1 + 0.22 * Math.sin(a * 3 + y * 7) + 0.12 * Math.sin(a * 5 - y * 11);
      p.setXYZ(i, p.getX(i) * k + y * y * 0.16, y, p.getZ(i) * k);
    }
    const flat = g.toNonIndexed();
    flat.computeVertexNormals();
    const m = new THREE.MeshStandardNodeMaterial({ color: '#4a3c46', roughness: 0.82 }),
      q: N = positionLocal,
      crack: N = smoothstep(0.1, 0.0, mx_noise_float(q.mul(vec3(9, 5, 9))).abs());
    m.emissiveNode = mix(vec3(2.6, 0.5, 0.06), vec3(1.2, 0.12, 0.01), smoothstep(0, 0.5, q.y)).mul(
      smoothstep(0.55, 0, q.y)
        .mul(0.6)
        .add(crack.mul(smoothstep(1, 0.1, q.y))),
    );
    const mesh = new THREE.InstancedMesh(flat, m, 16);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    this.group.add(mesh);
    const o = new THREE.Object3D();
    o.scale.setScalar(0);
    o.updateMatrix();
    for (let i = 0; i < 16; i++) mesh.setMatrixAt(i, o.matrix);
    return mesh;
  }
  spike(x: number, dir: number, tall: number, wait: number, hold = 0.55) {
    this.fangs[this.nextFang] = {
      x,
      z: (Math.random() - 0.5) * 0.3,
      tall: tall * (0.9 + Math.random() * 0.2),
      lean: -dir * (0.2 + Math.random() * 0.16),
      turn: dir > 0 ? Math.random() * 0.5 : Math.PI + Math.random() * 0.5,
      t: -wait,
      hold,
    };
    this.nextFang = (this.nextFang + 1) % 16;
  }
  private growFangs(dt: number) {
    if (!this.fangs.some(Boolean)) return;
    this.fangs.forEach((f, i) => {
      if (!f) return;
      const was = f.t;
      f.t += dt;
      if (was <= 0 && f.t > 0) {
        this.pillar(f.x, 3, 0.42);
        this.debris(f.x, 5);
        this.scar(f.x, 0.1, 0.6, 0.3, '#ff8a2a', 0.8);
        this.dust(f.x, 4, 0.8);
      }
      const up = Math.max(0, Math.min(1, f.t / 0.07)),
        gone = Math.max(0, (f.t - f.hold) / 0.22),
        h = f.tall * (up * (1 + 0.16 * Math.sin(Math.min(1, f.t / 0.16) * Math.PI))) * Math.max(0, 1 - gone);
      if (gone > 0 && f.t - dt <= f.hold) this.debris(f.x, 5);
      this.fo.position.set(f.x, -0.04, f.z);
      this.fo.rotation.set(0, f.turn, f.lean, 'ZYX');
      this.fo.scale.set(h > 0 ? f.tall : 0, h, h > 0 ? f.tall : 0);
      this.fo.updateMatrix();
      this.fang.setMatrixAt(i, this.fo.matrix);
      if (gone >= 1) delete this.fangs[i];
    });
    this.fang.instanceMatrix.needsUpdate = true;
  }
  /** Kordrak's foot comes down: the floor sinks under it and a row of fangs runs at the opponent. */
  stomp(x: number, dir: number) {
    const p = PALETTE.ember;
    this.shock(x, 0.05, p.mid, 2.6, 0.4, true);
    this.shock(x, 0.06, p.core, 1.3, 0.25, true);
    this.dust(x, 18, 1.9);
    this.debris(x, 10);
    this.spray(x, 0.1, 16, p.mid, 7, 3, 0.45);
    for (let i = 0; i < 5; i++)
      this.scar(x, 0.1, 0.8 + Math.random() * 0.5, 0.06, i % 2 ? p.mid : p.deep, 0.9, i * 0.63 + Math.random() * 0.3);
    [0.5, 0.95, 1.42, 1.9].forEach((d, i) => this.spike(x + dir * d, dir, 0.8 + i * 0.2, i * 0.024));
  }
  /** Stone dust and sparks under a tail that rakes the floor. */
  scrape(tip: THREE.Vector3, dir: number, el: Element = 'ember') {
    const p = PALETTE[el];
    this.puff.add(new THREE.Color('#8d7a80'), {
      x: tip.x,
      y: 0.12,
      z: tip.z + 0.1,
      vx: dir * (Math.random() - 0.3) * 3,
      vy: 0.5 + Math.random(),
      drag: 0.9,
      life: 0.35 + Math.random() * 0.25,
      size: 0.16 + Math.random() * 0.16,
    });
    for (let i = 0; i < 4; i++)
      this.streak.add(hot(i % 2 ? p.mid : p.core, 1.5), {
        x: tip.x,
        y: 0.06,
        z: tip.z,
        vx: (Math.random() - 0.3) * dir * 8,
        vy: 1 + Math.random() * 3.5,
        g: 10,
        life: 0.25 + Math.random() * 0.25,
        size: 0.025 + Math.random() * 0.03,
        long: 0.4,
      });
  }
  /** A body lands like a meteor or like a bolt. */
  crater(x: number, el: Element) {
    const p = PALETTE[el],
      ember = el === 'ember';
    if (el === 'frost') {
      this.bloom(x, 0.75, 7, 0.3);
      this.shock(x, 0.05, p.mid, 2.4, 0.4, true);
      this.splinters(x, 0.3, 18, 0, 6);
      this.breathe(x, 0.2, 8, 0);
      for (let i = 0; i < 6; i++)
        this.scar(x, 0.06, 0.9 + Math.random() * 0.8, 0.05, i % 2 ? p.mid : p.core, 1.3, i * 0.52 + Math.random() * 0.3);
      return;
    }
    this.shock(x, 0.05, p.mid, ember ? 3.2 : 2.3, 0.42, true);
    this.shock(x, 0.06, p.core, ember ? 1.7 : 1.2, 0.26, true);
    this.dust(x, ember ? 20 : 10, ember ? 2.1 : 1.4);
    this.debris(x, ember ? 16 : 5);
    this.spray(x, 0.1, ember ? 24 : 16, p.mid, 8, 3, 0.45);
    for (let i = 0; i < 5; i++)
      this.scar(x, 0.06, 0.8 + Math.random() * 0.7, 0.07, i % 2 ? p.mid : p.deep, 1.1, i * 0.63 + Math.random() * 0.3);
    if (ember) this.pillar(x, 10, 0.6);
    else
      for (const s of [-1, 1])
        this.bolt(new THREE.Vector3(x, 0.1, 0.5), new THREE.Vector3(x + s * (1 + Math.random()), 0.08, 0.5), 0.03, p.mid, 0.2, 3);
  }
  /** The burning wheel: fire leaves the rim along the direction it turns. */
  wheel(x: number, y: number, dir: number) {
    const p = PALETTE.ember;
    for (let i = 0; i < 4; i++) {
      const a = Math.random() * 6.28,
        c = Math.cos(a),
        s = Math.sin(a);
      this.flame.add(hot(i % 2 ? p.mid : p.deep, 1.25), {
        x: x + c * 0.72,
        y: y + s * 0.72,
        z: i % 2 ? 0.35 : -0.35,
        vx: s * dir * 3.4,
        vy: -c * dir * 3.4 + 2.6,
        drag: 0.93,
        life: 0.22 + Math.random() * 0.2,
        size: 0.16 + Math.random() * 0.2,
        rot: (Math.random() - 0.5) * 0.8,
      });
    }
    this.streak.add(hot(p.core, 1.5), {
      x,
      y: y + 0.7,
      z: 0.5,
      vx: -dir * (2 + Math.random() * 3),
      vy: 4 + Math.random() * 3,
      g: 9,
      life: 0.35,
      size: 0.03,
      long: 0.35,
    });
  }
  /** Lightning hangs on her heel all the way down. */
  heel(tip: THREE.Vector3, dir: number) {
    const p = PALETTE.storm,
      back = new THREE.Vector3(tip.x - dir * (1.5 + Math.random() * 0.5), tip.y + 1.6 + Math.random() * 0.5, 0.1),
      at = new THREE.Vector3(tip.x, tip.y, 0.45);
    this.bolt(back, at, 0.05, p.deep, 0.16, 2);
    this.bolt(back, at, 0.026, '#ffffff', 0.12, 1);
    this.spray(tip.x, tip.y, 3, p.mid, 4, 1, 0.25);
  }
  /** Fire leaves the jaws. */
  muzzle(m: THREE.Vector3, dir: number) {
    const p = PALETTE.ember,
      x = m.x + dir * 0.3;
    this.temp(
      this.disc,
      hot(p.mid, 1.9),
      x,
      m.y,
      0.6,
      0.2,
      (o, k) => {
        o.scale.setScalar(0.8 + k * 0.9);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.95 * (1 - k) ** 1.4;
      },
      'flare',
    );
    this.shock(x + dir * 0.1, m.y, p.mid, 1.1, 0.24);
    for (let i = 0; i < 18; i++) {
      const a = (Math.random() - 0.5) * 0.9,
        v = 5 + Math.random() * 8;
      this.flame.add(hot(i % 3 ? p.mid : p.core, 1.3), {
        x,
        y: m.y,
        z: 0.3 + Math.random() * 0.2,
        vx: Math.cos(a) * v * dir,
        vy: Math.sin(a) * v + 0.6,
        drag: 0.86,
        life: 0.18 + Math.random() * 0.24,
        size: 0.1 + Math.random() * 0.2,
        rot: Math.random() - 0.5,
      });
    }
    for (let i = 0; i < 6; i++)
      this.puff.add(new THREE.Color('#5b4a50'), {
        x,
        y: m.y + 0.05,
        z: 0.3,
        vx: dir * (0.6 + Math.random() * 1.6),
        vy: 0.7 + Math.random() * 1.1,
        drag: 0.93,
        life: 0.5 + Math.random() * 0.4,
        size: 0.12 + Math.random() * 0.16,
      });
  }
  /** Storm finale: one cut. Lightning marks the whole way she went, and the air stays split for a moment. */
  cut(x: number, dir: number, n: number, y: number) {
    const p = PALETTE.storm,
      v = (dx: number, dy: number) => new THREE.Vector3(x + dx * dir, y + dy, 0.55),
      slope = n % 2 ? 0.5 : -0.45;
    this.bolt(v(-2, -slope), v(2, slope), 0.05, p.deep, 0.26, 3);
    this.bolt(v(-1.9, -slope), v(1.9, slope), 0.034, p.mid, 0.22, 3);
    this.bolt(v(-1.7, -slope), v(1.7, slope), 0.02, '#ffffff', 0.18, 1);
    this.temp(
      this.slash,
      hot(p.mid, 1.4),
      x,
      y,
      0.62,
      0.24,
      (o, k) => {
        o.scale.set(2.1 * dir * (0.8 + k * 0.35), 1.15 * (1 - k * 0.8), 1);
        o.rotation.z = slope * 0.8 * dir;
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = (1 - k) ** 0.8;
      },
      'slash',
    );
    this.scar(x, 0.1, 2.3, 0.1, p.mid, 0.7);
    this.dust(x - dir * 1.7, 5, 0.8);
  }
  /** The sky strikes her, and she keeps it. */
  charge(x: number, y: number, big = false) {
    const p = PALETTE.storm,
      at = new THREE.Vector3(x, y, 0.2);
    for (const s of big ? [-1, -0.4, 0.3, 1] : [Math.random() * 2 - 1]) {
      const top = new THREE.Vector3(x + s * 3.4, y + 5.5, 0.1);
      this.bolt(top, at, big ? 0.07 : 0.036, p.deep, 0.22, 3);
      this.bolt(top, at, big ? 0.045 : 0.022, s > 0 ? p.mid : '#ffffff', 0.18, 3);
    }
    this.shock(x, y, p.mid, big ? 2.6 : 1.1, big ? 0.42 : 0.24);
    this.spray(x, y, big ? 26 : 6, p.mid, big ? 9 : 5, 0, 0.35);
    if (big)
      this.temp(
        this.disc,
        hot(p.mid, 1.7),
        x,
        y,
        -0.5,
        0.5,
        (o, k) => {
          o.scale.setScalar(2 + k * 1.6);
          ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.9 * (1 - k) ** 1.4;
        },
        'flare',
      );
  }
  /** Trail of the fall: a rope of lightning from the clouds to her claws. */
  fall(x: number, y: number) {
    const p = PALETTE.storm,
      top = new THREE.Vector3(x - 0.3, y + 5, 0.1),
      at = new THREE.Vector3(x, y, 0.3);
    this.bolt(top, at, 0.09, p.deep, 0.2, 2);
    this.bolt(top, at, 0.06, p.mid, 0.18, 2);
    this.bolt(top, at, 0.035, '#ffffff', 0.16, 1);
    this.spray(x, y, 5, p.mid, 5, 4, 0.3);
  }
  /** The last blow of either finale: the floor opens, light and stone go up together. */
  crash(x: number, el: Element) {
    const p = PALETTE[el],
      storm = el === 'storm';
    this.temp(
      this.disc,
      hot(p.mid, 2),
      x,
      0.9,
      0.7,
      0.42,
      (o, k) => {
        o.scale.setScalar(1.5 + k * 2.2);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.85 * (1 - k) ** 2;
      },
      'flare',
    );
    this.temp(
      this.disc,
      hot(p.deep, 1.2),
      x,
      0.8,
      -0.9,
      0.7,
      (o, k) => {
        o.scale.setScalar(3.6 + k * 1.4);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.42 * (1 - k) ** 2;
      },
      'disc',
    );
    this.shock(x, 0.05, p.mid, 6.5, 0.7, true);
    this.shock(x, 0.06, p.core, 4, 0.45, true);
    this.shock(x, 1, p.mid, 3.4, 0.4);
    for (let i = 0; i < 7; i++)
      this.scar(x, 0, 1.5 + Math.random() * 1.6, 0.09, i % 2 ? p.mid : p.deep, 1.7 + Math.random() * 0.8, i * 0.45 + Math.random() * 0.3);
    this.debris(x, 34);
    this.dust(x, 26, 2.6);
    this.spray(x, 0.2, 70, p.mid, 13, 5, 0.7);
    if (storm)
      for (let i = 0; i < 9; i++) {
        const a = -0.25 + (i / 8) * 3.64,
          r = 2.4 + Math.random() * 2;
        this.bolt(
          new THREE.Vector3(x, 0.15, 0.5),
          new THREE.Vector3(x + Math.cos(a) * r, Math.max(0.06, Math.sin(a) * r * 0.8), 0.5),
          0.035,
          i % 2 ? p.mid : '#ffffff',
          0.3,
          2,
        );
      }
    else if (el === 'frost') {
      this.bloom(x, 2.1, 16, 0.8);
      this.splinters(x, 1, 60, 0, 11);
      this.breathe(x, 0.6, 22, 0);
    } else this.pillar(x, 60, 1);
  }
  /** Light that comes down around the chosen beast: a bright shaft with threads rising in it. */
  private beamMat() {
    const m = glowMat(),
      p: N = uv(),
      x: N = p.x.sub(0.5).abs().mul(2),
      o: N = uniform(1),
      n: N = mx_noise_float(vec3(p.x.mul(16), p.y.mul(2.2).sub(clock.mul(1.6)), 3))
        .mul(0.5)
        .add(0.5);
    const thread: N = smoothstep(0.62, 0.85, n),
      body: N = smoothstep(1, 0, x).pow(1.7),
      wall: N = smoothstep(0.16, 0, x.sub(0.78).abs());
    m.colorNode = mix(materialColor, vec3(1.3, 1.3, 1.25), body.pow(3).mul(0.6));
    m.opacityNode = body
      .mul(0.42)
      .add(wall.mul(0.2))
      .add(thread.mul(body).mul(0.5))
      .mul(smoothstep(0, 0.05, p.y))
      .mul(smoothstep(1, 0.55, p.y))
      .mul(o)
      .clamp(0, 1);
    m.userData.o = o;
    return m;
  }
  /** `grow` seconds of swelling, then it opens wide and fades within `fade`. */
  beam(x: number, grow: number, fade: number, c: string) {
    const all = grow + fade,
      k0 = grow / all;
    this.temp(
      this.disc,
      hot(c, 1.25),
      x,
      4.4,
      -0.35,
      all,
      (o, k) => {
        const u = Math.min(1, k / k0),
          v = Math.max(0, (k - k0) / (1 - k0)),
          w = 0.12 + u ** 2 * 0.75 + (v ? (1 - (1 - v) ** 3) * 1.7 : 0);
        o.scale.set(w, 4.6, 1);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = Math.min(1, u * 2.2) * (v ? (1 - v) ** 1.6 : 1);
      },
      'beam',
    );
  }
  /** Threads of light run from all around into the Core. */
  gather(at: THREE.Vector3, el: Element, k: number) {
    const p = PALETTE[el];
    for (let i = 0; i < 2 + k * 3; i++) {
      const a = Math.random() * 6.28,
        r = 1.7 + Math.random() * 1.6,
        life = 0.34 + Math.random() * 0.16,
        dx = Math.cos(a) * r,
        dy = Math.sin(a) * r * 0.9;
      this.streak.add(hot(i % 3 ? p.mid : '#ffe2a0', 1.5), {
        x: at.x + dx,
        y: Math.max(0.08, at.y + dy),
        z: at.z + 0.2 + (Math.random() - 0.5) * 0.8,
        vx: -dx / life,
        vy: (at.y - Math.max(0.08, at.y + dy)) / life,
        life,
        size: 0.018 + Math.random() * 0.022,
        long: 0.16,
      });
    }
  }
  /** The new body breaks out: the old plating flies off in splinters. */
  unfold(x: number, y: number, el: Element) {
    const p = PALETTE[el];
    this.shock(x, y, '#ffe2a0', 4.6, 0.5);
    this.shock(x, y, p.mid, 3, 0.34);
    this.shock(x, 0.05, p.mid, 5.6, 0.7, true);
    this.temp(
      this.disc,
      hot('#ffe2a0', 1.8),
      x,
      y,
      -0.5,
      0.5,
      (o, k) => {
        o.scale.setScalar(2.6 + k * 2.4);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.9 * (1 - k) ** 1.6;
      },
      'flare',
    );
    for (let i = 0; i < 34; i++) {
      const a = Math.random() * 6.28,
        v = 3.5 + Math.random() * 7;
      this.rock.add(new THREE.Color(i % 3 ? '#2c2f44' : el === 'storm' ? '#59466f' : el === 'frost' ? '#5b7796' : '#6b3a20'), {
        x: x + Math.cos(a) * 0.35,
        y: y + Math.sin(a) * 0.7,
        z: (Math.random() - 0.3) * 0.8,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v + 2.5,
        vz: Math.random() * 2,
        g: 12,
        drag: 0.985,
        life: 0.8 + Math.random() * 0.5,
        size: 0.035 + Math.random() * 0.075,
        spin: (Math.random() - 0.5) * 18,
        bounce: true,
      });
    }
    this.spray(x, y, 44, p.mid, 11, 2, 0.6);
    for (let i = 0; i < 16; i++) this.plume(x, y, el, 2.4);
  }
  /** Feathers of light, or embers of the forge, sink around it. */
  plume(x: number, y: number, el: Element, v = 0.7) {
    const storm = el !== 'ember',
      a = Math.random() * 6.28;
    this.quill.add(
      hot(
        el === 'frost'
          ? Math.random() < 0.55
            ? '#ffd2c4'
            : '#bfe8ff'
          : storm
            ? Math.random() < 0.6
              ? '#9affe0'
              : '#c9b8ff'
            : Math.random() < 0.6
              ? '#ffb347'
              : '#ff6a24',
        1.1,
      ),
      {
        x: x + Math.cos(a) * (0.4 + Math.random() * 1.5),
        y: y + 0.3 + Math.random() * 1.2,
        z: (Math.random() - 0.5) * 1.4,
        vx: Math.cos(a) * v * (0.5 + Math.random()),
        vy: Math.sin(a) * v * 0.8 + 0.3,
        vz: 0,
        g: storm ? 0.9 : 1.5,
        drag: 0.965,
        life: 1.1 + Math.random() * 0.9,
        size: storm ? 0.1 + Math.random() * 0.07 : 0.06 + Math.random() * 0.06,
        rot: Math.random() * 6.28,
        spin: (Math.random() - 0.5) * 3,
      },
    );
  }
  /** Fire out of the ground. */
  pillar(x: number, n: number, power: number) {
    const p = PALETTE.ember;
    for (let i = 0; i < n; i++) {
      const s = (Math.random() - 0.5) * 1.5 * power,
        k = i / n;
      this.flame.add(hot(k < 0.3 ? '#ffd27a' : k < 0.65 ? '#ff7a1c' : p.deep, 0.85), {
        x: x + s,
        y: 0.1 + Math.random() * 0.7,
        z: (Math.random() - 0.5) * 0.8,
        vx: s * 1.1,
        vy: (5 + Math.random() * 11) * power,
        drag: 0.965,
        life: 0.4 + Math.random() * 0.5,
        size: (0.2 + Math.random() * 0.4) * (0.6 + power * 0.5),
        rot: (Math.random() - 0.5) * 0.5,
      });
    }
  }
  /** The fissure runs from his fists to the opponent. */
  fissure(x: number, dir: number, first: boolean) {
    const p = PALETTE.ember;
    if (first) {
      this.debris(x, 12);
      this.dust(x, 14, 1.8);
      this.shock(x, 0.05, p.mid, 2.6, 0.4, true);
      this.spray(x, 0.1, 20, p.mid, 8, 3);
    }
    this.scar(x, 0.05 + (Math.random() - 0.5) * 0.16, 0.34, 0.1, '#ff8a2a', 1.6, (Math.random() - 0.5) * 0.7);
    this.pillar(x, 7, 0.5);
    if (Math.random() < 0.6) this.debris(x + dir * 0.1, 3);
  }
  /** Embers and air are drawn into his chest. */
  inhale(m: THREE.Vector3, core: THREE.Vector3, dir: number, k: number) {
    const p = PALETTE.ember;
    for (let i = 0; i < 4; i++) {
      const a = (Math.random() - 0.5) * 2.6 + (dir > 0 ? 0 : Math.PI),
        r = 1.6 + Math.random() * 1.6,
        t = 0.26;
      this.streak.add(hot(i % 2 ? p.mid : p.deep, 1.5), {
        x: m.x + Math.cos(a) * r,
        y: m.y + Math.sin(a) * r,
        z: 0.3,
        vx: (-Math.cos(a) * r) / t,
        vy: (-Math.sin(a) * r) / t,
        life: t,
        size: 0.025 + k * 0.03,
        long: 0.22,
      });
    }
    this.temp(
      this.disc,
      hot(p.mid, 1.3),
      core.x + dir * 0.28,
      core.y + 0.05,
      0.5,
      0.1,
      (o) => {
        o.scale.setScalar(0.25 + k * 0.5);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.25 + k * 0.5;
      },
      'disc',
    );
  }
  /** Ember finale: a torrent of fire from the mouth. */
  breath(m: THREE.Vector3, dir: number, to: number, floor: number) {
    const p = PALETTE.ember,
      x0 = m.x + dir * 0.3,
      y0 = m.y,
      far = Math.max(1.2, Math.abs(to - x0) + 1),
      drop = (y0 - floor) / far;
    for (let i = 0; i < 9; i++) {
      const heart = i < 3,
        c = heart ? hot('#ffe2a0', 0.85) : i < 6 ? hot('#ff7a1c', 0.8) : hot(p.deep, 0.7),
        v = 14 + Math.random() * 6,
        w = heart ? 0.5 : 1.5,
        life = Math.min(0.55, far / v + 0.06);
      this.flame.add(c, {
        x: x0 + dir * Math.random() * 0.3,
        y: y0,
        z: 0.12 + (8 - i) * 0.04,
        vx: dir * v,
        vy: -drop * v + (Math.random() - 0.5) * w * 2.2,
        drag: 0.99,
        life,
        size: (heart ? 0.2 : 0.3) + Math.random() * 0.3,
        rot: dir * -1.57 + (Math.random() - 0.5) * 0.5,
      });
    }
    this.temp(
      this.disc,
      hot('#ffb04a', 1.7),
      x0,
      y0,
      0.6,
      0.09,
      (o) => {
        o.scale.setScalar(0.5 + Math.random() * 0.25);
        ((o as THREE.Mesh).material as THREE.Material).userData.o.value = 0.8;
      },
      'flare',
    );
    this.scar(to - dir * Math.random() * 1.4, 0.1, 0.5, 0.16, p.deep, 0.9, Math.random());
    this.streak.add(hot(p.mid, 1.6), {
      x: to,
      y: floor,
      z: 0.6,
      vx: dir * (2 + Math.random() * 6),
      vy: 2 + Math.random() * 5,
      g: 9,
      life: 0.5,
      size: 0.04,
      long: 0.4,
    });
  }

  /** The sun before it leaves his hands: `k` runs from 0 to 1. */
  sun(x: number, y: number, k: number) {
    const p = PALETTE.ember,
      r = 0.25 + k * 1.05,
      glow = (c: string, b: number, size: number, z: number, o: number, kind: Kind) =>
        this.temp(
          this.disc,
          hot(c, b),
          x,
          y,
          z,
          0.06,
          (m) => {
            m.scale.setScalar(size * (0.95 + Math.random() * 0.1));
            ((m as THREE.Mesh).material as THREE.Material).userData.o.value = o;
          },
          kind,
        );
    glow('#ff6a14', 1.3, r * 1.7, 0.1, 0.7, 'disc');
    glow(p.mid, 1.7, r, 0.2, 0.95, 'flare');
    for (let i = 0; i < 4; i++) {
      const a = Math.random() * 6.28,
        d = r * (1.5 + Math.random()),
        t = 0.24;
      this.flame.add(hot(i % 2 ? p.mid : p.deep, 1.2), {
        x: x + Math.cos(a) * d,
        y: y + Math.sin(a) * d,
        z: 0.3,
        vx: ((-Math.cos(a) * d) / t) * 0.8,
        vy: ((-Math.sin(a) * d) / t) * 0.8,
        life: t,
        size: 0.1 + Math.random() * 0.16,
        rot: a + 1.57,
      });
    }
  }
  /** What a great fire does to the floor it passes over. */
  sear(x: number, dir: number, r: number) {
    const p = PALETTE.ember;
    this.scar(x, 0.1, r * 1.5, 0.22, p.deep, 1.1, Math.random());
    for (let i = 0; i < 3; i++)
      this.flame.add(hot(i % 2 ? p.mid : p.deep, 1.1), {
        x: x + (Math.random() - 0.5) * r * 2,
        y: 0.1,
        z: 0.4 - i * 0.4,
        vx: dir * (1 + Math.random() * 2),
        vy: 1.6 + Math.random() * 2.4,
        drag: 0.95,
        life: 0.3 + Math.random() * 0.3,
        size: 0.14 + Math.random() * 0.22,
      });
    if (Math.random() < 0.5) this.debris(x, 2);
  }
  /** She leaves a line of lightning where she was. */
  step(from: number, to: number, y: number) {
    const p = PALETTE.storm,
      v = (x: number, h: number) => new THREE.Vector3(x, y + h, 0.4);
    this.bolt(v(from, -0.3), v(to, 0.15), 0.07, p.deep, 0.3, 3);
    this.bolt(v(from, 0.1), v(to, -0.1), 0.045, p.mid, 0.26, 3);
    this.bolt(v(from, 0), v(to, 0), 0.024, '#ffffff', 0.2, 2);
    this.scar((from + to) / 2, 0.1, Math.abs(to - from) * 0.8, 0.1, p.mid, 0.8);
    this.spray(from, y, 14, p.mid, 6, 0, 0.35);
    this.dust(from, 8, 1.1);
  }

  /** A ball of living energy: turbulence streams back over a white-hot heart. */
  private orbMat() {
    const m = glowMat(),
      p: N = uv().sub(0.5).mul(2),
      q: N = vec2(p.x.mul(p.x.lessThan(0).select(float(0.62), float(1.25))), p.y.mul(1.2)),
      d: N = length(q),
      o: N = uniform(1);
    const n: N = mx_fractal_noise_float(vec3(p.x.mul(2.6).add(clock.mul(5.5)), p.y.mul(4.2), clock.mul(1.7)), 4),
      e: N = d.sub(n.mul(0.26)),
      body: N = smoothstep(0.62, 0.12, e),
      heart: N = smoothstep(0.34, 0.06, e),
      halo: N = exp(d.mul(-4.2))
        .mul(0.7)
        .mul(smoothstep(1, 0.6, length(p)));
    m.colorNode = mix(materialColor, vec3(1.8, 1.8, 1.7), heart);
    m.opacityNode = body
      .mul(n.mul(0.5).add(0.75))
      .add(halo)
      .mul(smoothstep(1, 0.75, length(p)))
      .mul(o)
      .clamp(0, 1);
    m.userData.o = o;
    return m;
  }
  private makeOrb(s: Shot): Orb {
    if (s.element === 'frost') return this.quillShot(s);
    const o = new Orb(),
      p = PALETTE[s.element],
      r = s.r * MM,
      layer = (c: string, k: number, size: number, z: number) => {
        const mat = this.take('orb');
        mat.color.copy(hot(c, k));
        mat.userData.o.value = 1;
        const m = new THREE.Mesh(this.disc, mat);
        m.scale.set(Math.sign(s.vx) * size, size, 1);
        m.position.z = z;
        o.group.add(m);
      };
    layer(s.element === 'ember' ? '#ff6a14' : p.deep, 1.3, r * 3.1, 0.1);
    layer(p.mid, 1.6, r * 1.9, 0.2);
    const lamp = new THREE.PointLight(p.mid, 14, 6, 1.8);
    lamp.position.z = 0.6;
    o.group.add(lamp);
    this.group.add(o.group);
    return o;
  }
  shots(list: Shot[]) {
    for (const o of this.orbs.values()) o.used = false;
    for (const s of list) {
      let o = this.orbs.get(s);
      if (!o) this.orbs.set(s, (o = this.makeOrb(s)));
      o.used = true;
      o.group.position.set(s.x * MM, s.y * MM, 0);
      if (s.vy) o.group.rotation.z = Math.atan2(-s.vy, Math.abs(s.vx)) * Math.sign(s.vx);
      if (s.r > 500 && Math.abs(s.x) % 3 < 2) this.sear((s.x - Math.sign(s.vx) * 200) * MM, Math.sign(s.vx), s.r * MM);
      this.trail((s.x - Math.sign(s.vx) * s.r) * MM, s.y * MM, s.element);
      this.trail((s.x - Math.sign(s.vx) * s.r) * MM, s.y * MM, s.element);
    }
    for (const [s, o] of this.orbs)
      if (!o.used) {
        this.dispose(o.group);
        this.orbs.delete(s);
      }
  }
  private dispose(o: THREE.Object3D) {
    this.group.remove(o);
    o.traverse((m) => {
      const q = m as THREE.Mesh;
      if (q.isMesh) {
        const mat = q.material as THREE.MeshBasicNodeMaterial;
        if (mat.userData.kind) this.spare[mat.userData.kind as Kind].push(mat);
        if (q.userData.own) q.geometry.dispose();
      }
    });
  }
  update(dt: number, time: number) {
    this.growFangs(dt);
    this.growIce(dt);
    this.shard.update(dt);
    this.time.value = time;
    this.streak.update(dt);
    this.puff.update(dt);
    this.flame.update(dt);
    this.rock.update(dt);
    this.quill.update(dt);
    this.timed = this.timed.filter((e) => {
      e.t += dt;
      if (e.t >= e.life) {
        this.dispose(e.o);
        return false;
      }
      e.tick(e.o, e.t / e.life);
      return true;
    });
  }
}
