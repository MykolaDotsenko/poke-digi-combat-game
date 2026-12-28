import type { Element, Fighter, World } from './types';
import type { Wyrm } from './wyrm';
import { def } from './fighter';
import { set } from './state';

/**
 * The one who lives under the very bottom. He is no fighter: he cannot be thrown, lifted or frightened, and he plays by two
 * rules of his own. He feeds on blows: what strikes his hide fills his belly, and only when he has eaten too much at once, or
 * has run his teeth into the wall, does a blow really hurt. And he is blind: he goes for the place where he last heard you.
 *
 * He comes back twice. Wound in wires they drink what he eats, until they are torn off: by a heavy blow while they are taut,
 * or all at once when he hits the wall. Grown together with the Core he brings the ceiling down on whatever he hears, his own
 * head included, and drinks from above. What is left at the very end is small, and wants one mouthful more.
 */
/** Those who are no fighters and have a mind of their own: the one from under the bottom, and the one from the first sea. */
export type Boss = Mole | Wyrm;
export interface Mole {
  kind: 'mole';
  level: 0 | 1 | 2;
  /** 0 the giant, 1 wound in wires, 2 grown together with the Core, 3 what was inside all the time */ stage: 0 | 1 | 2 | 3;
  /** Wires that still hold him; ticks until he reaches for new ones; whether this pull has cost him one already. */
  cords: number;
  bare: number;
  pulled: boolean;
  /** ticks until he may drink from the Core again; how long the little one has been waiting */ thirst: number;
  nap: number;
  /** How full he is, 0..FULL, and ticks since the last mouthful. What is not followed by more is digested into strength. */
  belly: number;
  fed: number;
  gut: number;
  might: number;
  /** Where he last heard the player, and how many ticks ago. */
  heard: number;
  since: number;
  /** ticks until he makes up his mind again; what he did last, and how often in a row */ wait: number;
  last: string;
  row: number;
  /** the player was off the floor a moment ago */ up: boolean;
  seed: number;
}
/** What he does, for the picture and the ear: `k` = how much of it. */
export type Deed =
  | 'hear'
  | 'gulp'
  | 'grow'
  | 'glut'
  | 'hiccup'
  | 'belch'
  | 'shrug'
  | 'drain'
  | 'rap'
  | 'crash'
  | 'sink'
  | 'crack'
  | 'surface'
  | 'sleep'
  // wires: one tears, the last one is gone, new ones take hold, current shows where it will strike, and strikes
  | 'tear'
  | 'loose'
  | 'plug'
  | 'spark'
  | 'arc'
  // the Core: a stone lets go of the ceiling, comes down, comes down on him, he drinks, he has drunk
  | 'crumble'
  | 'stone'
  | 'bonk'
  | 'sip'
  | 'sated'
  // the little one: the shell bursts, it taps, it is fed
  | 'shed'
  | 'tap'
  | 'fed'
  | 'doze'
  // the three heads: one looks in, one is put on the chain, a blow slides off the scales, a throat chokes
  | 'come'
  | 'bound'
  | 'scale'
  | 'choke'
  // songs are gone, are back; a letter is bitten off, comes back, the whole name is gone; the light goes out, comes back
  | 'mute'
  | 'song'
  | 'nibble'
  | 'letter'
  | 'nameless'
  | 'dusk'
  | 'dawn'
  // a shadow on the floor, what falls into it; he runs for the deep, somebody holds his tail; he gives up, and bites off two letters
  | 'shade'
  | 'pound'
  | 'land'
  | 'flee'
  | 'held'
  | 'yield'
  | 'unname';

/** His teeth reach this far ahead of the middle of his body. */
export const WALL = 700;
export const FULL = 1000;
/** Per cent of a blow that goes through the hide, and through the soft belly. */
export const HIDE = 14,
  SOFT = 125;
/** How much a point of damage feeds: a plain blow, one made of an element. */
export const PLAIN = 21,
  RICH = 34;
/** Lightning is a snack, embers lie heavy: how filling each element is, per cent. */
export const TASTE: Partial<Record<Element, number>> = { storm: 78, frost: 100, hum: 122, ember: 138 };
/** Ticks he keeps a mouthful before he digests it, how fast that goes, and how much makes him stronger. */
export const HOLD = 150,
  DIGEST = 3,
  STRONGER = 800,
  MOST = 3;
/** Silence after which he goes looking for a sound himself. */
export const SILENCE = 170;
export const PAUSE = [50, 32, 20] as const,
  POWER = [72, 92, 112] as const;
