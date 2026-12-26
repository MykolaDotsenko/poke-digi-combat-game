import type { Level } from '../../quest/types';
import type { Country, Lent } from './country';
import { Meadows } from './meadows';
import { Woods } from './woods';

export type { Country } from './country';
/** Builds the country of a chapter. */
export const country = (level: Level, lent: Lent): Promise<Country> =>
  level.place === 'forest' ? Woods.create(level, lent) : Meadows.create(level, lent);
