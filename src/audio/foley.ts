import type { CharId, GameEvent } from '../sim/types';

/**
 * Sounds of the bodies: how each move cuts the air, what it lands on and what the beast says about it.
 * Everything is drawn from oscillators and four short textures built at start-up; no recordings are used.
 */
export type Grain = 'hiss' | 'spark' | 'fire' | 'stone';
/** Loops of texture: plain noise, electric snaps, burning wood, falling rubble. */
export function textures(c: BaseAudioContext): Record<Grain, AudioBuffer> {
  const sr = c.sampleRate, make = (sec: number, fill: (d: Float32Array) => void) => { const b = c.createBuffer(1, Math.floor(sr * sec), sr), d = b.getChannelData(0); fill(d); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] /= m || 1; return b; };
  const rnd = () => Math.random() * 2 - 1;
  return {
    hiss: make(1, (d) => { for (let i = 0; i < d.length; i++) d[i] = rnd(); }),
    spark: make(1.3, (d) => {
      for (let n = 0; n < 150; n++) { const at = Math.floor(Math.random() * d.length), len = Math.floor(sr * (.0008 + Math.random() * .005)), a = .25 + Math.random() ** 3; for (let i = 0; i < len; i++) d[(at + i) % d.length] += rnd() * a * (1 - i / len) ** 2; }
      for (let i = 0; i < d.length; i++) d[i] += rnd() * .05 * (Math.sin((i / sr) * 6.283 * 100) > .2 ? 1 : .1);   // mains hum between the snaps
    }),
    fire: make(1.7, (d) => {
      let low = 0; for (let i = 0; i < d.length; i++) { low += (rnd() - low) * .06; d[i] = low * (1.6 + Math.sin((i / d.length) * 6.283 * 9) * .5 + Math.sin((i / d.length) * 6.283 * 23) * .4); }
      for (let n = 0; n < 46; n++) { const at = Math.floor(Math.random() * d.length), len = Math.floor(sr * (.002 + Math.random() * .008)), a = .15 + Math.random() * .5; for (let i = 0; i < len; i++) d[(at + i) % d.length] += rnd() * a * (1 - i / len) ** 3; }
    }),
    stone: make(1.5, (d) => {
      for (let n = 0; n < 60; n++) {
        // Pebbles ring high and short, boulders low and long; most of them fall early.
        const at = Math.floor(Math.random() ** 1.9 * d.length * .8), big = Math.random() ** 2, f = 380 + (1 - big) * 2300 * (.6 + Math.random() * .6), len = Math.floor(sr * (.012 + big * .06)), a = .25 + big * .75;
        for (let i = 0; i < len && at + i < d.length; i++) d[at + i] += (Math.sin((i / sr) * 6.283 * f) * .6 + rnd() * .5) * a * Math.exp((-i / len) * 5);
      }
    }),
  };
}
/** A short stone hall, or open air with one far echo. */
export function room(c: BaseAudioContext, sec: number, dark: number): AudioBuffer {
  const b = c.createBuffer(2, Math.floor(c.sampleRate * sec), c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let low = 0, e = 0; for (let i = 0; i < d.length; i++) { const u = i / d.length; low += (Math.random() * 2 - 1 - low) * (dark * (1 - u * .8)); d[i] = low * (1 - u) ** 2.6 * (i < c.sampleRate * .012 ? 0 : 1); e += d[i] * d[i]; } e = 1 / Math.sqrt(e || 1); for (let i = 0; i < d.length; i++) d[i] *= e; }
  return b;
}

/** What the mixer offers to the tables below. Times are in seconds from now. */
export interface Desk {
  tone(type: OscillatorType, f0: number, f1: number, at: number, dur: number, vol: number, attack?: number): void;
  /** Texture through a moving filter. `swell` = share of the time the sound takes to rise. */
  air(g: Grain, kind: BiquadFilterType, f: [number, number, number?], at: number, dur: number, vol: number, q?: number, swell?: number): void;
  /** Throat: pitch at the start, at the top and at the end, relative to the beast's own. */
  cry(char: CharId, bend: [number, number, number], at: number, dur: number, vol: number): void;
}
type Swing = (d: Desk, hit: number) => void;
const TICK = 1 / 60;
/** Struck ice: three partials that do not agree with each other, and a dry crack in front of them. */
const ring = (d: Desk, f: number, at: number, dur: number, vol: number) => { d.tone('sine', f, f * .997, at, dur, vol, .002); d.tone('sine', f * 2.76, f * 2.75, at, dur * .55, vol * .45, .002); d.tone('triangle', f * 5.4, f * 5.36, at, dur * .22, vol * .16, .001); };
const crack = (d: Desk, at: number, vol: number, f = 3600) => { d.air('hiss', 'highpass', [f, f * .6], at, .035, vol, .8, .02); d.air('stone', 'highpass', [f * .8, f * .5], at, .16, vol * .9, .8, .03); };
/** A wing: soft air with the flutter of many feathers on top. */
const wing = (d: Desk, at: number, dur: number, vol: number, low = 320) => { d.air('hiss', 'bandpass', [low, low * 4.6, low * 1.4], at, dur, vol, 1.3, .55); d.air('hiss', 'bandpass', [low * 5, low * 10, low * 6], at + dur * .2, dur * .7, vol * .28, 2.4, .5); };

