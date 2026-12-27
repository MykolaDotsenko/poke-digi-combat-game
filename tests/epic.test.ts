import { describe, expect, it } from 'vitest';
import { BEASTS } from '../src/cast';
import { EPIC, METER, STAGE } from '../src/sim/constants';
import { CAST, D, GUARD, L, R, SURGE, U, type CharId, type Form, type GameEvent, type World } from '../src/sim/types';
import { EPICS } from '../src/render/epic/book';
import { mannerOf } from '../src/render/manner';
import { createWorld, step } from '../src/sim/world';

const ready = (a: CharId, b: CharId, gap = 1800, form: Form = 0): World => {
  const w = createWorld(a, b);
  w.phase = 'fight';
  w.phaseT = 0;
  w.f[0].x = -gap / 2;
  w.f[1].x = gap / 2;
  w.f[0].meter = METER;
  w.f[0].form = form;
  if (form > 0) w.f[0].surge = 600;
  return w;
};
const run = (w: World, n: number, a: (t: number) => number, b: (t: number, w: World) => number = () => 0) => {
  const ev: GameEvent[] = [];
  for (let t = 0; t < n; t++) {
    step(w, a(t), b(t, w));
    ev.push(...w.events);
  }
  return ev;
};
const go = (t: number) => (t < 2 ? R | SURGE : 0);
const foe = (c: CharId): CharId => (c === 'zivra' ? 'kordrak' : 'zivra');

describe('The epic strike', () => {
  it('takes the whole meter, holds the world for the name and hurts more than anything else on the meter', () => {
    for (const c of CAST) {
      const w = ready(c, foe(c)),
        hp = w.f[1].hp;
      step(w, R | SURGE, 0);
      expect(w.f[0].move, c).toBe('epic');
      expect(w.events.some((e) => e.type === 'super' && e.move === 'epic')).toBe(true);
      expect(w.freeze).toBe(EPIC);
      expect(w.f[0].meter).toBe(0);
      const ev = run(w, 330, () => 0),
        lost = hp - w.f[1].hp,
        hits = ev.filter((e) => e.type === 'hit').length;
      expect.soft(hits, c).toBe(BEASTS[c].def.moves.epic.multi![0]);
      expect.soft(lost, c).toBeGreaterThan(265);
      expect.soft(lost, c).toBeLessThan(345);
    }
  });
  it('is kept out by a guard, except for the wave, which wants a low one', () => {
    for (const c of CAST) {
      const w = ready(c, foe(c)),
        hp = w.f[1].hp;
      run(w, 330, go, () => GUARD | D);
      expect.soft(hp - w.f[1].hp, c).toBeLessThan(90);
    }
    const w = ready('vykhluna', 'zivra'),
      hp = w.f[1].hp;
    run(w, 330, go, () => GUARD);
    expect(hp - w.f[1].hp).toBeGreaterThan(200);
  });
  it('needs all of the meter, the ground and a grown body; without a step forward the beast grows instead', () => {
    for (const c of CAST) {
      const poor = ready(c, foe(c));
      poor.f[0].meter = METER - 1;
      run(poor, 4, go);
      expect(poor.f[0].move, c).not.toBe('epic');
      const still = ready(c, foe(c));
      run(still, 4, (t) => (t < 2 ? SURGE : 0));
      expect(still.f[0].form, c).toBe(1);
      const back = ready(c, foe(c));
      run(back, 4, (t) => (t < 2 ? L | SURGE : 0));
      expect(back.f[0].form, c).toBe(1);
      const cub = ready(c, foe(c), 1800, -1);
      run(cub, 4, go);
      expect(cub.f[0].move, c).not.toBe('epic');
    }
  });
  it('ends a round like any other blow, and near the edge as well', () => {
    for (const c of CAST) {
      const w = ready(c, foe(c));
      w.f[1].hp = 40;
      expect(
        run(w, 330, go).some((e) => e.type === 'ko'),
        c,
      ).toBe(true);
      const edge = ready(c, foe(c));
      edge.f[1].x = STAGE - 200;
      edge.f[0].x = STAGE - 1700;
      const hp = edge.f[1].hp;
      run(edge, 330, go);
      expect.soft(hp - edge.f[1].hp, c).toBeGreaterThan(200);
    }
  });
  it('is built only from poses its beast really has, one for each blow or one that is held', () => {
    for (const c of CAST) {
      const { gather, wind, blows, hold } = EPICS[c]!.body,
        { poses } = mannerOf(c);
      for (const p of [gather, wind, ...blows]) expect.soft(poses[p], `${c}: ${p}`).toBeTruthy();
      expect(blows.length, c).toBeLessThanOrEqual(hold ? 1 : BEASTS[c].def.moves.epic.multi![0]);
    }
  });
  it('has a name of its own for every grown beast', () => {
    const names = CAST.map((c) => BEASTS[c].great.epic);
    expect(names.every((n) => n && n.length > 6)).toBe(true);
    expect(new Set(names).size).toBe(CAST.length);
  });
  it('can be jumped over where it runs along the floor', () => {
    for (const c of ['svaroh', 'vykhluna'] as const) {
      const w = ready(c, 'zivra', 2600),
        hp = w.f[1].hp;
      run(w, 330, go, (_, x) => (x.f[0].move === 'epic' && !x.freeze && x.f[0].t > (c === 'svaroh' ? 12 : 8) ? U : 0));
      expect.soft(hp - w.f[1].hp, c).toBeLessThan(290);
    }
  });
});
