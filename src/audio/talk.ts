import { CONSONANTS, VOWELS } from './chant';
import type { Phrase } from '../utter';

type Wave = readonly [times: number, type: OscillatorType, vol: number];
/** What makes one throat unlike another. Whatever is not said is as with others of its `kind`. */
export interface Timbre {
  /** human: a bare voice without a growl in it */ kind: 'growl' | 'call' | 'human';
  breath: number;
  waves?: readonly Wave[];
  /** how fast and how deep it rattles */ rough?: readonly [hertz: number, depth: number];
  /** how fast and how far it wavers */ sway?: readonly [hertz: number, cents: number];
  /** a small head rings higher than a big one; 1 = a grown man */ size?: number;
  chest?: number;
  /** how much the melody of the line rises and falls */ tune?: number;
}
const CALL: readonly Wave[] = [[1, 'sawtooth', 0.55], [1.006, 'square', 0.22], [2.003, 'sawtooth', 0.2]], // prettier-ignore
  GROWL: readonly Wave[] = [[1, 'sawtooth', 0.7], [1.011, 'sawtooth', 0.55], [0.502, 'sawtooth', 0.45]]; // prettier-ignore

/**
 * A beast that talks: the throat it roars with, held in check, behind a mouth that shapes vowels and shuts on an “m”.
 * One breath carries the whole line, so there are no more parts than one roar has.
 */
export function talk(
  c: BaseAudioContext,
  noise: AudioBuffer,
  { kind, breath, waves, rough: rattle, sway, size, chest: deep = 0.3, tune = 1 }: Timbre,
  /** hertz */ base: number,
  { sounds, dur, asks }: Phrase,
  t0: number,
  vol: number,
  to: AudioNode,
) {
  if (!sounds.length) return;
  // a deep voice has most of its strength where small speakers and the ear have little
  if (kind === 'growl') vol *= Math.max(1, Math.min(1.8, (176 / base) ** 0.7));
  const end = t0 + dur + 0.08,
    call = kind === 'call',
    head = size ?? Math.max(0.84, Math.min(1.42, (base / 105) ** 0.24)),
    [beat, depthOf] = rattle ?? (call ? [25, 0.2] : [31, 0.26]),
    wavers = sway && c.createOscillator(),
    bent = sway && c.createGain(),
    src = c.createGain(),
    rough = c.createGain(),
    lfo = c.createOscillator(),
    depth = c.createGain(),
    voice = c.createGain(),
    pitch: [number, number][] = [],
    vowels = sounds.filter((s) => s.c in VOWELS);
  // the line sinks towards its end, every stress lifts it a little, and a question ends above
  for (const s of vowels) {
    const last = s === vowels.at(-1),
      k = (1.09 - 0.2 * (s.t / dur)) * (s.loud > 0.9 ? 1.07 : 0.98);
    pitch.push([s.t, (k * (last && asks ? 1.08 : 1)) ** tune], [s.t + s.dur, (k * (last ? (asks ? 1.38 : 0.86) : 0.985)) ** tune]);
  }
  lfo.type = kind === 'growl' ? 'sawtooth' : 'triangle';
  lfo.frequency.value = beat;
  depth.gain.value = depthOf;
  if (sway) {
    wavers!.frequency.value = sway[0];
    bent!.gain.value = sway[1];
    wavers!.connect(bent!);
    wavers!.start(t0);
    wavers!.stop(end);
  }
  rough.gain.value = 0.74;
  lfo.connect(depth).connect(rough.gain);
  src.connect(rough).connect(voice);
  for (const [k, type, g] of waves ?? (call ? CALL : GROWL)) {
    const o = c.createOscillator(),
      v = c.createGain();
    o.type = type;
    v.gain.value = g;
    o.frequency.setValueAtTime(base * k * (pitch[0]?.[1] ?? 1), t0);
    for (const [t, n] of pitch) o.frequency.linearRampToValueAtTime(base * k * n, t0 + t);
    bent?.connect(o.detune);
    o.connect(v).connect(src);
    o.start(t0);
    o.stop(end);
  }
  const wind = c.createBufferSource(),
    husk = c.createGain();
  wind.buffer = noise;
  wind.loop = true;
  husk.gain.value = 0.32 * breath;
  wind.connect(husk).connect(src);

  // how loud the voice is, letter by letter
  voice.gain.setValueAtTime(0, t0);
  for (const s of sounds) {
    const at = (k: number, v: number) => voice.gain.linearRampToValueAtTime(v, t0 + s.t + s.dur * k);
    if (CONSONANTS[s.c]?.roll)
      for (const [k, v] of [[0.15, 0.6], [0.38, 0.14], [0.6, 0.62], [0.8, 0.16]] as const) at(k, v); // prettier-ignore
    else {
      at(0.3, s.loud);
      at(0.78, s.loud * (s.c in VOWELS ? 0.92 : 1));
    }
    const next = sounds[sounds.indexOf(s) + 1];
    if (!next || next.t - s.t - s.dur > 0.05) at(1.25, 0);
  }
  // the mouth: three resonances that go from letter to letter
  for (const [n, q, g] of [
    [0, 5, 1.5],
    [1, 7.5, 1.2],
    [2, 8, 0.55],
  ] as const) {
    // prettier-ignore
    const f = c.createBiquadFilter(),
      v = c.createGain(),
      hz = (s: string) => (VOWELS[s] ?? CONSONANTS[s].f)[n] * head;
    f.type = 'bandpass';
    f.Q.value = q;
    f.frequency.setValueAtTime(hz(sounds[0].c), t0);
    for (const s of sounds) {
      f.frequency.linearRampToValueAtTime(hz(s.c), t0 + s.t + s.dur * 0.38);
      if (s.c in VOWELS) f.frequency.linearRampToValueAtTime(hz(s.c), t0 + s.t + s.dur * 0.75);
    }
    v.gain.value = g * vol;
    voice.connect(f).connect(v).connect(to);
  }
  // and the chest, which hears no letters
  const low = c.createBiquadFilter(),
    chest = c.createGain();
  low.type = 'lowpass';
  low.frequency.value = Math.max(170, base * 1.6);
  chest.gain.value = deep * vol;
  voice.connect(low).connect(chest).connect(to);

  // breath between the teeth and at the lips: one stream that is shaped anew for every letter
  const teeth = c.createBiquadFilter(),
    air = c.createGain();
  teeth.type = 'bandpass';
  air.gain.setValueAtTime(0, t0);
  for (const s of sounds) {
    const { air: a, stop } = CONSONANTS[s.c] ?? {};
    if (!a) continue;
    const from = t0 + s.t + (stop ? s.dur * 0.68 : 0),
      long = stop ? 0.03 : s.dur;
    teeth.frequency.setValueAtTime(a[0], from);
    teeth.Q.setValueAtTime(a[1], from);
    air.gain.setValueAtTime(0, from);
    air.gain.linearRampToValueAtTime(a[2] * 0.42 * vol, from + long * 0.35);
    air.gain.linearRampToValueAtTime(0, from + long);
  }
  wind.connect(teeth).connect(air).connect(to);
  wind.start(t0, Math.random() * 0.5);
  wind.stop(end);
  lfo.start(t0);
  lfo.stop(end);
}
