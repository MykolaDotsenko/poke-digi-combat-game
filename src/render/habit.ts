import type { Shape } from './body';
import type { Pose } from './poses';
import type { Frames, Pose as Row } from './pup/pose';
import type { Mood } from './face/mood';
import type { Desk } from './desk';
import { span, type Point } from './units';
import { aspect } from '../cast/aspect';
import { lynx } from '../kin/lynx/habits';
import { wolf } from '../kin/wolf/habits';
import { squirrel } from '../kin/squirrel/habits';
import { bear } from '../kin/bear/habits';
import { drake } from '../kin/drake/habits';
import { crane } from '../kin/crane/habits';
import { desman } from '../kin/desman/habits';
import { god } from '../kin/god/habits';

/** What a beast does when nobody asks anything of it. Times are ticks from the beginning of the habit. */

/** Places on a body where light, dust and the paws of others arrive, in metres. */
export interface Spots {
  mouth: Point;
  hand: Point;
  core: Point;
}
/** One tick of a habit, for its light and dust: `d` is the way it faces, places are in metres. */
export interface Fuss extends Spots {
  t: number;
  x: number;
  d: 1 | -1;
  /** 1 for a grown beast, less for a cub */ size: number;
  /** the other one, when two of them play together */ mate?: Fuss;
}
export interface Act {
  /** As the button of the bestiary calls it. */
  name: string;
  time: number;
  /** From which tick it wears which face. */
  mood: readonly (readonly [at: number, mood: Mood])[];
  /** Names from the `sounds` of its voice. */
  sounds: readonly (readonly [at: number, what: string])[];
  show?(k: Desk, s: Fuss): void;
}
/** A paw that has to find a place: `x` ahead, `y` up, `z` to the camera, metres from the middle between the eyes, from the chest, on the floor before it, or from a place on the other one (`on`). */
export interface Touch {
  limb: 'armN' | 'armF';
  to: 'eyes' | 'chest' | 'floor' | 'mate';
  on?: keyof Spots;
  at(t: number): readonly [x: number, y: number, z: number];
  /** begins, holds, still holds, lets go */ when: readonly [number, number, number, number];
}
export interface Habit extends Act {
  keys: readonly (readonly [at: number, pose: Pose])[];
  /** Where the feet stand, far and near one, in leg lengths. */
  feet?: readonly [far: number, near: number];
  /** Small life on top of the poses. */
  move?(t: number, out: Shape): void;
  touch?: readonly Touch[];
  /** How firmly it looks straight ahead, at the other one: 0..1. */
  gaze?(t: number): number;
}
/** The same for the young, in the rows of pup/pose.ts. `move` is added to the frames. */
export interface Whim extends Act {
  frames: Frames;
  move?(t: number): Row;
}
export interface Habits {
  grown: readonly Habit[];
  cub: readonly Whim[];
}
export const habitsOf = aspect<Habits>(
  { lynx, wolf, squirrel, bear, drake, crane, desman, god },
  import.meta.glob('../cast/*/habits.ts', { eager: true, import: 'default' }),
);

const IN = 26,
  OUT = 30;
/** Decides when the next habit comes. `seat` keeps two beasts from fussing at the same moment. */
export class Leisure<H extends Act> {
  now: H | null = null;
  t = 0;
  private was = -1;
  private wait = 0;
  private side = 0;
  private turn: number;
  /** Plays its part of a scene for two and is not disturbed by walking. */
  led = false;
  /** Finishes what it does, but begins nothing new. */
  hush = false;
  constructor(
    private list: readonly H[],
    private seat: number,
  ) {
    this.turn = seat;
    this.rest();
  }
  lead(h: H) {
    this.now = h;
    this.t = 0;
    this.was = -1;
    this.led = true;
  }
  rest() {
    this.led = this.hush = false;
    this.now = null;
    this.wait = 80 + this.side * 210;
  }
  /** Which side of the arena this one stands on: the right one lets the left one begin. */
  sit(side: 0 | 1) {
    if (this.side === side) return;
    this.side = side;
    if (!this.now) this.rest();
  }
  /** The next one, or the one with this number, at once. */
  ask(n = this.turn++ % this.list.length): H {
    this.now = this.list[n];
    this.t = 0;
    this.was = -1;
    this.led = false;
    return this.now;
  }
  tick(ticks: number, free: boolean) {
    if (!free) {
      if (this.now) this.rest();
      return;
    }
    if (!this.now) {
      this.wait -= ticks;
      if (this.wait <= 0 && ticks && !this.hush) this.ask();
      return;
    }
    this.t += ticks;
    if (this.t < this.now.time) return;
    this.now = null;
    this.led = false;
    this.wait = 190 + ((this.turn * 97 + this.seat * 61) % 5) * 45;
  }
  /** How much of the body the habit has: it takes over and lets go softly. */
  get k() {
    return this.now ? span(this.t, [0, IN, this.now.time - OUT, this.now.time]) : 0;
  }
  get mood(): Mood | null {
    let m: Mood | null = null;
    for (const [at, mood] of this.now?.mood ?? []) if (this.t >= at) m = mood;
    return m;
  }
  /** Goes through the ticks nobody has asked about yet. */
  each(tick: (t: number, h: H) => void) {
    if (!this.now) return;
    for (let t = this.was + 1; t <= this.t; t++) tick(t, this.now);
    this.was = this.t;
  }
}
