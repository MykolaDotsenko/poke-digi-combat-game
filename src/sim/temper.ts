import { aspect } from '../cast/aspect';
import { crane } from '../kin/crane/temper';
import { desman } from '../kin/desman/temper';
import { god } from '../kin/god/temper';
import { drake } from '../kin/drake/temper';
import { lynx } from '../kin/lynx/temper';
import { wolf } from '../kin/wolf/temper';
import { squirrel } from '../kin/squirrel/temper';
import { bear } from '../kin/bear/temper';
import type { Ploy, Sight } from './ploys';

/** How often each ploy is chosen, against the others in the same table. One that is impossible right now does not count. */
export type Table = Partial<Record<Ploy, number>>;

/**
 * How a beast fights when the computer leads it. How well it does so (how soon it notices, how surely it guards) is a
 * matter of the level, see ai.ts; the temper is the same at every level, so an easy opponent is still recognised.
 * A beast follows its kin and may replace any part in its own cast/<name>/temper.ts.
 */
export interface Temper {
  /** for people: how it fights, and what to do about it */
  way: string;
  answer: string;
  /** up to this distance it dares a super strike, thousandths of a metre */
  super: number;
  /** per cent of the level's readiness to guard and to punish a miss; per cent of its pauses */
  guard: number;
  punish: number;
  pause: number;
  /** per cent of a beginner's blunders: the simpler the plan, the harder it is to spoil */
  slip: number;
  /** Instead of guarding, per cent: a hop back, a leap over the shot, going under the floor, a blow through the blow. */
  evade: { hop?: number; leap?: number; sink?: number; brave?: number };
  /** What the paws do between two decisions. */
  rest(s: Sight): number;
  /** Within reach; a few steps away; at the other end of the ring. */
  near(s: Sight): Table;
  mid(s: Sight): Table;
  far(s: Sight): Table;
  /** The opponent lies on the floor. */
  down(s: Sight): Table;
  /** Its own blow has ended in a guard. */
  stopped(s: Sight): Table;
}
export const temperOf = aspect<Temper>(
  { lynx, wolf, squirrel, bear, drake, crane, desman, god },
  import.meta.glob('../cast/*/temper.ts', { eager: true, import: 'default' }),
);
