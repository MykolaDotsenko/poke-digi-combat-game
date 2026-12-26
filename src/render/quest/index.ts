import type { Level } from '../../quest/types';
import type { Country, Lent } from './country';
import { Crossing } from './crossing';
import { Meadows } from './meadows';
import { Woods } from './woods';

export type { Country } from './country';
/** Builds the country of a chapter. */
export const country = (level: Level, lent: Lent): Promise<Country> => {
  const make = level.place === 'forest' ? Woods : level.place === 'bridge' ? Crossing : Meadows;
  return make.create(level, lent);
};
