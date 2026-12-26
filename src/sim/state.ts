import type { Fighter, State } from './types';

/** Every change of state starts its own clock. */
export function set(f: Fighter, s: State) {
  f.state = s;
  // nobody sleeps through a change
  f.asleep = false;
  f.t = 0;
}
