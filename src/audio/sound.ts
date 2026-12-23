import { kin, row } from '../cast';
import type { CharId, GameEvent, Kin, World } from '../sim/types';
import { CHARS } from '../sim/chars';
import { HUSH, moveOf } from '../sim/world';
import { kit } from './kit';
import { Score, type TuneId } from './score';
import { BOOMS, SWINGS, guarded, impact, pain, room, textures, type Desk, type Grain } from './foley';

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
/** Everything is synthesised live; no samples are shipped. */
export class Sound {
  private ctx?: AudioContext; private sfx!: GainNode; private music!: GainNode; private noise!: AudioBuffer; private grain!: Record<Grain, AudioBuffer>; private duck!: GainNode; private verb!: ConvolverNode; private wet!: GainNode; private seats: StereoPannerNode[] = []; private out!: AudioNode;
  private timer = 0; intense = false; private score?: Score;
  /** Resolves when every drum and voice has been built. */
  ready: Promise<void> = Promise.resolve();
  /** What plays, and whether it is only a quiet line under the menus. */
  private tune: TuneId = 'temple'; private calm = true;
  /** `echo`: how much the place answers. */
  play(tune: TuneId, calm: boolean, echo = .3) { if (echo !== this.echoes) { this.echoes = echo; this.hall(); } this.tune = tune; this.calm = calm; this.score?.play(tune, calm); }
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
      this.grain = textures(c); this.verb = c.createConvolver(); this.wet = c.createGain(); const thin = c.createBiquadFilter(); thin.type = 'highpass'; thin.frequency.value = 320; this.sfx.connect(thin).connect(this.verb).connect(this.wet).connect(lim); this.verb.buffer = room(c, .95, .6); this.hall();
      this.seats = [-.6, -.4, -.2, 0, .2, .4, .6].map((x) => { const q = c.createStereoPanner(); q.pan.value = x; q.connect(this.sfx); return q; }); this.out = this.sfx;
      this.noise = this.grain.hiss;
      const score = (this.score = new Score(c, this.music, this.noise)); score.play(this.tune, this.calm); this.ready = kit(c, (p, b) => { score.kit[p] = b; });
      this.apply(); this.timer = window.setInterval(() => this.schedule(), 40);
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
  private echoes = .3;
  private hall() { if (this.ctx) this.wet.gain.setTargetAtTime(this.echoes, this.ctx.currentTime, .1); }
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
  /** `throat` raises or lowers the voice of the kin, so that no two beasts sound alike. */
  private voice(k: Kin, dur: number, vol: number, bend?: number[], at = 0, to?: AudioNode, throat = 1) { const z = k !== 'drake'; if (k === 'crane') { this.call(this.ctx!.currentTime + at, dur * .9, vol, bend as [number, number, number] | undefined, to, throat); return; } this.roar((z ? 168 : 62) * throat * (.94 + Math.random() * .12), this.ctx!.currentTime + at, dur * (z ? .8 : 1), vol, z ? 1.3 : .9, bend, to); }

  private shout(c: CharId, dur: number, vol: number) { this.voice(kin(c), dur, vol, undefined, 0, undefined, CHARS[c].throat); }

  /** A crane's call: a reed and a long windpipe, with the rattle that such a throat gives every note. */
  private call(t: number, dur: number, vol: number, [b0, b1, b2] = [.9, 1.35, 1], to: AudioNode = this.out, throat = 1) {
    const c = this.ctx!, out = c.createGain(), src = c.createGain(), beat = c.createGain(), lfo = c.createOscillator(), depth = c.createGain(), base = 262 * throat * (.96 + Math.random() * .08), end = t + dur;
    out.gain.setValueAtTime(.0001, t); out.gain.exponentialRampToValueAtTime(vol * .8, t + Math.min(.035, dur * .2)); out.gain.setValueAtTime(vol * .8, t + dur * .55); out.gain.exponentialRampToValueAtTime(.0001, end); out.connect(to);
    lfo.type = 'triangle'; lfo.frequency.setValueAtTime(27, t); lfo.frequency.linearRampToValueAtTime(21, end); depth.gain.value = .38; beat.gain.value = .6; lfo.connect(depth).connect(beat.gain); src.connect(beat);
    for (const [k, type, g] of [[1, 'sawtooth', .5], [1.006, 'square', .22], [2.003, 'sawtooth', .2]] as const) { const o = c.createOscillator(), v = c.createGain(); o.type = type; v.gain.value = g; o.frequency.setValueAtTime(base * k * b0, t); o.frequency.exponentialRampToValueAtTime(base * k * b1, t + dur * .28); o.frequency.exponentialRampToValueAtTime(base * k * b2, end); o.connect(v).connect(src); o.start(t); o.stop(end); }
    const n = c.createBufferSource(), ng = c.createGain(); n.buffer = this.noise; n.loop = true; ng.gain.value = .22; n.connect(ng).connect(src); n.start(t, Math.random() * .5); n.stop(end);
    for (const [f0, q, g] of [[820, 4, 1.5], [1650, 6, 1.1], [3100, 5, .45]]) { const f = c.createBiquadFilter(), v = c.createGain(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0 * .85, t); f.frequency.linearRampToValueAtTime(f0 * 1.12, t + dur * .3); f.frequency.linearRampToValueAtTime(f0 * .8, end); v.gain.value = g; beat.connect(f).connect(v).connect(out); }
    lfo.start(t); lfo.stop(end);
  }

