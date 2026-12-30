import type { Place } from '../lands';
import type { CharId, World } from '../sim/types';

/** Those who may go on the adventure, see ./heroes.ts. */
export type HeroId = Extract<
  CharId,
  'siroman' | 'mys' | 'zivra' | 'perun' | 'kordrak' | 'tykhovii' | 'vykhluna' | 'veles' | 'dazhboh' | 'mokosha' | 'svaroh' | 'medobir'
>;

/**
 * The adventure: one hero walks through open country. Everything here is plain numbers, thousandths of a metre and ticks,
 * so that the same presses always lead to the same place; the picture, the sound and the page only read it.
 */

/** What stands in the way. */
export type BossKind = 'lady' | 'leshy' | 'serpent' | 'shadow' | 'cloak' | 'vyr';
export type FoeKind =
  | 'roller'
  | 'straw'
  | 'magpie'
  | 'mound'
  | 'stump'
  | 'wisp'
  | 'weaver'
  | 'boar'
  | 'cinder'
  | 'kite'
  | 'warden'
  | 'toad'
  | 'umbra'
  | 'mare'
  | 'moth'
  | 'hand'
  | 'hoop'
  | 'sere'
  | 'raven'
  | 'doused'
  | 'crab'
  | 'diver'
  | 'jelly'
  | 'wrack'
  | 'eel'
  | BossKind;
export type FoeState =
  | 'sleep'
  | 'wake'
  | 'roam'
  | 'aim'
  | 'strike'
  | 'rest'
  | 'reel'
  | 'fly'
  | 'flee'
  | 'dead'
  // hers alone
  | 'drift'
  | 'reap'
  | 'whirl'
  | 'rise'
  | 'blaze'
  | 'sink'
  | 'ask'
  | 'split'
  // the master of the forest
  | 'stride'
  | 'stomp'
  | 'lift'
  | 'sweep'
  | 'call'
  | 'hide'
  | 'found'
  | 'grow'
  // the one under the bridge
  | 'inhale'
  | 'choke'
  | 'hail'
  | 'swap'
  // all of them
  | 'kneel';
export interface Foe {
  id: number;
  kind: FoeKind;
  /** the middle of its feet; the height counts from the zero of the level, not from the ground */ x: number;
  y: number;
  vx: number;
  vy: number;
  face: 1 | -1;
  hp: number;
  max: number;
  state: FoeState;
  t: number;
  /** whatever this kind has to count */ n: number;
  /** where it belongs */ home: number;
  /** ticks until it can be struck by the same blow again */ hurt: number;
  /** grains it carries away */ loot: number;
  /** brought by the wind and gone with it */ stray?: boolean;
  /** whoever has three heads: the one that is awake */ head?: number;
}

/**
 * `cap` = a mushroom that throws up whoever lands on it; `strider` = the back of a tree that walks;
 * `crust` = the river of fire holds its breath and carries, but only while a howl rings; `swing` hangs on chains; `ember` = iron that grows hot underfoot;
 * `shade` = a slab of darkness, the other half of `moon`: it carries as long as no howl rings;
 * `float` = a boat or a buoy: it comes up with the tide, and the tide comes when somebody calls;
 * `cloud` sinks under whoever stands on it and thins out; `flock` = birds that come on a howl and carry him while it rings
 */
export type Shape =
  | 'stone'
  | 'moon'
  | 'crumb'
  | 'lift'
  | 'rick'
  | 'root'
  | 'cap'
  | 'strider'
  | 'crust'
  | 'swing'
  | 'ember'
  | 'shade'
  | 'cloud'
  | 'flock'
  | 'float';
/** Something to stand on that is not the ground. One goes up through it and drops down through it. */
export interface Plank {
  /** left end, right end, height of the top */ x: number;
  w: number;
  y: number;
  shape: Shape;
  /** a lift: how far it goes and how many ticks one way takes */ dx: number;
  dy: number;
  span: number;
  /** a lift that waits for a sign */ sign?: string;
  /** it moves only while nobody looks at it */ shy?: boolean;
}
/** What a plank is doing: for a crumbling one the ticks since a foot was on it; how hot the iron is; the place of a lift. */
export interface PlankState {
  t: number;
  dx: number;
  dy: number;
  on: boolean;
}

