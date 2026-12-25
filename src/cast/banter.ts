import type { CharId } from '../sim/types';

/** How the match goes for somebody. */
export type Standing = 'behind' | 'ahead' | 'even';

/** Two lines before a fight: the opening and the answer. */
export type Exchange = readonly [open: string, answer: string];

/**
 * What a beast says outside of its story. Everything but `meet` works against anybody, so a new beast can talk to all
 * the others from its first day; pairs that know each other get words of their own.
 */
export interface Banter {
  /** it opens, that one answers; under its own name stands the talk with a twin or an echo */
  meet: Partial<Record<CharId, readonly Exchange[]>>;
  /** the same between two young ones */ play: Partial<Record<CharId, readonly Exchange[]>>;
  /** grown, before a young one */ small: Exchange;
  /** young, before a grown one */ big: Exchange;
  /** grown, before its own childhood: it opens, the young one answers */ past: Exchange;
  /** Once more: whoever lost opens, whoever won answers. */
  again: { lost: readonly string[]; won: readonly string[]; youngLost: string; youngWon: string };
  /** Between two rounds, a breath each: it has lost the last one, has won it, or everything is still open. */
  between: Record<Standing, readonly string[]>;
  /** the same from a young one */ young: Record<Standing, readonly string[]>;
  /** after a victory */
  win: {
    over: Partial<Record<CharId, readonly string[]>>;
    /** over somebody it has no words for */ any: string;
    /** over a young one */ small: string;
    /** without a scratch */ clean: string;
    /** by a hair */ close: string;
    /** said by the young one */ young: readonly string[];
  };
}
