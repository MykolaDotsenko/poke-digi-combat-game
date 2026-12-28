import type { CharId, Kin } from '../sim/types';
import { kin } from './index';

const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype;
/** `own` laid over `base`: single rows of a table can be replaced without repeating the rest. */
export function layer<T extends object>(base: T, own?: object): T {
  if (!own) return base;
  const out = { ...base } as Record<string, unknown>;
  for (const [k, v] of Object.entries(own)) out[k] = plain(v) && plain(out[k]) ? { ...out[k], ...v } : v;
  return out as T;
}
/** Giants are no fighters, so only what shows them, sounds them or lights them knows their kin. */
type Giant = 'mole' | 'wyrm';
type Kins<T> = Record<Exclude<Kin, Giant>, T> & Partial<Record<Giant, T>>;
/**
 * One side of a beast (its rules, movement, show, voice, look): what its kin does, with the beast's own file on top.
 * `files` are the modules found in src/cast/<name>/, so a new file is picked up by itself.
 */
export function aspect<T extends object>(kins: Kins<T>, files: Record<string, unknown>): (c: CharId) => T {
  const own = new Map(Object.entries(files).map(([path, v]) => [path.split('/').at(-2)!, v as object])),
    made = new Map<CharId, T>();
  return (c) => {
    let t = made.get(c);
    if (!t) made.set(c, (t = layer(kins[kin(c)]!, own.get(c))));
    return t;
  };
}
