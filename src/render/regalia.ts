import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { kin } from '../cast';
import type { CharId } from '../sim/types';

/**
 * Armour of the divine stage. Nothing here is a stored model: every plate measures the body it sits on and is
 * forged to that shape, then rides on one bone. All gold is one mesh and all stones another.
 */
type V3 = THREE.Vector3;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
export interface Regalia { gold: THREE.BufferGeometry; stone: THREE.BufferGeometry }
interface Sample { p: V3; bone: string }

class Smith {
  gold: THREE.BufferGeometry[] = []; stone: THREE.BufferGeometry[] = [];
  private skin: Sample[] = []; private index = new Map<string, number>(); private at = new Map<string, V3>();
  constructor(model: THREE.Object3D) {
    model.traverse((o) => {
      const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh || this.skin.length > 9000 || m.geometry.attributes.position.count < 9000) return;
      m.skeleton.bones.forEach((b, i) => { this.index.set(b.name, i); this.at.set(b.name, V().setFromMatrixPosition(m.skeleton.boneInverses[i].clone().invert())); });
      const { position: p, skinIndex: si, skinWeight: sw } = m.geometry.attributes;
      for (let i = 0; i < p.count; i++) { let best = 0; for (let j = 1; j < 4; j++) if (sw.getComponent(i, j) > sw.getComponent(i, best)) best = j; this.skin.push({ p: V().fromBufferAttribute(p, i), bone: m.skeleton.bones[si.getComponent(i, best)].name }); }
    });
  }
  bone(n: string) { return this.at.get(n)!.clone(); }
  /** Hands a finished part over to its bone. */
  private put(list: THREE.BufferGeometry[], g: THREE.BufferGeometry, bone: string) {
    const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, id = this.index.get(bone)!, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { si[i * 4] = id; sw[i * 4] = 1; }
    for (const k of Object.keys(q.attributes)) if (!/^(position|normal|uv)$/.test(k)) q.deleteAttribute(k);
    q.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); q.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); q.morphAttributes = {}; list.push(q);
  }
  /** A sheet of metal given by a grid of points; normals stay smooth, also over the seam of a closed ring. */
  private sheet(rows: number, cols: number, f: (r: number, c: number) => V3, bone: string, ring: boolean) {
    const g = new THREE.BufferGeometry(), pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) { const p = f(r / rows, c / cols); pos.push(p.x, p.y, p.z); uv.push(c / cols, r / rows); }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const a = r * (cols + 1) + c, b = a + cols + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    if (ring) { const n = g.attributes.normal, a = V(), b = V(); for (let r = 0; r <= rows; r++) { const i = r * (cols + 1), j = i + cols; a.fromBufferAttribute(n, i).add(b.fromBufferAttribute(n, j)).normalize(); n.setXYZ(i, a.x, a.y, a.z); n.setXYZ(j, a.x, a.y, a.z); } }
    this.put(this.gold, g, bone);
  }
  /**
   * A cuff hammered around a limb. `t` runs along the bone, `a` around it with 0 at the front of the body.
   * `top`/`foot` push the edges out of line (points, scallops); `arc` leaves the cuff open, centred on `mid`.
   */
  cuff(o: { bone: string; from: V3; to: V3; t: [number, number]; near?: string[]; pad?: number; flare?: [number, number]; top?: (a: number) => number; foot?: (a: number) => number; mid?: number; arc?: number; reach?: number; roll?: number }) {
    const { from, to, t: [t0, t1], pad = .016, flare = [0, 0], mid = 0, arc = TAU, reach = .5, roll = .014 } = o, near = new Set(o.near ?? [o.bone]), axis = to.clone().sub(from), len = axis.length(); axis.divideScalar(len);
    const e1 = V(1, 0, 0).addScaledVector(axis, -axis.x).normalize(), e2 = axis.clone().cross(e1).normalize(), A = 40, H = 14, lo = t0 * len - .12, hi = t1 * len + .12, R = Array.from({ length: H }, () => new Float32Array(A)), d = V();
    for (const s of this.skin) if (near.has(s.bone)) { d.copy(s.p).sub(from); const h = d.dot(axis); if (h < lo || h > hi) continue; const x = d.dot(e1), y = d.dot(e2), r = Math.hypot(x, y); if (r > reach) continue; const a = Math.floor(((Math.atan2(y, x) / TAU + 1) % 1) * A) % A, k = Math.min(H - 1, Math.floor(((h - lo) / (hi - lo)) * H)); R[k][a] = Math.max(R[k][a], r); }
    // Gaps are filled from the neighbours; the result is smoothed outwards only, so that nothing pokes through.
    for (let n = 0; n < 24; n++) for (let k = 0; k < H; k++) for (let a = 0; a < A; a++) if (!R[k][a]) { let sum = 0, c = 0; for (const [u, v] of [[k, a + 1], [k, a + A - 1], [k - 1, a], [k + 1, a]]) { const q = R[u]?.[v % A]; if (q) { sum += q; c++; } } if (c) R[k][a] = sum / c; }
    for (let n = 0; n < 5; n++) { const was = R.map((x) => x.slice()); for (let k = 0; k < H; k++) for (let a = 0; a < A; a++) { let sum = 0, c = 0; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const q = was[k + u]?.[(a + v + A) % A]; if (q) { sum += q; c++; } } R[k][a] = Math.max(was[k][a] * (n < 3 ? .985 : .96), sum / c); } }
    const rad = (h: number, a: number) => { const x = Math.max(0, Math.min(H - 1.001, ((h - lo) / (hi - lo)) * H - .5)), y = (((a / TAU) % 1 + 1) % 1) * A - .5, k = Math.floor(x), b = Math.floor(y), u = x - k, v = y - b, g = (i: number, j: number) => R[i][(j + A) % A]; return (g(k, b) * (1 - v) + g(k, b + 1) * v) * (1 - u) + (g(k + 1, b) * (1 - v) + g(k + 1, b + 1) * v) * u; };
    const ring = arc >= TAU - .01, rows = 18;
    this.sheet(rows, ring ? 48 : 32, (r, c) => {
      const a = mid + (c - .5) * arc, side = ring ? 1 : Math.min(1, Math.min(c, 1 - c) * 9), lowEdge = t0 * len - (o.foot?.(a) ?? 0), topEdge = t1 * len + (o.top?.(a) ?? 0);
      // The first and last rows turn under, so the edge reads as thick metal.
      const v = r * rows, w = v < 2 ? 0 : v > rows - 2 ? 1 : (v - 2) / (rows - 4), h = lowEdge + (topEdge - lowEdge) * w, under = v < 1 || v > rows - 1 ? 1 : 0, lip = Math.exp(-(((w - 0) / .1) ** 2)) + Math.exp(-(((w - 1) / .1) ** 2));
      const out = rad(h, a) + (under ? -.012 : (pad + lip * roll + flare[0] * (1 - w) ** 2 + flare[1] * w ** 2) * (.25 + .75 * side));
      return from.clone().addScaledVector(axis, h).addScaledVector(e1, Math.cos(a) * out).addScaledVector(e2, Math.sin(a) * out);
    }, o.bone, ring);
    return (t: number, a: number, extra = 0) => { const h = t * len, out = rad(h, a) + pad + extra; return { p: from.clone().addScaledVector(axis, h).addScaledVector(e1, Math.cos(a) * out).addScaledVector(e2, Math.sin(a) * out), n: V().addScaledVector(e1, Math.cos(a)).addScaledVector(e2, Math.sin(a)) }; };
  }
  /** Where a ray from `c` along `d` leaves the body. */
  surface(c: V3, d: V3, near: string[], cone = .965, reach = .6) { const set = new Set(near), q = V(); let best = 0; for (const s of this.skin) if (set.has(s.bone)) { q.copy(s.p).sub(c); const r = q.length(); if (r < reach && r > best && q.dot(d) > r * cone) best = r; } return best; }
  /** Rounded plate over a joint, facing `dir`. Returns the way to put ornaments on it. */
  dome(o: { bone: string; c: V3; dir: V3; near: string[]; open: number; pad?: number; lift?: number; edge?: (a: number) => number }) {
    const { c, near, open, pad = .024, lift = 0 } = o, dir = o.dir.clone().normalize(), e1 = V(0, 1, 0).addScaledVector(dir, -dir.y).normalize(), e2 = dir.clone().cross(e1), N = 9, M = 20, R: number[][] = [];
    const ray = (p: number, a: number) => dir.clone().multiplyScalar(Math.cos(p)).addScaledVector(e1, Math.sin(p) * Math.cos(a)).addScaledVector(e2, Math.sin(p) * Math.sin(a)), top = open * 1.25;
    for (let i = 0; i <= N; i++) { R.push([]); for (let j = 0; j < M; j++) R[i].push(this.surface(c, ray((i / N) * top, (j / M) * TAU), near, .97, .46)); }
    const mean = R.flat().filter(Boolean).reduce((a, b, _, l) => a + b / l.length, 0); for (const r of R) for (let j = 0; j < M; j++) if (!r[j]) r[j] = mean;
    for (let n = 0; n < 4; n++) { const was = R.map((x) => x.slice()); for (let i = 0; i <= N; i++) for (let j = 0; j < M; j++) { let s = 0, k = 0; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) if (was[i + u]) { s += was[i + u][(j + v + M) % M]; k++; } R[i][j] = i ? Math.max(was[i][j] * .97, s / k) : 0; } const pole = R[1].reduce((a, b) => a + b, 0) / M; R[0].fill(pole); }
    const point = (p: number, a: number, extra = 0) => { const x = Math.min(N - .001, (p / top) * N), y = ((a / TAU) % 1 + 1) % 1 * M, i = Math.floor(x), j = Math.floor(y) % M, u = x - i, v = y - Math.floor(y), g = (k: number, l: number) => R[k][l % M]; const r = (g(i, j) * (1 - v) + g(i, j + 1) * v) * (1 - u) + (g(i + 1, j) * (1 - v) + g(i + 1, j + 1) * v) * u; return c.clone().addScaledVector(ray(p, a), r + pad + extra); };
    const rows = 14;
    this.sheet(rows, 44, (r, k) => { const a = -k * TAU, v = r * rows, w = Math.min(1, v / (rows - 1)), rim = open + (o.edge?.(a) ?? 0); return point(rim * w, a, v > rows - 1 ? -pad - .014 : Math.exp(-(((w - 1) / .09) ** 2)) * .016 + lift * w * w); }, o.bone, true);
    return { point, ray, dir };
  }
  /** Raised wire, for scrolls and rims. */
  wire(bone: string, pts: V3[], r: number, taper = false, stone = false) {
    const n = Math.max(8, pts.length * 3), g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, 7, false);
    if (taper) { const p = g.attributes.position, c = new THREE.CatmullRomCurve3(pts), q = V(), m = V(); for (let i = 0; i <= n; i++) { c.getPointAt(i / n, m); const k = .25 + .75 * Math.sin(Math.min(1, (i / n) * 1.15 + .12) * Math.PI) ** .6; for (let j = 0; j <= 7; j++) { const at = i * 8 + j; q.fromBufferAttribute(p, at).sub(m).multiplyScalar(k).add(m); p.setXYZ(at, q.x, q.y, q.z); } } }
    this.put(stone ? this.stone : this.gold, g, bone);
  }
  /** Four-sided blade: ray of a sun, tooth of a crown or a crystal. `flat` turns its broad side. */
  spike(bone: string, root: V3, dir: V3, len: number, w: number, flat: V3, thick = .4, belly = .24, stone = false) {
    const d = dir.clone().normalize(), n = flat.clone().addScaledVector(d, -flat.dot(d)).normalize(), s = d.clone().cross(n), P = (h: number, a: number, b: number) => root.clone().addScaledVector(d, h).addScaledVector(s, a * w).addScaledVector(n, b * w * thick);
    const tip = P(len, 0, 0), base = P(-len * .06, 0, 0), ring = [P(len * belly, 1, 0), P(len * belly, 0, 1), P(len * belly, -1, 0), P(len * belly, 0, -1)], pos: number[] = [], uv: number[] = [];
    for (let i = 0; i < 4; i++) for (const [a, b, c, v] of [[ring[i], ring[(i + 1) % 4], tip, 1], [ring[(i + 1) % 4], ring[i], base, 0]] as [V3, V3, V3, number][]) { pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); uv.push(0, belly, 1, belly, .5, v); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); this.put(stone ? this.stone : this.gold, g, bone);
  }
  /** Round boss turned on a lathe, lying on the surface with its face towards `n`. */
  boss(bone: string, at: V3, n: V3, r: number, h: number) { const g = new THREE.LatheGeometry([[0, h * .55], [.42, h * .5], [.5, h * .3], [.62, h * .34], [.8, h * 1], [.92, h * .9], [1, h * .2], [1, -h * 1.4]].map(([x, y]) => new THREE.Vector2(x * r, y)), 30); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n.clone().normalize())).translate(at.x, at.y, at.z); this.put(this.gold, g, bone); }
  gem(bone: string, at: V3, n: V3, r: number, tall = 1, up = V(0, 1, 0)) { const g = new THREE.IcosahedronGeometry(1, 1); g.scale(r, r * .62, r * tall); const y = n.clone().normalize(), z = up.clone().addScaledVector(y, -up.dot(y)).normalize(); g.applyMatrix4(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z).setPosition(at)); g.deleteAttribute('normal'); g.computeVertexNormals(); this.put(this.stone, g, bone); }
  /** Outline of the body in the fighting plane: distance from `c` along `d` near the midline. */
  ridge(c: V3, d: V3, along: V3, half = .05) { const q = V(); let best = 0; for (const s of this.skin) { q.copy(s.p).sub(c); if (Math.abs(q.z) < .06 && Math.abs(q.dot(along)) < half && !/^(arm|fore|hand|leg|shin|foot)/.test(s.bone)) best = Math.max(best, q.dot(d)); } return best; }
  finish(): Regalia { return { gold: mergeGeometries(this.gold)!, stone: mergeGeometries(this.stone)! }; }
}

