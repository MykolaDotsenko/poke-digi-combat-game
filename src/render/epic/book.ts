import type { CharId } from '../../sim/types';
import type { Epic } from './kit';

/** The epic strikes by beast: every src/cast/<name>/epic.ts there is. */
const found = import.meta.glob<{ default: Epic }>('../../cast/*/epic.ts', { eager: true });
export const EPICS: Partial<Record<CharId, Epic>> = Object.fromEntries(
  Object.entries(found).map(([p, m]) => [p.split('/').at(-2), m.default]),
);
