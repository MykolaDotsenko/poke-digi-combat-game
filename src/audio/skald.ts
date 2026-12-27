import { Band } from './band';
import { HEIGHTS, type Chest, type Timbre } from './folk';
import { saga, third, type Dance, type Lead, type Note, type Saga, type Strings, type Verse } from './sagas';

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
type Row = readonly (readonly [step: number, vol: number])[];
/** What the hands and the feet do in one bar: a great drum, a skin, brass or clapping. */
const DANCES: Record<Dance, { great: Row; skin: Row; shine: Row; what: Timbre; bright: Timbre }> = {
  war: {
    great: [[0, 1], [3, 0.6], [6, 0.75], [8, 0.9], [11, 0.55], [14, 0.7]], // prettier-ignore
    skin: [[2, 0.4], [4, 0.8], [7, 0.35], [10, 0.45], [12, 0.85], [15, 0.4]], // prettier-ignore
    shine: [[4, 0.7], [12, 0.8]], // prettier-ignore
    what: 'bodhran',
    bright: 'buben',
  },
  ring: {
    great: [[0, 1], [4, 0.6], [8, 0.8]], // prettier-ignore
    skin: [[0, 0.7], [2, 0.3], [4, 0.6], [6, 0.3], [8, 0.8], [10, 0.4], [12, 0.6]], // prettier-ignore
    shine: [[4, 0.5], [10, 0.6], [12, 0.45]], // prettier-ignore
    what: 'buben',
    bright: 'stomp',
  },
  ride: {
    great: [[0, 1], [4, 0.55], [6, 0.9], [10, 0.6]], // prettier-ignore
    skin: [[0, 0.7], [2, 0.3], [4, 0.6], [6, 0.7], [8, 0.3], [10, 0.6]], // prettier-ignore
    shine: [[3, 0.35], [6, 0.7], [9, 0.35]], // prettier-ignore
    what: 'bodhran',
    bright: 'buben',
  },
  hop: {
    great: [[0, 0.9], [8, 0.75], [14, 0.45]], // prettier-ignore
    skin: [[0, 0.5], [4, 0.7], [6, 0.35], [8, 0.5], [12, 0.75], [14, 0.4]], // prettier-ignore
    shine: [[4, 0.6], [12, 0.6]], // prettier-ignore
    what: 'buben',
    bright: 'stomp',
  },
  reel: {
    great: [[0, 1], [6, 0.5], [8, 0.9], [14, 0.5]], // prettier-ignore
    skin: [[0, 0.5], [2, 0.7], [4, 0.45], [6, 0.7], [8, 0.5], [10, 0.7], [12, 0.45], [14, 0.75]], // prettier-ignore
    shine: [[4, 0.7], [12, 0.7]], // prettier-ignore
    what: 'buben',
    bright: 'stomp',
  },
  slow: {
    great: [[0, 0.7]], // prettier-ignore
    skin: [[0, 0.5], [4, 0.25], [8, 0.35]], // prettier-ignore
    shine: [[6, 0.2]], // prettier-ignore
    what: 'bodhran',
    bright: 'shaker',
  },
  jig: {
    great: [[0, 0.9], [6, 0.75]], // prettier-ignore
    skin: [[0, 0.9], [2, 0.4], [4, 0.6], [6, 0.85], [8, 0.4], [10, 0.6], [11, 0.35]], // prettier-ignore
    shine: [[2, 0.3], [4, 0.45], [8, 0.3], [10, 0.45]], // prettier-ignore
    what: 'bodhran',
    bright: 'rim',
  },
  march: {
    great: [[0, 1], [8, 0.85], [12, 0.5]], // prettier-ignore
    skin: [[0, 0.6], [3, 0.4], [4, 0.75], [7, 0.4], [8, 0.6], [11, 0.4], [12, 0.8], [14, 0.4], [15, 0.4]], // prettier-ignore
    shine: [[3, 0.4], [4, 0.6], [11, 0.4], [12, 0.6], [15, 0.4]], // prettier-ignore
    what: 'bodhran',
    bright: 'rim',
  },
};
/** What brings every leader to the same loudness; measured, not guessed. */
const EVEN: Record<Lead, number> = {
  gusli: 2.5,
  harp: 2,
  cymbals: 2.8,
  fiddle: 1.3,
  lira: 1.15,
  sopilka: 1.4,
  whistle: 1.4,
  pipes: 1.9,
  horn: 0.72,
  girls: 1.65,
  women: 1.8,
};
/** The way fingers wander over a broken chord. */
const WANDER = [0, 2, 1, 3, 2, 4, 3, 1];
const EDGES = 8;

