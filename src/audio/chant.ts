/**
 * How a name is sung: letters become movements of a mouth. Nothing here makes a sound, it is only the plan;
 * herald.ts plays it. Ukrainian is written as it is spoken, so any new beast can be called by its name at once.
 */

/** Three resonances of the mouth, in hertz. */
type Mouth = readonly [number, number, number];
export interface Plan {
  /** seconds */ dur: number;
  mouth: { t: number; f: Mouth }[];
  /** loudness of the voice, 0..1 */
  level: { t: number; v: number }[];
  /** halftones above the root */
  pitch: { t: number; n: number }[];
  /** breath between the teeth and at the lips */
  noise: { t: number; dur: number; f: number; q: number; vol: number }[];
  /** where the stressed vowel begins and ends */
  peak: [number, number];
}

export const VOWELS: Record<string, Mouth> = {
  а: [720, 1160, 2500],
  о: [470, 830, 2400],
  у: [330, 660, 2300],
  е: [540, 1650, 2450],
  и: [400, 1700, 2500],
  і: [290, 2150, 2900],
};
const SOFT: Record<string, string> = { я: 'йа', ю: 'йу', є: 'йе', ї: 'йі', щ: 'шч', ц: 'тс', ч: 'тш' };
interface Consonant {
  /** where the mouth is */ f: Mouth;
  dur: number;
  /** voice that remains */ v: number;
  /** air: pitch, sharpness, loudness; a `stop` lets it out at once after a silence */
  air?: readonly [number, number, number];
  stop?: boolean;
  /** the tongue flutters */ roll?: boolean;
}
const LIPS: Mouth = [290, 760, 2250],
  TEETH: Mouth = [300, 1650, 2650],
  BACK: Mouth = [300, 1900, 2250];
export const CONSONANTS: Record<string, Consonant> = {
  п: { f: LIPS, dur: 0.07, v: 0, air: [900, 0.9, 0.5], stop: true },
  б: { f: LIPS, dur: 0.065, v: 0.14, air: [700, 0.9, 0.32], stop: true },
  т: { f: TEETH, dur: 0.07, v: 0, air: [4200, 1.1, 0.5], stop: true },
  д: { f: TEETH, dur: 0.06, v: 0.14, air: [3300, 1.1, 0.34], stop: true },
  к: { f: BACK, dur: 0.075, v: 0, air: [1900, 2.2, 0.75], stop: true },
  ґ: { f: BACK, dur: 0.065, v: 0.14, air: [1700, 2.2, 0.45], stop: true },
  с: { f: TEETH, dur: 0.1, v: 0, air: [6400, 1.6, 0.42] },
  з: { f: TEETH, dur: 0.1, v: 0.34, air: [5800, 1.6, 0.34] },
  ш: { f: BACK, dur: 0.1, v: 0, air: [2900, 1.8, 0.5] },
  ж: { f: BACK, dur: 0.1, v: 0.34, air: [2600, 1.8, 0.4] },
  х: { f: BACK, dur: 0.1, v: 0, air: [1500, 1.6, 0.62] },
  г: { f: BACK, dur: 0.075, v: 0.38, air: [1050, 0.9, 0.4] },
  ф: { f: LIPS, dur: 0.09, v: 0, air: [4800, 0.6, 0.24] },
  в: { f: LIPS, dur: 0.075, v: 0.5 },
  м: { f: [250, 950, 2200], dur: 0.09, v: 0.42 },
  н: { f: [250, 1450, 2400], dur: 0.085, v: 0.42 },
  л: { f: [360, 1050, 2650], dur: 0.08, v: 0.6 },
  й: { f: VOWELS.і, dur: 0.07, v: 0.75 },
  р: { f: [450, 1300, 1950], dur: 0.115, v: 0.8, roll: true },
};

/** Letters that are really sounded, in order. */
export const letters = (name: string) =>
  [...name.toLowerCase()]
    .map((c) => SOFT[c] ?? c)
    .join('')
    .split('')
    .filter((c) => c in VOWELS || c in CONSONANTS);
/** Which vowel is held: the last but one, or the last if a consonant closes the name; “-ик” never takes it. */
export function stress(l: readonly string[]) {
  const v = l.flatMap((c, i) => (c in VOWELS ? [i] : [])),
    open = l.at(-1)! in VOWELS || l.slice(-2).join('') === 'ик';
  return v.length < 2 ? (v[0] ?? -1) : v[v.length - (open ? 2 : 1)];
}

/** `slow` stretches the vowels: 1 for a call, 2 for a long cry. */
export function chant(name: string, slow = 1): Plan | undefined {
  const l = letters(name.split(/\s+/).slice(0, 2).join('')).slice(0, 14),
    top = stress(l);
  if (top < 0) return;
  const p: Plan = { dur: 0, mouth: [], level: [{ t: 0, v: 0 }], pitch: [], noise: [], peak: [0, 0] };
  // two words still have to fit into one breath, and the held vowel is the last to be cut
  const breath = Math.min(1, 10 / l.length);
  let t = 0.01;
  l.forEach((c, i) => {
    const s = CONSONANTS[c];
    if (s) {
      const { air } = s,
        dur = s.dur * breath;
      p.mouth.push({ t: t + dur * 0.5, f: s.f });
      if (s.roll)
        for (const [k, v] of [[0.12, 0.7], [0.3, 0.12], [0.46, 0.75], [0.64, 0.12], [0.82, 0.8]]) p.level.push({ t: t + dur * k, v }); // prettier-ignore
      else p.level.push({ t: t + dur * 0.3, v: s.v }, { t: t + dur * 0.85, v: s.v });
      if (air) p.noise.push({ t: s.stop ? t + dur * 0.72 : t, dur: s.stop ? 0.035 : dur * 1.15, f: air[0], q: air[1], vol: air[2] });
      t += dur;
      return;
    }
    const held = i === top,
      after = i > top,
      last = !l.slice(i + 1).some((x) => x in VOWELS),
      dur = (held ? (last ? 0.62 : 0.46) : last ? 0.34 : 0.15) * (held || last ? slow : 1) * (held ? Math.max(breath, 0.88) : breath),
      f = VOWELS[c];
    p.mouth.push({ t: t + 0.045, f }, { t: t + dur - 0.02, f });
    p.level.push({ t: t + 0.04, v: held ? 1 : 0.78 }, { t: t + dur * (last ? 0.55 : 0.92), v: held ? 0.95 : 0.7 });
    if (held) {
      p.peak = [t, t + dur];
      // up to the fifth from below, and if nothing follows, the fall is a part of the same vowel
      p.pitch.push({ t, n: 4 }, { t: t + 0.1, n: 7 }, { t: t + dur * 0.62, n: 7.1 }, { t: t + dur, n: last ? 0 : 5 });
    } else p.pitch.push({ t, n: after ? 2 : 0 }, { t: t + dur, n: after ? -5 : 0.4 });
    t += dur;
    if (last) p.level.push({ t, v: l.length > i + 1 ? 0.4 : 0 });
  });
  p.level.push({ t: t + 0.06, v: 0 });
  p.dur = t + 0.06;
  return p;
}
