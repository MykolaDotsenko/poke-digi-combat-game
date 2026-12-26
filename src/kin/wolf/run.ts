import { blend, clamp, fromPose, type Shape } from '../../render/body';
import { P, type Joint, type Pose } from '../../render/poses';

/**
 * The run on four legs. One stride: the front paws catch the ground, the back rounds, the hind legs come under him,
 * push, and for a moment nothing touches the ground at all. Degrees by joint; `x` = share of the stride.
 */
type Key = Partial<Record<Joint, number>> & { x: number; lift?: number };
const KEYS: readonly Key[] = [
  // front paws reach the ground, hind ones still behind
  { x: 0, hips: -84, spine: 2, chest: 4, head: 62, armN: 100, foreN: 6, handN: 14, legN: 26, shinN: -66, lift: 0.1 },
  // over the front paws, hind legs swing forward
  { x: 0.18, hips: -80, spine: -10, chest: -4, head: 64, armN: 70, foreN: 4, handN: -6, legN: 74, shinN: -104, lift: 0 },
  // rounded: everything under the belly
  { x: 0.36, hips: -68, spine: -24, chest: -14, head: 70, armN: 34, foreN: 38, handN: -40, legN: 120, shinN: -84, lift: 0.03 },
  // hind paws down, the front ones folded and on their way
  { x: 0.52, hips: -62, spine: -16, chest: -6, head: 58, armN: 74, foreN: 92, handN: -50, legN: 92, shinN: -52, lift: 0 },
  // the push
  { x: 0.68, hips: -72, spine: -2, chest: 4, head: 52, armN: 134, foreN: 52, handN: -20, legN: 36, shinN: -24, lift: 0.1 },
  // stretched, in the air
  { x: 0.84, hips: -82, spine: 6, chest: 9, head: 54, armN: 146, foreN: 10, handN: 10, legN: 8, shinN: -26, lift: 0.46 },
];
const MANY = 32,
  /** the far limbs are a little late */ LATE = { arm: 0.1, leg: 0.08 };
/** A smooth closed curve through the keys. */
function at(u: number, of: (k: Key) => number) {
  const n = KEYS.length;
  u -= Math.floor(u);
  let i = n - 1;
  while (i > 0 && KEYS[i].x > u) i--;
  const k = (j: number) => KEYS[((j % n) + n) % n],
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
const STRIDE: readonly Pose[] = Array.from({ length: MANY }, (_, i) => {
  const u = i / MANY,
    j = (name: Joint, late = 0) => at(u - late, (k) => k[name] ?? 0);
  return P(
    {
      hips: [j('hips'), 0, 6],
      spine: [j('spine')],
      chest: [j('chest'), 0, 6],
      head: [j('head'), 0, -8],
      armN: [j('armN'), 7],
      foreN: [j('foreN')],
      handN: [j('handN')],
      armF: [j('armN', LATE.arm), 7],
      foreF: [j('foreN', LATE.arm)],
      handF: [j('handN', LATE.arm)],
      legN: [j('legN'), 6],
      shinN: [j('shinN')],
      footN: [-14 - 30 * Math.max(0, Math.sin((u - 0.55) * 2 * Math.PI))],
      legF: [j('legN', LATE.leg), 6],
      shinF: [j('shinN', LATE.leg)],
      footF: [-14 - 30 * Math.max(0, Math.sin((u - LATE.leg - 0.55) * 2 * Math.PI))],
      jaw: [-7 - 6 * Math.sin(u * 2 * Math.PI)],
    },
    { free: true, lift: at(u, (k) => k.lift ?? 0) },
  );
});
/** Metres of ground under one stride. */
export const REACH = 3.1;
/** `turns` = strides since he set off. */
export function run(turns: number, out: Shape) {
  const f = (turns - Math.floor(turns)) * MANY,
    i = Math.floor(f) % MANY;
  blend(fromPose(STRIDE[i]), fromPose(STRIDE[(i + 1) % MANY]), clamp(f - Math.floor(f)), out);
  out.captured = false;
  out.free = true;
  out.four = true;
  out.look = 0;
  out.plant[0] = out.plant[1] = 0;
  out.tail = 7 * Math.sin(turns * 2 * Math.PI);
  return { key: 'run', soft: 7 };
}
