import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Armour of the divine stage. Nothing here is a stored model: every plate measures the body it sits on and is
 * forged to that shape, then rides on one bone. All gold is one mesh and all stones another.
 */
type V3 = THREE.Vector3;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  TAU = Math.PI * 2;
export interface Regalia {
  gold: THREE.BufferGeometry;
  stone: THREE.BufferGeometry;
}
interface Sample {
  p: V3;
  bone: string;
}

export class Smith {
  gold: THREE.BufferGeometry[] = [];
  stone: THREE.BufferGeometry[] = [];
  private skin: Sample[] = [];
  private limbs = new Map<string, Sample[]>();
  private index = new Map<string, number>();
  private at = new Map<string, V3>();
  constructor(model: THREE.Object3D) {
    model.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (!m.isSkinnedMesh || this.skin.length > 9000 || m.geometry.attributes.position.count < 9000) return;
      m.skeleton.bones.forEach((b, i) => {
        this.index.set(b.name, i);
        this.at.set(b.name, V().setFromMatrixPosition(m.skeleton.boneInverses[i].clone().invert()));
      });
      const { position: p, skinIndex: si, skinWeight: sw } = m.geometry.attributes;
      for (let i = 0; i < p.count; i++) {
        let best = 0;
        for (let j = 1; j < 4; j++) if (sw.getComponent(i, j) > sw.getComponent(i, best)) best = j;
        this.skin.push({ p: V().fromBufferAttribute(p, i), bone: m.skeleton.bones[si.getComponent(i, best)].name });
      }
    });
    for (const s of this.skin) {
      const l = this.limbs.get(s.bone);
      if (l) l.push(s);
      else this.limbs.set(s.bone, [s]);
    }
  }
  bone(n: string) {
    return this.at.get(n)!.clone();
  }
  /** Hands a finished part over to its bone. */
  private put(list: THREE.BufferGeometry[], g: THREE.BufferGeometry, bone: string) {
    const q = g.index ? g.toNonIndexed() : g,
      n = q.attributes.position.count,
      id = this.index.get(bone)!,
      si = new Uint16Array(n * 4),
      sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      si[i * 4] = id;
      sw[i * 4] = 1;
    }
    for (const k of Object.keys(q.attributes)) if (!/^(position|normal|uv)$/.test(k)) q.deleteAttribute(k);
    q.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    q.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    q.morphAttributes = {};
    list.push(q);
  }
  /** A sheet of metal given by a grid of points; normals stay smooth, also over the seam of a closed ring. */
  private sheet(rows: number, cols: number, f: (r: number, c: number) => V3, bone: string, ring: boolean) {
    const g = new THREE.BufferGeometry(),
      pos: number[] = [],
      uv: number[] = [],
      idx: number[] = [];
    for (let r = 0; r <= rows; r++)
      for (let c = 0; c <= cols; c++) {
        const p = f(r / rows, c / cols);
        pos.push(p.x, p.y, p.z);
        uv.push(c / cols, r / rows);
      }
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const a = r * (cols + 1) + c,
          b = a + cols + 1;
        idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    if (ring) {
      const n = g.attributes.normal,
        a = V(),
        b = V();
      for (let r = 0; r <= rows; r++) {
        const i = r * (cols + 1),
          j = i + cols;
        a.fromBufferAttribute(n, i).add(b.fromBufferAttribute(n, j)).normalize();
        n.setXYZ(i, a.x, a.y, a.z);
        n.setXYZ(j, a.x, a.y, a.z);
      }
    }
    this.put(this.gold, g, bone);
  }
  /**
   * A cuff hammered around a limb. `t` runs along the bone, `a` around it with 0 at the front of the body.
   * `top`/`foot` push the edges out of line (points, scallops); `arc` leaves the cuff open, centred on `mid`.
   */
  cuff(o: {
    bone: string;
    from: V3;
    to: V3;
    t: [number, number];
    near?: string[];
    pad?: number;
    flare?: [number, number];
    top?: (a: number) => number;
    foot?: (a: number) => number;
    mid?: number;
    arc?: number;
    reach?: number;
    roll?: number;
  }) {
    const {
        from,
        to,
        t: [t0, t1],
        pad = 0.016,
        flare = [0, 0],
        mid = 0,
        arc = TAU,
        reach = 0.5,
        roll = 0.014,
      } = o,
      near = new Set(o.near ?? [o.bone]),
      axis = to.clone().sub(from),
      len = axis.length();
    axis.divideScalar(len);
    const e1 = V(1, 0, 0).addScaledVector(axis, -axis.x).normalize(),
      e2 = axis.clone().cross(e1).normalize(),
      A = 40,
      H = 14,
      lo = t0 * len - 0.12,
      hi = t1 * len + 0.12,
      R = Array.from({ length: H }, () => new Float32Array(A)),
      d = V();
    for (const s of this.skin)
      if (near.has(s.bone)) {
        d.copy(s.p).sub(from);
        const h = d.dot(axis);
        if (h < lo || h > hi) continue;
        const x = d.dot(e1),
          y = d.dot(e2),
          r = Math.hypot(x, y);
        if (r > reach) continue;
        const a = Math.floor(((Math.atan2(y, x) / TAU + 1) % 1) * A) % A,
          k = Math.min(H - 1, Math.floor(((h - lo) / (hi - lo)) * H));
        R[k][a] = Math.max(R[k][a], r);
      }
    // Gaps are filled from the neighbours; the result is smoothed outwards only, so that nothing pokes through.
    for (let n = 0; n < 24; n++)
      for (let k = 0; k < H; k++)
        for (let a = 0; a < A; a++)
          if (!R[k][a]) {
            let sum = 0,
              c = 0;
            for (const [u, v] of [
              [k, a + 1],
              [k, a + A - 1],
              [k - 1, a],
              [k + 1, a],
            ]) {
              const q = R[u]?.[v % A];
              if (q) {
                sum += q;
                c++;
              }
            }
            if (c) R[k][a] = sum / c;
          }
    for (let n = 0; n < 5; n++) {
      const was = R.map((x) => x.slice());
      for (let k = 0; k < H; k++)
        for (let a = 0; a < A; a++) {
          let sum = 0,
            c = 0;
          for (let u = -1; u <= 1; u++)
            for (let v = -1; v <= 1; v++) {
              const q = was[k + u]?.[(a + v + A) % A];
              if (q) {
                sum += q;
                c++;
              }
            }
          R[k][a] = Math.max(was[k][a] * (n < 3 ? 0.985 : 0.96), sum / c);
        }
    }
    const rad = (h: number, a: number) => {
      const x = Math.max(0, Math.min(H - 1.001, ((h - lo) / (hi - lo)) * H - 0.5)),
        y = ((((a / TAU) % 1) + 1) % 1) * A - 0.5,
        k = Math.floor(x),
        b = Math.floor(y),
        u = x - k,
        v = y - b,
        g = (i: number, j: number) => R[i][(j + A) % A];
      return (g(k, b) * (1 - v) + g(k, b + 1) * v) * (1 - u) + (g(k + 1, b) * (1 - v) + g(k + 1, b + 1) * v) * u;
    };
    const ring = arc >= TAU - 0.01,
      rows = 18;
    this.sheet(
      rows,
      ring ? 48 : 32,
      (r, c) => {
        const a = mid + (c - 0.5) * arc,
          side = ring ? 1 : Math.min(1, Math.min(c, 1 - c) * 9),
          lowEdge = t0 * len - (o.foot?.(a) ?? 0),
          topEdge = t1 * len + (o.top?.(a) ?? 0);
        // The first and last rows turn under, so the edge reads as thick metal.
        const v = r * rows,
          w = v < 2 ? 0 : v > rows - 2 ? 1 : (v - 2) / (rows - 4),
          h = lowEdge + (topEdge - lowEdge) * w,
          under = v < 1 || v > rows - 1 ? 1 : 0,
          lip = Math.exp(-(((w - 0) / 0.1) ** 2)) + Math.exp(-(((w - 1) / 0.1) ** 2));
        const out = rad(h, a) + (under ? -0.012 : (pad + lip * roll + flare[0] * (1 - w) ** 2 + flare[1] * w ** 2) * (0.25 + 0.75 * side));
        return from
          .clone()
          .addScaledVector(axis, h)
          .addScaledVector(e1, Math.cos(a) * out)
          .addScaledVector(e2, Math.sin(a) * out);
      },
      o.bone,
      ring,
    );
    return (t: number, a: number, extra = 0) => {
      const h = t * len,
        out = rad(h, a) + pad + extra;
      return {
        p: from
          .clone()
          .addScaledVector(axis, h)
          .addScaledVector(e1, Math.cos(a) * out)
          .addScaledVector(e2, Math.sin(a) * out),
        n: V().addScaledVector(e1, Math.cos(a)).addScaledVector(e2, Math.sin(a)),
      };
    };
  }
  /** Where a ray from `c` along `d` leaves the body. */
  surface(c: V3, d: V3, near: string[], cone = 0.965, reach = 0.6) {
    const q = V();
    let best = 0;
    for (const n of near)
      for (const s of this.limbs.get(n) ?? []) {
        q.copy(s.p).sub(c);
        const r = q.length();
        if (r < reach && r > best && q.dot(d) > r * cone) best = r;
      }
    return best;
  }
  /** Rounded plate over a joint, facing `dir`. Returns the way to put ornaments on it. */
  dome(o: { bone: string; c: V3; dir: V3; near: string[]; open: number; pad?: number; lift?: number; edge?: (a: number) => number }) {
    const { c, near, open, pad = 0.024, lift = 0 } = o,
      dir = o.dir.clone().normalize(),
      e1 = V(0, 1, 0).addScaledVector(dir, -dir.y).normalize(),
      e2 = dir.clone().cross(e1),
      N = 9,
      M = 20,
      R: number[][] = [];
    const ray = (p: number, a: number) =>
        dir
          .clone()
          .multiplyScalar(Math.cos(p))
          .addScaledVector(e1, Math.sin(p) * Math.cos(a))
          .addScaledVector(e2, Math.sin(p) * Math.sin(a)),
      top = open * 1.25;
    for (let i = 0; i <= N; i++) {
      R.push([]);
      for (let j = 0; j < M; j++) R[i].push(this.surface(c, ray((i / N) * top, (j / M) * TAU), near, 0.97, 0.46));
    }
    const mean = R.flat()
      .filter(Boolean)
      .reduce((a, b, _, l) => a + b / l.length, 0);
    for (const r of R) for (let j = 0; j < M; j++) if (!r[j]) r[j] = mean;
    for (let n = 0; n < 4; n++) {
      const was = R.map((x) => x.slice());
      for (let i = 0; i <= N; i++)
        for (let j = 0; j < M; j++) {
          let s = 0,
            k = 0;
          for (let u = -1; u <= 1; u++)
            for (let v = -1; v <= 1; v++)
              if (was[i + u]) {
                s += was[i + u][(j + v + M) % M];
                k++;
              }
          R[i][j] = i ? Math.max(was[i][j] * 0.97, s / k) : 0;
        }
      const pole = R[1].reduce((a, b) => a + b, 0) / M;
      R[0].fill(pole);
    }
    const point = (p: number, a: number, extra = 0) => {
      const x = Math.min(N - 0.001, (p / top) * N),
        y = ((((a / TAU) % 1) + 1) % 1) * M,
        i = Math.floor(x),
        j = Math.floor(y) % M,
        u = x - i,
        v = y - Math.floor(y),
        g = (k: number, l: number) => R[k][l % M];
      const r = (g(i, j) * (1 - v) + g(i, j + 1) * v) * (1 - u) + (g(i + 1, j) * (1 - v) + g(i + 1, j + 1) * v) * u;
      return c.clone().addScaledVector(ray(p, a), r + pad + extra);
    };
    const rows = 14;
    this.sheet(
      rows,
      44,
      (r, k) => {
        const a = -k * TAU,
          v = r * rows,
          w = Math.min(1, v / (rows - 1)),
          rim = open + (o.edge?.(a) ?? 0);
        return point(rim * w, a, v > rows - 1 ? -pad - 0.014 : Math.exp(-(((w - 1) / 0.09) ** 2)) * 0.016 + lift * w * w);
      },
      o.bone,
      true,
    );
    return { point, ray, dir };
  }
  /** Raised wire, for scrolls and rims. */
  wire(bone: string, pts: V3[], r: number, taper = false, stone = false) {
    const n = Math.max(8, pts.length * 3),
      g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, 7, false);
    if (taper) {
      const p = g.attributes.position,
        c = new THREE.CatmullRomCurve3(pts),
        q = V(),
        m = V();
      for (let i = 0; i <= n; i++) {
        c.getPointAt(i / n, m);
        const k = 0.25 + 0.75 * Math.sin(Math.min(1, (i / n) * 1.15 + 0.12) * Math.PI) ** 0.6;
        for (let j = 0; j <= 7; j++) {
          const at = i * 8 + j;
          q.fromBufferAttribute(p, at).sub(m).multiplyScalar(k).add(m);
          p.setXYZ(at, q.x, q.y, q.z);
        }
      }
    }
    this.put(stone ? this.stone : this.gold, g, bone);
  }
  /** Four-sided blade: ray of a sun, tooth of a crown or a crystal. `flat` turns its broad side. */
  spike(bone: string, root: V3, dir: V3, len: number, w: number, flat: V3, thick = 0.4, belly = 0.24, stone = false) {
    const d = dir.clone().normalize(),
      n = flat.clone().addScaledVector(d, -flat.dot(d)).normalize(),
      s = d.clone().cross(n),
      P = (h: number, a: number, b: number) =>
        root
          .clone()
          .addScaledVector(d, h)
          .addScaledVector(s, a * w)
          .addScaledVector(n, b * w * thick);
    const tip = P(len, 0, 0),
      base = P(-len * 0.06, 0, 0),
      ring = [P(len * belly, 1, 0), P(len * belly, 0, 1), P(len * belly, -1, 0), P(len * belly, 0, -1)],
      pos: number[] = [],
      uv: number[] = [];
    for (let i = 0; i < 4; i++)
      for (const [a, b, c, v] of [
        [ring[i], ring[(i + 1) % 4], tip, 1],
        [ring[(i + 1) % 4], ring[i], base, 0],
      ] as [V3, V3, V3, number][]) {
        pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
        uv.push(0, belly, 1, belly, 0.5, v);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    this.put(stone ? this.stone : this.gold, g, bone);
  }
  /** Round boss turned on a lathe, lying on the surface with its face towards `n`. */
  boss(bone: string, at: V3, n: V3, r: number, h: number) {
    const g = new THREE.LatheGeometry(
      [
        [0, h * 0.55],
        [0.42, h * 0.5],
        [0.5, h * 0.3],
        [0.62, h * 0.34],
        [0.8, h * 1],
        [0.92, h * 0.9],
        [1, h * 0.2],
        [1, -h * 1.4],
      ].map(([x, y]) => new THREE.Vector2(x * r, y)),
      30,
    );
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n.clone().normalize())).translate(at.x, at.y, at.z);
    this.put(this.gold, g, bone);
  }
  gem(bone: string, at: V3, n: V3, r: number, tall = 1, up = V(0, 1, 0)) {
    const g = new THREE.IcosahedronGeometry(1, 1);
    g.scale(r, r * 0.62, r * tall);
    const y = n.clone().normalize(),
      z = up.clone().addScaledVector(y, -up.dot(y)).normalize();
    g.applyMatrix4(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z).setPosition(at));
    g.deleteAttribute('normal');
    g.computeVertexNormals();
    this.put(this.stone, g, bone);
  }
  /** Outline of the body in the fighting plane: distance from `c` along `d` near the midline. */
  ridge(c: V3, d: V3, along: V3, half = 0.05) {
    const q = V();
    let best = 0;
    for (const s of this.skin) {
      q.copy(s.p).sub(c);
      if (Math.abs(q.z) < 0.06 && Math.abs(q.dot(along)) < half && !/^(arm|fore|hand|leg|shin|foot)/.test(s.bone))
        best = Math.max(best, q.dot(d));
    }
    return best;
  }
  finish(): Regalia {
    return { gold: mergeGeometries(this.gold)!, stone: mergeGeometries(this.stone)! };
  }
}

/** A bump around angle `at`, for crowns and borders. */
export const peak = (at: number, sharp: number, k: number) => (a: number) => k * Math.max(0, Math.cos(a - at)) ** sharp;
