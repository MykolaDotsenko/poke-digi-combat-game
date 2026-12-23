import type { Place } from '../journey';
import type { GameEvent, World } from '../sim/types';
import { CHARS } from '../sim/chars';
import { HUSH, moveOf } from '../sim/world';
import { BOOMS, SWINGS, guarded, impact, pain, room, textures, type Desk, type Grain } from './foley';

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
interface Tune { bpm: number; root: number[]; chord: number[][]; hook: number[][] }
/** Original score: roots, chord notes and a hook in sixteenth steps, eight bars each. */
const TUNES: Record<Place | 'boss', Tune> = {
  // D minor, forged iron
  temple: { bpm: 156, root: [38, 38, 34, 36, 38, 41, 34, 33], chord: [[62, 65, 69], [62, 65, 69], [58, 62, 65], [60, 64, 67], [62, 65, 69], [65, 69, 72], [58, 62, 65], [57, 61, 64]], hook: [
  [74, 0, 0, 77, 0, 76, 0, 72, 0, 0, 69, 0, 72, 0, 0, 0], [74, 0, 0, 77, 0, 81, 0, 79, 0, 0, 77, 0, 76, 0, 72, 0],
  [70, 0, 74, 0, 77, 0, 0, 76, 0, 74, 0, 0, 70, 0, 0, 0], [72, 0, 76, 0, 79, 0, 0, 77, 0, 76, 0, 0, 79, 0, 0, 0],
  [81, 0, 0, 79, 0, 77, 0, 74, 0, 0, 77, 0, 79, 0, 0, 0], [81, 0, 0, 84, 0, 82, 0, 81, 0, 0, 77, 0, 72, 0, 0, 0],
  [82, 0, 81, 0, 77, 0, 0, 74, 0, 77, 0, 0, 70, 0, 0, 0], [73, 0, 76, 0, 81, 0, 0, 79, 0, 76, 0, 73, 0, 69, 0, 0],
] },
  // A dorian, a gallop across open grass
  meadow: { bpm: 148, root: [33, 33, 38, 38, 36, 31, 33, 40], chord: [[57, 60, 64], [57, 60, 64], [54, 57, 62], [54, 57, 62], [55, 60, 64], [55, 59, 62], [57, 60, 64], [56, 59, 64]], hook: [
    [69, 0, 72, 76, 0, 0, 78, 0, 76, 0, 0, 74, 0, 72, 74, 0], [76, 0, 0, 0, 72, 0, 74, 0, 69, 0, 0, 0, 0, 0, 67, 0],
    [66, 0, 69, 74, 0, 0, 76, 0, 78, 0, 0, 76, 0, 74, 76, 0], [78, 0, 0, 0, 74, 0, 76, 0, 69, 0, 0, 0, 0, 0, 71, 0],
    [72, 0, 76, 79, 0, 0, 81, 0, 79, 0, 0, 78, 0, 76, 74, 0], [74, 0, 0, 79, 0, 0, 78, 0, 74, 0, 71, 0, 67, 0, 0, 0],
    [69, 0, 72, 76, 0, 0, 81, 0, 83, 0, 0, 81, 0, 78, 76, 0], [80, 0, 0, 76, 0, 0, 74, 0, 71, 0, 68, 0, 71, 0, 0, 0],
  ] },
  // C minor, hammers in an open forge
  forge: { bpm: 140, root: [36, 36, 39, 34, 36, 44, 41, 43], chord: [[60, 63, 67], [60, 63, 67], [58, 63, 67], [58, 62, 65], [60, 63, 67], [60, 63, 68], [56, 60, 65], [59, 62, 67]], hook: [
    [72, 0, 72, 0, 0, 75, 0, 0, 74, 0, 0, 0, 67, 0, 0, 0], [72, 0, 72, 0, 0, 79, 0, 0, 77, 0, 75, 0, 74, 0, 0, 0],
    [75, 0, 75, 0, 0, 79, 0, 0, 82, 0, 0, 0, 79, 0, 0, 0], [74, 0, 74, 0, 0, 77, 0, 0, 70, 0, 0, 0, 0, 0, 71, 0],
    [72, 0, 0, 79, 0, 0, 84, 0, 0, 0, 82, 0, 79, 0, 0, 0], [80, 0, 0, 79, 0, 0, 75, 0, 0, 0, 72, 0, 75, 0, 0, 0],
    [77, 0, 80, 0, 0, 84, 0, 0, 80, 0, 0, 77, 0, 0, 75, 0], [74, 0, 0, 71, 0, 0, 74, 0, 79, 0, 0, 0, 83, 0, 0, 0],
  ] },
  // E lydian, light breaking through ice
  mere: { bpm: 144, root: [40, 40, 42, 42, 37, 37, 45, 47], chord: [[64, 68, 71], [64, 68, 71], [61, 66, 70], [61, 66, 70], [61, 64, 68], [61, 64, 68], [61, 64, 69], [63, 66, 71]], hook: [
    [83, 0, 0, 80, 0, 0, 76, 0, 82, 0, 0, 0, 80, 0, 0, 0], [83, 0, 0, 87, 0, 0, 88, 0, 0, 0, 87, 0, 83, 0, 0, 0],
    [82, 0, 0, 78, 0, 0, 73, 0, 80, 0, 0, 0, 78, 0, 0, 0], [82, 0, 0, 85, 0, 0, 90, 0, 0, 0, 87, 0, 85, 0, 82, 0],
    [80, 0, 0, 0, 76, 0, 78, 0, 80, 0, 0, 85, 0, 0, 0, 0], [83, 0, 0, 0, 80, 0, 82, 0, 83, 0, 0, 88, 0, 0, 0, 0],
    [81, 0, 85, 0, 88, 0, 0, 85, 0, 81, 0, 0, 80, 0, 76, 0], [78, 0, 83, 0, 87, 0, 0, 90, 0, 87, 0, 0, 83, 0, 0, 0],
  ] },
  // F sharp minor with a leaning second, a pulse that never lands where expected
  rift: { bpm: 160, root: [30, 30, 31, 30, 38, 38, 35, 37], chord: [[57, 61, 66], [57, 61, 66], [59, 62, 67], [57, 61, 66], [57, 62, 66], [57, 62, 66], [59, 62, 66], [56, 61, 65]], hook: [
    [78, 0, 0, 81, 0, 0, 85, 0, 0, 84, 0, 0, 81, 0, 0, 0], [78, 0, 0, 81, 0, 0, 79, 0, 0, 78, 0, 0, 73, 0, 76, 0],
    [79, 0, 0, 83, 0, 0, 86, 0, 0, 85, 0, 0, 83, 0, 79, 0], [78, 0, 0, 73, 0, 0, 78, 0, 0, 0, 0, 0, 85, 0, 84, 0],
    [81, 0, 0, 86, 0, 0, 90, 0, 0, 88, 0, 0, 86, 0, 0, 0], [81, 0, 0, 86, 0, 0, 85, 0, 0, 81, 0, 0, 78, 0, 81, 0],
    [83, 0, 0, 78, 0, 0, 83, 0, 0, 86, 0, 0, 90, 0, 88, 0], [89, 0, 0, 85, 0, 0, 80, 0, 0, 77, 0, 0, 73, 0, 0, 0],
  ] },
  // E phrygian, the voice of the Rift
  boss: { bpm: 168, root: [28, 28, 29, 29, 28, 31, 29, 35], chord: [[52, 55, 59], [52, 55, 59], [53, 57, 60], [53, 57, 60], [52, 55, 59], [55, 59, 62], [53, 57, 60], [54, 59, 63]], hook: [
    [76, 0, 0, 77, 0, 76, 0, 0, 71, 0, 0, 72, 0, 71, 0, 0], [76, 0, 0, 77, 0, 79, 0, 0, 77, 0, 76, 0, 72, 0, 71, 0],
    [77, 0, 0, 76, 0, 72, 0, 0, 69, 0, 0, 72, 0, 77, 0, 0], [81, 0, 0, 79, 0, 77, 0, 0, 76, 0, 77, 0, 76, 0, 72, 0],
    [83, 0, 0, 84, 0, 83, 0, 0, 79, 0, 0, 76, 0, 79, 0, 0], [83, 0, 0, 86, 0, 84, 0, 83, 0, 0, 79, 0, 74, 0, 0, 0],
    [81, 0, 84, 0, 81, 0, 77, 0, 0, 76, 0, 77, 0, 81, 0, 0], [83, 0, 0, 78, 0, 75, 0, 0, 78, 0, 83, 0, 87, 0, 0, 0],
  ] },
};

