import { each } from '../cast';
import { rulesOf } from './rules';
import type { Fighter, World } from './types';

/**
 * A finale that lands takes both fighters into a scene of its own. The clock and the controls wait;
 * every place and blow below is counted in ticks since the first touch, so the picture can follow the same score.
 */
export interface Blow {
  t: number;
  damage: number;
  heavy?: boolean;
  /** height of the blow on the victim, for the reaction */ at: number;
}
export interface Score {
  blows: readonly Blow[];
  end: number;
}
export const SCORE = each((b) => b.finale);
export const lerp = (a: number, b: number, n: number, d: number) => Math.trunc(a + ((b - a) * Math.max(0, Math.min(n, d))) / d);
/** A moment of the scene that the picture and the sound follow. */
export const cue = (w: World, id: string, x: number, y: number) => {
  w.events.push({ type: 'beat', by: w.sceneBy, id, x, y });
};

/** Moves both bodies to their marks for tick `t`. `dir` is the way the attacker faced at the first touch, `from` its distance then. */
export function place(w: World, a: Fighter, v: Fighter, t: number, dir: 1 | -1, from: number, floor: (f: Fighter) => void) {
  const { finale } = rulesOf(a.char);
  // The victim falls slowly enough for the scene to be read.
  if (v.y > 0) {
    v.vy -= finale.fall?.(t) ?? 6;
    v.y += v.vy;
    v.x += v.vx;
    if (v.y <= 0) {
      v.y = 0;
      v.vy = 0;
      v.vx = 0;
      floor(v);
    }
  } else {
    v.x += v.vx;
    v.vx = Math.trunc((v.vx * 8) / 10);
  }
  finale.place(w, a, v, t, dir, from);
}
