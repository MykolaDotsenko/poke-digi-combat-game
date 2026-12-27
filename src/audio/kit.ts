/**
 * Drums and voices of the score, computed once from sines and noise. Nothing is recorded and nothing is shipped.
 * The choir and the shouts are throats made of filtered saws: they sing vowels, never words.
 */
export type Piece =
  'kick' | 'clap' | 'snare' | 'hat' | 'open' | 'crash' | 'taiko' | 'tom' | 'anvil' | 'chime' | 'gong' | 'orch' | 'choir' | 'hah' | 'hoh';
export type Kit = Record<Piece, AudioBuffer>;
export type Wave = Float32Array<ArrayBuffer>;

export let sr = 44100;
let seed = 7;
export const TAU = Math.PI * 2,
  rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  };
export const wave = (sec: number, f: (t: number, i: number) => number): Wave => {
  const a = new Float32Array(Math.floor(sec * sr));
  for (let i = 0; i < a.length; i++) a[i] = f(i / sr, i);
  return a;
};
export const noise = (sec: number) => wave(sec, rnd);
export const add = (a: Wave, b: Wave, k = 1, at = 0) => {
  const o = Math.floor(at * sr);
  for (let i = 0; i < b.length && i + o < a.length; i++) a[i + o] += b[i] * k;
  return a;
};
export const shape = (a: Wave, f: (v: number, t: number) => number) => {
  for (let i = 0; i < a.length; i++) a[i] = f(a[i], i / sr);
  return a;
};
/** A two-pole filter. */
export function pass(x: Wave, kind: 'low' | 'high' | 'band', f: number, q = 0.7): Wave {
  const w = TAU * Math.min(0.45, f / sr),
    c = Math.cos(w),
    al = Math.sin(w) / (2 * q),
    a0 = 1 + al,
    y = new Float32Array(x.length);
  const [b0, b1, b2] =
    kind === 'low' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : kind === 'high' ? [(1 + c) / 2, -1 - c, (1 + c) / 2] : [al, 0, -al];
  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = (b0 * x[i] + b1 * x1 + b2 * x2 + 2 * c * y1 - (1 - al) * y2) / a0;
    x2 = x1;
    x1 = x[i];
    y2 = y1;
    y1 = v;
    y[i] = v;
  }
  return y;
}
/** A stone hall around a sound, different for each ear. */
export function hall(dry: Wave, sec: number, amount: number, ear: number): Wave {
  const n = dry.length + Math.floor(sec * sr),
    out = new Float32Array(n),
    sum = new Float32Array(n);
  out.set(dry);
  for (const ms of [29.7, 37.1, 41.1, 43.7, 53.3]) {
    const d = Math.floor(((ms + ear * 1.7) * sr) / 1000),
      g = 10 ** ((-3 * ms) / 1000 / sec),
      z = new Float32Array(d);
    let k = 0,
      lp = 0;
    for (let i = 0; i < n; i++) {
      const v = z[k];
      lp += (v - lp) * 0.45;
      z[k] = (i < dry.length ? dry[i] : 0) + lp * g;
      k = (k + 1) % d;
      sum[i] += v;
    }
  }
  for (const ms of [5.1, 1.7]) {
    const d = Math.floor(((ms + ear * 0.3) * sr) / 1000),
      z = new Float32Array(d);
    let k = 0;
    for (let i = 0; i < n; i++) {
      const v = z[k],
        x = sum[i] + v * 0.7;
      z[k] = x;
      sum[i] = v - x * 0.7;
      k = (k + 1) % d;
    }
  }
  for (let i = 0; i < n; i++) out[i] = out[i] * (1 - amount * 0.3) + sum[i] * amount * 0.22;
  return out;
}
export const level = (chs: Wave[], top = 0.95) => {
  let m = 1e-6;
  for (const a of chs) for (const v of a) m = Math.max(m, Math.abs(v));
  for (const a of chs)
    for (let i = 0; i < a.length; i++) {
      a[i] *= top / m;
      if (i > a.length - 400) a[i] *= (a.length - i) / 400;
    }
  return chs;
};

