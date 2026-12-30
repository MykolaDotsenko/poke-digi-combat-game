/** Button bits. One number per player per tick is the whole input of the simulation. */
export const L = 1,
  R = 2,
  U = 4,
  D = 8,
  LIGHT = 16,
  HEAVY = 32,
  SPECIAL = 64,
  GUARD = 128,
  SURGE = 256,
  DASH = 512;

import type { Boss, Deed } from './giant';
import type { Judgement, Toll } from './doom';
import type { Hazard } from './hazard';

/** Everyone who can be chosen, in the order of the menu. */
const HEROES = [
  'zivra',
  'kordrak',
  'tykhovii',
  'vykhluna',
  'perun',
  'veles',
  'dazhboh',
  'mokosha',
  'svaroh',
  'siroman',
  'mys',
  'medobir',
] as const;
/** Those one meets on the road and cannot be. */
export const BOSSES = ['nadrohryz', 'nenaid'] as const;
/** Those who fight like anybody else, but only on the other side. */
export const VILLAINS = ['morana'] as const;
export type CharId = (typeof HEROES)[number] | (typeof BOSSES)[number] | (typeof VILLAINS)[number];
/** Everybody one can play as. */
export const CAST: readonly CharId[] = HEROES;
export const isBoss = (c: CharId) => (BOSSES as readonly CharId[]).includes(c);
/** What a beast is built like: its kin lends it movements, sounds and armour (see src/cast). */
export type Kin = 'lynx' | 'wolf' | 'squirrel' | 'bear' | 'drake' | 'crane' | 'desman' | 'god' | 'mole' | 'wyrm';
export type Form = -1 | 0 | 1 | 2;
export type Level = 'mid' | 'low' | 'high';
export type Element =
  | 'storm'
  | 'ember'
  | 'frost'
  | 'hum'
  | 'thunder'
  | 'root'
  | 'sun'
  | 'thread'
  | 'forge'
  | 'pack'
  | 'hush'
  | 'amber'
  | 'resin'
  | 'honey'
  | 'void';

/** [left, bottom, right, top] in millimetres, relative to the feet, facing right. */
export type Box = readonly [number, number, number, number];

export interface Move {
  id: string;
  startup: number;
  active: number;
  recovery: number;
  damage: number;
  hitstun: number;
  blockstun: number;
  /** Horizontal shove on the victim, mm per tick at the moment of impact. */
  push: number;
  level: Level;
  box: Box;
  hitstop: number;
  /** Victim is thrown into the air with this velocity. */
  launch?: readonly [number, number];
  knockdown?: boolean;
  /** The body stops where it struck instead of driving on through the opponent. */
  brace?: boolean;
  /** Moves this one can be cancelled into once it has touched the opponent. */
  cancel?: readonly string[];
  jumpCancel?: boolean;
  /** Forward velocity while startup+active. */
  drive?: readonly [number, number];
  /** Upward velocity given on the first active tick. */
  rise?: number;
  /** Tick range without a hurtbox. */
  invuln?: readonly [number, number];
  /** Absorbs one hit during startup and active ticks. */
  armor?: boolean;
  projectile?: { speed: number; y: number; r: number; life: number; hits?: number };
  /** The reach grows by this much every active tick: a wave that runs along the ground. */
  wave?: number;
  unblockable?: boolean;
  /** Part of the meter a super strike burns. */
  cost?: number;
  /** Strikes again and again: how many times and how many ticks apart. `last` = what the final one adds. */
  multi?: readonly [number, number];
  last?: Partial<Pick<Move, 'damage' | 'launch' | 'knockdown' | 'push' | 'hitstop' | 'heavy' | 'hitstun'>>;
  /** Runs through the opponent instead of stopping in front. */
  pass?: boolean;
  /** Slips under anything that flies at chest height. */
  flat?: boolean;
  /** Bolts thrown while the body hangs in the air: tick, speed along, speed down. */
  volley?: readonly (readonly [number, number, number])[];
  /** Waits for a blow instead of striking: whoever hits it is answered with this move. */
  mirror?: string;
  /** Strikes the spot where the opponent stood this many ticks before the blow, between these two distances. */
  seek?: readonly [number, number, number];
  /** The blow comes back a moment later by itself, with this share of its damage, per cent. */
  echo?: number;
  /** A cloud gathers over whoever was struck, and a moment later thunder falls where he stood, with this share of the damage, per cent. */
  thunder?: number;
  /** A blow that lands takes this much of the opponent's meter for itself. */
  steal?: number;
  /** Clouds in a row ahead of him: how many, distance of the first and between them, ticks to the first and between them. */
  march?: readonly [number, number, number, number, number];
  /** Turned into another body: climbs to this height in so many ticks, hangs there, and falls on the opponent. */
  soar?: { height: number; up: number; hang: number; down: number };
  /** Runs from edge to edge in another body and leaves the floor burning: ticks between two fires, how long each lives, what it costs to stand in one. */
  trail?: readonly [number, number, number];
  /** A thread stays on whoever was struck, for this many ticks: it draws him in until a heavy blow of his cuts it. */
  tie?: number;
  /** The tied one is hauled in by this blow from wherever he is. */
  reel?: boolean;
  /** A flock runs through the ring from behind her: how many, ticks between two, damage of each. The last one is a ram. */
  flock?: readonly [number, number, number];
  /** Calls the pack: so many of his next blows are each followed by the bite of another wolf. */
  call?: number;
  /** The pack runs through the ring from both ends while he winds up: how many, ticks between two, damage of each. */
  hunt?: readonly [number, number, number];
  /** Heats his own hammer by so many layers, whether it touches anybody or not. */
  stoke?: number;
  /** At the edge of the ring he turns round, and the way back is a blow of its own. */
  round?: boolean;
  /** Runs through the opponent and back again: how many times, and how far behind him she turns. */
  weave?: readonly [times: number, beyond: number];
  /** The shield goes ahead: whatever flies into this move flies back. */
  ward?: boolean;
  /** Swims under the floor while winding up: nothing stops it on the way, and it comes up right in front of the opponent. */
  under?: boolean;
  /** A lullaby: the one who is struck grows this much drowsier, half of it through a guard. A full measure is sleep. */
  lull?: number;
  /** Resin sticks to whoever is struck for this many ticks, half as long through a guard: he walks, dashes and jumps worse, and a heavy blow of hers cracks it. */
  gum?: number;
  /** Curled up asleep: whatever strikes him takes only this share of its damage, per cent, moves him nowhere, and is saved up to such a sum. */
  den?: readonly [share: number, most: number];
  /** Everything he has slept through is in this blow. */
  rouse?: boolean;
  /** What the landing turns into. */
  then?: string;
  heavy?: boolean;
}

