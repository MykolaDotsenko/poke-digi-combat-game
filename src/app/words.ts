import { BEASTS } from '../cast';
import type { CharId } from '../sim/types';
import { DEX } from '../story';
import { each } from '../cast';

/** Facts about the beasts in the form the screens need them. */

export const NAME = each((b) => b.name),
  COLOR = each((b) => b.color),
  TITLE = each((b) => b.title),
  WHOM = each((b) => b.whom);

/** What a beast is called at this stage of growth. */
export const stageName = (c: CharId, stage = 1) => DEX[c].stages[stage].name;
export const titleOf = (c: CharId, stage = 1) => (stage ? TITLE[c] : BEASTS[c].cub.title);
export const EMBLEM = each((b) => `<svg viewBox="0 0 48 48" aria-hidden="true">${b.emblem}</svg>`);
export const KIND = ['Дитинча', 'Боєць', 'Нанотехнологічна', 'Божественна'];
/** Those of the party who are spoken of as she. */
export const SHE: ReadonlySet<CharId> = new Set<CharId>(['mys', 'zivra', 'vykhluna', 'mokosha']);