/** Several throats on one note. `vowel` = resonances of the mouth; `glide` = pitch over time. */
export function throats(
  base: number,
  sec: number,
  n: number,
  vowel: readonly (readonly [number, number, number])[],
  glide: (t: number) => number,
  breath: number,
  spread: number,
) {
  const src = new Float32Array(Math.floor(sec * sr));
  for (let v = 0; v < n; v++) {
    const off = 1 + (v / Math.max(1, n - 1) - 0.5) * spread,
      late = v * 0.006,
      vib = 4.7 + v * 0.23;
    let ph = (v * 0.37) % 1;
    for (let i = 0; i < src.length; i++) {
      const t = i / sr - late;
      if (t < 0) continue;
      const f = base * off * glide(t) * (1 + 0.006 * Math.sin(TAU * vib * t + v) * Math.min(1, t * 3));
      ph = (ph + f / sr) % 1;
      src[i] += (ph * 2 - 1 + (ph < 0.1 ? 1.4 : 0)) / n;
    }
  }
  add(src, noise(sec), breath);
  const out = new Float32Array(src.length);
  for (const [f, q, g] of vowel) add(out, pass(src, 'band', f, q), g);
  return out;
}
const AH = [
    [720, 7, 1.2],
    [1150, 9, 0.8],
    [2500, 11, 0.34],
    [3500, 10, 0.16],
    [200, 2, 0.35],
  ] as const,
  OH = [
    [430, 7, 1.3],
    [820, 9, 0.8],
    [2350, 11, 0.2],
    [180, 2, 0.5],
  ] as const;

const metal = (sec: number, base: number, parts: readonly number[], fade: number, strike: number) => {
  const a = wave(sec, (t) => {
    let v = 0;
    for (let k = 0; k < parts.length; k++)
      v += (Math.sin(TAU * base * parts[k] * t + k) * Math.exp(-t * fade * (1 + k * 0.55))) / (1 + k * 0.4);
    return v;
  });
  return add(
    a,
    shape(pass(noise(0.03), 'high', 3000), (v, t) => v * Math.exp(-t * 160)),
    strike,
  );
};
const brass = (sec: number, base: number) => {
  const a = new Float32Array(Math.floor(sec * sr));
  for (const n of [0, 7, 12, 19, 24])
    for (const k of [0.994, 1.005]) {
      let ph = Math.abs(rnd());
      const f = base * 2 ** (n / 12) * k;
      for (let i = 0; i < a.length; i++) {
        ph = (ph + f / sr) % 1;
        a[i] += ph * 2 - 1;
      }
    }
  return a;
};

