import * as THREE from 'three/webgpu';
import { PaintedMouth } from './lips';
import type { Foe } from '../../quest';
import type { Parts } from './stuff';
import { Puppet, clamp, ease, near, type Paint } from './puppets';

/** Lady Midday: she walks on the ears of the wheat and never quite touches the ground. */

/** Shoulder forward and sideways, elbow, turn of the wrist: first the hand with the sickle, then the empty one. */
type Arm = readonly [swing: number, out: number, elbow: number, wrist: number];
interface Pose {
  sickle: Arm;
  hand: Arm;
  /** the whole of her: forwards, head down */ lean: number;
  nod: number;
  /** how strongly the sun behind her head burns, and how large it is */ sun: number;
  wide: number;
}
const REST: Pose = { sickle: [0.18, 0.3, 0.5, 0.2], hand: [0.3, 0.26, 0.85, 0], lean: -0.05, nod: 0, sun: 1, wide: 1 },
  P = (o: Partial<Pose>): Pose => ({ ...REST, ...o });
const POSES: Record<string, Pose> = {
  drift: REST,
  sleep: P({ sickle: [0.05, 0.12, 0.2, 0.2], hand: [0.1, 0.12, 0.3, 0], nod: -0.3, sun: 0.5, wide: 0.8 }),
  wake: P({ sickle: [0.5, 0.9, 0.5, 0.2], hand: [0.5, 0.9, 0.5, 0], lean: 0.05, nod: 0.12, sun: 1.8, wide: 1.25 }),
  aim: P({ sickle: [-1.5, 0.75, 0.6, -0.5], hand: [1.1, 0.25, 0.35, 0], lean: 0.14, nod: -0.08, sun: 1.7 }),
  reap: P({ sickle: [1.45, 0.12, 0.12, 0.75], hand: [-0.8, 0.5, 0.4, 0], lean: -0.62, nod: 0.45, sun: 1.6 }),
  whirl: P({ sickle: [0.9, 1.15, 0.25, 0.5], hand: [0.9, 1.15, 0.25, 0], lean: -0.06, sun: 1.5 }),
  rise: P({ sickle: [2.5, 0.42, 0.25, 0.3], hand: [2.5, 0.42, 0.25, 0], lean: 0.1, nod: 0.3, sun: 2.4, wide: 1.5 }),
  blaze: P({ sickle: [2.75, 0.75, 0.05, 0.2], hand: [2.75, 0.75, 0.05, 0], lean: 0.16, nod: 0.36, sun: 4, wide: 2.1 }),
  sink: P({ sickle: [0.9, 0.8, 0.5, 0.2], hand: [0.9, 0.8, 0.5, 0], lean: -0.1, nod: -0.3, sun: 0.7, wide: 0.9 }),
  rest: P({ sickle: [0.35, 0.1, 0.25, 0.1], hand: [0.7, 0.05, 1.7, 0], lean: -0.26, nod: -0.48, sun: 0.35, wide: 0.75 }),
  ask: P({ sickle: [0.1, 0.3, 0.35, 0.1], hand: [1.45, 0.3, 0.3, 0], lean: -0.03, nod: -0.1, sun: 1.5, wide: 1.2 }),
  split: P({ sickle: [1.25, 0.1, 1.5, 0.3], hand: [1.25, 0.1, 1.5, 0], lean: 0, nod: -0.24, sun: 2.1, wide: 1.1 }),
  kneel: P({ sickle: [0.45, 0.06, 0.5, -0.4], hand: [0.85, -0.05, 1.5, 0], lean: -0.16, nod: -0.32, sun: 0.55, wide: 0.85 }),
};

