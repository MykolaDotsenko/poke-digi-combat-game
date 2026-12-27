import type { CharId } from '../sim/types';
import { ECHO } from './land';
import type { HeroId, Level, Quest } from './types';

/** Who may go on the common adventure, and what each brings along. Whatever the country asks for all of them can do; the rest is their own. */
export const HEROES = [
  'siroman',
  'mys',
  'zivra',
  'kordrak',
  'tykhovii',
  'vykhluna',
  'perun',
  'veles',
  'dazhboh',
  'mokosha',
  'svaroh',
  'medobir',
] as const satisfies readonly HeroId[];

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
  /** hundredths of heat, light and burning iron that he feels */ heat: number;
  /** hundredths of the usual time for which the call rings */ ring: number;
  /** nothing touches him in the middle of a dash */ slip: boolean;
  /** every so many ticks of standing still give a little health back; 0 = never */ moss: number;
  /** health in one grain */ bread: number;
  /** what it costs to fall where there is no ground */ fall: number;
  /** every blow of his has the weight that shields give way to */ weighty: boolean;
}
const plain: Gift = {
  run: 106,
  quick: 13,
  call: 'hail',
  leaps: 0,
  lift: 0,
  darts: 1,
  dart: 190,
  glide: 0,
  hurt: 100,
  jolt: 0,
  pull: 0,
  heat: 100,
  ring: 100,
  slip: false,
  moss: 0,
  bread: 4,
  fall: 120,
  weighty: false,
};
export const GIFTS: Record<HeroId, Gift> = {
  // nobody runs longer, and the pack bites with him
  siroman: { ...plain, run: 110, call: 'trick' },
  // a tail is a sail, and everything small comes when she whistles
  mys: { ...plain, quick: 17, glide: 44, pull: 5200, hurt: 110 },
  // two dashes before the ground remembers her, and sparks for whoever is too near
  zivra: { ...plain, quick: 16, darts: 2, dart: 214, jolt: 30 },
  // heavy, but the sky itself gives him a second step
  perun: { ...plain, run: 100, quick: 10, call: 'trick', leaps: 1, lift: 186, hurt: 82 },
  // he was born where stone is soft: the noon warms him, and red iron is a stove bench
  kordrak: { ...plain, run: 98, quick: 10, heat: 0, hurt: 86 },
  // two beats of the wings, and then the air carries him
  tykhovii: { ...plain, run: 104, leaps: 2, lift: 128, glide: 36, hurt: 108 },
  // the longest echo of all, and in a dash she is under whatever comes
  vykhluna: { ...plain, run: 102, quick: 15, ring: 160, slip: true, dart: 204 },
  // where he stops, moss grows, also on wounds
  veles: { ...plain, run: 98, quick: 10, moss: 9, hurt: 90 },
  // whatever he picks up is three times as much, and the sun does not burn its own
  dazhboh: { ...plain, run: 112, quick: 14, bread: 12, heat: 40, jolt: 18 },
  // a thread is tied to her sleeve: she does not fall far, and what is hers comes to her
  mokosha: { ...plain, pull: 3600, fall: 30, quick: 15 },
  // a hammer knows no light blows
  svaroh: { ...plain, run: 94, quick: 9, weighty: true, heat: 50, hurt: 76 },
  // a coat as thick as a wall, honey for whatever hurts, and a swarm that hums along with him and stings
  medobir: { ...plain, run: 96, quick: 8, bread: 8, jolt: 24, hurt: 80 },
};
export const isHero = (c: CharId): c is HeroId => (HEROES as readonly CharId[]).includes(c);
/** Whoever bars the way here. Nobody bars it to himself: then somebody else stands there. */
export const rival = (level: Level, me: CharId): CharId | undefined => {
  const t = level.triggers.find((o) => o.duel);
  return t && (t.duel === me ? t.second : t.duel);
};
/** How long this call hangs in the air. */
export const rings = (q: Quest) => Math.trunc((ECHO * GIFTS[q.hero].ring) / 100);
/** On his feet again, or thrown up by somebody else: the flight begins anew. */
export function fresh(q: Quest) {
  const g = GIFTS[q.hero];
  q.leaps = g.leaps;
  q.darts = g.darts;
  q.sail = false;
}