/** `hit` = seconds from the start of the move to the moment it can land: every swing is loudest there. */
export const SWINGS: Record<CharId, Record<string, Swing>> = {
  zivra: {
    light: (d, h) => { d.air('hiss', 'bandpass', [1500, 4600, 2600], 0, h + .07, .5, 2, .7); },
    light2: (d, h) => { d.air('hiss', 'bandpass', [1200, 3900, 2100], 0, h + .08, .55, 1.8, .7); d.cry('zivra', [1.5, 1.7, 1.3], h * .5, .09, .2); },
    low: (d, h) => { d.air('hiss', 'bandpass', [2400, 3400, 1500], 0, h + .08, .45, 2.2, .7); },
    // A long leg: wide, dark at first, bright as it passes the ear.
    heavy: (d, h) => { d.air('hiss', 'bandpass', [420, 2300, 700], 0, h + .13, 1, 1.5, h / (h + .13)); d.cry('zivra', [1.2, 1.7, 1.25], h * .4, .2, .42); },
    // Backflip: two passes, the second one higher.
    lift: (d, h) => { d.air('hiss', 'bandpass', [500, 1500, 900], 0, h * .9, .6, 1.8, .6); d.air('hiss', 'bandpass', [900, 3300, 1500], h * .6, h * .4 + .16, .9, 1.8, .45); d.cry('zivra', [1.1, 2.1, 1.7], h * .3, .2, .4); },
    // One paw stays, the other draws a circle on the stone.
    sweep: (d, h) => { d.air('hiss', 'bandpass', [380, 1700, 500], 0, h + .17, .95, 1.4, h / (h + .17)); d.air('stone', 'highpass', [1400, 2200], h * .35, .24, .26, .7, .5); d.air('spark', 'highpass', [2600, 4200], h - .02, .15, .4, .7, .1); },
    rush: (d, h) => { d.air('spark', 'bandpass', [1500, 5200], 0, h + .1, .6, .9, .8); d.tone('sawtooth', 130, 780, 0, h + .05, .07, h); d.air('hiss', 'bandpass', [600, 2900, 900], h * .35, h * .65 + .15, .85, 1.5, .6); d.cry('zivra', [1.3, 2, 1.4], h * .5, .24, .45); },
    rise: (d, h) => { d.air('hiss', 'bandpass', [350, 3800, 2600], 0, h + .3, .85, 1.6, h / (h + .3)); d.air('spark', 'highpass', [1800, 6000], h - .02, .34, .6, .7, .08); d.tone('sawtooth', 260, 1500, h - .02, .26, .07, .02); d.cry('zivra', [1.2, 2.3, 1.9], h * .5, .3, .48); },
    shot: (d, h) => { d.air('spark', 'bandpass', [900, 4600], 0, h, .55, 1, .9); d.tone('sawtooth', 100, 420, 0, h, .08, h * .9); d.cry('zivra', [.9, 1.3, 1.6], h * .3, .26, .34); },
    airLight: (d, h) => { d.air('hiss', 'bandpass', [1700, 4200, 2200], 0, h + .07, .5, 2, .7); },
    airHeavy: (d, h) => { d.air('hiss', 'bandpass', [500, 2600, 900], 0, h + .12, .95, 1.5, h / (h + .12)); d.cry('zivra', [1.3, 1.8, 1.4], h * .4, .18, .36); },
    // Over once, then straight down: the pitch falls with her.
    dive: (d, h) => { d.air('hiss', 'bandpass', [900, 2500, 900], 0, .075, .6, 2, .5); d.air('hiss', 'bandpass', [1000, 3000, 1200], .07, .08, .7, 2, .5); d.tone('sawtooth', 2900, 420, h, .5, .1, .01); d.air('spark', 'highpass', [5200, 1600], h, .55, .75, .7, .05); d.air('hiss', 'bandpass', [3600, 700], h, .5, .6, 1.4, .1); d.cry('zivra', [2.2, 1.9, 1.4], h, .34, .45); },
    // The heel climbs in silence and falls like an axe.
    crown: (d, h) => { d.air('hiss', 'bandpass', [420, 900], 0, h * .7, .35, 2, .8); d.air('hiss', 'bandpass', [3400, 620], h * .72, h * .28 + .1, 1.05, 1.6, .5); d.cry('zivra', [1.2, 1.9, 1.3], h * .55, .24, .42); },
    trick: (d, h) => { d.air('spark', 'highpass', [3200, 6200], 0, h, .5, .8, .95); d.tone('sawtooth', 90, 1300, 0, h, .06, h * .95); d.air('hiss', 'bandpass', [700, 6200, 1800], h - .01, .17, 1, 1.6, .5); d.tone('sawtooth', 2600, 260, h, .16, .12); d.cry('zivra', [1.7, 2.2, 1.5], h * .8, .18, .36); },
    // Strings: short breaths, every one a step higher than the last.
    knee: (d, h) => { d.air('hiss', 'bandpass', [600, 1900, 800], 0, h + .08, .8, 1.6, .7); d.cry('zivra', [1.4, 1.9, 1.5], h * .5, .11, .32); },
    flick: (d, h) => { d.air('hiss', 'bandpass', [1300, 3000, 1100], 0, h + .07, .65, 2, .7); d.air('spark', 'highpass', [3000, 4600], h - .02, .1, .3, .7, .1); },
    hook: (d, h) => { d.air('hiss', 'bandpass', [420, 1100, 600], 0, h * .7, .55, 1.6, .7); d.air('hiss', 'bandpass', [600, 3200, 800], h * .55, h * .45 + .15, 1.1, 1.5, .5); d.cry('zivra', [1.3, 2.2, 1.6], h * .45, .22, .46); },
    fang: (d, h) => { d.air('spark', 'highpass', [1800, 5800], 0, h, .55, .8, .92); d.tone('sawtooth', 110, 860, 0, h, .08, h * .9); d.air('hiss', 'bandpass', [800, 4200, 900], h - .03, .18, 1.05, 1.4, .3); d.tone('sine', 190, 52, h, .22, .5); d.cry('zivra', [1.5, 2.4, 1.7], h * .6, .28, .5); },
    lunge: (d, h) => { d.air('hiss', 'bandpass', [900, 2100, 700], 0, h + .2, .8, 1.4, h / (h + .2)); d.air('stone', 'highpass', [1300, 2600], h * .6, .32, .4, .7, .2); d.air('spark', 'highpass', [2800, 4400], h, .24, .35, .7, .1); },
    super: (d, h) => { d.tone('sawtooth', 80, 960, 0, h, .12, h * .95); d.air('spark', 'highpass', [1600, 6400], 0, h, .8, .7, .95); d.tone('sine', 60, 130, 0, h, .4, h * .9); d.cry('zivra', [.8, 1.4, 2.2], h * .15, h * .85, .5); d.air('hiss', 'bandpass', [900, 5200, 1800], h - .02, .2, 1, 1.4, .4); d.cry('zivra', [1.8, 2.4, 1.6], h, .3, .5); },
    comet: (d, h) => { d.air('spark', 'highpass', [2000, 6000], 0, h, .7, .7, .95); [440, 659, 988].forEach((f, i) => d.tone('triangle', f * .5, f, i * h * .12, h * .8, .1, h * .6)); d.cry('zivra', [1.1, 1.8, 2.1], h * .2, h * .75, .48); },
    throw: (d, h) => { d.air('hiss', 'bandpass', [900, 2200, 1400], 0, h + .06, .4, 2, .7); },
  },
  kordrak: {
    light: (d, h) => { d.air('hiss', 'bandpass', [420, 1500, 800], 0, h + .09, .75, 1.5, .7); },
    light2: (d, h) => { d.air('hiss', 'bandpass', [360, 1250, 600], 0, h + .1, .85, 1.4, .7); d.cry('kordrak', [1.3, 1.5, 1.1], h * .5, .12, .26); },
    low: (d, h) => { d.air('hiss', 'bandpass', [600, 1200, 500], 0, h + .09, .75, 1.6, .7); },
    heavy: (d, h) => { d.air('hiss', 'bandpass', [160, 1000, 300], 0, h + .16, 1.25, 1.1, h / (h + .16)); d.tone('sine', 70, 120, 0, h + .08, .3, h); d.cry('kordrak', [1, 1.6, 1.1], h * .25, .32, .55); },
    lift: (d, h) => { d.air('hiss', 'bandpass', [200, 1500, 900], 0, h + .18, 1.15, 1.2, h / (h + .18)); d.cry('kordrak', [.9, 1.9, 1.6], h * .3, .32, .5); },
    // The tail: slow, fast, and the crack at its very tip.
    sweep: (d, h) => { d.air('hiss', 'bandpass', [140, 480, 300], 0, h * .75, .8, 1.3, .8); d.air('hiss', 'bandpass', [300, 2400, 500], h * .5, h * .5 + .14, 1.15, 1.2, h * .5 / (h * .5 + .14)); d.air('hiss', 'highpass', [5200, 2400], h, .035, .85, .8, .02); d.air('stone', 'highpass', [700, 1500], h * .7, .3, .45, .7, .35); d.cry('kordrak', [.9, 1.3, 1], h * .3, .28, .32); },
    // Hooves on stone, each heavier than the last, and breath between them.
    rush: (d, h) => { d.air('stone', 'bandpass', [900, 600], 0, .16, .7, .8, .1); for (let i = 0; i < 3; i++) { const t = h * .45 + i * .075; d.tone('sine', 120 + i * 8, 46, t, .11, .4 + i * .14); d.air('hiss', 'lowpass', [900, 240], t, .06, .35 + i * .1, 1, .05); } d.air('hiss', 'bandpass', [180, 900, 420], h * .4, h * .6 + .24, .9, 1.1, .6); d.cry('kordrak', [.8, 1.25, 1], h * .2, .5, .55); },
    // Up without a sound but breath. The floor answers in `BOOMS`.
    rise: (d, h) => { d.air('hiss', 'bandpass', [240, 700, 500], 0, h * .7, .4, 1.8, .8); d.cry('kordrak', [.7, 1.1, .8], h * .1, h, .4); },
    // The furnace draws breath and begins to rumble.
    shot: (d, h) => { d.air('hiss', 'bandpass', [240, 1900], 0, h, .7, 2.2, .92); d.air('fire', 'lowpass', [260, 1300], 0, h + .02, .9, .8, .9); d.tone('sine', 44, 96, 0, h, .45, h * .9); },
    airLight: (d, h) => { d.air('hiss', 'bandpass', [500, 1600, 800], 0, h + .09, .7, 1.5, .7); },
    airHeavy: (d, h) => { d.air('hiss', 'bandpass', [220, 1200, 400], 0, h + .15, 1.15, 1.2, h / (h + .15)); d.cry('kordrak', [1.1, 1.6, 1.2], h * .3, .3, .5); },
    // One roar of flame for every turn of the wheel: 360 degrees at 31 a tick.
    dive: (d, h) => { d.air('hiss', 'bandpass', [260, 800, 400], 0, h, .6, 1.4, .7); const turn = (360 / 31) * TICK; for (let i = 0; i < 4; i++) { d.air('fire', 'bandpass', [300, 1500, 420], h - .08 + i * turn, turn * 1.15, 1.5, .7, .45); d.air('hiss', 'bandpass', [260, 900, 300], h - .08 + i * turn, turn, .55, 1.2, .45); } d.cry('kordrak', [1.4, 1.2, .8], h - .05, .5, .45); },
    // Two fists: a creak of plates on the way up, the whole weight on the way down.
    crown: (d, h) => { d.air('stone', 'bandpass', [900, 1500], 0, h * .6, .4, .8, .5); d.tone('sine', 52, 88, 0, h * .8, .3, h * .6); d.air('hiss', 'bandpass', [1500, 220], h * .72, h * .28 + .14, 1.35, 1, .5); d.cry('kordrak', [.9, 1.7, 1], h * .55, .36, .6); },
    trick: (d, h) => { d.air('hiss', 'bandpass', [260, 2100], 0, h, .7, 2.2, .92); d.air('fire', 'lowpass', [700, 2600, 500], h - .02, .46, 1.7, .7, .12); d.air('hiss', 'bandpass', [1200, 420], h, .4, .6, .8, .1); d.tone('sawtooth', 78, 56, h, .4, .14, .02); d.cry('kordrak', [1.1, 1.4, .9], h, .42, .5); },
    elbow: (d, h) => { d.air('hiss', 'bandpass', [260, 1300, 480], 0, h + .1, 1, 1.3, .75); d.cry('kordrak', [1.2, 1.5, 1.1], h * .5, .16, .36); },
    butt: (d, h) => { d.air('hiss', 'bandpass', [420, 260], 0, h * .6, .4, 1.6, .8); d.air('hiss', 'bandpass', [260, 1500, 360], h * .55, h * .45 + .13, 1.2, 1.1, .5); d.cry('kordrak', [.9, 1.6, 1.2], h * .5, .26, .52); },
    stamp: (d, h) => { d.air('hiss', 'bandpass', [300, 900, 300], 0, h, .6, 1.4, .8); d.tone('sine', 125, 36, h, .26, .9); d.air('stone', 'bandpass', [1300, 600], h, .2, .75, .8, .04); },
    tail: (d, h) => { d.air('hiss', 'bandpass', [160, 620, 380], 0, h * .7, .8, 1.3, .8); d.air('hiss', 'bandpass', [380, 2900, 600], h * .5, h * .5 + .13, 1.2, 1.2, .5); d.air('hiss', 'highpass', [5600, 2600], h, .035, .95, .8, .02); d.cry('kordrak', [1, 1.5, 1.1], h * .35, .28, .42); },
    blast: (d, h) => { d.air('fire', 'lowpass', [300, 1700], 0, h, 1, .8, .92); d.tone('sine', 48, 110, 0, h, .4, h * .9); d.air('fire', 'bandpass', [2400, 380], h - .01, .34, 1.7, .6, .06); d.tone('sine', 150, 30, h, .4, .9); d.cry('kordrak', [1.1, 1.8, 1.1], h * .55, .4, .62); },
    lunge: (d, h) => { for (let i = 0; i < 2; i++) { d.tone('sine', 130 + i * 10, 44, i * h * .45, .12, .5 + i * .2); d.air('stone', 'bandpass', [1200, 600], i * h * .45, .1, .5, .8, .05); } d.air('hiss', 'bandpass', [200, 1100, 320], h * .4, h * .6 + .16, 1.2, 1.1, .6); d.cry('kordrak', [1, 1.5, 1.1], h * .4, .32, .55); },
    super: (d, h) => { d.air('fire', 'lowpass', [180, 2400], 0, h, 1.5, .8, .95); d.tone('sine', 36, 104, 0, h, .7, h * .9); [110, 164.8, 220].forEach((f, i) => d.tone('triangle', f, f * 1.5, i * h * .1, h * .85, .12, h * .6)); d.cry('kordrak', [.7, 1, 1.5], h * .1, h * .85, .5); },
    comet: (d, h) => { d.air('hiss', 'bandpass', [240, 1600], 0, h, .7, 1.8, .9); d.cry('kordrak', [.8, 1.3, 1.7], h * .1, h * .8, .6); d.tone('sine', 900, 90, h, .42, .22, .02); d.air('fire', 'bandpass', [1700, 420], h, .5, 1.6, .6, .3); },
    crater: (d) => { d.cry('kordrak', [1.2, 1, .7], .05, .5, .6); },
    throw: (d, h) => { d.air('hiss', 'bandpass', [400, 1100, 700], 0, h + .07, .55, 1.7, .7); },
  },
  // Wings and glass. He makes little noise until the moment it matters.
  tykhovii: {
    light: (d, h) => { d.air('hiss', 'bandpass', [900, 4200, 2000], 0, h + .06, .5, 2.2, .7); },
    light2: (d, h) => { d.air('hiss', 'bandpass', [800, 3600, 1700], 0, h + .07, .58, 2.2, .7); d.cry('tykhovii', [1.3, 1.5, 1.2], h * .5, .08, .18); },
    low: (d, h) => { d.air('hiss', 'bandpass', [1400, 3800, 2400], 0, h + .06, .42, 3, .7); },
    heavy: (d, h) => { wing(d, 0, h * 1.5, .6, 300); d.air('hiss', 'bandpass', [600, 2900, 900], h * .4, h * .6 + .13, 1, 1.5, .55); d.cry('tykhovii', [1.1, 1.6, 1.2], h * .5, .17, .38); },
    sweep: (d, h) => { d.air('hiss', 'bandpass', [2200, 5400, 3000], 0, h + .14, .65, 3, h / (h + .14)); d.air('hiss', 'bandpass', [420, 1700, 600], 0, h + .12, .7, 1.4, .7); },
    lift: (d, h) => { d.air('hiss', 'bandpass', [420, 3000, 1500], 0, h + .16, .95, 1.6, h / (h + .16)); wing(d, h * .5, .3, .5, 340); d.cry('tykhovii', [1, 1.9, 1.6], h * .4, .2, .4); },
    airLight: (d, h) => { d.air('hiss', 'bandpass', [900, 3800, 1800], 0, h + .06, .5, 2.2, .7); },
    airHeavy: (d, h) => { d.air('hiss', 'bandpass', [520, 2700, 900], 0, h + .12, .95, 1.6, h / (h + .12)); d.cry('tykhovii', [1.2, 1.6, 1.2], h * .4, .16, .34); },
    shot: (d, h) => { d.air('hiss', 'highpass', [5200, 7600], 0, h, .3, .8, .9); [988, 1318, 1760].forEach((f, i) => d.tone('sine', f, f, i * h * .25, h * .8, .06, h * .4)); },
    // One foot pushes off, then nothing but the edge on the ice.
    rush: (d, h) => { d.air('stone', 'highpass', [2400, 1800], 0, .08, .4, .8, .1); d.air('hiss', 'bandpass', [1900, 5600, 3400], 0, h + .34, .75, 3.6, .55); d.air('hiss', 'bandpass', [420, 2200, 700], h * .4, h * .6 + .24, .85, 1.4, .5); d.cry('tykhovii', [1, 1.7, 1.4], h * .55, .24, .42); },
    rise: (d, h) => { d.tone('sine', 58, 92, h * .3, h * .7, .4, h * .6); d.air('stone', 'highpass', [1800, 3600], h * .4, h * .6, .7, .8, .95); [660, 880, 1175, 1568].forEach((f, i) => d.tone('sine', f, f * 1.02, h * (.42 + i * .13), h * .3, .07, .05)); d.cry('tykhovii', [.9, 1.3, 1], h * .1, .24, .28); },
    dive: (d, h) => { d.air('hiss', 'bandpass', [900, 4200, 2400], 0, h + .3, .85, 2.2, .5); d.tone('sine', 1900, 620, h, .4, .08, .02); d.cry('tykhovii', [1.4, 1.8, 1.4], h * .5, .22, .38); },
    throw: (d, h) => { d.air('hiss', 'bandpass', [500, 1800, 800], 0, h + .08, .45, 1.5, .7); },
    crown: (d, h) => { wing(d, 0, h * .85, .7, 210); d.air('hiss', 'bandpass', [2600, 420], h * .72, h * .28 + .13, 1.2, 1.3, .5); d.cry('tykhovii', [1, 1.5, 1.1], h * .6, .2, .4); },
    /** he holds his breath: a thin glass tone and nothing else */
    trick: (d) => { ring(d, 1175, 0, .5, .09); d.tone('sine', 587, 587, .02, .46, .08, .2); d.air('hiss', 'highpass', [6800, 5200], 0, .45, .1, .8, .4); },
    reply: (d, h) => { d.air('hiss', 'bandpass', [900, 6200, 1800], 0, h + .1, 1.1, 1.6, .5); d.cry('tykhovii', [1.4, 2, 1.5], 0, .24, .5); },
    lunge: (d, h) => { d.air('hiss', 'bandpass', [2400, 5400, 3200], 0, h + .16, .6, 3.4, .5); d.air('hiss', 'bandpass', [420, 2100, 700], h * .3, h * .7 + .14, .95, 1.4, .55); d.cry('tykhovii', [1.1, 1.6, 1.2], h * .4, .18, .38); },
    wing: (d, h) => { wing(d, 0, h + .16, 1.1, 300); d.cry('tykhovii', [1.2, 1.5, 1.2], h * .5, .13, .3); },
    step: (d, h) => { d.air('hiss', 'bandpass', [520, 2300, 900], 0, h + .1, .85, 1.6, .7); wing(d, h * .5, .22, .4, 360); },
    scrape: (d, h) => { d.air('hiss', 'bandpass', [2600, 5600, 3000], 0, h + .1, .7, 3.4, .75); },
    whirl: (d, h) => { d.air('hiss', 'bandpass', [2000, 4600, 2600], 0, h * .9, .4, 3.4, .6); wing(d, h * .1, h * .6, .7, 260); wing(d, h * .6, h * .4 + .2, 1.2, 330); d.cry('tykhovii', [1.1, 1.8, 1.4], h * .5, .22, .44); },
    /** silence, then the beak */
    pierce: (d, h) => { d.tone('sine', 1568, 1568, 0, h * .8, .05, h * .5); d.air('hiss', 'bandpass', [1400, 6400, 1600], h * .62, h * .38 + .1, 1.2, 1.8, .6); d.cry('tykhovii', [1.5, 2.1, 1.5], h * .75, .18, .48); },
    super: (d, h) => { d.air('hiss', 'highpass', [4200, 7600], 0, h, .4, .8, .95); [392, 587, 784, 1175].forEach((f, i) => d.tone('sine', f, f * 1.5, i * h * .1, h * .85, .1, h * .6)); d.cry('tykhovii', [.9, 1.3, 1.7], h * .2, h * .7, .42); for (let i = 0; i < 7; i++) { const t = h + i * 6 * TICK; d.air('hiss', 'bandpass', [2400, 6200, 2200], t - .02, .07, .85, 2, .4); ring(d, 1175 * 1.122 ** i, t, .14, .09); } },
    comet: (d, h) => { wing(d, 0, h * .6, .9, 240); wing(d, h * .5, h * .5, .8, 300); [784, 988, 1318].forEach((f, i) => d.tone('sine', f * .5, f, i * h * .12, h * .8, .09, h * .6)); d.cry('tykhovii', [1, 1.6, 1.9], h * .25, h * .7, .44); },
  },
};

