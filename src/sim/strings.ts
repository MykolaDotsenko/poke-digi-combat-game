import { each } from '../cast';
import type { Fighter } from './types';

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
const YOUNG = each((b) => b.cub.strings);
type Who = Pick<Fighter, 'char' | 'form'>;
export const stringsOf = (f: Who) => (f.form < 0 ? YOUNG : STRINGS)[f.char];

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
const KNOTS = each((b) => tree(b.strings)),
  TINY = each((b) => tree(b.cub.strings));
export const knotsOf = (f: Who) => (f.form < 0 ? TINY : KNOTS)[f.char];
export const depth = (path: string) => (path ? path.split(' ').length : 0);
