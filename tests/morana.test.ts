import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Ai } from '../src/sim/ai';
import { CHARS } from '../src/sim/chars';
import { AWAKE, DROWSE, RUDE, SHED, SLEEP } from '../src/sim/constants';
import { CAST, GUARD, HEAVY, L, LIGHT, R, SPECIAL, type CharId, type Mods, type World } from '../src/sim/types';
import { createWorld, step } from '../src/sim/world';
import { chaptersOf, foeOf, open, read } from '../src/tale';
import { sum } from '../src/journey';

/** The one who has not slept, and the sleep she hands out. */
function ready(a: CharId, b: CharId, gap: number, mods?: [Partial<Mods>, Partial<Mods>]): World {
  const w = createWorld(a, b, mods ? { mods: [sum({}, mods[0]), sum({}, mods[1])] } : {});
  while (w.phase !== 'fight') step(w, 0, 0);
  w.f[0].x = -gap / 2;
  w.f[1].x = gap / 2;
  return w;
}
function run(w: World, keys: [mine: number, theirs: number, ticks: number][]) {
  const ev: World['events'] = [];
  for (const [a, b, n] of keys)
    for (let i = 0; i < n; i++) {
      step(w, a, b);
      ev.push(...w.events);
    }
  return ev;
}
const has = (ev: World['events'], type: string) => ev.filter((e) => e.type === type);
/** She shakes the poppy head once, he stands within its ring. */
const sung = (guard: boolean) => {
  const w = ready('morana', 'kordrak', 1500),
    ev = run(w, [
      [0, guard ? GUARD : 0, 6],
      [L | SPECIAL, guard ? GUARD : 0, 2],
      [0, guard ? GUARD : 0, 50],
    ]);
  return { w, ev };
};
/** He has heard enough and stands free. */
const nodded = () => {
  const w = ready('morana', 'kordrak', 3000);
  w.f[1].drowse = DROWSE;
  const ev = run(w, [[0, 0, 2]]);
  return { w, ev };
};

