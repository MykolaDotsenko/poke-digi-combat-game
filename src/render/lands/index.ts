import type { Place } from '../../lands';
import type { Land } from './kit';
import { forge } from './forge';
import { meadow } from './meadow';
import { mere } from './mere';
import { rift } from './rift';
import { temple } from './temple';

/** How every arena is drawn. The code of all of them is small; their pictures are fetched on the first visit. */
export const LANDS: Readonly<Record<Place, Land>> = { temple, meadow, forge, mere, rift };
