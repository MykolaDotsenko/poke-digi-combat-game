import { TUNES, type OwnTune, type Tune, type TuneId } from './tunes';
import { saga } from './sagas';
import type { Kit, Piece } from './kit';

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
export const LOUD = 0.5;

/** The instruments of the music, all of them synthesised. */
export class Band {
  tune: TuneId = 'temple';
  calm = true;
  /** somebody is close to the end, so everybody plays */ intense = false;
  kit: Partial<Kit> = {};
  protected at = 0;
  protected pump: GainNode;
  protected drums: GainNode;
  protected bassIn: GainNode;
  protected lead: GainNode;
  protected echo: DelayNode;
  protected amp: GainNode;
  protected door: BiquadFilterNode;
  protected room: GainNode;
  constructor(
    protected c: BaseAudioContext,
    out: AudioNode,
    protected noise: AudioBuffer,
  ) {
    const gain = (v: number) => {
        const g = c.createGain();
        g.gain.value = v;
        return g;
      },
      filter = (type: BiquadFilterType, f: number, q = 0.7) => {
        const b = c.createBiquadFilter();
        b.type = type;
        b.frequency.value = f;
        b.Q.value = q;
        if (type === 'peaking') b.gain.value = 5;
        return b;
      };
    const shape = (k: number) => {
      const w = c.createWaveShaper(),
        a = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) a[i] = Math.tanh((i / 512 - 1) * k) / Math.tanh(k);
      w.curve = a;
      return w;
    };
    this.door = filter('lowpass', 18000);
    this.room = gain(LOUD);
    this.door.connect(this.room).connect(out);
    this.drums = gain(1.15);
    this.drums.connect(this.door);
    this.pump = gain(1);
    this.pump.connect(this.door);
    this.bassIn = gain(1);
    this.bassIn
      .connect(shape(2.6))
      .connect(filter('highpass', 58))
      .connect(filter('peaking', 900, 0.8))
      .connect(gain(0.72))
      .connect(this.pump);
    this.amp = gain(1.5);
    this.amp.connect(shape(9)).connect(filter('lowpass', 3600)).connect(filter('highpass', 110)).connect(gain(0.46)).connect(this.pump);
    this.lead = gain(2.1);
    this.lead.connect(this.pump);
    this.echo = c.createDelay(1);
    const back = gain(0.38),
      dark = filter('lowpass', 2600);
    this.lead.connect(gain(0.32)).connect(this.echo);
    this.echo.connect(dark).connect(back).connect(this.echo);
    dark.connect(this.pump);
    this.at = c.currentTime + 0.1;
    this.beatEcho();
  }
  protected get beat() {
    const long = saga(this.tune);
    if (long) return 60 / (long.pace * (this.calm ? 0.86 : 1));
    return 60 / (TUNES[this.tune as OwnTune].bpm * (this.calm ? 0.75 : 1)) / 4;
  }
  /** dotted eighths, always in time */
  protected beatEcho() {
    this.echo.delayTime.setTargetAtTime(Math.min(0.95, this.beat * 3), this.c.currentTime, 0.02);
  }
  protected open(f: number, soft: number, loud = LOUD) {
    const p = this.door.frequency,
      t = this.c.currentTime;
    this.room.gain.setTargetAtTime(loud, t, soft);
    p.cancelScheduledValues(t);
    p.setTargetAtTime(f, t, soft);
  }

  // ---- instruments ----
  protected hit(p: Piece, t: number, vol: number, rate = 1, out: AudioNode = this.drums, cut = 0) {
    const b = this.kit[p];
    if (!b) return;
    const s = this.c.createBufferSource(),
      g = this.c.createGain();
    s.buffer = b;
    s.playbackRate.value = rate;
    g.gain.setValueAtTime(vol, t);
    if (cut) {
      g.gain.setValueAtTime(vol, t + cut);
      g.gain.setTargetAtTime(0, t + cut, 0.03);
    }
    s.connect(g).connect(out);
    s.start(t);
    if (cut) s.stop(t + cut + 0.2);
  }
  protected kick(t: number, vol = 1) {
    this.hit('kick', t, vol * 0.56);
    const p = this.pump.gain;
    p.setTargetAtTime(0.38, t, 0.004);
    p.setTargetAtTime(1, t + 0.05, 0.07);
  }
  protected osc(type: OscillatorType, f: number, t: number, dur: number, out: AudioNode, bend = f) {
    const o = this.c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (bend !== f) o.frequency.exponentialRampToValueAtTime(bend, t + Math.min(0.05, dur));
    o.connect(out);
    o.start(t);
    o.stop(t + dur);
    return o;
  }
  protected env(t: number, dur: number, vol: number, out: AudioNode, attack = 0.003) {
    const g = this.c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.setValueAtTime(vol, t + Math.max(attack, dur * 0.55));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(out);
    return g;
  }
  protected filt(type: BiquadFilterType, q: number, out: AudioNode) {
    const f = this.c.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.connect(out);
    return f;
  }
  /** Rubber with teeth: every note opens its own filter. */
  protected bass(n: number, t: number, dur: number, cut: number, vol: number) {
    const g = this.env(t, dur, vol, this.bassIn),
      f = this.filt('lowpass', 9, g),
      h = hz(n);
    f.frequency.setValueAtTime(Math.min(9000, cut * 3.4), t);
    f.frequency.exponentialRampToValueAtTime(cut * 0.6, t + dur);
    this.osc('sawtooth', h, t, dur, f);
    this.osc('sawtooth', h * 1.007, t, dur, f);
    const low = this.env(t, dur, vol * 0.26, this.pump);
    this.osc('sine', hz(n > 40 ? n - 12 : n), t, dur, low);
  }
  /** Three saws side by side, wide open. */
  protected saws(n: number, t: number, dur: number, vol: number, cut: number, out: AudioNode = this.lead) {
    const g = this.env(t, dur, vol, out, 0.006),
      f = this.filt('lowpass', 1.2, g),
      h = hz(n);
    f.frequency.setValueAtTime(cut, t);
    f.frequency.exponentialRampToValueAtTime(cut * 0.45, t + dur);
    for (const k of [0.991, 1, 1.009]) this.osc('sawtooth', h * k, t, dur, f);
  }
  protected voice(kind: Tune['lead'], n: number, t: number, dur: number, vol: number) {
    if (kind === 'saw') {
      this.saws(n, t, dur, vol * 0.5, 5200);
      const g = this.env(t, dur, vol * 0.22, this.lead);
      this.osc('square', hz(n - 12), t, dur, g);
    } else if (kind === 'reed') {
      // A wooden pipe: a scoop into the note, breath, a slow shake at its end.
      const g = this.env(t, dur, vol * 1.05, this.lead, 0.02),
        f = this.filt('lowpass', 2, g);
      f.frequency.value = hz(n) * 3.2;
      const o = this.osc('sawtooth', hz(n) * 0.94, t, dur, f, hz(n)),
        v = this.c.createOscillator(),
        d = this.c.createGain();
      v.frequency.value = 5.6;
      d.gain.setValueAtTime(0, t);
      d.gain.linearRampToValueAtTime(hz(n) * 0.012, t + dur);
      v.connect(d).connect(o.frequency);
      v.start(t);
      v.stop(t + dur);
      const b = this.env(t, dur * 0.6, vol * 0.3, this.lead, 0.01),
        q = this.filt('bandpass', 5, b);
      q.frequency.value = hz(n) * 2;
      this.wind(t, dur * 0.6, q);
    } else if (kind === 'bell') {
      for (const [k, v, l] of [
        [1, 0.7, 1],
        [2.01, 0.34, 0.7],
        [3.93, 0.2, 0.35],
        [6.8, 0.1, 0.16],
      ]) {
        const g = this.env(t, Math.max(0.06, dur * 1.8 * l), vol * v, this.lead, 0.002);
        this.osc('sine', hz(n) * k, t, Math.max(0.06, dur * 1.8 * l), g);
      }
    } else {
      const g = this.env(t, dur, vol * 0.7, this.lead),
        f = this.filt('lowpass', 14, g),
        h = hz(n);
      f.frequency.setValueAtTime(700, t);
      f.frequency.exponentialRampToValueAtTime(5200, t + dur * 0.35);
      f.frequency.exponentialRampToValueAtTime(900, t + dur);
      this.osc('sawtooth', h * 0.84, t, dur, f, h);
      this.osc('square', h * 1.004, t, dur, f);
    }
  }
  protected wind(t: number, dur: number, out: AudioNode) {
    const s = this.c.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    s.connect(out);
    s.start(t, Math.random() * 0.4);
    s.stop(t + dur);
  }
  protected chug(root: number, t: number, dur: number, vol: number) {
    for (const n of [0, 7, 12]) {
      const g = this.env(t, dur, vol, this.amp, 0.002);
      this.osc('sawtooth', hz(root + n) * (1 + n * 0.0005), t, dur, g);
    }
  }
  protected swell?: GainNode;
  protected hush() {
    const t = this.c.currentTime;
    if (this.swell) {
      this.swell.gain.cancelScheduledValues(t);
      this.swell.gain.setTargetAtTime(0, t, 0.015);
      this.swell = undefined;
    }
  }
  protected riser(t: number, dur: number) {
    const g = (this.swell = this.c.createGain());
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.34, t + dur);
    g.gain.setTargetAtTime(0, t + dur, 0.01);
    g.connect(this.door);
    const f = this.filt('bandpass', 2.4, g);
    f.frequency.setValueAtTime(280, t);
    f.frequency.exponentialRampToValueAtTime(7600, t + dur);
    this.wind(t, dur + 0.08, f);
  }
}