/** A stone woman of the steppe: whoever touches her comes back to her. */
export interface Baba {
  x: number;
  y: number;
}
/** Stones that repeat a howl, each in her own voice. Struck in the same order they open the gate named `sign`. */
export interface Choir {
  x: readonly number[];
  y: number;
  order: readonly number[];
  sign: string;
}
/** Thorns and wire across the way, from the ground up, until the sign is given. */
export interface Gate {
  x: number;
  h: number;
  sign: string;
  /** a tree that steps aside once he has had his back to it for so many ticks */ shy?: number;
}
/**
 * A place that leads in a circle: whoever comes to `x` on the wrong storey finds himself `back` metres earlier.
 * Which storey is the right one only the nose can tell.
 */
export interface Loop {
  x: number;
  back: number;
  /** height that parts the two storeys, and whether the way goes on above it */ y: number;
  up: boolean;
}
/** A cable on the ground that spits sparks: on for a while, off for a while. */
export interface Cable {
  x: number;
  w: number;
  y: number;
  on: number;
  off: number;
  shift: number;
}
/** The river spits here: a column of fire from below up to `y`. It is quiet as long as a howl rings. */
export interface Vent {
  x: number;
  w: number;
  y: number;
  on: number;
  off: number;
  shift: number;
}
/** Souls or water rise here, from `y` up to `to`, and take along whoever steps in; `on` and `off` = only every now and then. */
export interface Draft {
  x: number;
  w: number;
  y: number;
  to: number;
  on?: number;
  off?: number;
  shift?: number;
}
/** Wind that takes along whoever has no ground under his feet; `on` and `off` = it blows for a while and rests for a while. */
export interface Wind {
  x: number;
  w: number;
  push: number;
  on?: number;
  off?: number;
  shift?: number;
}
/** Lamps that wait for a blow; when all of them burn, the sign is given. */
export interface Lamps {
  at: readonly Spot[];
  sign: string;
}
/** Between the two the fire runs after him over the bridge. */
export interface Chase {
  x: number;
  to: number;
  speed: number;
}
/** Where noon burns, and the places it cannot reach. */
export interface Noon {
  x: number;
  w: number;
  shade: readonly (readonly [from: number, to: number])[];
}
/** Something happens when the hero comes by. */
export interface Trigger {
  id: string;
  x: number;
  /** only if this has been done already */ after?: string;
  /** words that stop everything, by their name in the script of the chapter */ talk?: string;
  /** words said on the way */ aside?: string;
  /** a real duel, and whoever stands there when the hero himself is the first */ duel?: CharId;
  second?: CharId;
  /** a sign that is given at once */ sign?: string;
  boss?: true;
}
export interface Spawn {
  kind: FoeKind;
  x: number;
  /** height above the ground */ up: number;
}
/** Wind that brings rollers as long as the hero is between the two. */
export interface Gust {
  x: number;
  w: number;
  every: number;
  /** where they come from */ from: 1 | -1;
}
export interface Spot {
  x: number;
  y: number;
  /** seen and taken only while a howl still hangs in the air */ hidden?: boolean;
}
export interface Region {
  x: number;
  name: string;
  /** the light and the weather, see src/render/quest */ mood:
    | 'frost'
    | 'wires'
    | 'noon'
    | 'edge'
    | 'thicket'
    | 'heart'
    | 'ash'
    | 'river'
    | 'span'
    | 'shore'
    | 'roots'
    | 'lethe'
    | 'gate'
    | 'garden'
    | 'crown'
    | 'strand'
    | 'isle'
    | 'ridge';
}
/** The shapes of a hero: cub, fighter, nanotech, divine. */
export type Stage = 0 | 1 | 2 | 3;
/** When it becomes too much for the shape he has: a crowd falls upon him at `x`, or whoever rules here has only `left` per cent of his strength. */
export type Growth = { x: number; crowd: readonly (readonly [kind: FoeKind, dx: number, up: number])[] } | { left: number };
export interface Level {
  id: string;
  /** the shape a hero comes here in, and the moment in which he takes the next one */ stage: Stage;
  growth?: Growth;
  /** how much more those who live here can bear, and how much harder they strike, per cent */ tough?: number;
  /** the painted country it lies in, one of the arenas */ place: Place;
  /** who is met at the end; the trigger of that meeting has the same name */ boss: BossKind;
  /** the ground: corners from left to right. Two with the same x are a wall; below `ABYSS` there is no bottom */ land: readonly (readonly [
    number,
    number,
  ])[];
  planks: readonly Plank[];
  babas: readonly Baba[];
  choirs: readonly Choir[];
  gates: readonly Gate[];
  cables: readonly Cable[];
  noons: readonly Noon[];
  loops: readonly Loop[];
  vents?: readonly Vent[];
  chases?: readonly Chase[];
  drafts?: readonly Draft[];
  lamps?: readonly Lamps[];
  winds?: readonly Wind[];
  /** the great fire in the middle of the last field */ hearth?: Spot;
  /** below the world a howl is light, and a second one puts it out */ dusk?: boolean;
  /** height of the sea; whoever falls into it has fallen deep enough */ sea?: number;
  /** from here on somebody below answers a call with three beats */ heart?: number;
  /** here the ground is a bridge: from, to */ decks?: readonly (readonly [number, number])[];
  gusts: readonly Gust[];
  spawns: readonly Spawn[];
  grains: readonly Spot[];
  feathers: readonly Spot[];
  triggers: readonly Trigger[];
  regions: readonly Region[];
  /** the field of the last meeting: from, to */ field: readonly [number, number];
  start: number;
}

