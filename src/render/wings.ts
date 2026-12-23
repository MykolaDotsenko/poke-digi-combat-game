import * as THREE from 'three/webgpu';
import { abs, attribute, float, mix, mx_noise_float, sin, smoothstep, uniform, uv, vec3 } from 'three/tsl';
import type { CharId } from '../sim/types';
import { lookOf, type Look } from './look';

/* TSL node types are loose, so the shader code below works on `any`. */
type N = any;
const RAD = Math.PI / 180,
  lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** One vane: where on the arm it grows, how long and wide it is, and which row it belongs to. */
interface Vane {
  i: number;
  len: number;
  w: number;
  row: number;
  gap: number;
}
const STEPS = 9;

/**
 * Wings of the divine stage. The lynx wears feathers of light, the lizard a fan of blades fresh from the forge.
 * They are drawn anew every frame from two numbers, how far they are open and how they beat, and hang a little behind the body.
 */
export class Wings {
  readonly group = new THREE.Group();
  private vanes: Vane[] = [];
  private mesh: THREE.Mesh;
  private pos: THREE.BufferAttribute;
  private on = uniform(0);
  private clock = uniform(0);
  private ghost = uniform(0);
  private open = 0;
  private openV = 0;
  private beat = 0;
  private flap = 0;
  private q = new THREE.Quaternion();
  private born = false;
  private tails?: { mesh: THREE.Mesh; pos: THREE.BufferAttribute; pts: THREE.Vector3[][] };
  private readonly storm: boolean;
  private readonly look: Look['wings'];
  constructor(char: CharId, echo: boolean) {
    const look = (this.look = lookOf(char).wings);
    this.storm = look.kind === 'feather';
    this.ghost.value = echo ? 1 : 0;
    const row = (n: number, r: number, len: (i: number) => number, w: number, gap = 0) => {
      for (let k = 0; k < n; k++) {
        const i = k / (n - 1);
        this.vanes.push({ i, len: len(i), w, row: r, gap });
      }
    };
    look.rows.forEach((v, r) => row(v.n, r, v.len, v.w, v.gap));
    const V = (STEPS + 1) * 3,
      count = this.vanes.length * 2 * V,
      uvs = new Float32Array(count * 2),
      mark = new Float32Array(count * 2),
      idx: number[] = [];
    let n = 0;
    for (let side = 0; side < 2; side++)
      for (const v of this.vanes) {
        const at = n;
        for (let s = 0; s <= STEPS; s++)
          for (let c = 0; c < 3; c++, n++) {
            uvs[n * 2] = c - 1;
            uvs[n * 2 + 1] = s / STEPS;
            mark[n * 2] = v.i * 7.3 + v.row * 2.1 + side * 0.7;
            mark[n * 2 + 1] = v.row;
          }
        for (let s = 0; s < STEPS; s++)
          for (let c = 0; c < 2; c++) {
            const a = at + s * 3 + c;
            idx.push(a, a + 1, a + 3, a + 3, a + 1, a + 4);
          }
      }
    const g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
    this.pos.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos);
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    g.setAttribute('mark', new THREE.BufferAttribute(mark, 2));
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, this.light(false));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1;
    this.group.add(this.mesh);
    this.group.visible = false;
    if (look.ribbons) {
      // Two ribbons of light trail from the tips of the ears.
      const L = 15,
        t = new THREE.BufferGeometry(),
        p = new THREE.BufferAttribute(new Float32Array(2 * L * 3 * 3), 3),
        tu = new Float32Array(2 * L * 3 * 2),
        tm = new Float32Array(2 * L * 3 * 2),
        ti: number[] = [];
      for (let s = 0; s < 2; s++)
        for (let i = 0; i < L; i++)
          for (let c = 0; c < 3; c++) {
            const k = (s * L + i) * 3 + c;
            tu[k * 2] = c - 1;
            tu[k * 2 + 1] = i / (L - 1);
            tm[k * 2] = s * 3;
            tm[k * 2 + 1] = 3;
            if (i < L - 1 && c < 2) ti.push(k, k + 1, k + 3, k + 3, k + 1, k + 4);
          }
      p.setUsage(THREE.DynamicDrawUsage);
      t.setAttribute('position', p);
      t.setAttribute('uv', new THREE.BufferAttribute(tu, 2));
      t.setAttribute('mark', new THREE.BufferAttribute(tm, 2));
      t.setIndex(ti);
      const mesh = new THREE.Mesh(t, this.light(true));
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.tails = { mesh, pos: p, pts: [0, 1].map(() => Array.from({ length: L }, () => new THREE.Vector3())) };
    }
  }
  private light(ribbon: boolean) {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }),
      { storm } = this,
      U: N = uv(),
      x: N = abs(U.x),
      v: N = U.y,
      k: N = attribute('mark', 'vec2'),
      t: N = this.clock,
      seed: N = k.x;
    const spine: N = smoothstep(0.16, 0.02, x).mul(smoothstep(1, 0.55, v)),
      edge: N = smoothstep(0.62, 0.98, x);
    if (storm) {
      const barb: N = sin(
          v
            .mul(ribbon ? 9 : 52)
            .sub(x.mul(9))
            .add(seed.mul(3)),
        )
          .mul(0.5)
          .add(0.5),
        wear: N = mx_noise_float(vec3(U.x.mul(3), v.mul(7).sub(t.mul(1.1)), seed.mul(4))),
        spark: N = smoothstep(0.93, 1, sin(v.mul(5).sub(t.mul(4.2)).add(seed.mul(2.7))));
      const paint = (c?: readonly number[]): N => uniform(new THREE.Vector3(...((c ?? [1, 1, 1]) as [number, number, number]))),
        sky = [0, 1, 2].map((i) => paint(this.look.sky?.[i])),
        shaft = paint(this.look.shaft);
      let c: N = mix(sky[0], sky[1], smoothstep(0.05, 0.62, v));
      c = mix(c, sky[2], smoothstep(0.62, 1.05, v.add(wear.mul(0.12))));
      c = c.mul(barb.mul(0.2).add(0.72)).add(shaft.mul(spine.mul(0.5).add(edge.mul(0.28)).add(spark.mul(0.5))));
      c = c.mul(mix(float(0.86), float(1.06), smoothstep(0, 1, k.y)));
      m.colorNode = mix(c, vec3(0.4, 0.55, 1).mul(c.y), this.ghost.mul(0.8));
      m.opacityNode = (
        ribbon
          ? smoothstep(1, 0.3, v).mul(0.85)
          : smoothstep(1.02, 0.7, v.add(wear.mul(0.16)))
              .mul(0.6)
              .add(0.28)
              .mul(smoothstep(1.02, 0.93, v))
      )
        .mul(smoothstep(1, 0.8, x).mul(0.45).add(0.55))
        .mul(this.on);
    } else {
      const flow: N = mx_noise_float(vec3(U.x.mul(2.2), v.mul(4.6).sub(t.mul(1.7)), seed.mul(5))),
        heat: N = float(1).sub(v).mul(0.78).add(flow.mul(0.26)).add(float(1).sub(x).mul(0.22)),
        ridge: N = U.x.greaterThan(0).select(float(1), float(0.72));
      let c: N = mix(vec3(0.42, 0.02, 0.015), vec3(0.95, 0.19, 0.015), smoothstep(0.08, 0.42, heat));
      c = mix(c, vec3(1, 0.58, 0.1), smoothstep(0.45, 0.85, heat));
      c = mix(c, vec3(1, 0.92, 0.62), smoothstep(0.88, 1.15, heat));
      c = c.mul(ridge).add(vec3(1, 0.55, 0.16).mul(spine.mul(0.18).add(edge.mul(0.34))));
      m.colorNode = mix(c, vec3(1, 0.2, 0.16).mul(c.y.mul(0.8).add(0.15)), this.ghost.mul(0.8));
      m.opacityNode = smoothstep(-0.1, 0.3, heat).mul(0.1).add(0.88).mul(this.on);
    }
    return m;
  }
  private wide = 0;
  rest() {
    this.on.value = 0;
    this.open = this.openV = this.beat = this.flap = 0;
    this.born = false;
    this.group.visible = false;
  }
  free() {
    for (const o of this.group.children) (o as THREE.Mesh).geometry.dispose();
  }
  /** Wings spread for a sculptor: one fixed shape around the point between the shoulder blades. */
  static still(char: CharId, root: THREE.Vector3) {
    const w = new Wings(char, false),
      g = new THREE.BufferGeometry(),
      src = w.mesh.geometry;
    w.wide = 34;
    w.open = 1.02;
    w.born = true;
    w.update(1, 1.02, 0, root, new THREE.Quaternion(), [new THREE.Vector3(), new THREE.Vector3()], new THREE.Vector3(1, 0, 0), 0, 0);
    g.setAttribute('position', new THREE.BufferAttribute((w.pos.array as Float32Array).slice(), 3));
    g.setIndex(src.index);
    g.computeVertexNormals();
    return g;
  }
  /** Spreads both wings at once, for the moment of birth and for great blows. */
  burst(k = 0.22) {
    this.openV += k;
  }
  /**
   * `show` 0..1 lets them grow; `want` is how far they should open; `beating` > 0 makes them work.
   * `root` is the point between the shoulder blades and `turn` the way the chest faces, both in the space of the group's parent.
   */
  update(
    show: number,
    want: number,
    beating: number,
    root: THREE.Vector3,
    turn: THREE.Quaternion,
    ears: THREE.Vector3[],
    fwd: THREE.Vector3,
    ticks: number,
    time: number,
  ) {
    this.on.value += (show * (want < 0.1 ? 0.55 : 1) - this.on.value) * Math.min(1, 0.2 * Math.max(1, ticks));
    this.clock.value = time;
    this.group.visible = show > 0.01 || this.on.value > 0.02;
    if (!this.group.visible) {
      this.born = false;
      this.open = this.openV = 0;
      return;
    }
    if (!this.born) {
      this.born = true;
      this.q.copy(turn);
      this.tails?.pts.forEach((p, s) => p.forEach((x) => x.copy(ears[s])));
    }
    for (let i = 0; i < Math.min(ticks, 6); i++) {
      this.openV += (want * show - this.open) * 0.045 - this.openV * 0.24;
      this.open += this.openV;
      this.beat += (beating - this.beat) * 0.16;
      this.flap += 0.12 + this.beat * 0.26;
      this.q.slerp(turn, 0.24);
    }
    const o = Math.max(0, Math.min(1.35, this.open)),
      wave = Math.sin(this.flap) * (0.05 + this.beat * 0.34),
      B = this.b.set(-1, 0, 0).applyQuaternion(this.q),
      U = this.u.set(0, 1, 0).applyQuaternion(this.q),
      O = this.o.set(0, 0, 1).applyQuaternion(this.q),
      P = this.pos.array as Float32Array,
      { storm } = this;
    let n = 0;
    const s1 = storm ? 0.52 : 0.46,
      s2 = storm ? 0.6 : 0.52,
      a1 = lerp(118, 58, o) * RAD + wave * 0.8,
      a2 = lerp(30, 34, o) * RAD + wave * 1.15,
      grow = 0.35 + 0.65 * Math.min(1, show * 1.1);
    for (let side = 0; side < 2; side++) {
      const z = side ? 1 : -1,
        sweep = (lerp(12, storm ? 38 : 34, o) + this.wide) * RAD,
        cs = Math.cos(sweep),
        sn = Math.sin(sweep) * z;
      for (const v of this.vanes) {
        // The arm: up from the shoulder blade to the wrist, then outwards.
        const k = v.i * 2,
          x0 = k < 1 ? Math.cos(a1) * s1 * k : Math.cos(a1) * s1 + Math.cos(a2) * s2 * (k - 1),
          y0 = k < 1 ? Math.sin(a1) * s1 * k : Math.sin(a1) * s1 + Math.sin(a2) * s2 * (k - 1);
        const late = Math.sin(this.flap - 0.7 - v.i * 0.5) * (0.03 + this.beat * 0.3),
          dir =
            lerp(lerp(-96, -74, v.i), lerp(storm ? -78 : -62, storm ? 30 : 58, v.i ** 1.15), Math.min(1.2, o)) * RAD + late - v.row * 0.05,
          len = v.len * lerp(0.82, 1, Math.min(1, o)) * grow,
          bend = (storm ? -0.34 : -0.05) * (1 - v.i * 0.35);
        let x = x0 + Math.cos(dir) * v.gap * o,
          y = y0 + Math.sin(dir) * v.gap * o,
          a = dir;
        for (let s = 0; s <= STEPS; s++) {
          const u = s / STEPS,
            wide =
              v.w *
              (storm
                ? Math.min(1, 0.3 + u * 3.4) * Math.sqrt(Math.max(0, 1 - u ** 5)) * 1.0
                : u < 0.16
                  ? 0.35 + u * 4
                  : 1 - ((u - 0.16) / 0.84) ** 1.7) *
              lerp(0.7, 1, Math.min(1, o)) *
              grow,
            px = -Math.sin(a),
            py = Math.cos(a);
          for (let c = -1; c <= 1; c++, n++) {
            const X = x + px * wide * c,
              Y = y + py * wide * c,
              D = (v.row * 0.02 + v.i * 0.012) * (c ? 1 : 1) + (c ? 0 : storm ? 0.006 : 0.018) + u * u * len * 0.12 * (0.4 + o * 0.6);
            const bx = X * cs - D * sn,
              oz = X * sn + D * cs * z,
              i3 = n * 3;
            P[i3] = root.x + B.x * bx + U.x * Y + O.x * oz;
            P[i3 + 1] = root.y + B.y * bx + U.y * Y + O.y * oz;
            P[i3 + 2] = root.z + B.z * bx + U.z * Y + O.z * oz;
          }
          x += (Math.cos(a) * len) / STEPS;
          y += (Math.sin(a) * len) / STEPS;
          a += bend / STEPS + late * 0.06;
        }
      }
    }
    this.pos.needsUpdate = true;
    if (this.tails) this.stream(ears, fwd, ticks, time);
  }
  private stream(ears: THREE.Vector3[], fwd: THREE.Vector3, ticks: number, time: number) {
    const { pts, pos } = this.tails!,
      P = pos.array as Float32Array,
      d = this.b;
    let n = 0;
    pts.forEach((p, s) => {
      p[0].copy(ears[s]);
      for (let r = 0; r < Math.min(ticks, 4); r++)
        for (let i = 1; i < p.length; i++) {
          const u = i / p.length;
          d.set(
            -fwd.x * 0.9,
            0.75 - u * 2.1 + Math.sin(time * 3 - i * 0.55 + s * 1.7) * 0.35,
            -fwd.z * 0.9 + Math.sin(time * 2.3 - i * 0.5 + s * 2.4) * 0.3,
          )
            .normalize()
            .multiplyScalar(0.062)
            .add(p[i - 1]);
          p[i].lerp(d, 0.34);
          d.copy(p[i]).sub(p[i - 1]);
          const L = d.length();
          if (L > 0.085) p[i].copy(p[i - 1]).addScaledVector(d, 0.085 / L);
        }
      for (let i = 0; i < p.length; i++) {
        d.copy(p[Math.min(p.length - 1, i + 1)])
          .sub(p[Math.max(0, i - 1)])
          .normalize();
        const u = i / (p.length - 1),
          w = 0.034 * Math.min(1, 0.35 + u * 3) * (1 - u ** 3 * 0.85),
          l = Math.hypot(d.x, d.y) || 1;
        for (let c = -1; c <= 1; c++, n++) {
          P[n * 3] = p[i].x - (d.y / l) * w * c;
          P[n * 3 + 1] = p[i].y + (d.x / l) * w * c;
          P[n * 3 + 2] = p[i].z + w * c * 0.3;
        }
      }
    });
    pos.needsUpdate = true;
  }
  private b = new THREE.Vector3();
  private u = new THREE.Vector3();
  private o = new THREE.Vector3();
}
