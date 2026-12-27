import * as THREE from 'three/webgpu';
import { float, mix, mx_noise_float, normalView, positionLocal, smoothstep, uv, vec3 } from 'three/tsl';
import type { Shot } from '../../sim/types';
import { herdMat, type Herd } from '../herd';
import { MM } from '../units';
import { Orb, PALETTE, hot, type N } from './pool';
import { Sun } from './sun';

const P = PALETTE.thread,
  YARN = ['#ff4a68', '#ffd166', '#fff1da', '#38b6b0'];
const rnd = (k: number) => (Math.random() - 0.5) * k;
const opacity = (o: THREE.Object3D) => ((o as THREE.Mesh).material as THREE.Material).userData.o as { value: number };
type Spot = { x: number; y: number; z?: number };

/** A twisted thread between two places. It is bent anew every tick and disappears when nobody asks for it any more. */
class Strand {
  static readonly RINGS = 30;
  static readonly ROUND = 5;
  readonly mesh: THREE.Mesh;
  private at: THREE.BufferAttribute;
  private way: THREE.BufferAttribute;
  /** ticks for which it is still shown */
  left = 0;
  constructor(mat: THREE.Material) {
    const { RINGS, ROUND } = Strand,
      n = (RINGS + 1) * (ROUND + 1),
      g = new THREE.BufferGeometry(),
      u = new Float32Array(n * 2),
      ix: number[] = [];
    for (let i = 0; i <= RINGS; i++)
      for (let k = 0; k <= ROUND; k++) {
        u.set([k / ROUND, i / RINGS], (i * (ROUND + 1) + k) * 2);
        if (i < RINGS && k < ROUND) {
          const a = i * (ROUND + 1) + k,
            b = a + ROUND + 1;
          ix.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
    this.at = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage) as THREE.BufferAttribute;
    this.way = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage) as THREE.BufferAttribute;
    g.setAttribute('position', this.at);
    g.setAttribute('normal', this.way);
    g.setAttribute('uv', new THREE.BufferAttribute(u, 2));
    g.setIndex(ix);
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }
  private p = new THREE.Vector3();
  private q = new THREE.Vector3();
  private side = new THREE.Vector3();
  private up = new THREE.Vector3();
  /** `path` = the place at every share of the way, 0..1. */
  lay(path: (u: number, out: THREE.Vector3) => void, thick: number) {
    const { RINGS, ROUND } = Strand,
      { p, q, side, up } = this;
    for (let i = 0; i <= RINGS; i++) {
      const v = i / RINGS;
      path(Math.min(1, v + 0.01), q);
      path(Math.max(0, v - 0.01), p);
      q.sub(p).normalize();
      path(v, p);
      side.set(-q.y, q.x, 0);
      if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
      side.normalize();
      up.crossVectors(q, side);
      for (let k = 0; k <= ROUND; k++) {
        const a = (k / ROUND) * Math.PI * 2,
          c = Math.cos(a),
          s = Math.sin(a),
          at = i * (ROUND + 1) + k,
          x = side.x * c + up.x * s,
          y = side.y * c + up.y * s,
          z = side.z * c + up.z * s;
        this.at.setXYZ(at, p.x + x * thick, p.y + y * thick, p.z + z * thick);
        this.way.setXYZ(at, x, y, z);
      }
    }
    this.at.needsUpdate = this.way.needsUpdate = true;
    this.left = 2;
    this.mesh.visible = true;
  }
}