/** Each entry gives one or two channels. */
const MAKE: Record<Piece, () => Wave[]> = {
  kick: () => {
    let ph = 0;
    const a = wave(0.42, (t) => {
      ph += (47 + 175 * Math.exp(-t * 36) + 900 * Math.exp(-t * 320)) / sr;
      return Math.tanh(Math.sin(TAU * ph) * 2.6 * Math.exp(-t * 6.6));
    });
    return [
      add(
        a,
        shape(pass(noise(0.012), 'high', 2500), (v, t) => v * Math.exp(-t * 420)),
        0.5,
      ),
    ];
  },
  clap: () => {
    const one = (ear: number) => {
      const a = shape(noise(0.26), (v, t) => v * (t < 0.034 ? Math.exp(-(t % 0.0115) * 260) : Math.exp(-(t - 0.034) * 19))),
        b = pass(pass(a, 'band', 1500 + ear * 160, 1.1), 'high', 600);
      return hall(
        shape(b, (v) => Math.tanh(v * 5)),
        0.32,
        0.55,
        ear,
      );
    };
    return [one(0), one(1)];
  },
  snare: () => {
    let ph = 0;
    const a = wave(0.24, (t) => {
      ph += (178 + 130 * Math.exp(-t * 60)) / sr;
      return Math.sin(TAU * ph) * Math.exp(-t * 24) * 0.8;
    });
    add(
      a,
      shape(pass(noise(0.24), 'high', 1700), (v, t) => v * Math.exp(-t * 17)),
      0.7,
    );
    return [shape(a, (v) => Math.tanh(v * 2.4))];
  },
  hat: () => [ring(0.06, 70)],
  open: () => [ring(0.3, 11)],
  crash: () =>
    [0, 1].map((e) => {
      const a = shape(pass(noise(1.9), 'high', 3200 + e * 300), (v, t) => v * Math.exp(-t * 2.3));
      return add(a, ring(1.9, 2.8), 0.6);
    }),
  taiko: () => {
    const one = (e: number) => {
      let ph = 0;
      const a = wave(0.75, (t) => {
        ph += (61 + 58 * Math.exp(-t * 26)) / sr;
        return Math.sin(TAU * ph) * Math.exp(-t * 5.2) + Math.sin(TAU * ph * 1.59) * Math.exp(-t * 11) * 0.4;
      });
      add(
        a,
        shape(pass(noise(0.1), 'band', 900, 0.8), (v, t) => v * Math.exp(-t * 55)),
        1.5,
      );
      return hall(
        shape(a, (v) => Math.tanh(v * 1.9)),
        0.9,
        0.75,
        e,
      );
    };
    return [one(0), one(1)];
  },
  tom: () => {
    let ph = 0;
    const a = wave(0.4, (t) => {
      ph += (104 + 90 * Math.exp(-t * 20)) / sr;
      return Math.sin(TAU * ph) * Math.exp(-t * 8);
    });
    return [
      shape(
        add(
          a,
          shape(pass(noise(0.05), 'band', 1800, 0.8), (v, t) => v * Math.exp(-t * 90)),
          0.7,
        ),
        (v) => Math.tanh(v * 1.8),
      ),
    ];
  },
  anvil: () => [0, 1].map((e) => hall(metal(0.55, 612, [1, 1.51, 2.43, 3.17, 4.29, 5.61], 7, 1.6), 0.7, 0.5, e)),
  chime: () => [0, 1].map((e) => hall(metal(0.8, 1244, [1, 2.76, 5.4], 5, 0.3), 0.9, 0.6, e)),
  gong: () =>
    [0, 1].map((e) => {
      const a = metal(2.8, 71, [1, 1.49, 2.13, 2.76, 3.41, 4.37, 5.2, 6.83, 8.1], 0.75, 0.2);
      return shape(a, (v, t) => v * Math.min(1, 0.35 + t * 7) * (1 + 0.12 * Math.sin(TAU * (3.1 + e * 0.4) * t)));
    }),
  orch: () =>
    [0, 1].map((e) => {
      const a = shape(brass(0.5, 73.4), (v, t) => v * Math.min(1, t * 160) * Math.exp(-t * 7));
      add(
        a,
        shape(noise(0.08), (v, t) => v * Math.exp(-t * 60)),
        3,
      );
      return hall(pass(a, 'low', 3400), 0.8, 0.7, e);
    }),
  choir: () => {
    const a = shape(
      throats(220, 2.6, 8, AH, () => 1, 0.05, 0.024),
      (v, t) => v * Math.min(1, t / 0.16) * Math.min(1, (2.6 - t) / 0.5),
    );
    return [0, 1].map((e) => hall(a, 1.1, 0.8, e));
  },
  hah: () => cry(134, AH),
  hoh: () => cry(98, OH),
};
function ring(sec: number, fade: number) {
  const f = [2050, 3040, 3690, 5430, 5210, 8010],
    a = wave(sec, (t) => {
      let v = 0;
      for (const h of f) v += (h * t) % 1 < 0.5 ? 1 : -1;
      return v / 6;
    });
  add(a, noise(sec), 0.5);
  return shape(pass(pass(a, 'high', 7200), 'high', 6000), (v, t) => v * Math.exp(-t * fade));
}
/** A dozen throats at once, short and from the belly. */
function cry(base: number, vowel: typeof AH | typeof OH) {
  const a = shape(
    throats(base, 0.4, 9, vowel, (t) => 0.86 + 0.3 * Math.exp(-((t - 0.07) ** 2) / 0.004) - t * 0.35, 0.22, 0.12),
    (v, t) => v * Math.min(1, t / 0.022) * Math.exp(-Math.max(0, t - 0.09) * 9),
  );
  shape(level([a], 1)[0], (v) => Math.tanh(v * 2.2));
  return [0, 1].map((e) => hall(a, 0.7, 0.6, e));
}
export const PIECES = Object.keys(MAKE) as Piece[];
/** For checks without a sound card. */
export const sculpt = (p: Piece, rate: number) => carve(MAKE[p], rate, PIECES.indexOf(p));
/** Computes one thing at the given rate; the same number always gives the same noise. */
export function carve(make: () => Wave[], rate: number, n: number) {
  sr = rate;
  seed = 7 + n * 131;
  return level(make());
}

/** Builds the pieces one at a time, so that the first tap does not freeze the menu. */
export const kit = (c: BaseAudioContext, done: (p: Piece, b: AudioBuffer) => void) =>
  build(c, PIECES, (p) => sculpt(p, c.sampleRate), done);
export async function build<T>(c: BaseAudioContext, all: readonly T[], make: (p: T) => Wave[], done: (p: T, b: AudioBuffer) => void) {
  for (const p of all) {
    const chs = make(p),
      b = c.createBuffer(chs.length, chs[0].length, c.sampleRate);
    chs.forEach((a, i) => b.copyToChannel(a, i));
    done(p, b);
    await new Promise<void>((r) => {
      setTimeout(r);
    });
  }
}