describe('Morana', () => {
  it('sings with every blow, and with the lullaby most of all', () => {
    const { moves } = CHARS.morana;
    for (const m of Object.values(moves))
      if (m.damage && !['lift', 'throw', 'finale'].includes(m.id)) expect(m.lull, m.id).toBeGreaterThan(0); // nobody dozes off in the air
    expect(moves.trick.lull).toBe(Math.max(...Object.values(moves).map((m) => m.lull ?? 0)));
    const { w, ev } = sung(false);
    expect(has(ev, 'lull')).toHaveLength(1);
    expect(w.f[1].drowse).toBeGreaterThan(moves.trick.lull! - 20);
    expect(w.f[1].drowse).toBeLessThanOrEqual(moves.trick.lull!);
  });
  it('is heard through a guard, at half the strength', () => {
    const { w, ev } = sung(true);
    expect(has(ev, 'lull')).toHaveLength(1);
    expect(has(ev, 'lull')[0]).toMatchObject({ n: CHARS.morana.moves.trick.lull! >> 1 });
    expect(w.f[1].asleep).toBe(false);
  });
  it('puts to sleep whoever has heard enough, the moment he stands free', () => {
    const { w, ev } = nodded();
    expect(has(ev, 'nod')).toHaveLength(1);
    expect(w.f[1]).toMatchObject({ asleep: true, state: 'hit', stun: SLEEP });
    // nobody falls asleep in the air or in the middle of a blow
    const air = ready('morana', 'kordrak', 3000);
    air.f[1].drowse = DROWSE;
    air.f[1].y = 600;
    air.f[1].state = 'air';
    step(air, 0, 0);
    expect(air.f[1].asleep).toBe(false);
  });
  it('lets him wake by himself, and then no lullaby holds him for a while', () => {
    const { w } = nodded(),
      ev = run(w, [[0, 0, SLEEP + 2]]);
    expect(has(ev, 'wake')).toHaveLength(1);
    expect(has(ev, 'wake')[0]).toMatchObject({ by: 1, n: 0 });
    expect(w.f[1].asleep).toBe(false);
    expect(w.f[1].drowse).toBeLessThan(0);
    const before = w.f[1].drowse;
    w.f[0].x = -750;
    w.f[1].x = 750;
    const next = run(w, [
      [L | SPECIAL, 0, 2],
      [0, 0, 50],
    ]);
    expect(has(next, 'lull')).toHaveLength(0);
    expect(w.f[1].drowse).toBeGreaterThan(before + 40);
    expect(w.f[1].drowse).toBeLessThan(0);
    run(w, [[0, 0, AWAKE]]);
    expect(w.f[1].drowse).toBe(0);
  });
  it('wakes him sooner when the buttons are hammered', () => {
    const still = nodded().w,
      shaken = nodded().w;
    let a = 0,
      b = 0;
    while (still.f[1].asleep && a < 400) (step(still, 0, 0), a++);
    while (shaken.f[1].asleep && b < 400) (step(shaken, 0, b % 4 < 2 ? LIGHT : 0), b++);
    expect(a).toBeGreaterThan(SLEEP - 4);
    expect(b).toBeLessThan(a * 0.6);
  });
  it('hits a sleeper harder, and that blow wakes him', () => {
    const blow = (asleep: boolean) => {
      const w = ready('morana', 'kordrak', 1300);
      if (asleep) {
        w.f[1].drowse = DROWSE;
        step(w, 0, 0);
      }
      const hp = w.f[1].hp,
        ev = run(w, [
          [HEAVY, 0, 2],
          [0, 0, 30],
        ]);
      return { w, ev, lost: hp - w.f[1].hp };
    };
    const plain = blow(false),
      rude = blow(true);
    expect(plain.lost).toBeGreaterThan(0);
    expect(rude.lost).toBe(Math.trunc((plain.lost * RUDE) / 100));
    expect(has(rude.ev, 'wake')[0]).toMatchObject({ n: 1 });
    expect(rude.w.f[1]).toMatchObject({ asleep: false, drowse: expect.any(Number) });
    expect(rude.w.f[1].drowse).toBeLessThan(0);
  });
  it('is shaken off by the one who lands his own blows', () => {
    const w = ready('kordrak', 'morana', 1250);
    w.f[0].drowse = 60;
    const ev = run(w, [
      [LIGHT, 0, 2],
      [0, 0, 24],
    ]);
    expect(has(ev, 'hit')).toHaveLength(1);
    expect(w.f[0].drowse).toBeLessThan(60 - SHED + 1);
    expect(w.f[0].drowse).toBeGreaterThan(60 - SHED - 12);
  });
  it('has the night on her side in the last fight: whoever stands still nods off, whoever moves does not', () => {
    const night: [Partial<Mods>, Partial<Mods>] = [{}, { night: 4 }];
    const still = ready('kordrak', 'morana', 4000, night);
    still.f[1].x = 3000;
    let n = 0;
    while (!still.f[0].asleep && n < 1000) (step(still, GUARD, R), n++); // she walks away from him and does nothing
    expect(still.f[0].asleep).toBe(true);
    expect(n).toBeGreaterThan(DROWSE * 4 - 8);
    expect(n).toBeLessThan(DROWSE * 4 + 8);
    const walks = ready('kordrak', 'morana', 4000, night);
    for (let i = 0; i < 900; i++) step(walks, i % 80 < 40 ? L : R, 0);
    expect(walks.f[0].drowse).toBe(0);
    // without that rule nothing of the kind happens
    const plain = ready('kordrak', 'morana', 4000);
    for (let i = 0; i < 600; i++) step(plain, 0, 0);
    expect(plain.f[0].drowse).toBe(0);
  });
  it('cannot put to sleep those who know no sleep', () => {
    const w = ready('zivra', 'morana', 1500);
    for (let i = 0; i < 900; i++) step(w, 0, 0);
    expect(w.f[0].drowse).toBe(0);
    expect(w.f[1].drowse).toBe(0);
  });
  it('can be beaten by a machine that plays as well as she does', () => {
    let won = 0;
    for (const [i, c] of CAST.entries()) {
      const w = createWorld(c, 'morana', { seed: 40 + i }),
        minds = [new Ai(0, 2, 7 + i), new Ai(1, 1, 90 + i)];
      for (let n = 0; n < 14000 && w.phase !== 'end'; n++) step(w, minds[0].think(w), minds[1].think(w));
      expect(w.phase, c).toBe('end');
      if (w.winner === 0) won++;
    }
    expect(won).toBeGreaterThanOrEqual(3);
  }, 60000);
});

describe('The chapter on the hill', () => {
  it('opens for everyone who has walked the own road, and ends with her twice', () => {
    for (const c of CAST) {
      const ch = chaptersOf(c).find((x) => x.id === 'shrine')!;
      expect(ch, c).toBeTruthy();
      expect(open(c, ch, [])).toBe(false);
      expect(open(c, ch, [`${c}/road`])).toBe(true);
      expect(ch.trials.map((t) => foeOf(c, t))).toEqual(['dazhboh', 'morana', 'morana']);
      expect(ch.trials[2].mods).toMatchObject({ fixed: 2, night: 4 });
      for (const t of ch.trials)
        for (const [, text] of [...(t.before ?? []), ...(t.after ?? [])])
          expect(read(text, c).length, `${c}: ${t.title}`).toBeGreaterThan(3);
    }
  });
  it('has her portraits and bodies ready', () => {
    for (const f of ['faces/morana.webp', 'moods/morana.webp', 'arena/kapyshche.webp', 'places/kapyshche.webp'])
      expect(existsSync(`src/assets/${f}`), f).toBe(true);
    for (const m of ['morana', 'morana3', 'spliushka', 'morana-owl']) expect(existsSync(`src/assets/models/${m}.glb.gz`), m).toBe(true);
  });
});
