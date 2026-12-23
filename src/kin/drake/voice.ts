import { TICK, crash, slam } from '../../audio/foley';
import type { Voice } from '../../audio/voice';

export const drake: Voice = {
  throat: { kind: 'growl', pitch: 62, length: 1, breath: .9 }, root: 50, loud: 1.15,
  plain: 'fist', gain: [1.3, 1.3], stomp: 'front',
  guarded(d, k) { d.tone('triangle', 640, 520, 0, .16, .42 * k); d.tone('triangle', 1010, 900, .003, .1, .22 * k); d.air('stone', 'bandpass', [2000, 1200], 0, .07, .6 * k, 1, .02); d.tone('sine', 120, 48, 0, .14, .6 * k); },
  pain(d, k) { d.cry([1.5, 1.2 + k * .2, .7], .02, .26 + k * .16, .22 + k * .26); },
  /** `h` = seconds from the start of the move to the moment it can land: every swing is loudest there. */
  swings: {
    light: (d, h) => { d.air('hiss', 'bandpass', [420, 1500, 800], 0, h + .09, .75, 1.5, .7); },
    light2: (d, h) => { d.air('hiss', 'bandpass', [360, 1250, 600], 0, h + .1, .85, 1.4, .7); d.cry([1.3, 1.5, 1.1], h * .5, .12, .26); },
    low: (d, h) => { d.air('hiss', 'bandpass', [600, 1200, 500], 0, h + .09, .75, 1.6, .7); },
    heavy: (d, h) => { d.air('hiss', 'bandpass', [160, 1000, 300], 0, h + .16, 1.25, 1.1, h / (h + .16)); d.tone('sine', 70, 120, 0, h + .08, .3, h); d.cry([1, 1.6, 1.1], h * .25, .32, .55); },
    lift: (d, h) => { d.air('hiss', 'bandpass', [200, 1500, 900], 0, h + .18, 1.15, 1.2, h / (h + .18)); d.cry([.9, 1.9, 1.6], h * .3, .32, .5); },
    // The tail: slow, fast, and the crack at its very tip.
    sweep: (d, h) => { d.air('hiss', 'bandpass', [140, 480, 300], 0, h * .75, .8, 1.3, .8); d.air('hiss', 'bandpass', [300, 2400, 500], h * .5, h * .5 + .14, 1.15, 1.2, h * .5 / (h * .5 + .14)); d.air('hiss', 'highpass', [5200, 2400], h, .035, .85, .8, .02); d.air('stone', 'highpass', [700, 1500], h * .7, .3, .45, .7, .35); d.cry([.9, 1.3, 1], h * .3, .28, .32); },
    // Hooves on stone, each heavier than the last, and breath between them.
    rush: (d, h) => { d.air('stone', 'bandpass', [900, 600], 0, .16, .7, .8, .1); for (let i = 0; i < 3; i++) { const t = h * .45 + i * .075; d.tone('sine', 120 + i * 8, 46, t, .11, .4 + i * .14); d.air('hiss', 'lowpass', [900, 240], t, .06, .35 + i * .1, 1, .05); } d.air('hiss', 'bandpass', [180, 900, 420], h * .4, h * .6 + .24, .9, 1.1, .6); d.cry([.8, 1.25, 1], h * .2, .5, .55); },
    // Up without a sound but breath. The floor answers in `BOOMS`.
    rise: (d, h) => { d.air('hiss', 'bandpass', [240, 700, 500], 0, h * .7, .4, 1.8, .8); d.cry([.7, 1.1, .8], h * .1, h, .4); },
    // The furnace draws breath and begins to rumble.
    shot: (d, h) => { d.air('hiss', 'bandpass', [240, 1900], 0, h, .7, 2.2, .92); d.air('fire', 'lowpass', [260, 1300], 0, h + .02, .9, .8, .9); d.tone('sine', 44, 96, 0, h, .45, h * .9); },
    airLight: (d, h) => { d.air('hiss', 'bandpass', [500, 1600, 800], 0, h + .09, .7, 1.5, .7); },
    airHeavy: (d, h) => { d.air('hiss', 'bandpass', [220, 1200, 400], 0, h + .15, 1.15, 1.2, h / (h + .15)); d.cry([1.1, 1.6, 1.2], h * .3, .3, .5); },
    // One roar of flame for every turn of the wheel: 360 degrees at 31 a tick.
    dive: (d, h) => { d.air('hiss', 'bandpass', [260, 800, 400], 0, h, .6, 1.4, .7); const turn = (360 / 31) * TICK; for (let i = 0; i < 4; i++) { d.air('fire', 'bandpass', [300, 1500, 420], h - .08 + i * turn, turn * 1.15, 1.5, .7, .45); d.air('hiss', 'bandpass', [260, 900, 300], h - .08 + i * turn, turn, .55, 1.2, .45); } d.cry([1.4, 1.2, .8], h - .05, .5, .45); },
    // Two fists: a creak of plates on the way up, the whole weight on the way down.
    crown: (d, h) => { d.air('stone', 'bandpass', [900, 1500], 0, h * .6, .4, .8, .5); d.tone('sine', 52, 88, 0, h * .8, .3, h * .6); d.air('hiss', 'bandpass', [1500, 220], h * .72, h * .28 + .14, 1.35, 1, .5); d.cry([.9, 1.7, 1], h * .55, .36, .6); },
    trick: (d, h) => { d.air('hiss', 'bandpass', [260, 2100], 0, h, .7, 2.2, .92); d.air('fire', 'lowpass', [700, 2600, 500], h - .02, .46, 1.7, .7, .12); d.air('hiss', 'bandpass', [1200, 420], h, .4, .6, .8, .1); d.tone('sawtooth', 78, 56, h, .4, .14, .02); d.cry([1.1, 1.4, .9], h, .42, .5); },
    elbow: (d, h) => { d.air('hiss', 'bandpass', [260, 1300, 480], 0, h + .1, 1, 1.3, .75); d.cry([1.2, 1.5, 1.1], h * .5, .16, .36); },
    butt: (d, h) => { d.air('hiss', 'bandpass', [420, 260], 0, h * .6, .4, 1.6, .8); d.air('hiss', 'bandpass', [260, 1500, 360], h * .55, h * .45 + .13, 1.2, 1.1, .5); d.cry([.9, 1.6, 1.2], h * .5, .26, .52); },
    stamp: (d, h) => { d.air('hiss', 'bandpass', [300, 900, 300], 0, h, .6, 1.4, .8); d.tone('sine', 125, 36, h, .26, .9); d.air('stone', 'bandpass', [1300, 600], h, .2, .75, .8, .04); },
    tail: (d, h) => { d.air('hiss', 'bandpass', [160, 620, 380], 0, h * .7, .8, 1.3, .8); d.air('hiss', 'bandpass', [380, 2900, 600], h * .5, h * .5 + .13, 1.2, 1.2, .5); d.air('hiss', 'highpass', [5600, 2600], h, .035, .95, .8, .02); d.cry([1, 1.5, 1.1], h * .35, .28, .42); },
    blast: (d, h) => { d.air('fire', 'lowpass', [300, 1700], 0, h, 1, .8, .92); d.tone('sine', 48, 110, 0, h, .4, h * .9); d.air('fire', 'bandpass', [2400, 380], h - .01, .34, 1.7, .6, .06); d.tone('sine', 150, 30, h, .4, .9); d.cry([1.1, 1.8, 1.1], h * .55, .4, .62); },
    lunge: (d, h) => { for (let i = 0; i < 2; i++) { d.tone('sine', 130 + i * 10, 44, i * h * .45, .12, .5 + i * .2); d.air('stone', 'bandpass', [1200, 600], i * h * .45, .1, .5, .8, .05); } d.air('hiss', 'bandpass', [200, 1100, 320], h * .4, h * .6 + .16, 1.2, 1.1, .6); d.cry([1, 1.5, 1.1], h * .4, .32, .55); },
    super: (d, h) => { d.air('fire', 'lowpass', [180, 2400], 0, h, 1.5, .8, .95); d.tone('sine', 36, 104, 0, h, .7, h * .9); [110, 164.8, 220].forEach((f, i) => d.tone('triangle', f, f * 1.5, i * h * .1, h * .85, .12, h * .6)); d.cry([.7, 1, 1.5], h * .1, h * .85, .5); },
    comet: (d, h) => { d.air('hiss', 'bandpass', [240, 1600], 0, h, .7, 1.8, .9); d.cry([.8, 1.3, 1.7], h * .1, h * .8, .6); d.tone('sine', 900, 90, h, .42, .22, .02); d.air('fire', 'bandpass', [1700, 420], h, .5, 1.6, .6, .3); },
    crater: (d) => { d.cry([1.2, 1, .7], .05, .5, .6); },
    throw: (d, h) => { d.air('hiss', 'bandpass', [400, 1100, 700], 0, h + .07, .55, 1.7, .7); },
  },
  blows: { sweep: 'tail', rush: 'horn', lift: 'horn', rise: 'body', dive: 'body', throw: 'body', finale: 'body', trick: 'body', lunge: 'horn', butt: 'horn', tail: 'tail', stamp: 'body', blast: 'body', comet: 'body', crater: 'body' },
  sounds: {
    /** the stomp and the four fangs of stone that follow it */
    rise: (d) => {
      d.tone('sine', 120, 26, 0, .55, 1.1); d.tone('triangle', 74, 30, .004, .3, .6); d.air('hiss', 'lowpass', [2600, 130], 0, .26, .8, .9, .01); d.air('stone', 'bandpass', [1500, 700], .02, .85, 1.3, .6, .04);
      for (let i = 0; i < 4; i++) { const t = .035 + i * .024 * 1.7; d.tone('triangle', 210 - i * 26, 70, t, .1, .42); d.air('stone', 'bandpass', [2200 - i * 330, 800], t, .13, .7, .9, .05); }
    },
    dive: (d) => { d.tone('sine', 105, 23, 0, .8, 1.25); d.tone('triangle', 66, 28, .006, .42, .7); d.air('hiss', 'lowpass', [3800, 100], 0, .42, .9, .9, .01); d.air('stone', 'bandpass', [1300, 600], .03, 1, 1.4, .6, .05); d.air('fire', 'lowpass', [2200, 260], .01, .8, 1.5, .7, .06); },
    ascend: (d) => {
      for (const t of [.02, .3, .54, .74, .9]) { d.tone('sine', 62, 30, t, .2, .7 + t * .3); d.tone('sine', 50, 28, t + .11, .14, .4); }
      for (const t of [.27, .53, .77, .92]) { d.air('fire', 'bandpass', [420, 1500, 400], t, .34, .9, .6, .2); d.air('stone', 'bandpass', [1300, 700], t, .3, .5, .7, .05); }
      d.air('fire', 'lowpass', [200, 2200], .1, .92, 1.1, .8, .97); [146.8, 185, 220, 293.7].forEach((f, i) => { d.tone('sawtooth', f * .5, f, .18 + i * .09, .9 - i * .09, .035, .6); d.tone('triangle', f * .5, f * 1.004, .18 + i * .09, .9 - i * .09, .12, .6); });
      d.tone('sine', 110, 23, 1.03, 1, 1.25); d.air('hiss', 'lowpass', [4200, 130], 1.03, .55, .9, .8, .01); d.air('fire', 'bandpass', [600, 1700, 380], 1.03, 1, 1.5, .6, .06); d.cry([1, 1.8, 1.1], 1.05, .95, .8);
      // A hammer on the anvil of dawn.
      [587.3, 1245, 1890].forEach((f, i) => d.tone('triangle', f, f * .995, 1.03, .9 - i * .22, .17 - i * .045, .002)); [146.8, 220, 293.7, 370, 440].forEach((f, i) => d.tone('triangle', f, f, 1.03 + i * .02, 1.3 - i * .1, .12, .01));
      for (const [t, v] of [[1.06, .85], [1.42, .55]]) d.air('hiss', 'bandpass', [170, 1000, 280], t, .34, v, 1.1, .4);
      d.tone('sine', 95, 28, 1.86, .4, .95); d.air('stone', 'bandpass', [1400, 700], 1.87, .4, .7, .7, .05); d.air('hiss', 'lowpass', [1500, 160], 1.86, .22, .6, .9, .02);
    },
    /** the small sun leaves his hands and rolls away over the stone */
    sun: (d) => { d.tone('sine', 130, 24, 0, 1, 1.2); d.tone('triangle', 72, 32, .005, .5, .6); d.air('hiss', 'lowpass', [4600, 200], 0, .45, .9, .9, .01); d.air('fire', 'bandpass', [420, 1300, 300], 0, 1.7, 1.25, .6, .12); d.air('stone', 'bandpass', [900, 500], .05, 1.3, .7, .7, .2); d.cry([1.3, 1.8, .7], 0, .8, .8); },
    crater: (d) => { d.tone('sine', 112, 20, 0, 1.3, 1.35); d.tone('triangle', 66, 24, .005, .7, .8); d.air('hiss', 'lowpass', [6200, 90], 0, .8, 1, .9, .01); d.air('stone', 'bandpass', [1600, 500], .02, 1.4, 1.5, .6, .04); d.air('fire', 'bandpass', [700, 1500, 280], .02, 1.2, 1.7, .6, .08); for (let i = 0; i < 4; i++) d.tone('triangle', 190 - i * 22, 66, .06 + i * .05, .1, .36); },
    jump: (d) => { d.tone('sine', 110, 54, 0, .14, .42); d.air('stone', 'bandpass', [900, 1700], 0, .12, .24, .8, .1); d.air('hiss', 'bandpass', [260, 1100, 420], .02, .26, .5, 1.2, .4); },
    dash: (d) => { d.tone('sine', 104, 46, 0, .13, .45); d.tone('sine', 96, 44, .13, .12, .36); d.air('hiss', 'bandpass', [240, 1300, 380], 0, .27, .6, 1.2, .4); d.air('stone', 'bandpass', [1200, 700], .13, .1, .2, .8, .1); },
    backdash: (d) => { d.tone('sine', 88, 40, .05, .16, .42); d.air('stone', 'bandpass', [700, 1500, 600], .04, .22, .42, .8, .4); d.tone('sine', 100, 42, .23, .14, .46); },
    fall: (d) => { d.tone('sine', 98, 25, 0, .42, 1.05); d.tone('triangle', 62, 30, .004, .2, .4); d.air('hiss', 'lowpass', [1600, 90], 0, .3, .8, .9, .01); d.air('stone', 'bandpass', [1300, 700], .02, .42, .6, .7, .04); },
    land: (d) => { d.tone('sine', 96, 36, 0, .16, .55); d.air('hiss', 'lowpass', [900, 160], 0, .12, .45, .9, .03); d.air('stone', 'bandpass', [1400, 900], .01, .18, .22, .8, .05); },
    shot: (d) => { d.tone('sine', 150, 36, 0, .5, .95); d.air('hiss', 'lowpass', [600, 2600, 300], 0, .5, .8, .9, .18); d.air('fire', 'bandpass', [500, 1500, 420], 0, .95, 1.7, .6, .1); d.cry([1.3, 1.7, .8], 0, .48, .7); },
    throw: (d) => { d.air('hiss', 'bandpass', [1600, 500], 0, .07, .75, 1.8, .03); d.tone('triangle', 170, 70, 0, .13, .65); d.air('hiss', 'bandpass', [260, 800, 420], .06, .28, .5, 1.3, .5); d.cry([.8, 1.1, .9], .04, .26, .42); },
    quake: (d) => { d.tone('sine', 62, 30, 0, .7, 1); d.hiss('lowpass', 900, 90, 0, .7, .9); },
    hoist: (d) => { d.shout(.55, .75); d.tone('sine', 70, 130, 0, .3, .5); },
    inhale: (d) => { d.hiss('bandpass', 260, 2300, 0, .3, .6, 2.2); d.tone('sine', 48, 110, 0, .3, .5); },
    breath: (d) => { d.shout(.7, .9); d.hiss('lowpass', 3400, 700, 0, .62, 1); d.hiss('bandpass', 700, 380, 0, .6, .7, .8); d.tone('sawtooth', 74, 58, 0, .6, .3); },
    slam: slam(.6),
    crash: (d) => { crash(d); d.hiss('bandpass', 500, 160, .08, 1.1, .8, .8); },
  },
};
