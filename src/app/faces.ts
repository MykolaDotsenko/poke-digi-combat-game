import type { CharId } from '../sim/types';
import type { Place } from '../lands';

/** Portraits cut out of the game's own models (tools/faces.mjs): one strip per beast, four stages of growth in a row. */

const files = (all: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(all).map(([f, url]) => [f.replace(/^.*\/|\.webp$/g, ''), url as string]));
const FACES = files(import.meta.glob('../assets/faces/*.webp', { eager: true, query: '?url', import: 'default' })),
  FEELS = files(import.meta.glob('../assets/moods/*.webp', { eager: true, query: '?url', import: 'default' })),
  PLACES = files(import.meta.glob('../assets/places/*.webp', { eager: true, query: '?url', import: 'default' }));

/** Whose colours a portrait wears: its own, those of the second of two twins, or the pale ones of an echo. */
export type Tint = '' | 'twin' | 'echo';
/** `stage`: 0 = the young one … 3 = divine. */
export const face = (c: CharId, stage = 1, tint: Tint = '') =>
  `<i class="face ${tint}" aria-hidden="true" style="background-image:url('${FACES[c]}');--s:${stage}"></i>`;
/** Rows of the second sheet: heads of the same four stages in the heat of a fight, for the frame beside the bar of health. */
export const HEAT = ['calm', 'rage', 'pain', 'weary', 'glad'] as const;
export type Heat = (typeof HEAT)[number];
const ready = new Set<CharId>();
/** Fetches the sheet; until it is here the portrait stays calm. */
const asked = new Set<CharId>();
export function kindle(c: CharId) {
  if (!asked.has(c)) {
    asked.add(c);
    const i = new Image();
    i.onload = () => ready.add(c);
    i.onerror = () => setTimeout(() => asked.delete(c), 4000);
    i.src = FEELS[c];
  }
  return ready.has(c);
}
export const heated = (c: CharId, stage: number, heat: Heat, tint: Tint = '') =>
  ready.has(c)
    ? `<i class="face heat ${heat} ${tint}" aria-hidden="true" style="background-image:url('${FEELS[c]}');--s:${stage};--m:${HEAT.indexOf(heat)}"></i>`
    : face(c, stage, tint);
export const sight = (p: Place) => `background-image:url('${PLACES[p]}')`;
