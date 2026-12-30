import { gleams } from '../gleam';
import {
  PALETTE,
  Pool,
  Ribbon,
  clock,
  fireMat,
  glowMat,
  hot,
  quill,
  quillMat,
  shard,
  smokeMat,
  sparkMat,
  type Kind,
  type N,
  type Timed,
} from './pool';
import * as THREE from 'three/webgpu';
import type { Element } from '../../sim/types';
import {
  atan,
  cos,
  exp,
  float,
  length,
  materialColor,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  positionLocal,
  sin,
  smoothstep,
  uniform,
  uv,
  vec2,
  vec3,
} from 'three/tsl';

/** The box of paints: particles, glowing sheets and their materials. Everything above only decides where to put them. */
export class Paints {
  protected ribbons = [new Ribbon(), new Ribbon()];
  swipe(i: number, on: boolean, a: THREE.Vector3, b: THREE.Vector3, el: Element, ticks: number) {
    this.ribbons[i].update(on, a, b, hot(PALETTE[el].mid, 1.1), ticks);
  }
  readonly group = new THREE.Group();
  protected streak = new Pool(new THREE.PlaneGeometry(2, 2), 420, sparkMat());
  protected puff = new Pool(new THREE.PlaneGeometry(4, 4), 170, smokeMat());
  protected flame = new Pool(new THREE.PlaneGeometry(3, 3.6), 260, fireMat());
  protected quill = new Pool(quill(), 120, quillMat());
  protected rock = new Pool(shard(), 120, new THREE.MeshStandardNodeMaterial({ roughness: 0.9 }));
  protected timed: Timed[] = [];
  protected time = clock;
  protected ring = new THREE.PlaneGeometry(2.3, 2.3);
  protected disc = new THREE.PlaneGeometry(2, 2);
  protected ringMat() {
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
  protected discMat() {
    const m = glowMat(),
      d: N = length(uv().sub(0.5)).mul(2),
      o: N = uniform(1);
    m.colorNode = materialColor;
    m.opacityNode = smoothstep(1, 0, d).pow(2.2).mul(o);
    m.userData.o = o;
    return m;
  }
  /** White-hot core, torn rays and a long thin glint: how a camera sees a hard flash. */
  protected flareMat() {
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
  protected slash = this.crescent();

  constructor() {
    this.group.add(...this.ribbons.map((r) => r.mesh), this.puff.mesh, this.rock.mesh, this.quill.mesh, this.flame.mesh, this.streak.mesh);
  }

  protected crescent() {
    return new THREE.RingGeometry(0.62, 1, 40, 1, -1.2, 2.5);
  }
  protected slashMat() {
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
  protected spare: Record<Kind, THREE.MeshBasicNodeMaterial[]> = { glow: [], ring: [], disc: [], flare: [], slash: [], orb: [], beam: [] };
  protected build: Record<Kind, () => THREE.MeshBasicNodeMaterial> = {
    glow: () => glowMat({ side: THREE.DoubleSide }),
    ring: () => this.ringMat(),
    disc: () => this.discMat(),
    flare: () => this.flareMat(),
    slash: () => this.slashMat(),
    orb: () => this.orbMat(),
    beam: () => this.beamMat(),
  };
  protected take(kind: Kind) {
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
  /** Whatever flares up lights those around it: the larger and brighter the flare, the farther. No effect has to ask for it. */
  private shine(m: THREE.Mesh, c: THREE.Color, life: number) {
    const size = m.scale.y,
      o = (m.material as THREE.Material).userData.o.value as number;
    gleams.burst(
      m.position.x,
      m.position.y,
      { c, power: Math.min(1.1, 0.2 + size * 0.6) * Math.min(1, o), reach: 1.6 + size * 2 },
      life + 0.12,
      m.position.z,
    );
  }
  protected temp(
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
    if (kind === 'flare') this.shine(m, c, life);
    return m;
  }
  /** Light that comes down around the chosen beast: a bright shaft with threads rising in it. */
  protected beamMat() {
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

  /** A ball of living energy: turbulence streams back over a white-hot heart. */
  protected orbMat() {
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
  protected dispose(o: THREE.Object3D) {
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
}
