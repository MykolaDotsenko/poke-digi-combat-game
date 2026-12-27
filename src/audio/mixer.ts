import { room, textures, type Grain } from './foley';
import { Score } from './score';
import { type TuneId } from './tunes';
import { kit } from './kit';
import { chest } from './folk';
import { Air } from './air';
import { Herald } from './herald';

export const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

/** Loudness of the air: one notices it when it stops. */
const AROUND = 0.44;

/** The mixing desk of the page: loudness of effects and music, the hall, the seats left and right. */
export class Mixer {
  protected ctx?: AudioContext;
  protected sfx!: GainNode;
  protected music!: GainNode;
  /** the air of the arena: under everything, and without the hall */
  protected around!: GainNode;
  /** the small life of it, left to right */
  protected far!: GainNode;
  protected spots: StereoPannerNode[] = [];
  protected breeze?: Air;
  /** It stands outside the arena, so it has a hall of its own. */
  protected crier!: GainNode;
  protected herald?: Herald;
  protected noise!: AudioBuffer;
  protected grain!: Record<Grain, AudioBuffer>;
  protected duck!: GainNode;
  protected verb!: ConvolverNode;
  protected wet!: GainNode;
  protected seats: StereoPannerNode[] = [];
  protected out!: AudioNode;
  protected timer = 0;
  intense = false;
  protected score?: Score;
  /** Resolves when every drum and voice has been built. */
  ready: Promise<void> = Promise.resolve();
  /** What plays, and whether it is only a quiet line under the menus. */
  protected tune: TuneId = 'temple';
  protected calm = true;
  /** `echo`: how much the place answers. */
  play(tune: TuneId, calm: boolean, echo = 0.3) {
    if (echo !== this.echoes) {
      this.echoes = echo;
      this.hall();
    }
    this.tune = tune;
    this.calm = calm;
    this.level();
    this.score?.play(tune, calm);
  }
  /** Only to listen: a whole song from its beginning. */
  recite(tune: TuneId) {
    this.play(tune, false, 0.3);
    this.score?.recite(tune);
  }
  /** The music of a film: a tune and the bar it goes on from; null = silence. */
  film(tune: TuneId, bar: number | null, calm: boolean) {
    this.play(tune, calm, 0.42);
    this.score?.cue(bar);
  }
  constructor(
    public sfxOn = true,
    public musicOn = true,
  ) {}

  /** Must be called from a key press or tap. */
  unlock() {
    if (this.ctx) {
      void this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const c = (this.ctx = new AudioContext()),
        lim = c.createDynamicsCompressor();
      lim.threshold.value = -16;
      lim.ratio.value = 5;
      lim.attack.value = 0.002;
      lim.release.value = 0.14;
      // Whatever still gets through is rounded off instead of cut.
      const soft = c.createWaveShaper(),
        curveS = new Float32Array(2049);
      for (let i = 0; i < 2049; i++) {
        const x = (i / 1024 - 1) * 2,
          a = Math.abs(x);
        curveS[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.38 * Math.tanh((a - 0.6) / 0.38));
      }
      soft.curve = curveS;
      const half = c.createGain();
      half.gain.value = 0.5;
      lim.connect(half).connect(soft).connect(c.destination);
      this.sfx = c.createGain();
      this.music = c.createGain();
      this.duck = c.createGain();
      this.sfx.connect(lim);
      this.around = c.createGain();
      this.around.gain.value = 0;
      this.around.connect(lim);
      this.breeze = new Air(c, this.around);
      this.music.connect(this.duck).connect(lim);
      this.grain = textures(c);
      this.verb = c.createConvolver();
      this.wet = c.createGain();
      const thin = c.createBiquadFilter();
      thin.type = 'highpass';
      thin.frequency.value = 320;
      this.sfx.connect(thin).connect(this.verb).connect(this.wet).connect(lim);
      this.verb.buffer = room(c, 0.95, 0.6);
      this.hall();
      this.seats = [-0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6].map((x) => {
        const q = c.createStereoPanner();
        q.pan.value = x;
        q.connect(this.sfx);
        return q;
      });
      this.far = c.createGain();
      this.far.connect(this.sfx);
      this.spots = [-0.85, -0.45, 0, 0.45, 0.85].map((x) => {
        const q = c.createStereoPanner();
        q.pan.value = x;
        q.connect(this.far);
        return q;
      });
      this.out = this.sfx;
      this.noise = this.grain.hiss;
      const score = (this.score = new Score(c, this.music, this.noise));
      score.play(this.tune, this.calm);
      this.crier = c.createGain();
      this.crier.connect(lim);
      this.herald = new Herald(c, this.crier, this.noise, score.kit);
      this.ready = kit(c, (p, b) => {
        score.kit[p] = b;
      }).then(() =>
        chest(c, (n, b) => {
          score.chest[n] = b;
        }),
      );
      this.apply();
      this.timer = window.setInterval(() => this.schedule(), 40);
    } catch {
      this.ctx = undefined;
    }
  }
  apply() {
    if (!this.ctx) return;
    this.sfx.gain.value = this.sfxOn ? 0.8 : 0;
    this.level();
    this.crier.gain.value = this.sfxOn ? 0.62 : 0;
    this.music.gain.value = this.musicOn ? 0.3 : 0;
  }
  /** Under the menus the arena is only a background. */
  private level() {
    if (!this.ctx) return;
    const k = this.calm ? 0.55 : 1,
      t = this.ctx.currentTime;
    this.around.gain.setTargetAtTime(this.sfxOn ? AROUND * k : 0, t, 0.25);
    this.far.gain.setTargetAtTime(k, t, 0.25);
  }
  pause(p: boolean) {
    if (this.ctx) void (p ? this.ctx.suspend() : this.ctx.resume()).catch(() => {});
  }
  stop() {
    clearInterval(this.timer);
  }

  /** Temple stone answers for long, the void for longer; over the meadow there is little to answer. */
  protected echoes = 0.3;
  protected hall() {
    if (this.ctx) this.wet.gain.setTargetAtTime(this.echoes, this.ctx.currentTime, 0.1);
  }
  /** The music steps back for a heavy blow. */
  protected dip(depth: number, hold: number) {
    const g = this.duck.gain,
      t = this.ctx!.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(1 - depth, t, 0.008);
    g.setTargetAtTime(1, t + hold, 0.16);
  }
  /** where the listener stands: in the ring its middle, on the way the hero */ ear = 0;
  protected seat(x: number) {
    return this.seats[Math.max(0, Math.min(6, Math.round(3 + (x - this.ear) / 1900)))];
  }
  protected schedule() {
    if (this.ctx?.state === 'running' && this.score) {
      this.score.intense = this.intense;
      this.score.schedule();
    }
  }
}