const peak = (at: number, sharp: number, k: number) => (a: number) => k * Math.max(0, Math.cos(a - at)) ** sharp;

function storm(s: Smith) {
  for (const S of ['L', 'R'] as const) {
    const z = S === 'L' ? -1 : 1, out = z * Math.PI / 2 * -1, arm = s.bone('arm' + S), fore = s.bone('fore' + S), hand = s.bone('hand' + S), shin = s.bone('shin' + S), foot = s.bone('foot' + S);
    // `out` = the side of a hanging limb that faces away from the body.
    s.cuff({ bone: 'fore' + S, near: ['fore' + S, 'hand' + S], from: fore, to: hand, t: [.34, .98], pad: .018, flare: [.03, .004], foot: peak(out, 5, .11), reach: .26 });
    const c = s.cuff({ bone: 'fore' + S, near: ['fore' + S, 'hand' + S], from: fore, to: hand, t: [.62, .74], pad: .034, reach: .26, roll: .008 }); const g = c(.5, out, .012); s.gem('fore' + S, g.p, g.n, .034, 1.7);
    s.cuff({ bone: 'shin' + S, near: ['shin' + S, 'foot' + S], from: shin, to: foot, t: [.5, .95], pad: .016, flare: [.028, .006], foot: peak(0, 5, .13), reach: .26 });
    const k = s.cuff({ bone: 'shin' + S, near: ['shin' + S, 'foot' + S], from: shin, to: foot, t: [.72, .82], pad: .032, reach: .26, roll: .008 })(.6, 0, .012); s.gem('shin' + S, k.p, k.n, .032, 1.7);
    // Shoulders: a cloud plate with a scroll of wind, and two lames that follow the arm.
    const d = V(.12, .62, z), near = ['arm' + S, 'chest'], at = arm.clone().add(V(0, -.03, z * .02));
    s.cuff({ bone: 'arm' + S, near, from: arm, to: fore, t: [.34, .52], pad: .03, flare: [0, .035], mid: out, arc: 3.4, top: peak(out, 4, .07), reach: .3 });
    s.cuff({ bone: 'arm' + S, near, from: arm, to: fore, t: [.18, .38], pad: .05, flare: [0, .04], mid: out, arc: 3.6, top: peak(out, 4, .06), reach: .3 });
    const q = s.dome({ bone: 'arm' + S, c: at, dir: d, near, open: 1.02, pad: .062, lift: .03, edge: (a) => Math.abs(Math.sin(a * 2.5)) * .1 });
    const scroll = (turn: number, a0: number, size: number, off: number) => s.wire('arm' + S, Array.from({ length: 17 }, (_, i) => { const u = i / 16; return q.point(off + size * u ** .8, a0 + turn * u * 5.4, .008); }), .017, true);
    scroll(z, .4, .78, .05); scroll(-z, 3.6, .8, .12);
    s.gem('arm' + S, q.point(0, 0, .012), d, .046, 1);
    for (const [a, l] of [[-.55, .2], [-.1, .28], [.35, .2]]) { const p = q.point(.84, a * z + Math.PI * .5 * 0, 0), dir = V(-.75, .8, z * .35 + a * .5); s.spike('arm' + S, p, dir, l, .04, V(0, 0, 1), .45, .2); }
  }
  // Pendant around the Core.
  const cy = s.bone('chest').y + .08, c = V(s.bone('chest').x, cy, 0), front = s.surface(c, V(1, 0, 0), ['chest', 'spine'], .985), P = V(c.x + front + .012, cy, 0), n = V(1, .12, 0).normalize();
  s.gem('chest', P.clone().addScaledVector(n, .02), n, .062, 1.75);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, dir = V(0, Math.cos(a), Math.sin(a)), l = i === 6 ? .26 : i % 2 ? .085 : .13; s.spike('chest', P.clone().add(V(-.006, Math.cos(a) * .09, Math.sin(a) * .055)), dir, l, .026, n, .6, .2); }
  s.wire('chest', Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * TAU; return P.clone().add(V(.012, Math.cos(a) * .118, Math.sin(a) * .074)); }), .014);
  for (const z of [-1, 1]) s.wire('chest', [[.02, .05, .07], [.0, .1, .14], [-.05, .17, .2], [-.12, .26, .24]].map(([x, y, w]) => { const h = V(c.x, cy + y, 0), d = V(1, 0, z * w * 3.2).normalize(), r = s.surface(h, d, ['chest', 'armL', 'armR'], .97, .5); return r ? h.addScaledVector(d, r + .012) : P.clone().add(V(x, y, z * w)); }), .013);
  // Diadem.
  const head = s.bone('head').add(V(.03, .16, 0)), brow = (e: number, y: number) => { const d = V(Math.cos(e) * Math.cos(y), Math.sin(e), Math.cos(e) * Math.sin(y)); return { p: head.clone().addScaledVector(d, s.surface(head, d, ['head', 'jaw'], .985, .42) + .008), d }; };
  s.wire('head', [-1.15, -.75, -.38, 0, .38, .75, 1.15].map((y) => brow(.66 - Math.abs(y) * .1, y).p), .015);
  for (const [y, l] of [[-.5, .1], [-.25, .15], [0, .24], [.25, .15], [.5, .1]]) { const b = brow(.68, y); s.spike('head', b.p, V(.18, 1, y * .7), l, .032, b.d, .5, .22); }
  const jewel = brow(.6, 0); s.gem('head', jewel.p.addScaledVector(jewel.d, .012), jewel.d, .034, 1.5);
}

