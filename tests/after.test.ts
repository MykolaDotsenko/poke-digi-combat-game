import { describe, expect, it } from 'vitest';
import { voiceOf } from '../src/audio/voice';
import { afterOf } from '../src/duets/after';
import { Coda } from '../src/render/coda';
import { EASE } from '../src/render/poses';
import { JOINTS, Shape } from '../src/render/body';
import { mannerOf } from '../src/render/manner';
import { KEYS } from '../src/render/pup/pose';
import { Leisure, habitsOf, type Habit, type Whim } from '../src/render/habit';
import { gone } from '../src/render/units';
import type { Player } from '../src/render/duet';
import { CAST, type CharId, type Form } from '../src/sim/types';
import { STAGE } from '../src/sim/constants';
import { createWorld } from '../src/sim/world';

const AGES = [
    [false, false],
    [true, true],
    [false, true],
    [true, false],
  ] as [boolean, boolean][],
  every = CAST.flatMap((a) =>
    CAST.flatMap((b) =>
      AGES.map((young) => ({
        who: [a, b] as [CharId, CharId],
        young,
        said: `${a}${young[0] ? ' cub' : ''} beats ${b}${young[1] ? ' cub' : ''}`,
        d: afterOf([a, b], young),
      })),
    ),
  );

describe('endings', () => {
  it.each(every)('$said: $d.name is whole', ({ who, young, d }) => {
    d.roles.forEach(({ act, way }, i) => {
      const small = young[i],
        h = act as Habit | Whim;
      expect('frames' in h, 'a cub plays a cub').toBe(small);
      const keys: readonly (readonly [number, unknown])[] = 'keys' in h ? h.keys : h.frames,
        at = keys.map((k) => k[0]);
      expect(at[0]).toBe(0);
      expect(at.at(-1)).toBe(d.time);
      expect([...at].sort((a, b) => a - b)).toEqual(at);
      // whoever is still on the floor can not act yet
      if (i) expect(at[1], 'up first').toBeGreaterThanOrEqual(d.up + 34);
      const voice = voiceOf(small ? `${who[i]} cub` : who[i]).sounds;
      for (const [t, what] of h.sounds) {
        expect(t).toBeLessThan(d.time);
        expect(voice[what], what).toBeTypeOf('function');
      }
      const moods = h.mood.map(([t]) => t);
      expect([...moods].sort((a, b) => a - b)).toEqual(moods);
      expect(moods.at(-1)).toBeLessThan(d.time);
      expect(['glad', 'proud', 'calm'], 'they part as friends').toContain(h.mood.at(-1)![1]);
      expect(gone(way, 0)).toBe(0);
      expect(gone(way, d.time)).toBe(0);
      if ('keys' in h) {
        const calm = mannerOf(who[i]).poses.ease ?? EASE;
        expect(h.keys[0][1]).toBe(calm);
        expect(h.keys.at(-1)![1]).toBe(calm);
        for (const { when } of h.touch ?? []) {
          expect([...when].sort((a, b) => a - b)).toEqual([...when]);
          expect(when[3]).toBeLessThanOrEqual(d.time);
        }
        for (let t = 0; t <= d.time; t += 9) {
          const s = new Shape();
          h.move?.(t, s);
          JOINTS.forEach((_, j) => expect(s.q[j].length()).toBeCloseTo(1, 4));
          const look = h.gaze?.(t) ?? 0;
          expect(look).toBeGreaterThanOrEqual(0);
          expect(look).toBeLessThanOrEqual(1.001);
        }
      } else {
        const last = h.frames.at(-1)![1];
        for (const k of KEYS) expect((last[k] ?? (k === 'sq' ? 1 : 0)) % 360, k).toBe(k === 'sq' ? 1 : 0);
      }
    });
    expect(d.gap - gone(d.roles[0].way, d.time / 2) - gone(d.roles[1].way, d.time / 2)).toBeGreaterThan(0.8);
  });
  it('are never the same for two pairs of grown ones, and depend on who has won', () => {
    const names = CAST.flatMap((a) => CAST.map((b) => afterOf([a, b], [false, false]).name));
    expect(new Set(names).size).toBe(names.length);
    for (const young of AGES.slice(1)) expect(new Set(CAST.map((c) => afterOf([c, 'zivra'], young).name)).size).toBe(CAST.length);
  });
});

