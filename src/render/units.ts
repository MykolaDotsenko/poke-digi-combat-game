export const MM = 1 / 1000;
/** A place in metres. */
export type Point = { x: number; y: number; z: number };
/** 0 before `a`, 1 between `b` and `c`, 0 after `d`, smooth on the way. */
export const span = (t: number, [a, b, c, d]: readonly [number, number, number, number]) => {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a), (d - t) / (d - c)));
  return u * u * (3 - 2 * u);
};
