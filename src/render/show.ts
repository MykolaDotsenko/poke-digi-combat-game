import type { Desk } from './desk';
import type { CharId, Fighter, GameEvent, Move, World } from '../sim/types';
import type { Actor } from './brute';
import type * as THREE from 'three/webgpu';
import { aspect } from '../cast/aspect';
import { CHARS } from '../sim/chars';
import { younger } from './pup/show';
import { lynx } from '../kin/lynx/show';
import { wolf } from '../kin/wolf/show';
import { squirrel } from '../kin/squirrel/show';
import { bear } from '../kin/bear/show';
import { desman } from '../kin/desman/show';
import { god } from '../kin/god/show';
import { drake } from '../kin/drake/show';
import { crane } from '../kin/crane/show';
import { mole } from '../kin/mole/show';
import { wyrm } from '../kin/wyrm/show';

/** One tick of a move. `n` counts from the first active tick, `st` is 0 startup, 1 active, 2 recovery; places are in metres. */
export interface Act {
  k: Desk;
  w: World;
  f: Fighter;
  m: Move;
  st: 0 | 1 | 2;
  n: number;
  x: number;
  y: number;
  d: 1 | -1;
  rig: Actor;
  /** end of the striking limb or tail */ tip: THREE.Vector3;
  /** place this fighter may remember between ticks */ memo: { x: number };
}
export type Still = Omit<Act, 'm' | 'st' | 'n'>;
/** One tick of a finale: `t` of its score, the attacker at `ax`, `ay`, the victim at `vx`. */
export interface Scene {
  k: Desk;
  t: number;
  a: Fighter;
  v: Fighter;
  ax: number;
  ay: number;
  vx: number;
  rig: Actor;
}
/** Where the camera wants to be. `turn` walks around the fighters, `up` lifts it, `rate` is how fast it gets there. */
export interface Shot {
  x: number;
  y: number;
  z: number;
  turn: number;
  up: number;
  rate: number;
}
export type Beat = Extract<GameEvent, { type: 'beat' }>;

/**
 * Everything one sees of a beast besides its body: light, dust and ice of its moves, the pictures of its finale and the camera
 * that films it. A kin fills in all of it; a single beast may replace any move or cue in its own src/cast/<name>/show.ts.
 */
export interface Show {
  /** Effects of a move, every tick it lasts. */
  moves: Record<string, (x: Act) => void>;
  /** Around the body all the time, and while the world holds its breath before a super strike (`k` 0..1). */
  always?(x: Still): void;
  hush(x: Act, k: number): void;
  /** A blow of the super strike has landed. */
  chain?(k: Desk, e: Extract<GameEvent, { type: 'hit' }>, f: Fighter): void;
  /** How large its aura and arcs are. */
  size: number;
  /** Weight: dust of a jump, a landing, a fall. */
  jump: number;
  land(k: Desk, x: number): void;
  fall(k: Desk, x: number): void;
  /** Cues of its finale and throw by name; 'slam' and 'crash' end them. */
  cues: Record<string, (k: Desk, x: number, y: number, w: World, e: Beat) => void>;
  finale(s: Scene): void;
  /** The camera of the finale (`far` keeps both in a tall frame), and of the pause before it. */
  film(s: Omit<Scene, 'k' | 'rig'> & { d: 1 | -1; far: number }): Shot;
  pause: {
    /** ahead of the body, height, distance */ attack: readonly [number, number, number];
    form: readonly [number, number, number];
    /** what a leap adds to the height */ air: number;
    /** height and distance for the super strike from the ground */ super?: readonly [number, number];
  };
  /** The ascension: colour of the light, the four signs around the beast, and the return to the floor. */
  rite: { light: string; sign(k: Desk, x: number, t: number): void; down(k: Desk, x: number): void };
}
/** A cub makes a smaller show, and its own: see pup/show.ts. */
const tiny = new Map<CharId, Show>();
export const showFor = (f: Pick<Fighter, 'char' | 'form'>): Show => {
  const big = showOf(f.char);
  if (f.form >= 0) return big;
  let s = tiny.get(f.char);
  if (!s) tiny.set(f.char, (s = younger(big, CHARS[f.char].element)));
  return s;
};
export const showOf = aspect<Show>(
  { lynx, wolf, squirrel, bear, drake, crane, desman, god, mole, wyrm },
  import.meta.glob('../cast/*/show.ts', { eager: true, import: 'default' }),
);
