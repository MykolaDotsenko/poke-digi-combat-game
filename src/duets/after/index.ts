import { CAST, type CharId, type Kin } from '../../sim/types';
import type { Act, Habit, Whim } from '../../render/habit';
import type { End, Endings, Part, Role } from '../score';
import { kin } from '../../cast';
import { mannerOf } from '../../render/manner';
import { EASE } from '../../render/poses';
import { gestures } from '../gestures';

/** How a match ends between two who will meet again: `<kin>.ts` for a grown loser, `<kin>-young.ts` when a cub is in it. A new kin is found by itself, and so is one of a kin who goes by his own name.
 * How the older ones take leave of a newcomer they have beaten stands in his `<name>-beaten.ts`: nobody has to touch theirs. */
const files = import.meta.glob<Record<string, unknown>>(['./*.ts', '!./index.ts'], { eager: true }),
  all = Object.values(files).reduce((a, f) => ({ ...a, ...f }), {}),
  endingsOf = (k: Kin | CharId): Endings | undefined =>
    all[k] ? ({ over: all[k], ...(all[`${k}Young`] as object) } as Endings) : undefined;

export interface Aftermath {
  name: string;
  time: number;
  up: number;
  gap: number;
  /** the winner and the other one */ roles: readonly [Role<Act>, Role<Act>];
}
const told = new Map<string, Aftermath>();
/** What these two have to settle: first the winner, then the one on the floor. */
export function afterOf(who: readonly [CharId, CharId], young: readonly [boolean, boolean]): Aftermath {
  const key = `${who} ${young}`,
    known = told.get(key);
  if (known) return known;
  const [won, lose] = who.map(kin),
    mine = endingsOf(who[0]) ?? endingsOf(won) ?? CAST.map(kin).map(endingsOf).find(Boolean)!,
    beaten = all[`${who[1]}Beaten`] as Endings['over'] | undefined,
    s = (
      young[0]
        ? young[1]
          ? mine.cub
          : mine.big
        : young[1]
          ? mine.small
          : (mine.over[who[1]] ?? beaten?.[who[0]] ?? beaten?.[won] ?? mine.over[lose] ?? Object.values(mine.over)[0])
    ) as End<Habit | Whim>,
    [a, b] = who.map((c) => gestures(mannerOf(c).poses.ease ?? EASE)),
    role = ({ way, ...act }: Part<Habit | Whim>): Role<Act> => ({ way, act: { name: s.name, time: s.time, ...act } }),
    lost = s.loser(b),
    made: Aftermath = {
      name: s.name,
      time: s.time,
      up: s.up,
      gap: s.gap,
      // nobody wakes up smiling
      roles: [role(s.winner(a)), role({ ...lost, mood: [[0, 'out'], [s.up + 4, 'weary'], ...lost.mood] })],
    };
  told.set(key, made);
  return made;
}
