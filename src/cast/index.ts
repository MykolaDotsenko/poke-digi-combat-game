import { BOSSES, CAST, VILLAINS, type CharId, type Kin } from '../sim/types';
import type { Beast } from './beast';

/** Every folder here is a beast: its index.ts exports it under the name of the folder. */
const files = import.meta.glob('./*/index.ts', { eager: true }) as Record<string, Record<string, Beast>>;
export const BEASTS = Object.fromEntries([...CAST, ...BOSSES, ...VILLAINS].map((c) => [c, files[`./${c}/index.ts`]?.[c]])) as Readonly<
  Record<CharId, Beast>
>;
export const kin = (c: CharId): Kin => BEASTS[c].def.kin;
/** One column of the big table: the same fact about every beast. */
export const each = <T>(of: (b: Beast) => T) =>
  Object.fromEntries(Object.entries(BEASTS).map(([id, b]) => [id, of(b)])) as Record<CharId, T>;
