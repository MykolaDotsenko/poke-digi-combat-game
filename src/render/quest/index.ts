import type { Level } from '../../quest/types';
import type { Country, Lent } from './country';
import { Crossing } from './crossing';
import { Crown } from './crown';
import { Meadows } from './meadows';
import { Roots } from './roots';
import { Strand } from './strand';
import { Woods } from './woods';

export type { Country } from './country';
/** Builds the country of a chapter. */
export const country = (level: Level, lent: Lent): Promise<Country> => {
  const make =
    level.place === 'forest'
      ? Woods
      : level.place === 'bridge'
        ? Crossing
        : level.place === 'nava'
          ? Roots
          : level.place === 'vyrii'
            ? Crown
            : level.place === 'lukomore'
              ? Strand
              : Meadows;
  return make.create(level, lent);
};
