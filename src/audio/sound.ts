import type { GameEvent, World } from '../sim/types';
import { CHARS } from '../sim/chars';

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
/** Original score. D minor, 156 bpm: roots, chord thirds and a hook in scale steps. */
const ROOT = [38, 38, 34, 36, 38, 41, 34, 33];
const CHORD = [[62, 65, 69], [62, 65, 69], [58, 62, 65], [60, 64, 67], [62, 65, 69], [65, 69, 72], [58, 62, 65], [57, 61, 64]];
const HOOK = [
  [74, 0, 0, 77, 0, 76, 0, 72, 0, 0, 69, 0, 72, 0, 0, 0], [74, 0, 0, 77, 0, 81, 0, 79, 0, 0, 77, 0, 76, 0, 72, 0],
  [70, 0, 74, 0, 77, 0, 0, 76, 0, 74, 0, 0, 70, 0, 0, 0], [72, 0, 76, 0, 79, 0, 0, 77, 0, 76, 0, 0, 79, 0, 0, 0],
  [81, 0, 0, 79, 0, 77, 0, 74, 0, 0, 77, 0, 79, 0, 0, 0], [81, 0, 0, 84, 0, 82, 0, 81, 0, 0, 77, 0, 72, 0, 0, 0],
  [82, 0, 81, 0, 77, 0, 0, 74, 0, 77, 0, 0, 70, 0, 0, 0], [73, 0, 76, 0, 81, 0, 0, 79, 0, 76, 0, 73, 0, 69, 0, 0],
];

/** Everything is synthesised live; no samples are shipped. */
export class Sound {
  private ctx?: AudioContext; private sfx!: GainNode; private music!: GainNode; private echo!: DelayNode; private noise!: AudioBuffer; private amp!: GainNode;
  private timer = 0; private step16 = 0; private at = 0; intense = false;
  constructor(public sfxOn = true, public musicOn = true) {}

  /** Must be called from a key press or tap. */
  unlock() {
    if (this.ctx) { void this.ctx.resume().catch(() => {}); return; }
    try {
      const c = (this.ctx = new AudioContext()), lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; lim.connect(c.destination);
      this.sfx = c.createGain(); this.music = c.createGain(); this.sfx.connect(lim); this.music.connect(lim);
      this.echo = c.createDelay(1); this.echo.delayTime.value = .19; const fb = c.createGain(); fb.gain.value = .28; this.echo.connect(fb).connect(this.echo); fb.connect(this.music);
      this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const curve = (k: number) => { const a = new Float32Array(1024); for (let i = 0; i < 1024; i++) a[i] = Math.tanh((i / 512 - 1) * k); return a; };
      this.amp = c.createGain(); this.amp.gain.value = 1.6; const ws = c.createWaveShaper(), cab = c.createBiquadFilter(), hp = c.createBiquadFilter(), lvl = c.createGain(); ws.curve = curve(9); cab.type = 'lowpass'; cab.frequency.value = 3400; hp.type = 'highpass'; hp.frequency.value = 95; lvl.gain.value = .3;
      this.amp.connect(ws).connect(cab).connect(hp).connect(lvl).connect(this.music);
      this.apply(); this.at = c.currentTime + .1; this.timer = window.setInterval(() => this.schedule(), 40);
    } catch { this.ctx = undefined; }
  }
  apply() { if (!this.ctx) return; this.sfx.gain.value = this.sfxOn ? .8 : 0; this.music.gain.value = this.musicOn ? .3 : 0; }
  pause(p: boolean) { if (this.ctx) void (p ? this.ctx.suspend() : this.ctx.resume()).catch(() => {}); }
  stop() { clearInterval(this.timer); }

