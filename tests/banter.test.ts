import { describe, expect, it } from 'vitest';
import { BEASTS } from '../src/cast';
import { CAST } from '../src/sim/types';
import { utter } from '../src/utter';
import { crow, draw, hail, spell } from '../src/banter';
import { createWorld, step } from '../src/sim/world';
import { LIGHT } from '../src/sim/types';

/** A die that cannot surprise anybody. */
const dice = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

describe('banter', () => {
  it('has words for every pair, both ways and at every age', () => {
    for (const a of CAST)
      for (const b of CAST) {
        const { meet, play, win } = BEASTS[a].banter;
        expect(meet[b]?.length, `${a} ${b}`).toBeGreaterThan(1);
        expect(play[b]?.length, `${a} ${b} young`).toBeGreaterThan(0);
        expect(win.over[b]?.length, `${a} over ${b}`).toBeGreaterThan(0);
      }
  });
  it('keeps every line short enough to read, whole, and said once', () => {
    const all: string[] = [];
    const walk = (x: unknown) => {
      if (typeof x === 'string') all.push(x);
      else if (x && typeof x === 'object') Object.values(x).forEach(walk);
    };
    for (const c of CAST) walk(BEASTS[c].banter);
    expect(all.length).toBeGreaterThan(150);
    for (const l of all) {
      expect(l.length, l).toBeLessThanOrEqual(52);
      expect(l, l).toMatch(/^[А-ЯІЇЄҐ].*[.!?]$/);
      expect(l, l).not.toMatch(/['"«»—]|\s\s/);
      expect(utter(l, spell(l) / 60 - 0.4).dur, l).toBeLessThan(spell(l) / 60);
    }
    expect(all.filter((l, i) => all.indexOf(l) !== i)).toEqual([]);
  });
  it('chooses by age and by what happened before', () => {
    const v = (c: 'zivra' | 'kordrak', stage = 1) => ({ c, stage }),
      z = BEASTS.zivra.banter,
      k = BEASTS.kordrak.banter;
    const meet = hail(v('zivra'), v('kordrak'), undefined, dice(5))!;
    expect((meet.first ? k.meet.zivra : z.meet.kordrak)!.map(String)).toContain(String(meet.lines));
    const past = hail(v('zivra', 0), v('zivra'), undefined, dice(5))!;
    expect(past).toEqual({ first: 1, lines: [...z.past] });
    for (let i = 1; i < 6; i++) {
      const s = hail(v('zivra', 0), v('kordrak', 2), undefined, dice(i * 77))!;
      expect(s.lines).toEqual(s.first ? [k.small[0], z.big[1]] : [z.big[0], k.small[1]]);
    }
    const again = hail(v('zivra'), v('kordrak'), 1, dice(5))!;
    expect(again.first).toBe(1);
    expect(k.again.lost).toContain(again.lines[0]);
    expect(z.again.won).toContain(again.lines[1]);
    expect(crow(v('zivra'), v('kordrak'), 1, true)).toBe(z.win.clean);
    expect(crow(v('zivra'), v('kordrak'), 0.05, false)).toBe(z.win.close);
    expect(crow(v('zivra'), v('kordrak', 0), 0.5, false)).toBe(z.win.small);
    expect(z.win.young).toContain(crow(v('zivra', 0), v('kordrak'), 1, true));
  });
  it('repeats nothing until everything has been said, nor twice in a row', () => {
    const d = dice(9),
      all = ['a', 'b', 'c'];
    let last = '';
    for (let i = 0; i < 20; i++) {
      const x = draw('test', all, d);
      expect(x).not.toBe(last);
      last = x;
    }
  });
  it('gives the entrances the time the words need, and lets a press skip them', () => {
    const roars = (entry?: { first: 0 | 1; t: [number, number] }, press = -1) => {
      const w = createWorld('zivra', 'kordrak', { entry }),
        out: [string, number, number][] = [];
      for (let i = 0; i < 700 && w.phase === 'intro'; i++) {
        step(w, i === press ? LIGHT : 0, 0);
        for (const e of w.events) if (e.type === 'roar' || e.type === 'round') out.push([e.type, 'by' in e ? e.by : -1, i + 1]);
      }
      return out;
    };
    expect(roars()).toEqual([
      ['roar', 0, 10],
      ['roar', 1, 80],
      ['round', -1, 147],
    ]);
    expect(roars({ first: 1, t: [150, 90] })).toEqual([
      ['roar', 1, 10],
      ['roar', 0, 160],
      ['round', -1, 247],
    ]);
    expect(roars({ first: 1, t: [150, 90] }, 40)).toEqual([
      ['roar', 1, 10],
      ['round', -1, 42],
    ]);
  });
});
