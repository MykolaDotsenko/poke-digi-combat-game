import { describe, expect, it } from 'vitest';
import { GATHER, GROWN, HEROES, PROUD, create, resume, save, settle, stageOf, step, type HeroId, type Quest } from '../src/quest';
import { harm } from '../src/quest/fray';
import { ASCEND } from '../src/sim/constants';
import { maxHp } from '../src/sim/fighter';
import { SCRIPTS } from '../src/tale/quest/book';
import { TURNS } from '../src/tale/quest/growth';
import { DEX } from '../src/story';
import { walker } from './walker';

const LEVELS = SCRIPTS.map((s) => s.level),
  meadows = LEVELS[0];
/** Walks until `end` says so; answers with everything that has been told about growing. */
function walk(q: Quest, end: (q: Quest) => boolean, ticks = 60000) {
  const press = walker(),
    seen: { what: string; form: number; hp: number }[] = [];
  for (let i = 0; i < ticks && !end(q); i++) {
    step(q, press(q));
    for (const e of q.events) if (e.type === 'growth') seen.push({ what: e.what, form: q.w.f[0].form, hp: q.w.f[0].hp });
    if (q.phase === 'talk') resume(q);
    if (q.phase === 'duel') settle(q, true);
  }
  return seen;
}
/** Stands before the place where the crowd waits. */
function near(hero: HeroId = 'siroman') {
  const q = create(meadows, undefined, hero);
  for (const t of meadows.triggers) q.done.add(t.id);
  q.foes = [];
  q.w.f[0].x = q.firm = 240500;
  for (let i = 0; i < 30; i++) step(q, 0);
  return q;
}
const hold = (q: Quest, button: number, until: () => boolean, ticks = 2000) => {
  for (let i = 0; i < ticks && !until(); i++) step(q, button);
};

describe('growing up on the way', () => {
  it('starts as a cub and goes through all four shapes without a gap', () => {
    let stage = 0;
    for (const l of LEVELS) {
      expect(l.stage, l.id).toBe(stage);
      if (l.growth) stage++;
    }
    expect(stage).toBe(3);
  });
  it.each(LEVELS.map((l) => [l.id, l] as const))('%s: everybody ends it in the shape it promises', (_, level) => {
    for (const hero of ['kordrak', 'mokosha'] as const) {
      const q = create(level, undefined, hero);
      expect(stageOf(q), hero).toBe(level.stage);
      const seen = walk(q, (q) => q.phase === 'done');
      expect(q.phase, hero).toBe('done');
      expect(stageOf(q), hero).toBe(level.stage + (level.growth ? 1 : 0));
      expect(
        seen.map((s) => s.what),
        hero,
      ).toEqual(!level.growth ? [] : 'x' in level.growth ? ['crowd', 'call', 'stand', 'done'] : ['call', 'stand', 'done']);
    }
  });
  it('lets the crowd bring him to his knees but not farther, and then stands there whole', () => {
    const q = near();
    hold(q, 2, () => q.crowd > 0);
    expect(q.foes).toHaveLength(5);
    harm(q, { damage: 5000, x: 0, y: 0, dir: 1 } as never);
    expect(q.w.f[0].hp).toBeGreaterThan(0);
    hold(q, 0, () => q.phase === 'grow');
    hold(q, 0, () => q.phase === 'play');
    const f = q.w.f[0];
    expect([f.form, f.hp, f.mods.cub, f.mods.fixed]).toEqual([0, maxHp(f), undefined, 0]);
    expect(q.foes.every((e) => e.state === 'dead' || Math.abs(e.x - f.x) > 3000)).toBe(true);
  });
  it('takes its time, and less of it when somebody presses on', () => {
    const time = (button: number) => {
      const q = near();
      hold(q, 2, () => q.phase === 'grow');
      let n = 0;
      for (; q.phase === 'grow' && n < 2000; n++) step(q, n % 20 < 2 ? button : 0);
      return n;
    };
    expect(time(0)).toBeGreaterThan(GATHER + ASCEND + PROUD - 10);
    expect(time(16)).toBeLessThan(GATHER + ASCEND + PROUD - 60);
  });
  it('keeps the new shape after a fall, after a break and after a fight', () => {
    const q = near();
    q.baba = 4;
    hold(q, 2, () => stageOf(q) === 1 && q.phase === 'play');
    expect(stageOf(create(meadows, save(q)))).toBe(1);
    q.w.f[0].hp = 0;
    q.foes = [];
    settle(q, false);
    expect(stageOf(q)).toBe(1);
    const falls = q.falls;
    q.w.f[0].y = -9000;
    hold(q, 0, () => q.falls > falls, 600);
    expect(stageOf(q)).toBe(1);
    expect(stageOf(create(meadows))).toBe(0);
  });
  it('does not make those grow twice who had walked past that place before', () => {
    const old = { baba: 5, grains: [], feathers: [], done: ['won'], purse: 0, falls: 0, ticks: 0 },
      q = create(meadows, old);
    expect(q.done.has(GROWN)).toBe(true);
    expect(stageOf(q)).toBe(1);
    expect(stageOf(create(meadows, { ...old, baba: 2, done: [] }))).toBe(0);
  });
  it('never makes anybody grow by the button', () => {
    for (const hero of HEROES) {
      const q = near(hero);
      q.w.f[0].x = q.firm = 236000;
      q.w.f[0].meter = 1000;
      hold(q, 0, () => false, 5);
      hold(q, 256, () => false, 60);
      expect(stageOf(q), hero).toBe(0);
    }
  });
  it('gives everybody words of his own for every turn', () => {
    const all = HEROES.flatMap((h) => TURNS[h].flatMap((t) => [t.cry, t.vow]));
    expect(new Set(all).size).toBe(HEROES.length * 6);
    for (const t of all) expect(t.length, t).toBeLessThan(62);
    for (const h of HEROES) expect(DEX[h].stages).toHaveLength(4);
  });
});