export class Lady extends Puppet {
  private head = this.part('lady_head', [0, 1.775, 0]);
  private mouth = new PaintedMouth(this.head, { at: [0.1822, 0.1295], wide: 0.0283, chin: 0.073, drop: 0.026 });
  private sun = this.part('lady_sun', [-0.2, 1.86, 0]);
  private arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group(),
      elbow = new THREE.Group();
    shoulder.position.set(0, 1.5, s * 0.165);
    elbow.position.set(0, -0.31, 0);
    this.body.add(shoulder);
    shoulder.add(elbow);
    this.part('lady_arm', [0, 0, 0], shoulder, s > 0);
    this.part('lady_fore', [0, 0, 0], elbow, s > 0);
    return { s, shoulder, elbow };
  });
  private sickle = this.part('lady_sickle', [0, -0.393, 0.029], this.arms[1].elbow);
  private now: Pose = structuredClone(REST);
  private spin = 0;
  private low = 0;
  private was = new THREE.Vector2();
  constructor(p: Parts, paint: Paint, sewn: Paint) {
    super(p, paint, '#ffc24a');
    this.part('lady_body').material = sewn(this.k);
    this.group.scale.setScalar(1.28);
  }
  /** where her hand with the sickle is, for the light it leaves */
  readonly tip = new THREE.Vector3();
  protected reset() {
    this.now = structuredClone(POSES.sleep);
    this.spin = this.low = 0;
  }
  protected play(e: Foe, time: number, dt: number) {
    const to = POSES[e.state] ?? REST,
      { now } = this,
      fast = e.state === 'reap' ? 30 : e.state === 'aim' ? 9 : e.state === 'kneel' ? 3 : 7,
      go = (k: 'lean' | 'nod' | 'sun' | 'wide') => (now[k] = near(now[k], to[k], fast, dt));
    const arm = (a: Arm, b: Arm) => a.map((v, i) => near(v, b[i], fast, dt)) as unknown as Arm;
    now.sickle = arm(now.sickle, to.sickle);
    now.hand = arm(now.hand, to.hand);
    go('lean');
    go('nod');
    go('sun');
    go('wide');
    const breath = Math.sin(time * 1.6 + e.id),
      whirl = e.state === 'whirl' ? ease(clamp(e.t / 20)) * clamp((110 - e.t) / 14) : 0;
    this.spin = whirl > 0.02 ? this.spin + dt * 13 * whirl : near(this.spin, Math.round(this.spin / (Math.PI * 2)) * Math.PI * 2, 8, dt);
    this.low = near(this.low, e.state === 'kneel' ? 1 : 0, 2.6, dt);
    this.body.rotation.set(0, this.spin, now.lean + 0.014 * breath);
    this.body.position.y = 0.17 + 0.03 * breath - this.low * 0.62;
    this.head.rotation.set(
      0.03 * Math.sin(time * 0.9),
      0.05 * Math.sin(time * 0.7),
      now.nod - now.lean * 0.7 + 0.02 * breath - 0.09 * this.lips.weight + 0.05 * this.lips.open,
    );
    this.sun.position.set(-0.2 - Math.sin(now.lean) * 0.2, 1.86, 0);
    this.sun.rotation.x = time * 0.5;
    this.sun.scale.setScalar(now.wide * (1 + 0.03 * Math.sin(time * 6) + 0.12 * this.lips.open));
    for (const { s, shoulder, elbow } of this.arms) {
      const [swing, out, bend] = s > 0 ? now.sickle : now.hand;
      shoulder.rotation.set(-s * out, 0, swing + 0.03 * breath, 'ZXY');
      elbow.rotation.z = bend + 0.02 * Math.sin(time * 1.3 + s);
    }
    this.sickle.rotation.set(0, 0, now.sickle[3]);
    this.mouth.shape(this.lips);
    this.k.glow.value = now.sun * (1 + 0.55 * this.lips.open);
    // loose cloth stays behind
    const v = this.was,
      face = e.face;
    v.set(near(v.x, -e.vx * 0.0052 * face, 7, dt), near(v.y, -e.vy * 0.0035, 7, dt));
    if (e.state === 'reap') v.x = near(v.x, -0.85, 16, dt);
    this.k.blow.value.set(v.x - 0.1, v.y + (whirl ? 0.12 : 0), 0.05 * breath);
    if (e.state === 'dead') this.k.gone.value = clamp(e.t / 30);
    this.sickle.getWorldPosition(this.tip);
  }
}