/** Plays the long songs: bows, pipes and horns live, strings and throats out of the chest of `folk.ts`. */
export class Skald extends Band {
  chest: Chest = {};
  private stands?: Record<'near' | 'far', GainNode>;
  private index = new WeakMap<Verse, Map<number, Note>>();

  /** Where the musicians stand: some by the fire, some behind it, all of them in one hollow. */
  private stage(where: 'near' | 'far') {
    if (this.stands) return this.stands[where];
    const { c } = this,
      hollow = c.createConvolver(),
      wet = c.createGain(),
      near = c.createGain(),
      far = c.createGain(),
      n = Math.floor(c.sampleRate * 2.2),
      b = c.createBuffer(2, n, c.sampleRate);
    for (const ch of [0, 1]) {
      const d = b.getChannelData(ch);
      let low = 0,
        sum = 0;
      for (let i = 0; i < n; i++) {
        const u = i / n;
        low += (Math.random() * 2 - 1 - low) * (0.62 - 0.5 * u);
        d[i] = i < 700 ? 0 : low * Math.exp(-u * 5.4);
        sum += d[i] * d[i];
      }
      for (let i = 0; i < n; i++) d[i] /= Math.sqrt(sum);
    }
    hollow.normalize = false;
    hollow.buffer = b;
    wet.gain.value = 0.34;
    near.gain.value = far.gain.value = 1.15;
    const thin = c.createBiquadFilter();
    thin.type = 'highpass';
    thin.frequency.value = 210;
    const some = c.createGain();
    some.gain.value = 0.55;
    near.connect(this.door);
    far.connect(this.door);
    near.connect(some).connect(thin);
    far.connect(thin);
    thin.connect(hollow).connect(wet).connect(this.door);
    this.stands = { near, far };
    return this.stands[where];
  }
  private sample(n: Timbre, t: number, vol: number, rate = 1, dur = 0, out: AudioNode = this.stage('near')) {
    const b = this.chest[n];
    if (!b) return;
    const s = this.c.createBufferSource(),
      g = this.c.createGain();
    s.buffer = b;
    s.playbackRate.value = rate;
    g.gain.setValueAtTime(vol, t);
    if (dur) {
      g.gain.setValueAtTime(vol, t + dur);
      g.gain.setTargetAtTime(0, t + dur, 0.07);
    }
    s.connect(g).connect(out);
    s.start(t);
    if (dur) s.stop(t + dur + 0.5);
  }
  /** A string of the nearest of three heights. */
  private pluck(kind: Strings, n: number, t: number, vol: number) {
    const h = HEIGHTS.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a));
    this.sample(`${kind}${h}`, t, vol, 2 ** ((n - h) / 12));
  }
  /** Something that sounds as long as there is breath or bow: `f0` = where the note comes from. */
  private long(type: OscillatorType, n: number, t: number, dur: number, out: AudioNode, from: number, shake: number, after = 0.16) {
    const o = this.c.createOscillator(),
      f = hz(n);
    o.type = type;
    o.frequency.setValueAtTime(f * from, t);
    o.frequency.exponentialRampToValueAtTime(f, t + Math.min(0.07, dur * 0.4));
    if (shake && dur > after) {
      const v = this.c.createOscillator(),
        d = this.c.createGain();
      v.frequency.value = 5.3 + Math.random() * 0.5;
      d.gain.setValueAtTime(0, t + after * 0.6);
      d.gain.linearRampToValueAtTime(f * shake, t + Math.min(dur, after * 2.4));
      v.connect(d).connect(o.frequency);
      v.start(t);
      v.stop(t + dur);
    }
    o.connect(out);
    o.start(t);
    o.stop(t + dur);
  }
  private breath(t: number, dur: number, vol: number, up: number, hold: number, off: number, out: AudioNode) {
    const g = this.c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(up, dur * 0.5));
    g.gain.linearRampToValueAtTime(vol * hold, t + Math.max(up, dur - off));
    g.gain.linearRampToValueAtTime(0, t + dur);
    g.connect(out);
    return g;
  }
  /** One note of a melody. */
  private sing(who: Lead, n: number, t: number, dur: number, vol: number, folk: Saga['folk'], first = true) {
    const near = this.stage('near'),
      far = this.stage('far');
    vol *= EVEN[who];
    switch (who) {
      case 'gusli':
      case 'harp':
        this.pluck(who, n, t, vol * 1.15);
        if (dur > 0.3) this.pluck(who, n - 12, t + 0.012, vol * 0.5);
        break;
      case 'cymbals':
        // the hammers never rest on a long note
        for (let k = 0; k * 0.085 < Math.min(dur, 0.7); k++) this.pluck(who, n, t + k * 0.085, vol * (k ? 0.42 : 0.9));
        break;
      case 'girls':
        this.sample('girls', t, vol * 1.2, 2 ** ((n - 69) / 12), Math.min(1.3, dur * 0.94), far);
        break;
      case 'women':
        this.sample('women', t, vol * 1.15, 2 ** ((n - 62) / 12), Math.min(1.7, dur * 0.96), far);
        break;
      case 'fiddle': {
        // rosin, a wooden box with three resonances, and a finger that slides in from below
        const d = dur * 0.98,
          g = this.breath(t, d, vol * 0.62, 0.03, 0.85, 0.05, near),
          low = this.filt('lowpass', 0.8, g);
        low.frequency.setValueAtTime(2600, t);
        low.frequency.linearRampToValueAtTime(5200, t + Math.min(0.1, d));
        const box = [
          [300, 1.6, 3],
          [520, 1.8, 4],
          [2900, 1.2, 7],
        ].reduce<AudioNode>((out, [f, q, k]) => {
          const b = this.filt('peaking', q, out);
          b.frequency.value = f;
          b.gain.value = k;
          return b;
        }, low);
        this.long('sawtooth', n, t, d, box, first ? 0.965 : 1, 0.0065);
        if (dur > 0.24 && folk === 'slavic') {
          // the string below is touched as well
          const s = this.breath(t, d, vol * 0.13, 0.05, 0.8, 0.05, low);
          this.long('sawtooth', n - 7, t, d, s, 1, 0.003);
        }
        const r = this.breath(t, Math.min(0.09, d), vol * 0.16, 0.01, 0.4, 0.05, near),
          q = this.filt('bandpass', 1.2, r);
        q.frequency.value = 3800;
        this.wind(t, Math.min(0.09, d), q);
        break;
      }
      case 'lira': {
        // a wheel that turns: the note buzzes harder where the hand pushes it
        const g = this.breath(t, dur, vol * 0.44, 0.012, 0.8, 0.02, near),
          low = this.filt('lowpass', 1, g),
          nose = this.filt('peaking', 2.4, low);
        low.frequency.value = 4300;
        nose.frequency.value = 1350;
        nose.gain.value = 10;
        this.long('sawtooth', n, t, dur, nose, 1, 0.003);
        this.long('square', n - 12, t, dur, nose, 1, 0);
        const b = this.breath(t, Math.min(0.12, dur), vol * 0.3, 0.004, 0.2, 0.08, near),
          p = this.filt('bandpass', 3, b);
        p.frequency.value = 2300;
        this.long('sawtooth', n - 24, t, Math.min(0.12, dur), p, 1, 0);
        break;
      }
      case 'sopilka':
      case 'whistle': {
        const up = who === 'whistle' ? n + 12 : n + (n < 74 ? 12 : 0),
          g = this.breath(t, dur * 0.97, vol * 0.62, 0.025, 0.9, 0.05, near);
        // a grace before a long note: from above in the west, from below in the mountains
        const cut = first && dur > 0.2 ? 0.045 : 0;
        if (cut) {
          const k = this.breath(t - cut * 0.5, cut, vol * 0.5, 0.006, 0.9, 0.012, near);
          this.long('triangle', up + (who === 'whistle' ? 3 : -2), Math.max(this.c.currentTime, t - cut * 0.5), cut, k, 1, 0);
        }
        this.long('sine', up, t, dur * 0.97, g, who === 'whistle' ? 0.985 : 0.97, 0.007, 0.26);
        const h = this.breath(t, dur * 0.97, vol * 0.13, 0.02, 0.8, 0.05, near);
        this.long('triangle', up + 12, t, dur * 0.97, h, 0.985, 0.007, 0.26);
        const a = this.breath(t, dur * 0.8, vol * 0.24, 0.012, 0.45, 0.08, near),
          q = this.filt('bandpass', 3.4, a);
        q.frequency.value = hz(up) * 1.5;
        this.wind(t, dur * 0.8, q);
        break;
      }
      case 'pipes': {
        // the bag never stops, so notes are parted only by a flick of a finger
        const g = this.breath(t, dur, vol * 0.4, 0.006, 1, 0.006, near),
          f = this.filt('lowpass', 1.4, g),
          m = this.filt('peaking', 2, f);
        f.frequency.value = 5200;
        m.frequency.value = 1750;
        m.gain.value = 9;
        const flick = dur > 0.16 ? 0.034 : 0;
        if (flick) this.long('sawtooth', n + 5, t, flick, m, 1, 0);
        this.long('sawtooth', n, t + flick, dur - flick, m, 1, dur > 0.5 ? 0.004 : 0, 0.3);
        this.long('square', n + 12, t + flick, dur - flick, this.breath(t, dur, vol * 0.05, 0.006, 1, 0.006, near), 1, 0);
        break;
      }
      case 'horn': {
        // three metres of spruce wrapped in birch bark; the note climbs into its place and opens
        const d = dur * 0.98,
          g = this.breath(t, d, vol * 0.95, 0.06, 0.9, 0.12, far),
          f = this.filt('lowpass', 1.6, g),
          low = n - 12;
        f.frequency.setValueAtTime(hz(low) * 1.6, t);
        f.frequency.linearRampToValueAtTime(hz(low) * 7, t + Math.min(0.2, d * 0.6));
        f.frequency.linearRampToValueAtTime(hz(low) * 3.4, t + d);
        this.long('sawtooth', low, t, d, f, 0.944, 0.004, 0.4);
        this.long('sawtooth', low, t, d, f, 0.95, 0.005, 0.4);
        this.long('square', low - 12, t, d, f, 0.97, 0);
        break;
      }
    }
  }
  private at_(v: Verse, step: number) {
    let m = this.index.get(v);
    if (!m) this.index.set(v, (m = new Map(v.notes.map((n) => [n.at, n]))));
    return m.get(step);
  }
  /** Which bar of the song a fight builds from, and where it breaks loose. */
  protected turn(u: Saga) {
    return { build: u.drop * EDGES - 4, drop: u.drop * EDGES };
  }
  /** One step of a long song. `calm` = somebody is only choosing. */
  protected tell(u: Saga, s: number, t: number) {
    const long = u.bar * EDGES,
      turn = Math.floor(s / long),
      { calm } = this,
      // by the fire they play only the quiet scenes, without the great drums
      scenes = calm ? u.scenes.filter((x) => x.drums < 2) : u.scenes,
      sc = scenes[turn % scenes.length],
      at = s % long,
      b = Math.floor(at / u.bar),
      i = at % u.bar,
      d = this.beat,
      v = u.verses[sc.verse],
      [r, m3, m5] = v.chords[b],
      drums = Math.min(calm ? 1 : 3, sc.drums + (this.intense ? 1 : 0)),
      base = u.root + ((r - (u.root % 12) + 12) % 12),
      low = base > u.root + 7 ? base - 12 : base,
      build = !calm && b >= 6 && (scenes[(turn + 1) % scenes.length].drums as number) > sc.drums,
      note = this.at_(v, at);
    // ---- the melody ----
    if (note) {
      const dur = note.long * d,
        was = this.at_(v, at - 1) ?? this.at_(v, at - 2),
        // several leaders share one loudness
        k = (calm ? 0.26 : 0.4) / Math.sqrt(sc.lead.length);
      for (const w of sc.lead) this.sing(w, note.n, t, dur, k, u.folk, !was);
      if (sc.under) {
        // village voices part in the middle of the line and come home together
        const home = at + note.long >= long - u.bar || (b % 4 === 3 && i >= u.bar / 2);
        this.sing(
          sc.under,
          home ? note.n - 12 * (u.folk === 'slavic' ? 0 : 1) : third(note.n, u.scale, u.root),
          t,
          dur,
          k * 0.8,
          u.folk,
          !was,
        );
      }
    }
    // ---- broken chords ----
    if (sc.strings && i % 2 === 0) {
      const deep = sc.strings === 'cymbals' ? 48 : 45,
        tones = [r, m3, m5].map((p) => deep + ((p - (deep % 12) + 12) % 12)).sort((a, z) => a - z),
        k = WANDER[(i / 2 + b * 2) % 8],
        n = tones[k % 3] + 12 * Math.floor(k / 3) + (sc.strings === 'cymbals' ? 12 : 0);
      this.pluck(sc.strings, n, t + (i % 4 ? 0.006 : 0), (calm ? 0.26 : 0.34) * (u.feet.includes(i) ? 1.25 : 0.85));
      if (!i) this.pluck(sc.strings, low + 12, t, calm ? 0.3 : 0.4);
    }
    // ---- what lies under everything ----
    if (!i && sc.drone && b % 2 === 0) this.hum(u, t, u.bar * 2 * d);
    if (!i && sc.men) {
      const span = u.bar * d;
      for (let k = 0; k < Math.ceil(span / 1.9); k++)
        for (const n of [low + 12, 45 + ((m5 - 45 + 120) % 12)])
          this.sample('men', t + k * 1.9, 0.17, 2 ** ((n - 45) / 12), Math.min(1.9, span - k * 1.9), this.stage('far'));
    }
    if (sc.bass && u.feet.includes(i)) {
      const n = i === u.feet.at(-1) && b % 2 ? low + 7 : low;
      this.pull(n < 33 ? n + 12 : n, t, d * (u.bar / u.feet.length) * 0.8, calm ? 0.15 : 0.2);
    }
    // ---- hands and feet ----
    if (!drums) return;
    const D = DANCES[u.dance],
      hit = (row: Row) => row.find((x) => x[0] === i)?.[1] ?? 0,
      great = hit(D.great),
      skin = hit(D.skin),
      shine = hit(D.shine),
      far = this.stage('far');
    if (drums === 1) {
      if (great && (i === 0 || (i === u.feet.at(-1) && b % 2))) this.sample('bodhran', t, great * (calm ? 0.3 : 0.42), 0.85);
      if (!calm && skin && b % 2) this.sample(D.what, t, skin * 0.2);
    } else {
      if (great) this.hit('taiko', t, great * (drums === 3 ? 0.42 : 0.3), i ? 1.06 : 0.94);
      if (!i && drums === 3) this.kick(t, 0.5);
      if (skin) this.sample(D.what, t, skin * 0.46, 1 + 0.03 * ((i * 7) % 3));
      if (shine) this.sample(D.bright, t, shine * (drums === 3 ? 0.46 : 0.28));
      if (drums === 3 && i % 2 === 0) this.sample('shaker', t, 0.1 + 0.05 * (i % 4 ? 1 : 0));
      if (u.dance === 'reel' && i % 8 === 0) this.sample('jaw', t, 0.34, 2 ** ((u.root - 38) / 12));
    }
    if (build && i % (b === 7 ? 1 : 2) === 0) this.hit('taiko', t, 0.14 + 0.4 * ((at - 6 * u.bar) / (2 * u.bar)), 1.1 + (0.2 * i) / u.bar);
    if (!at && drums === 3) {
      this.hit('gong', t, 0.34);
      this.sample('stomp', t, 0.6, 0.9, 0, far);
    }
    // a shout at the end of a line
    if (drums === 3 && b % 4 === 3 && i === u.feet.at(-1)) this.hit(b === 7 ? 'hoh' : 'hah', t, 0.4);
  }
  /** Two strings of a hurdy-gurdy, or the great pipes of a bag, that never change their note. */
  private hum(u: Saga, t: number, dur: number) {
    const west = u.folk === 'celtic';
    [u.root + (u.root < 36 ? 12 : 0), u.root + (u.root < 36 ? 19 : 7)].forEach((n, k) => {
      const g = this.breath(t, dur + 0.25, (west ? 0.05 : 0.06) * (k ? 0.7 : 1), 0.3, 1, 0.25, this.stage('far')),
        f = this.filt('lowpass', 0.9, g);
      f.frequency.setValueAtTime(west ? 1500 : 900, t);
      f.frequency.linearRampToValueAtTime(west ? 1900 : 1500, t + dur / 2);
      f.frequency.linearRampToValueAtTime(west ? 1500 : 900, t + dur);
      this.long('sawtooth', n, t, dur + 0.25, f, 1, 0);
      this.long(west ? 'square' : 'sawtooth', n + 0.05, t, dur + 0.25, f, 1, 0);
    });
  }
  /** A double bass that somebody pulls with two fingers. */
  private pull(n: number, t: number, dur: number, vol: number) {
    const g = this.env(t, dur, vol, this.pump, 0.006),
      f = this.filt('lowpass', 1.5, g);
    f.frequency.setValueAtTime(1100, t);
    f.frequency.exponentialRampToValueAtTime(240, t + dur);
    this.osc('sawtooth', hz(n), t, dur, f);
    this.osc('triangle', hz(n), t, dur, g);
  }
  /** The song that is on, if it is one of the long ones. */
  protected get song() {
    return saga(this.tune);
  }
}
