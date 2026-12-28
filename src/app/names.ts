import type { Deed } from '../sim/giant';
import { LETTERS } from '../sim/wyrm';

/** Words about the serpent that need no page: what he has just done, and what is left of a name he has been at. */

/** In a word: praise on the left, a warning on the right. */
export const DEEDS: Partial<Record<Deed, readonly [by: 0 | 1, text: string]>> = {
  crash: [0, 'Зуби в камені! Бий!'],
  choke: [0, 'Вдавився!'],
  bound: [0, 'На ланцюгу!'],
  mute: [1, 'З’їв пісню'],
  song: [0, 'Пісня повернулась'],
  nibble: [1, 'Відкусив літеру'],
  letter: [0, 'Літера вдома'],
  nameless: [1, 'З’їв ім’я'],
  dusk: [1, 'Проковтнув світло'],
  dawn: [0, 'Світло повернулось'],
  shrug: [1, 'Нема за що вхопити'],
  flee: [1, 'Тікає в глибину'],
  held: [0, 'Хтось тримає хвіст!'],
};
/** The name on the player's bar with letters bitten out of it, from both ends towards the middle. */
export function gnawed(name: string, lost: number) {
  if (!lost) return name;
  const at = [...name].flatMap((c, i) => (/\p{L}/u.test(c) ? [i] : [])),
    n = lost >= LETTERS ? at.length : Math.min(at.length - 1, Math.ceil((at.length * lost) / LETTERS)),
    order = at.map((_, i) => at[i % 2 ? at.length - 1 - (i >> 1) : i >> 1]),
    gone = new Set(order.slice(0, n));
  return [...name].map((c, i) => (gone.has(i) ? '·' : c)).join('');
}
