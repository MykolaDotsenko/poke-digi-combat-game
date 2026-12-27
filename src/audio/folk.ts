import { TAU, add, build, carve, hall, noise, pass, rnd, shape, sr, throats, wave, type Wave } from './kit';

/**
 * Strings, skins and throats of the old songs. Every one of them is computed once, like the drums in `kit.ts`: a plucked string is a
 * burst of noise that runs round and round in a loop as long as one wave.
 */

/** Plucked and struck strings are made at three heights, so that none has to be stretched too far. */
export type Plucked = 'gusli' | 'harp' | 'cymbals';
export const HEIGHTS = [50, 62, 74] as const;
export type Skin = 'bodhran' | 'rim' | 'buben' | 'stomp' | 'shaker' | 'jaw' | 'girls' | 'women' | 'men';
export type Timbre = Skin | `${Plucked}${(typeof HEIGHTS)[number]}`;

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
/** One string: `soft` = how dull the finger is, `keep` = how long it rings, `at` = where it is touched. */
function string(f: number, sec: number, soft: number, keep: number, at: number): Wave {
  const n = sr / f - 0.5,
    d = Math.floor(n),
    part = n - d,
    z = new Float32Array(d + 1),
    out = new Float32Array(Math.floor(sec * sr));
  let lp = 0;
  for (let i = 0; i <= d; i++) {
    lp += (rnd() - lp) * soft;
    z[i] = lp;
  }
  // a string touched near its end has no waves with a knot there
  const comb = Math.max(1, Math.floor(d * at)),
    dry = z.slice();
  for (let i = 0; i <= d; i++) z[i] = dry[i] - dry[(i + d + 1 - comb) % (d + 1)];
  const g = 10 ** (-3 / (f * keep));
  let k = 0,
    was = 0;
  for (let i = 0; i < out.length; i++) {
    const a = z[k],
      b = z[(k + 1) % (d + 1)],
      v = a + (b - a) * (1 - part);
    out[i] = a;
    z[k] = (v * 0.5 + was * 0.5) * g;
    was = v;
    k = (k + 1) % (d + 1);
  }
  return out;
}
const KNOCK = (sec: number, f: number, k: number) => shape(pass(noise(sec), 'band', f, 1.1), (v, t) => v * Math.exp(-t * k));
const PLUCK: Record<Plucked, (f: number) => Wave[]> = {
  // wing-shaped, held on the knees; every note is two strings that do not quite agree
  gusli: (f) =>
    [0, 1].map((e) => {
      const a = string(f * (1 + e * 0.0012), 2.1, 0.5, 4.2, 0.17);
      add(a, string(f * 0.9984, 2.1, 0.42, 3.8, 0.23), 0.7);
      add(a, KNOCK(0.03, 1900, 150), 0.16);
      return hall(pass(a, 'high', f * 0.7), 1.1, 0.55, e);
    }),
  harp: (f) =>
    [0, 1].map((e) => {
      const a = string(f * (1 + e * 0.0006), 2.6, 0.2, 3.4, 0.42);
      add(
        a,
        wave(2.6, (t) => Math.sin(TAU * f * t) * Math.exp(-t * 1.9) * Math.min(1, t * 400)),
        0.12,
      );
      return hall(a, 1.6, 0.8, e);
    }),
  // hammers of wood on courses of wire
  cymbals: (f) =>
    [0, 1].map((e) => {
      const a = string(f * (1 + e * 0.0016), 1.5, 0.85, 3, 0.09);
      for (const k of [0.997, 1.0024]) add(a, string(f * k, 1.5, 0.8, 2.7, 0.11), 0.6);
      add(a, KNOCK(0.02, 3400, 240), 0.35);
      return hall(pass(a, 'high', f * 0.8), 0.9, 0.5, e);
    }),
};
const skin = (sec: number, low: number, drop: number, fade: number, slap: number, tone: number) => {
  let ph = 0;
  const a = wave(sec, (t) => {
    ph += (low + drop * Math.exp(-t * 30)) / sr;
    return Math.sin(TAU * ph) * Math.exp(-t * fade) + Math.sin(TAU * ph * 1.593) * Math.exp(-t * fade * 1.9) * 0.45;
  });
  return shape(add(a, KNOCK(0.09, tone, 70), slap), (v) => Math.tanh(v * 1.7));
};
/** A mouth that calls over a field: open, bright, straight, without any shaking. */
const EH = [
    [620, 6, 1.1],
    [1750, 9, 1.05],
    [2750, 9, 0.85],
    [3650, 9, 0.5],
    [320, 3, 0.4],
  ] as const,
  AAH = [
    [760, 6, 1.2],
    [1240, 8, 0.95],
    [2850, 9, 0.6],
    [3700, 10, 0.3],
    [260, 2, 0.4],
  ] as const,
  UH = [
    [440, 6, 1.3],
    [820, 8, 0.8],
    [2450, 10, 0.24],
    [150, 2, 0.6],
  ] as const;
