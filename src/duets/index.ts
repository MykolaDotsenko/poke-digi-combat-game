import type { CharId } from '../sim/types';
import type { Act, Habit, Whim } from '../render/habit';
import type { Duet, Role, Scenes } from './score';
import { kin } from '../cast';
import { anybody } from './anybody';
import { elders } from './elders';

/** Every pair of kins has a file of its own, named after both in the order of the alphabet: crane-lynx.ts. A new one is found by itself. */
const PAIRS = Object.fromEntries(
  Object.entries(import.meta.glob<Partial<Scenes>>('./*-*.ts', { eager: true, import: 'default' })).map(([path, s]) => [
    path.slice(2, -3),
    s,
  ]),
);
export interface Played {
  name: string;
  time: number;
  /** left and right */ roles: readonly [Role<Act>, Role<Act>];
}
/** What these two play together, and who of them has which part. */
export function duetOf(who: readonly [CharId, CharId], young: readonly [boolean, boolean]): Played {
  const kins = who.map(kin);
  let d: Duet | Duet<Whim> | Duet<Habit, Whim>, turned: boolean;
  if (young[0] !== young[1]) {
    turned = young[0]; // the elder has the first part
    d = elders[kins[turned ? 1 : 0]] ?? anybody.elder;
  } else {
    turned = kins[0] > kins[1];
    const own = PAIRS[(turned ? [...kins].reverse() : kins).join('-')];
    d = young[0] ? (own?.cub ?? anybody.cub) : (own?.grown ?? anybody.grown);
  }
  return { name: d.name, time: d.time, roles: (turned ? [d.b, d.a] : [d.a, d.b]) as [Role<Act>, Role<Act>] };
}
