import { describe, expect, it } from 'vitest';
import { below, FULL, open, type Deed } from '../src/sim/boss';
import { createWorld, step } from '../src/sim/world';
import { CAST, GUARD, HEAVY, L, LIGHT, R, SPECIAL, type CharId, type World } from '../src/sim/types';
import { ARENAS, COMMON } from '../src/lands';
import { chaptersOf, open as opened } from '../src/tale';
import { voiceOf } from '../src/audio/voice';
import { deeds } from '../src/kin/mole/show';
import { Hunter } from './hunter';

const ring = (me: CharId = 'zivra', level: 0 | 1 | 2 = 1, seed = 5) => {
  const w = createWorld(me, 'nadrohryz', { seed, boss: level, wins: 1 });
  for (let i = 0; i < 600 && w.phase !== 'fight'; i++) step(w, 0, 0);
  expect(w.phase).toBe('fight');
  return w;
};
/** Plays `n` ticks and answers what he did meanwhile. */
const play = (w: World, n: number, buttons: (i: number) => number = () => 0, until?: () => boolean) => {
  const seen: Deed[] = [];
  for (let i = 0; i < n && !until?.(); i++) {
    step(w, buttons(i), 0);
    for (const e of w.events) if (e.type === 'boss') seen.push(e.what);
  }
  return seen;
};
const calm = (w: World) => {
  w.boss!.wait = 1e6;
  w.boss!.since = 0;
};
/** Puts the giant into a move of his, `gap` away from the player. */
const act = (w: World, move: string, gap = 2300) => {
  Object.assign(w.f[0], { x: -gap / 2, state: 'idle', t: 0 });
  Object.assign(w.f[1], { x: gap / 2, facing: -1, state: 'attack', move, t: 0, touched: false });
  calm(w);
};

