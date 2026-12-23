import type { World } from './types';

export const lerp = (a: number, b: number, n: number, d: number) => Math.trunc(a + ((b - a) * Math.max(0, Math.min(n, d))) / d);
/** A moment of the scene that the picture and the sound follow. */
export const cue = (w: World, id: string, x: number, y: number) => {
  w.events.push({ type: 'beat', by: w.sceneBy, id, x, y });
};
