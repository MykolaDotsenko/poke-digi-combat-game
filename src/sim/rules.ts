import { aspect } from '../cast/aspect';
import { crane } from '../kin/crane/rules';
import { desman } from '../kin/desman/rules';
import { god } from '../kin/god/rules';
import { drake } from '../kin/drake/rules';
import { lynx } from '../kin/lynx/rules';
import { wolf } from '../kin/wolf/rules';
import { squirrel } from '../kin/squirrel/rules';
import { bear } from '../kin/bear/rules';
import type { Blow } from './finale';
import type { Fighter, World } from './types';

/**
 * Where the rules of a match differ between beasts. Ordinary blows are plain data in src/cast; this is for the scenes
 * in which one beast leads both bodies. A beast follows its kin and may replace any part in its own cast/<name>/rules.ts.
 */
export interface Rules {
  finale: {
    /** The first touch: how the victim is caught. */
    open(v: Fighter): void;
    /** Moves both bodies to their marks for tick `t`, see sim/finale.ts. */
    place(w: World, a: Fighter, v: Fighter, t: number, dir: 1 | -1, from: number): void;
    /** What a blow that is not the last one does to the body. */
    blow(v: Fighter, b: Blow, dir: 1 | -1): void;
    /** How fast a thrown-up victim comes down at tick `t`. */
    fall?(t: number): number;
    /** Ticks for which a light blow stops the world. */
    stop: number;
    /** The last blow: to which side of the attacker, how far and how high. */
    away: readonly [side: 1 | -1, vx: number, vy: number];
  };
  grab: {
    /** lets go ahead (1) or behind (-1) */ side: 1 | -1;
    /** moments the picture and the sound follow */ cues: readonly { id: string; at: readonly number[]; y: 'floor' | 'own' | 'victim' }[];
  };
}
export const rulesOf = aspect<Rules>(
  { lynx, wolf, squirrel, bear, drake, crane, desman, god },
  import.meta.glob('../cast/*/rules.ts', { eager: true, import: 'default' }),
);
