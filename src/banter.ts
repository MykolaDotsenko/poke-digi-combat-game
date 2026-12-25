import { BEASTS } from './cast';
import type { Standing } from './cast/banter';
import type { CharId } from './sim/types';

/** Who says what before a fight and after it. Knows nothing about the page. */

/** One side, as it is spoken about. */
export interface Voice {
  c: CharId;
  /** stage of growth, 0 = young */ stage: number;
}
/** The words of an entrance, in the order they are spoken. */
export interface Script {
  first: 0 | 1;
  lines: [string, string];
}
type Dice = () => number;

/** Nobody repeats himself until everything has been said. */
const said = new Map<string, number[]>();
export function draw<T>(key: string, all: readonly T[], dice: Dice = Math.random): T {
  let left = said.get(key);
  if (!left?.length) {
    const last = left ? said.get(`${key} last`)?.[0] : undefined;
    left = all.map((_, i) => i).filter((i) => all.length < 2 || i !== last);
  }
  const [i] = left.splice(Math.floor(dice() * left.length), 1);
  said.set(key, left);
  said.set(`${key} last`, [i]);
  return all[i];
}

/** Before a fight; `fell` = who lost the one before, when it is a second try. Nothing = they do not know each other yet. */
export function hail(a: Voice, b: Voice, fell?: 0 | 1, dice: Dice = Math.random): Script | undefined {
  const two = [a, b] as const,
    say = (i: 0 | 1) => BEASTS[two[i].c].banter;
  if (fell !== undefined) {
    const up = (1 - fell) as 0 | 1,
      l = say(fell).again,
      w = say(up).again;
    return {
      first: fell,
      lines: [
        two[fell].stage ? draw(`${two[fell].c} lost`, l.lost, dice) : l.youngLost,
        two[up].stage ? draw(`${two[up].c} won`, w.won, dice) : w.youngWon,
      ],
    };
  }
  let first: 0 | 1 = dice() < 0.5 ? 0 : 1;
  if (!a.stage !== !b.stage) {
    const old = a.stage ? 0 : 1;
    if (a.c === b.c) return { first: old, lines: [...say(old).past] };
    const y = say((1 - old) as 0 | 1).big,
      o = say(old).small;
    return first === old ? { first, lines: [o[0], y[1]] } : { first, lines: [y[0], o[1]] };
  }
  const table = a.stage ? 'meet' : 'play',
    pick = (i: 0 | 1) => say(i)[table][two[1 - i].c];
  // Only one of the two may have words for the other: a newcomer knows the old ones, not the other way round.
  if (!pick(first)) first = (1 - first) as 0 | 1;
  const all = pick(first);
  return all && { first, lines: [...draw(`${two[first].c} ${two[1 - first].c} ${table}`, all, dice)] };
}

/** After a fight: `left` = what is left of the winner's health, 0..1, `clean` = nobody touched it. */
export function crow(me: Voice, foe: Voice, left: number, clean: boolean, dice: Dice = Math.random): string {
  const w = BEASTS[me.c].banter.win;
  if (!me.stage) return draw(`${me.c} young`, w.young, dice);
  if (clean) return w.clean;
  if (left < 0.12) return w.close;
  if (!foe.stage) return w.small;
  const own = w.over[foe.c];
  return own ? draw(`${me.c} over ${foe.c}`, own, dice) : w.any;
}
/** Between two rounds: `won` = rounds of the speaker and of the other one. */
export function mutter(me: Voice, won: readonly [number, number], dice: Dice = Math.random): string {
  const how = standing(...won),
    b = BEASTS[me.c].banter;
  return draw(`${me.c} ${how}${me.stage ? '' : ' young'}`, (me.stage ? b.between : b.young)[how], dice);
}
export const standing = (mine: number, theirs: number): Standing => (mine < theirs ? 'behind' : mine > theirs ? 'ahead' : 'even');
/** Ticks one needs to read a line without hurry. */
export const spell = (text: string) => Math.max(84, Math.round(46 + text.length * 2.7));
/** Ticks the mouth moves for it. */
export const breath = (text: string) => Math.round(14 + text.length * 1.7);
