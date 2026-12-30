import { tongue, type TongueId } from './audio/tongues';
import type { BossKind } from './quest/types';
import { utter, type Phrase } from './utter';

/** Words of those who are nobody's beast: who of them says which part of a line, and when. Nothing here sounds or draws. */

export interface Part {
  by: TongueId;
  p: Phrase;
  /** seconds from the beginning of the line */ at: number;
  /** which head of the serpent */ head: number;
}
/** A whole line: `p` is all of it in one, for the lips and for whoever wants to know how long it takes. */
export interface Telling {
  parts: Part[];
  p: Phrase;
}
const HEADS = ['heat', 'smoke', 'spark'] as const,
  NAMED = /^(?:А |І )?(Жар|Дим|Іскра) (?:каже|питає)/,
  NAMES = ['Жар', 'Дим', 'Іскра'];
/** Buttons are read with the eyes only. */
const spoken = (text: string) => text.replace(/\{\w+\}/g, '').trim();

/** Three heads share one line: each says for itself what is told of it, and the one that is awake says the rest. */
export function turns(text: string, on: number): { head: number; text: string }[] {
  const out: { head: number; text: string }[] = [];
  for (const s of text.match(/[^.!?…]+[.!?…]*["»”)]*\s*/g) ?? [text]) {
    const name = NAMED.exec(s.trim())?.[1],
      head = name ? NAMES.indexOf(name) : on,
      last = out.at(-1);
    if (last?.head === head) last.text += s;
    else out.push({ head, text: s });
  }
  return out;
}
function join(rows: { by: TongueId; head: number; text: string }[], within: number): Telling {
  const natural = rows.map((r) => utter(r.text, Infinity, tongue(r.by).pace)),
    all = natural.reduce((n, p) => n + p.dur, 0) + 0.14 * (rows.length - 1),
    k = Math.min(1, within / (all || 1)),
    parts: Part[] = [],
    p: Phrase = { dur: 0, sounds: [], words: [], asks: false };
  rows.forEach((r, i) => {
    const q = k < 1 ? utter(r.text, natural[i].dur * k, tongue(r.by).pace) : natural[i],
      at = p.dur + (i ? 0.14 * k : 0);
    parts.push({ by: r.by, head: r.head, p: q, at });
    p.sounds.push(...q.sounds.map((s) => ({ ...s, t: s.t + at })));
    p.words.push(...q.words.map((w) => w + at));
    p.dur = at + q.dur;
    p.asks = q.asks;
  });
  return { parts, p };
}
/** The teller, or one of the stones, has the word. */
export const telling = (text: string, by: 'teller' | 'stone' = 'teller', within = Infinity) =>
  join([{ by, head: 0, text: spoken(text) }], within);
/** Whoever rules here says something; `on` = which head of the serpent is awake. */
export const ruling = (boss: BossKind, text: string, on = 0) =>
  boss === 'serpent'
    ? join(
        turns(spoken(text), on).map((t) => ({ ...t, by: HEADS[t.head] })),
        Infinity,
      )
    : join([{ by: boss, head: 0, text: spoken(text) }], Infinity);

/** How much slower a picture has to go, 0..1, so that the teller can read its lines without panting. */
export function tempo(lines: readonly (readonly [from: number, to: number, text: string])[]) {
  const most = Math.max(0, ...lines.map(([a, b, t]) => telling(t).p.dur / Math.max(0.1, b - a - 0.1)));
  return Math.min(1, 1 / (most * HURRY || 1));
}
/** A line of a film may be read this much quicker than one by the fire. */
const HURRY = 0.88;
