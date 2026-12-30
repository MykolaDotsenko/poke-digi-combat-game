import { aspect } from '../cast/aspect';
import { crane } from '../kin/crane/look';
import { desman } from '../kin/desman/look';
import { drake } from '../kin/drake/look';
import { god } from '../kin/god/look';
import { lynx } from '../kin/lynx/look';
import { mole } from '../kin/mole/look';
import { wyrm } from '../kin/wyrm/look';
import { wolf } from '../kin/wolf/look';
import { squirrel } from '../kin/squirrel/look';
import { bear } from '../kin/bear/look';
import type { Loose } from './rig/strand';
import type { Smith } from './smith';
import type { Features } from './face/muscles';
import type { Temper } from './face/mood';
import type { Fighter } from '../sim/types';
import type { Guise } from './avatar';

export type RGB = readonly [number, number, number];
/** One row of feathers or blades: how many, how long each (0..1 along the arm), how wide, and the gap at the root. */
export interface Vanes {
  n: number;
  len(i: number): number;
  w: number;
  gap?: number;
}

export interface Pelt {
  mark: 'wagon' | 'rings' | 'comb';
  head: number;
  /** dark and light of the metal */ blade: readonly [RGB, RGB];
  /** below, above, and two colours of the road across it */ sky: readonly [RGB, RGB, RGB, RGB];
  /** what was white, the points of light, the edge */ pale: RGB;
  star: RGB;
  rim: RGB;
}

/**
 * How a beast is built and what it is made of. A kin fills in all of it; a single beast may replace any part
 * in its own src/cast/<name>/look.ts, so two beasts of one kin need not share a colour, a crown or a way of standing.
 */
export interface Look {
  /** Factors that give the arms and legs of the sculpt a fighter's reach. */
  limbs: { arm: number; leg: number; /** and of the whole body */ all?: number };
  /**
   * What makes the sculpt a drawn character: a larger head and paws, and larger eyes. `eyes` holds, for the living body and
   * for the nanotech one, where the right eye is (metres, after the limbs were stretched); the left one mirrors it.
   */
  toon: { head: number; hand: number; foot: number; eyes?: { by: readonly [number, number]; at: readonly [RGB, RGB] } };
  /** What moves in its face: as a cub, on the living body, and on the nanotech one; and how it wears its feelings. */
  face: { cub: Features; body: Features; nano: Features; temper?: Temper };
  /** Contour width in metres, and how far the hue turns for a twin of the same beast. */
  ink: number;
  twin: number;
  body: {
    /** breaths per second × 2π; metres walked → turns of the stride */
    breath: number;
    stride: number;
    /** a flight longer than this turns the body over once more; how far a landing bends the spine */
    tumble: number;
    land: number;
    /** arms held away from the trunk; how far the elbows open in captured clips */
    elbows: number;
    reach: number;
    /** Degrees a human jaw cannot pass: it slows down before them, and shut it stays shut. */
    jaw?: number;
    /** thickness of the hide a hand meets; how far the light of a blow reaches past the hand; hips above the floor when lying */
    hide: number;
    claws: number;
    lying: number;
    /** height of the ascension; ember rises less, he is heavy */
    float: number;
    /** What a ground sweep is made with: a leg that passes through, the tail, or a leg that stays. */
    sweep: 'leg' | 'tail' | 'still';
    /** A long neck that is drawn back and shot out, and feathers that open and trail. Needs the bones neck1, neck2, vane*, fan*. */
    plumed?: boolean;
    /** What follows by its own weight. A tail that strikes is held by the pose for that moment. */
    loose: readonly Loose[];
    /** How much further than the hand a tool strikes, metres, by move; and what is held in both hands but shown only in the nearer one. */
    tool?: {
      bones: string;
      reach: Partial<Record<string, number>>;
      /** A long one never goes through the floor: metres from the hand to its foot and to its head. */ ends?: readonly [number, number];
      /** What the farther hand carries: a shield, which looks ahead whatever the wrist does. */ off?: string;
      /** It has been thrown, or given away. */ gone?(f: Fighter, scene: number): boolean;
      /** It is round and looks nowhere. */ round?: boolean;
      /** A thread runs from one hand to the other. */ yarn?: boolean;
      /** Lets go of it, and holds it by a thread: metres ahead of the hand. */ fly?(f: Fighter, scene: number): number;
    };
    /** Loose cloth hangs as a cape. */
    cape?: boolean;
    /** Between the shoulder blades, and the ears or crest from which ribbons of light trail (metres from chest and head). */
    wings: readonly [x: number, y: number];
    crest: readonly [x: number, y: number, z: number];
    /** Which limb holds what during a throw: N/F = nearer/farther side; `hide` adds the thickness of the victim's hide. */
    clasp: readonly { limb: string; to: string; when: readonly [number, number, number, number]; gap?: number }[];
  };
  /** What grows on the painted sculpt. Feathered bodies are real blades and need no choice; `velvet` bodies carry their colour in every point. */
  coat: 'fur' | 'scale' | 'velvet' | 'mane' | 'robe' | 'clay';
  /** How thick its shadow is in the light of a flash; 1 without it. */
  stout?: number;
  /** For `mane`: the sign on the arm, where the head begins (metres), the metal of its blades, and what the coat turns into at the divine stage. */
  pelt?: Pelt;
  /** Body of an echo from the Rift: its darks, its lights, and the light at its edge. */
  echo: { dark: RGB; pale: RGB; glow: RGB; rim: number };
  gold: { deep: RGB; bright: RGB; engraving: 'wave' | 'net' };
  jewel: { low: RGB; high: RGB };
  /** What the dyed cloth of a god turns into at the divine stage, from its darkest to its lightest; without it, a thundercloud. */
  mantle?: readonly [RGB, RGB];
  /** Thread of the embroidery on dyed cloth and on linen; without it, gold and red. */
  stitch?: readonly [RGB, RGB];
  /** Hair and skin of a god, leaned a little away from the paint of the sculpt; without it, as painted. */
  tones?: { hair: RGB; skin: RGB };
  halo: {
    rays: 'bolts' | 'snow' | 'sun' | 'pearl' | 'rosette' | 'boughs' | 'loom' | 'spark' | 'moon' | 'cone' | 'comb';
    heart: RGB;
    rim: RGB;
  };
  /** `sky`: colours of feathers from the root to the tip and their shaft; blades of the forge need none. */
  wings: { kind: 'feather' | 'blade'; rows: readonly Vanes[]; sky?: readonly [RGB, RGB, RGB]; shaft?: RGB; ribbons?: boolean };
  /** Another body, worn for a few moments of a super strike and of the finale: see avatar.ts. */
  avatar?: Guise;
  /** Armour of the divine stage, forged to the body: see smith.ts. */
  regalia(s: Smith): void;
}
export const lookOf = aspect<Look>(
  { lynx, wolf, squirrel, bear, drake, crane, desman, god, mole, wyrm },
  import.meta.glob('../cast/*/look.ts', { eager: true, import: 'default' }),
);
