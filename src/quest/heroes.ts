import type { CharId } from '../sim/types';
import type { HeroId, Level, Quest } from './types';

/** Who may go on the common adventure, and what each brings along. Whatever the country asks for all of them can do; the rest is their own. */
export const HEROES = ['siroman', 'mys', 'zivra', 'perun'] as const satisfies readonly HeroId[];

/** Ticks from the press until the call is heard, and until one may walk again. */
export const HAIL = 13,
  HAILED = 30;
export interface Gift {
  /** top speed and how fast he gets there, thousandths of a metre in a tick */ run: number;
  quick: number;
  /** the call: one of the moves of the ring, or a breath and a cry of its own */ call: 'trick' | 'hail';
  /** leaps in the air after the first one, and how high */ leaps: number;
  lift: number;
  /** dashes in one flight, and their speed */ darts: number;
  dart: number;
  /** with the jump pressed again and held he falls no faster than this; 0 = like a stone */ glide: number;
  /** hundredths of a blow that he feels */ hurt: number;
  /** what the call does to those who stand near, and how far it reaches */ jolt: number;
  /** from how far grains come by themselves while the call rings */ pull: number;
}
const plain: Gift = { run: 106, quick: 13, call: 'hail', leaps: 0, lift: 0, darts: 1, dart: 190, glide: 0, hurt: 100, jolt: 0, pull: 0 };
export const GIFTS: Record<HeroId, Gift> = {
  // nobody runs longer, and the pack bites with him
  siroman: { ...plain, run: 110, call: 'trick' },
  // a tail is a sail, and everything small comes when she whistles
  mys: { ...plain, quick: 17, glide: 44, pull: 5200, hurt: 110 },
  // two dashes before the ground remembers her, and sparks for whoever is too near
  zivra: { ...plain, quick: 16, darts: 2, dart: 214, jolt: 30 },
  // heavy, but the sky itself gives him a second step
  perun: { ...plain, run: 100, quick: 10, call: 'trick', leaps: 1, lift: 186, hurt: 82 },
};
export const isHero = (c: CharId): c is HeroId => (HEROES as readonly CharId[]).includes(c);
/** Whoever bars the way here. Nobody bars it to himself: then somebody else stands there. */
export const rival = (level: Level, me: CharId): CharId | undefined => {
  const t = level.triggers.find((o) => o.duel);
  return t && (t.duel === me ? t.second : t.duel);
};
/** On his feet again, or thrown up by somebody else: the flight begins anew. */
export function fresh(q: Quest) {
  const g = GIFTS[q.hero];
  q.leaps = g.leaps;
  q.darts = g.darts;
  q.sail = false;
}