  private tone(type: OscillatorType, f0: number, f1: number, t: number, dur: number, vol: number, out: AudioNode = this.sfx, attack = .003) {
    const c = this.ctx!, o = c.createOscillator(), g = c.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + .02);
  }
  private hiss(kind: BiquadFilterType, f0: number, f1: number, t: number, dur: number, vol: number, q = 1, out: AudioNode = this.sfx) {
    const c = this.ctx!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true;
    f.type = kind; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f).connect(g).connect(out); s.start(t, Math.random() * .8); s.stop(t + dur + .02);
  }

  /** Creature voice: a rough buzz pushed through moving throat resonances. */
  private roar(base: number, dur: number, vol: number, wet = 1) {
    const c = this.ctx!, t = c.currentTime, out = c.createGain(), rough = c.createGain(), lfo = c.createOscillator(), depth = c.createGain(), src = c.createGain();
    out.gain.setValueAtTime(.0001, t); out.gain.exponentialRampToValueAtTime(vol, t + dur * .14); out.gain.setValueAtTime(vol, t + dur * .55); out.gain.exponentialRampToValueAtTime(.0001, t + dur); out.connect(this.sfx);
    lfo.type = 'sawtooth'; lfo.frequency.setValueAtTime(31, t); lfo.frequency.linearRampToValueAtTime(19, t + dur); depth.gain.value = .55; rough.gain.value = .5; lfo.connect(depth).connect(rough.gain); src.connect(rough);
    for (const k of [1, 1.013, .502]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(base * k * .8, t); o.frequency.exponentialRampToValueAtTime(base * k * 1.35, t + dur * .25); o.frequency.exponentialRampToValueAtTime(base * k * .6, t + dur); o.connect(src); o.start(t); o.stop(t + dur); }
    const n = c.createBufferSource(), ng = c.createGain(); n.buffer = this.noise; n.loop = true; ng.gain.value = .7 * wet; n.connect(ng).connect(src); n.start(t); n.stop(t + dur);
    for (const [f0, f1, q, g] of [[base * 3.2, base * 6, 3, 1.3], [base * 9, base * 13, 5, .8], [base * 22, base * 17, 4, .35]]) { const f = c.createBiquadFilter(), fg = c.createGain(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.linearRampToValueAtTime(f1, t + dur * .35); f.frequency.linearRampToValueAtTime(f0 * .8, t + dur); fg.gain.value = g; rough.connect(f).connect(fg).connect(out); }
    lfo.start(t); lfo.stop(t + dur);
  }
  private voice(char: string, dur: number, vol: number) { const z = char === 'zivra'; this.roar((z ? 168 : 62) * (.94 + Math.random() * .12), dur * (z ? .8 : 1), vol, z ? 1.3 : .9); }

  private schedule() {
    const c = this.ctx; if (!c || c.state !== 'running') return;
    if (this.at < c.currentTime - .3) this.at = c.currentTime + .05;
    const d = 60 / 156 / 4;
    while (this.at < c.currentTime + .16) {
      const s = this.step16++, bar = Math.floor(s / 16) % 8, i = s % 16, t = this.at, m = this.music, part = Math.floor(s / 128) % 2;
      if (i % 4 === 0) this.tone('sine', 150, 42, t, .2, .95, m);
      if (this.intense && i % 8 === 6) this.tone('sine', 130, 42, t, .16, .6, m);
      if (i % 8 === 4) { this.hiss('highpass', 1500, 900, t, .15, .5, .7, m); this.tone('triangle', 230, 140, t, .1, .4, m); }
      if (i % 2 === 0) this.hiss('highpass', 8000, 7000, t, i % 4 === 2 ? .08 : .03, .2, 1, m);
      const oct = i % 4 === 2 || i % 8 === 7 ? 12 : 0;
      if (i % 2 === 0 || i % 8 === 7) { this.tone('sawtooth', hz(ROOT[bar] + oct), hz(ROOT[bar] + oct), t, .15, .3, m); this.tone('square', hz(ROOT[bar] + oct - 12), hz(ROOT[bar] + oct - 12), t, .13, .2, m); }
      // Palm-muted power chords with open accents, then war drums under the fills.
      const open = i === 0 || i === 6 || i === 10; if (open || i % 2 === 0 || i % 8 === 3) for (const n of [0, 7, 12]) this.tone('sawtooth', hz(ROOT[bar] + n) * (1 + n * .0004), hz(ROOT[bar] + n), t, open ? .34 : .085, open ? .34 : .24, this.amp, .002);
      if ([0, 3, 6, 8, 11, 14, 15].includes(i) && bar % 2) this.tone('sine', i > 10 ? 120 : 92, 48, t, .3, .6, m);
      const h = HOOK[bar][i];
      if (h && (part === 0 || this.intense)) for (const o of [this.music, this.echo]) { this.tone('square', hz(h), hz(h), t, .22, o === this.echo ? .05 : .08, o, .006); this.tone('sawtooth', hz(h) * 1.006, hz(h) * 1.006, t, .2, .05, o, .006); }
      if (part === 1 && !this.intense) { const n = CHORD[bar][[0, 1, 2, 1][i % 4]] + 12; this.tone('triangle', hz(n), hz(n), t, .1, .16, m); }
      this.at += d;
    }
  }

  events(w: World) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    for (const e of w.events) this.play(e, w);
  }
  ui(ok = false) { if (this.ctx) { const t = this.ctx.currentTime; this.tone('square', ok ? 520 : 700, ok ? 1040 : 760, t, ok ? .16 : .05, .16); if (ok) this.tone('square', 780, 1560, t + .07, .2, .14); } }

  private play(e: GameEvent, w: World) {
    const t = this.ctx!.currentTime;
    switch (e.type) {
      case 'swing': this.hiss('bandpass', e.heavy ? 500 : 1100, e.heavy ? 1700 : 2600, t, e.heavy ? .2 : .1, e.heavy ? .4 : .26, 1.6); if (e.heavy && !['sweep', 'throw'].includes(e.move)) this.voice(w.f[e.by].char, .34, .5); break;
      case 'hit': {
        const p = e.heavy ? 1 : .55; if (e.heavy) { this.voice(w.f[1 - e.by].char, .26, .34); this.tone('triangle', 95, 30, t + .01, .38, .8); this.hiss('bandpass', 1400, 500, t, .05, .8, 2.5); }
        this.tone('sine', 190, 44, t, .16 + p * .16, .9 * p + .2); this.hiss('lowpass', 5200, 260, t, .08 + p * .12, .75 * p + .2, 1.4); this.tone('square', 320, 70, t, .06, .26 * p);
        if (e.element === 'storm' && (e.special || e.heavy)) { this.tone('sawtooth', 1900, 180, t, .22, .14); this.hiss('highpass', 5200, 2600, t, .22, .26); }
        if (e.element === 'ember' && (e.special || e.heavy)) { this.hiss('lowpass', 1500, 120, t, .5, .55); this.tone('sine', 90, 34, t, .45, .55); }
        break;
      }
      case 'block': this.tone('triangle', 900, 520, t, .09, .4); this.hiss('bandpass', 2600, 1500, t, .07, .4, 3); break;
      case 'parry': [1320, 1980, 2970].forEach((h, i) => this.tone('triangle', h, h * .97, t + i * .012, .5 - i * .1, .34 - i * .08)); this.hiss('highpass', 7000, 3000, t, .12, .5); this.tone('sine', 150, 50, t, .2, .6); break;
      case 'break': this.hiss('bandpass', 3800, 700, t, .34, .8, 1.4); [900, 1240, 1710].forEach((h, i) => this.tone('square', h, h * .4, t + i * .03, .2, .13)); this.tone('sine', 130, 34, t, .4, .9); break;
      case 'burst': this.tone('sawtooth', 120, 900, t, .22, .3); this.hiss('bandpass', 400, 5200, t, .3, .7, 1.5); this.tone('sine', 160, 36, t + .05, .4, .9); break;
      case 'wall': this.tone('sine', 110, 28, t, .5, 1); this.hiss('lowpass', 2400, 120, t, .4, .9); this.hiss('bandpass', 3000, 900, t + .03, .2, .4, 3); break;
      case 'armor': this.tone('square', 240, 150, t, .16, .3); this.tone('triangle', 1300, 900, t, .22, .3); break;
      case 'shot': if (CHARS[w.f[e.by].char].element === 'storm') { this.tone('sawtooth', 300, 2100, t, .16, .18); this.hiss('highpass', 3000, 7000, t, .2, .24); } else { this.hiss('lowpass', 300, 2200, t, .36, .6); this.tone('sine', 130, 60, t, .3, .5); } break;
      case 'shotEnd': this.hiss('bandpass', 1800, 400, t, .2, .3); break;
      case 'jump': this.tone('sine', 210, 520, t, .12, .22); break;
      case 'land': this.hiss('lowpass', 700, 140, t, .1, .4); break;
      case 'dash': this.hiss('bandpass', 700, 2300, t, .16, .32, 1.2); break;
      case 'fall': this.tone('sine', 120, 36, t, .26, .8); this.hiss('lowpass', 900, 100, t, .22, .6); break;
      case 'throw': this.hiss('bandpass', 400, 1900, t, .24, .4); break;
      case 'roar': this.voice(w.f[e.by].char, 1.15, .95); break;
      case 'surge': this.voice(w.f[e.by].char, .9, .8); for (let i = 0; i < 6; i++) this.tone('sawtooth', hz(50 + i * 5), hz(62 + i * 5), t + i * .045, .4, .13); this.hiss('bandpass', 300, 5200, t, .6, .5, 1.5); this.tone('sine', 60, 40, t + .28, .6, .8); break;
      case 'finale': this.voice(w.f[e.by].char, 1, .9); this.tone('sawtooth', 70, 640, t, .74, .22); this.hiss('bandpass', 260, 6200, t, .74, .45, 2); this.tone('square', 1200, 2400, t, .1, .14); break;
      case 'surgeEnd': this.tone('triangle', 700, 180, t, .35, .2); break;
      case 'round': [57, 62, 65].forEach((n, i) => this.tone('square', hz(n), hz(n), t + i * .1, .2, .16)); break;
      case 'fight': this.tone('sawtooth', hz(62), hz(74), t, .35, .2); this.tone('square', hz(69), hz(81), t, .35, .14); this.hiss('highpass', 2500, 6000, t, .3, .3); break;
      case 'ko': if (w.winner >= 0) this.voice(w.f[1 - w.winner].char, .9, .7); this.tone('sine', 220, 28, t, 1.1, 1); this.hiss('lowpass', 6500, 90, t, 1.1, .9); break;
      case 'timeup': this.tone('square', 500, 250, t, .5, .22); break;
      case 'matchEnd': [62, 65, 69, 74, 77, 81].forEach((n, i) => this.tone('square', hz(n), hz(n), t + i * .09, .32, .15)); break;
    }
  }
}
