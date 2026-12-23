import { TICK, crack, ring, slam, wing } from '../../audio/foley';
import type { Voice } from '../../audio/voice';

export const crane: Voice = {
  throat: { kind: 'call', pitch: 262, length: .9, breath: .22 }, root: 57, loud: 1.5,
  plain: 'glass', gain: [1.5, 1.5], stomp: 'mark',
  guarded(d, k) { d.air('hiss', 'bandpass', [2200, 700], 0, .1, .7 * k, 1.1, .02); ring(d, 1180, 0, .13, .22 * k); d.tone('sine', 150, 62, 0, .11, .5 * k); },
  pain(d, k) { d.cry([1.3 + k * .5, 1.5, .8], .02, .16 + k * .2, .22 + k * .24); },
  dips: { hush: [.8, 1.2], pass: [.8, .7] },
  /** `h` = seconds from the start of the move to the moment it can land: every swing is loudest there. */
  swings: {
    light: (d, h) => { d.air('hiss', 'bandpass', [900, 4200, 2000], 0, h + .06, .5, 2.2, .7); },
    light2: (d, h) => { d.air('hiss', 'bandpass', [800, 3600, 1700], 0, h + .07, .58, 2.2, .7); d.cry([1.3, 1.5, 1.2], h * .5, .08, .18); },
    low: (d, h) => { d.air('hiss', 'bandpass', [1400, 3800, 2400], 0, h + .06, .42, 3, .7); },
    heavy: (d, h) => { wing(d, 0, h * 1.5, .6, 300); d.air('hiss', 'bandpass', [600, 2900, 900], h * .4, h * .6 + .13, 1, 1.5, .55); d.cry([1.1, 1.6, 1.2], h * .5, .17, .38); },
    sweep: (d, h) => { d.air('hiss', 'bandpass', [2200, 5400, 3000], 0, h + .14, .65, 3, h / (h + .14)); d.air('hiss', 'bandpass', [420, 1700, 600], 0, h + .12, .7, 1.4, .7); },
    lift: (d, h) => { d.air('hiss', 'bandpass', [420, 3000, 1500], 0, h + .16, .95, 1.6, h / (h + .16)); wing(d, h * .5, .3, .5, 340); d.cry([1, 1.9, 1.6], h * .4, .2, .4); },
    airLight: (d, h) => { d.air('hiss', 'bandpass', [900, 3800, 1800], 0, h + .06, .5, 2.2, .7); },
    airHeavy: (d, h) => { d.air('hiss', 'bandpass', [520, 2700, 900], 0, h + .12, .95, 1.6, h / (h + .12)); d.cry([1.2, 1.6, 1.2], h * .4, .16, .34); },
    shot: (d, h) => { d.air('hiss', 'highpass', [5200, 7600], 0, h, .3, .8, .9); [988, 1318, 1760].forEach((f, i) => d.tone('sine', f, f, i * h * .25, h * .8, .06, h * .4)); },
    // One foot pushes off, then nothing but the edge on the ice.
    rush: (d, h) => { d.air('stone', 'highpass', [2400, 1800], 0, .08, .4, .8, .1); d.air('hiss', 'bandpass', [1900, 5600, 3400], 0, h + .34, .75, 3.6, .55); d.air('hiss', 'bandpass', [420, 2200, 700], h * .4, h * .6 + .24, .85, 1.4, .5); d.cry([1, 1.7, 1.4], h * .55, .24, .42); },
    rise: (d, h) => { d.tone('sine', 58, 92, h * .3, h * .7, .4, h * .6); d.air('stone', 'highpass', [1800, 3600], h * .4, h * .6, .7, .8, .95); [660, 880, 1175, 1568].forEach((f, i) => d.tone('sine', f, f * 1.02, h * (.42 + i * .13), h * .3, .07, .05)); d.cry([.9, 1.3, 1], h * .1, .24, .28); },
    dive: (d, h) => { d.air('hiss', 'bandpass', [900, 4200, 2400], 0, h + .3, .85, 2.2, .5); d.tone('sine', 1900, 620, h, .4, .08, .02); d.cry([1.4, 1.8, 1.4], h * .5, .22, .38); },
    throw: (d, h) => { d.air('hiss', 'bandpass', [500, 1800, 800], 0, h + .08, .45, 1.5, .7); },
    crown: (d, h) => { wing(d, 0, h * .85, .7, 210); d.air('hiss', 'bandpass', [2600, 420], h * .72, h * .28 + .13, 1.2, 1.3, .5); d.cry([1, 1.5, 1.1], h * .6, .2, .4); },
    /** he holds his breath: a thin glass tone and nothing else */
    trick: (d) => { ring(d, 1175, 0, .5, .09); d.tone('sine', 587, 587, .02, .46, .08, .2); d.air('hiss', 'highpass', [6800, 5200], 0, .45, .1, .8, .4); },
    reply: (d, h) => { d.air('hiss', 'bandpass', [900, 6200, 1800], 0, h + .1, 1.1, 1.6, .5); d.cry([1.4, 2, 1.5], 0, .24, .5); },
    lunge: (d, h) => { d.air('hiss', 'bandpass', [2400, 5400, 3200], 0, h + .16, .6, 3.4, .5); d.air('hiss', 'bandpass', [420, 2100, 700], h * .3, h * .7 + .14, .95, 1.4, .55); d.cry([1.1, 1.6, 1.2], h * .4, .18, .38); },
    wing: (d, h) => { wing(d, 0, h + .16, 1.1, 300); d.cry([1.2, 1.5, 1.2], h * .5, .13, .3); },
    step: (d, h) => { d.air('hiss', 'bandpass', [520, 2300, 900], 0, h + .1, .85, 1.6, .7); wing(d, h * .5, .22, .4, 360); },
    scrape: (d, h) => { d.air('hiss', 'bandpass', [2600, 5600, 3000], 0, h + .1, .7, 3.4, .75); },
    whirl: (d, h) => { d.air('hiss', 'bandpass', [2000, 4600, 2600], 0, h * .9, .4, 3.4, .6); wing(d, h * .1, h * .6, .7, 260); wing(d, h * .6, h * .4 + .2, 1.2, 330); d.cry([1.1, 1.8, 1.4], h * .5, .22, .44); },
    /** silence, then the beak */
    pierce: (d, h) => { d.tone('sine', 1568, 1568, 0, h * .8, .05, h * .5); d.air('hiss', 'bandpass', [1400, 6400, 1600], h * .62, h * .38 + .1, 1.2, 1.8, .6); d.cry([1.5, 2.1, 1.5], h * .75, .18, .48); },
    super: (d, h) => { d.air('hiss', 'highpass', [4200, 7600], 0, h, .4, .8, .95); [392, 587, 784, 1175].forEach((f, i) => d.tone('sine', f, f * 1.5, i * h * .1, h * .85, .1, h * .6)); d.cry([.9, 1.3, 1.7], h * .2, h * .7, .42); for (let i = 0; i < 7; i++) { const t = h + i * 6 * TICK; d.air('hiss', 'bandpass', [2400, 6200, 2200], t - .02, .07, .85, 2, .4); ring(d, 1175 * 1.122 ** i, t, .14, .09); } },
    comet: (d, h) => { wing(d, 0, h * .6, .9, 240); wing(d, h * .5, h * .5, .8, 300); [784, 988, 1318].forEach((f, i) => d.tone('sine', f * .5, f, i * h * .12, h * .8, .09, h * .6)); d.cry([1, 1.6, 1.9], h * .25, h * .7, .44); },
  },
  blows: { heavy: 'kick', low: 'kick', sweep: 'kick', lift: 'kick', airHeavy: 'kick', dive: 'kick', lunge: 'kick', step: 'kick', scrape: 'kick', throw: 'body', crown: 'body', rise: 'body', finale: 'body' },
  sounds: {
    /** grip, yank */
    shot: (d) => { wing(d, 0, .2, .7, 480); d.air('hiss', 'bandpass', [1800, 6200, 4200], 0, .34, .6, 3, .2); ring(d, 1760, 0, .4, .2); ring(d, 2637, .03, .25, .08); d.cry([1.1, 1.5, 1.3], 0, .14, .3); },
    /** a feather out of the white rain */
    bolt: (d) => { d.air('hiss', 'bandpass', [5200, 1700], 0, .14, .6, 3, .1); ring(d, 1568 * (1 + Math.floor(Math.random() * 4) * .1225), 0, .3, .15); },
    /** the pillar: a deep crack under the floor, then the whole height of it rings */
    rise: (d) => { d.tone('sine', 118, 34, 0, .4, .95); crack(d, 0, 1, 2800); d.air('stone', 'bandpass', [2400, 1200], 0, .5, 1.1, .8, .08); [392, 587, 784, 1175].forEach((f, i) => ring(d, f, i * .022, .75 - i * .1, .2 - i * .03)); d.air('hiss', 'bandpass', [900, 5200, 2600], 0, .3, .5, 1.6, .5); },
    shatter: (d) => { crack(d, 0, .7, 3000); for (let i = 0; i < 7; i++) ring(d, 1200 + Math.random() * 2600, i * .028 + Math.random() * .02, .18, .08); d.air('stone', 'highpass', [3000, 2000], 0, .45, .8, .8, .04); },
    jump: (d) => { wing(d, 0, .26, .55); d.tone('sine', 150, 250, 0, .08, .16); },
    land: (d) => { d.tone('sine', 120, 56, 0, .08, .3); wing(d, 0, .16, .28, 420); ring(d, 2100, .005, .07, .05); },
    dive: (d) => { d.tone('sine', 150, 38, 0, .3, .95); crack(d, 0, .9, 3000); [659, 988, 1318].forEach((f, i) => ring(d, f, i * .015, .4, .14)); d.air('stone', 'highpass', [2400, 1500], .02, .5, .8, .8, .05); },
    /** claws on ice: one long clean stroke */
    dash: (d) => { d.air('hiss', 'bandpass', [2600, 5200, 3400], 0, .24, .4, 3.4, .3); d.air('hiss', 'bandpass', [500, 1500, 700], 0, .22, .35, 1.3, .4); ring(d, 2400, 0, .06, .05); },
    backdash: (d) => { wing(d, 0, .22, .5, 380); d.air('hiss', 'bandpass', [4200, 2600], .14, .16, .32, 3.2, .3); d.tone('sine', 124, 60, .24, .06, .24); },
    fall: (d) => { d.tone('sine', 126, 38, 0, .2, .75); wing(d, .02, .3, .5, 260); d.air('hiss', 'lowpass', [1400, 150], 0, .16, .5, .9, .02); d.tone('sine', 112, 48, .2, .09, .26); },
    throw: (d) => { d.air('hiss', 'bandpass', [2400, 800], 0, .06, .6, 2, .03); wing(d, .04, .34, .8, 260); d.tone('triangle', 230, 110, 0, .1, .4); d.cry([1, 1.3, 1.1], .05, .2, .3); },
    /** Ascension of the crane: water drops in a cave, a glass choir, the ice breaks, and then wings. */
    ascend: (d) => {
      [[.02, 880], [.3, 988], [.54, 1175], [.74, 1318], [.9, 1480]].forEach(([t, f]) => { ring(d, f, t, .5, .13 + t * .08); d.tone('sine', 70, 38, t, .16, .4 + t * .3); }); for (const t of [.27, .53, .77, .92]) crack(d, t, .3 + t * .4, 3200);
      d.air('hiss', 'bandpass', [400, 5200], .1, .92, .45, 2.4, .97); [196, 247, 294, 392].forEach((f, i) => { d.tone('sine', f, f * 2, .18 + i * .09, .9 - i * .09, .13, .6); d.tone('triangle', f * 1.006, f * 2.01, .18 + i * .09, .9 - i * .09, .07, .6); });
      d.tone('sine', 140, 30, 1.03, .8, 1.1); crack(d, 1.03, 1, 2600); d.air('stone', 'highpass', [2800, 1600], 1.04, .8, .9, .8, .04); d.cry([1.1, 1.8, 1.5], 1.05, .8, .55);
      [392, 494, 587, 784, 1175, 1568].forEach((f, i) => ring(d, f, 1.03 + i * .02, 1.4 - i * .12, .15 - i * .014));
      for (const [t, v] of [[1.05, .8], [1.36, .55], [1.62, .42]]) wing(d, t, .3, v, 260); d.tone('sine', 116, 44, 1.86, .18, .5); ring(d, 1760, 1.87, .4, .08);
    },
    /** hush: everything stops but the ice; pass: one line; crack: it starts to give; lift: wings */
    hush: (d) => { d.tone('sine', 52, 38, 0, 1.4, .6, .2); [784, 1175, 1760].forEach((f, i) => ring(d, f, .04 + i * .11, 1.2, .1)); d.air('hiss', 'bandpass', [600, 2600, 900], 0, .9, .3, 3, .3); d.air('stone', 'highpass', [3600, 2600], .1, .9, .3, .8, .4); },
    pass: (d) => { d.air('hiss', 'highpass', [7600, 4200], 0, .09, .9, .7, .02); d.tone('sine', 3136, 3120, 0, 1.1, .11, .002); d.tone('sine', 4699, 4680, .004, .7, .05, .002); d.air('hiss', 'bandpass', [5200, 900], 0, .2, .6, 1.6, .03); },
    crack: (d) => { crack(d, 0, .9, 2600 + Math.random() * 900); ring(d, 900 + Math.random() * 700, 0, .2, .14); d.tone('sine', 150, 70, 0, .07, .35); },
    lift: (d) => { wing(d, 0, .26, 1, 230); d.tone('sine', 84, 60, .05, .14, .3); },
    crash: (d) => { d.tone('sine', 150, 26, 0, 1.2, 1.2); crack(d, 0, 1, 2400); crack(d, .05, .8, 3400); d.air('stone', 'highpass', [2600, 1500], 0, 1.4, 1.3, .7, .03); d.air('hiss', 'lowpass', [7200, 120], 0, .9, .8, .9, .01); for (let i = 0; i < 12; i++) ring(d, 700 + Math.random() * 2800, .03 + i * .055, .5, .09); },
    slam: slam(.4),
  },
};