export interface CharDef {
  id: CharId;
  kin: Kin;
  /** pitch of the throat against the usual one of its kin */ throat?: number;
  element: Element;
  hp: number;
  walk: number;
  back: number;
  dash: number;
  jump: number;
  jumpX: number;
  gravity: number;
  /** A guard like a mirror: a missile that meets it flies back. */
  ward?: boolean;
  /** An anvil: every blow he takes on his guard heats his hammer, and the next heavy one gives it all back. */
  anvil?: boolean;
  /** The fewer strength he has left, the harder he strikes and the faster he runs: up to so much, per cent. */
  fury?: number;
  /** Holding up on the way down slows the fall to this speed. */
  glide?: number;
  /** Up, pressed in the air at the edge of the ring, kicks off it: speed along and up. */
  kick?: readonly [number, number];
  width: number;
  height: number;
  moves: Record<string, Move>;
}

export type State =
  | 'idle'
  | 'walk'
  | 'back'
  | 'crouch'
  | 'prejump'
  | 'air'
  | 'dash'
  | 'backdash'
  | 'attack'
  | 'guard'
  | 'blockstun'
  | 'hit'
  | 'launched'
  | 'down'
  | 'getup'
  | 'thrown'
  | 'surging'
  | 'ko'
  | 'win'
  | 'taunt';

/** What a fighter carries into a match besides its nature. Percentages unless said otherwise. */
export interface Mods {
  hp: number;
  power: number;
  speed: number;
  /** How fast the meter fills and how long a form lasts. */
  charge: number;
  form: number;
  /** Share of dealt damage that heals; damage of a parry; strength of the guard. */
  leech: number;
  riposte: number;
  guard: number;
  /** Times a deadly blow is survived. */
  breath: number;
  /** A form that never fades: 0 none, 1 nanotech, 2 divine. Its finale costs a full meter. */
  fixed: 0 | 1 | 2;
  /** Fights as a cub. A full meter makes it grow up, the way it lifts the others one stage higher. */
  cub?: boolean;
  /** The night is on this one's side: whoever stands still or guards against it grows drowsier by one every so many ticks. */
  night?: number;
}

