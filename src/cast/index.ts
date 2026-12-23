import type { CharId, Kin } from '../sim/types';
import type { Beast } from './beast';
import { kordrak } from './kordrak';
import { tykhovii } from './tykhovii';
import { zivra } from './zivra';

export const BEASTS: Readonly<Record<CharId, Beast>> = { zivra, kordrak, tykhovii };
export const kin = (c: CharId): Kin => BEASTS[c].def.kin;
/** One column of the big table: the same fact about every beast. */
export const each = <T>(of: (b: Beast) => T) => Object.fromEntries(Object.entries(BEASTS).map(([id, b]) => [id, of(b)])) as Record<CharId, T>;

/** Tables of movements and sounds are kept by kin; a beast may add or replace single rows under its own name. */
export type ByKin<T> = Record<Kin, Record<string, T>> & Partial<Record<CharId, Record<string, T>>>;
export const row = <T>(table: ByKin<T>, c: CharId, key: string): T | undefined => table[c]?.[key] ?? table[kin(c)][key];
