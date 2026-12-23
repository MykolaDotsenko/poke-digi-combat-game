import type { CharId } from './types';

/**
 * Strings: rows of buttons that a fighter has learned by heart. They can be dialled ahead of the blows; every contact pulls the next one.
 * Keys: L light, H heavy, `d` in front = with down (only ever the first key).
 */
export interface Str { name: string; keys: readonly string[]; moves: readonly string[] }
export const STRINGS: Readonly<Record<CharId, readonly Str[]>> = {
  zivra: [
    { name: 'Розряд', keys: ['H', 'H', 'H'], moves: ['heavy', 'knee', 'fang'] },
    { name: 'До хмар', keys: ['L', 'H', 'H'], moves: ['light', 'knee', 'lift'] },
    { name: 'Злива', keys: ['L', 'L', 'H', 'H'], moves: ['light', 'light2', 'knee', 'hook'] },
    { name: 'Обман', keys: ['H', 'L', 'H'], moves: ['heavy', 'flick', 'crown'] },
    { name: 'Тінь трави', keys: ['dL', 'L', 'H'], moves: ['low', 'flick', 'hook'] },
  ],
  kordrak: [
    { name: 'Горно', keys: ['H', 'H', 'H'], moves: ['heavy', 'butt', 'blast'] },
    { name: 'Виверження', keys: ['L', 'H', 'H'], moves: ['light', 'elbow', 'lift'] },
    { name: 'Молоти', keys: ['L', 'L', 'H', 'H'], moves: ['light', 'light2', 'elbow', 'butt'] },
    { name: 'Обвал', keys: ['H', 'L', 'H'], moves: ['heavy', 'stamp', 'crown'] },
    { name: 'Корінь гори', keys: ['dL', 'L', 'H'], moves: ['low', 'stamp', 'tail'] },
  ],
  tykhovii: [
    { name: 'Перший лід', keys: ['H', 'H', 'H'], moves: ['heavy', 'wing', 'pierce'] },
    { name: 'Злет', keys: ['L', 'H', 'H'], moves: ['light', 'step', 'lift'] },
    { name: 'Метелиця', keys: ['L', 'L', 'H', 'H'], moves: ['light', 'light2', 'step', 'whirl'] },
    { name: 'Тонка крига', keys: ['H', 'L', 'H'], moves: ['heavy', 'scrape', 'crown'] },
    { name: 'Коло на воді', keys: ['dL', 'L', 'H'], moves: ['low', 'scrape', 'whirl'] },
  ],
};

export interface Knot { move: string; /** index of the string that ends here, or -1 */ ends: number }
const tree = (all: readonly Str[]) => {
  const map: Record<string, Knot> = {};
  all.forEach((s, n) => s.keys.forEach((_, i) => {
    const path = s.keys.slice(0, i + 1).join(' '), last = i === s.keys.length - 1;
    map[path] = { move: s.moves[i], ends: last ? n : map[path]?.ends ?? -1 };
  }));
  return map;
};
/** Every beginning of every string: the path of keys leads to the blow. */
export const KNOTS: Readonly<Record<CharId, Record<string, Knot>>> = { zivra: tree(STRINGS.zivra), kordrak: tree(STRINGS.kordrak), tykhovii: tree(STRINGS.tykhovii) };
export const depth = (path: string) => (path ? path.split(' ').length : 0);
