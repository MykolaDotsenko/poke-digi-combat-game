import type { Act, Habit, Whim } from '../render/habit';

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
type Part<H extends Act> = Omit<H, 'name' | 'time'> & { way?: Way };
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
