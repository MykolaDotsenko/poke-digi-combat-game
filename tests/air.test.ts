import { describe, expect, it } from 'vitest';
import { PLACES } from '../src/lands';
import { TONES } from '../src/audio/places';
import type { Bed } from '../src/audio/air';
import type { Desk } from '../src/audio/foley';
import { weight } from '../src/weight';
import { createWorld } from '../src/sim/world';
import type { GameEvent } from '../src/sim/types';

/** Writes down what is played: when, how long, how loud. */
function listen(play: (d: Desk) => void) {
  const all: { at: number; dur: number; vol: number }[] = [],
    note = (at: number, dur: number, vol: number, f: (number | undefined)[]) => {
      for (const v of [at, dur, vol, ...f.filter((x) => x !== undefined)]) expect(Number.isFinite(v)).toBe(true);
      for (const v of f) if (v !== undefined) expect(v).toBeGreaterThan(0); // a ramp to nothing is an error in the browser
      expect(vol).toBeGreaterThan(0);
      expect(dur).toBeGreaterThan(0.01);
      expect(at).toBeGreaterThanOrEqual(0);
      all.push({ at, dur, vol });
    };
  play({
    tone: (_, a, b, at, dur, vol) => note(at, dur, vol, [a, b]),
    air: (_g, _k, f, at, dur, vol) => note(at, dur, vol, f),
    hiss: (_, a, b, at, dur, vol) => note(at, dur, vol, [a, b]),
    cry: () => expect.unreachable('an arena has no throat'),
    shout: () => expect.unreachable('an arena has no throat'),
  });
  return all;
}
const sum = (l: { vol: number }[]) => l.reduce((n, a) => n + a.vol, 0);

describe('the sound of the arenas', () => {
  it.each(PLACES)('%s has air, a life of its own, a floor and an answer to a blow', (p) => {
    const t = TONES[p],
      bed: number[] = [],
      b: Bed = { wind: (w) => bed.push(w.vol, w.f), hum: (h) => bed.push(h.vol, h.f) };
    t.bed(b);
    expect(bed.length).toBeGreaterThanOrEqual(6);
    for (const v of bed) expect(v).toBeGreaterThan(0);
    expect(t.life.length).toBeGreaterThanOrEqual(3);
    for (let i = 0; i < 12; i++) {
      for (const [every, play] of t.life) {
        expect(every).toBeGreaterThan(0.3);
        expect(sum(listen(play))).toBeLessThan(2);
      }
      expect(listen((d) => t.step(d, 0.84)).length).toBeGreaterThan(0);
      for (const play of Object.values(t.signs ?? {})) expect(listen((d) => play(d, 0.7)).length).toBeGreaterThan(0);
    }
  });
  it.each(PLACES)('%s answers the end of a finale louder than a heavy blow, and is quiet again within three seconds', (p) => {
    const light = listen((d) => TONES[p].struck(d, 0.6)),
      heavy = listen((d) => TONES[p].struck(d, 1.6));
    expect(sum(heavy)).toBeGreaterThan(sum(light) * 1.5);
    for (const { at, dur } of heavy) expect(at + dur).toBeLessThan(3);
  });
  it('no two arenas answer alike', () => {
    const said = PLACES.map((p) => TONES[p].struck.toString() + TONES[p].bed.toString());
    expect(new Set(said).size).toBe(PLACES.length);
  });
  it('the picture and the sound weigh a blow the same: a step, a fall, the end of a finale', () => {
    const w = createWorld('zivra', 'kordrak'),
      k = (e: unknown) => weight(w, e as GameEvent)[1];
    expect(k({ type: 'land', by: 0 })).toBeLessThan(0.5);
    expect(k({ type: 'fall', by: 1 })).toBeGreaterThan(0.5);
    expect(k({ type: 'hit', heavy: false, x: 0 })).toBe(0);
    expect(k({ type: 'beat', id: 'crash', x: 0 })).toBeGreaterThan(k({ type: 'fall', by: 1 }));
    expect(weight(w, { type: 'fall', by: 1 } as GameEvent)[0]).toBe(w.f[1].x);
  });
});