function ember(s: Smith) {
  for (const S of ['L', 'R'] as const) {
    const z = S === 'L' ? -1 : 1, out = z * Math.PI / 2 * -1, arm = s.bone('arm' + S), fore = s.bone('fore' + S), hand = s.bone('hand' + S), shin = s.bone('shin' + S), foot = s.bone('foot' + S);
    s.cuff({ bone: 'fore' + S, near: ['fore' + S], from: fore, to: hand, t: [.2, .8], pad: .022, flare: [.04, .006], foot: peak(out, 4, .15), reach: .34 });
    s.cuff({ bone: 'fore' + S, near: ['fore' + S], from: fore, to: hand, t: [.3, .4], pad: .042, reach: .34, roll: .008 }); const g = s.cuff({ bone: 'fore' + S, near: ['fore' + S], from: fore, to: hand, t: [.62, .72], pad: .038, reach: .34, roll: .008 })(.5, out, .012); s.gem('fore' + S, g.p, g.n, .045, 1.4);
    s.cuff({ bone: 'shin' + S, near: ['shin' + S, 'foot' + S], from: shin, to: foot, t: [.36, .9], pad: .012, flare: [.02, .006], foot: peak(0, 4, .2), reach: .23 });
    const k = s.cuff({ bone: 'shin' + S, near: ['shin' + S, 'foot' + S], from: shin, to: foot, t: [.74, .84], pad: .03, reach: .23, roll: .01 })(.42, 0, .012); s.gem('shin' + S, k.p, k.n, .046, 1.4);
    // Each shoulder carries a small sun.
    const d = V(.1, .55, z), near = ['arm' + S, 'chest'], at = arm.clone().add(V(0, -.06, z * .02));
    s.cuff({ bone: 'arm' + S, near, from: arm, to: fore, t: [.38, .58], pad: .034, flare: [0, .045], mid: out, arc: 3.4, top: peak(out, 3, .08), reach: .42 });
    s.cuff({ bone: 'arm' + S, near, from: arm, to: fore, t: [.2, .42], pad: .058, flare: [0, .05], mid: out, arc: 3.6, top: peak(out, 3, .07), reach: .42 });
    const q = s.dome({ bone: 'arm' + S, c: at, dir: d, near, open: .98, pad: .07, lift: .035 }), hub = q.point(0, 0, .006);
    s.boss('arm' + S, hub, q.dir, .13, .04); s.gem('arm' + S, hub.clone().addScaledVector(q.dir, .022), q.dir, .078, 1);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, p = q.point(.56, a, .012), dir = q.point(.95, a, .05).sub(p); s.spike('arm' + S, p, dir, i % 2 ? .2 : .3, .042, q.dir, .55, .18); }
  }
  // Collar, and the sun it carries.
  const chest = s.bone('chest'), head = s.bone('head'), from = chest.clone().add(V(0, .12, 0)), near = ['chest', 'head'];
  s.cuff({ bone: 'chest', near, from, to: head, t: [.66, .98], pad: .024, flare: [.03, .012], foot: (a) => Math.max(0, Math.cos(a)) ** 4 * .15, reach: .31 });
  s.cuff({ bone: 'chest', near, from, to: head, t: [.86, .98], pad: .046, reach: .31, roll: .012 });
  const cy = chest.y + .03, c = V(chest.x, cy, 0), front = s.surface(c, V(1, 0, 0), ['chest', 'spine'], .985), P = V(c.x + front + .006, cy, 0), n = V(1, .1, 0).normalize();
  s.boss('chest', P, n, .135, .045); s.gem('chest', P.clone().addScaledVector(n, .03), n, .088, 1);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; s.spike('chest', P.clone().add(V(.004, Math.cos(a) * .125, Math.sin(a) * .125)), V(-.12, Math.cos(a), Math.sin(a)), i % 2 ? .1 : .17, .032, n, .55, .18); }
  // Crystal fire along the spine, tallest between the shoulders.
  const line = ['head', 'chest', 'spine', 'hips', 'tail1', 'tail2', 'tail3'].map((b) => s.bone(b)), names = ['head', 'chest', 'spine', 'hips', 'tail1', 'tail2', 'tail3'], end = line[6].clone().add(line[6].clone().sub(line[5]).multiplyScalar(1.2));
  const path = new THREE.CatmullRomCurve3([...line, end]), N = 21;
  for (let i = 0; i < N; i++) {
    const u = .03 + (i / (N - 1)) * .9, p = path.getPoint(u), t = path.getTangent(u), up = V(t.y, -t.x, 0).normalize(); if (up.x > 0 && up.y < 0) up.negate(); if (up.x > .2) up.negate();
    const seg = Math.min(6, Math.round(u * 7)), r = s.ridge(p, up, t), size = .1 + .3 * Math.exp(-(((u - .2) / .17) ** 2)) + .07 * (1 - u); if (!r) continue;
    const root = p.clone().addScaledVector(up, r - .03), lean = up.clone().addScaledVector(t, .38);
    s.spike(names[seg], root, lean, size, size * .24, V(0, 0, 1), .55, .3, true);
    if (size > .2) for (const z of [-1, 1]) s.spike(names[seg], root.clone().add(V(0, 0, z * .07)), lean.clone().add(V(0, 0, z * .5)), size * .55, size * .13, V(0, 0, 1), .7, .3, true);
  }
}

