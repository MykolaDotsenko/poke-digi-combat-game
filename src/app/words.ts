import { CAST } from '../sim/types';
import { each } from '../cast';

/** Facts about the beasts in the form the screens need them. */

export const NAME = each((b) => b.name),
  COLOR = each((b) => b.color),
  TITLE = each((b) => b.title),
  WHOM = each((b) => b.whom);

export const EMBLEM = each((b) => `<svg viewBox="0 0 48 48" aria-hidden="true">${b.emblem}</svg>`);
export const KIND = ['Дитинча', 'Боєць', 'Нанотехнологічна', 'Божественна'];
/** With more beasts than this the lists of the menu turn into a grid that scrolls. */
export const crowd = CAST.length > 4;
