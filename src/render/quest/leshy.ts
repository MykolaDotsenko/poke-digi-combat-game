import * as THREE from 'three/webgpu';
import type { Foe } from '../../quest';
import { MM } from '../units';
import { Puppet, clamp, ease, near, type Paint } from './puppets';
import type { Parts } from './stuff';

/** The master of the forest: as tall as the trees while he is angry, no higher than the grass when he is alone. */

/** Shoulder forward and sideways, elbow: first the arm with the staff, then the other. */
type Arm = readonly [swing: number, out: number, elbow: number];
interface Pose {
  staff: Arm;
  hand: Arm;
  /** turn of the staff out of the upright */ tilt: number;
  /** the whole of him: forwards, turned about himself, head down */ lean: number;
  yaw: number;
  nod: number;
  /** the leg that is about to come down */ foot: number;
  /** he sinks into the ground so far */ low: number;
  glow: number;
}
const REST: Pose = { staff: [0.32, 0.14, 0.75], hand: [0.1, 0.14, 0.4], tilt: 0.04, lean: 0, yaw: 0, nod: 0, foot: 0, low: 0, glow: 1 },
  P = (o: Partial<Pose>): Pose => ({ ...REST, ...o });
const POSES: Record<string, Pose> = {
  stride: REST,
  sleep: P({ nod: -0.4, glow: 0.2 }),
  wake: P({ staff: [2.2, 0.3, 0.3], hand: [2, 0.6, 0.3], lean: 0.1, nod: 0.2, glow: 2.2 }),
  aim: P({ staff: [1.3, 0.35, 0.5], hand: [1.1, 0.9, 0.4], lean: 0.2, nod: -0.25, foot: 1.25, glow: 2 }),
  stomp: P({ staff: [0.1, 0.3, 0.5], hand: [-0.3, 0.7, 0.5], lean: -0.22, nod: -0.2, foot: 0, low: 0.06, glow: 2.4 }),
  lift: P({ staff: [1.35, 0.5, 0.2], hand: [0.6, 0.5, 0.9], tilt: 1.35, lean: 0.12, yaw: 1.5, nod: -0.1, glow: 2 }),
  sweep: P({ staff: [1.5, 0.25, 0.05], hand: [-0.4, 0.6, 0.5], tilt: -1.5, lean: -0.12, yaw: -0.7, nod: -0.1, glow: 2.4 }),
  call: P({ staff: [2.7, 0.25, 0.1], hand: [2.6, 0.45, 0.2], tilt: 0, lean: 0.12, nod: 0.45, glow: 3 }),
  rest: P({ staff: [0.6, 0.1, 0.7], hand: [0.3, 0.1, 0.3], lean: -0.26, nod: -0.35, low: 0.1, glow: 0.6 }),
  sink: P({ staff: [0.5, 0.1, 1.5], hand: [0.5, 0.1, 1.6], lean: -0.2, nod: -0.4, low: 0.2, glow: 0.7 }),
  hide: P({ low: 1.2, glow: 0 }),
  found: P({ staff: [1.6, -0.1, 1.3], hand: [1.6, -0.1, 1.4], lean: -0.1, nod: -0.15, low: 0.12, glow: 1.6 }),
  grow: P({ staff: [2, 0.4, 0.3], hand: [2, 0.6, 0.3], lean: 0.08, nod: 0.25, glow: 2.4 }),
  kneel: P({ staff: [0.5, 0.05, 1.1], hand: [0.6, 0, 1.4], lean: -0.14, nod: -0.3, low: 0.36, glow: 0.8 }),
};
/** How large he is when he is small, and when he is what the trees believe him to be. */
const SMALL = 0.5,
  TALL = 1.3;

