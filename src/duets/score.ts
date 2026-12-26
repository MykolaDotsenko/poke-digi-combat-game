import type { Act, Habit, Whim } from '../render/habit';
import type { CharId, Kin } from '../sim/types';
import type { Gestures } from './gestures';

/** How a scene for two is written down. */

/** Where one of the two has come by which tick: metres from its own place towards the other. It walks from mark to mark. */
export type Way = readonly (readonly [at: number, metres: number])[];
export interface Role<H extends Act> {
  way?: Way;
  act: H;
}
export interface Duet<A extends Act = Habit, B extends Act = A> {
  name: string;
  time: number;
  a: Role<A>;
  b: Role<B>;
}
export type Part<H extends Act> = Omit<H, 'name' | 'time'> & { way?: Way };
/** Writes a scene down: both parts share its name and its clock. */
export const duet = <A extends Act = Habit, B extends Act = A>(
  name: string,
  time: number,
  a: Part<NoInfer<A>>,
  b: Part<NoInfer<B>>,
): Duet<A, B> => {
  const role = <H extends Act>({ way, ...act }: Part<H>) => ({ way, act: { name, time, ...act } as unknown as H });
  return { name, time, a: role<A>(a), b: role<B>(b) };
};
/** What a kin or a pair of kins has to play: two grown ones, two cubs. */
export interface Scenes {
  grown: Duet;
  cub: Duet<Whim>;
}
/** What the winner and the other one do when their match is over. Each part is told in the gestures of its own kin. */
export interface End<A extends Act = Habit, B extends Act = A> {
  name: string;
  time: number;
  /** from this tick the loser gets to its feet; it stands 36 ticks later */ up: number;
  /** so far from the other one the winner stops, m */ gap: number;
  winner(g: Gestures): Part<A>;
  loser(g: Gestures): Part<B>;
}
/** All endings of one kin that has won. */
export interface Endings {
  /** two grown ones, by the kin or the name of the one that has lost */ over: Partial<Record<Kin | CharId, End>>;
  /** both are cubs */ cub: End<Whim>;
  /** it has beaten a cub */ small: End<Habit, Whim>;
  /** it is a cub itself, and has beaten a grown one */ big: End<Whim, Habit>;
}