export interface Fighter {
  char: CharId;
  mods: Mods;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  meter: number;
  /** Remaining ticks of the powered-up form. */
  surge: number;
  /** Stage of growth: -1 cub, 0 fighter, 1 nanotech, 2 divine. */
  form: Form;
  state: State;
  t: number;
  move: string;
  touched: boolean;
  lastHit: number;
  armor: number;
  /** Blows of the current move that have already landed. */
  nth: number;
  stun: number;
  crouching: boolean;
  airActions: number;
  /** Combo suffered by this fighter. */
  combo: number;
  comboDamage: number;
  prev: number;
  /** Buffered button and the ticks it stays valid. */
  buf: number;
  bufT: number;
  /** Directions that belong to the buffered button, the last direction held and how long it still counts. */
  bufDir: number;
  dir: number;
  dirT: number;
  /** Button that began the current move. */
  btn: number;
  /** Keys of the string under way (see strings.ts) and presses dialled ahead of the blows, button and directions packed together. */
  path: string;
  queue: number[];
  tapDir: number;
  tapT: number;
  rounds: number;
  shotCooldown: number;
  /** Strength left in the guard, 0..GUARD_MAX; an empty one breaks. */
  guard: number;
  /** Ticks since the guard went up, and ticks until a raised guard can parry again. */
  raised: number;
  parryWait: number;
  /** Layers of hoarfrost on the body, and the ticks until they melt; below zero no new frost holds. */
  rime: number;
  rimeT: number;
  /** Ticks for which a thread of the opponent still holds this one. */
  tied: number;
  /** Layers of heat in the hammer, 0..3, and the ticks until it is cold again. */
  heat: number;
  heatT: number;
  /** Wolves that have answered his howl and wait for his next blow, and the ticks until they leave. */
  pack: number;
  packT: number;
  /** Drowsiness, 0..DROWSE; below zero he has just woken and nothing lulls him. Asleep: standing in 'hit' until struck, shaken awake or rested. */
  drowse: number;
  asleep: boolean;
  /** Ticks for which resin still clings to the body. */
  gum: number;
  /** Damage that has knocked at the den and waits for him to wake. */
  lair: number;
  /** Place marked by a move that seeks its target. */
  mark: number;
  /** One bounce off the edge of the ring per combo. */
  bounced: boolean;
}

export interface Shot {
  owner: 0 | 1;
  x: number;
  y: number;
  vx: number;
  r: number;
  life: number;
  damage: number;
  element: Element;
  /** move it came from ('echo' = a blow that repeats itself), speed downwards, blows left and ticks until the next one */ move: string;
  vy: number;
  hits: number;
  wait: number;
  /** a cloud follows the opponent until so few ticks are left */ lock?: number;
  /** one of the flock that has already run into somebody: it only runs on */ spent?: boolean;
}

export type Phase = 'intro' | 'fight' | 'ko' | 'end';

