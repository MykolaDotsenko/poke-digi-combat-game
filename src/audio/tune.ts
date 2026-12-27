import type { Piece } from './kit';

/** a rest */
export const _ = 99;

export interface Tune {
  bpm: number;
  /** the pulse under everything */
  beat: 'four' | 'break' | 'forge' | 'split' | 'war';
  lead: 'saw' | 'reed' | 'bell' | 'acid';
  guitar: boolean;
  metal: Piece;
  /** pitch classes the bass may walk on */
  scale: number[];
  /** bass line in scale steps above the root of the bar, two bars; `_` is silence */
  riff: number[][];
  root: number[];
  chord: number[][];
  hook: number[][];
}
