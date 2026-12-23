import type { CharId } from '../sim/types';
import type { Place } from '../lands';

/** Portraits cut out of the game's own models (tools/faces.mjs): one strip per beast, four stages of growth in a row. */

const files = (all: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(all).map(([f, url]) => [f.replace(/^.*\/|\.webp$/g, ''), url as string]));
const FACES = files(import.meta.glob('../assets/faces/*.webp', { eager: true, query: '?url', import: 'default' })),
  PLACES = files(import.meta.glob('../assets/places/*.webp', { eager: true, query: '?url', import: 'default' }));

/** Whose colours a portrait wears: its own, those of the second of two twins, or the pale ones of an echo. */
export type Tint = '' | 'twin' | 'echo';
/** `stage`: 0 = the young one … 3 = divine. */
export const face = (c: CharId, stage = 1, tint: Tint = '') =>
  `<i class="face ${tint}" aria-hidden="true" style="background-image:url('${FACES[c]}');--s:${stage}"></i>`;
export const sight = (p: Place) => `background-image:url('${PLACES[p]}')`;
