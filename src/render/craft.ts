import * as THREE from 'three/webgpu';
import type { Fighter, Move } from '../sim/types';
import { Shape, blend, clamp, ease, fromPose, qa, bend, twist, spun, ax, RAD } from './body';
import type { Limb, Manner } from './manner';

/**
 * The craft of the hand. Whatever pose or captured clip carries a blow, this lays over it what every school teaches:
 * the floor pushes the heel, the heel turns the hips, the hips turn the chest, and the arm leaves last and comes home first.
 */
export type Blade =
  | /** along one line there and back */ 'thrust'
    /** through the mark and across the body */
  | 'swing'
  /** the forearm stays folded, the whole trunk carries it */
  | 'short';

/** How a school strikes; whoever has none strikes like everybody else. */
export interface School {
  /** degrees the hips and the chest turn into the blow */ hips: number;
  chest: number;
  /** how far the other hand comes up to the chin, 0..1 */ cover: number;
  /** how deep the legs give under the blow, in leg lengths */ sink: number;
  /** ticks in which the arm is home again */ home: number;
  /** degrees the forearm turns over on its way */ screw: number;
  /** ticks in which a kicking leg is folded again, and how far the trunk leans away from it (1 = as usual) */ fold?: number;
  lean?: number;
  /** other kinds than the usual ones */ blades?: Record<string, Blade | undefined>;
}
const COMMON: School = { hips: 15, chest: 17, cover: 0.8, sink: 0.05, home: 8, screw: 65 };
const USUAL: Record<string, Blade | undefined> = {
  light: 'thrust',
  light2: 'thrust',
  low: 'thrust',
  heavy: 'swing',
  rake: 'swing',
  hook: 'swing',
  cuff: 'swing',
  sweep: 'swing',
  elbow: 'short',
};
/** Where a swinging hand goes once it is through the mark, in arm's lengths: back towards the body, down, across. */
const BEYOND: Record<string, readonly [back: number, down: number, across: number] | undefined> = {
  heavy: [0.3, 0.75, 0.25],
  rake: [0.3, 0.5, 0.45],
  hook: [0.4, 0.05, 0.8],
  cuff: [0.35, 0.1, 0.7],
  sweep: [0.3, 0, 0.75],
};
const STILL = [0, 0, 0] as const;
/** Way of the hand beyond the mark at tick `t`, in arm's lengths. */
export function beyond(blade: Blade, m: Move, t: number): readonly [number, number, number] {
  const u = blade === 'swing' ? clamp((t - m.startup) / (m.active + 4)) : 0,
    b = u > 0 && BEYOND[m.id];
  if (!b) return STILL;
  const k = 1 - (1 - u) ** 2;
  return [b[0] * k * k, b[1] * k, b[2] * k];
}
export const bladeOf = (k: Pick<Manner, 'school' | 'limb'>, id: string): Blade | undefined =>
  k.limb[id]?.startsWith('arm') ? (k.school?.blades && id in k.school.blades ? k.school.blades[id] : USUAL[id]) : undefined;

/** How firmly the hand is tied to the mark, 0..1: sharp on its way out, whole while it can hit, then free at once. */
export function snap(blade: Blade, m: Move, t: number, home: number): number {
  const after = t - m.startup;
  if (after < 0) return ease(clamp((t - m.startup * 0.35) / (m.startup * 0.65)) ** 1.9);
  return 1 - ease(clamp((after - m.active - (blade === 'swing' ? 2 : 0)) / (home * (blade === 'swing' ? 1 : 0.8))));
}
export const homeOf = (k: Pick<Manner, 'school'>, m: Move) => Math.min(m.recovery * 0.75, k.school?.home ?? COMMON.home);

/** Degrees the chest may turn past the mark. */
const MOST = 62;
const front = new THREE.Vector3();
const kept = new Shape(),
  calm = new Shape();
const turn = (out: Shape, joint: number, y: number) => out.q[joint].premultiply(spun.setFromAxisAngle(ax.set(0, 1, 0), y * RAD));