/** Dawn: thin rose gold on a bird that must still fly. Rays of a low sun behind the head, a clasp of ice on the breast. */
function dawn(s: Smith) {
  for (const S of ['L', 'R'] as const) {
    const z = S === 'L' ? -1 : 1, out = z * Math.PI / 2 * -1, arm = s.bone('arm' + S), fore = s.bone('fore' + S), hand = s.bone('hand' + S), shin = s.bone('shin' + S), foot = s.bone('foot' + S);
    const g = s.cuff({ bone: 'shin' + S, near: ['shin' + S], from: shin, to: foot, t: [.44, .90], pad: .018, flare: [.012, .02], foot: peak(0, 4, .10), top: peak(0, 5, .05), reach: .16 })(.62, 0, .014); s.gem('shin' + S, g.p, g.n, .026, 2);
    s.cuff({ bone: 'shin' + S, near: ['shin' + S], from: shin, to: foot, t: [.80, .87], pad: .034, reach: .16, roll: .008 });
    const b = s.cuff({ bone: 'fore' + S, near: ['fore' + S], from: fore, to: hand, t: [.42, .92], pad: .016, flare: [.02, .006], foot: peak(out, 4, .09), reach: .17 })(.62, out, .012); s.gem('fore' + S, b.p, b.n, .026, 1.9);
    // Shoulders: half a sun rising over the joint.
    const d = V(.08, .7, z), at = arm.clone().add(V(0, -.05, z * .01)), q = s.dome({ bone: 'arm' + S, c: at, dir: d, near: ['arm' + S, 'chest'], open: .80, pad: .05, lift: .03 }), hub = q.point(0, 0, .006);
    s.boss('arm' + S, hub, q.dir, .085, .026); s.gem('arm' + S, hub.clone().addScaledVector(q.dir, .016), q.dir, .046, 1);
    for (let i = 0; i < 7; i++) { const a = (i / 6 - .5) * 2.6 + (z > 0 ? 0 : 0), p = q.point(.62, a, .012), dir = q.point(1.0, a, .10).sub(p); s.spike('arm' + S, p, dir, .20 + .10 * Math.cos((i / 6 - .5) * 3), .026, q.dir, .5, .2); }
  }
  // Clasp: a snow crystal of gold with the splinter in the middle.
  const cy = s.bone('chest').y + .06, c = V(s.bone('chest').x, cy, 0), front = s.surface(c, V(1, 0, 0), ['chest', 'spine'], .985), P = V(c.x + front + .02, cy, 0), n = V(1, .08, 0).normalize();
  s.boss('chest', P, n, .085, .03); s.gem('chest', P.clone().addScaledVector(n, .024), n, .056, 1.5);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, dir = V(-.04, Math.cos(a), Math.sin(a)), at = P.clone().add(V(0, Math.cos(a) * .07, Math.sin(a) * .07)); s.spike('chest', at, dir, i === 3 ? .30 : .17, .024, n, .6, .2); for (const k of [-1, 1]) s.spike('chest', at.clone().addScaledVector(dir, .06), V(-.04, Math.cos(a + k * .8), Math.sin(a + k * .8)), .075, .014, n, .6, .2); }
  for (const k of [.10, .55]) s.cuff({ bone: k < .3 ? 'neck1' : 'neck2', near: ['neck1', 'neck2'], from: s.bone(k < .3 ? 'neck1' : 'neck2'), to: s.bone(k < .3 ? 'neck2' : 'head'), t: [k, k + .2], pad: .016, reach: .22, roll: .012 });
  // Crown: long rays in a fan, tallest in the middle.
  const head = s.bone('head').add(V(.03, .13, 0));
  for (let i = 0; i < 9; i++) { const u = (i - 4) / 4, d = V(-.25, Math.cos(u * 1.15), Math.sin(u * 1.15)).normalize(), r = s.surface(head, d, ['head'], .97, .34) || .12; s.spike('head', head.clone().addScaledVector(d, r - .02), V(-.5, Math.cos(u * 1.05), Math.sin(u * 1.05)), i % 2 ? .20 : .34 - Math.abs(u) * .08, .022, V(1, .3, 0), .5, .25); }
  s.wire('head', Array.from({ length: 13 }, (_, i) => { const u = (i / 12 - .5) * 2.5, d = V(-.06, Math.cos(u), Math.sin(u)).normalize(), r = s.surface(head, d, ['head'], .97, .34) || .12; return head.clone().addScaledVector(d, r + .006); }), .014);
  const fd = V(.62, .78, 0).normalize(), fr = s.surface(head, fd, ['head'], .97, .34) || .12; s.gem('head', head.clone().addScaledVector(fd, fr + .008), fd, .03, 1.7);
}

const made = new Map<CharId, Regalia>();
/** `model` must stand in its resting pose. */
export function forge(char: CharId, model: THREE.Object3D): Regalia {
  if (!made.has(char)) { const s = new Smith(model); ({ lynx: storm, drake: ember, crane: dawn })[kin(char)](s); made.set(char, s.finish()); }
  return made.get(char)!;
}
/** Frees the armour of a beast that has left the scene for good. */
export function melt(char: CharId) { const r = made.get(char); r?.gold.dispose(); r?.stone.dispose(); made.delete(char); }
