import { Mixer } from './mixer';
import type { CharId, World } from '../sim/types';
import { voiceOf, whoIs, type Who } from './voice';
import { CHARS, CUBS } from '../sim/chars';
import { BOOMS, type Desk, type Grain } from './foley';
import { hush, moveOf } from '../sim/fighter';
import { epicSound } from './epic';

/** Seconds since something began, as they are heard. */
export type Clock = () => number | undefined;

/** Everything that rings, hisses and roars: single sounds without knowledge of the fight. */
export class Throat extends Mixer {
  protected tone(
    type: OscillatorType,
    f0: number,
    f1: number,
    t: number,
    dur: number,
    vol: number,
    out: AudioNode = this.out,
    attack = 0.003,
  ) {
    const c = this.ctx!,
      o = c.createOscillator(),
      g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  protected hiss(kind: BiquadFilterType, f0: number, f1: number, t: number, dur: number, vol: number, q = 1, out: AudioNode = this.out) {
    const c = this.ctx!,
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = this.noise;
    s.loop = true;
    f.type = kind;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(out);
    s.start(t, Math.random() * 0.8);
    s.stop(t + dur + 0.02);
  }

  /** Creature voice: a rough buzz pushed through moving throat resonances. `bend` = pitch at the start, at the top and at the end. */
  protected roar(base: number, t: number, dur: number, vol: number, wet = 1, bend = [0.8, 1.35, 0.6], to: AudioNode = this.out) {
    const c = this.ctx!,
      out = c.createGain(),
      rough = c.createGain(),
      lfo = c.createOscillator(),
      depth = c.createGain(),
      src = c.createGain(),
      [b0, b1, b2] = bend,
      end = t + dur;
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.08, dur * 0.16));
    out.gain.setValueAtTime(vol, t + dur * 0.5);
    out.gain.exponentialRampToValueAtTime(0.0001, end);
    out.connect(to);
    lfo.type = 'sawtooth';
    lfo.frequency.setValueAtTime(33 + Math.random() * 6, t);
    lfo.frequency.linearRampToValueAtTime(19, end);
    depth.gain.value = 0.5;
    rough.gain.value = 0.5;
    lfo.connect(depth).connect(rough.gain);
    src.connect(rough);
    for (const k of [1, 1.013, 0.502]) {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(base * k * b0, t);
      o.frequency.exponentialRampToValueAtTime(base * k * b1, t + dur * 0.3);
      o.frequency.exponentialRampToValueAtTime(base * k * b2, end);
      o.connect(src);
      o.start(t);
      o.stop(end);
    }
    const n = c.createBufferSource(),
      ng = c.createGain();
    n.buffer = this.noise;
    n.loop = true;
    ng.gain.value = 0.7 * wet;
    n.connect(ng).connect(src);
    n.start(t, Math.random() * 0.5);
    n.stop(end);
    for (const [f0, f1, q, g] of [
      [base * 3.2, base * 6, 3, 1.3],
      [base * 9, base * 13, 5, 0.8],
      [base * 22, base * 17, 4, 0.35],
    ]) {
      const f = c.createBiquadFilter(),
        fg = c.createGain();
      f.type = 'bandpass';
      f.Q.value = q;
      f.frequency.setValueAtTime((f0 * b0) / 0.8, t);
      f.frequency.linearRampToValueAtTime((f1 * b1) / 1.35, t + dur * 0.35);
      f.frequency.linearRampToValueAtTime(f0 * 0.8, end);
      fg.gain.value = g;
      rough.connect(f).connect(fg).connect(out);
    }
    lfo.start(t);
    lfo.stop(end);
  }
  /**
   * Somebody opens its mouth: whoever draws it may listen. `at`, `dur` = seconds from now and seconds long, `clock` = seconds since then,
   * as the ear hears them; nothing while the sound stands still. `null` = it was cut off.
   */
  onCry?: (by: 0 | 1, cry: { at: number; dur: number; vol: number; clock: Clock } | null) => void;
  /** Which of the two the sounds of this moment belong to. */
  protected by: 0 | 1 = 0;
  /** Time as it reaches the ear: headphones without a wire are late, and so the lips have to be. */
  protected since(t: number): Clock {
    const c = this.ctx!;
    return () => (c.state === 'running' ? c.currentTime - t - Math.min(0.4, c.outputLatency || c.baseLatency || 0) : undefined);
  }
  /** `throat` in CharDef raises or lowers the voice of the kin, so that no two beasts sound alike. */
  protected voice(who: Who, dur: number, vol: number, bend?: [number, number, number], at = 0, to?: AudioNode) {
    const { kind, pitch, length, breath } = voiceOf(who).throat,
      [c, small] = who.split(' ') as [CharId, string?],
      base = pitch * ((small ? CUBS : CHARS)[c].throat ?? 1),
      t = this.ctx!.currentTime + at;
    this.onCry?.(this.by, { at, dur: dur * length, vol, clock: this.since(this.ctx!.currentTime) });
    if (kind === 'call') this.call(base, t, dur * length, vol, breath, bend, to);
    else this.roar(base * (0.94 + Math.random() * 0.12), t, dur * length, vol, breath, bend, to);
  }
  protected shout(c: Who, dur: number, vol: number) {
    this.voice(c, dur, vol);
  }

  /** A call: a reed and a long windpipe, with the rattle that such a throat gives every note. */
  protected call(
    pitch: number,
    t: number,
    dur: number,
    vol: number,
    breath: number,
    [b0, b1, b2] = [0.9, 1.35, 1],
    to: AudioNode = this.out,
  ) {
    const c = this.ctx!,
      out = c.createGain(),
      src = c.createGain(),
      beat = c.createGain(),
      lfo = c.createOscillator(),
      depth = c.createGain(),
      base = pitch * (0.96 + Math.random() * 0.08),
      end = t + dur;
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(vol * 0.8, t + Math.min(0.035, dur * 0.2));
    out.gain.setValueAtTime(vol * 0.8, t + dur * 0.55);
    out.gain.exponentialRampToValueAtTime(0.0001, end);
    out.connect(to);
    lfo.type = 'triangle';
    lfo.frequency.setValueAtTime(27, t);
    lfo.frequency.linearRampToValueAtTime(21, end);
    depth.gain.value = 0.38;
    beat.gain.value = 0.6;
    lfo.connect(depth).connect(beat.gain);
    src.connect(beat);
    for (const [k, type, g] of [
      [1, 'sawtooth', 0.5],
      [1.006, 'square', 0.22],
      [2.003, 'sawtooth', 0.2],
    ] as const) {
      const o = c.createOscillator(),
        v = c.createGain();
      o.type = type;
      v.gain.value = g;
      o.frequency.setValueAtTime(base * k * b0, t);
      o.frequency.exponentialRampToValueAtTime(base * k * b1, t + dur * 0.28);
      o.frequency.exponentialRampToValueAtTime(base * k * b2, end);
      o.connect(v).connect(src);
      o.start(t);
      o.stop(end);
    }
    const n = c.createBufferSource(),
      ng = c.createGain();
    n.buffer = this.noise;
    n.loop = true;
    ng.gain.value = breath;
    n.connect(ng).connect(src);
    n.start(t, Math.random() * 0.5);
    n.stop(end);
    for (const [f0, q, g] of [
      [820, 4, 1.5],
      [1650, 6, 1.1],
      [3100, 5, 0.45],
    ]) {
      const f = c.createBiquadFilter(),
        v = c.createGain();
      f.type = 'bandpass';
      f.Q.value = q;
      f.frequency.setValueAtTime(f0 * 0.85, t);
      f.frequency.linearRampToValueAtTime(f0 * 1.12, t + dur * 0.3);
      f.frequency.linearRampToValueAtTime(f0 * 0.8, end);
      v.gain.value = g;
      beat.connect(f).connect(v).connect(out);
    }
    lfo.start(t);
    lfo.stop(end);
  }

  /** Texture through a moving filter, with its own rise and fall. */
  protected air(
    g: Grain,
    kind: BiquadFilterType,
    [f0, f1, f2]: [number, number, number?],
    t: number,
    dur: number,
    vol: number,
    q = 1,
    swell = 0.02,
    out: AudioNode = this.out,
  ) {
    const c = this.ctx!,
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      v = c.createGain(),
      top = t + dur * Math.max(0.01, Math.min(0.96, swell)),
      b = this.grain[g];
    s.buffer = b;
    s.loop = true;
    s.playbackRate.value = 0.92 + Math.random() * 0.16;
    f.type = kind;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, f2 ? top : t + dur);
    if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + dur);
    v.gain.setValueAtTime(0.0001, t);
    v.gain.exponentialRampToValueAtTime(vol, top);
    v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(v).connect(out);
    s.start(t, g === 'stone' ? Math.random() * 0.15 : Math.random() * b.duration * 0.8);
    s.stop(t + dur + 0.02);
  }
  protected desk(out: AudioNode, from?: Who): Desk {
    const now = this.ctx!.currentTime;
    return {
      tone: (type, f0, f1, at, dur, vol, attack = 0.003) =>
        this.tone(type, f0, f1, now + Math.max(0, at), dur, vol, out, Math.min(attack, dur * 0.9)),
      air: (g, kind, f, at, dur, vol, q, swell) => this.air(g, kind, f, now + Math.max(0, at), dur, vol, q, swell, out),
      hiss: (kind, f0, f1, at, dur, vol, q) => this.hiss(kind, f0, f1, now + Math.max(0, at), dur, vol, q, out),
      cry: (bend, at, dur, vol) => {
        if (from) this.voice(from, dur, vol, bend, Math.max(0, at), out);
      },
      shout: (dur, vol) => {
        if (from) this.voice(from, dur, vol, undefined, 0, out);
      },
    };
  }
  /** Each fighter's move has a line of its own, so that a move that is broken off falls silent. */
  protected lines: (GainNode | undefined)[] = [];
  protected quiet(i: number, soft = 0.018) {
    const g = this.lines[i];
    if (g) {
      const t = this.ctx!.currentTime;
      g.gain.setTargetAtTime(0, t, soft);
      this.lines[i] = undefined;
      this.onCry?.(i as 0 | 1, null);
    }
  }
  protected swing(i: 0 | 1, w: World, move: string) {
    const f = w.f[i],
      m = moveOf(f),
      { swings, loud } = voiceOf(whoIs(f)),
      grand = move === 'epic',
      play = swings[move];
    if (!m || (!play && !grand)) return;
    this.quiet(i);
    const g = this.ctx!.createGain();
    g.gain.value = loud;
    g.connect(this.seat(f.x));
    this.lines[i] = g;
    const lead = (m.startup + (m.cost ? hush(m) : 0)) / 60; // a super strike sounds through the pause before it
    if (grand) epicSound(this.desk(g, whoIs(f)), CHARS[f.char].element, lead, ...(m.multi ?? [1, 1]));
    else play(this.desk(g, whoIs(f)), lead);
  }
  protected boom(key: string, x: number) {
    BOOMS[key]?.(this.desk(this.seat(x)));
  }
  /** What the floor or the air answers to this very beast. */
  protected body(c: Who, what: string, x: number) {
    const play = voiceOf(c).sounds[what];
    play?.(this.desk(this.seat(x), c));
    return !!play;
  }
  /** The stomp lands at a known tick, without an event of its own. */
  protected stomped = [false, false];
  protected floor(w: World) {
    for (const i of [0, 1] as const) {
      const f = w.f[i],
        { stomp } = voiceOf(whoIs(f)),
        on = !!stomp && f.state === 'attack' && f.move === 'rise' && f.t >= CHARS[f.char].moves.rise.startup;
      if (on && !this.stomped[i]) {
        this.body(whoIs(f), 'rise', stomp === 'mark' ? f.mark : f.x + f.facing * 900);
        this.dip(0.4, 0.16);
      }
      this.stomped[i] = on;
    }
  }

  /** Fur and bracers muffle a blow, plates ring; and pain is not one cry, it depends on how much of it there was. */
  protected held(c: Who, heavy: boolean) {
    voiceOf(c).guarded(this.desk(this.out, c), heavy ? 1 : 0.7);
  }
  protected hurt(c: Who, damage: number) {
    voiceOf(c).pain(this.desk(this.out, c), Math.min(1, damage / 120));
  }
}
