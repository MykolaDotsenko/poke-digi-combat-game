import { TUNES, _, type OwnTune, type Tune, type TuneId } from './tunes';
import { LOUD } from './band';
import { Skald } from './skald';

/** An original score for the arenas: warehouse techno, war drums and a wordless choir, played live from `kit.ts`. */
/** `n` steps of the scale above a root. */
export function climb(root: number, n: number, scale: number[]) {
  let m = root;
  for (let k = 0; k < n; k++)
    do m++;
    while (!scale.includes(((m % 12) + 12) % 12));
  return m;
}

type Hits = readonly number[];
const BEATS: Record<Tune['beat'], { kick: Hits; snare: Hits; ghost: Hits; drum: Hits; metal: Hits }> = {
  four: { kick: [0, 4, 8, 12], snare: [4, 12], ghost: [], drum: [0, 3, 6, 10, 11, 14], metal: [] },
  break: { kick: [0, 2, 10], snare: [4, 12], ghost: [7, 9, 15], drum: [0, 6, 8, 14], metal: [3, 11] },
  forge: { kick: [0, 3, 8, 11], snare: [4, 12], ghost: [], drum: [0, 6, 14, 15], metal: [2, 6, 10, 13] },
  split: { kick: [0, 3, 10], snare: [4, 12], ghost: [7, 14], drum: [0, 5, 11], metal: [6] },
  war: { kick: [0, 2, 4, 8, 10, 12], snare: [4, 12], ghost: [15], drum: [0, 3, 6, 8, 11, 14], metal: [] },
};
/** Thirty-two bars: groove, theme, break with a build, drop. */
export const PARTS = ['groove', 'theme', 'break', 'drop'] as const;
const BUILD = 20,
  DROP = 24;

/** The music itself: which instrument plays what, step by step. */
export class Score extends Skald {
  protected step = 0;
  /** nothing plays until somebody asks again */
  private still = false;
  /** A film leads the music by the hand: from which bar it goes on, or silence. */
  cue(bar: number | null) {
    this.hush();
    this.still = bar === null;
    if (bar === null) return this.open(340, 0.12, 0);
    this.step = bar * (this.song?.bar ?? 16);
    this.at = this.c.currentTime + 0.04;
    this.open(18000, 0.02);
  }
  play(tune: TuneId, calm: boolean) {
    if (this.still) {
      this.still = false;
      this.at = this.c.currentTime + 0.04;
      this.open(18000, 0.05);
    }
    if (tune !== this.tune || calm !== this.calm) {
      this.hush();
      this.tune = tune;
      this.step = calm ? 0 : this.mark('build');
      this.at = Math.max(this.at, this.c.currentTime + 0.04);
    }
    this.calm = calm;
    this.beatEcho();
    if (calm) this.open(18000, 0.1);
  }
  /** The step a fight builds from, and the one where everything breaks loose. */
  private mark(what: 'build' | 'drop') {
    const { song } = this;
    if (song) return this.turn(song)[what] * song.bar;
    return (what === 'build' ? BUILD : DROP) * 16;
  }
  /** Somebody only wants to listen: the song from its first bar, with everybody in it. */
  recite(tune: TuneId) {
    this.play(tune, false);
    this.hush();
    this.step = 0;
    this.at = this.c.currentTime + 0.05;
    this.open(18000, 0.02);
  }
  /** The round is called: the music holds back and starts to build. */
  build() {
    if (this.calm) return;
    this.hush();
    this.step = this.mark('build');
    this.at = this.c.currentTime + 0.03;
    this.open(2400, 0.05);
  }
  /** The fight begins: everything at once. */
  drop() {
    if (this.calm) return;
    this.hush();
    this.step = this.mark('drop');
    this.at = this.c.currentTime + 0.02;
    this.open(18000, 0.01);
  }
  /** Somebody fell: the hall doors close on the music. */
  close() {
    this.hush();
    if (!this.calm) this.open(340, 0.09, LOUD * 0.45);
  }

