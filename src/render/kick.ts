import * as THREE from 'three/webgpu';
import type { Fighter, Move } from '../sim/types';
import { RAD, Shape, Z, ax, bend, blend, clamp, ease, fromPose, qa, qb, spun, twist } from './body';
import type { School } from './craft';
import type { Limb, Manner } from './manner';

/**
 * The craft of the foot. The knee goes first and points at the mark, the shin leaves it like a whip, the standing foot
 * turns under the hips, the trunk leans away as a counterweight, and the shin is folded again before the foot comes down.
 */
export type Foot =
  | /** round, with the instep */ 'whip'
    /** straight, with the sole */
  | 'thrust'
  /** a turn, and the heel passes through the mark */
  | 'heel'
  /** up straight and down upon the head */
  | 'axe'
  /** the knee high, then the whole weight through the floor */
  | 'stamp'
  /** in the air: only the knee and the shin have something to push with */
  | 'leap';

const USUAL: Record<string, Foot | undefined> = {
  heavy: 'whip',
  flick: 'whip',
  low: 'thrust',
  scrape: 'thrust',
  step: 'thrust',
  hook: 'heel',
  crown: 'axe',
  stamp: 'stamp',
  airHeavy: 'leap',
};
interface Way {
  /** degrees of the thigh from hanging down, and of the fold in the knee, before the shin leaves */ knee: number;
  fold: number;
  /** the same once it has struck */ after: number;
  /** degrees the hips turn over, the trunk leans away, the standing foot turns */ hips: number;
  lean: number;
  pivot: number;
}
const WAYS: Record<Foot, Way> = {
  whip: { knee: 78, fold: 112, after: 100, hips: 16, lean: 24, pivot: 58 },
  thrust: { knee: 84, fold: 108, after: 88, hips: 9, lean: 20, pivot: 30 },
  heel: { knee: 0, fold: 0, after: 95, hips: 0, lean: 20, pivot: 0 },
  axe: { knee: 0, fold: 62, after: 0, hips: 6, lean: 0, pivot: 24 },
  stamp: { knee: 88, fold: 104, after: 0, hips: 8, lean: 7, pivot: 0 },
  leap: { knee: 70, fold: 105, after: 85, hips: 0, lean: 0, pivot: 0 },
};
/** Blows below the belt do not lift the knee as high. */
const LOW: Record<string, number | undefined> = { flick: 0.5, low: 0.4, scrape: 0.55 };
const STILL = [0, 0, 0] as const;

export const footOf = (k: Pick<Manner, 'limb'>, id: string): Foot | undefined => (k.limb[id]?.startsWith('leg') ? USUAL[id] : undefined);

/** Ticks in which the shin is folded again. */
export const FOLD = 5;
const folding = (k: Pick<Manner, 'school'>) => k.school?.fold ?? FOLD;

/** How firmly the foot is tied to the mark, 0..1. It is let go only when the knee has pointed there, and called back at once. */
export function drive(foot: Foot, m: Move, t: number, fold = FOLD): number {
  const after = t - m.startup;
  if (after < 0) return ease(clamp((t - m.startup * 0.55) / (m.startup * 0.45)) ** 1.7);
  const wait = foot === 'stamp' ? 5 : foot === 'axe' ? 2 : 0;
  return 1 - ease(clamp((after - m.active - wait) / fold));
}
/** Way of the foot beyond the mark, in leg's lengths: back, down, across. */
export function past(foot: Foot, m: Move, t: number): readonly [number, number, number] {
  const u = clamp((t - m.startup) / (m.active + 4));
  if (!u) return STILL;
  const k = 1 - (1 - u) ** 2;
  if (foot === 'heel') return [0.25 * k * k, 0.04 * k, -0.5 * k];
  if (foot === 'axe') return [0.12 * k * k, 0.5 * k, 0];
  return STILL;
}
/** How far the knee is folded, 0..1: once on the way out and once more on the way home. */
export function chamber(foot: Foot, m: Move, t: number, fold = FOLD): readonly [out: number, home: number] {
  const S = m.startup,
    late = t - S - m.active,
    peak = foot === 'axe' ? 0.24 : 0.5;
  return [
    ease(clamp(t / (S * peak))) * (1 - ease(clamp((t - S * (peak + 0.1)) / (S * (0.88 - peak))))),
    // whoever steps down into the blow has nothing left to call back
    (foot === 'stamp' || foot === 'axe' ? 0 : ease(clamp(late / fold))) *
      (1 - ease(clamp((late - fold) / Math.max(4, m.recovery * 0.85 - fold)))),
  ];
}

const v = new THREE.Vector3(),
  frame = new THREE.Quaternion();
const kept = new Shape(),
  calm = new Shape();
