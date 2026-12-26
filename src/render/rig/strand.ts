import * as THREE from 'three/webgpu';
import type { Bone } from './skeleton';

/** How a loose part behaves: pull back to its place, what is left of its speed after a tick, its weight, and how far it may bend, radians. */
export interface Loose {
  bones: readonly string[];
  pull: number;
  keep: number;
  weight: number;
  bend: number;
  /** never through the floor */ floor?: boolean;
}
/** A weight at the end of one bone. The body carries the bone, the weight follows by its own inertia, and the bone turns after it. */
class Bob {
  private at = new THREE.Vector3();
  private was = new THREE.Vector3();
  private o = new THREE.Vector3();
  private dir = new THREE.Vector3();
  private goal = new THREE.Vector3();
  private v = new THREE.Vector3();
  private q = new THREE.Quaternion();
  private pq = new THREE.Quaternion();
  private fresh = true;
  constructor(
    private name: string,
    private how: Loose,
  ) {}
  rest() {
    this.fresh = true;
  }
  shift(dy: number) {
    this.at.y += dy;
    this.was.y += dy;
  }
  move(bones: Map<string, Bone>, next: string | undefined, ticks: number, amount: number) {
    const b = bones.get(this.name)?.b;
    if (!b) return;
    const { at, was, o, dir, goal, v, how } = this,
      long = Math.max(0.24, (next && bones.get(next)?.pos.length()) || 0);
    b.getWorldPosition(o);
    dir.set(0, 1, 0).applyQuaternion(b.getWorldQuaternion(this.q));
    goal.copy(o).addScaledVector(dir, long);
    if (this.fresh || at.distanceTo(goal) > 1.1) {
      at.copy(goal);
      was.copy(goal);
      this.fresh = false;
    }
    for (let i = 0; i < Math.min(ticks, 4); i++) {
      v.copy(at).sub(was).multiplyScalar(how.keep);
      was.copy(at);
      at.add(v).addScaledVector(v.copy(goal).sub(at), how.pull);
      at.y -= how.weight;
      if (how.floor) at.y = Math.max(0.09, at.y);
      at.sub(o).setLength(long).add(o);
    }
    v.copy(at).sub(o).normalize();
    const angle = v.angleTo(dir);
    if (angle < 1e-3 || amount <= 0) return;
    if (angle > how.bend) {
      v.lerp(dir, 1 - how.bend / angle).normalize();
      at.copy(o).addScaledVector(v, long);
    }
    this.q.setFromUnitVectors(dir, v);
    if (amount < 1) this.q.slerp(this.pq.identity(), 1 - amount);
    b.parent!.getWorldQuaternion(this.pq);
    b.quaternion.premultiply(this.pq).premultiply(this.q).premultiply(this.pq.invert());
    b.updateMatrixWorld(true);
  }
}
/** Tail, scarf or crest: a chain of such weights, each hanging on the one before. */
export class Strand {
  private bobs: Bob[];
  constructor(private how: Loose) {
    this.bobs = how.bones.map((n) => new Bob(n, how));
  }
  rest() {
    for (const b of this.bobs) b.rest();
  }
  /** The whole world has been moved up or down: nothing hanging here has felt it. */
  shift(dy: number) {
    for (const b of this.bobs) b.shift(dy);
  }
  /** `amount`: 1 = hangs free, 0 = held in the pose (a tail that strikes). */
  move(bones: Map<string, Bone>, ticks: number, amount = 1) {
    this.bobs.forEach((b, i) => b.move(bones, this.how.bones[i + 1], ticks, amount));
  }
}

const TURN = new THREE.Quaternion(),
  STEP = new THREE.Vector3();
/** The turn between two attitudes as an axis times an angle. */
export function spinOf(q: THREE.Quaternion, out: THREE.Vector3) {
  const s = q.w < 0 ? -1 : 1,
    n = Math.hypot(q.x, q.y, q.z);
  return n < 1e-6 ? out.set(0, 0, 0) : out.set(q.x, q.y, q.z).multiplyScalar((s * 2 * Math.atan2(n, s * q.w)) / n);
}
export function turnOf(v: THREE.Vector3, out: THREE.Quaternion) {
  const a = v.length();
  return a < 1e-6 ? out.identity() : out.setFromAxisAngle(STEP.copy(v).divideScalar(a), a);
}
/** The end of a limb comes after the limb: it stays behind while the limb gathers speed and swings through when the limb stops. */
export class Drag {
  private was = new THREE.Quaternion();
  private at = new THREE.Vector3();
  private v = new THREE.Vector3();
  private w = new THREE.Vector3();
  constructor(
    private gain: number,
    private most: number,
  ) {}
  rest() {
    this.at.set(0, 0, 0);
    this.v.set(0, 0, 0);
  }
  /** `limb`: attitude of what carries it. Answers with the turn to add, in the frame of the limb. */
  follow(limb: THREE.Quaternion, ticks: number, out: THREE.Quaternion) {
    if (ticks) {
      spinOf(TURN.copy(this.was).invert().multiply(limb), this.w).divideScalar(ticks);
      this.was.copy(limb);
      if (this.w.length() > 1.2) this.w.set(0, 0, 0); // turned about, not moved
      this.w.multiplyScalar(-this.gain).clampLength(0, this.most);
      for (let i = 0; i < Math.min(ticks, 4); i++) {
        this.v.addScaledVector(STEP.copy(this.w).sub(this.at), 0.2).multiplyScalar(0.66);
        this.at.add(this.v);
      }
    }
    return turnOf(this.at, out);
  }
}
