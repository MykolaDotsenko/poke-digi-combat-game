import { crane } from '../kin/crane/motion';
import { desman } from '../kin/desman/motion';
import { god } from '../kin/god/motion';
import { drake } from '../kin/drake/motion';
import { wolf } from '../kin/wolf/motion';
import { squirrel } from '../kin/squirrel/motion';
import { bear } from '../kin/bear/motion';
import { lynx } from '../kin/lynx/motion';
import { aspect } from '../cast/aspect';
import type { Fighter, Move } from '../sim/types';
import type { ClipName, Shape } from './body';
import type { Poses } from './poses';
import type { School } from './craft';

export interface Cue {
  key: string;
  soft: number;
}
/** Everything a movement needs to know. It fills `out`; `stance` fills it with the living stance instead. */
export interface Play {
  f: Fighter;
  m: Move;
  p: Poses;
  stance: () => void;
  time: number;
  out: Shape;
}
/** A tick of a finale or a throw. */
export interface Scene {
  t: number;
  p: Poses;
  time: number;
  out: Shape;
}
export interface Walk {
  f: Fighter;
  p: Poses;
  stance: () => void;
  out: Shape;
  feet: Manner['feet'];
}
/** A captured clip used as a strike. `rate` speeds it up for quick animals, `travel` scales its steps. */
export interface Strike {
  clip: ClipName;
  from: number;
  to: number;
  rate?: number;
  jaw?: number;
  travel?: number;
}
export type Limb = 'armL' | 'armR' | 'legL' | 'legR' | 'body';

/** How somebody holds himself while he talks: hands and weapon stay below the face, a free hand helps the words. */
export interface Speaks {
  /** ticks of its gesture before the words get the whole body */ after?: number;
  /** what the hands do with the words; joints in degrees, forward and to the side */
  beat: readonly (readonly [joint: number, forward: number, side?: number])[];
  /** the same hands at rest between two words */
  hold?: readonly (readonly [joint: number, forward: number, side?: number])[];
  /** the head: down (+) or up, towards the one who watches, over to the shoulder */ head?: readonly [
    nod: number,
    turn: number,
    tilt: number,
  ];
  /** how much it nods with the words */ nod?: number;
  /** how far apart the feet are, in leg lengths */ feet?: readonly [front: number, back: number];
}
/**
 * How a beast moves. A kin fills in all of it; a single beast may replace any part, down to one pose or one strike,
 * in its own src/cast/<name>/motion.ts (`export default { … } satisfies Partial<Manner>`).
 */
export interface Manner {
  poses: Poses;
  stance(f: Fighter, p: Poses, time: number, out: Shape): void;
  /** Where the feet stand in the stance, in leg lengths (front, back), and how far the back heel is lifted, degrees. */
  feet: readonly [front: number, back: number, heel: number];
  dash(x: Walk): Cue;
  retreat(x: Walk): Cue;
  /** The attacker's part in the finale scene, in the holds of a throw. */
  act(x: Scene): Cue;
  grapple(x: Scene): void;
  /** Movements by the name of the move. What is not here plays its clip from `strikes`, or its two poses. */
  moves: Record<string, (x: Play) => Cue>;
  /** Asked for every move without an entry of its own. */
  other?(x: Play): Cue | undefined;
  strikes: Record<string, Strike>;
  /** The limb that lands each blow, on a body facing right. Moves that hit upwards or with the whole body only lunge. */
  limb: Record<string, Limb>;
  /** The school of its hands. */
  school?: Partial<School>;
  /** After a throw: the pose while letting go, and the share of the recovery after which the stance returns. */
  release: { pose(u: number, p: Poses, out: Shape): void; from: number };
  /** The run of an adventure, by the strides that lie behind it. Whoever has none goes there as in the ring. */
  run?(strides: number, out: Shape): Cue;
  /** Metres of ground under one stride. */
  reach?: number;
  /** The call of an adventure, by its ticks; whoever has none shows what he shows before a fight. */
  hail?(x: Omit<Play, 'm'>): Cue;
  /** A great tail that streams behind on the run and in the air instead of standing over the head. */
  banner?: boolean;
  /** Hangs on whatever there is to hang on. */
  sail?(p: Poses, time: number, out: Shape): Cue;
  /** Turns over in a forward jump. */
  somersault?: boolean;
  /** The held body turns face down on the way (thrown behind) instead of lying on the hands. */
  heldTurned?: boolean;
  /** How much of a light blow the body shows; 1 = all of it. */
  mass: number;
  /** Landing: ticks before and while the legs straighten, how deep they give, and when it is over. */
  settle: { after: number; over: number; dip: number; until: number };
  low: { sink: number; chest: number };
  crouch: { rate: number; sway: number; tail: number };
  guard: readonly [front: number, back: number, heel: number];
  /** Meeting the floor: length of the bounce, a second one, how limp the limbs are, breath, rocking (degrees), height. */
  fall: { time: number; again?: boolean; limp: number; breath: number; rock: number; hop: number };
  rise: {
    keys: readonly (readonly [tick: number, pose: string])[];
    feet: number;
    turn(t: number): number;
    flat: readonly [from: number, over: number];
    /** in a fight it springs up in one leap; when all is over it gets up like everybody else */ leap?: true;
  };
  taunt(x: Omit<Play, 'm'>): Cue;
  /** How it stands while it talks; whoever has nothing of its own helps the words with one hand. */
  speaks?: Speaks;
  win(x: Omit<Play, 'm'>): Cue;
}
export const mannerOf = aspect<Manner>(
  { lynx, wolf, squirrel, bear, drake, crane, desman, god },
  import.meta.glob('../cast/*/motion.ts', { eager: true, import: 'default' }),
);
