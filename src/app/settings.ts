import { CAST, type CharId } from '../sim/types';
import { PLACES, kept, type Place } from '../lands';
import type { Level } from '../sim/ai';
import type { Keys } from '../ui/input';
import type { Ground } from '../sim/hazard';
import type { HeroId, Saved } from '../quest';
import { chapterOf } from '../tale';
import { SAGA_IDS, type SagaId } from '../audio/sagas';

/** Settings and progress: what a newcomer gets, what the last visit left, how it is kept. */

export type Mode = 'road' | 'waves' | 'cpu' | 'duo' | 'train';
export type Stage = 0 | 1 | 2 | 3;
/** Settings and progress, as a newcomer gets them. */
const FRESH = {
  me: 'zivra' as CharId,
  foe: 'kordrak' as CharId,
  /** stage of growth each side fights in: 0 = cub, 1 = fighter, 2 = nanotech, 3 = divine */
  stage: { me: 1, foe: 1 } as Record<'me' | 'foe', Stage>,
  mode: 'road' as Mode,
  place: 'temple' as Place | 'random',
  level: 1 as Level,
  music: true,
  /** what plays in the fights: the themes of the arenas, those and the long songs in turn, or one song only */ song: 'mix' as
    'mix' | 'own' | SagaId,
  /** which of its songs an arena plays next */ turn: 0,
  sfx: true,
  /** the teller reads aloud */ teller: true,
  shake: !matchMedia('(prefers-reduced-motion:reduce)').matches,
  keys: null as Keys | null,
  hazards: true,
  met: {} as Partial<Record<Ground, number>>,
  taught: false,
  /** the opening has been seen */ told: false,
  /** which telling of the legend has been heard: 2 = the one with the serpent */ heard: 0,
  fights: 0,
  record: 0,
  gfx: 'auto' as 'auto' | 'peak' | 'high' | 'low',
  slow: 0,
  done: [] as string[],
  /** the adventure: how far each mission has been walked, by `hero/mission` */ quest: {} as Record<string, Saved>,
  /** who went out last */ hero: 'siroman' as HeroId,
  chapter: {} as Partial<Record<CharId, string>>,
  trip: null as null | {
    kind: 'road' | 'waves';
    chapter?: string;
    at: number;
    picks: string[];
    hp?: number;
    falls?: number;
    me: CharId;
    level: Level;
  },
};
/** Brings back what the last visit left behind. */
function recall(cfg: typeof FRESH) {
  try {
    Object.assign(cfg, JSON.parse(localStorage.getItem('riftfang') ?? '{}'));
    // The adventure used to be the wolf's alone.
    cfg.quest = Object.fromEntries(Object.entries(cfg.quest).map(([k, v]) => [k.includes('/') ? k : `siroman/${k}`, v]));
    // Older versions knew one road for each beast and kept a list of those who had walked it.
    const old = cfg as { crowned?: string[] };
    for (const c of old.crowned ?? []) if (!cfg.done.includes(`${c}/road`)) cfg.done.push(`${c}/road`);
    delete old.crowned;
  } catch {
    /* storage may be blocked */
  }
  // What was saved may name a beast or an arena that this version does not have.
  for (const k of ['me', 'foe'] as const) if (!CAST.includes(cfg[k])) cfg[k] = CAST[k === 'me' ? 0 : 1];
  if (cfg.song !== 'mix' && cfg.song !== 'own' && !SAGA_IDS.includes(cfg.song)) cfg.song = 'mix';
  const was = cfg.stage as Partial<typeof cfg.stage> | undefined,
    grown = (n: unknown): Stage => (n === 0 || n === 2 || n === 3 ? n : 1);
  cfg.stage = { me: grown(was?.me), foe: grown(was?.foe) };
  if (cfg.place !== 'random' && !PLACES.includes(cfg.place)) cfg.place = PLACES[0];
  if (
    cfg.trip &&
    (!CAST.includes(cfg.trip.me) || (cfg.trip.kind === 'road' && !chapterOf(cfg.trip.me, cfg.trip.chapter).trials[cfg.trip.at]))
  )
    cfg.trip = null;
  return cfg;
}
/** What this player has chosen and reached; `save` keeps it for the next visit. */
export const cfg = recall({ ...FRESH });
const settle = () => (kept.owl = cfg.done.some((d) => d.endsWith('/shrine')));
settle();
/** What the player has chosen, as long as the adventure borrows some of the settings for a fight of its own. */
let own: Partial<typeof cfg> = {};
export function borrow(now: Partial<typeof cfg>) {
  own = Object.fromEntries(Object.keys(now).map((k) => [k, (own as Record<string, unknown>)[k] ?? cfg[k as keyof typeof cfg]]));
  Object.assign(cfg, now);
}
export function giveBack() {
  Object.assign(cfg, own);
  own = {};
}
export const save = () => {
  settle();
  try {
    localStorage.setItem('riftfang', JSON.stringify({ ...cfg, ...own }));
  } catch {
    /* fine without it */
  }
};