describe('The one from under the bottom', () => {
  it('hardly feels an ordinary blow, and swallows an element whole', () => {
    const w = ring();
    calm(w);
    Object.assign(w.f[0], { x: -1000 });
    Object.assign(w.f[1], { x: 900 });
    const hp = w.f[1].hp;
    play(w, 40, (i) => (i < 2 ? HEAVY : 0));
    const scratch = hp - w.f[1].hp;
    expect(scratch).toBeGreaterThan(0);
    expect(scratch).toBeLessThan(15);
    expect(w.boss!.belly).toBeGreaterThan(0);
    const before = w.boss!.belly,
      left = w.f[1].hp;
    w.f[0].x = -2500;
    const seen = play(w, 90, (i) => (i < 2 ? SPECIAL : 0));
    expect(seen).toContain('gulp');
    expect(w.f[1].hp).toBe(left);
    expect(w.boss!.belly).toBeGreaterThan(before);
  });
  it('overeats when fed without a pause, and then every blow counts', () => {
    const w = ring();
    calm(w);
    w.boss!.belly = FULL - 10;
    Object.assign(w.f[0], { x: -1000 });
    Object.assign(w.f[1], { x: 900 });
    const seen = play(
      w,
      60,
      (i) => (i < 2 ? HEAVY : 0),
      () => open(w.f[1]),
    );
    expect(seen).toContain('glut');
    play(w, 30);
    const hp = w.f[1].hp;
    play(w, 40, (i) => (i < 2 ? HEAVY : 0));
    expect(hp - w.f[1].hp).toBeGreaterThan(40); // on the hide the same blow leaves less than 15, see above
    // and it does not last: a belch, an empty belly
    const after = play(w, 400, () => GUARD);
    expect(after).toContain('belch');
    expect(w.boss!.belly).toBe(0);
  });
  it('digests what he gets in small portions and grows stronger', () => {
    const w = ring();
    calm(w);
    w.boss!.belly = 900;
    const power = w.f[1].mods.power,
      seen = play(w, 900, () => {
        calm(w);
        return 0;
      });
    expect(seen).toContain('grow');
    expect(w.boss!.belly).toBeLessThan(900);
    expect(w.f[1].mods.power).toBeGreaterThan(power);
  });
  it('is blind: he strikes where he last heard a step', () => {
    const w = ring();
    calm(w);
    play(w, 60, () => L);
    const heard = w.boss!.heard;
    expect(Math.abs(heard - w.f[0].x)).toBeLessThan(700);
    // moved without a sound, he is looked for in the old place
    w.f[0].x = heard + 3000;
    play(w, 60);
    expect(w.boss!.heard).toBe(heard);
    act(w, 'sink');
    w.f[0].x = -2600;
    w.boss!.heard = 1900;
    play(w, 240, undefined, () => w.f[1].move === 'surface');
    expect(w.f[1].move).toBe('surface');
    expect(Math.abs(w.f[1].x - 1900)).toBeLessThan(900);
  });
  it('knocks three times when he hears nobody', () => {
    const w = ring();
    w.boss!.wait = 0;
    w.boss!.since = 1000;
    Object.assign(w.f[0], { x: -3000 });
    Object.assign(w.f[1], { x: 0, facing: -1 });
    expect(play(w, 90).filter((d) => d === 'rap').length).toBe(3);
  });
  it('gets stuck in the wall when he runs past, and is open there', () => {
    const w = ring();
    act(w, 'rush');
    Object.assign(w.f[0], { x: 3500 }); // nobody in his way
    const seen = play(w, 240, undefined, () => w.f[1].move === 'stuck');
    expect(w.f[1].move).toBe('stuck');
    expect(seen).toContain('crash');
    expect(open(w.f[1])).toBe(true);
  });
  it('cannot be touched under the floor, lifted or thrown', () => {
    const w = ring();
    act(w, 'sink', 1900);
    play(w, 120, undefined, () => below(w.f[1]));
    const hp = w.f[1].hp;
    play(w, 14, (i) => (i < 2 ? LIGHT : 0));
    expect(w.f[1].hp).toBe(hp);
    const q = ring('kordrak');
    calm(q);
    Object.assign(q.f[0], { x: -700 });
    Object.assign(q.f[1], { x: 900 });
    const seen = play(q, 70, (i) => (i < 2 ? R | SPECIAL : 0));
    expect(q.f[1].state).not.toBe('thrown');
    expect(q.f[1].y).toBe(0);
    void seen;
  });
  it('drinks the light out of whoever he bites, less through a guard', () => {
    const lost = [0, GUARD].map((b) => {
      const w = ring();
      play(w, 12, () => b);
      act(w, 'bite');
      w.f[0].meter = 700;
      const seen = play(w, 60, () => b);
      expect(seen).toContain('drain');
      return 700 - w.f[0].meter;
    });
    expect(lost[0]).toBeGreaterThan(lost[1]);
  });
  it('can be beaten by each of the four, and beats those who only stand there', () => {
    for (const me of CAST) {
      let won = 0;
      for (const seed of [3, 11, 29]) {
        const w = ring(me, 0, seed),
          h = new Hunter(12, seed * 31, 1);
        for (let i = 0; i < 18000 && w.phase !== 'end'; i++) step(w, h.think(w), 0);
        expect(w.phase, me).toBe('end');
        if (w.winner === 0) won++;
      }
      expect(won, me).toBeGreaterThan(1);
      const w = ring(me);
      for (let i = 0; i < 18000 && w.phase !== 'end'; i++) step(w, 0, 0);
      expect(w.winner, me).toBe(1);
    }
  }, 60000);
  it('plays the same fight twice from the same seed', () => {
    const end = () => {
      const w = ring('tykhovii', 2, 77),
        h = new Hunter(14, 9, 3);
      for (let i = 0; i < 2500 && w.phase !== 'end'; i++) step(w, h.think(w), 0);
      return JSON.stringify([w.f, w.boss, w.tick]);
    };
    expect(end()).toBe(end());
  });
  it('is seen and heard in everything he does', () => {
    const all: Deed[] = ['gulp', 'grow', 'glut', 'hiccup', 'belch', 'shrug', 'drain', 'rap', 'crash', 'sink', 'surface'];
    for (const d of all) {
      expect(deeds[d], d).toBeTypeOf('function');
      expect(voiceOf('nadrohryz').sounds[d], d).toBeTypeOf('function');
    }
  });
  it('waits at the end of all four roads, in an arena nobody gets into by accident', () => {
    expect(COMMON).not.toContain('heart');
    expect(ARENAS.heart).toBeDefined();
    for (const me of CAST) {
      const c = chaptersOf(me).find((x) => x.id === 'below')!,
        roads = CAST.map((q) => `${q}/road`);
      expect(opened(me, c, roads.slice(1))).toBe(false);
      expect(opened(me, c, roads)).toBe(true);
    }
  });
});