/** Turns a joint about an axis of the ring, whatever its parents (`frame`) do. */
const about = (q: THREE.Quaternion, axis: THREE.Vector3, deg: number) => {
  spun.setFromAxisAngle(axis, deg * RAD);
  qa.copy(frame).invert();
  q.premultiply(frame).premultiply(spun).premultiply(qa);
};
/** The arm on the side of the kicking leg swings down and back against it. */
const swung = [new THREE.Quaternion(), new THREE.Quaternion()].map((q, i) => q.setFromAxisAngle(Z, (i ? 42 : -46) * RAD));

export function kick(f: Fighter, m: Move, k: Manner, limb: Limb, foot: Foot, stance: () => void, out: Shape) {
  if (f.y > 0 !== (foot === 'leap')) return;
  const own: Partial<School> = k.school ?? {},
    way = WAYS[foot],
    fold = folding(k),
    t = f.t,
    after = t - m.startup,
    late = after - m.active,
    right = limb === 'legR',
    side = right ? 1 : -1,
    leg = right ? 13 : 10,
    stand = right ? 0 : 1,
    high = LOW[m.id] ?? 1,
    [first, second] = chamber(foot, m, t, fold);
  if (foot !== 'leap') {
    // The body is home by the end; what a clip still does there belongs to another movement.
    const home = ease(clamp((late - fold * 0.8) / Math.max(5, m.recovery * 0.95 - fold * 0.8)));
    if (home > 0) {
      kept.copy(out);
      stance();
      calm.copy(out);
      blend(kept, calm, home, out);
      out.captured = true;
      out.free = false;
      out.look = Math.max(kept.look, home);
    }
  }
  const go = after < 0 ? ease(clamp((t - m.startup * 0.3) / (m.startup * 0.7))) : 1 - ease(clamp((late - 1) / (m.recovery * 0.7)));

  // The hips turn over into the blow, the chest stays behind a little: that is what loads the whip.
  spun.setFromAxisAngle(ax.set(0, 1, 0), side * way.hips * go * RAD);
  out.q[0].premultiply(spun);
  twist(out, 2, -side * way.hips * 0.5 * go);
  if (way.lean) {
    // What goes out in front has to be held behind, but nobody leans further than he must.
    frame.copy(out.q[0]);
    v.set(0, 1, 0).applyQuaternion(qb.copy(out.q[0]).multiply(out.q[1]).multiply(out.q[2]));
    const want = way.lean * (own.lean ?? 1) * (0.55 + 0.45 * high),
      more = clamp((want - Math.atan2(-v.x, v.y) / RAD) / want) * want * go;
    about(out.q[1], Z, more);
  }

  // The thigh first …
  const lift = way.knee * high,
    up = Math.max(first, second * 0.8);
  if (lift && up > 0) {
    frame.copy(out.q[0]);
    v.set(0, -1, 0).applyQuaternion(qb.copy(out.q[0]).multiply(out.q[leg]));
    const have = Math.atan2(v.x, -v.y) / RAD;
    if (have > -100) about(out.q[leg], Z, Math.max(0, lift - have) * up);
  }
  // … then the shin, which hangs from the knee until the last moment and is called back before the foot goes down.
  const want = Math.max(first * way.fold * (0.45 + 0.55 * high), second * way.after),
    q = out.q[leg + 1],
    bent = (-2 * Math.atan2(q.z, q.w)) / RAD,
    now = bent > 180 ? bent - 360 : bent < -180 ? bent + 360 : bent;
  if (want > now) bend(out, leg + 1, now - want);

  if (own.cover !== 0 && foot !== 'heel' && foot !== 'stamp') {
    const far = right ? 4 : 7,
      near = 11 - far,
      guard = fromPose(k.poses.guard),
      keep = go * (own.cover ?? 0.8);
    for (let i = 0; i < 3; i++) out.q[far + i].slerp(guard.q[far + i], keep);
    for (let i = 0; i < 2; i++) out.q[near + i].slerp(foot === 'whip' && high === 1 ? swung[i] : guard.q[near + i], keep * 0.85);
  }
  if (foot === 'leap') return;
  // The eyes leave the other one only while the back is turned.
  if (foot !== 'heel' || after >= 0) out.look = Math.max(out.look, 0.9);
  const air = Math.max(first, foot === 'stamp' ? 0 : after < 0 ? go : late < fold ? 1 : second);
  out.plant[1 - stand] = Math.min(out.plant[1 - stand], 1 - clamp(air * 1.8));
  if (way.pivot) {
    twist(out, stand ? 15 : 12, side * way.pivot * go * (0.4 + 0.6 * high));
    out.heel[stand] = Math.max(out.heel[stand], 15 * go * high * (foot === 'whip' ? 1 : 0.4));
  }
  // Down into the standing knee, and up through it.
  out.root.y += 0.028 * go * (after < 0 || late < 0 ? 1 : 0) - (way.knee ? 0.05 * first : 0) - 0.035 * second;
}