/** Everything is synthesised live; no samples are shipped. */
export class Sound {
  private ctx?: AudioContext; private sfx!: GainNode; private music!: GainNode; private echo!: DelayNode; private noise!: AudioBuffer; private grain!: Record<Grain, AudioBuffer>; private duck!: GainNode; private verb!: ConvolverNode; private wet!: GainNode; private seats: StereoPannerNode[] = []; private out!: AudioNode; private amp!: GainNode;
  private timer = 0; private step16 = 0; private at = 0; intense = false;
  /** What plays, and whether it is only a quiet line under the menus. */
  private tune: keyof typeof TUNES = 'temple'; private calm = true;
  play(tune: keyof typeof TUNES, calm: boolean) {
    if (tune !== this.tune) this.hall(tune);
    if (tune !== this.tune || (this.calm && !calm)) this.step16 = 0; this.tune = tune; this.calm = calm; }
  constructor(public sfxOn = true, public musicOn = true) {}

  /** Must be called from a key press or tap. */
  unlock() {
    if (this.ctx) { void this.ctx.resume().catch(() => {}); return; }
    try {
      const c = (this.ctx = new AudioContext()), lim = c.createDynamicsCompressor(); lim.threshold.value = -16; lim.ratio.value = 5; lim.attack.value = .002; lim.release.value = .14;
      // Whatever still gets through is rounded off instead of cut.
      const soft = c.createWaveShaper(), curveS = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2, a = Math.abs(x); curveS[i] = Math.sign(x) * (a < .6 ? a : .6 + .38 * Math.tanh((a - .6) / .38)); }
      soft.curve = curveS; const half = c.createGain(); half.gain.value = .5; lim.connect(half).connect(soft).connect(c.destination);
      this.sfx = c.createGain(); this.music = c.createGain(); this.duck = c.createGain(); this.sfx.connect(lim); this.music.connect(this.duck).connect(lim);
      this.grain = textures(c); this.verb = c.createConvolver(); this.wet = c.createGain(); const thin = c.createBiquadFilter(); thin.type = 'highpass'; thin.frequency.value = 320; this.sfx.connect(thin).connect(this.verb).connect(this.wet).connect(lim); this.verb.buffer = room(c, .95, .6); this.hall(this.tune);
      this.seats = [-.6, -.4, -.2, 0, .2, .4, .6].map((x) => { const q = c.createStereoPanner(); q.pan.value = x; q.connect(this.sfx); return q; }); this.out = this.sfx;
      this.echo = c.createDelay(1); this.echo.delayTime.value = .19; const fb = c.createGain(); fb.gain.value = .28; this.echo.connect(fb).connect(this.echo); fb.connect(this.music);
      this.noise = this.grain.hiss;
      const curve = (k: number) => { const a = new Float32Array(1024); for (let i = 0; i < 1024; i++) a[i] = Math.tanh((i / 512 - 1) * k); return a; };
      this.amp = c.createGain(); this.amp.gain.value = 1.6; const ws = c.createWaveShaper(), cab = c.createBiquadFilter(), hp = c.createBiquadFilter(), lvl = c.createGain(); ws.curve = curve(9); cab.type = 'lowpass'; cab.frequency.value = 3400; hp.type = 'highpass'; hp.frequency.value = 95; lvl.gain.value = .3;
      this.amp.connect(ws).connect(cab).connect(hp).connect(lvl).connect(this.music);
      this.apply(); this.at = c.currentTime + .1; this.timer = window.setInterval(() => this.schedule(), 40);
    } catch { this.ctx = undefined; }
  }
  apply() { if (!this.ctx) return; this.sfx.gain.value = this.sfxOn ? .8 : 0; this.music.gain.value = this.musicOn ? .3 : 0; }
  pause(p: boolean) { if (this.ctx) void (p ? this.ctx.suspend() : this.ctx.resume()).catch(() => {}); }
  stop() { clearInterval(this.timer); }

  private tone(type: OscillatorType, f0: number, f1: number, t: number, dur: number, vol: number, out: AudioNode = this.out, attack = .003) {
    const c = this.ctx!, o = c.createOscillator(), g = c.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + .02);
  }
  private hiss(kind: BiquadFilterType, f0: number, f1: number, t: number, dur: number, vol: number, q = 1, out: AudioNode = this.out) {
    const c = this.ctx!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true;
    f.type = kind; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f).connect(g).connect(out); s.start(t, Math.random() * .8); s.stop(t + dur + .02);
  }

  /** Temple stone answers for long, the void for longer; over the meadow there is little to answer. */
  private hall(tune: keyof typeof TUNES) { if (this.ctx) this.wet.gain.setTargetAtTime({ temple: .3, meadow: .13, forge: .22, mere: .34, rift: .42, boss: .3 }[tune], this.ctx.currentTime, .1); }
  /** The music steps back for a heavy blow. */
  private dip(depth: number, hold: number) { const g = this.duck.gain, t = this.ctx!.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(1 - depth, t, .008); g.setTargetAtTime(1, t + hold, .16); }
  private seat(x: number) { return this.seats[Math.max(0, Math.min(6, Math.round(3 + x / 1900)))]; }

  /** Creature voice: a rough buzz pushed through moving throat resonances. `bend` = pitch at the start, at the top and at the end. */
  private roar(base: number, t: number, dur: number, vol: number, wet = 1, bend = [.8, 1.35, .6], to: AudioNode = this.out) {
    const c = this.ctx!, out = c.createGain(), rough = c.createGain(), lfo = c.createOscillator(), depth = c.createGain(), src = c.createGain(), [b0, b1, b2] = bend, end = t + dur;
    out.gain.setValueAtTime(.0001, t); out.gain.exponentialRampToValueAtTime(vol, t + Math.min(.08, dur * .16)); out.gain.setValueAtTime(vol, t + dur * .5); out.gain.exponentialRampToValueAtTime(.0001, end); out.connect(to);
    lfo.type = 'sawtooth'; lfo.frequency.setValueAtTime(33 + Math.random() * 6, t); lfo.frequency.linearRampToValueAtTime(19, end); depth.gain.value = .5; rough.gain.value = .5; lfo.connect(depth).connect(rough.gain); src.connect(rough);
    for (const k of [1, 1.013, .502]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(base * k * b0, t); o.frequency.exponentialRampToValueAtTime(base * k * b1, t + dur * .3); o.frequency.exponentialRampToValueAtTime(base * k * b2, end); o.connect(src); o.start(t); o.stop(end); }
    const n = c.createBufferSource(), ng = c.createGain(); n.buffer = this.noise; n.loop = true; ng.gain.value = .7 * wet; n.connect(ng).connect(src); n.start(t, Math.random() * .5); n.stop(end);
    for (const [f0, f1, q, g] of [[base * 3.2, base * 6, 3, 1.3], [base * 9, base * 13, 5, .8], [base * 22, base * 17, 4, .35]]) { const f = c.createBiquadFilter(), fg = c.createGain(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0 * b0 / .8, t); f.frequency.linearRampToValueAtTime(f1 * b1 / 1.35, t + dur * .35); f.frequency.linearRampToValueAtTime(f0 * .8, end); fg.gain.value = g; rough.connect(f).connect(fg).connect(out); }
    lfo.start(t); lfo.stop(end);
  }
  private voice(char: string, dur: number, vol: number, bend?: number[], at = 0, to?: AudioNode) { const z = char === 'zivra'; this.roar((z ? 168 : 62) * (.94 + Math.random() * .12), this.ctx!.currentTime + at, dur * (z ? .8 : 1), vol, z ? 1.3 : .9, bend, to); }

  /** Texture through a moving filter, with its own rise and fall. */
  private air(g: Grain, kind: BiquadFilterType, [f0, f1, f2]: [number, number, number?], t: number, dur: number, vol: number, q = 1, swell = .02, out: AudioNode = this.out) {
    const c = this.ctx!, s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain(), top = t + dur * Math.max(.01, Math.min(.96, swell)), b = this.grain[g]; s.buffer = b; s.loop = true; s.playbackRate.value = .92 + Math.random() * .16;
    f.type = kind; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, f2 ? top : t + dur); if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + dur);
    v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(vol, top); v.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f).connect(v).connect(out); s.start(t, g === 'stone' ? Math.random() * .15 : Math.random() * b.duration * .8); s.stop(t + dur + .02);
  }
  private desk(out: AudioNode): Desk {
    const now = this.ctx!.currentTime;
    return {
      tone: (type, f0, f1, at, dur, vol, attack = .003) => this.tone(type, f0, f1, now + Math.max(0, at), dur, vol, out, Math.min(attack, dur * .9)),
      air: (g, kind, f, at, dur, vol, q, swell) => this.air(g, kind, f, now + Math.max(0, at), dur, vol, q, swell, out),
      cry: (char, bend, at, dur, vol) => this.voice(char, dur, vol, bend, Math.max(0, at), out),
    };
  }
  /** Each fighter's move has a line of its own, so that a move that is broken off falls silent. */
  private lines: (GainNode | undefined)[] = [];
  private quiet(i: number, soft = .018) { const g = this.lines[i]; if (g) { const t = this.ctx!.currentTime; g.gain.setTargetAtTime(0, t, soft); this.lines[i] = undefined; } }
  private swing(i: 0 | 1, w: World, move: string) {
    const f = w.f[i], m = moveOf(f), play = SWINGS[f.char][move]; if (!m || !play) return;
    this.quiet(i); const g = this.ctx!.createGain(); g.gain.value = f.char === 'zivra' ? 1.5 : 1.15; g.connect(this.seat(f.x)); this.lines[i] = g; play(this.desk(g), (m.startup + (m.cost ? HUSH : 0)) / 60);   // a super strike sounds through the pause before it
  }
  private boom(key: string, x: number) { BOOMS[key]?.(this.desk(this.seat(x))); }
  /** The stomp lands at a known tick, without an event of its own. */
  private stomped = [false, false];
  private floor(w: World) {
    for (const i of [0, 1] as const) { const f = w.f[i], on = f.state === 'attack' && f.move === 'rise' && f.char === 'kordrak' && f.t >= CHARS.kordrak.moves.rise.startup; if (on && !this.stomped[i]) { this.boom('kordrak:rise', f.x + f.facing * 900); this.dip(.4, .16); } this.stomped[i] = on; }
  }

  private schedule() {
    const c = this.ctx; if (!c || c.state !== 'running') return;
    if (this.at < c.currentTime - .3) this.at = c.currentTime + .05;
    const { bpm, root: ROOT, chord: CHORD, hook: HOOK } = TUNES[this.tune], d = 60 / (this.calm ? 92 : bpm) / 4;
    while (this.at < c.currentTime + .16) {
      const s = this.step16++, bar = Math.floor(s / 16) % 8, i = s % 16, t = this.at, m = this.music, part = Math.floor(s / 128) % 2;
      if (this.calm) { this.hush(bar, i, t, d); this.at += d; continue; }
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

  /** The same chords by the fire: a low hum, plucked strings and an echo of the hook. */
  private hush(bar: number, i: number, t: number, d: number) {
    const { root, chord, hook } = TUNES[this.tune], m = this.music;
    if (!i) for (const n of [root[bar], root[bar] + 7, chord[bar][1]]) { this.tone('triangle', hz(n), hz(n), t, d * 17, .3, m, d * 5); this.tone('sawtooth', hz(n) * 1.003, hz(n), t, d * 17, .035, m, d * 6); }
    if (i % 2 === 0) { const n = chord[bar][[0, 1, 2, 1, 2, 0, 1, 2][i / 2]] + (i % 8 === 4 ? 12 : 0); for (const o of [m, this.echo]) this.tone('triangle', hz(n + 12), hz(n + 12), t, .5, o === m ? .2 : .1, o, .004); }
    const h = bar % 2 ? 0 : hook[bar][i]; if (h && i % 4 === 0) for (const o of [m, this.echo]) this.tone('sine', hz(h), hz(h), t, .9, .16, o, .02);
  }

  events(w: World) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    for (const e of w.events) { this.out = 'x' in e ? this.seat(e.x) : 'by' in e ? this.seat(w.f[e.by].x) : this.sfx; this.cue(e, w); }
    this.out = this.sfx; this.floor(w);
  }
  ui(ok = false) { if (this.ctx) { const t = this.ctx.currentTime; this.tone('square', ok ? 520 : 700, ok ? 1040 : 760, t, ok ? .16 : .05, .16); if (ok) this.tone('square', 780, 1560, t + .07, .2, .14); } }

  private cue(e: GameEvent, w: World) {
    const t = this.ctx!.currentTime;
    switch (e.type) {
      case 'swing': this.swing(e.by, w, e.move); break;
      case 'hit': {
        const a = w.f[e.by], v = w.f[1 - e.by], bolt = a.state !== 'attack' || a.move === 'shot' || !!moveOf(a)?.volley || !!moveOf(a)?.projectile, d = this.desk(this.out);
        this.quiet(1 - e.by, .012); impact(d, e, a.char, a.move, bolt); if (e.heavy || e.damage > 60) pain(d, v.char, e.damage); this.dip(e.heavy ? .45 : .2, e.heavy ? .12 : .05);
        break;
      }
      case 'block': guarded(this.desk(this.out), w.f[1 - e.by].char, !!moveOf(w.f[e.by])?.heavy); break;
      case 'parry': [1320, 1980, 2970].forEach((h, i) => this.tone('triangle', h, h * .97, t + i * .012, .5 - i * .1, .34 - i * .08)); this.hiss('highpass', 7000, 3000, t, .12, .5); this.tone('sine', 150, 50, t, .2, .6); break;
      case 'break': this.hiss('bandpass', 3800, 700, t, .34, .8, 1.4); [900, 1240, 1710].forEach((h, i) => this.tone('square', h, h * .4, t + i * .03, .2, .13)); this.tone('sine', 130, 34, t, .4, .9); break;
      case 'burst': this.tone('sawtooth', 120, 900, t, .22, .3); this.hiss('bandpass', 400, 5200, t, .3, .7, 1.5); this.tone('sine', 160, 36, t + .05, .4, .9); break;
      case 'wall': this.tone('sine', 110, 28, t, .5, 1); this.hiss('lowpass', 2400, 120, t, .4, .9); this.hiss('bandpass', 3000, 900, t + .03, .2, .4, 3); break;
      case 'breath': [62, 69, 74, 81].forEach((n, k) => this.tone('triangle', hz(n), hz(n), t + k * .06, .7, .3)); this.hiss('bandpass', 500, 3800, t, .5, .4, 2); break;
      case 'armor': this.tone('square', 240, 150, t, .16, .3); this.tone('triangle', 1300, 900, t, .22, .3); break;
      case 'super': this.dip(.6, .5); break;
      case 'shot': { const f = w.f[e.by], big = f.move === 'super'; if (big) this.dip(.45, .3); this.boom(`${f.char}:${big ? 'sun' : f.move === 'comet' ? 'bolt' : 'shot'}`, f.x); break; }
      case 'shotEnd': this.hiss('bandpass', 1800, 400, t, .2, .3); break;
      case 'jump': this.tone('sine', 210, 520, t, .12, .22); break;
      case 'land': { const f = w.f[e.by], dive = f.state === 'attack' && (f.move === 'dive' || f.move === 'crater'); if (dive) { this.quiet(e.by, .03); this.dip(.35, .1); } this.boom(`${f.char}:${dive ? f.move : 'land'}`, f.x); break; }
      case 'dash': this.hiss('bandpass', 700, 2300, t, .16, .32, 1.2); break;
      case 'fall': this.tone('sine', 120, 36, t, .26, .8); this.hiss('lowpass', 900, 100, t, .22, .6); break;
      case 'throw': this.boom(`${w.f[e.by].char}:throw`, w.f[e.by].x); break;
      case 'roar': this.voice(w.f[e.by].char, 1.15, .95); break;
      case 'surge': if (w.f[e.by].form === 2) { this.boom(`${w.f[e.by].char}:ascend`, w.f[e.by].x); this.dip(.7, 1.5); break; } this.voice(w.f[e.by].char, .9, .8); for (let i = 0; i < 6; i++) this.tone('sawtooth', hz(50 + i * 5), hz(62 + i * 5), t + i * .045, .4, .13); this.hiss('bandpass', 300, 5200, t, .6, .5, 1.5); this.tone('sine', 60, 40, t + .28, .6, .8); break;
      case 'finale': this.voice(w.f[e.by].char, 1, .9); this.tone('sawtooth', 70, 640, t, .74, .22); this.hiss('bandpass', 260, 6200, t, .74, .45, 2); this.tone('square', 1200, 2400, t, .1, .14); break;
      case 'beat': {
        const c = w.f[e.by].char;
        if (e.id === 'cut') { this.tone('sawtooth', 2600, 300, t, .13, .2); this.hiss('highpass', 7000, 2400, t, .14, .4); this.hiss('bandpass', 900, 3600, t, .1, .35, 2); }
        else if (e.id === 'leap') { this.hiss('bandpass', 300, 2600, t, .4, .5, 1.3); this.tone('sine', 90, 420, t, .36, .4); }
        else if (e.id === 'bolt') { this.voice(c, .8, .95); this.hiss('highpass', 5200, 1200, t, .5, .75); this.tone('sawtooth', 1500, 90, t, .4, .26); this.tone('sine', 70, 34, t + .05, .8, .9); }
        else if (e.id === 'dive') { this.tone('sawtooth', 3200, 160, t, .22, .24); this.hiss('bandpass', 5200, 500, t, .24, .6, 1.4); }
        else if (e.id === 'quake') { this.tone('sine', 62, 30, t, .7, 1); this.hiss('lowpass', 900, 90, t, .7, .9); }
        else if (e.id === 'roll') { this.hiss('bandpass', 320, 1500, t, .26, .5, 1.3); this.tone('sine', 120, 260, t, .2, .3); }
        else if (e.id === 'hoist') { this.voice(c, .55, .75); this.tone('sine', 70, 130, t, .3, .5); }
        else if (e.id === 'slam') { const k = c === 'kordrak' ? .6 : .4; this.tone('sine', 130, 28, t, .5, k); this.hiss('lowpass', 3200, 110, t, .4, k * .8); this.air('stone', 'bandpass', [1400, 700], t + .02, .6, k * 1.4, .7, .05); }
        else if (e.id === 'inhale') { this.hiss('bandpass', 260, 2300, t, .3, .6, 2.2); this.tone('sine', 48, 110, t, .3, .5); }
        else if (e.id === 'breath') { this.voice(c, .7, .9); this.hiss('lowpass', 3400, 700, t, .62, 1); this.hiss('bandpass', 700, 380, t, .6, .7, .8); this.tone('sawtooth', 74, 58, t, .6, .3); }
        else { this.tone('sine', 150, 24, t, 1.3, 1.2); this.tone('triangle', 70, 26, t + .02, .9, .9); this.hiss('lowpass', 7500, 80, t, 1.3, 1); if (c === 'zivra') { this.hiss('highpass', 6000, 2200, t, .5, .5); this.tone('sawtooth', 2200, 70, t, .5, .22); } else this.hiss('bandpass', 500, 160, t + .08, 1.1, .8, .8); }
        break;
      }
      // Both edges of the rift speak at once, the terraces only from where the fire will be.
      case 'omen': case 'erupt': for (const s of e.side ? [e.side] : [-1, 1]) this.boom(`${e.ground}:${e.type}`, s * 5600); if (e.type === 'erupt') this.dip(.4, .25); break;
      case 'scald': if (e.blocked) guarded(this.desk(this.out), w.f[e.on].char, true); else { this.quiet(e.on); this.boom(`${e.ground}:scald`, e.x); pain(this.desk(this.out), w.f[e.on].char, e.damage * 1.6); } break;
      case 'surgeEnd': this.tone('triangle', 700, 180, t, .35, .2); break;
      case 'round': [57, 62, 65].forEach((n, i) => this.tone('square', hz(n), hz(n), t + i * .1, .2, .16, this.sfx)); break;
      case 'fight': this.tone('sawtooth', hz(62), hz(74), t, .35, .2); this.tone('square', hz(69), hz(81), t, .35, .14); this.hiss('highpass', 2500, 6000, t, .3, .3); break;
      case 'ko': if (w.winner >= 0) this.voice(w.f[1 - w.winner].char, .9, .7); this.tone('sine', 220, 28, t, 1.1, 1); this.hiss('lowpass', 6500, 90, t, 1.1, .9); break;
      case 'timeup': this.tone('square', 500, 250, t, .5, .22); break;
      case 'matchEnd': [62, 65, 69, 74, 77, 81].forEach((n, i) => this.tone('square', hz(n), hz(n), t + i * .09, .32, .15)); break;
    }
  }
}
