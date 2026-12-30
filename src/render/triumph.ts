import type { World } from '../sim/types';
import { clamp, ease } from './body';

/** The match is over and the winner has the word: who that is and how far he has got. The rules know nothing of it. */
export class Triumph {
  private world: World | null = null;
  private time = 1;
  private t = 0;
  /** From now on for so many ticks. */
  begin(w: World, ticks: number) {
    this.world = w;
    this.time = ticks;
    this.t = 0;
  }
  over() {
    this.world = null;
  }
  tick(w: World, ticks: number) {
    if (this.world && (w !== this.world || w.phase !== 'end')) this.over();
    this.t += ticks;
  }
  /** Ticks since it began, -1 = nobody has the word. */
  get at() {
    return this.world ? this.t : -1;
  }
  /** Who speaks, and how much of his time has gone, 0..1. */
  get now(): { who: 0 | 1; k: number } | null {
    return this.world && { who: this.world.winner as 0 | 1, k: clamp(this.t / this.time) };
  }
}

/** Where the camera stands: from the whole winner to his face, then slowly round him. `size` = 0.6 for the young, who are all head, 1.2 for the divine. */
export function closeup(k: number, facing: 1 | -1, x: number, mouth: { x: number; y: number }, size: number, tall: boolean) {
  // the young talk with their paws: those must be seen too
  const young = size < 1,
    near = ease(clamp(k / 0.34)),
    whole = 1.25 * size;
  return {
    x: x + facing * 0.2 + (mouth.x + facing * 0.1 - x - facing * 0.2) * near,
    y: whole + (mouth.y - (young ? 0.2 : 0.24 * size) - whole) * near,
    z: (5.2 - (young ? 1.1 : 2) * near - 0.25 * k) * Math.max(1, 0.4 + 0.6 * size) * (tall ? 1.75 : 1),
    turn: facing * (0.02 + 0.2 * near + 0.24 * k),
    up: -0.1 - 0.22 * near,
    rate: 3.4,
  };
}
