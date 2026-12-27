import { blend, clamp, fromPose, type Shape } from './body';
import { P, type Joint, type Pose } from './poses';

/** A run on four legs, made of a few moments of one stride. */

/** Degrees by joint; `x` = share of the stride. */
export type Beat = Partial<Record<Joint, number>> & { x: number; lift?: number };
export interface Pace {
  beats: readonly Beat[];
  /** how much later the far limbs come, shares of a stride: 0 = both at once */ late: { arm: number; leg: number };
  /** how wide the limbs stand */ wide?: number;
  /** swing of the tail in a stride, and how it lies */ tail: [swing: number, lie: number];
}
const MANY = 32;
/** A smooth closed curve through the moments. */
function at(beats: readonly Beat[], u: number, of: (k: Beat) => number) {
  const n = beats.length;
  u -= Math.floor(u);
  let i = n - 1;
  while (i > 0 && beats[i].x > u) i--;
  const k = (j: number) => beats[((j % n) + n) % n],
    x = (j: number) => k(j).x + Math.floor(j / n),
    a = x(i),
    b = x(i + 1),
    t = (u - a) / (b - a),
    p = of(k(i)),
    q = of(k(i + 1)),
    m0 = ((q - of(k(i - 1))) / (b - x(i - 1))) * (b - a),
    m1 = ((of(k(i + 2)) - p) / (x(i + 2) - a)) * (b - a),
    t2 = t * t,
    t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * p + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * q + (t3 - t2) * m1;
}
/** Answers a run by the strides that lie behind it. */
export function gait({ beats, late, wide = 7, tail }: Pace) {
  const stride: readonly Pose[] = Array.from({ length: MANY }, (_, i) => {
    const u = i / MANY,
      j = (name: Joint, after = 0) => at(beats, u - after, (k) => k[name] ?? 0);
    return P(
      {
        hips: [j('hips'), 0, 6],
        spine: [j('spine')],
        chest: [j('chest'), 0, 6],
        head: [j('head'), 0, -8],
        armN: [j('armN'), wide],
        foreN: [j('foreN')],
        handN: [j('handN')],
        armF: [j('armN', late.arm), wide],
        foreF: [j('foreN', late.arm)],
        handF: [j('handN', late.arm)],
        legN: [j('legN'), wide - 1],
        shinN: [j('shinN')],
        footN: [-14 - 30 * Math.max(0, Math.sin((u - 0.55) * 2 * Math.PI))],
        legF: [j('legN', late.leg), wide - 1],
        shinF: [j('shinN', late.leg)],
        footF: [-14 - 30 * Math.max(0, Math.sin((u - late.leg - 0.55) * 2 * Math.PI))],
        jaw: [-7 - 6 * Math.sin(u * 2 * Math.PI)],
      },
      { free: true, lift: at(beats, u, (k) => k.lift ?? 0) },
    );
  });
  return (turns: number, out: Shape) => {
    const f = (turns - Math.floor(turns)) * MANY,
      i = Math.floor(f) % MANY;
    blend(fromPose(stride[i]), fromPose(stride[(i + 1) % MANY]), clamp(f - Math.floor(f)), out);
    out.captured = false;
    out.free = true;
    out.four = true;
    out.look = 0;
    out.plant[0] = out.plant[1] = 0;
    out.tail = tail[1] + tail[0] * Math.sin(turns * 2 * Math.PI);
    return { key: 'run', soft: 7 };
  };
}
