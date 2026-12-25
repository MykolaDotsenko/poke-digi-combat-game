export const MM = 1 / 1000;
/** A place in metres. */
export type Point = { x: number; y: number; z: number };
/** 0 before `a`, 1 between `b` and `c`, 0 after `d`, smooth on the way. */
export const span = (t: number, [a, b, c, d]: readonly [number, number, number, number]) => {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a), (d - t) / (d - c)));
  return u * u * (3 - 2 * u);
};
const ease = (u: number) => u * u * (3 - 2 * u);
/** Metres walked by tick `t`. */
export function gone(way: readonly (readonly [at: number, metres: number])[] | undefined, t: number) {
  if (!way) return 0;
  let i = 0;
  while (i < way.length - 1 && t >= way[i + 1][0]) i++;
  const [t0, a] = way[i],
    [t1, b] = way[Math.min(way.length - 1, i + 1)];
  return t1 > t0 && t > t0 ? a + (b - a) * ease(Math.min(1, (t - t0) / (t1 - t0))) : a;
}
