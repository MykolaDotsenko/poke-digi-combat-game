import * as THREE from 'three/webgpu';
import raw from '../assets/moves.json';
import type { Joint, Pose } from './poses';

/** Every joint turns relative to its parent, measured from the body standing at ease and facing right. */
export const JOINTS = [
  'hips',
  'spine',
  'chest',
  'head',
  'armL',
  'foreL',
  'handL',
  'armR',
  'foreR',
  'handR',
  'legL',
  'shinL',
  'footL',
  'legR',
  'shinR',
  'footR',
] as const;
export const PARENT = [-1, 0, 1, 2, 2, 4, 5, 2, 7, 8, 0, 10, 11, 0, 13, 14];
export const N = JOINTS.length,
  RAD = Math.PI / 180;
/** Index of the same joint on the other side. */
export const TWIN = [0, 1, 2, 3, 7, 8, 9, 4, 5, 6, 13, 14, 15, 10, 11, 12];

interface Clip {
  n: number;
  key: number;
  q: Float32Array;
  root: Float32Array;
  foot: Float32Array;
}
const ints = (s: string, k: number) => {
  const b = atob(s),
    u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return Float32Array.from(new Int16Array(u.buffer), (v) => v / k);
};
export type ClipName = keyof typeof raw;
export const CLIPS = Object.fromEntries(
  Object.entries(raw).map(([k, c]) => [k, { n: c.n, key: c.key, q: ints(c.q, 32767), root: ints(c.root, 8192), foot: ints(c.foot, 8192) }]),
) as Record<ClipName, Clip>;

/** One evaluated moment of the body. */
export class Shape {
  readonly q = Array.from({ length: N }, () => new THREE.Quaternion());
  /** Forward, up, sideways, in leg lengths; `up` counts from a straight-legged stand. */
  readonly root = new THREE.Vector3();
  /** Ankle height above rest for the left and right foot, in leg lengths. */
  readonly foot = [0, 0];
  /** 1 = this foot carries weight. */
  readonly plant = [1, 1];
  jaw = 0;
  squint = 0;
  /** Captured clips know the height of the hips; posed ones are set on the ground by their feet. */
  captured = false;
  push = 0;
  lift = 0;
  free = false;
  /** How firmly the eyes hold the opponent; 0 lets the head go where the pose puts it. */
  look = 1;
  /** Sideways bend of each tail joint, degrees. */
  tail = 0;
  /** Turning over on the floor: the height comes from `lift` alone, not from the lowest foot. */
  loose = false;
  /** On all fours: the lowest of the four paws stands on the floor, not the lowest of two. */
  four = false;
  /** How far a loose body lies on the floor: 1 = flat on its back, 0 = hips at standing height. */
  flat = 0;
  /** Where the feet stand while the body moves over them: forward of the fighter, in leg lengths, and how firmly (0..1). */
  readonly base = [0, 0];
  based = 0;
  /** Lifted heels, degrees; the toes stay down. */
  readonly heel = [0, 0];
  copy(o: Shape) {
    o.q.forEach((q, i) => this.q[i].copy(q));
    this.root.copy(o.root);
    for (const i of [0, 1]) {
      this.foot[i] = o.foot[i];
      this.plant[i] = o.plant[i];
      this.base[i] = o.base[i];
      this.heel[i] = o.heel[i];
    }
    this.based = o.based;
    Object.assign(this, {
      jaw: o.jaw,
      squint: o.squint,
      captured: o.captured,
      push: o.push,
      lift: o.lift,
      free: o.free,
      look: o.look,
      tail: o.tail,
    });
    return this;
  }
}

export const qa = new THREE.Quaternion(),
  qb = new THREE.Quaternion(),
  eu = new THREE.Euler();
/** Spherical blend that may run past the end: that is the overshoot of a heavy blow. */
function toward(a: THREE.Quaternion, b: THREE.Quaternion, t: number, out: THREE.Quaternion) {
  if (t <= 1) return out.copy(a).slerp(b, Math.max(0, t));
  qb.copy(a).invert().premultiply(b);
  if (qb.w < 0) qb.set(-qb.x, -qb.y, -qb.z, -qb.w);
  const an = 2 * Math.acos(Math.min(1, qb.w)),
    s = Math.sqrt(Math.max(1e-9, 1 - qb.w * qb.w));
  return out.setFromAxisAngle(ax.set(qb.x / s, qb.y / s, qb.z / s), an * (t - 1)).multiply(b);
}
export const ax = new THREE.Vector3();

export function sample(name: ClipName, frame: number, out: Shape) {
  const c = CLIPS[name],
    f = Math.max(0, Math.min(c.n - 1.001, frame)),
    i = Math.floor(f),
    t = f - i,
    j = Math.min(c.n - 1, i + 1);
  for (let k = 0; k < N; k++) out.q[k].fromArray(c.q, (i * N + k) * 4).slerp(qa.fromArray(c.q, (j * N + k) * 4), t);
  const m = (a: Float32Array, w: number, o: number) => a[i * w + o] * (1 - t) + a[j * w + o] * t;
  out.root.set(m(c.root, 3, 0), m(c.root, 3, 1), m(c.root, 3, 2));
  for (const s of [0, 1]) {
    out.foot[s] = m(c.foot, 2, s);
    out.plant[s] = 1 - Math.min(1, Math.max(0, (out.foot[s] - 0.16) / 0.12));
  }
  Object.assign(out, { jaw: 0, squint: 0, captured: true, push: 0, lift: 0, free: false });
}