export type QuestEvent =
  | {
      type: 'grain' | 'feather' | 'baba' | 'spark' | 'crumble' | 'bounce' | 'stair' | 'glide' | 'moss' | 'sweat' | 'lost' | 'burst';
      x: number;
      y: number;
    }
  /** a foe is struck, falls, is about to strike, strikes; `kind` tells who */
  | { type: 'hurt' | 'fell' | 'warn' | 'deed' | 'clank'; kind: FoeKind; id: number; x: number; y: number; dir: number; heavy: boolean }
  /** a stone answers (`n` = its voice) or has been struck rightly or wrongly */
  | { type: 'answer' | 'right' | 'wrong'; n: number; x: number; y: number }
  | { type: 'sign'; id: string }
  /** he calls (`hail`), and it is heard and rings (`howl`) */
  | { type: 'howl' | 'hail'; x: number; y: number }
  | { type: 'talk' | 'aside'; id: string }
  | { type: 'duel'; foe: CharId; id: string }
  | { type: 'noon'; what: 'warn' | 'burn' | 'over' }
  | { type: 'region'; n: number }
  | { type: 'lady'; what: 'rise' | 'ask' | 'right' | 'wrong' | 'split' | 'one' | 'phase' | 'kneel'; x: number; y: number; n: number }
  /** what the master of the forest does; `n` = which of the three heaps */
  | { type: 'leshy'; what: 'rise' | 'small' | 'found' | 'wrong' | 'tall' | 'kneel'; x: number; y: number; n: number }
  /** the way has led him back; a tree has made a step behind him */
  | { type: 'serpent'; what: 'rise' | 'inhale' | 'blaze' | 'choke' | 'head' | 'kneel'; x: number; y: number; n: number }
  /** what the shadow of the old leader does; `answer` = the pack has heard the howl */
  | { type: 'shadow'; what: 'rise' | 'gather' | 'flood' | 'choke' | 'grow' | 'answer' | 'kneel'; x: number; y: number; n: number }
  /** a lamp burns; a blow goes through a shadow; the light has been eaten; the souls have taken him along; he has put his own light out */
  | { type: 'lit'; id: string; n: number; x: number; y: number }
  | { type: 'smoke' | 'dim' | 'draft'; x: number; y: number }
  | { type: 'hush' }
  /** birds have come, have brought him there, have scattered */
  | { type: 'flock'; what: 'come' | 'there' | 'gone'; x: number; y: number }
  /** a cloud has given way; a leaf man lies in a heap; a cold fire burns again; an ashen feather sticks in the ground */
  | { type: 'puff' | 'heap' | 'warm' | 'stuck' | 'kindled' | 'snuffed'; x: number; y: number }
  /** sparks out of the great hearth: the first, the second, the last blow */
  | { type: 'tinder'; n: number; x: number; y: number }
  /** the one nobody made room for */
  | {
      type: 'cloak';
      what: 'rise' | 'lean' | 'veil' | 'breath' | 'blow' | 'birds' | 'choke' | 'grow' | 'kneel';
      x: number;
      y: number;
      n: number;
    }
  /** the sea breathes in and out; somebody far below knocks back (`n` = which beat) */
  | { type: 'tide'; what: 'in' | 'out'; x: number; y: number }
  | { type: 'beat'; n: number; x: number; y: number }
  /** water foams, breaks out; something falls into it; a beak sticks in the sand */
  | { type: 'foam' | 'geyser' | 'plunge' | 'stranded'; x: number; y: number }
  /** the first ripple of the sea */
  | {
      type: 'vyr';
      what: 'rise' | 'whirl' | 'burst' | 'gather' | 'flood' | 'choke' | 'grow' | 'kneel';
      x: number;
      y: number;
      n: number;
    }
  /** the river is about to spit, spits; pitch has come down */
  | { type: 'seethe' | 'spout' | 'splash' | 'sear'; x: number; y: number }
  /** the fire on the bridge */
  | { type: 'chase'; what: 'start' | 'bite' | 'over'; x: number; y: number }
  | { type: 'astray'; x: number; y: number; by: number }
  | { type: 'tread'; x: number; y: number }
  | { type: 'fallen' | 'back' | 'done' }
  /** too many for him; the light gathers; the new shape stands there; its light goes over the country */
  | { type: 'growth'; what: 'crowd' | 'call' | 'stand' | 'done'; to: Stage; x: number; y: number };