export function craft(f: Fighter, m: Move, k: Manner, limb: Limb, blade: Blade, stance: () => void, out: Shape) {
  if (f.y > 0) return;
  const s = { ...COMMON, ...k.school },
    t = f.t,
    after = t - m.startup,
    heavy = m.startup > 8,
    mine = limb === 'armL' ? 4 : 7,
    other = 11 - mine,
    side = limb === 'armL' ? -1 : 1,
    low = m.id === 'low' || m.id === 'sweep';
  kept.copy(out);
  stance();
  calm.copy(out);
  out.copy(kept);

  // One link after another: each starts while the one below it is at full speed.
  const reach = (from: number, to: number) => ease(clamp((t - m.startup * from) / (m.startup * (to - from)))),
    back = (wait: number, over: number) => 1 - ease(clamp((after - m.active - wait) / over)),
    hips = after < 0 ? reach(0.2, 0.85) : back(2, m.recovery * 0.7),
    chest = after < 0 ? reach(0.4, 1) : back(1, m.recovery * 0.6),
    arm =
      after < 0 ? 1 : 1 - ease(clamp((after - m.active - (blade === 'swing' ? 2 : 0)) / (homeOf(k, m) * (blade === 'swing' ? 1.3 : 1)))),
    // before it goes, everything goes a little the other way
    coil = heavy ? Math.sin(clamp(t / (m.startup * 0.6)) * Math.PI) : 0,
    // a swinging arm is not stopped by the mark, it goes on and takes the shoulders along
    through = blade === 'swing' && after > 0 ? 1 - (1 - clamp(after / (m.active + 4))) ** 2 : 0,
    size = low || blade === 'swing' ? 0.45 : blade === 'short' ? 1.25 : 1;

  // The rest of the body is home by the end: what a clip or a pose still does there belongs to another movement.
  const whole = ease(clamp((after - m.active - 2) / (m.recovery * (blade === 'swing' ? 0.65 : 0.8) - 2)));
  if (whole > 0) {
    blend(kept, calm, whole, out);
    out.captured = true;
    out.free = false;
    out.look = Math.max(kept.look, whole);
  }
  // Whoever knows his trade never lets the other out of his eyes.
  out.look = Math.max(out.look, 0.9);
  turn(out, 0, side * size * s.hips * (hips - 0.6 * coil));
  twist(out, 2, side * size * (s.chest * (chest - 0.7 * coil) + 24 * through * chest));

  // However far the pose winds the trunk, the striking shoulder stays in front.
  const v = front.set(1, 0, 0).applyQuaternion(qa.copy(out.q[0]).multiply(out.q[1]).multiply(out.q[2])),
    over = side * Math.atan2(-v.z, v.x) - MOST * RAD;
  if (over > 0 && over < Math.PI) {
    // the same turn as seen from the hips
    qa.copy(out.q[0]).invert();
    spun.setFromAxisAngle(ax.set(0, 1, 0), -side * over);
    out.q[1].premultiply(out.q[0]).premultiply(spun).premultiply(qa);
  }
  // The arm comes home before the body does, elbow first.
  if (arm < 1) {
    out.q[mine].slerp(calm.q[mine], 1 - arm);
    out.q[mine + 1].slerp(calm.q[mine + 1], 1 - arm ** 1.4);
    out.q[mine + 2].slerp(calm.q[mine + 2], 1 - arm);
  }
  if (blade !== 'short') {
    // The fist turns over in the last third of the way, and the wrist stands behind it.
    const last = after < 0 ? reach(0.55, 1) : arm;
    if (blade === 'thrust') twist(out, mine + 1, side * s.screw * (last - 1) * (after < 0 ? 1 : 0.35));
    out.q[mine + 2].slerp(qa.identity(), 0.6 * last * (blade === 'thrust' ? 1 : 0.4));
  }
  // The hand that does not strike keeps the chin.
  const guard = fromPose(low ? k.poses.crouchGuard : k.poses.guard),
    keep = s.cover * Math.max(hips, chest) * (blade === 'swing' ? 0.3 : 1);
  for (let i = 0; i < 3; i++) out.q[other + i].slerp(guard.q[other + i], keep);

  if (!low) {
    out.root.y -= s.sink * chest * (heavy ? 1.3 : 1) + (after >= 0 ? 0.03 * Math.exp(-after / 3) * Math.cos(after * 0.7) : 0);
    bend(out, 1, blade === 'swing' ? -3 * coil : 4 * chest);
  }
  // The rear heel leaves the floor when the rear hand strikes.
  const rear = mine === 7 ? 1 : 0.45;
  out.heel[1] = Math.max(out.heel[1], 34 * hips * rear);
}
