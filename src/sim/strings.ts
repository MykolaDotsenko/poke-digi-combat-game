import { each } from '../cast';

/**
 * Strings: rows of buttons that a fighter has learned by heart. They can be dialled ahead of the blows; every contact pulls the next one.
 * Keys: L light, H heavy, `d` in front = with down (only ever the first key).
 */
export interface Str {
  name: string;
  keys: readonly string[];
  moves: readonly string[];
}
export const STRINGS = each((b) => b.strings);

export interface Knot {
  move: string;
  /** index of the string that ends here, or -1 */ ends: number;
}
const tree = (all: readonly Str[]) => {
  const map: Record<string, Knot> = {};
  all.forEach((s, n) =>
    s.keys.forEach((_, i) => {
      const path = s.keys.slice(0, i + 1).join(' '),
        last = i === s.keys.length - 1;
      map[path] = { move: s.moves[i], ends: last ? n : (map[path]?.ends ?? -1) };
    }),
  );
  return map;
};
/** Every beginning of every string: the path of keys leads to the blow. */
export const KNOTS = each((b) => tree(b.strings));
export const depth = (path: string) => (path ? path.split(' ').length : 0);
