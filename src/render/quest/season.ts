import type { Place } from '../../lands';
import { LANDS } from '../lands';
import { CLIMES } from './climes';

/** The air of an arena that is also a country of the adventure: as it rests, or the weather of one place of the level. */
export function season(place: Place, at: number | null) {
  const c = CLIMES[place];
  if (!c) return;
  c.rest(at);
  Object.assign(LANDS[place].air, c.air(c.at(c.origin.value)));
}
