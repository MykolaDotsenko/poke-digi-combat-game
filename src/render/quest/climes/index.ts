import type { Place } from '../../../lands';
import type { Climate } from '../climate';
import { riverAir } from './bridge';
import { forestAir } from './forest';
import { strandAir } from './lukomore';
import { navaAir } from './nava';
import { steppeAir } from './steppe';
import { vyriiAir } from './vyrii';

/** The countries one can walk through, and the air of each. */
export const CLIMES: Partial<Record<Place, Climate>> = {
  steppe: steppeAir,
  forest: forestAir,
  bridge: riverAir,
  nava: navaAir,
  vyrii: vyriiAir,
  lukomore: strandAir,
};
