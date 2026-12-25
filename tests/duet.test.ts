import { describe, expect, it } from 'vitest';
import { voiceOf } from '../src/audio/voice';
import { duetOf } from '../src/duets';
import { anybody } from '../src/duets/anybody';
import { Duo, type Player } from '../src/render/duet';
import { Leisure, habitsOf, type Habit, type Whim } from '../src/render/habit';
import { gone } from '../src/render/units';
import { KEYS } from '../src/render/pup/pose';
import { JOINTS, Shape } from '../src/render/body';
import { CAST, type CharId } from '../src/sim/types';
import { createWorld } from '../src/sim/world';

const every = CAST.flatMap((a) =>
  CAST.flatMap((b) =>
    [
      [false, false],
      [true, true],
      [false, true],
      [true, false],
    ].map((young) => ({
      who: [a, b] as [CharId, CharId],
      young: young as [boolean, boolean],
      said: `${a}${young[0] ? ' cub' : ''} + ${b}${young[1] ? ' cub' : ''}`,
      d: duetOf([a, b], young as [boolean, boolean]),
    })),
  ),
);

describe('scenes for two', () => {
  it.each(every)('$said: $d.name has two whole parts', ({ who, young, d }) => {
    d.roles.forEach(({ act, way }, i) => {
      const small = young[i],
        h = act as Habit | Whim;
      expect('frames' in h, 'a cub plays a cub').toBe(small);
      const keys: readonly (readonly [number, unknown])[] = 'keys' in h ? h.keys : h.frames,
        at = keys.map((k) => k[0]);
      expect(at[0]).toBe(0);
      expect(at.at(-1)).toBe(d.time);
      expect([...at].sort((a, b) => a - b)).toEqual(at);
      const voice = voiceOf(small ? `${who[i]} cub` : who[i]).sounds;
      for (const [t, what] of h.sounds) {
        expect(t).toBeLessThan(d.time);
        expect(voice[what], what).toBeTypeOf('function');
      }
      for (const [t] of h.mood) expect(t).toBeLessThan(d.time);
      // everybody goes home
      expect(gone(way, 0)).toBe(0);
      expect(gone(way, d.time)).toBe(0);
      if ('keys' in h) {
        expect(h.keys[0][1]).toBe(h.keys.at(-1)![1]);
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
          expect(look).toBeLessThanOrEqual(1);
        }
      } else {
        const last = h.frames.at(-1)![1];
        for (const k of KEYS) expect((last[k] ?? (k === 'sq' ? 1 : 0)) % 360, k).toBe(k === 'sq' ? 1 : 0);
      }
    });
  });
  it('is never the same for two different pairs', () => {
    for (const young of [false, true]) {
      const names = CAST.flatMap((a, i) => CAST.slice(young ? i + 1 : i).map((b) => duetOf([a, b], [young, young]).name));
      expect(new Set(names).size).toBe(names.length);
      expect(names).not.toContain(anybody.grown.name);
    }
    expect(new Set(CAST.map((c) => duetOf([c, 'zivra'], [false, true]).name)).size).toBe(CAST.length);
  });
  it('gives the same part to the same beast on either side', () => {
    for (const { who, young, d } of every) {
      if (who[0] === who[1] && young[0] === young[1]) continue;
      const m = duetOf([who[1], who[0]], [young[1], young[0]]);
      expect(m.roles[1]).toBe(d.roles[0]);
      expect(m.roles[0]).toBe(d.roles[1]);
    }
  });
  it('lets nobody walk through the other', () => {
    for (const { d, said } of every)
      for (let t = 0; t <= d.time; t += 5) expect(gone(d.roles[0].way, t) + gone(d.roles[1].way, t), `${said} ${t}`).toBeLessThan(2.3);
  });
});

describe('the director', () => {
  const stand = () => {
    const w = createWorld('zivra', 'kordrak');
    w.phase = 'fight';
    for (const f of w.f) f.state = 'idle';
    const spot = { x: 0, y: 1, z: 0 },
      p = (['zivra', 'kordrak'] as const).map((c, i) => ({
        idler: new Leisure<Habit>(habitsOf(c).grown, i),
        mouth: spot,
        hand: spot,
        core: spot,
      })) as unknown as [Player, Player];
    return { w, p, duo: new Duo() };
  };
  const step = ({ w, p, duo }: ReturnType<typeof stand>, free = true) => {
    const cast = duo.direct(w, p, 1, free);
    for (const r of p) r.idler.tick(1, free);
    return cast;
  };
  it('waits for a quiet moment, plays, and brings both home; the rules never notice', () => {
    const s = stand(),
      before = JSON.stringify(s.w);
    let played = 0,
      nearest = Infinity;
    for (let t = 0; t < 2400 && (!played || s.duo.now); t++) {
      const [a, b] = step(s);
      if (!s.duo.now) continue;
      played++;
      nearest = Math.min(nearest, Math.abs(b.x - a.x));
      // the habits may be over a moment before the scene is
      if (s.duo.t > s.duo.now.time - 3) continue;
      expect(s.p[0].idler.now?.name).toBe(s.duo.now.name);
      expect(s.p[1].idler.now?.name).toBe(s.duo.now.name);
    }
    expect(played).toBeGreaterThan(300);
    expect(nearest).toBeLessThan(1700);
    expect(step(s)).toBe(s.w.f);
    expect(JSON.stringify(s.w)).toBe(before);
  });
  it('drops everything when there is work', () => {
    const s = stand();
    step(s);
    s.duo.play(s.w, s.p);
    for (let i = 0; i < 100; i++) step(s);
    expect(step(s, false)).toBe(s.w.f);
    expect(s.duo.now).toBeNull();
    expect(s.p.map((r) => r.idler.now)).toEqual([null, null]);
  });
});
