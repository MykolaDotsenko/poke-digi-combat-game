import type { Fx } from './fx';

/** What a show can do to the picture besides drawing: shake it, push in, throw light on the fighters, startle the cubs. */
export interface Desk {
  readonly fx: Fx;
  shake: number;
  punch: number;
  bolt: number;
  /** 1 = the sky behind the fighters is as dark as a wood at night; it clears by itself. */
  night: number;
  hop(v?: number): void;
}
/** Raises one of the forces of the desk to at least `v`. */
export const least = (k: Desk, what: 'shake' | 'punch' | 'bolt' | 'night', v: number) => {
  k[what] = Math.max(k[what], v);
};
