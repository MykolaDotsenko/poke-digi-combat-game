import type { CharId } from '../../sim/types';
import type { Level } from '../../quest';

/** Words of the adventure. The country itself is in src/quest/levels, by the same name. */

/** `she` = whoever rules this country and is nobody's beast. */
export type Voice = 'me' | 'she' | CharId | '';
export type Words = readonly (readonly [who: Voice, text: string])[];
/** What is said on the way; `keys` are names of buttons that stand in the text as {jump}. */
export interface Aside {
  who?: Voice;
  text: string;
  /** a hint about the buttons rather than a word */ hint?: boolean;
}
export interface Riddle {
  ask: string;
  answers: readonly [string, string, string];
}
export interface Script {
  level: Level;
  n: number;
  name: string;
  /** two lines under the name on the page of chapters */ about: string;
  boss: string;
  /** what one comes back to, in the genitive: «чекає біля …»; a stone woman if nothing is said */ shelter?: string;
  /** where a feather that nobody has found still is */ lost: string;
  /** what he says when a sign has been given; the empty name stands for all others */ signs: Record<string, string>;
  /** whoever has won the duel in his place */ beaten: Aside;
  /** where the camera stands while these words are said, metres */ near?: Record<string, { x: number; z: number; y?: number }>;
  talks: Record<string, Words>;
  asides: Record<string, Aside>;
  /** what each stone woman remembers */ babas: readonly string[];
  /** what a golden feather has seen */ feathers: readonly string[];
  riddles: readonly Riddle[];
  /** what she says when the answer is right and when it is not */ right: string;
  wrong: string;
  /** before she falls quiet, and when spring is here */ peace: Words;
  spring: Words;
  /** the last page */ ending: string;
  next: string;
}
