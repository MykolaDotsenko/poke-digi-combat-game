import { describe, expect, it } from 'vitest';
import { CUB } from '../src/sim/constants';
import { Ai } from '../src/sim/ai';
import { CHARS, CUBS } from '../src/sim/chars';
import { METER } from '../src/sim/constants';
import { knotsOf, stringsOf } from '../src/sim/strings';
import { createWorld, step } from '../src/sim/world';
import { CAST, SURGE, type CharId, type World } from '../src/sim/types';

const cub = { mods: [{ cub: true }, {}] as [object, object] };
const ready = (a: CharId, b: CharId, o: object = cub) => {
  const w = createWorld(a, b, o);
  while (w.phase !== 'fight') step(w, 0, 0);
  return w;
};
const duel = (w: World, seed: number) => {
  const p = new Ai(0, 1, seed),
    q = new Ai(1, 1, seed + 77),
    forms = new Set<number>();
  for (let t = 0; t < 60 * 60 * 5 && w.phase !== 'end'; t++) {
    step(w, p.think(w), q.think(w));
    forms.add(w.f[0].form);
    for (const f of w.f)
      if (![f.x, f.y, f.vx, f.vy, f.hp, f.meter].every(Number.isFinite)) throw new Error(`${f.char} ${f.move} ${f.state}`);
  }
  return forms;
};

describe('cubs', () => {
  it.each(CAST)('%s is smaller and weaker than its elder', (c) => {
    expect(CUBS[c].height).toBeLessThan(CHARS[c].height * 0.7);
    expect(CUBS[c].hp).toBeLessThan(CHARS[c].hp);
    for (const id of ['light', 'heavy', 'shot', 'throw', 'rise']) expect(CUBS[c].moves[id].damage).toBeLessThan(CHARS[c].moves[id].damage);
  });
  it.each(CAST)('%s grows up with a full meter and is small again when the form fades', (c) => {
    const w = ready(c, 'kordrak');
    expect(w.f[0].form).toBe(-1);
    w.f[0].meter = METER;
    step(w, SURGE, 0);
    expect(w.f[0].form).toBe(0);
    expect(w.events.some((e) => e.type === 'surge')).toBe(true);
    for (let t = 0; t < 900 && w.f[0].form === 0; t++) step(w, 0, 0);
    expect(w.f[0].form).toBe(-1);
  });
  it.each(CAST)('every string of young %s lands to its end', (c) => {
    const f = { char: c, form: -1 as const };
    for (const [path, k] of Object.entries(knotsOf(f))) expect(CUBS[c].moves[k.move], path).toBeDefined();
    stringsOf(f).forEach((s, n) => {
      const w = ready(c, 'zivra');
      w.f[0].x = -600;
      w.f[1].x = 750;
      const BITS: Record<string, number> = { L: 16, H: 32, dL: 16 | 8 };
      let done = false;
      for (const k of s.keys) for (const b of [BITS[k], 0, 0]) step(w, b, 0);
      for (let t = 0; t < 200 && !done; t++) {
        done = w.events.some((e) => e.type === 'string' && e.n === n);
        step(w, 0, 0);
      }
      expect(done, s.name).toBe(true);
    });
  });
  // one test for each cub: ten times ten matches in a row are too long for one
  it.each(CAST)('%s fights whole matches against everybody', (a) => {
    const won = { cub: 0, elder: 0 };
    for (const b of CAST)
      for (let s = 0; s < 12; s++)
        for (const both of [false, true]) {
          const w = createWorld(a, b, { mods: [CUB, both ? CUB : {}], seed: s });
          const forms = duel(w, 100 + s * 13);
          expect(w.phase).toBe('end');
          expect([...forms].every((f) => f >= -1 && f <= 2)).toBe(true);
          if (w.f[0].rounds > w.f[1].rounds) won[both ? 'cub' : 'elder']++;
        }
    if (process.env.SHOW) console.log(a, won);
    // about one fight in five, whatever the number of beasts
    expect(won.elder / (CAST.length * 12)).toBeLessThan(0.22);
  });
});