/** The floor's answer, started with the tick the move touches it. */
export const BOOMS: Record<string, (d: Desk) => void> = {
  /** the stomp and the four fangs of stone that follow it */
  'kordrak:rise': (d) => {
    d.tone('sine', 120, 26, 0, .55, 1.1); d.tone('triangle', 74, 30, .004, .3, .6); d.air('hiss', 'lowpass', [2600, 130], 0, .26, .8, .9, .01); d.air('stone', 'bandpass', [1500, 700], .02, .85, 1.3, .6, .04);
    for (let i = 0; i < 4; i++) { const t = .035 + i * .024 * 1.7; d.tone('triangle', 210 - i * 26, 70, t, .1, .42); d.air('stone', 'bandpass', [2200 - i * 330, 800], t, .13, .7, .9, .05); }
  },
  'zivra:dive': (d) => { d.tone('sine', 170, 42, 0, .22, .85); d.air('hiss', 'bandpass', [3800, 900], 0, .09, .8, 1, .02); d.air('spark', 'highpass', [2200, 4600], .01, .5, .85, .7, .04); d.tone('sawtooth', 1500, 110, 0, .2, .1); },
  'kordrak:dive': (d) => { d.tone('sine', 105, 23, 0, .8, 1.25); d.tone('triangle', 66, 28, .006, .42, .7); d.air('hiss', 'lowpass', [3800, 100], 0, .42, .9, .9, .01); d.air('stone', 'bandpass', [1300, 600], .03, 1, 1.4, .6, .05); d.air('fire', 'lowpass', [2200, 260], .01, .8, 1.5, .7, .06); },
  /** Ascension: heartbeats and a rising choir, the break at 1.03 s, wings, and the landing at 1.86 s. */
  'zivra:ascend': (d) => {
    for (const t of [.02, .3, .54, .74, .9]) { d.tone('sine', 78, 40, t, .16, .5 + t * .3); d.tone('sine', 62, 36, t + .1, .12, .3); }
    // Lightning answers four times on its way in.
    for (const t of [.27, .53, .77, .92]) { d.air('spark', 'highpass', [2400, 5200], t, .22, .4 + t * .3, .7, .03); d.air('hiss', 'bandpass', [3200, 700], t, .1, .4, 1, .03); }
    d.air('hiss', 'bandpass', [260, 3400], .1, .92, .5, 2, .97); [220, 277.2, 329.6, 440].forEach((f, i) => { d.tone('triangle', f * .5, f, .18 + i * .09, .9 - i * .09, .11, .6); d.tone('sine', f * .5 * 1.006, f * 1.006, .18 + i * .09, .9 - i * .09, .1, .6); });
    d.tone('sine', 150, 30, 1.03, .8, 1.1); d.air('hiss', 'lowpass', [6000, 240], 1.03, .5, .8, .8, .01); d.air('spark', 'highpass', [1800, 5600], 1.04, .8, .75, .7, .03); d.cry('zivra', [1.3, 2.3, 1.7], 1.05, .75, .6);
    [440, 554.4, 659.3, 880, 1318.5].forEach((f, i) => { d.tone('triangle', f, f, 1.03 + i * .018, 1.3 - i * .12, .13 - i * .012, .01); d.tone('sine', f * 2.003, f * 2, 1.03 + i * .018, .7, .035, .01); });
    for (const [t, v] of [[1.05, .75], [1.36, .5], [1.62, .4]]) d.air('hiss', 'bandpass', [240, 1500, 380], t, .27, v, 1.2, .4);
    d.tone('sine', 120, 44, 1.86, .18, .5); d.air('hiss', 'bandpass', [1200, 400], 1.86, .14, .4, 1, .04);
  },
  'kordrak:ascend': (d) => {
    for (const t of [.02, .3, .54, .74, .9]) { d.tone('sine', 62, 30, t, .2, .7 + t * .3); d.tone('sine', 50, 28, t + .11, .14, .4); }
    for (const t of [.27, .53, .77, .92]) { d.air('fire', 'bandpass', [420, 1500, 400], t, .34, .9, .6, .2); d.air('stone', 'bandpass', [1300, 700], t, .3, .5, .7, .05); }
    d.air('fire', 'lowpass', [200, 2200], .1, .92, 1.1, .8, .97); [146.8, 185, 220, 293.7].forEach((f, i) => { d.tone('sawtooth', f * .5, f, .18 + i * .09, .9 - i * .09, .035, .6); d.tone('triangle', f * .5, f * 1.004, .18 + i * .09, .9 - i * .09, .12, .6); });
    d.tone('sine', 110, 23, 1.03, 1, 1.25); d.air('hiss', 'lowpass', [4200, 130], 1.03, .55, .9, .8, .01); d.air('fire', 'bandpass', [600, 1700, 380], 1.03, 1, 1.5, .6, .06); d.cry('kordrak', [1, 1.8, 1.1], 1.05, .95, .8);
    // A hammer on the anvil of dawn.
    [587.3, 1245, 1890].forEach((f, i) => d.tone('triangle', f, f * .995, 1.03, .9 - i * .22, .17 - i * .045, .002)); [146.8, 220, 293.7, 370, 440].forEach((f, i) => d.tone('triangle', f, f, 1.03 + i * .02, 1.3 - i * .1, .12, .01));
    for (const [t, v] of [[1.06, .85], [1.42, .55]]) d.air('hiss', 'bandpass', [170, 1000, 280], t, .34, v, 1.1, .4);
    d.tone('sine', 95, 28, 1.86, .4, .95); d.air('stone', 'bandpass', [1400, 700], 1.87, .4, .7, .7, .05); d.air('hiss', 'lowpass', [1500, 160], 1.86, .22, .6, .9, .02);
  },
  // ---- the arenas themselves ----
  /** the floor of the terraces swells for 1.4 s before it opens */
  'forge:omen': (d) => {
    d.tone('sine', 34, 62, 0, 1.4, .8, 1.1); d.air('stone', 'bandpass', [500, 1500], 0, 1.4, .9, .7, .9); d.air('fire', 'lowpass', [180, 1500], .1, 1.3, 1, .8, .95);
    for (const [t, v] of [[.06, .3], [.42, .4], [.74, .5], [1.0, .6], [1.2, .7]]) { d.tone('triangle', 150, 60, t, .09, v); d.air('stone', 'bandpass', [2100, 800], t, .16, v, .9, .04); }
  },
  'forge:erupt': (d) => {
    d.tone('sine', 98, 24, 0, .9, 1.15); d.tone('triangle', 70, 30, .005, .4, .6); d.air('hiss', 'lowpass', [4200, 180], 0, .5, .85, .9, .01); d.air('fire', 'bandpass', [420, 1500, 380], 0, 1.15, 1.6, .6, .1); d.air('stone', 'bandpass', [1500, 700], .05, .9, .8, .7, .05);
  },
  'forge:scald': (d) => { d.air('hiss', 'highpass', [4200, 2600], 0, .55, .55, .8, .03); d.air('fire', 'bandpass', [1100, 380], 0, .5, 1.2, .7, .05); d.tone('sine', 140, 40, 0, .26, .85); },
  /** the seams of the rift fill with current: a whine that climbs for 1.2 s */
  'rift:omen': (d) => {
    d.tone('sawtooth', 58, 232, 0, 1.2, .10, .9); d.tone('triangle', 116, 932, 0, 1.2, .16, .95); d.tone('sine', 233, 1864, .2, 1, .06, .8); d.air('spark', 'highpass', [2600, 5200], .1, 1.1, .55, .7, .95);
    for (const t of [.12, .45, .7, .88, 1.02, 1.12]) d.air('spark', 'highpass', [3000, 6000], t, .07, .4 + t * .3, .8, .05);
  },
  'rift:erupt': (d) => {
    d.tone('sawtooth', 1700, 58, 0, .32, .15); d.tone('sine', 128, 36, 0, .4, .85); d.air('spark', 'highpass', [1700, 5400], 0, .5, 1.05, .7, .02); d.air('hiss', 'bandpass', [5200, 900], 0, .16, .7, 1, .01); d.tone('square', 116, 110, .01, .3, .08);
  },
  'rift:scald': (d) => { d.air('spark', 'highpass', [2000, 4800], 0, .34, .95, .8, .02); d.tone('square', 220, 98, 0, .2, .12); d.tone('sine', 170, 50, 0, .18, .6); },
  /** the small sun leaves his hands and rolls away over the stone */
  'kordrak:sun': (d) => { d.tone('sine', 130, 24, 0, 1, 1.2); d.tone('triangle', 72, 32, .005, .5, .6); d.air('hiss', 'lowpass', [4600, 200], 0, .45, .9, .9, .01); d.air('fire', 'bandpass', [420, 1300, 300], 0, 1.7, 1.25, .6, .12); d.air('stone', 'bandpass', [900, 500], .05, 1.3, .7, .7, .2); d.cry('kordrak', [1.3, 1.8, .7], 0, .8, .8); },
  'kordrak:crater': (d) => { d.tone('sine', 112, 20, 0, 1.3, 1.35); d.tone('triangle', 66, 24, .005, .7, .8); d.air('hiss', 'lowpass', [6200, 90], 0, .8, 1, .9, .01); d.air('stone', 'bandpass', [1600, 500], .02, 1.4, 1.5, .6, .04); d.air('fire', 'bandpass', [700, 1500, 280], .02, 1.2, 1.7, .6, .08); for (let i = 0; i < 4; i++) d.tone('triangle', 190 - i * 22, 66, .06 + i * .05, .1, .36); },
  /** one bolt of the hail */
  'zivra:bolt': (d) => { d.tone('sawtooth', 2700, 300, 0, .13, .15); d.air('spark', 'highpass', [2600, 5600], 0, .24, .85, .7, .03); d.air('hiss', 'bandpass', [4200, 1100], 0, .1, .5, 1.3, .1); },
  /** up, over and away: fur and air for her, weight and stone for him */
  'zivra:jump': (d) => { d.tone('sine', 190, 420, 0, .09, .16); d.air('hiss', 'bandpass', [600, 2400, 1100], 0, .2, .42, 1.6, .4); },
  'kordrak:jump': (d) => { d.tone('sine', 110, 54, 0, .14, .42); d.air('stone', 'bandpass', [900, 1700], 0, .12, .24, .8, .1); d.air('hiss', 'bandpass', [260, 1100, 420], .02, .26, .5, 1.2, .4); },
  'zivra:dash': (d) => { d.air('stone', 'highpass', [1800, 2600], 0, .06, .2, .7, .1); d.air('hiss', 'bandpass', [700, 3200, 900], .02, .22, .55, 1.5, .4); d.tone('sine', 120, 64, .17, .06, .2); },
  'kordrak:dash': (d) => { d.tone('sine', 104, 46, 0, .13, .45); d.tone('sine', 96, 44, .13, .12, .36); d.air('hiss', 'bandpass', [240, 1300, 380], 0, .27, .6, 1.2, .4); d.air('stone', 'bandpass', [1200, 700], .13, .1, .2, .8, .1); },
  'zivra:backdash': (d) => { d.air('hiss', 'bandpass', [900, 2600, 1000], 0, .26, .5, 1.7, .45); d.tone('sine', 150, 80, .11, .05, .16); d.tone('sine', 128, 60, .25, .06, .24); },
  'kordrak:backdash': (d) => { d.tone('sine', 88, 40, .05, .16, .42); d.air('stone', 'bandpass', [700, 1500, 600], .04, .22, .42, .8, .4); d.tone('sine', 100, 42, .23, .14, .46); },
  /** a light body bounces once, a heavy one does not */
  'zivra:fall': (d) => { d.tone('sine', 140, 44, 0, .16, .7); d.air('hiss', 'lowpass', [1300, 160], 0, .14, .5, .9, .02); d.tone('sine', 120, 52, .18, .09, .3); d.air('hiss', 'bandpass', [1500, 700], .18, .1, .2, 1, .05); },
  'kordrak:fall': (d) => { d.tone('sine', 98, 25, 0, .42, 1.05); d.tone('triangle', 62, 30, .004, .2, .4); d.air('hiss', 'lowpass', [1600, 90], 0, .3, .8, .9, .01); d.air('stone', 'bandpass', [1300, 700], .02, .42, .6, .7, .04); },
  /** she lands on all fours */
  'zivra:land': (d) => { d.tone('sine', 130, 62, 0, .06, .22); d.air('hiss', 'bandpass', [1300, 500], 0, .06, .24, 1, .05); },
  'kordrak:land': (d) => { d.tone('sine', 96, 36, 0, .16, .55); d.air('hiss', 'lowpass', [900, 160], 0, .12, .45, .9, .03); d.air('stone', 'bandpass', [1400, 900], .01, .18, .22, .8, .05); },
  'zivra:shot': (d) => { d.tone('sawtooth', 340, 2300, 0, .13, .16); d.tone('square', 1700, 240, .02, .2, .07); d.air('spark', 'highpass', [2200, 5600], 0, .42, .9, .7, .03); d.air('hiss', 'bandpass', [1200, 5200, 3200], 0, .22, .5, 1.3, .3); d.cry('zivra', [1.4, 2, 1.5], 0, .24, .4); },
  'kordrak:shot': (d) => { d.tone('sine', 150, 36, 0, .5, .95); d.air('hiss', 'lowpass', [600, 2600, 300], 0, .5, .8, .9, .18); d.air('fire', 'bandpass', [500, 1500, 420], 0, .95, 1.7, .6, .1); d.cry('kordrak', [1.3, 1.7, .8], 0, .48, .7); },
  /** grip, yank */
  // ---- the ice crane ----
  'tykhovii:shot': (d) => { wing(d, 0, .2, .7, 480); d.air('hiss', 'bandpass', [1800, 6200, 4200], 0, .34, .6, 3, .2); ring(d, 1760, 0, .4, .2); ring(d, 2637, .03, .25, .08); d.cry('tykhovii', [1.1, 1.5, 1.3], 0, .14, .3); },
  /** a feather out of the white rain */
  'tykhovii:bolt': (d) => { d.air('hiss', 'bandpass', [5200, 1700], 0, .14, .6, 3, .1); ring(d, 1568 * (1 + Math.floor(Math.random() * 4) * .1225), 0, .3, .15); },
  /** the pillar: a deep crack under the floor, then the whole height of it rings */
  'tykhovii:rise': (d) => { d.tone('sine', 118, 34, 0, .4, .95); crack(d, 0, 1, 2800); d.air('stone', 'bandpass', [2400, 1200], 0, .5, 1.1, .8, .08); [392, 587, 784, 1175].forEach((f, i) => ring(d, f, i * .022, .75 - i * .1, .2 - i * .03)); d.air('hiss', 'bandpass', [900, 5200, 2600], 0, .3, .5, 1.6, .5); },
  'tykhovii:shatter': (d) => { crack(d, 0, .7, 3000); for (let i = 0; i < 7; i++) ring(d, 1200 + Math.random() * 2600, i * .028 + Math.random() * .02, .18, .08); d.air('stone', 'highpass', [3000, 2000], 0, .45, .8, .8, .04); },
  /** the third layer of rime, and then the ice around the feet */
  'tykhovii:rimed': (d) => { ring(d, 1318, 0, .45, .14); ring(d, 1976, .06, .4, .11); d.air('hiss', 'highpass', [5200, 7200], 0, .3, .2, .8, .5); },
  'tykhovii:bind': (d) => { crack(d, 0, 1); for (let i = 0; i < 6; i++) { ring(d, 620 * 1.19 ** i, i * .035, .3, .12); d.air('stone', 'highpass', [2200 + i * 300, 1800], i * .035, .1, .5, .9, .05); } d.tone('sine', 140, 46, 0, .3, .8); },
  /** still water answers */
  'tykhovii:mirror': (d) => { [523, 784, 1047, 1568, 2093].forEach((f, i) => ring(d, f, i * .012, .9 - i * .12, .2 - i * .028)); crack(d, .01, .9); d.air('hiss', 'highpass', [7000, 3400], 0, .16, .5, .8, .02); d.tone('sine', 170, 60, 0, .25, .7); },
  'tykhovii:jump': (d) => { wing(d, 0, .26, .55); d.tone('sine', 150, 250, 0, .08, .16); },
  'tykhovii:land': (d) => { d.tone('sine', 120, 56, 0, .08, .3); wing(d, 0, .16, .28, 420); ring(d, 2100, .005, .07, .05); },
  'tykhovii:dive': (d) => { d.tone('sine', 150, 38, 0, .3, .95); crack(d, 0, .9, 3000); [659, 988, 1318].forEach((f, i) => ring(d, f, i * .015, .4, .14)); d.air('stone', 'highpass', [2400, 1500], .02, .5, .8, .8, .05); },
  /** claws on ice: one long clean stroke */
  'tykhovii:dash': (d) => { d.air('hiss', 'bandpass', [2600, 5200, 3400], 0, .24, .4, 3.4, .3); d.air('hiss', 'bandpass', [500, 1500, 700], 0, .22, .35, 1.3, .4); ring(d, 2400, 0, .06, .05); },
  'tykhovii:backdash': (d) => { wing(d, 0, .22, .5, 380); d.air('hiss', 'bandpass', [4200, 2600], .14, .16, .32, 3.2, .3); d.tone('sine', 124, 60, .24, .06, .24); },
  'tykhovii:fall': (d) => { d.tone('sine', 126, 38, 0, .2, .75); wing(d, .02, .3, .5, 260); d.air('hiss', 'lowpass', [1400, 150], 0, .16, .5, .9, .02); d.tone('sine', 112, 48, .2, .09, .26); },
  'tykhovii:throw': (d) => { d.air('hiss', 'bandpass', [2400, 800], 0, .06, .6, 2, .03); wing(d, .04, .34, .8, 260); d.tone('triangle', 230, 110, 0, .1, .4); d.cry('tykhovii', [1, 1.3, 1.1], .05, .2, .3); },
  /** Ascension of the crane: water drops in a cave, a glass choir, the ice breaks, and then wings. */
  'tykhovii:ascend': (d) => {
    [[.02, 880], [.3, 988], [.54, 1175], [.74, 1318], [.9, 1480]].forEach(([t, f]) => { ring(d, f, t, .5, .13 + t * .08); d.tone('sine', 70, 38, t, .16, .4 + t * .3); }); for (const t of [.27, .53, .77, .92]) crack(d, t, .3 + t * .4, 3200);
    d.air('hiss', 'bandpass', [400, 5200], .1, .92, .45, 2.4, .97); [196, 247, 294, 392].forEach((f, i) => { d.tone('sine', f, f * 2, .18 + i * .09, .9 - i * .09, .13, .6); d.tone('triangle', f * 1.006, f * 2.01, .18 + i * .09, .9 - i * .09, .07, .6); });
    d.tone('sine', 140, 30, 1.03, .8, 1.1); crack(d, 1.03, 1, 2600); d.air('stone', 'highpass', [2800, 1600], 1.04, .8, .9, .8, .04); d.cry('tykhovii', [1.1, 1.8, 1.5], 1.05, .8, .55);
    [392, 494, 587, 784, 1175, 1568].forEach((f, i) => ring(d, f, 1.03 + i * .02, 1.4 - i * .12, .15 - i * .014));
    for (const [t, v] of [[1.05, .8], [1.36, .55], [1.62, .42]]) wing(d, t, .3, v, 260); d.tone('sine', 116, 44, 1.86, .18, .5); ring(d, 1760, 1.87, .4, .08);
  },
  /** hush: everything stops but the ice; pass: one line; crack: it starts to give; lift: wings */
  'tykhovii:hush': (d) => { d.tone('sine', 52, 38, 0, 1.4, .6, .2); [784, 1175, 1760].forEach((f, i) => ring(d, f, .04 + i * .11, 1.2, .1)); d.air('hiss', 'bandpass', [600, 2600, 900], 0, .9, .3, 3, .3); d.air('stone', 'highpass', [3600, 2600], .1, .9, .3, .8, .4); },
  'tykhovii:pass': (d) => { d.air('hiss', 'highpass', [7600, 4200], 0, .09, .9, .7, .02); d.tone('sine', 3136, 3120, 0, 1.1, .11, .002); d.tone('sine', 4699, 4680, .004, .7, .05, .002); d.air('hiss', 'bandpass', [5200, 900], 0, .2, .6, 1.6, .03); },
  'tykhovii:crack': (d) => { crack(d, 0, .9, 2600 + Math.random() * 900); ring(d, 900 + Math.random() * 700, 0, .2, .14); d.tone('sine', 150, 70, 0, .07, .35); },
  'tykhovii:lift': (d) => { wing(d, 0, .26, 1, 230); d.tone('sine', 84, 60, .05, .14, .3); },
  'tykhovii:crash': (d) => { d.tone('sine', 150, 26, 0, 1.2, 1.2); crack(d, 0, 1, 2400); crack(d, .05, .8, 3400); d.air('stone', 'highpass', [2600, 1500], 0, 1.4, 1.3, .7, .03); d.air('hiss', 'lowpass', [7200, 120], 0, .9, .8, .9, .01); for (let i = 0; i < 12; i++) ring(d, 700 + Math.random() * 2800, .03 + i * .055, .5, .09); },
  'zivra:throw': (d) => { d.air('hiss', 'bandpass', [3000, 900], 0, .05, .6, 2.2, .03); d.tone('triangle', 260, 120, 0, .09, .42); d.air('hiss', 'bandpass', [500, 1500, 700], .05, .22, .4, 1.4, .5); d.cry('zivra', [1.1, 1.5, 1.2], .04, .18, .34); },
  'kordrak:throw': (d) => { d.air('hiss', 'bandpass', [1600, 500], 0, .07, .75, 1.8, .03); d.tone('triangle', 170, 70, 0, .13, .65); d.air('hiss', 'bandpass', [260, 800, 420], .06, .28, .5, 1.3, .5); d.cry('kordrak', [.8, 1.1, .9], .04, .26, .42); },
};