  /** Somebody has swallowed the song, or had to give it back: only a murmur is left behind a shut mouth. */
  swallow(on: boolean) {
    if (this.calm || this.still) return;
    if (on) this.open(170, 0.35, LOUD * 0.22);
    else this.open(18000, 0.12);
  }

  // ---- the score ----
  schedule() {
    if (this.still) return;
    const c = this.c;
    if (this.at < c.currentTime - 0.3) this.at = c.currentTime + 0.05;
    while (this.at < c.currentTime + 0.2) {
      const s = this.step++;
      const { song } = this;
      if (song) this.tell(song, s, this.at);
      else if (this.calm) this.hearth(s, this.at);
      else this.arena(s, this.at);
      this.at += this.beat;
    }
  }
  protected arena(s: number, t: number) {
    const u = TUNES[this.tune as OwnTune],
      d = this.beat,
      i = s % 16,
      bar = Math.floor(s / 16),
      b = bar % 8,
      part = PARTS[Math.floor(bar / 8) % 4],
      B = BEATS[u.beat],
      hot = this.intense,
      drop = part === 'drop',
      brk = part === 'break',
      build = brk && b >= 4,
      full = drop || hot;
    const root = u.root[b],
      chord = u.chord[b],
      fill = b === 7 && i >= 12;
    // Drums.
    const kick = brk
      ? build
        ? b < 6
          ? i % 4 === 0
          : b === 6
            ? i % 2 === 0
            : false
        : i === 0
      : fill && !drop
        ? false
        : drop || u.beat === 'four'
          ? i % 4 === 0 || (full && B.kick.includes(i))
          : B.kick.includes(i);
    if (kick) this.kick(t, build ? 0.8 : 1);
    if (!brk) {
      if (B.snare.includes(i)) {
        this.hit('clap', t, 1);
        if (full) this.hit('snare', t, 0.55);
      }
      if (B.ghost.includes(i)) this.hit('snare', t, 0.24, 1.12);
      if (i % 4 === 2) this.hit('open', t, 0.5);
      else this.hit('hat', t, i % 2 ? 0.22 : 0.36, 1 + (i % 3) * 0.03);
      if (full && i % 4 === 3) this.hit('hat', t + d / 2, 0.15, 1.2); // a shiver between the steps
    } else if (build) {
      const roll = b < 6 ? i % 4 === 0 : b === 6 ? i % 2 === 0 : true;
      if (roll) this.hit('snare', t, 0.2 + (((b - 4) * 16 + i) / 64) * 0.55, 0.94 + (((b - 4) * 16 + i) / 64) * 0.3);
      if (b === 4 && !i) this.riser(t, d * 64);
    }
    if ((b % 2 === 1 || brk || full) && B.drum.includes(i)) this.hit('taiko', t, brk ? 0.85 : 0.55, i > 9 ? 1.26 : i === 6 ? 1.12 : 1);
    if (B.metal.includes(i) && !brk) this.hit(u.metal, t, 0.3, i > 8 ? 1.12 : 1);
    if (fill) this.hit('tom', t, 0.7, [1.5, 1.33, 1.12, 0.9][i - 12]);
    if (!i && !b) {
      this.hit('crash', t, drop ? 0.7 : 0.42);
      if (drop || u.metal === 'gong') this.hit('gong', t, drop ? 0.6 : 0.35);
    }
    // Voices: a shout answers the drums, never on the same place twice in a row.
    if (full && !brk) {
      if (b % 4 === 3 && (i === 8 || i === 11 || i === 14)) this.hit(i === 14 ? 'hoh' : 'hah', t, 0.55, i === 11 ? 1.06 : 1);
      else if (b % 4 === 1 && i === 10) this.hit('hoh', t, 0.5);
    } else if (part === 'groove' && b === 7 && i === 8) this.hit('hah', t, 0.5);
    // The bass line, its filter opening as the part goes on.
    const line = u.riff[b % 2][i],
      cut = brk ? 260 + b * 130 : part === 'groove' ? 520 + (b * 16 + i) * 8 : full ? 1700 : 1250;
    if (line !== _ && !(b === 7 && i > 11 && build)) {
      this.bass(climb(root, line, u.scale), t, d * (u.riff[b % 2][(i + 1) % 16] === _ ? 1.7 : 0.92), cut, brk ? 0.42 : 0.62);
      if (u.guitar && !brk && line < 5)
        this.chug(climb(root < 33 ? root + 12 : root, line, u.scale), t, d * (i % 8 === 0 ? 2.4 : 0.8), i % 8 === 0 ? 0.34 : 0.24);
    }
    // The theme, a wide chord behind it, a stab in front.
    const h = u.hook[b][i],
      hook = part === 'theme' || drop || hot;
    if (h) {
      let k = 1;
      while (i + k < 16 && !u.hook[b][i + k] && k < 6) k++;
      if (hook && !brk) {
        this.voice(u.lead, h, t, d * Math.min(4, k) * 0.95, 0.3);
        if (full && u.lead !== 'bell') this.voice('bell', h + 12, t, d * 1.4, 0.09);
      } else if (brk && !build) this.voice('bell', h, t, d * 3, 0.2);
    }
    const stab = ([0, 3, 6].includes(i) && b % 2 === 0) || (full && i === 11);
    if (stab && !brk && part !== 'groove') {
      for (const n of chord) this.saws(n + 12, t, d * 1.5, 0.1, 3800);
      if (!i && full) this.hit('orch', t, 0.8, 2 ** (((root % 12) + 36 - 38) / 12));
    }
    if ((part === 'groove' && b >= 4) || full) {
      const n = chord[[0, 1, 2, 1, 2, 0, 2, 1][i % 8]] + 12;
      if (i % 2 === 0 || drop) this.voice(u.beat === 'split' ? 'acid' : 'bell', n + (i % 8 > 5 ? 12 : 0), t, d * 0.9, 0.07);
    }
    if (!i && (brk || full))
      for (const n of brk ? [chord[0] - 12, chord[1], chord[2]] : [chord[0]])
        this.hit('choir', t, brk ? 0.8 : 0.7, 2 ** ((n - 57) / 12), this.pump, d * 15);
  }
  /** Behind the menus: the same place at night, a slow heart, the choir and the theme on bells. */
  protected hearth(s: number, t: number) {
    const u = TUNES[this.tune as OwnTune],
      d = this.beat,
      i = s % 16,
      bar = Math.floor(s / 16),
      b = bar % 8,
      late = Math.floor(bar / 8) % 2 === 1,
      chord = u.chord[b],
      line = u.riff[b % 2][i];
    if (i === 0 || (i === 10 && b % 2)) this.kick(t, 0.6);
    if (i === 8) this.hit('clap', t, 0.3, 0.8);
    if (i % 4 === 2) this.hit('hat', t, 0.12);
    if ([3, 6, 11, 14].includes(i) && b % 2) this.hit('taiko', t, 0.42, i > 8 ? 1.2 : 1);
    if (!i && !b) this.hit('gong', t, 0.4);
    if (line !== _ && i % 2 === 0) this.bass(climb(u.root[b], line, u.scale), t, d * 1.6, 240 + (late ? 160 : 0), 0.36);
    if (!i) for (const n of [chord[0] - 12, chord[1], chord[2]]) this.hit('choir', t, 0.3, 2 ** ((n - 57) / 12), this.pump, d * 15);
    if (i % 2 === 0) this.voice('bell', chord[[0, 1, 2, 1, 2, 0, 1, 2][i / 2]] + 12, t, d * 2, 0.08);
    const h = u.hook[b][i];
    if (h && late) this.voice(u.lead === 'reed' ? 'reed' : 'bell', h, t, d * 3, 0.2);
  }
}
