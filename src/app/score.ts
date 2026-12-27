import { live } from './desk';
import { cfg } from './settings';

/** How many matches the two have won against each other, for as long as the same two meet. */

let pair = '',
  won: [number, number] = [0, 0];
const now = () => `${cfg.mode} ${cfg.me} ${cfg.foe}`;
export function between(): readonly [number, number] {
  if (pair !== now()) {
    pair = now();
    won = [0, 0];
  }
  return won;
}
export function count(winner: 0 | 1) {
  between();
  won[winner]++;
  live.row[winner]++;
  live.row[1 - winner] = 0;
}
