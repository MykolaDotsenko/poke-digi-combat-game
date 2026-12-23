import type { CharId, Kin } from '../sim/types';
import type { Beast } from './beast';
import { kordrak } from './kordrak/index';
import { tykhovii } from './tykhovii/index';
import { zivra } from './zivra/index';

export const BEASTS: Readonly<Record<CharId, Beast>> = { zivra, kordrak, tykhovii };
export const kin = (c: CharId): Kin => BEASTS[c].def.kin;
/** One column of the big table: the same fact about every beast. */
export const each = <T>(of: (b: Beast) => T) => Object.fromEntries(Object.entries(BEASTS).map(([id, b]) => [id, of(b)])) as Record<CharId, T>;
