import { CONSONANTS, VOWELS, letters, stress } from './audio/chant';

/**
 * How a line is spoken: letters become syllables with a time of their own. The voice, the lips and the words on the page all
 * read this one plan, so none of them can run ahead of the others. Nothing here sounds or draws.
 */

/** One letter in the mouth. */
export interface Syllable {
  /** seconds from the first breath */ t: number;
  dur: number;
  /** the letter that is sounded */ c: string;
  /** 0..1: how much weight it carries */ loud: number;
}
export interface Phrase {
  /** seconds until the last lip has closed */ dur: number;
  sounds: Syllable[];
  /** when each written word begins; one entry for everything between two spaces */
  words: number[];
  /** it asks: the end goes up */ asks: boolean;
}
/** What the lips do: `open` 0..1, `round` -1 drawn wide … 1 pursed, `weight` 0..1 = the stress that lifts a brow. */
export interface Lips {
  open: number;
  round: number;
  weight: number;
}

const VOWEL = 0.092,
  HELD = 0.142,
  LAST = 0.17,
  /** nobody can talk faster than this, whatever little time there is */ RUSH = 0.6;

/** `within` = seconds there are for it; a long line is spoken faster. `pace` = how much slower than others this one likes to speak. */
export function utter(text: string, within = Infinity, pace = 1): Phrase {
  const sounds: Syllable[] = [],
    words: number[] = [];
  let t = 0;
  for (const w of text.trim().split(/\s+/)) {
    words.push(t);
    const l = letters(w),
      top = stress(l),
      ends = /[.!?…:;]["»”)]*$/.test(w),
      rests = /[,–—-]["»”)]*$/.test(w) || !l.length,
      final = l.reduce((at, c, i) => (c in VOWELS ? i : at), -1);
    l.forEach((c, i) => {
      const v = c in VOWELS,
        dur = v ? (ends && i === final ? LAST : i === top && l.length > 2 ? HELD : VOWEL) : CONSONANTS[c].dur * 0.72;
      sounds.push({ t, dur, c, loud: v ? (i === top ? 1 : 0.74) : CONSONANTS[c].v });
      t += dur;
    });
    t += ends ? 0.24 : rests ? 0.13 : l.length ? 0.018 : 0;
  }
  const last = sounds.at(-1),
    end = last ? last.t + last.dur + 0.06 : 0,
    k = Math.max(RUSH, Math.min(pace, within / (end || 1)));
  for (const s of sounds) {
    s.t *= k;
    s.dur *= k;
  }
  return { dur: end * k, sounds, words: words.map((w) => w * k), asks: /\?["»”)]*$/.test(text.trim()) };
}

const SHAPES: Record<string, readonly [open: number, round: number]> = {
  а: [1, 0], о: [0.74, 0.8], у: [0.36, 1], е: [0.68, -0.4], и: [0.46, -0.55], і: [0.34, -0.9],
  м: [0, 0], б: [0, 0.1], п: [0, 0.1], в: [0.07, 0.25], ф: [0.07, -0.1],
  ш: [0.17, 0.55], ж: [0.17, 0.55], й: [0.22, -0.6], л: [0.3, 0], р: [0.27, 0], к: [0.26, 0], г: [0.3, 0], ґ: [0.26, 0], х: [0.3, 0],
}; // prettier-ignore
const REST: readonly [number, number] = [0.14, -0.25];
/** Lips that touch: they may not be hurried over, or an “m” turns into a mumble. */
export const SHUT = new Set(['м', 'б', 'п', 'в', 'ф']);

const soft = (x: number) => x * x * (3 - 2 * x);
/** The lips `t` seconds after the first breath. They are always a little ahead of what is heard, as with everybody. */
export function lipsAt({ sounds, dur }: Phrase, t: number, out: Lips = { open: 0, round: 0, weight: 0 }): Lips {
  out.open = out.round = out.weight = 0;
  t += 0.03;
  if (t < -0.06 || t > dur + 0.06 || !sounds.length) return out;
  // the sound that has reached its shape last, and the next one that will
  let i = -1;
  while (i + 1 < sounds.length && middle(sounds[i + 1])[0] <= t) i++;
  const a = i < 0 ? undefined : sounds[i],
    b = sounds[i + 1],
    [, off] = a ? middle(a) : [0, sounds[0].t - 0.06],
    pa = a ? shape(sounds, i) : [0, 0],
    from = a ? a.loud : 0;
  if (t <= off) return Object.assign(out, { open: pa[0], round: pa[1], weight: heavy(a, from) });
  // in a pause between two words the mouth comes to rest and opens again
  const gap = a && (!b || b.t - (a.t + a.dur) > 0.09),
    pause = gap ? a.t + a.dur + 0.05 : 0;
  if (gap && t < pause) return mix(out, pa, [0, 0], (t - off) / (pause - off), heavy(a, from), 0);
  if (!b) return out;
  const start = gap ? Math.max(pause, b.t - 0.06) : off,
    pb = shape(sounds, i + 1),
    till = middle(b)[0];
  return mix(out, gap ? [0, 0] : pa, pb, (t - start) / Math.max(0.001, till - start), gap ? 0 : heavy(a, from), heavy(b, b.loud));
}
const heavy = (s: Syllable | undefined, loud: number) => (s && s.c in VOWELS && loud > 0.9 ? 1 : 0);
/** A vowel is held for a while, a consonant only touched; lips that close stay closed for a moment. */
const middle = ({ t, dur, c }: Syllable) =>
  c in VOWELS ? [t + dur * 0.38, t + dur * 0.72] : SHUT.has(c) ? [t + dur * 0.3, t + dur * 0.75] : [t + dur * 0.5, t + dur * 0.5];
function shape(sounds: readonly Syllable[], i: number): [number, number] {
  const { c, loud } = sounds[i],
    [open, round] = SHAPES[c] ?? REST;
  if (c in VOWELS) return [open * (0.55 + 0.45 * loud), round];
  if (SHUT.has(c)) return [open, round];
  // the tongue works behind the teeth, the jaw hardly notices: it stays near the vowels on both sides
  const near = (s?: Syllable) => (s && s.c in VOWELS ? s.c : undefined),
    a = near(sounds[i - 1]),
    b = near(sounds[i + 1]),
    least = Math.min(...[a, b].map((v) => (v ? SHAPES[v][0] : 0.5)));
  return [Math.max(open, least * 0.45), round * 0.5 + (b ? SHAPES[b][1] * 0.5 : 0)];
}
function mix(out: Lips, a: readonly number[], b: readonly number[], k: number, wa: number, wb: number) {
  const s = soft(Math.max(0, Math.min(1, k)));
  out.open = a[0] + (b[0] - a[0]) * s;
  out.round = a[1] + (b[1] - a[1]) * s;
  out.weight = wa + (wb - wa) * s;
  return out;
}