const song = (base: number, sec: number, n: number, mouth: typeof EH | typeof AAH | typeof UH, scoop: number, wide: number) => {
  const a = shape(
    throats(base, sec, n, mouth, (t) => 1 - scoop * Math.exp(-t * 16), 0.035, wide),
    (v, t) => v * Math.min(1, t / 0.05) * Math.min(1, (sec - t) / 0.3),
  );
  return [0, 1].map((e) => hall(a, 1.5, 0.75, e));
};
const MAKE: Record<Skin, () => Wave[]> = {
  bodhran: () => [0, 1].map((e) => hall(skin(0.5, 82, 46, 8.5, 0.5, 700), 0.6, 0.5, e)),
  rim: () => [hall(skin(0.16, 210, 90, 34, 1.4, 1900), 0.4, 0.4, 0)],
  // a sieve covered with goatskin, with brass in its rim
  buben: () =>
    [0, 1].map((e) => {
      const a = skin(0.42, 128, 70, 13, 0.8, 1300);
      for (const f of [4630, 6170, 7420, 8810])
        add(
          a,
          wave(0.3, (t) => Math.sin(TAU * f * (1 + e * 0.003) * t) * Math.exp(-t * 17)),
          0.09,
        );
      add(
        a,
        shape(pass(noise(0.2), 'high', 6200), (v, t) => v * Math.exp(-t * 24)),
        0.28,
      );
      return hall(a, 0.6, 0.45, e);
    }),
  // forty heels on a wooden floor
  stomp: () =>
    [0, 1].map((e) => {
      const a = new Float32Array(Math.floor(0.6 * sr));
      for (let i = 0; i < 9; i++) add(a, skin(0.3, 58 + i * 3, 60, 14, 0.9, 420 + i * 60), 0.25, Math.abs(rnd()) * 0.022);
      return hall(a, 0.8, 0.6, e);
    }),
  shaker: () => [shape(pass(noise(0.09), 'high', 5200), (v, t) => v * Math.min(1, t * 90) * Math.exp(-t * 42))],
  // a tongue of iron between the teeth: one note, and a mouth that says «ow» round it
  jaw: () => {
    const a = new Float32Array(Math.floor(0.55 * sr));
    let ph = 0,
      y1 = 0,
      y2 = 0;
    for (let i = 0; i < a.length; i++) {
      const t = i / sr;
      ph = (ph + hz(38) / sr) % 1;
      const x = (ph < 0.06 ? 1 : -0.06) * Math.exp(-t * 5.5),
        f = 520 + 1900 * Math.exp(-((t - 0.09) ** 2) / 0.006),
        r = 0.985,
        c = 2 * r * Math.cos((TAU * f) / sr),
        y = x + c * y1 - r * r * y2;
      y2 = y1;
      y1 = y;
      a[i] = y * 0.2 + x * 0.6;
    }
    return [hall(a, 0.5, 0.3, 0)];
  },
  girls: () => song(hz(69), 1.5, 5, EH, 0.045, 0.012),
  women: () => song(hz(62), 1.9, 7, AAH, 0.035, 0.016),
  men: () => song(hz(45), 2.6, 9, UH, 0.02, 0.02),
};
const HARPS = (Object.keys(PLUCK) as Plucked[]).flatMap((p) => HEIGHTS.map((h) => [`${p}${h}`, p, h] as const));
export const TIMBRES: readonly Timbre[] = [...(Object.keys(MAKE) as Skin[]), ...HARPS.map(([n]) => n)];
export type Chest = Partial<Record<Timbre, AudioBuffer>>;

/** For checks without a sound card. */
export function whittle(n: Timbre, rate: number) {
  const s = HARPS.find((h) => h[0] === n);
  return carve(s ? () => PLUCK[s[1]](hz(s[2])) : MAKE[n as Skin], rate, 40 + TIMBRES.indexOf(n));
}
/** Fills the chest one instrument at a time. */
export const chest = (c: BaseAudioContext, done: (n: Timbre, b: AudioBuffer) => void) =>
  build(c, TIMBRES, (n) => whittle(n, c.sampleRate), done);
