import { crash, slam } from '../../audio/foley';
import type { Voice } from '../../audio/voice';

export const lynx: Voice = {
  throat: { kind: 'growl', pitch: 168, length: .8, breath: 1.3 }, root: 62, loud: 1.5,
  plain: 'kick', gain: [1.75, 1.5],
  guarded(d, k) { d.air('hiss', 'bandpass', [1500, 500], 0, .08, .7 * k, 1.2, .02); d.tone('triangle', 330, 150, 0, .08, .5 * k); d.tone('sine', 140, 60, 0, .12, .5 * k); },
  pain(d, k) { d.cry([1.9 + k * .3, 1.6, .9], .02, .17 + k * .16, .22 + k * .26); },
  on: { bolt: 'thunder', dive: 'plunge' },
  /** `h` = seconds from the start of the move to the moment it can land: every swing is loudest there. */
  swings: {
    light: (d, h) => { d.air('hiss', 'bandpass', [1500, 4600, 2600], 0, h + .07, .5, 2, .7); },
    light2: (d, h) => { d.air('hiss', 'bandpass', [1200, 3900, 2100], 0, h + .08, .55, 1.8, .7); d.cry([1.5, 1.7, 1.3], h * .5, .09, .2); },
    low: (d, h) => { d.air('hiss', 'bandpass', [2400, 3400, 1500], 0, h + .08, .45, 2.2, .7); },
    // A long leg: wide, dark at first, bright as it passes the ear.
    heavy: (d, h) => { d.air('hiss', 'bandpass', [420, 2300, 700], 0, h + .13, 1, 1.5, h / (h + .13)); d.cry([1.2, 1.7, 1.25], h * .4, .2, .42); },
    // Backflip: two passes, the second one higher.
    lift: (d, h) => { d.air('hiss', 'bandpass', [500, 1500, 900], 0, h * .9, .6, 1.8, .6); d.air('hiss', 'bandpass', [900, 3300, 1500], h * .6, h * .4 + .16, .9, 1.8, .45); d.cry([1.1, 2.1, 1.7], h * .3, .2, .4); },
    // One paw stays, the other draws a circle on the stone.
    sweep: (d, h) => { d.air('hiss', 'bandpass', [380, 1700, 500], 0, h + .17, .95, 1.4, h / (h + .17)); d.air('stone', 'highpass', [1400, 2200], h * .35, .24, .26, .7, .5); d.air('spark', 'highpass', [2600, 4200], h - .02, .15, .4, .7, .1); },
    rush: (d, h) => { d.air('spark', 'bandpass', [1500, 5200], 0, h + .1, .6, .9, .8); d.tone('sawtooth', 130, 780, 0, h + .05, .07, h); d.air('hiss', 'bandpass', [600, 2900, 900], h * .35, h * .65 + .15, .85, 1.5, .6); d.cry([1.3, 2, 1.4], h * .5, .24, .45); },
    rise: (d, h) => { d.air('hiss', 'bandpass', [350, 3800, 2600], 0, h + .3, .85, 1.6, h / (h + .3)); d.air('spark', 'highpass', [1800, 6000], h - .02, .34, .6, .7, .08); d.tone('sawtooth', 260, 1500, h - .02, .26, .07, .02); d.cry([1.2, 2.3, 1.9], h * .5, .3, .48); },
    shot: (d, h) => { d.air('spark', 'bandpass', [900, 4600], 0, h, .55, 1, .9); d.tone('sawtooth', 100, 420, 0, h, .08, h * .9); d.cry([.9, 1.3, 1.6], h * .3, .26, .34); },
    airLight: (d, h) => { d.air('hiss', 'bandpass', [1700, 4200, 2200], 0, h + .07, .5, 2, .7); },
    airHeavy: (d, h) => { d.air('hiss', 'bandpass', [500, 2600, 900], 0, h + .12, .95, 1.5, h / (h + .12)); d.cry([1.3, 1.8, 1.4], h * .4, .18, .36); },
    // Over once, then straight down: the pitch falls with her.
    dive: (d, h) => { d.air('hiss', 'bandpass', [900, 2500, 900], 0, .075, .6, 2, .5); d.air('hiss', 'bandpass', [1000, 3000, 1200], .07, .08, .7, 2, .5); d.tone('sawtooth', 2900, 420, h, .5, .1, .01); d.air('spark', 'highpass', [5200, 1600], h, .55, .75, .7, .05); d.air('hiss', 'bandpass', [3600, 700], h, .5, .6, 1.4, .1); d.cry([2.2, 1.9, 1.4], h, .34, .45); },
    // The heel climbs in silence and falls like an axe.
    crown: (d, h) => { d.air('hiss', 'bandpass', [420, 900], 0, h * .7, .35, 2, .8); d.air('hiss', 'bandpass', [3400, 620], h * .72, h * .28 + .1, 1.05, 1.6, .5); d.cry([1.2, 1.9, 1.3], h * .55, .24, .42); },
    trick: (d, h) => { d.air('spark', 'highpass', [3200, 6200], 0, h, .5, .8, .95); d.tone('sawtooth', 90, 1300, 0, h, .06, h * .95); d.air('hiss', 'bandpass', [700, 6200, 1800], h - .01, .17, 1, 1.6, .5); d.tone('sawtooth', 2600, 260, h, .16, .12); d.cry([1.7, 2.2, 1.5], h * .8, .18, .36); },
    // Strings: short breaths, every one a step higher than the last.
    knee: (d, h) => { d.air('hiss', 'bandpass', [600, 1900, 800], 0, h + .08, .8, 1.6, .7); d.cry([1.4, 1.9, 1.5], h * .5, .11, .32); },
    flick: (d, h) => { d.air('hiss', 'bandpass', [1300, 3000, 1100], 0, h + .07, .65, 2, .7); d.air('spark', 'highpass', [3000, 4600], h - .02, .1, .3, .7, .1); },
    hook: (d, h) => { d.air('hiss', 'bandpass', [420, 1100, 600], 0, h * .7, .55, 1.6, .7); d.air('hiss', 'bandpass', [600, 3200, 800], h * .55, h * .45 + .15, 1.1, 1.5, .5); d.cry([1.3, 2.2, 1.6], h * .45, .22, .46); },
    fang: (d, h) => { d.air('spark', 'highpass', [1800, 5800], 0, h, .55, .8, .92); d.tone('sawtooth', 110, 860, 0, h, .08, h * .9); d.air('hiss', 'bandpass', [800, 4200, 900], h - .03, .18, 1.05, 1.4, .3); d.tone('sine', 190, 52, h, .22, .5); d.cry([1.5, 2.4, 1.7], h * .6, .28, .5); },
    lunge: (d, h) => { d.air('hiss', 'bandpass', [900, 2100, 700], 0, h + .2, .8, 1.4, h / (h + .2)); d.air('stone', 'highpass', [1300, 2600], h * .6, .32, .4, .7, .2); d.air('spark', 'highpass', [2800, 4400], h, .24, .35, .7, .1); },
    super: (d, h) => { d.tone('sawtooth', 80, 960, 0, h, .12, h * .95); d.air('spark', 'highpass', [1600, 6400], 0, h, .8, .7, .95); d.tone('sine', 60, 130, 0, h, .4, h * .9); d.cry([.8, 1.4, 2.2], h * .15, h * .85, .5); d.air('hiss', 'bandpass', [900, 5200, 1800], h - .02, .2, 1, 1.4, .4); d.cry([1.8, 2.4, 1.6], h, .3, .5); },
    comet: (d, h) => { d.air('spark', 'highpass', [2000, 6000], 0, h, .7, .7, .95); [440, 659, 988].forEach((f, i) => d.tone('triangle', f * .5, f, i * h * .12, h * .8, .1, h * .6)); d.cry([1.1, 1.8, 2.1], h * .2, h * .75, .48); },
    throw: (d, h) => { d.air('hiss', 'bandpass', [900, 2200, 1400], 0, h + .06, .4, 2, .7); },
  },
  blows: { light: 'claw', light2: 'claw', low: 'claw', airLight: 'claw', throw: 'body', finale: 'claw', trick: 'claw', super: 'claw', fang: 'body' },
  sounds: {
    dive: (d) => { d.tone('sine', 170, 42, 0, .22, .85); d.air('hiss', 'bandpass', [3800, 900], 0, .09, .8, 1, .02); d.air('spark', 'highpass', [2200, 4600], .01, .5, .85, .7, .04); d.tone('sawtooth', 1500, 110, 0, .2, .1); },
    /** Ascension: heartbeats and a rising choir, the break at 1.03 s, wings, and the landing at 1.86 s. */
    ascend: (d) => {
      for (const t of [.02, .3, .54, .74, .9]) { d.tone('sine', 78, 40, t, .16, .5 + t * .3); d.tone('sine', 62, 36, t + .1, .12, .3); }
      // Lightning answers four times on its way in.
      for (const t of [.27, .53, .77, .92]) { d.air('spark', 'highpass', [2400, 5200], t, .22, .4 + t * .3, .7, .03); d.air('hiss', 'bandpass', [3200, 700], t, .1, .4, 1, .03); }
      d.air('hiss', 'bandpass', [260, 3400], .1, .92, .5, 2, .97); [220, 277.2, 329.6, 440].forEach((f, i) => { d.tone('triangle', f * .5, f, .18 + i * .09, .9 - i * .09, .11, .6); d.tone('sine', f * .5 * 1.006, f * 1.006, .18 + i * .09, .9 - i * .09, .1, .6); });
      d.tone('sine', 150, 30, 1.03, .8, 1.1); d.air('hiss', 'lowpass', [6000, 240], 1.03, .5, .8, .8, .01); d.air('spark', 'highpass', [1800, 5600], 1.04, .8, .75, .7, .03); d.cry([1.3, 2.3, 1.7], 1.05, .75, .6);
      [440, 554.4, 659.3, 880, 1318.5].forEach((f, i) => { d.tone('triangle', f, f, 1.03 + i * .018, 1.3 - i * .12, .13 - i * .012, .01); d.tone('sine', f * 2.003, f * 2, 1.03 + i * .018, .7, .035, .01); });
      for (const [t, v] of [[1.05, .75], [1.36, .5], [1.62, .4]]) d.air('hiss', 'bandpass', [240, 1500, 380], t, .27, v, 1.2, .4);
      d.tone('sine', 120, 44, 1.86, .18, .5); d.air('hiss', 'bandpass', [1200, 400], 1.86, .14, .4, 1, .04);
    },
    /** one bolt of the hail */
    bolt: (d) => { d.tone('sawtooth', 2700, 300, 0, .13, .15); d.air('spark', 'highpass', [2600, 5600], 0, .24, .85, .7, .03); d.air('hiss', 'bandpass', [4200, 1100], 0, .1, .5, 1.3, .1); },
    /** up, over and away: fur and air for her, weight and stone for him */
    jump: (d) => { d.tone('sine', 190, 420, 0, .09, .16); d.air('hiss', 'bandpass', [600, 2400, 1100], 0, .2, .42, 1.6, .4); },
    dash: (d) => { d.air('stone', 'highpass', [1800, 2600], 0, .06, .2, .7, .1); d.air('hiss', 'bandpass', [700, 3200, 900], .02, .22, .55, 1.5, .4); d.tone('sine', 120, 64, .17, .06, .2); },
    backdash: (d) => { d.air('hiss', 'bandpass', [900, 2600, 1000], 0, .26, .5, 1.7, .45); d.tone('sine', 150, 80, .11, .05, .16); d.tone('sine', 128, 60, .25, .06, .24); },
    /** a light body bounces once, a heavy one does not */
    fall: (d) => { d.tone('sine', 140, 44, 0, .16, .7); d.air('hiss', 'lowpass', [1300, 160], 0, .14, .5, .9, .02); d.tone('sine', 120, 52, .18, .09, .3); d.air('hiss', 'bandpass', [1500, 700], .18, .1, .2, 1, .05); },
    /** she lands on all fours */
    land: (d) => { d.tone('sine', 130, 62, 0, .06, .22); d.air('hiss', 'bandpass', [1300, 500], 0, .06, .24, 1, .05); },
    shot: (d) => { d.tone('sawtooth', 340, 2300, 0, .13, .16); d.tone('square', 1700, 240, .02, .2, .07); d.air('spark', 'highpass', [2200, 5600], 0, .42, .9, .7, .03); d.air('hiss', 'bandpass', [1200, 5200, 3200], 0, .22, .5, 1.3, .3); d.cry([1.4, 2, 1.5], 0, .24, .4); },
    throw: (d) => { d.air('hiss', 'bandpass', [3000, 900], 0, .05, .6, 2.2, .03); d.tone('triangle', 260, 120, 0, .09, .42); d.air('hiss', 'bandpass', [500, 1500, 700], .05, .22, .4, 1.4, .5); d.cry([1.1, 1.5, 1.2], .04, .18, .34); },
    cut: (d) => { d.tone('sawtooth', 2600, 300, 0, .13, .2); d.hiss('highpass', 7000, 2400, 0, .14, .4); d.hiss('bandpass', 900, 3600, 0, .1, .35, 2); },
    leap: (d) => { d.hiss('bandpass', 300, 2600, 0, .4, .5, 1.3); d.tone('sine', 90, 420, 0, .36, .4); },
    thunder: (d) => { d.shout(.8, .95); d.hiss('highpass', 5200, 1200, 0, .5, .75); d.tone('sawtooth', 1500, 90, 0, .4, .26); d.tone('sine', 70, 34, .05, .8, .9); },
    plunge: (d) => { d.tone('sawtooth', 3200, 160, 0, .22, .24); d.hiss('bandpass', 5200, 500, 0, .24, .6, 1.4); },
    roll: (d) => { d.hiss('bandpass', 320, 1500, 0, .26, .5, 1.3); d.tone('sine', 120, 260, 0, .2, .3); },
    slam: slam(.4),
    crash: (d) => { crash(d); d.hiss('highpass', 6000, 2200, 0, .5, .5); d.tone('sawtooth', 2200, 70, 0, .5, .22); },
  },
};