/** Thread: what is spun, what is tied, and those it is shorn from. */
export class Thread extends Sun {
  private strands = new Map<string, Strand>();
  private twine?: THREE.Material;
  /** The flock of either side, if there is one. */
  herds: (Herd | undefined)[] = [];
  private fleece: THREE.MeshStandardNodeMaterial[] = [];
  /** Two colours wound round each other, and a light that runs along them. */
  private yarnMat() {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.7 }),
      p: N = uv(),
      turn: N = p.x.add(p.y.mul(46)).fract(),
      ply: N = smoothstep(0.42, 0.5, turn).mul(smoothstep(1, 0.92, turn)),
      run: N = p.y.sub(this.time.mul(1.4)).fract(),
      rim: N = (normalView as N).z.abs().oneMinus().clamp(0, 1);
    m.colorNode = mix(vec3(0.86, 0.05, 0.12), vec3(1, 0.66, 0.2), ply);
    m.emissiveNode = mix(vec3(0.9, 0.06, 0.16), vec3(1, 0.6, 0.18), ply)
      .mul(float(0.55).add(rim.mul(0.5)))
      .add(
        vec3(1, 0.86, 0.6)
          .mul(smoothstep(0.9, 1, run))
          .mul(1.6),
      );
    return m;
  }
  /** Draws a thread for this tick. `sag` = how far its middle hangs, metres; `sway` = how much it trembles. */
  strand(key: string, a: Spot, b: Spot, sag = 0.1, sway = 0, thick = 0.013) {
    const t = this.time.value * 34;
    this.wind(
      key,
      (u, out) => {
        const w = 4 * u * (1 - u);
        out.set(
          a.x + (b.x - a.x) * u,
          a.y + (b.y - a.y) * u - sag * w + sway * w * Math.sin(u * 15 + t),
          (a.z ?? 0.3) + ((b.z ?? 0.3) - (a.z ?? 0.3)) * u + sway * w * 0.6 * Math.cos(u * 11 + t),
        );
        out.y = Math.max(thick, out.y);
      },
      thick,
    );
  }
  /** The same along any way. */
  wind(key: string, path: (u: number, out: THREE.Vector3) => void, thick = 0.013) {
    let s = this.strands.get(key);
    if (!s) {
      s = new Strand((this.twine ??= this.yarnMat()));
      this.strands.set(key, s);
      this.group.add(s.mesh);
    }
    s.lay(path, thick);
  }
  /** Loops round a body, `k` 0..1 = how much of it is wound already. */
  loops(key: string, x: number, y: number, h: number, r: number, k: number, turns = 7) {
    if (k <= 0) return;
    const spin = this.time.value * 7;
    this.wind(
      key,
      (u, out) => {
        const v = u * k,
          a = v * turns * Math.PI * 2 + spin,
          w = r * (0.72 + 0.28 * Math.sin(v * Math.PI));
        out.set(x + Math.cos(a) * w, y + v * h, Math.sin(a) * w * 0.8);
      },
      0.016,
    );
  }
  /** A ball of yarn that hangs in the air for as long as somebody asks for it. */
  private hung?: THREE.Mesh;
  private left = 0;
  clew(x: number, y: number, z: number, r: number) {
    const a = this.time.value * 5;
    if (!this.hung) this.group.add((this.hung = new THREE.Mesh(this.ball, (this.wool ??= this.clewMat()))));
    this.hung.position.set(x, y, z);
    this.hung.rotation.set(a * 0.7, a, 0);
    this.hung.scale.setScalar(r);
    this.hung.visible = true;
    this.left = 3;
  }
  /** Bits of coloured wool that float down more slowly than anything else here. */
  fluff(x: number, y: number, n: number, v: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28,
        s = v * (0.3 + Math.random() * 0.8);
      this.streak.add(hot(YARN[i % 4], 1.15), {
        x: x + Math.cos(a) * 0.2,
        y: y + Math.sin(a) * 0.3,
        z: 0.4 + rnd(0.8),
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s + 1,
        g: 2.6,
        drag: 0.9,
        life: 0.45 + Math.random() * 0.6,
        size: 0.018 + Math.random() * 0.02,
        long: 0.4,
      });
    }
  }
  /** A stitched cross and a rhomb: her sign, for as long as a blink. */
  stitch(x: number, y: number, r: number, life = 0.4, z = 0.75) {
    for (const [k, turn, c] of [
      [1, 0.785, P.mid],
      [0.62, 0.785, '#ffd166'],
    ] as const)
      for (let i = 0; i < 4; i++) {
        const a = turn + (i / 4) * Math.PI * 2,
          m = this.temp(
            this.disc,
            hot(c, 1.7),
            x + Math.cos(a) * r * k * 0.7,
            y + Math.sin(a) * r * k * 0.7,
            z,
            life,
            (o, u) => {
              const grow = 1 - (1 - Math.min(1, u * 3)) ** 3;
              o.scale.set(r * k * 1.5 * grow, 0.07 + 0.05 * k, 1);
              opacity(o).value = 0.95 * (1 - u) ** 1.2;
            },
            'disc',
          );
        m.rotation.z = a + Math.PI / 2;
      }
  }
  /** Around her when she is strong. */
  protected spun(x: number, y: number, h: number, strong: boolean) {
    // Ends of thread rise around her and turn, as if somebody were winding them.
    if (Math.random() < (strong ? 1 : 0.35)) this.fluff(x + (Math.random() - 0.5) * 1.1, y + Math.random() * h, strong ? 2 : 1, 1.3);
    if (Math.random() < (strong ? 0.09 : 0.012))
      this.stitch(x + (Math.random() - 0.5) * 1.4, y + h * (0.3 + Math.random() * 0.6), 0.16, 0.6, -0.5);
  }
  /** The thread has been cut: both ends fly off, and there is lint in the air. */
  snap(x: number, y: number) {
    this.fluff(x, y, 14, 4);
    this.shock(x, y, P.core, 0.8, 0.2);
  }
  /** Hoofs of one of the flock: earth, a little gold, no fire at all. */
  patter(x: number, big = 1) {
    this.dust(x, Math.round(3 * big), 1.1);
    if (Math.random() < 0.6) this.glints(x, 0.5, 1, 1.4);
  }
  private wool?: THREE.Material;
  private ball = new THREE.SphereGeometry(1, 30, 22);
  private clewMat() {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.75 }),
      p: N = positionLocal,
      // three bundles of thread, each wound round an axis of its own
      band = (x: N, y: N, k: number): N =>
        x
          .mul(k)
          .add(mx_noise_float(p.mul(2.4)).mul(0.6))
          .add(y.mul(2))
          .fract(),
      a: N = band(p.x.add(p.y.mul(0.4)), p.z, 10),
      b: N = band(p.y.sub(p.z.mul(0.5)), p.x, 10),
      where: N = smoothstep(-0.05, 0.05, mx_noise_float(p.mul(1.5).add(4))),
      t: N = mix(a, b, where),
      cord: N = smoothstep(0, 0.32, t).mul(smoothstep(1, 0.68, t)),
      red: N = smoothstep(-0.12, 0.02, mx_noise_float(p.mul(1.9).sub(7))),
      c: N = mix(vec3(1, 0.62, 0.17), vec3(0.88, 0.05, 0.13), red);
    m.colorNode = c.mul(cord.mul(0.75).add(0.25));
    m.emissiveNode = c.mul(cord).mul(0.45);
    return m;
  }
  protected threadShot(s: Shot): Orb {
    if (s.move === 'flock' || s.move === 'ram') return this.ewe(s);
    const o = new Orb(),
      r = s.r * MM,
      side = Math.sign(s.vx),
      core = new THREE.Mesh(this.ball, (this.wool ??= this.clewMat())),
      halo = new THREE.Mesh(this.disc, this.take('disc')),
      mat = halo.material as THREE.MeshBasicNodeMaterial;
    mat.color.copy(hot(P.mid, 1.1));
    mat.userData.o.value = 0.42;
    halo.scale.set(r * 4.2, r * 3, 1);
    halo.position.set(-side * r * 0.8, 0, -0.3);
    halo.renderOrder = 4;
    core.scale.setScalar(r * 1.05);
    core.castShadow = true;
    o.group.add(core, halo);
    const from = s.x * MM;
    let n = 0;
    o.live = () => {
      n++;
      core.rotation.z = -side * n * 0.34;
      core.rotation.x = 0.4;
      // it unwinds as it goes; the other end stays with her
      const x = s.x * MM,
        y = s.y * MM;
      this.strand(`clew${s.owner}`, { x: from - side * 0.2, y: y + 0.15 }, { x: x - side * r, y }, 0.08, 0.05);
      if (n % 3 === 0) this.fluff(x - side * r, y, 1, 0.8);
    };
    this.group.add(o.group);
    return o;
  }
  private runs = 0;
  /** One of the flock. If the picture of it is not ready, dust will have to do. */
  private ewe(s: Shot): Orb {
    const o = new Orb(),
      g = this.herds[s.owner],
      ram = s.move === 'ram',
      n = this.runs++,
      lane = ram ? 0.25 : [-0.75, 0.55, -0.15, 0.95, -1.05, 0.3][n % 6],
      size = ram ? 1.22 : 0.74 + ((n * 0.37) % 1) * 0.16;
    let t = 0;
    if (g) {
      const mat = (this.fleece[n % 8] ??= herdMat((n % 8) * 1.7)),
        m = new THREE.Mesh(g, mat);
      m.castShadow = true;
      m.frustumCulled = false;
      m.rotation.y = s.vx > 0 ? 0 : Math.PI;
      m.position.set(0, -s.y * MM, lane);
      o.group.add(m);
      o.live = () => {
        t++;
        // spun out of the air, thread by thread
        const k = Math.min(1, t / 7);
        m.scale.setScalar(size * (0.3 + 0.7 * k));
        if (t === 1) this.fluff(s.x * MM, 0.7, 5, 2.4);
        if (t % 5 === 0) this.patter(s.x * MM - Math.sign(s.vx) * 0.4, ram ? 2 : 1);
      };
    } else
      o.live = () => {
        if (t++ % 2 === 0) this.patter(s.x * MM, 2);
      };
    this.group.add(o.group);
    return o;
  }
  private pasture = new Map<string, { m: THREE.Mesh; left: number }>();
  /** One of the flock where a picture wants it, for this tick. */
  sheep(key: string, x: number, facing: number, z: number, size: number) {
    const g = this.herds.find((q) => q && !q.userData.night);
    if (!g) return;
    let s = this.pasture.get(key);
    if (!s) {
      const n = this.pasture.size;
      s = { m: new THREE.Mesh(g, (this.fleece[n % 8] ??= herdMat((n % 8) * 1.7))), left: 0 };
      s.m.castShadow = true;
      s.m.frustumCulled = false;
      this.pasture.set(key, s);
      this.group.add(s.m);
    }
    s.m.geometry = g;
    s.m.position.set(x, 0, z);
    s.m.rotation.y = facing > 0 ? 0 : Math.PI;
    s.m.scale.setScalar(size);
    s.m.visible = true;
    s.left = 2;
    if (Math.random() < 0.16) this.patter(x);
  }
  /** Threads nobody has asked for since the last picture go. */
  protected slacken(dt: number) {
    if (this.hung?.visible && (this.left -= dt * 60) <= 0) this.hung.visible = false;
    for (const s of this.strands.values()) if (s.left > 0 && (s.left -= dt * 60) <= 0) s.mesh.visible = false;
    for (const s of this.pasture.values()) if (s.left > 0 && (s.left -= dt * 60) <= 0) s.m.visible = false;
  }
}