  /** Texture through a moving filter, with its own rise and fall. */
  private air(g: Grain, kind: BiquadFilterType, [f0, f1, f2]: [number, number, number?], t: number, dur: number, vol: number, q = 1, swell = .02, out: AudioNode = this.out) {
    const c = this.ctx!, s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain(), top = t + dur * Math.max(.01, Math.min(.96, swell)), b = this.grain[g]; s.buffer = b; s.loop = true; s.playbackRate.value = .92 + Math.random() * .16;
    f.type = kind; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, f2 ? top : t + dur); if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + dur);
    v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(vol, top); v.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f).connect(v).connect(out); s.start(t, g === 'stone' ? Math.random() * .15 : Math.random() * b.duration * .8); s.stop(t + dur + .02);
  }
  private desk(out: AudioNode, from?: CharId): Desk {
    const now = this.ctx!.currentTime;
    return {
      tone: (type, f0, f1, at, dur, vol, attack = .003) => this.tone(type, f0, f1, now + Math.max(0, at), dur, vol, out, Math.min(attack, dur * .9)),
      air: (g, kind, f, at, dur, vol, q, swell) => this.air(g, kind, f, now + Math.max(0, at), dur, vol, q, swell, out),
      cry: (char, bend, at, dur, vol) => this.voice(char, dur, vol, bend, Math.max(0, at), out, from && CHARS[from].throat),
    };
  }
  /** Each fighter's move has a line of its own, so that a move that is broken off falls silent. */
  private lines: (GainNode | undefined)[] = [];
  private quiet(i: number, soft = .018) { const g = this.lines[i]; if (g) { const t = this.ctx!.currentTime; g.gain.setTargetAtTime(0, t, soft); this.lines[i] = undefined; } }
  private swing(i: 0 | 1, w: World, move: string) {
    const f = w.f[i], m = moveOf(f), play = row(SWINGS, f.char, move); if (!m || !play) return;
    this.quiet(i); const g = this.ctx!.createGain(); g.gain.value = kin(f.char) === 'drake' ? 1.15 : 1.5; g.connect(this.seat(f.x)); this.lines[i] = g; play(this.desk(g, f.char), (m.startup + (m.cost ? HUSH : 0)) / 60);   // a super strike sounds through the pause before it
  }
  private boom(key: string, x: number, from?: CharId) { BOOMS[key]?.(this.desk(this.seat(x), from)); }
  /** What the floor or the air answers to this very beast. */
  private body(c: CharId, what: string, x: number) { this.boom(BOOMS[`${c}:${what}`] ? `${c}:${what}` : `${kin(c)}:${what}`, x, c); }
  /** The stomp lands at a known tick, without an event of its own. */
  private stomped = [false, false];
  private floor(w: World) {
    for (const i of [0, 1] as const) { const f = w.f[i], ice = kin(f.char) === 'crane', on = f.state === 'attack' && f.move === 'rise' && kin(f.char) !== 'lynx' && f.t >= CHARS[f.char].moves.rise.startup; if (on && !this.stomped[i]) { this.body(f.char, 'rise', ice ? f.mark : f.x + f.facing * 900); this.dip(.4, .16); } this.stomped[i] = on; }
  }

  private schedule() { if (this.ctx?.state === 'running' && this.score) { this.score.intense = this.intense; this.score.schedule(); } }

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
        const a = w.f[e.by], v = w.f[1 - e.by], bolt = e.element === 'frost' && a.state === 'attack' && !moveOf(a)?.projectile ? false : a.state !== 'attack' || a.move === 'shot' || !!moveOf(a)?.volley || !!moveOf(a)?.projectile, d = this.desk(this.out);
        this.quiet(1 - e.by, .012); impact(d, e, a.char, a.move, bolt); if (e.heavy || e.damage > 60) pain(this.desk(this.out, v.char), v.char, e.damage); this.dip(e.heavy ? .45 : .2, e.heavy ? .12 : .05);
        break;
      }
      case 'block': guarded(this.desk(this.out), w.f[1 - e.by].char, !!moveOf(w.f[e.by])?.heavy); break;
      case 'parry': [1320, 1980, 2970].forEach((h, i) => this.tone('triangle', h, h * .97, t + i * .012, .5 - i * .1, .34 - i * .08)); this.hiss('highpass', 7000, 3000, t, .12, .5); this.tone('sine', 150, 50, t, .2, .6); break;
      case 'break': this.hiss('bandpass', 3800, 700, t, .34, .8, 1.4); [900, 1240, 1710].forEach((h, i) => this.tone('square', h, h * .4, t + i * .03, .2, .13)); this.tone('sine', 130, 34, t, .4, .9); break;
      case 'burst': this.tone('sawtooth', 120, 900, t, .22, .3); this.hiss('bandpass', 400, 5200, t, .3, .7, 1.5); this.tone('sine', 160, 36, t + .05, .4, .9); break;
      case 'wall': this.tone('sine', 110, 28, t, .5, 1); this.hiss('lowpass', 2400, 120, t, .4, .9); this.hiss('bandpass', 3000, 900, t + .03, .2, .4, 3); break;
      case 'breath': [62, 69, 74, 81].forEach((n, k) => this.tone('triangle', hz(n), hz(n), t + k * .06, .7, .3)); this.hiss('bandpass', 500, 3800, t, .5, .4, 2); break;
      case 'armor': this.tone('square', 240, 150, t, .16, .3); this.tone('triangle', 1300, 900, t, .22, .3); break;
      case 'rimed': this.boom('crane:rimed', e.x); break;
      case 'bind': this.boom('crane:bind', e.x); this.dip(.5, .2); break;
      case 'mirror': this.boom('crane:mirror', e.x); this.dip(.65, .3); break;
      case 'super': this.dip(.6, .5); break;
      case 'string': {
        // The whole row has landed: a struck plate and three steps up, each beast from its own root.
        const who = w.f[e.by].char, root = kin(who) === 'lynx' ? 62 : kin(who) === 'crane' ? 57 : 50; this.dip(.55, .22);
        [0, 7, 12].forEach((n, k) => { this.tone('sawtooth', hz(root + n), hz(root + n), t + k * .055, .34, .1); this.tone('triangle', hz(root + n + 12), hz(root + n + 12), t + k * .055, .5, .26); });
        this.tone('sine', 128, 30, t, .5, .8); this.hiss('highpass', 6400, 2600, t, .3, .34); break;
      }
      case 'shot': { const f = w.f[e.by], big = f.move === 'super'; if (big) this.dip(.45, .3); this.body(f.char, big ? 'sun' : f.move === 'comet' ? 'bolt' : 'shot', f.x); break; }
      case 'shotEnd': if (kin(w.f[e.by].char) === 'crane') { this.boom('crane:shatter', e.x); break; } this.hiss('bandpass', 1800, 400, t, .2, .3); break;
      case 'jump': this.body(w.f[e.by].char, 'jump', w.f[e.by].x); break;
      case 'land': { const f = w.f[e.by], dive = f.state === 'attack' && (f.move === 'dive' || f.move === 'crater'); if (dive) { this.quiet(e.by, .03); this.dip(.35, .1); } this.body(f.char, dive ? f.move : 'land', f.x); break; }
      case 'dash': { const f = w.f[e.by]; this.body(f.char, f.state === 'backdash' ? 'backdash' : 'dash', f.x); break; }
      case 'fall': this.body(w.f[e.by].char, 'fall', w.f[e.by].x); break;
      case 'throw': this.body(w.f[e.by].char, 'throw', w.f[e.by].x); break;
      case 'roar': this.shout(w.f[e.by].char, 1.15, .95); break;
      case 'surge': if (w.f[e.by].form === 2) { this.body(w.f[e.by].char, 'ascend', w.f[e.by].x); this.dip(.7, 1.5); break; } this.shout(w.f[e.by].char, .9, .8); for (let i = 0; i < 6; i++) this.tone('sawtooth', hz(50 + i * 5), hz(62 + i * 5), t + i * .045, .4, .13); this.hiss('bandpass', 300, 5200, t, .6, .5, 1.5); this.tone('sine', 60, 40, t + .28, .6, .8); break;
      case 'finale': this.shout(w.f[e.by].char, 1, .9); this.tone('sawtooth', 70, 640, t, .74, .22); this.hiss('bandpass', 260, 6200, t, .74, .45, 2); this.tone('square', 1200, 2400, t, .1, .14); break;
      case 'beat': {
        const c = w.f[e.by].char;
        if (kin(c) === 'crane' && BOOMS[`crane:${e.id}`]) { this.boom(`crane:${e.id}`, w.f[1 - e.by].x); if (e.id === 'pass' || e.id === 'hush') this.dip(.8, e.id === 'hush' ? 1.2 : .7); break; }
        if (e.id === 'cut') { this.tone('sawtooth', 2600, 300, t, .13, .2); this.hiss('highpass', 7000, 2400, t, .14, .4); this.hiss('bandpass', 900, 3600, t, .1, .35, 2); }
        else if (e.id === 'leap') { this.hiss('bandpass', 300, 2600, t, .4, .5, 1.3); this.tone('sine', 90, 420, t, .36, .4); }
        else if (e.id === 'bolt') { this.shout(c, .8, .95); this.hiss('highpass', 5200, 1200, t, .5, .75); this.tone('sawtooth', 1500, 90, t, .4, .26); this.tone('sine', 70, 34, t + .05, .8, .9); }
        else if (e.id === 'dive') { this.tone('sawtooth', 3200, 160, t, .22, .24); this.hiss('bandpass', 5200, 500, t, .24, .6, 1.4); }
        else if (e.id === 'quake') { this.tone('sine', 62, 30, t, .7, 1); this.hiss('lowpass', 900, 90, t, .7, .9); }
        else if (e.id === 'roll') { this.hiss('bandpass', 320, 1500, t, .26, .5, 1.3); this.tone('sine', 120, 260, t, .2, .3); }
        else if (e.id === 'hoist') { this.shout(c, .55, .75); this.tone('sine', 70, 130, t, .3, .5); }
        else if (e.id === 'slam') { const k = kin(c) === 'drake' ? .6 : .4; this.tone('sine', 130, 28, t, .5, k); this.hiss('lowpass', 3200, 110, t, .4, k * .8); this.air('stone', 'bandpass', [1400, 700], t + .02, .6, k * 1.4, .7, .05); }
        else if (e.id === 'inhale') { this.hiss('bandpass', 260, 2300, t, .3, .6, 2.2); this.tone('sine', 48, 110, t, .3, .5); }
        else if (e.id === 'breath') { this.shout(c, .7, .9); this.hiss('lowpass', 3400, 700, t, .62, 1); this.hiss('bandpass', 700, 380, t, .6, .7, .8); this.tone('sawtooth', 74, 58, t, .6, .3); }
        else { this.tone('sine', 150, 24, t, 1.3, 1.2); this.tone('triangle', 70, 26, t + .02, .9, .9); this.hiss('lowpass', 7500, 80, t, 1.3, 1); if (kin(c) === 'lynx') { this.hiss('highpass', 6000, 2200, t, .5, .5); this.tone('sawtooth', 2200, 70, t, .5, .22); } else this.hiss('bandpass', 500, 160, t + .08, 1.1, .8, .8); }
        break;
      }
      // Both edges of the rift speak at once, the terraces only from where the fire will be.
      case 'omen': case 'erupt': for (const s of e.side ? [e.side] : [-1, 1]) this.boom(`${e.ground}:${e.type}`, s * 5600); if (e.type === 'erupt') this.dip(.4, .25); break;
      case 'scald': if (e.blocked) guarded(this.desk(this.out), w.f[e.on].char, true); else { this.quiet(e.on); this.boom(`${e.ground}:scald`, e.x); pain(this.desk(this.out, w.f[e.on].char), w.f[e.on].char, e.damage * 1.6); } break;
      case 'surgeEnd': this.tone('triangle', 700, 180, t, .35, .2); break;
      case 'round': this.score?.build(); [57, 62, 65].forEach((n, i) => this.tone('square', hz(n), hz(n), t + i * .1, .2, .16, this.sfx)); break;
      case 'fight': this.score?.drop(); this.tone('sawtooth', hz(62), hz(74), t, .35, .2); this.tone('square', hz(69), hz(81), t, .35, .14); this.hiss('highpass', 2500, 6000, t, .3, .3); break;
      case 'ko': this.score?.close(); if (w.winner >= 0) this.shout(w.f[1 - w.winner].char, .9, .7); this.tone('sine', 220, 28, t, 1.1, 1); this.hiss('lowpass', 6500, 90, t, 1.1, .9); break;
      case 'timeup': this.tone('square', 500, 250, t, .5, .22); break;
      case 'matchEnd': [62, 65, 69, 74, 77, 81].forEach((n, i) => this.tone('square', hz(n), hz(n), t + i * .09, .32, .15)); break;
    }
  }
}
