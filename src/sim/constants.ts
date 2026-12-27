import { D, DASH, GUARD, HEAVY, L, LIGHT, R, SPECIAL, SURGE, type Mods, type State, type Entry } from './types';

/** The numbers that every part of the rules agrees on. */

export const STAGE = 5600,
  METER = 1000,
  SURGE_TICKS = 600,
  ROUND_TICKS = 60 * 60,
  WINS = 2;
/** A guard raised this many ticks before contact turns the blow back. */
export const PARRY = 8,
  GUARD_MAX = 100,
  BURST = 600;
/** A super strike costs half the meter, and the world holds its breath for this long. */
export const SUPER = 500,
  HUSH = 30;
/** The epic strike takes the whole meter; before it the world stands still long enough for his name to be called. */
export const EPIC = 78;
/** Hoarfrost lasts this long after the last touch; a bound body stands still for so many ticks. */
export const RIME = 420,
  BOUND = 46;
/** Ticks until a blow with an echo comes back, the length of a combo after which none does, and the ticks before a laid knock listens. */
export const ECHO = 25,
  ECHOES = 5,
  LISTEN = 18;
/** Ticks until thunder falls from a cloud, and how many of them before it the cloud stops following. */
export const CLOUD = 32,
  FIXED = 17;
/** How long a thread may be before it starts to pull, how hard it pulls, and where a hauled one stops. */
export const LEASH = 2300,
  PULL = 24,
  HAUL = 1500;
/** How many layers of heat a hammer holds, the ticks until it is cold, and what each adds to the blow, per cent. */
export const HOT = 3,
  COOL = 540,
  WHITE = 16;
/** How long the pack waits for a blow to follow, the ticks between the blow and the bite, and the share of strength below which he sees red, per cent. */
export const PACK = 600,
  BITE = 13,
  /** ticks he howls before the first of the hunt comes */ HOWLS = 6,
  RED = 35;
/** Damage in per cent for each form. */
export const FORM_POWER = [100, 115, 130] as const;
/** Fighters stand at arm's length, so a blow has room to straighten. */
export const SPACE = 700;
/** What resin leaves of the speed on the ground and of the jump, and what a heavy blow gains by cracking it, per cent. */
export const STICKY = 62,
  HEAVYFOOT = 86,
  CRACK = 128;
/** The cave at the bottom of the world is narrower, and two may stand farther apart in it. */
export const DEN = 4700,
  DEN_GAP = 8800;
export const MAX_GAP = 7600,
  BUFFER = 12,
  AIM = L | R | D | GUARD,
  FREEZE = 46,
  EVOLVE = 48;
/** Length of the ascension to the divine stage, and the moment in it when the new body breaks out. Nobody can act or be hurt meanwhile. */
export const ASCEND = 114,
  BREAK = 62;
/** Two short entrances, a roar each. */
export const ENTRY: Entry = { first: 0, t: [70, 70] };
export const PRESS = LIGHT | HEAVY | SPECIAL | SURGE | DASH;
/** Tapping the light button alone walks through a whole string. */
export const CHAIN: Record<string, string> = {
  light: 'light2',
  light2: 'heavy',
  heavy: 'rush',
  low: 'sweep',
  airLight: 'airHeavy',
  airHeavy: 'dive',
};
export const FREE = new Set<State>(['idle', 'walk', 'back', 'crouch', 'guard']);

/** What a fighter who enters as a cub is given: less to lose, and a meter in a hurry to grow up. */
export const CUB: Partial<Mods> = { cub: true, charge: 130 };

export const PLAIN: Readonly<Mods> = {
  hp: 100,
  power: 100,
  speed: 100,
  charge: 100,
  form: 100,
  leech: 0,
  riposte: 0,
  guard: 100,
  breath: 0,
  fixed: 0,
};
/** Sleep: a full measure of drowsiness, how long a sleeper sleeps, how long nothing lulls him afterwards, what one press shakes off,
 * and what the blow that wakes him is worth, per cent. Moving sheds drowsiness, a blow of his own sheds more. */
export const DROWSE = 100,
  SLEEP = 132,
  AWAKE = 260,
  SHAKE = 9,
  RUDE = 130,
  SHED = 14;
/** Feet higher than this do not wake a knock left in the floor. */
export const TREAD = 220;
