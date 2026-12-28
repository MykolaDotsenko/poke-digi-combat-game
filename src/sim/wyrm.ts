import type { Fighter, World } from './types';
import { DEN } from './constants';
import { set } from './state';

/**
 * Nenaid: one serpent, three heads, and each of them hungry for something else. The fighter across the ring is always the head
 * whose turn it is; the other two wait over the sea. His scales turn most of a blow aside. What hurts is what comes after his own:
 * a neck stretched out too far, teeth stuck in the stone, a throat that has choked.
 *
 * Hush eats songs: without them no string of blows holds together. Blank eats letters: whoever has lost his whole name cannot call
 * on his element. Gloom eats light, and strength runs out in the dark. A head that is beaten is not cut off: it is put on a chain.
 * Harnessed they come back all at once, and at the very end he bites off the two letters that made him what he was.
 */
export interface Wyrm {
  kind: 'wyrm';
  level: 0 | 1 | 2;
  /** 0 = the three come one by one, 1 = all in one harness, 2 = he lies at the edge and has nothing left to bite */ stage: 0 | 1 | 2;
  /** whose turn it is, and what is left of each */ head: 0 | 1 | 2;
  heads: { hp: number; held: boolean }[];
  /** strength of one head at the beginning */ full: number;
  /** the side of the ring he looks in from; the place a move is aimed at */ side: 1 | -1;
  mark: number;
  /** attacks left until the next head has its turn */ turns: number;
  wait: number;
  last: string;
  /** every head on the chain makes the others hungrier */ might: number;
  /** ticks the songs are gone; letters bitten out of the name; ticks of darkness */ mute: number;
  lost: number;
  dark: number;
  /** what his open throat has already had to take this time */ sore: number;
  /** how often he has tried to get away */ dives: number;
  nap: number;
  seed: number;
}
export const HUSH = 0,
  BLANK = 1,
  GLOOM = 2;
/** Bites that make a name disappear. */
export const LETTERS = 4;
export const SILENT = 540,
  NIGHT = 480;
/** Per cent of a blow that goes through the scales, and through what lies open. */
export const SCALES = 28,
  SORE = 118;
/** What a breath can take in the throat before he chokes on it. */
export const CHOKE = 90;
export const REST = [48, 34, 24] as const,
  BITE = [70, 90, 108] as const,
  TURNS = [2, 2, 3] as const;
/** Where a waiting head hangs: height, and distance from the player. */
export const HOVER = 1650,
  AWAY = 2900;
/** The farthest a head draws back, and the height it vanishes to. */
export const OUT = 6400,
  UP = 4300;
/** Another head that falls on a marked place: half its width, ticks from the shadow to the teeth. */
export const POUND = 780,
  SHADOW = 48;
export const GOB = 470;
export const PATIENCE = 600;

export const wyrm = (level: 0 | 1 | 2, seed: number, hp: number, stage: 0 | 1): Wyrm => {
  const full = Math.trunc(hp / 3);
  return {
    kind: 'wyrm',
    level,
    stage,
    head: 0,
    heads: [0, 1, 2].map(() => ({ hp: full, held: stage === 1 })),
    full,
    side: 1,
    mark: 0,
    turns: TURNS[level],
    wait: 30,
    last: '',
    might: 0,
    mute: 0,
    lost: 0,
    dark: 0,
    sore: 0,
    dives: 0,
    nap: 0,
    seed: (Math.abs(Math.trunc(seed)) % 2147483646) + 1,
  };
};
export const wyrmOf = (w: World) => (w.boss?.kind === 'wyrm' ? w.boss : undefined);
export const temper = (b: Wyrm, f: Fighter) => (f.mods.power = BITE[b.level] + 7 * b.might + (b.stage ? 6 : 0));

/** Teeth in the stone, a neck that has reached too far, a throat that has choked: now a blow is a blow. */
export const bared = (f: Fighter) =>
  f.state === 'hit' ||
  (f.state === 'attack' &&
    (f.move === 'stuck' ||
      f.move === 'yank' ||
      ((f.move === 'lunge' || f.move === 'twin') && f.t > 50) ||
      (f.move === 'slam' && f.t > 64) ||
      (f.move === 'sweep' && f.t > 108)));
/** He draws breath or swallows the light, and can be made to choke on it. */
export const gulping = (f: Fighter) => f.state === 'attack' && ((f.move === 'gasp' && f.t < 92) || (f.move === 'dusk' && f.t < 84));
/** A name with no letters left calls nothing. */
export const nameless = (w: World) => (wyrmOf(w)?.lost ?? 0) >= LETTERS;

/** Brings a head towards a place, the faster the farther. */
export function reach(f: Fighter, x: number, y: number, ease = 7, most = 260) {
  const go = (d: number) => (Math.abs(d) < ease ? d : Math.max(-most, Math.min(most, Math.trunc(d / ease))));
  f.x += go(Math.trunc(x) - f.x);
  f.y = Math.max(0, f.y + go(Math.trunc(y) - f.y));
}
export const berth = (x: number) => Math.max(-DEN - 700, Math.min(DEN + 700, x));

/** What a tick does to a neck: no weight, no steps; moves run on and end. */
export function coil(f: Fighter, total: number) {
  f.t++;
  if (f.state === 'hit') {
    f.y = Math.max(0, f.y - 90);
    if (f.t < f.stun) return;
    f.combo = f.comboDamage = 0;
    set(f, 'idle');
  } else if (f.state === 'attack' && f.t >= total) set(f, 'idle');
  else if (f.state === 'ko') f.y = Math.max(0, f.y - 70);
}
