import type { Banter } from './banter';
import type { Kid } from './kid';
import type { Chapter } from '../tale';
import type { Place } from '../lands';
import type { Str } from '../sim/strings';
import type { Score } from '../sim/finale';
import type { Doom } from '../sim/doom';
import type { CharDef, Move } from '../sim/types';

export interface Stage {
  name: string;
  when: string;
}
/** One key of a throw, see sim/grip.ts. */
export interface Key {
  t: number;
  d: number;
  y: number;
  a: number;
  own: number;
}

/**
 * Everything the game knows about one fighter. A new beast is one such file in this folder, one name in CAST (sim/types.ts),
 * one line in index.ts and three sculpts in assets/models. Its `kin` lends it a skeleton of movements, sounds and armour;
 * whatever should differ is added to the tables of the renderer and the mixer under the beast's own name.
 */
export interface Beast {
  name: string;
  /** accusative, for “play as …” */ whom: string;
  title: string;
  color: string;
  home: Place;
  /** One of the three who hold a piece of the Core: the true ending waits for all of them. */
  splinter?: boolean;
  stats: [number, number, number];
  /** paths inside a 48 × 48 picture */ emblem: string;
  /** what a player should know first */ hint: string;
  /** Names of the sculpts in assets/models. A beast without a sculpt of its own nanotech stage may name its body twice. */
  sculpt: { body: string; nano: string; cub: string; /** only if the divine stage has a body of its own */ divine?: string };
  def: CharDef;
  /** the first stage as a fighter */ cub: Kid;
  strings: readonly Str[];
  /** super strikes; `epic` takes the whole meter, how it looks stands in its epic.ts */ great: Record<'super' | 'comet', string> & {
    epic?: string;
  };
  /** name of the finale */ last: string;
  grab: { path: readonly Key[]; score: Score };
  finale: Score;
  /** what it may do to one it has beaten, see sim/doom.ts; how it looks stands in its doom.ts */ doom?: Doom;
  dex: { home: string; mind: string; habit: string; stages: [Stage, Stage, Stage, Stage] };
  /** what it says before and after a free fight */ banter: Banter;
  vow: string;
  /** the first one is the road every newcomer walks */ chapters: readonly Chapter[];
}

/** Height of the hips of a standing beast, in thousandths of a metre. */
export const HIP = 1100;
export const m = (id: string, o: Omit<Move, 'id'>): [string, Move] => [id, { id, ...o }];
/** The greatest strike of a grown beast. What it does not say is the same for all of them. */
export const epic = (
  o: Pick<Move, 'startup' | 'active' | 'recovery' | 'damage' | 'box' | 'multi'> & { last: NonNullable<Move['last']> } & Partial<Move>,
): [string, Move] =>
  m('epic', {
    hitstun: 40,
    blockstun: 20,
    push: 4,
    level: 'mid',
    hitstop: 4,
    cost: 1000,
    invuln: [0, o.startup + o.active],
    ...o,
    last: { hitstop: 18, heavy: true, ...o.last },
  });
export const SPECIALS = ['shot', 'rush', 'rise', 'trick', 'finale', 'super'] as const;