/** A whirl of hot dust, a ridge that runs through the ground, a ball of light, something heavy from above, a lump of pitch, a place that burns, a feather of ash, a handful of the sea, a wave as high as a house. */
export interface Hazard {
  kind: 'whirl' | 'ridge' | 'ray' | 'cone' | 'pitch' | 'flame' | 'quill' | 'drop' | 'surge';
  x: number;
  y: number;
  vx: number;
  vy?: number;
  t: number;
  life: number;
}

export interface Riddle {
  /** where the three answers stand */ x: readonly [number, number, number];
  right: number;
  n: number;
  t: number;
}

export interface Quest {
  level: Level;
  hero: HeroId;
  /** leaps and dashes that are left in this flight */ leaps: number;
  darts: number;
  /** the sail is open: pressed again in the air and held */ sail: boolean;
  /** The hero is the first of the two; the second is nobody, only the place he looks at. */ w: World;
  /** height of what is under his feet, from the zero of the level; his own `y` counts from here */ floor: number;
  /** ticks since he last stood on something, and the plank he stands on */ aloft: number;
  on: number;
  /** drops through planks for so many ticks */ sink: number;
  /** the way he looks, his speed along the ground, and ticks for which a wish to jump still counts */ look: 1 | -1;
  pace: number;
  leap: number;
  /** buttons held a tick ago */ held: number;
  /** the last good ground he stood on */ firm: number;
  /** nobody can hurt him for so many ticks */ safe: number;
  /** his howl still hangs in the air for so many ticks */ echo: number;
  foes: Foe[];
  hazards: Hazard[];
  planks: PlankState[];
  /** numbers of what has been taken */ grains: Set<number>;
  feathers: Set<number>;
  /** grains lost for good are paid back from here */ purse: number;
  /** signs given and triggers done */ done: Set<string>;
  baba: number;
  /** ticks since the crowd has come that he cannot cope with, 0 = it has not */ crowd: number;
  /** what the stones have been told so far, and when they answer */ choir: { n: number; heard: number[]; t: number };
  noonT: number;
  shaded: boolean;
  region: number;
  phase: 'play' | 'talk' | 'duel' | 'dead' | 'done' | 'grow';
  phaseT: number;
  riddle: Riddle | null;
  /** three heaps of moss, and he is under one of them */ hiding: { x: readonly [number, number, number]; right: number; t: number } | null;
  /** the fire that runs after him: which of them, and how far it has come */ chase: { n: number; x: number } | null;
  /** the great fire: does it burn, how many sparks it has been given, ticks until the next one */ hearth: {
    x: number;
    y: number;
    lit: boolean;
    n: number;
    wait: number;
  } | null;
  /** ticks he has had his back to each of the gates */ backs: number[];
  falls: number;
  ticks: number;
  seed: number;
  next: number;
  /** the hero cannot leave the field of the last meeting */ locked: boolean;
  events: QuestEvent[];
}