type Blow = 'glass' | 'claw' | 'kick' | 'fist' | 'horn' | 'tail' | 'body';
const BLOW: Record<CharId, Record<string, Blow>> = {
  zivra: { light: 'claw', light2: 'claw', low: 'claw', airLight: 'claw', throw: 'body', finale: 'claw', trick: 'claw', super: 'claw', fang: 'body' },
  kordrak: { sweep: 'tail', rush: 'horn', lift: 'horn', rise: 'body', dive: 'body', throw: 'body', finale: 'body', trick: 'body', lunge: 'horn', butt: 'horn', tail: 'tail', stamp: 'body', blast: 'body', comet: 'body', crater: 'body' },
  tykhovii: { heavy: 'kick', low: 'kick', sweep: 'kick', lift: 'kick', airHeavy: 'kick', dive: 'kick', lunge: 'kick', step: 'kick', scrape: 'kick', throw: 'body', crown: 'body', rise: 'body', finale: 'body' },
};
/** Contact. Three layers: the snap of the surface, the weight behind it, and the element that burns or stings after. */
export function impact(desk: Desk, e: Extract<GameEvent, { type: 'hit' }>, by: CharId, move: string, bolt: boolean) {
  const kind: Blow = bolt ? 'body' : BLOW[by][move] ?? (by === 'zivra' ? 'kick' : by === 'tykhovii' ? 'glass' : 'fist'), big = e.heavy ? 1 : .55, v = .94 + Math.random() * .12, storm = e.element === 'storm', frost = e.element === 'frost', gain = by === 'zivra' ? (e.heavy ? 1.5 : 1.75) : by === 'tykhovii' ? 1.5 : 1.3;
  const d: Desk = { tone: (y, a, b, t, l, g, k) => desk.tone(y, a, b, t, l, g * gain, k), air: (n, k, f, t, l, g, q, s) => desk.air(n, k, f, t, l, g * gain, q, s), cry: desk.cry };
  d.air('hiss', 'highpass', [3200, 1800], 0, .012 + big * .008, .55 + big * .3, .7, .02);
  if (kind === 'glass') { d.air('hiss', 'bandpass', [3600 * v, 900], 0, .06, .85, 1.5, .02); ring(d, 1480 * v, 0, .16 + big * .1, .2); d.tone('sine', 190 * v, 52, 0, .13 + big * .08, .55 + big * .45); }
  else if (kind === 'claw') { for (let i = 0; i < (e.heavy ? 4 : 3); i++) d.air('hiss', 'bandpass', [(4200 - i * 700) * v, 1300], i * .013, .045, .62, 1.8, .05); d.tone('sine', 230 * v, 74, 0, .1, .5 + big * .4); }
  else if (kind === 'kick') { d.air('hiss', 'bandpass', [2100 * v, 620], 0, .075, 1, 1.1, .02); d.tone('sine', 200 * v, 48, 0, .2, .55 + big * .45); d.tone('triangle', 420 * v, 130, 0, .05, .3); }
  else if (kind === 'fist') { d.air('hiss', 'lowpass', [2600 * v, 240], 0, .1 + big * .06, .85, 1.1, .01); d.tone('sine', 150 * v, 38, 0, .2 + big * .12, .6 + big * .5); d.tone('square', 210 * v, 60, 0, .045, .16); }
  else if (kind === 'horn') { d.tone('triangle', 540 * v, 250, 0, .09, .6); d.tone('triangle', 810 * v, 430, .004, .06, .3); d.tone('sine', 160 * v, 34, 0, .36, 1); d.air('hiss', 'lowpass', [1900, 180], 0, .18, .7, 1, .01); }
  else if (kind === 'tail') { d.air('hiss', 'bandpass', [3000 * v, 700], 0, .06, 1.15, .8, .01); d.air('hiss', 'bandpass', [1500, 500], .02, .07, .6, 1, .05); d.tone('sine', 175 * v, 42, 0, .24, .9); }
  else { d.air('hiss', 'lowpass', [3200, 170], 0, .24, .85, 1, .01); d.tone('sine', 135 * v, 30, 0, .4, 1); d.tone('triangle', 82, 30, .005, .24, .5); }
  if (storm && (e.special || e.heavy)) { d.air('spark', 'highpass', [2400, 5000], .005, e.special ? .42 : .24, e.special ? .85 : .5, .7, .03); d.tone('sawtooth', 1900 * v, 170, 0, .16, .08); }
  if (frost && (e.special || e.heavy)) { crack(d, .004, e.special ? .8 : .5); ring(d, 940 * v, .006, e.special ? .5 : .3, .2); ring(d, 1410 * v, .03, .26, .1); d.air('stone', 'highpass', [2600, 1800], .03, e.special ? .5 : .28, .6, .8, .05); }
  if (e.element === 'ember' && (e.special || e.heavy)) { d.air('fire', 'bandpass', [900, 300], .01, e.special ? .6 : .34, e.special ? 1.4 : .8, .6, .06); }
  if (e.counter) { d.tone('triangle', 1760, 1700, .005, .34, .16); d.tone('triangle', 2637, 2560, .012, .26, .1); }
}
/** Fur and bracers muffle a blow; plates ring. */
export function guarded(d: Desk, who: CharId, heavy: boolean) {
  const k = heavy ? 1 : .7;
  if (who === 'zivra') { d.air('hiss', 'bandpass', [1500, 500], 0, .08, .7 * k, 1.2, .02); d.tone('triangle', 330, 150, 0, .08, .5 * k); d.tone('sine', 140, 60, 0, .12, .5 * k); }
  else if (who === 'tykhovii') { d.air('hiss', 'bandpass', [2200, 700], 0, .1, .7 * k, 1.1, .02); ring(d, 1180, 0, .13, .22 * k); d.tone('sine', 150, 62, 0, .11, .5 * k); }
  else { d.tone('triangle', 640, 520, 0, .16, .42 * k); d.tone('triangle', 1010, 900, .003, .1, .22 * k); d.air('stone', 'bandpass', [2000, 1200], 0, .07, .6 * k, 1, .02); d.tone('sine', 120, 48, 0, .14, .6 * k); }
}
/** Pain is not one cry: it depends on how much of it there was. */
export function pain(d: Desk, who: CharId, damage: number) {
  const k = Math.min(1, damage / 120), z = who === 'zivra'; if (who === 'tykhovii') { d.cry(who, [1.3 + k * .5, 1.5, .8], .02, .16 + k * .2, .22 + k * .24); return; } d.cry(who, z ? [1.9 + k * .3, 1.6, .9] : [1.5, 1.2 + k * .2, .7], .02, (z ? .17 : .26) + k * .16, .22 + k * .26);
}