describe('the last minute', () => {
  const end = (winner: 0 | 1, x: [number, number], who: [CharId, CharId] = ['zivra', 'kordrak'], form: Form[] = [0, 0]) => {
    const w = createWorld(...who);
    w.phase = 'end';
    w.phaseT = 0;
    w.winner = winner;
    w.f.forEach((f, i) => {
      f.x = x[i];
      f.form = form[i];
      f.state = i === winner ? 'win' : 'ko';
    });
    const spot = { x: 0, y: 1, z: 0 },
      p = who.map((c, i) => ({
        idler: new Leisure<Habit | Whim>(form[i] < 0 ? habitsOf(c).cub : (habitsOf(c).grown as readonly (Habit | Whim)[]), i),
        mouth: spot,
        hand: spot,
        core: spot,
        aside: 0,
      })) as unknown as [Player, Player],
      coda = new Coda(),
      time = coda.begin(w, p);
    return { w, p, coda, time };
  };
  const places: [number, number][] = [
    [-900, 1200],
    [1200, -900],
    [-5600, 5600],
    [STAGE, STAGE - 700],
    [STAGE - 700, STAGE],
    [-STAGE, -STAGE],
    [0, 60],
  ];
  it('can be drawn even while somebody still stands: time may run out with both on their feet', () => {
    for (const form of [
      [0, 0],
      [-1, -1],
    ] as Form[][]) {
      const { w, p, coda, time } = end(0, [-900, 1200], ['zivra', 'kordrak'], form);
      for (let t = 0; t < time; t += 20) {
        for (const r of p) {
          const h = r.idler.now as (Habit & Whim) | null;
          if (h) expect((h.keys ?? h.frames).length).toBeGreaterThan(1);
        }
        coda.direct(w, p, 20);
      }
    }
  });
  it.each(places.flatMap((x) => ([0, 1] as const).map((by) => ({ x, by }))))(
    'from $x, won by $by: they meet and never jump',
    ({ x, by }) => {
      const forms: Form[][] = [
        [0, 0],
        [-1, -1],
        [2, -1],
      ];
      for (const form of forms) {
        const { w, p, coda, time } = end(by, x, ['zivra', 'kordrak'], form),
          before = JSON.stringify(w);
        let was = w.f.map((f) => f.x),
          up = 0;
        for (let t = 0; t < time + 30; t++) {
          expect(coda.on(w)).toBe(true);
          const cast = coda.direct(w, p, 1);
          cast.forEach((f, i) => {
            expect(Math.abs(f.x - was[i])).toBeLessThan(190);
            expect(Math.abs(f.x)).toBeLessThanOrEqual(STAGE + 1500);
          });
          if (cast[1 - by].state !== 'ko' && !up) up = t;
          was = cast.map((f) => f.x);
          for (const r of p) r.idler.tick(1, true);
          if (t === time + 20) {
            const s = coda.now!;
            expect(Math.abs(cast[0].x - cast[1].x) / 1000).toBeCloseTo(s.gap, 1);
            expect(cast[0].facing).toBe(-cast[1].facing);
            expect(Math.sign(cast[1].x - cast[0].x)).toBe(cast[0].facing);
            expect(cast.map((f) => f.state)).toEqual(['idle', 'idle']);
          }
        }
        expect(up).toBeGreaterThan(40);
        expect(time).toBeLessThan(60 * 9);
        expect(JSON.stringify(w), 'the rules know nothing').toBe(before);
      }
    },
  );
  it('is forgotten as soon as somebody wants to fight again', () => {
    const { w, p, coda } = end(0, [0, 2000]);
    for (let t = 0; t < 200; t++) coda.direct(w, p, 1);
    expect(p[0].mate).toBeDefined();
    expect(coda.on(createWorld('zivra', 'kordrak'))).toBe(false);
    expect(p.map((r) => [r.idler.now, r.mate, r.aside])).toEqual([
      [null, undefined, 0],
      [null, undefined, 0],
    ]);
  });
});
