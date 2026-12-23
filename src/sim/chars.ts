import { each } from '../cast';

/** Bodies and moves of all beasts. The numbers live in src/cast, one file per beast. */
export const CHARS = each((b) => b.def);
export const CUBS = each((b) => b.cub.def);
