import { PLACES, type Locale } from '../../lands';
import { saga } from '../saga';
import type { Land } from './kit';

/** How every arena is drawn: each file of this folder exports a Land under its own name. The code of all of them is small; their pictures are fetched on the first visit. */
const files = import.meta.glob('./*.ts', { eager: true }) as Record<string, Record<string, Land>>;
export const LANDS = { ...Object.fromEntries(PLACES.map((p) => [p, files[`./${p}.ts`]?.[p]])), saga } as Readonly<Record<Locale, Land>>;
