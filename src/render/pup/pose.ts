/**
 * A pose of a cub is a row of numbers. Degrees, except: x = share of the way to the target, y = metres up, sq = height of the
 * body (1 = as built), jaw, wing and fist = 0..1. `wing` lifts both arms to the sides; near and far are the two of them as one sees
 * them: Up = more of the same for one arm, Out = degrees forward, and elbow bends what is below it. pitch turns the whole ball of a body about its middle, nose up; bend lifts the chest.
 */
export const KEYS = [
  'x',
  'y',
  'pitch',
  'yaw',
  'roll',
  'sq',
  'bend',
  'nod',
  'look',
  'tilt',
  'jaw',
  'ear',
  'tail',
  'wag',
  'fr',
  'fl',
  'br',
  'bl',
  'wide',
  'wing',
  'shut',
  'nearUp',
  'farUp',
  'nearOut',
  'farOut',
  'elbow',
  'fist',
] as const;
export type Key = (typeof KEYS)[number];
export type Pose = Partial<Record<Key, number>>;
export type Full = Record<Key, number>;
export const rest = (): Full => Object.fromEntries(KEYS.map((k) => [k, k === 'sq' ? 1 : 0])) as Full;
export const put = (out: Full, p: Pose) => {
  for (const k of KEYS) out[k] = p[k] ?? (k === 'sq' ? 1 : 0);
  return out;
};
const ease = (u: number) => u * u * (3 - 2 * u);
/** `frames`: moments and poses; between them everything glides, numbers a pose does not name go back to rest. */
export type Frames = readonly (readonly [at: number, pose: Pose])[];
export function through(frames: Frames, t: number, out: Full): Full {
  let i = 0;
  while (i < frames.length - 1 && t >= frames[i + 1][0]) i++;
  const [t0, a] = frames[i],
    [t1, b] = frames[Math.min(frames.length - 1, i + 1)],
    u = t1 > t0 ? ease(Math.max(0, Math.min(1, (t - t0) / (t1 - t0)))) : 0;
  for (const k of KEYS) {
    const z = k === 'sq' ? 1 : 0,
      p = a[k] ?? z;
    out[k] = p + ((b[k] ?? z) - p) * u;
  }
  return out;
}
/** A blow in its own time: 0 = begins, 1 = lands, 2 = has done its work, 3 = is over. */
export const clock = (t: number, startup: number, active: number, recovery: number) =>
  t < startup ? t / startup : t < startup + active ? 1 + (t - startup) / active : 2 + Math.min(1, (t - startup - active) / recovery);
