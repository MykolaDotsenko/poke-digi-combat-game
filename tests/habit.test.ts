import { describe, expect, it } from 'vitest';
import { voiceOf } from '../src/audio/voice';
import { Leisure, habitsOf, type Habit } from '../src/render/habit';
import { span } from '../src/render/units';
import { KEYS } from '../src/render/pup/pose';
import { JOINTS, Shape } from '../src/render/body';
import { CAST } from '../src/sim/types';

const every = CAST.flatMap((c) => {
  const { grown, cub } = habitsOf(c);
  return [...grown.map((h) => ({ c, who: c, h })), ...cub.map((h) => ({ c, who: `${c} cub` as const, h }))];
});

describe('habits', () => {
  it('gives every beast enough of them, and no two with one name', () => {
    for (const c of CAST) {
      const { grown, cub } = habitsOf(c);
      expect(grown.length, c).toBeGreaterThan(2);
      expect(cub.length, c).toBeGreaterThan(1);
      for (const list of [grown, cub]) expect(new Set(list.map((h) => h.name)).size).toBe(list.length);
    }
  });
  it.each(every)('$who: $h.name keeps its own time and has a voice', ({ who, h }) => {
    const at = 'keys' in h ? h.keys.map((k) => k[0]) : h.frames.map((k) => k[0]);
    expect(at[0]).toBe(0);
    expect(at.at(-1)).toBe(h.time);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    for (const [t, what] of h.sounds) {
      expect(t).toBeLessThan(h.time);
      expect(voiceOf(who).sounds[what], what).toBeTypeOf('function');
    }
    for (const [t] of h.mood) expect(t).toBeLessThan(h.time);
  });
  it('comes back to where it began', () => {
    for (const { h } of every) {
      if ('keys' in h) {
        expect(h.keys[0][1]).toBe(h.keys.at(-1)![1]);
        for (const { when } of h.touch ?? []) expect(when[3]).toBeLessThanOrEqual(h.time);
      } else {
        const last = h.frames.at(-1)![1];
        // whole turns are the only thing that may be left over
        for (const k of KEYS) expect((last[k] ?? (k === 'sq' ? 1 : 0)) % 360, `${h.name} ${k}`).toBe(k === 'sq' ? 1 : 0);
        for (const t of [0, h.time])
          for (const [k, v] of Object.entries(h.move?.(t) ?? {})) if (k !== 'wag') expect(Math.abs(v)).toBeLessThan(0.01);
      }
    }
  });
  it('never breaks a joint', () => {
    for (const { h } of every)
      if ('keys' in h)
        for (let t = 0; t <= h.time; t += 7) {
          const s = new Shape();
          h.move?.(t, s);
          JOINTS.forEach((_, i) => expect(s.q[i].length()).toBeCloseTo(1, 4));
          for (const o of h.touch ?? []) for (const v of o.at(t)) expect(Math.abs(v)).toBeLessThan(1.2);
        }
  });
});

describe('leisure', () => {
  const list = habitsOf('zivra').grown;
  it('waits, plays one after another, and stops at once when there is work', () => {
    const l = new Leisure<Habit>(list, 0),
      seen = new Set<string>();
    for (let i = 0; i < 6000; i++) {
      l.tick(1, true);
      if (l.now) seen.add(l.now.name);
    }
    expect(seen.size).toBe(list.length);
    l.ask();
    l.tick(40, true);
    expect(l.k).toBe(1);
    l.tick(1, false);
    expect(l.now).toBeNull();
    expect(l.k).toBe(0);
  });
  it('tells every tick once, however many pass between two pictures', () => {
    const l = new Leisure<Habit>(list, 0),
      told: number[] = [];
    l.ask(1);
    for (const n of [0, 1, 0, 3, 2, 0, 7]) {
      l.tick(n, true);
      l.each((t) => told.push(t));
    }
    expect(told).toEqual([...Array(14).keys()]);
  });
  it('lets two neighbours take turns', () => {
    const [a, b] = [new Leisure<Habit>(list, 0), new Leisure<Habit>(habitsOf('tykhovii').grown, 2)];
    b.sit(1);
    let first = -1;
    for (let i = 0; i < 400 && first < 0; i++) {
      a.tick(1, true);
      b.tick(1, true);
      if (a.now) first = b.now ? 2 : 0;
      else if (b.now) first = 1;
    }
    expect(first).toBe(0);
    expect(span(5, [0, 10, 20, 30])).toBeCloseTo(0.5);
  });
});