/** The wires pull him about and hold him back; the Core does not. */
export const FORMS = [0, -8, 20, 0] as const;
/** Wires on his back, per cent of a mouthful each of them drinks, and ticks he lives without them. */
export const CORDS = 3;
export const SIPS = 22,
  BARE = 780;
/** Current: half the width of a lit place, the distance between two, ticks from the first light to the stroke. */
export const ARC = 500,
  STEP = 1560,
  WARN = 40;
/** Stones: half their width, ticks in the air, and how near his middle one has to land to meet his head. */
export const STONE = 560,
  DROP = 50,
  HEAD = 2400;
/** What a tick at the Core is worth, what he heals with a whole draught, and how long he can do without. */
export const DRAUGHT = 4,
  HEAL = 130,
  THIRST = 900;
/** Ticks the shell needs to burst; how long the little one waits for its mouthful before it curls up all the same. */
export const BURST_AT = 84;
export const PATIENCE = 560;

export const boss = (level: 0 | 1 | 2, seed: number, heard: number, stage: Mole['stage'] = 0): Mole => ({
  kind: 'mole',
  level,
  stage,
  cords: stage === 1 ? CORDS : 0,
  bare: 0,
  pulled: false,
  thirst: 420,
  nap: 0,
  belly: 0,
  fed: 0,
  gut: 0,
  might: 0,
  heard,
  since: 0,
  wait: 40,
  last: '',
  row: 0,
  up: false,
  seed: (Math.abs(Math.trunc(seed)) % 2147483646) + 1,
});
export const chance = (b: { seed: number }) => (b.seed = (b.seed * 16807) % 2147483647);
export const tell = (w: World, what: Deed, x: number, y = 0, k = 1) => w.events.push({ type: 'boss', what, x, y, k });

/** His belly is up, his teeth are in the wall, or he reels: now every blow counts. */
export const open = (f: Fighter) => (f.state === 'attack' && (f.move === 'gorge' || f.move === 'stuck')) || f.state === 'hit';
/** It has ended without a blow: what was hungry is fed, and sleeps. */
export const tame = (w: World) => !w.winner && (w.boss?.kind === 'mole' ? w.boss.stage === 3 : w.boss?.stage === 2);
/** Under the floor nobody is in his way, and nobody can touch him. */
export const below = (f: Fighter) =>
  f.state === 'attack' &&
  ((f.move === 'sink' && f.t >= def(f).moves.sink.invuln![0]) || (f.move === 'surface' && f.t < def(f).moves.surface.startup));

export function grow(w: World, b: Mole, f: Fighter) {
  b.gut = 0;
  if (b.might >= MOST) return;
  b.might++;
  strength(b, f);
  tell(w, 'grow', f.x, 900, b.might);
}
export const strength = (b: Mole, f: Fighter) => (f.mods.power = POWER[b.level] + FORMS[b.stage] + 10 * b.might);

/** Lit places and stones announce themselves, and a stone does not ask whose head it is. */
export function falling(w: World, f: Fighter) {
  for (const s of w.shots) {
    if (s.owner !== 1 || s.vx || s.wait !== 1) continue;
    tell(w, s.move === 'quake' ? 'stone' : 'arc', s.x);
    if (s.move === 'quake' && Math.abs(s.x - f.x) < HEAD && !below(f) && !open(f) && f.move !== 'shed') {
      jar(w, 105);
      w.boss!.wait = 24;
      tell(w, 'bonk', f.x + f.facing * 1200, 1300);
    }
  }
}
export const lay = (w: World, move: 'current' | 'quake', x: number, wait: number) => {
  const m = def(w.f[1]).moves[move];
  w.shots.push({
    owner: 1,
    x: Math.trunc(x),
    y: 200,
    vx: 0,
    vy: 0,
    r: move === 'quake' ? STONE : ARC,
    life: wait + 7,
    damage: m.damage,
    element: def(w.f[1]).element,
    move,
    hits: 1,
    wait,
  });
  tell(w, move === 'quake' ? 'crumble' : 'spark', Math.trunc(x), 0, wait);
};
/** Tears wires off; without the last one he staggers. */
export function tear(w: World, n: number) {
  const b = w.boss as Mole,
    f = w.f[1];
  if (!b.cords) return false;
  b.cords = Math.max(0, b.cords - n);
  tell(w, 'tear', f.x, 1500, n);
  if (b.cords) return false;
  b.bare = BARE;
  tell(w, 'loose', f.x, 1300);
  return true;
}

/** He is brought out of what he is doing: his bite was turned aside, or came back to him. */
export function jar(w: World, ticks: number) {
  const f = w.f[1];
  if (below(f)) return;
  set(f, 'hit');
  f.stun = ticks;
  f.vx = 0;
  f.armor = 0;
  w.boss!.wait = 16;
}
