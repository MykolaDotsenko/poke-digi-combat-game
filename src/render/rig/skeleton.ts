import * as THREE from 'three/webgpu';
import type { CharId, Fighter, Move } from '../../sim/types';
import type { Hold } from '../motion';
import { lookOf, type Look } from '../look';

const RAD = Math.PI / 180;
export interface Bone {
  /** resting place, for limbs that stretch at full reach */ pos: THREE.Vector3;
  b: THREE.Bone;
  rest: THREE.Quaternion;
  parent: THREE.Quaternion;
  inv: THREE.Quaternion;
}

/** What the steps of one update tell each other. */
export interface Moment {
  readonly f: Fighter;
  readonly ticks: number;
  readonly time: number;
  readonly stopped: boolean;
  readonly foe?: Fighter;
  /** tick of a scene that both take part in, 0 = none */ readonly scene: number;
  readonly hold?: Hold;
  flying: boolean;
  calm: boolean;
  breath: number;
  /** metres moved forward since the last picture */ dx: number;
  mv?: Move;
  /** limb that carries the blow */ which?: string;
  /** how far the blow has gone out, 0…1 */ force: number;
  /** the same for a striking hand alone, which comes home before the body */ arm?: number;
  /** way of a swinging hand beyond the mark, in arm's lengths */ on?: readonly [number, number, number];
  lying: boolean;
}
/** The side that is closer to the camera. */
export const near = (f: Fighter) => (f.facing > 0 ? 'R' : 'L');

export const FORE = new THREE.Vector3(0, 0, 1);

/** Bones, and how to turn, measure and reach with them. */
export class Skeleton {
  readonly group = new THREE.Group();
  protected body = new THREE.Group();
  protected bones = new Map<string, Bone>();
  protected leg = 1;
  protected hip = 1;
  protected restFoot = 0.12;

  protected readonly look: Look;
  constructor(readonly char: CharId) {
    this.look = lookOf(char);
    this.group.add(this.body);
  }

  protected e = new THREE.Euler();
  protected q = new THREE.Quaternion();
  protected rotate(name: string, z: number, x: number, y: number) {
    const b = this.bones.get(name);
    if (!b) return;
    this.q.setFromEuler(this.e.set(x * RAD, y * RAD, z * RAD, 'ZXY'));
    b.b.quaternion.copy(b.inv).multiply(this.q).multiply(b.parent).multiply(b.rest);
  }
  protected h = new THREE.Vector3();
  protected k = new THREE.Vector3();
  protected a = new THREE.Vector3();
  protected side = new THREE.Vector3();
  protected pq = new THREE.Quaternion();
  protected sq = new THREE.Quaternion();
  /** Turn a bone about the axis that points at the camera side of the body. */
  protected spin(name: string, by: number) {
    const b = this.bones.get(name)!.b;
    this.side.set(0, 0, 1).applyQuaternion(this.body.getWorldQuaternion(this.sq));
    b.parent!.getWorldQuaternion(this.pq).invert();
    b.quaternion.premultiply(this.sq.setFromAxisAngle(this.side.applyQuaternion(this.pq), by));
    b.updateMatrixWorld(true);
  }
  protected span(limb: string) {
    const s = limb.slice(3),
      arm = limb.startsWith('arm');
    return this.bones.get((arm ? 'fore' : 'shin') + s)!.pos.length() + this.bones.get((arm ? 'hand' : 'foot') + s)!.pos.length();
  }
  protected p0 = new THREE.Vector3();
  protected p1 = new THREE.Vector3();
  protected p2 = new THREE.Vector3();
  protected u = new THREE.Vector3();
  protected v = new THREE.Vector3();
  protected rq = new THREE.Quaternion();
  /** World turn that takes direction `from` to `to`, by `w`, applied to one bone. */
  protected swing(b: THREE.Bone, from: THREE.Vector3, to: THREE.Vector3, w: number) {
    this.rq.setFromUnitVectors(from.normalize(), to.normalize());
    this.rq.slerp(this.sq.identity(), 1 - w);
    b.parent!.getWorldQuaternion(this.pq);
    b.quaternion.premultiply(this.pq).premultiply(this.rq).premultiply(this.pq.invert());
    b.updateMatrixWorld(true);
  }
  /** Two-bone reach in space: the joint keeps its bend direction, the limb goes straight at full distance and may stretch a little beyond it. */
  protected reachFor(limb: string, T: THREE.Vector3, w: number) {
    const s = limb.slice(3),
      arm = limb.startsWith('arm'),
      A = this.bones.get(limb)!,
      B = this.bones.get((arm ? 'fore' : 'shin') + s)!,
      C = this.bones.get((arm ? 'hand' : 'foot') + s)!,
      { p0, p1, p2, u, v } = this;
    const l1 = B.pos.length(),
      l2 = C.pos.length();
    A.b.getWorldPosition(p0);
    const want = p0.distanceTo(T),
      k = 1 + Math.max(0, Math.min(0.14, want / ((l1 + l2) * 0.985) - 1)) * w;
    B.b.position.copy(B.pos).multiplyScalar(k);
    C.b.position.copy(C.pos).multiplyScalar(k);
    A.b.updateMatrixWorld(true);
    const a = l1 * k,
      b = l2 * k,
      d = Math.max(Math.abs(a - b) + 0.02, Math.min(want, (a + b) * 0.985));
    B.b.getWorldPosition(p1);
    u.copy(T).sub(p0).normalize();
    v.copy(p1).sub(p0);
    v.addScaledVector(u, -v.dot(u));
    if (v.lengthSq() < 1e-5) v.set(0, -1, 0).addScaledVector(u, u.y);
    v.normalize();
    const c = Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))),
      elbow = u
        .clone()
        .multiplyScalar(a * c)
        .addScaledVector(v, a * Math.sqrt(1 - c * c));
    this.swing(A.b, p1.sub(p0), elbow, w);
    B.b.getWorldPosition(p1);
    C.b.getWorldPosition(p2);
    this.swing(B.b, p2.sub(p1), v.copy(p0).addScaledVector(u, d).sub(p1), w);
  }
  protected nq = new THREE.Quaternion();
  protected q2 = new THREE.Quaternion();
  /** Turns a bone in its own resting frame, about the axis that points across the body. */
  protected local(name: string, z: number, y: number) {
    const b = this.bones.get(name);
    if (b)
      b.b.quaternion
        .copy(b.inv)
        .multiply(this.q.setFromEuler(this.e.set(0, y * RAD, z * RAD)))
        .multiply(b.parent)
        .multiply(b.rest);
  }
  protected world = new THREE.Quaternion();
  protected tq = new THREE.Quaternion();
  protected te = new THREE.Euler();
  protected turn(x: number, y: number, z: number) {
    return this.tq.setFromEuler(this.te.set(x, y, z));
  }
  protected y(n: string) {
    return this.bones.get(n)!.b.getWorldPosition(this.tmp).y;
  }
  protected tmp = new THREE.Vector3();
  protected at(n: string, out: THREE.Vector3) {
    this.bones.get(n)?.b.getWorldPosition(out);
  }
}