export class Leshy extends Puppet {
  private head = new THREE.Group();
  private arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group(),
      elbow = new THREE.Group();
    shoulder.position.set(0, 1.86, s * 0.5);
    elbow.position.set(0, -0.62, 0);
    this.body.add(shoulder);
    shoulder.add(elbow);
    this.part('leshy_arm', [0, 0, 0], shoulder, s > 0);
    this.part('leshy_fore', [0, 0, 0], elbow, s > 0);
    return { s, shoulder, elbow };
  });
  private staff = this.part('leshy_staff', [0.1, -0.86, 0], this.arms[1].elbow);
  private legs = [-1, 1].map((s) => ({ s, o: this.part('leshy_leg', [0, 1, s * 0.2], this.group, s > 0) }));
  private now: Pose = structuredClone(REST);
  private size = SMALL;
  private sway = 0;
  /** the light in his staff, for whatever wants to shine there */
  readonly tip = new THREE.Vector3();
  constructor(p: Parts, paint: Paint) {
    super(p, paint, '#ffd45a');
    this.part('leshy_body');
    this.head.position.set(0.06, 2.1, 0);
    this.body.add(this.head);
    this.part('leshy_head', [0, 0, 0], this.head);
    this.part('leshy_crown', [0, 0, 0], this.head);
  }
  protected reset() {
    this.now = structuredClone(POSES.sleep);
    this.size = SMALL;
  }
  protected play(e: Foe, time: number, dt: number) {
    const { state: s, t } = e,
      to = POSES[s] ?? REST,
      { now } = this,
      fast = s === 'sweep' || s === 'stomp' ? 26 : s === 'kneel' ? 3 : 8;
    const arm = (a: Arm, b: Arm) => a.map((v, i) => near(v, b[i], fast, dt)) as unknown as Arm;
    now.staff = arm(now.staff, to.staff);
    now.hand = arm(now.hand, to.hand);
    for (const k of ['tilt', 'lean', 'yaw', 'nod', 'foot', 'low', 'glow'] as const) now[k] = near(now[k], to[k], fast, dt);
    const size =
      s === 'sleep' || s === 'hide' || s === 'found'
        ? SMALL
        : s === 'sink'
          ? TALL + (SMALL - TALL) * ease(clamp(t / 32))
          : s === 'grow'
            ? SMALL + (TALL - SMALL) * ease(clamp(t / 32))
            : s === 'wake'
              ? SMALL + (TALL - SMALL) * ease(clamp((t - 14) / 70))
              : s === 'kneel'
                ? 0.62
                : TALL;
    this.size = s === 'kneel' ? near(this.size, size, 1.6, dt) : near(this.size, size, 24, dt);
    this.group.scale.setScalar(this.size);
    const breath = Math.sin(time * 1.4),
      walk = s === 'stride' ? (e.x * MM * 2.2) / this.size : 0,
      fear = s === 'found' ? 0.05 * Math.sin(time * 31) : 0;
    // feet stay on the ground, everything above them leans
    this.body.position.y = -now.low + (s === 'stride' ? 0.05 * Math.abs(Math.sin(walk)) : 0.012 * breath);
    this.body.rotation.set(fear + (s === 'stride' ? 0.05 * Math.sin(walk) : 0), now.yaw, now.lean + 0.012 * breath);
    this.head.rotation.set(
      0.04 * Math.sin(time * 0.8),
      -now.yaw * 0.5 + 0.06 * Math.sin(time * 0.6),
      now.nod - now.lean * 0.6 + 0.02 * breath + 0.12 * this.lips.open - 0.07 * this.lips.weight,
    );
    // the beard goes down with the jaw
    this.head.scale.set(1 - 0.03 * this.lips.open, 1 + 0.07 * this.lips.open, 1);
    for (const { s: side, o } of this.legs) {
      const lift = side > 0 ? now.foot : 0;
      o.position.y = 1 - now.low * 0.8 + lift * 0.42 + (s === 'stride' ? 0.14 * Math.max(0, Math.sin(walk + (side > 0 ? 0 : Math.PI))) : 0);
      o.rotation.z = lift * 0.75 + (s === 'stride' ? 0.34 * Math.cos(walk + (side > 0 ? 0 : Math.PI)) : 0);
    }
    for (const { s: side, shoulder, elbow } of this.arms) {
      const [swing, out, bend] = side > 0 ? now.staff : now.hand;
      shoulder.rotation.set(-side * out + fear, 0, swing + 0.03 * breath, 'ZXY');
      elbow.rotation.z = bend + 0.02 * Math.sin(time * 1.1 + side);
    }
    // the staff stays upright whatever the arm does, until he swings it
    this.staff.rotation.z = -(now.staff[0] + now.staff[2] + now.lean) - now.tilt;
    this.staff.visible = s !== 'found';
    this.body.visible = s !== 'hide' || t < 10;
    this.sway = near(this.sway, -e.vx * 0.003, 6, dt);
    this.k.blow.value.set(
      this.sway - (s === 'sweep' ? 0.18 : 0.02) + 0.03 * breath,
      s === 'grow' || s === 'wake' ? 0.12 : 0,
      0.03 * breath,
    );
    this.k.glow.value = now.glow + 0.9 * this.lips.open;
    this.staff.localToWorld(this.tip.set(0, 1.45, 0));
  }
}
