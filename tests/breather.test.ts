import { describe, expect, it } from 'vitest';
import { voiceOf } from '../src/audio/voice';
import { mutter, spell, standing } from '../src/banter';
import { BEASTS } from '../src/cast';
import { Breather, breatherOf, type Rester } from '../src/render/breather';
import { Leisure, habitsOf, type Habit, type Whim } from '../src/render/habit';
import { JOINTS, Shape } from '../src/render/body';
import { KEYS } from '../src/render/pup/pose';
import { CAST, LIGHT, type Entry } from '../src/sim/types';
import { createWorld, step } from '../src/sim/world';

const HOW = ['behind', 'ahead', 'even'] as const,
  PAUSE = 100,
  entry: Entry = { first: 0, t: [70, 70], pause: PAUSE };
/** A match whose first round has just been lost by the left one. */
const lost = (e?: Entry) => {
  const w = createWorld('zivra', 'kordrak', { entry: e });
  while (w.phase !== 'fight') step(w, 0, 0);
  w.f[0].x = -400;
  w.f[1].x = 400;
  w.f[0].hp = 1;
  for (let i = 0; i < 900 && w.phase === 'fight'; i++) step(w, 0, i % 30 ? 0 : LIGHT);
  while ((w.phase as string) === 'ko') step(w, 0, 0);
  return w;
};

describe('between two rounds', () => {
  const every = CAST.flatMap((c) =>
    HOW.flatMap((how) => [true, false].map((young) => ({ c, how, young, said: `${c}${young ? ' cub' : ''} ${how}` }))),
  );
  it.each(every)('$said is whole', ({ c, how, young }) => {
    const h = breatherOf(c)[young ? 'cub' : 'grown'][how] as Habit | Whim;
    expect('frames' in h).toBe(young);
    const keys: readonly (readonly [number, unknown])[] = 'keys' in h ? h.keys : h.frames,
      at = keys.map((k) => k[0]);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(at[0]).toBe(0);
    expect(at.at(-1)).toBe(h.time);
    // it has to be over before the round is called, even for the second one
    expect(h.time).toBeLessThanOrEqual(PAUSE + 16);
    const noises = voiceOf(c).sounds;
    for (const [t, s] of h.sounds) {
      expect(noises[s], s).toBeTypeOf('function');
      expect(t).toBeLessThan(h.time);
    }
    for (const [t] of h.mood) expect(t).toBeLessThan(h.time);
    if ('frames' in h)
      for (let t = 0; t <= h.time; t++)
        for (const [k, v] of Object.entries(h.move?.(t) ?? {})) expect(KEYS.includes(k as never) && Number.isFinite(v)).toBe(true);
    else {
      const s = new Shape();
      for (let t = 0; t <= h.time; t++) h.move?.(t, s);
      for (let i = 0; i < JOINTS.length; i++) expect(Number.isFinite(s.q[i].w)).toBe(true);
    }
  });
  it('asks for it, and is as short as before when nobody does', () => {
    const plain = lost(),
      long = lost(entry),
      wait = (w: ReturnType<typeof lost>, press = -1) => {
        const rest: number[] = [];
        let n = 0;
        for (; w.phase === 'intro'; n++) {
          step(w, n === press ? LIGHT : 0, 0);
          for (const e of w.events) if (e.type === 'rest') rest.push(e.by);
        }
        return { n, rest };
      };
    expect(plain.breather).toBeUndefined();
    const short = wait(plain);
    expect(short.rest).toEqual([]);
    expect(long.breather).toEqual({ first: 0, t: [PAUSE, PAUSE] });
    const whole = wait(long);
    expect(whole.rest).toEqual([0, 1]);
    expect(whole.n).toBe(short.n + PAUSE * 2);
    // a press skips it, but not the hammering that is left over from the last round
    expect(wait(lost(entry), 60).n).toBeLessThan(short.n + 64);
    expect(wait(lost(entry), 5).n).toBe(whole.n);
  });
  it('gives each its own part once and hands them back to the fight', () => {
    const w = lost(entry),
      make = (i: 0 | 1): Rester & { settled: number } => ({
        idler: new Leisure<Habit>(habitsOf(w.f[i].char).grown, i),
        small: false,
        settled: 0,
        settle() {
          this.settled++;
        },
      }),
      p = [make(0), make(1)] as const,
      b = new Breather(),
      led = [new Set<string>(), new Set<string>()];
    let cuts = 0;
    for (; w.phase === 'intro'; step(w, 0, 0)) {
      if (b.direct(w, p)) cuts++;
      p.forEach((r, i) => r.idler.led && led[i].add(r.idler.now!.name));
      p.forEach((r) => r.idler.tick(1, b.on(w)));
    }
    b.direct(w, p);
    expect(cuts).toBe(1);
    expect(p.map((r) => r.settled)).toEqual([1, 1]);
    expect(led.map((s) => [...s])).toEqual([[breatherOf('zivra').grown.behind.name], [breatherOf('kordrak').grown.ahead.name]]);
    expect(p.map((r) => [r.idler.led, r.idler.hush, r.idler.now])).toEqual([
      [false, false, null],
      [false, false, null],
    ]);
  });
  it('finds a few words that fit', () => {
    expect([standing(0, 1), standing(1, 0), standing(1, 1)]).toEqual(HOW);
    for (const c of CAST)
      for (const how of HOW) {
        const { between, young } = BEASTS[c].banter;
        for (const l of [...between[how], ...young[how]]) expect(spell(l), l).toBeLessThanOrEqual(PAUSE + 14);
        const won = how === 'behind' ? [0, 1] : how === 'ahead' ? [1, 0] : [1, 1];
        expect(between[how]).toContain(mutter({ c, stage: 2 }, won as [number, number]));
        expect(young[how]).toContain(mutter({ c, stage: 0 }, won as [number, number]));
      }
  });
});
