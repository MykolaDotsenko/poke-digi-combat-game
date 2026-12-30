import { tame } from '../sim/giant';
import { BOSSES, type CharId } from '../sim/types';
import { Throat, type Clock } from './throat';
import { talk } from './talk';
import { tongue, type TongueId } from './tongues';
import { CHARS, CUBS } from '../sim/chars';
import type { Phrase } from '../utter';
import type { GameEvent, World } from '../sim/types';
import { moveOf } from '../sim/fighter';
import { impact } from './foley';
import { voiceOf, whoIs, type Who } from './voice';
import { hz } from './mixer';
import type { Locale } from '../lands';
import { weight } from '../weight';
import { TONES, type Sign } from './places';
import { WAY } from './way';
import { TOLL } from './toll';
import type { Toll } from '../sim/doom';

/** Whose mouth an event opens: the one who does it, or the one who has to bear it. */
function mouthOf(e: GameEvent, w: World): 0 | 1 {
  if (e.type === 'ko') return w.winner === 0 ? 1 : 0;
  if ('on' in e) return e.on;
  if (!('by' in e)) return 'side' in e || e.type === 'boss' ? 1 : 0;
  return e.type === 'hit' || e.type === 'block' ? ((1 - e.by) as 0 | 1) : e.by;
}

/** What each event of a fight sounds like. */
export class Sound extends Throat {
  events(w: World) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    for (const e of w.events) {
      this.out = 'x' in e ? this.seat(e.x) : 'by' in e ? this.seat(w.f[e.by].x) : this.sfx;
      this.by = mouthOf(e, w);
      this.cue(e, w);
      const [x, k] = weight(w, e);
      if (k) this.ground(x, k);
      else if (e.type === 'dash') this.ground(w.f[e.by].x, 0.35);
    }
    this.out = this.sfx;
    this.floor(w);
    const gone = w.phase === 'fight' && w.boss?.kind === 'wyrm' && w.boss.mute > 0;
    if (gone !== this.gone && w.phase === 'fight') this.score?.swallow(gone);
    this.gone = gone;
  }
  /** the music is in somebody's belly */ private gone = false;
  /** Where we are, and where the ear already is. */
  private place: Locale = 'temple';
  private heard?: Locale;
  private due: number[] = [];
  private last: Partial<Record<Sign | 'step' | 'struck', { t: number; k: number }>> = {};
  settle(p: Locale) {
    this.place = p;
  }
  /** One of the great gestures, for a film. */
  toll(id: Toll) {
    if (this.sfxOn && this.ctx?.state === 'running') TOLL[id](this.desk(this.sfx));
  }
  /** One of a kind at a time: a weaker one right behind a stronger one is lost in it. */
  private free(what: Sign | 'step' | 'struck', k: number, gap: number) {
    const t = this.ctx!.currentTime,
      was = this.last[what];
    if (was && t - was.t < (k > was.k ? gap * 0.3 : gap)) return false;
    this.last[what] = { t, k };
    return true;
  }
  /** The ground answers to feet and to falls, each arena in its own way. */
  private ground(x: number, k: number) {
    const tone = TONES[this.place];
    if (k < 0.5) {
      if (this.free('step', k, 0.09)) tone.step(this.desk(this.seat(x)), k * 2.4);
    } else if (this.free('struck', k, 0.4)) tone.struck(this.desk(this.seat(x)), k);
  }
  private spot(x: number) {
    return this.spots[Math.max(0, Math.min(4, Math.round(2 + (x - this.ear) / 2200)))];
  }
  /** The picture has shown something that one also hears: `x` = where, `k` = how much. */
  sign(what: Sign, x: number, k: number) {
    if (!this.sfxOn || this.ctx?.state !== 'running' || !this.free(what, k, 0.6)) return;
    TONES[this.place].signs?.[what]?.(this.desk(this.spot(x)), k);
  }
  /** Changes the air on arrival, and lets the small life of the arena happen now and then. */
  protected schedule() {
    super.schedule();
    if (this.ctx?.state !== 'running') return;
    if (!this.sfxOn) {
      if (this.heard) this.breeze!.still();
      this.heard = undefined;
      return;
    }
    const { bed, life } = TONES[this.place],
      t = this.ctx.currentTime;
    if (this.heard !== this.place) {
      this.heard = this.place;
      this.breeze!.change(bed);
      this.due = life.map(([every]) => t + 0.8 + Math.random() * every);
    }
    life.forEach(([every, play], i) => {
      if (t < this.due[i]) return;
      // never the same pause twice, but never two at once either
      this.due[i] = t + every * (0.45 + Math.random() * 1.1);
      play(this.desk(this.spot(this.ear + (Math.random() - 0.5) * 9000)));
    });
  }
  /** Something of the adventure is heard: `x` = where it is, `n` = which one of a row. */
  way(what: string, x = this.ear, n = 0) {
    if (this.sfxOn && this.ctx?.state === 'running') WAY[what]?.(this.desk(this.seat(x)), n);
  }
  /** Whether the last victory was good news for those who listen. */
  private proud = true;
  /** The herald calls a name. */
  hail(what: 'versus' | 'winner' | 'grown', name: string, more: { foe?: string; good?: boolean; clean?: boolean } = {}) {
    const h = this.herald;
    if (!h || !this.sfxOn || this.ctx?.state !== 'running') return;
    if (what === 'versus') h.versus(name, more.foe ?? '');
    else if (what === 'grown') h.grown(name, !!more.good);
    else h.winner(name, (this.proud = !!more.good), !!more.clean);
    this.dip(0.45, what === 'versus' ? 1.7 : 1);
  }
  /** The sky tears: a dry crack, everything that falls after it, and a gong far away. */
  rend() {
    if (this.ctx?.state !== 'running') return;
    const t = this.ctx.currentTime;
    this.dip(0.9, 2.4);
    this.hiss('highpass', 7200, 1500, t, 0.16, 1);
    this.hiss('bandpass', 2600, 240, t + 0.03, 1.1, 0.9, 0.8);
    this.hiss('lowpass', 900, 60, t + 0.12, 2.6, 1);
    [1870, 1240, 830].forEach((h, i) => this.tone('square', h, h * 0.3, t + i * 0.035, 0.26, 0.12));
    this.tone('sine', 190, 26, t, 1.9, 1);
    this.tone('sawtooth', 74, 31, t + 0.1, 2.2, 0.3);
  }
  /** Somebody knocks from under the bottom. */
  below() {
    if (this.ctx?.state === 'running') this.body(BOSSES[0], 'rap', 0);
  }
  /** Thunder of a film, `late` seconds after its light. */
  thunder(k: number, late: number) {
    if (this.ctx?.state !== 'running') return;
    const t = this.ctx.currentTime + late;
    this.dip(0.35 * k, 1.6);
    if (late < 0.2) this.hiss('highpass', 6400, 1300, t, 0.12, 0.7 * k);
    this.hiss('bandpass', 900, 120, t + 0.02, 0.9, 0.6 * k, 0.7);
    for (let i = 0; i < 4; i++) this.hiss('lowpass', 210 - i * 24, 48, t + 0.1 + i * 0.36, 1.1, k * (0.9 - i * 0.18));
    this.tone('sine', 74, 28, t, 1.6, 0.7 * k);
  }
  /** Pieces that belong together find each other: one voice for each, rising, and a bell when they meet. */
  gather(sec: number) {
    if (this.ctx?.state !== 'running') return;
    const t = this.ctx.currentTime;
    [146.8, 220, 293.7].forEach((h, i) => this.tone('triangle', h, h * 2, t + i * 0.12, sec - i * 0.12, 0.16));
    this.hiss('bandpass', 500, 5200, t, sec, 0.2, 2);
    [587.3, 880, 1174.7, 1760].forEach((h, i) => this.tone('sine', h, h * 0.998, t + sec + i * 0.03, 2.4 - i * 0.3, 0.3 - i * 0.05));
    this.tone('sine', 110, 55, t + sec, 1.4, 0.7);
  }
  /** A light that takes somebody away. */
  radiance(sec: number) {
    if (this.ctx?.state !== 'running') return;
    const t = this.ctx.currentTime;
    this.dip(0.4, sec + 1);
    [293.7, 440, 587.3, 740].forEach((h, i) => this.tone('sine', h * 0.5, h, t + i * 0.06, sec + 1.3, 0.2));
    this.hiss('highpass', 1200, 8000, t, sec, 0.26);
    this.tone('sine', 98, 36, t + sec, 1.8, 0.9);
    this.hiss('lowpass', 2400, 90, t + sec, 1.7, 0.6);
  }
  /** Whoever hurries on does not have to hear the names out. */
  hush() {
    this.herald?.hush();
  }
  ui(ok = false) {
    if (this.ctx) {
      const t = this.ctx.currentTime;
      this.tone('square', ok ? 520 : 700, ok ? 1040 : 760, t, ok ? 0.16 : 0.05, 0.16);
      if (ok) this.tone('square', 780, 1560, t + 0.07, 0.2, 0.14);
    }
  }

  /** Words follow the roar of an entrance. */
  words = false;
  /** What is being said now; whoever speaks next takes the word. */
  private word?: GainNode;
  /** Says a line in the voice of a beast, letter by letter as `p` has it, after `wait` seconds. Answers how far it has got. */
  murmur(c: CharId, stage: number, p: Phrase, wait = 0): Clock | undefined {
    const g = this.floorTo();
    if (!g || !this.ctx) return;
    const who = stage ? c : (`${c} cub` as const),
      { throat } = voiceOf(who),
      t = this.ctx.currentTime + wait;
    const base = throat.pitch * ((stage ? CHARS : CUBS)[c].throat ?? 1) * [1.7, 1, 0.9, 0.8][stage];
    talk(this.ctx, this.noise, throat, base, p, t, 0.3, g);
    return this.since(t);
  }
  /** Somebody who is nobody's beast speaks: the teller, a stone, a ruler. Several may share a line, each from his own second on. */
  recount(parts: readonly { by: TongueId; p: Phrase; at: number }[], wait = 0): Clock | undefined {
    const g = this.floorTo();
    if (!g || !this.ctx) return;
    const t = this.ctx.currentTime + wait,
      back = this.ctx.createGain();
    back.gain.value = tongue(parts[0].by).hall;
    g.connect(back).connect(this.verb);
    for (const { by, p, at } of parts) {
      const v = tongue(by);
      talk(this.ctx, this.noise, v, v.base, p, t + at, v.vol, g);
    }
    // the music lets the one who tells be heard, and comes back with the last word
    const { p, at } = parts.at(-1)!;
    this.dip(0.42, wait + at + p.dur);
    this.leans = true;
    return this.since(t);
  }
  /** the music stands back for somebody's words */ private leans = false;
  private floorTo() {
    this.mum();
    if (!this.ctx) return;
    this.word = this.ctx.createGain();
    this.word.connect(this.sfx);
    return this.word;
  }
  /** Stops talking in the middle of the word. */
  mum() {
    if (this.word) this.word.gain.setTargetAtTime(0, this.ctx!.currentTime, 0.02);
    if (this.leans) this.dip(0, 0);
    this.word = undefined;
    this.leans = false;
  }

  /** What one hears of its habits: aloud in the bestiary, under the music elsewhere. */
  habit(who: Who, what: string, x: number, k: number) {
    if (!this.sfxOn || this.ctx?.state !== 'running') return;
    const g = this.ctx.createGain();
    g.gain.value = k;
    g.connect(this.seat(x));
    voiceOf(who).sounds[what]?.(this.desk(g, who));
  }
  /** A beast says hello in the bestiary: the young one high and thin, the later stages deeper and longer. */
  greet(c: CharId, stage: number) {
    if (this.ctx) this.shout(c, [1.9, 1.1, 0.92, 0.8][stage], [0.5, 0.95, 1.1, 1.3][stage]);
  }

  protected cue(e: GameEvent, w: World) {
    const t = this.ctx!.currentTime;
    switch (e.type) {
      case 'judge':
        this.dip(0.45, 1.2);
        TOLL.bell(this.desk(this.sfx));
        break;
      case 'toll':
        this.dip(0.6, 0.5);
        TOLL[e.id](this.desk(this.seat(e.x)));
        break;
      case 'spare':
        TOLL.wind(this.desk(this.seat(w.f[1 - e.by].x)));
        break;
      case 'swing':
        this.swing(e.by, w, e.move);
        break;
      case 'hit': {
        const a = w.f[e.by],
          v = w.f[1 - e.by],
          bolt =
            e.element === 'frost' && a.state === 'attack' && !moveOf(a)?.projectile
              ? false
              : a.state !== 'attack' || a.move === 'shot' || !!moveOf(a)?.volley || !!moveOf(a)?.projectile,
          d = this.desk(this.out);
        this.quiet(1 - e.by, 0.012);
        impact(d, e, voiceOf(whoIs(a)), a.move, bolt);
        if (e.heavy || e.damage > 60) this.hurt(whoIs(v), e.damage);
        this.dip(e.heavy ? 0.45 : 0.2, e.heavy ? 0.12 : 0.05);
        break;
      }
      case 'block':
        this.held(whoIs(w.f[1 - e.by]), !!moveOf(w.f[e.by])?.heavy);
        break;
      case 'parry':
        [1320, 1980, 2970].forEach((h, i) => this.tone('triangle', h, h * 0.97, t + i * 0.012, 0.5 - i * 0.1, 0.34 - i * 0.08));
        this.hiss('highpass', 7000, 3000, t, 0.12, 0.5);
        this.tone('sine', 150, 50, t, 0.2, 0.6);
        break;
      case 'break':
        this.hiss('bandpass', 3800, 700, t, 0.34, 0.8, 1.4);
        [900, 1240, 1710].forEach((h, i) => this.tone('square', h, h * 0.4, t + i * 0.03, 0.2, 0.13));
        this.tone('sine', 130, 34, t, 0.4, 0.9);
        break;
      case 'burst':
        this.tone('sawtooth', 120, 900, t, 0.22, 0.3);
        this.hiss('bandpass', 400, 5200, t, 0.3, 0.7, 1.5);
        this.tone('sine', 160, 36, t + 0.05, 0.4, 0.9);
        break;
      case 'wall':
        this.tone('sine', 110, 28, t, 0.5, 1);
        this.hiss('lowpass', 2400, 120, t, 0.4, 0.9);
        this.hiss('bandpass', 3000, 900, t + 0.03, 0.2, 0.4, 3);
        break;
      case 'breath':
        [62, 69, 74, 81].forEach((n, k) => this.tone('triangle', hz(n), hz(n), t + k * 0.06, 0.7, 0.3));
        this.hiss('bandpass', 500, 3800, t, 0.5, 0.4, 2);
        break;
      case 'armor':
        this.tone('square', 240, 150, t, 0.16, 0.3);
        this.tone('triangle', 1300, 900, t, 0.22, 0.3);
        break;
      case 'rimed':
        this.boom('frost:rimed', e.x);
        break;
      case 'bind':
        this.boom('frost:bind', e.x);
        this.dip(0.5, 0.2);
        break;
      case 'mirror':
        this.boom('frost:mirror', e.x);
        this.dip(0.65, 0.3);
        break;
      case 'super':
        if (e.move === 'epic') this.dip(0.8, 1.5);
        else this.dip(0.6, 0.5);
        break;
      case 'string': {
        // The whole row has landed: a struck plate and three steps up, each beast from its own root.
        const who = w.f[e.by].char,
          { root } = voiceOf(who);
        this.dip(0.55, 0.22);
        [0, 7, 12].forEach((n, k) => {
          this.tone('sawtooth', hz(root + n), hz(root + n), t + k * 0.055, 0.34, 0.1);
          this.tone('triangle', hz(root + n + 12), hz(root + n + 12), t + k * 0.055, 0.5, 0.26);
        });
        this.tone('sine', 128, 30, t, 0.5, 0.8);
        this.hiss('highpass', 6400, 2600, t, 0.3, 0.34);
        break;
      }
      case 'shot': {
        const f = w.f[e.by],
          big = f.move === 'super';
        if (big) this.dip(0.45, 0.3);
        this.body(whoIs(f), big ? 'sun' : f.move === 'comet' ? 'bolt' : 'shot', f.x);
        break;
      }
      case 'steal':
      case 'heat':
      case 'vent':
      case 'tie':
      case 'snap':
      case 'ewe':
      case 'bite':
      case 'howl':
      case 'doze':
      case 'rouse':
      case 'gum':
      case 'crack':
      case 'dry':
      case 'kick':
      case 'hound':
      case 'fury':
      case 'glance':
      case 'kindle':
      case 'mark':
      case 'laid':
      case 'rung':
      case 'echo':
      case 'cloud':
      case 'thunder':
        this.body(whoIs(w.f[e.by]), e.type, e.x);
        if (e.type === 'rung' || e.type === 'thunder') this.dip(0.4, 0.16);
        break;
      case 'lull':
        // drowsiness is quiet: the nearer to sleep, the lower everything else gets
        this.body(whoIs(w.f[e.by]), 'lull', e.x);
        if (e.n > 60) this.dip(0.7, 0.3);
        break;
      case 'nod':
      case 'wake':
        // the sleeper makes no sound of its own: it is the one who sang it to sleep that is heard
        if (!this.body(whoIs(w.f[1 - e.by]), e.type, e.x))
          this.tone('sine', e.type === 'nod' ? 330 : 392, e.type === 'nod' ? 196 : 784, t, 0.3, 0.2);
        if (e.type === 'nod') this.dip(0.35, 0.9);
        break;
      case 'shotEnd':
        if (this.body(whoIs(w.f[e.by]), 'shatter', e.x)) break;
        this.hiss('bandpass', 1800, 400, t, 0.2, 0.3);
        break;
      case 'jump':
        this.body(whoIs(w.f[e.by]), 'jump', w.f[e.by].x);
        break;
      case 'land': {
        const f = w.f[e.by],
          dive = f.state === 'attack' && (f.move === 'dive' || f.move === 'crater');
        if (dive) {
          this.quiet(e.by, 0.03);
          this.dip(0.35, 0.1);
        }
        this.body(whoIs(f), dive ? f.move : 'land', f.x);
        break;
      }
      case 'dash': {
        const f = w.f[e.by];
        this.body(whoIs(f), f.state === 'backdash' ? 'backdash' : 'dash', f.x);
        break;
      }
      case 'fall':
        this.body(whoIs(w.f[e.by]), 'fall', w.f[e.by].x);
        break;
      case 'throw':
        this.body(whoIs(w.f[e.by]), 'throw', w.f[e.by].x);
        break;
      case 'roar':
        // one who is about to speak only clears its throat
        this.shout(whoIs(w.f[e.by]), this.words ? 0.4 : 1.15, this.words ? 0.6 : 0.95);
        break;
      case 'surge':
        if (w.f[e.by].form === 2 || w.grand) {
          this.body(whoIs(w.f[e.by]), 'ascend', w.f[e.by].x);
          this.dip(0.7, 1.5);
          break;
        }
        this.shout(whoIs(w.f[e.by]), 0.9, 0.8);
        for (let i = 0; i < 6; i++) this.tone('sawtooth', hz(50 + i * 5), hz(62 + i * 5), t + i * 0.045, 0.4, 0.13);
        this.hiss('bandpass', 300, 5200, t, 0.6, 0.5, 1.5);
        this.tone('sine', 60, 40, t + 0.28, 0.6, 0.8);
        break;
      case 'finale':
        this.herald?.finale();
        this.shout(whoIs(w.f[e.by]), 1, 0.9);
        this.tone('sawtooth', 70, 640, t, 0.74, 0.22);
        this.hiss('bandpass', 260, 6200, t, 0.74, 0.45, 2);
        this.tone('square', 1200, 2400, t, 0.1, 0.14);
        break;
      case 'beat': {
        const c = w.f[e.by].char,
          { on, dips } = voiceOf(c),
          dip = dips?.[e.id];
        this.body(c, on?.[e.id] ?? e.id, e.x);
        if (dip) this.dip(...dip);
        break;
      }
      // Both edges of the rift speak at once, the terraces only from where the fire will be.
      case 'omen':
      case 'erupt':
        for (const s of e.side ? [e.side] : [-1, 1]) this.boom(`${e.ground}:${e.type}`, s * 5600);
        if (e.type === 'erupt') this.dip(0.4, 0.25);
        break;
      case 'scald':
        if (e.blocked) this.held(whoIs(w.f[e.on]), true);
        else {
          this.quiet(e.on);
          this.boom(`${e.ground}:scald`, e.x);
          this.hurt(whoIs(w.f[e.on]), e.damage * 1.6);
        }
        break;
      case 'boss':
        this.body(w.f[1].char, e.what, e.x);
        if (e.what === 'glut' || e.what === 'crash') this.dip(0.6, 0.4);
        break;
      case 'surgeEnd':
        this.tone('triangle', 700, 180, t, 0.35, 0.2);
        break;
      case 'round':
        this.score?.build();
        this.herald?.round(w.round, w.wins > 1 && w.f.every((f) => f.rounds === w.wins - 1));
        break;
      case 'fight':
        this.score?.drop();
        this.herald?.fight();
        this.hiss('highpass', 2500, 6000, t, 0.3, 0.3);
        break;
      case 'ko':
        this.score?.close();
        if (tame(w)) break;
        this.herald?.fall(w.winner < 0);
        if (w.winner >= 0) this.shout(whoIs(w.f[1 - w.winner]), 0.9, 0.7);
        this.tone('sine', 220, 28, t, 1.1, 1);
        this.hiss('lowpass', 6500, 90, t, 1.1, 0.9);
        break;
      case 'timeup':
        this.herald?.time();
        break;
      case 'matchEnd':
        this.herald?.end(this.proud);
        break;
    }
  }
}
