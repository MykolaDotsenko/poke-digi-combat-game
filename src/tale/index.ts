import { BEASTS } from '../cast';
import type { Place } from '../lands';
import type { Shot } from './shot';
import type { Level } from '../sim/ai';
import { CAST, type CharId, type Mods } from '../sim/types';

/**
 * The story as data. A chapter is a row of trials with talks between them, of any length.
 * A beast keeps its own chapters in src/cast/<name>/story.ts; a chapter for everybody is a file in this folder.
 */
/** Words for everybody, or different ones for some of the beasts who may be playing. */
export type Text = string | ({ any: string } & Partial<Record<CharId, string>>);
/** Who speaks: the player's beast, the one across the ring, anybody by name, or '' for the teller. */
export type Line = readonly [who: 'me' | 'foe' | CharId | '', text: Text];
export type Talk = readonly Line[];
/** Whom the trial is against: a shadow of yourself, the first or the second of the others in line, or somebody by name. */
export type Foe = 'echo' | 'friend' | 'rival' | CharId;
export interface Trial {
  title: string;
  say: Text;
  foe: Foe;
  level: Level;
  place: Place;
  /** a name of its own for the health bar */ name?: string;
  /** one line about what is unusual, and what it does to the foe or to both */ rule?: string;
  mods?: Partial<Mods>;
  both?: Partial<Mods>;
  wins?: number;
  /** the foe follows rules of his own: src/sim/boss.ts */ boss?: boolean;
  before?: Talk;
  after?: Talk;
}
export interface Chapter {
  /** unique among the chapters a beast can play; kept in saved games, so never rename it */ id: string;
  name: string;
  /** who comes along and speaks, though not on the ring */ guide?: CharId;
  trials: readonly Trial[];
  /** the last talk, and the words on the last page */ farewell?: Talk;
  ending: Text;
  /** the last scene, played by the beasts before that page */ film?: readonly Shot[];
  /** Opens when these are done: 'zivra/road' for a chapter of one beast, 'road' for that chapter of the beast who plays. */ needs?: readonly string[];
  /** what the player reads until then */ hint?: string;
  /** only for these beasts; nobody named = for all */ only?: readonly CharId[];
}

/** Chapters for everybody, in the order of their file names. */
const SHARED = Object.entries(import.meta.glob('./[0-9]*.ts', { eager: true, import: 'default' }) as Record<string, Chapter>)
  .sort(([a], [b]) => (a < b ? -1 : 1))
  .map(([, c]) => c);
export const chaptersOf = (me: CharId): readonly Chapter[] => [
  ...BEASTS[me].chapters,
  ...SHARED.filter((c) => !c.only || c.only.includes(me)),
];
export const chapterOf = (me: CharId, id?: string): Chapter => chaptersOf(me).find((c) => c.id === id) ?? chaptersOf(me)[0];
export const mark = (me: CharId, c: Chapter) => `${me}/${c.id}`;
/** Chapters that a link of its own has opened before their time. */
export const early = new Set<string>();
export const open = (me: CharId, c: Chapter, done: readonly string[]) =>
  early.has(c.id) || (c.needs ?? []).every((n) => done.includes(n.includes('/') ? n : `${me}/${n}`));

export const foeOf = (me: CharId, t: Trial): CharId => {
  const others = CAST.filter((c) => c !== me);
  return t.foe === 'echo' ? me : t.foe === 'friend' ? others[0] : t.foe === 'rival' ? others[1 % others.length] : t.foe;
};
export const read = (t: Text, me: CharId) => (typeof t === 'string' ? t : (t[me] ?? t.any));
/** The first road of a beast: the one every newcomer walks. */
export const roadOf = (c: CharId) => BEASTS[c].chapters[0].trials;
