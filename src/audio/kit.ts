/**
 * Drums and voices of the score, computed once from sines and noise. Nothing is recorded and nothing is shipped.
 * The choir and the shouts are throats made of filtered saws: they sing vowels, never words.
 */
export type Piece = 'kick' | 'clap' | 'snare' | 'hat' | 'open' | 'crash' | 'taiko' | 'tom' | 'anvil' | 'chime' | 'gong' | 'orch' | 'choir' | 'hah' | 'hoh';
export type Kit = Record<Piece, AudioBuffer>;
type Wave = Float32Array<ArrayBuffer>;

let sr = 44100, seed = 7;
const TAU = Math.PI * 2, rnd = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647) * 2 - 1; };
const wave = (sec: number, f: (t: number, i: number) => number): Wave => { const a = new Float32Array(Math.floor(sec * sr)); for (let i = 0; i < a.length; i++) a[i] = f(i / sr, i); return a; };
const noise = (sec: number) => wave(sec, rnd);
const add = (a: Wave, b: Wave, k = 1, at = 0) => { const o = Math.floor(at * sr); for (let i = 0; i < b.length && i + o < a.length; i++) a[i + o] += b[i] * k; return a; };
const shape = (a: Wave, f: (v: number, t: number) => number) => { for (let i = 0; i < a.length; i++) a[i] = f(a[i], i / sr); return a; };
/** A two-pole filter. */
function pass(x: Wave, kind: 'low' | 'high' | 'band', f: number, q = .7): Wave {
  const w = TAU * Math.min(.45, f / sr), c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al, y = new Float32Array(x.length);
  const [b0, b1, b2] = kind === 'low' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : kind === 'high' ? [(1 + c) / 2, -1 - c, (1 + c) / 2] : [al, 0, -al];
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = (b0 * x[i] + b1 * x1 + b2 * x2 + 2 * c * y1 - (1 - al) * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y;
}
/** A stone hall around a sound, different for each ear. */
function hall(dry: Wave, sec: number, amount: number, ear: number): Wave {
  const n = dry.length + Math.floor(sec * sr), out = new Float32Array(n), sum = new Float32Array(n); out.set(dry);
  for (const ms of [29.7, 37.1, 41.1, 43.7, 53.3]) { const d = Math.floor((ms + ear * 1.7) * sr / 1000), g = 10 ** ((-3 * ms) / 1000 / sec), z = new Float32Array(d); let k = 0, lp = 0; for (let i = 0; i < n; i++) { const v = z[k]; lp += (v - lp) * .45; z[k] = (i < dry.length ? dry[i] : 0) + lp * g; k = (k + 1) % d; sum[i] += v; } }
  for (const ms of [5.1, 1.7]) { const d = Math.floor((ms + ear * .3) * sr / 1000), z = new Float32Array(d); let k = 0; for (let i = 0; i < n; i++) { const v = z[k], x = sum[i] + v * .7; z[k] = x; sum[i] = v - x * .7; k = (k + 1) % d; } }
  for (let i = 0; i < n; i++) out[i] = out[i] * (1 - amount * .3) + sum[i] * amount * .22; return out;
}
const level = (chs: Wave[], top = .95) => { let m = 1e-6; for (const a of chs) for (const v of a) m = Math.max(m, Math.abs(v)); for (const a of chs) for (let i = 0; i < a.length; i++) { a[i] *= top / m; if (i > a.length - 400) a[i] *= (a.length - i) / 400; } return chs; };

/** Several throats on one note. `vowel` = resonances of the mouth; `glide` = pitch over time. */
function throats(base: number, sec: number, n: number, vowel: readonly (readonly [number, number, number])[], glide: (t: number) => number, breath: number, spread: number) {
  const src = new Float32Array(Math.floor(sec * sr));
  for (let v = 0; v < n; v++) { const off = 1 + ((v / Math.max(1, n - 1)) - .5) * spread, late = v * .006, vib = 4.7 + v * .23; let ph = (v * .37) % 1; for (let i = 0; i < src.length; i++) { const t = i / sr - late; if (t < 0) continue; const f = base * off * glide(t) * (1 + .006 * Math.sin(TAU * vib * t + v) * Math.min(1, t * 3)); ph = (ph + f / sr) % 1; src[i] += (ph * 2 - 1 + (ph < .1 ? 1.4 : 0)) / n; } }
  add(src, noise(sec), breath); const out = new Float32Array(src.length); for (const [f, q, g] of vowel) add(out, pass(src, 'band', f, q), g); return out;
}
const AH = [[720, 7, 1.2], [1150, 9, .8], [2500, 11, .34], [3500, 10, .16], [200, 2, .35]] as const, OH = [[430, 7, 1.3], [820, 9, .8], [2350, 11, .2], [180, 2, .5]] as const;

const metal = (sec: number, base: number, parts: readonly number[], fade: number, strike: number) => { const a = wave(sec, (t) => { let v = 0; for (let k = 0; k < parts.length; k++) v += Math.sin(TAU * base * parts[k] * t + k) * Math.exp(-t * fade * (1 + k * .55)) / (1 + k * .4); return v; }); return add(a, shape(pass(noise(.03), 'high', 3000), (v, t) => v * Math.exp(-t * 160)), strike); };
const brass = (sec: number, base: number) => { const a = new Float32Array(Math.floor(sec * sr)); for (const n of [0, 7, 12, 19, 24]) for (const k of [.994, 1.005]) { let ph = Math.abs(rnd()); const f = base * 2 ** (n / 12) * k; for (let i = 0; i < a.length; i++) { ph = (ph + f / sr) % 1; a[i] += ph * 2 - 1; } } return a; };

/** Each entry gives one or two channels. */
const MAKE: Record<Piece, () => Wave[]> = {
  kick: () => { let ph = 0; const a = wave(.42, (t) => { ph += (47 + 175 * Math.exp(-t * 36) + 900 * Math.exp(-t * 320)) / sr; return Math.tanh(Math.sin(TAU * ph) * 2.6 * Math.exp(-t * 6.6)); }); return [add(a, shape(pass(noise(.012), 'high', 2500), (v, t) => v * Math.exp(-t * 420)), .5)]; },
  clap: () => { const one = (ear: number) => { const a = shape(noise(.26), (v, t) => v * (t < .034 ? Math.exp(-(t % .0115) * 260) : Math.exp(-(t - .034) * 19))), b = pass(pass(a, 'band', 1500 + ear * 160, 1.1), 'high', 600); return hall(shape(b, (v) => Math.tanh(v * 5)), .32, .55, ear); }; return [one(0), one(1)]; },
  snare: () => { let ph = 0; const a = wave(.24, (t) => { ph += (178 + 130 * Math.exp(-t * 60)) / sr; return Math.sin(TAU * ph) * Math.exp(-t * 24) * .8; }); add(a, shape(pass(noise(.24), 'high', 1700), (v, t) => v * Math.exp(-t * 17)), .7); return [shape(a, (v) => Math.tanh(v * 2.4))]; },
  hat: () => [ring(.06, 70)], open: () => [ring(.3, 11)],
  crash: () => [0, 1].map((e) => { const a = shape(pass(noise(1.9), 'high', 3200 + e * 300), (v, t) => v * Math.exp(-t * 2.3)); return add(a, ring(1.9, 2.8), .6); }),
  taiko: () => { const one = (e: number) => { let ph = 0; const a = wave(.75, (t) => { ph += (61 + 58 * Math.exp(-t * 26)) / sr; return Math.sin(TAU * ph) * Math.exp(-t * 5.2) + Math.sin(TAU * ph * 1.59) * Math.exp(-t * 11) * .4; }); add(a, shape(pass(noise(.1), 'band', 900, .8), (v, t) => v * Math.exp(-t * 55)), 1.5); return hall(shape(a, (v) => Math.tanh(v * 1.9)), .9, .75, e); }; return [one(0), one(1)]; },
  tom: () => { let ph = 0; const a = wave(.4, (t) => { ph += (104 + 90 * Math.exp(-t * 20)) / sr; return Math.sin(TAU * ph) * Math.exp(-t * 8); }); return [shape(add(a, shape(pass(noise(.05), 'band', 1800, .8), (v, t) => v * Math.exp(-t * 90)), .7), (v) => Math.tanh(v * 1.8))]; },
  anvil: () => [0, 1].map((e) => hall(metal(.55, 612, [1, 1.51, 2.43, 3.17, 4.29, 5.61], 7, 1.6), .7, .5, e)),
  chime: () => [0, 1].map((e) => hall(metal(.8, 1244, [1, 2.76, 5.4], 5, .3), .9, .6, e)),
  gong: () => [0, 1].map((e) => { const a = metal(2.8, 71, [1, 1.49, 2.13, 2.76, 3.41, 4.37, 5.2, 6.83, 8.1], .75, .2); return shape(a, (v, t) => v * Math.min(1, .35 + t * 7) * (1 + .12 * Math.sin(TAU * (3.1 + e * .4) * t))); }),
  orch: () => [0, 1].map((e) => { const a = shape(brass(.5, 73.4), (v, t) => v * Math.min(1, t * 160) * Math.exp(-t * 7)); add(a, shape(noise(.08), (v, t) => v * Math.exp(-t * 60)), 3); return hall(pass(a, 'low', 3400), .8, .7, e); }),
  choir: () => { const a = shape(throats(220, 2.6, 8, AH, () => 1, .05, .024), (v, t) => v * Math.min(1, t / .16) * Math.min(1, (2.6 - t) / .5)); return [0, 1].map((e) => hall(a, 1.1, .8, e)); },
  hah: () => cry(134, AH), hoh: () => cry(98, OH),
};
function ring(sec: number, fade: number) { const f = [2050, 3040, 3690, 5430, 5210, 8010], a = wave(sec, (t) => { let v = 0; for (const h of f) v += (h * t) % 1 < .5 ? 1 : -1; return v / 6; }); add(a, noise(sec), .5); return shape(pass(pass(a, 'high', 7200), 'high', 6000), (v, t) => v * Math.exp(-t * fade)); }
/** A dozen throats at once, short and from the belly. */
function cry(base: number, vowel: typeof AH | typeof OH) {
  const a = shape(throats(base, .4, 9, vowel, (t) => .86 + .3 * Math.exp(-((t - .07) ** 2) / .004) - t * .35, .22, .12), (v, t) => v * Math.min(1, t / .022) * Math.exp(-Math.max(0, t - .09) * 9)); shape(level([a], 1)[0], (v) => Math.tanh(v * 2.2)); return [0, 1].map((e) => hall(a, .7, .6, e));
}
export const PIECES = Object.keys(MAKE) as Piece[];
/** For checks without a sound card. */
export function sculpt(p: Piece, rate: number) { sr = rate; seed = 7 + PIECES.indexOf(p) * 131; return level(MAKE[p]()); }

/** Builds the pieces one at a time, so that the first tap does not freeze the menu. */
export async function kit(c: BaseAudioContext, done: (p: Piece, b: AudioBuffer) => void) {
  for (const p of PIECES) {
    const chs = sculpt(p, c.sampleRate), b = c.createBuffer(chs.length, chs[0].length, c.sampleRate); chs.forEach((a, i) => b.copyToChannel(a, i)); done(p, b);
    await new Promise<void>((r) => { setTimeout(r); });
  }
}
