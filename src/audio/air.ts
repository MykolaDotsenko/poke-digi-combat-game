/**
 * The air of an arena: what one hears there when nobody fights. Long loops of soft noise and a few steady tones, each
 * swaying in its own slow time, so that no ear finds the place where they repeat.
 */

/** Seconds of the loop everything is cut from. */
const LOOP = 11;

/** Soft noise for both ears: every octave as strong as the next, and a seam that cannot be heard. */
function soft(c: BaseAudioContext): AudioBuffer {
  const n = Math.floor(c.sampleRate * LOOP),
    seam = Math.floor(c.sampleRate * 0.6),
    b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch),
      all = new Float32Array(n + seam);
    let p0 = 0,
      p1 = 0,
      p2 = 0,
      sum = 0;
    for (let i = 0; i < all.length; i++) {
      const v = Math.random() * 2 - 1;
      p0 = 0.99765 * p0 + v * 0.099046;
      p1 = 0.963 * p1 + v * 0.2965164;
      p2 = 0.57 * p2 + v * 1.0526913;
      all[i] = p0 + p1 + p2 + v * 0.1848;
    }
    for (let i = 0; i < n; i++) {
      // what would come after the end is blended into the beginning
      const u = i < seam ? i / seam : 1;
      d[i] = u < 1 ? all[i] * Math.sqrt(u) + all[n + i] * Math.sqrt(1 - u) : all[i];
      sum += d[i] * d[i];
    }
    const k = 0.25 / Math.sqrt(sum / n || 1);
    for (let i = 0; i < n; i++) d[i] *= k;
  }
  return b;
}

/** One band of noise. `sway` = how far its pitch wanders, in octaves; `gust` = how much its loudness does, 0..1; `slow` = seconds of one wave. */
export interface Breeze {
  kind?: BiquadFilterType;
  f: number;
  q?: number;
  vol: number;
  sway?: number;
  gust?: number;
  slow?: number;
  /** -1 left … 1 right */
  pan?: number;
}
/** One steady tone; `beat` = how many hertz its twin is off. */
export interface Hum {
  type?: OscillatorType;
  f: number;
  vol: number;
  beat?: number;
  slow?: number;
  pan?: number;
}
export interface Bed {
  wind(b: Breeze): void;
  hum(h: Hum): void;
}

export class Air {
  private noise?: AudioBuffer;
  private now?: { out: GainNode; all: AudioScheduledSourceNode[] };
  constructor(
    private c: BaseAudioContext,
    private to: AudioNode,
  ) {}
  /** Nobody listens. */
  still(sec = 0.6) {
    const was = this.now,
      t = this.c.currentTime;
    if (!was) return;
    this.now = undefined;
    was.out.gain.cancelScheduledValues(t);
    was.out.gain.setTargetAtTime(0, t, sec / 4);
    for (const s of was.all) s.stop(t + sec * 1.6);
    was.all[0].onended = () => was.out.disconnect();
  }
  /** The old air fades while the new one comes up. */
  change(lay: (b: Bed) => void, sec = 1.6) {
    const { c } = this,
      t = c.currentTime;
    this.noise ??= soft(c);
    this.still(sec);
    const out = c.createGain(),
      all: AudioScheduledSourceNode[] = [];
    out.gain.setValueAtTime(0, t);
    out.gain.setTargetAtTime(1, t, sec / 3);
    out.connect(this.to);
    this.now = { out, all };
    const run = <T extends AudioScheduledSourceNode>(s: T, at?: number) => {
        if (s instanceof AudioBufferSourceNode) s.start(t, at);
        else s.start(t);
        all.push(s);
        return s;
      },
      /** A slow wave made of two that never meet again. */
      drift = (p: AudioParam, depth: number, slow: number) => {
        for (const [k, share] of [
          [1, 0.62],
          [2.37, 0.38],
        ]) {
          const o = c.createOscillator(),
            g = c.createGain();
          o.frequency.value = (k * (0.92 + Math.random() * 0.16)) / slow;
          g.gain.value = depth * share * (Math.random() < 0.5 ? -1 : 1);
          o.connect(g).connect(p);
          run(o);
        }
      },
      seat = (pan = 0) => {
        if (!pan) return out;
        const p = c.createStereoPanner();
        p.pan.value = pan;
        p.connect(out);
        return p;
      };
    lay({
      wind: ({ kind = 'bandpass', f, q = 0.7, vol, sway = 0, gust = 0, slow = 7, pan }) => {
        const s = c.createBufferSource(),
          b = c.createBiquadFilter(),
          g = c.createGain();
        s.buffer = this.noise!;
        s.loop = true;
        s.playbackRate.value = 0.84 + Math.random() * 0.3;
        b.type = kind;
        b.frequency.value = f;
        b.Q.value = q;
        g.gain.value = vol * (1 - gust * 0.5);
        if (sway) {
          // the filter is worked out once a block, not once a sample: a phone notices the difference
          for (const p of [b.detune, b.frequency, b.Q, b.gain])
            try {
              p.automationRate = 'k-rate';
            } catch {
              /* an older browser keeps its own pace */
            }
          drift(b.detune, sway * 1200, slow);
        }
        if (gust) drift(g.gain, vol * gust * 0.5, slow * 0.77);
        s.connect(b).connect(g).connect(seat(pan));
        run(s, Math.random() * LOOP);
      },
      hum: ({ type = 'sine', f, vol, beat = 0, slow = 9, pan }) => {
        const g = c.createGain();
        g.gain.value = vol * 0.7;
        drift(g.gain, vol * 0.3, slow);
        g.connect(seat(pan));
        for (const q of beat ? [f, f + beat] : [f]) {
          const o = c.createOscillator();
          o.type = type;
          o.frequency.value = q;
          o.connect(g);
          run(o);
        }
      },
    });
  }
}