export type GameEvent =
  | {
      type: 'hit';
      x: number;
      y: number;
      by: 0 | 1;
      heavy: boolean;
      damage: number;
      element: Element;
      special: boolean;
      dir: number;
      counter: boolean;
    }
  | { type: 'block'; x: number; y: number; by: 0 | 1 }
  | { type: 'parry' | 'break' | 'wall' | 'burst'; x: number; y: number; by: 0 | 1 }
  | { type: 'breath'; by: 0 | 1 }
  /** Frost: the third layer closes, a heavy blow binds the frosted one, a mirror gives a blow back, the ice will rise here. */
  | { type: 'rimed' | 'bind' | 'mirror' | 'mark'; by: 0 | 1; x: number; y: number }
  | { type: 'armor'; x: number; y: number; by: 0 | 1 }
  | { type: 'swing'; by: 0 | 1; heavy: boolean; move: string }
  /** A whole string has landed without a gap. */
  | { type: 'string'; by: 0 | 1; n: number; x: number; y: number }
  /** Hum: the floor remembers a knock, somebody has stepped on it, a blow comes back. */
  | { type: 'laid' | 'rung' | 'echo' | 'cloud' | 'thunder'; by: 0 | 1; x: number; y: number }
  /** Sun: a missile flies back off the shield; the floor has caught fire here. */
  | { type: 'glance' | 'kindle'; by: 0 | 1; x: number; y: number }
  /** Thread: it has caught him, it has been cut or worn out, one more of the flock sets off. */
  | { type: 'tie' | 'snap' | 'ewe'; by: 0 | 1; x: number; y: number }
  /** Forge: the hammer is one layer hotter (`n` = how many now); it has given back all of them. */
  | { type: 'heat' | 'vent'; by: 0 | 1; x: number; y: number; n: number }
  /** Pack: it has answered (`n` = how many come); one of them bites; one sets off through the ring; he has lost so much that he sees red. */
  | { type: 'howl' | 'bite' | 'hound' | 'fury'; by: 0 | 1; x: number; y: number; n: number }
  /** Hush: he is drowsier (`n` = how much now, of 100); he has fallen asleep; he is awake again (`n` = 1 if a blow woke him). */
  | { type: 'lull' | 'nod' | 'wake'; by: 0 | 1; x: number; y: number; n: number }
  /** Resin: it has caught him, a heavy blow has cracked it, it has dried up and fallen off; she has kicked off the edge of the ring. */
  | { type: 'gum' | 'crack' | 'dry' | 'kick'; by: 0 | 1; x: number; y: number }
  /** Den: somebody has struck the sleeper (`n` = how much is saved by now); he is awake, and all of it comes back. */
  | { type: 'doze' | 'rouse'; by: 0 | 1; x: number; y: number; n: number }
  /** Part of the meter has changed hands: from the one at `x`, `y` to `by`. */
  | { type: 'steal'; by: 0 | 1; x: number; y: number; n: number }
  | { type: 'shot' | 'shotEnd'; by: 0 | 1; x: number; y: number }
  | { type: 'jump' | 'land' | 'dash' | 'fall' | 'surge' | 'finale' | 'throw' | 'surgeEnd' | 'roar'; by: 0 | 1 }
  /** Cues of a finale or a throw. */
  | { type: 'beat'; by: 0 | 1; id: /** 'slam' and 'crash' end a throw and a finale; every kin adds its own */ string; x: number; y: number }
  /** An arena shows its teeth: the warning, the outbreak, and a fighter caught in it. `side` 0 means both edges. */
  | { type: 'omen' | 'erupt'; ground: 'forge' | 'rift'; side: -1 | 0 | 1 }
  | { type: 'scald'; ground: 'forge' | 'rift'; on: 0 | 1; x: number; y: number; damage: number; blocked: boolean }
  /** What the one under the bottom hears, swallows and does; see boss.ts. */
  | { type: 'boss'; what: Deed; x: number; y: number; k: number }
  | { type: 'super'; by: 0 | 1; move: string }
  | { type: 'rest'; by: 0 | 1 }
  /** The sentence: the winner may choose, it has chosen, a cue of its scene, it is over; or the other one is let go. See doom.ts. */
  | { type: 'judge' | 'doom' | 'doomed' | 'spare'; by: 0 | 1 }
  | { type: 'toll'; by: 0 | 1; id: Toll; x: number; y: number }
  | { type: 'ko' | 'round' | 'fight' | 'timeup' | 'matchEnd' };

/** The entrance: who comes out first and how many ticks each of the two has, in the order they come. */
export interface Entry {
  first: 0 | 1;
  t: readonly [number, number];
  /** how long each of the two is looked at between two rounds; nothing = the next round is called at once */ pause?: number;
}

export interface World {
  tick: number;
  phase: Phase;
  phaseT: number;
  round: number;
  clock: number;
  hitstop: number;
  /** Ticks left of the cinematic freeze; `freezeBy` is the attacker. */
  freeze: number;
  freezeBy: number;
  /** a shape taken for good, out on the adventure: every one of them has the long ascension */ grand?: boolean;
  /** A finale or a throw that landed: whether its scene plays, which of the two, ticks since the touch, who plays it, which way and from how far. */
  sceneOn: boolean;
  sceneMove: 'finale' | 'throw';
  scene: number;
  sceneBy: 0 | 1;
  sceneDir: 1 | -1;
  sceneFrom: number;
  /** Damage of the scene in per cent: a finale at the end of a long string hurts less. */
  scenePower: number;
  winner: number;
  /** What becomes of the one that has lost the match; only where the winner may choose. */
  doom?: Judgement;
  /** Rounds needed to take the match. */
  wins: number;
  f: [Fighter, Fighter];
  shots: Shot[];
  /** Entrances of a length of their own; without it both are short. */
  entry?: Entry;
  /** the pause before this round: whoever has lost the last one comes first */ breather?: Entry;
  /** Danger of the arena, if it has one and the players want it. */
  hazard?: Hazard;
  /** No ring at all: the open country of an adventure, see src/quest. */
  open?: true;
  /** The second of the two is no fighter but the one from under the bottom. */
  boss?: Boss;
  events: GameEvent[];
}
