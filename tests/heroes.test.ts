import { afterEach, describe, expect, it, vi } from 'vitest';
import { GIFTS, HEROES, create, isHero, resume, rival, settle, step, type HeroId, type Quest } from '../src/quest';
import { DASH, L, R, SPECIAL, U } from '../src/sim/types';
import { SCRIPTS } from '../src/tale/quest/book';
import { walker } from './walker';

const LEVELS = SCRIPTS.map((s) => s.level);
/** Alone in the meadows, on his feet. */
function alone(hero: HeroId) {
  const q = create(LEVELS[0], undefined, hero);
  for (const t of q.level.triggers) q.done.add(t.id);
  q.foes = [];
  hold(q, 0, 20);
  return q;
}
/** Keeps the buttons down and answers with everything that has happened meanwhile. */
function hold(q: Quest, buttons: number, ticks: number) {
  const seen: Quest['events'] = [];
  for (let i = 0; i < ticks; i++) {
    step(q, buttons);
    seen.push(...q.events);
  }
  return seen;
}
/** From the first press of a jump until he stands again. */
function fly(q: Quest, press: (t: number) => number) {
  let ticks = 0;
  do {
    step(q, press(ticks));
    ticks++;
  } while (ticks < 400 && (ticks < 12 || q.w.f[0].y > 0));
  return ticks;
}

describe.each(LEVELS.map((level) => [level.id, level] as const))('%s', (_, level) => {
  it.each(HEROES)('can be walked from end to end by %s', (hero) => {
    const q = create(level, undefined, hero),
      press = walker();
    for (let i = 0; i < 90000 && q.phase !== 'done'; i++) {
      step(q, press(q));
      if (q.phase === 'talk') resume(q);
      if (q.phase === 'duel') settle(q, true);
    }
    expect(q.phase, `stands at ${q.w.f[0].x / 1000}`).toBe('done');
    expect(q.done.has(level.boss)).toBe(true);
    expect(q.falls).toBeLessThan(6);
  });
  it('sets nobody against himself', () => {
    for (const hero of HEROES) expect(rival(level, hero)).not.toBe(hero);
  });
});

describe('what each of them brings along', () => {
  it('lets everybody call, and the call rings', () => {
    for (const hero of HEROES) {
      const q = alone(hero),
        seen = [...hold(q, SPECIAL, 2), ...hold(q, 0, 60)];
      expect(
        seen.filter((e) => e.type === (hero === 'siroman' ? 'howl' : 'hail')),
        hero,
      ).toHaveLength(1);
      expect(q.echo, hero).toBeGreaterThan(0);
    }
  });
  it('lets Mys hang on her tail when the jump is pressed again in the air', () => {
    const again = (t: number) => (t < 14 ? U : t < 18 ? 0 : U);
    const once = fly(alone('mys'), (t) => (t < 14 ? U : 0)),
      sails = fly(alone('mys'), again);
    expect(sails).toBeGreaterThan(once + 15);
    expect(fly(alone('zivra'), again)).toBeLessThan(sails);
  });
  it('does not let her hang there from the first press', () => {
    const q = alone('mys');
    fly(q, () => U);
    expect(q.sail).toBe(false);
  });
  it('gives Perun one more step on thunder, and only one', () => {
    const q = alone('perun'),
      seen: Quest['events'] = [];
    fly(q, (t) => {
      seen.push(...q.events);
      return t < 12 || (t > 16 && t % 6 < 3) ? U : 0;
    });
    expect(seen.filter((e) => e.type === 'stair')).toHaveLength(1);
  });
  it('gives Zivra two dashes in one flight and the others one', () => {
    const count = (hero: HeroId) => {
      const q = alone(hero);
      let n = 0;
      fly(q, (t) => {
        n += q.w.events.filter((e) => e.type === 'dash').length;
        return R | (t < 12 ? U : t % 16 === 0 ? DASH : 0);
      });
      return n;
    };
    expect(count('zivra')).toBe(2);
    for (const hero of ['siroman', 'mys', 'perun'] as const) expect(count(hero), hero).toBe(1);
  });
  it('runs as fast as his gift says, both ways', () => {
    for (const hero of HEROES) {
      const q = alone(hero);
      hold(q, R, 40);
      expect(q.w.f[0].vx, hero).toBe(GIFTS[hero].run);
      hold(q, L, 60);
      expect(q.w.f[0].vx, hero).toBeGreaterThanOrEqual(-GIFTS[hero].run);
    }
  });
  it('knows who may go', () => {
    expect(isHero('mys')).toBe(true);
    expect(isHero('veles')).toBe(false);
  });
});

describe('what was saved', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });
  it('keeps the way the wolf had walked before the others came', async () => {
    const old = { baba: 3, grains: [], feathers: [], done: [], purse: 5, falls: 1, ticks: 900, whole: true, ends: ['seat'] };
    const held = JSON.stringify({ quest: { vyrii: old, 'mys/meadows': { ...old, baba: 1 } } });
    vi.stubGlobal('localStorage', { getItem: () => held, setItem() {} });
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.resetModules();
    const { cfg } = await import('../src/app/settings');
    expect(cfg.quest['siroman/vyrii']).toEqual(old);
    expect(cfg.quest['mys/meadows'].baba).toBe(1);
    expect(cfg.quest.vyrii).toBeUndefined();
  });
});