/** Turns a hand-made pose (near and far limbs, degrees) into joint turns for a body facing right. */
const posed = new Map<Pose, Shape>();
export function fromPose(p: Pose): Shape {
  let s = posed.get(p);
  if (s) return s;
  s = new Shape();
  JOINTS.forEach((j, i) => {
    const m = /^(arm|fore|hand|leg|shin|foot)(L|R)$/.exec(j),
      near = m?.[2] === 'R',
      key = (m ? m[1] + (near ? 'N' : 'F') : j) as Joint,
      side = near ? 'N' : 'F',
      at = (k: string) => p.j[k as Joint]?.[0] ?? 0;
    let v = p.j[key] ?? [0];
    if (m?.[1] === 'foot' && !p.j[key]) v = [-(at('hips') + at('leg' + side) + at('shin' + side))];
    const [z, x = 0, y = 0] = v,
      sg = near ? 1 : -1;
    s!.q[i].setFromEuler(m ? eu.set(-sg * x * RAD, sg * -y * RAD, z * RAD, 'ZXY') : eu.set(x * RAD, -y * RAD, z * RAD, 'ZXY'));
  });
  s.jaw = p.j.jaw?.[0] ?? 0;
  s.squint = p.squint ?? 0;
  s.push = p.push ?? 0;
  s.lift = p.lift ?? 0;
  s.free = !!p.free;
  const lifted = (n: 'N' | 'F') => (p.free || p.up === n || p.j[`foot${n}`] ? 0 : 1);
  s.plant[0] = lifted('F');
  s.plant[1] = lifted('N');
  posed.set(p, s);
  return s;
}
export function blend(a: Shape, b: Shape, t: number, out: Shape) {
  for (let i = 0; i < N; i++) toward(a.q[i], b.q[i], t, out.q[i]);
  const u = Math.max(0, Math.min(1, t)),
    m = (x: number, y: number) => x + (y - x) * u;
  out.root.copy(a.root).lerp(b.root, u);
  for (const i of [0, 1]) {
    out.foot[i] = m(a.foot[i], b.foot[i]);
    out.plant[i] = m(a.plant[i], b.plant[i]);
    out.base[i] = m(a.base[i], b.base[i]);
    out.heel[i] = m(a.heel[i], b.heel[i]);
  }
  out.based = m(a.based, b.based);
  Object.assign(out, {
    jaw: m(a.jaw, b.jaw),
    squint: m(a.squint, b.squint),
    captured: false,
    push: m(a.push, b.push),
    lift: m(a.lift, b.lift),
    free: u > 0.5 ? b.free : a.free,
  });
}

export const tilt = new THREE.Quaternion(),
  un = new THREE.Quaternion(),
  Z = new THREE.Vector3(0, 0, 1),
  under = new Shape(),
  layer = new Shape();
/** A hand-made pose that can be mixed with captured clips: its hip height follows from the bend of its legs. */
export function grounded(p: Pose): Shape {
  const at = (k: Joint) => p.j[k]?.[0] ?? 0,
    tall = (s: 'N' | 'F') => {
      const a = at('hips') + at(`leg${s}`);
      return (Math.cos(a * RAD) + Math.cos((a + at(`shin${s}`)) * RAD)) / 2;
    };
  layer.copy(fromPose(p));
  layer.root.set(0, Math.max(tall('N'), tall('F')) - 1, 0);
  return layer;
}
export const spun = new THREE.Quaternion();
export const ease = (t: number) => t * t * (3 - 2 * t),
  clamp = (t: number) => Math.max(0, Math.min(1, t));
export const tmp = new Shape();
export const bend = (s: Shape, joint: number, z: number, x = 0) => s.q[joint].multiply(qa.setFromEuler(eu.set(x * RAD, 0, z * RAD, 'ZXY')));
export const twist = (s: Shape, joint: number, y: number) => s.q[joint].multiply(qa.setFromAxisAngle(ax.set(0, 1, 0), y * RAD));
export const roll = (deg: number, out: Shape) => {
  tilt.setFromAxisAngle(Z, deg * RAD);
  out.q[0].premultiply(tilt);
};
/** Steps through poses keyed by tick, easing between neighbours. */
export function through(t: number, keys: readonly (readonly [number, Pose])[], solid: boolean, out: Shape) {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const [t0, a] = keys[i],
    [t1, b] = keys[i + 1],
    u = ease(clamp((t - t0) / (t1 - t0)));
  under.copy(solid ? grounded(a) : fromPose(a));
  blend(under, solid ? grounded(b) : fromPose(b), u, out);
}
/** Shakes the trunk: strain, weight, rage. */
export function quake(out: Shape, joint: number, amount: number) {
  tilt.setFromAxisAngle(Z, amount);
  out.q[joint].premultiply(tilt);
}
