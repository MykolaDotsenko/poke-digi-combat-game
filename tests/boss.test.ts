import { describe, expect, it } from 'vitest';
import { below, FULL, open, type Deed, type Mole } from '../src/sim/giant';
import { createWorld, step } from '../src/sim/world';
import { CAST, D, GUARD, HEAVY, L, LIGHT, R, SPECIAL, type CharId, type World } from '../src/sim/types';
import { ARENAS, COMMON } from '../src/lands';
import { chaptersOf, open as opened } from '../src/tale';
import { voiceOf } from '../src/audio/voice';
import { deeds } from '../src/kin/mole/show';
import { Hunter } from './hunter';
import { BEASTS } from '../src/cast';
import { existsSync } from 'node:fs';

const mind = (w: World) => w.boss as Mole;
const ring = (me: CharId = 'zivra', level: 0 | 1 | 2 = 1, seed = 5, fixed: 0 | 1 | 2 = 0) => {
  const w = createWorld(me, 'nadrohryz', { seed, boss: level, wins: 1, mods: [{}, { fixed }] });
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
  mind(w).wait = 1e6;
  mind(w).since = 0;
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
    expect(mind(w).belly).toBeGreaterThan(0);
    const before = mind(w).belly,
      left = w.f[1].hp;
    w.f[0].x = -2500;
    const seen = play(w, 90, (i) => (i < 2 ? SPECIAL : 0));
    expect(seen).toContain('gulp');
    expect(w.f[1].hp).toBe(left);
    expect(mind(w).belly).toBeGreaterThan(before);
  });
  it('overeats when fed without a pause, and then every blow counts', () => {
    const w = ring();
    calm(w);
    mind(w).belly = FULL - 10;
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
    expect(mind(w).belly).toBe(0);
  });
  it('digests what he gets in small portions and grows stronger', () => {
    const w = ring();
    calm(w);
    mind(w).belly = 900;
    const power = w.f[1].mods.power,
      seen = play(w, 900, () => {
        calm(w);
        return 0;
      });
    expect(seen).toContain('grow');
    expect(mind(w).belly).toBeLessThan(900);
    expect(w.f[1].mods.power).toBeGreaterThan(power);
  });
  it('is blind: he strikes where he last heard a step', () => {
    const w = ring();
    calm(w);
    play(w, 60, () => L);
    const heard = mind(w).heard;
    expect(Math.abs(heard - w.f[0].x)).toBeLessThan(700);
    // moved without a sound, he is looked for in the old place
    w.f[0].x = heard + 3000;
    play(w, 60);
    expect(mind(w).heard).toBe(heard);
    act(w, 'sink');
    w.f[0].x = -2600;
    mind(w).heard = 1900;
    play(w, 240, undefined, () => w.f[1].move === 'surface');
    expect(w.f[1].move).toBe('surface');
    expect(Math.abs(w.f[1].x - 1900)).toBeLessThan(900);
  });
  it('knocks three times when he hears nobody', () => {
    const w = ring();
    mind(w).wait = 0;
    mind(w).since = 1000;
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
      return JSON.stringify([w.f, mind(w), w.tick]);
    };
    expect(end()).toBe(end());
  });
  it('is seen and heard in everything he does', () => {
    const all = Object.keys({
      ...{ gulp: 0, grow: 0, glut: 0, hiccup: 0, belch: 0, shrug: 0, drain: 0, rap: 0, crash: 0, sink: 0, surface: 0 },
      ...{ tear: 0, loose: 0, plug: 0, spark: 0, arc: 0, crumble: 0, stone: 0, bonk: 0, sip: 0, sated: 0 },
      ...{ shed: 0, tap: 0, fed: 0, doze: 0 },
    } satisfies Partial<Record<Deed, 0>>) as Deed[];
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

describe('The one the old wires have caught', () => {
  const wired = (seed = 5) => ring('zivra', 1, seed, 1);
  it('hangs on three wires, and they drink most of what he is given', () => {
    const meal = [3, 0].map((cords) => {
      const w = wired();
      calm(w);
      Object.assign(mind(w), { cords, bare: 1e6 });
      Object.assign(w.f[0], { x: -1000 });
      Object.assign(w.f[1], { x: 900 });
      play(w, 40, (i) => (i < 2 ? HEAVY : 0));
      return mind(w).belly;
    });
    expect(meal[0]).toBeGreaterThan(0);
    expect(meal[0]).toBeLessThan(meal[1] * 0.5);
  });
  it('lights the floor before the current strikes there, and nowhere else', () => {
    const lost = (x: number) => {
      const w = wired();
      act(w, 'current');
      mind(w).heard = 0;
      w.f[1].x = 3400;
      w.f[0].x = x;
      play(w, 30);
      const spots = w.shots.filter((s) => s.move === 'current');
      expect(spots.length).toBeGreaterThan(2);
      expect(spots.every((s) => s.wait > 0)).toBe(true);
      const hp = w.f[0].hp;
      expect(play(w, 60)).toContain('arc');
      return hp - w.f[0].hp;
    };
    expect(lost(0)).toBeGreaterThan(0);
    expect(lost(780)).toBe(0);
  });
  it('loses one wire to a heavy blow while they are taut, but not to a light one', () => {
    for (const [button, left] of [
      [HEAVY, 2],
      [LIGHT, 3],
    ]) {
      const w = wired();
      act(w, 'current', 1900);
      const seen = play(w, 40, (i) => (i < 2 ? button : 0));
      expect(mind(w).cords).toBe(left);
      expect(seen.includes('tear')).toBe(left === 2);
    }
  });
  it('tears all of them against the wall, is open then, and reaches for new ones later', () => {
    const w = wired();
    act(w, 'rush');
    Object.assign(w.f[0], { x: 3500 });
    const seen = play(w, 240, undefined, () => mind(w).cords === 0);
    expect(seen).toContain('loose');
    play(w, 4);
    expect(open(w.f[1])).toBe(true);
    mind(w).wait = 30;
    const later = play(
      w,
      2400,
      () => GUARD,
      () => mind(w).cords === 3,
    );
    expect(later).toContain('plug');
  });
  it('lashes over whoever ducks', () => {
    const lost = [0, D].map((b) => {
      const w = wired();
      play(w, 10, () => b);
      act(w, 'lash');
      w.f[0].state = b ? 'crouch' : 'idle';
      const hp = w.f[0].hp;
      play(w, 50, () => b);
      return hp - w.f[0].hp;
    });
    expect(lost[0]).toBeGreaterThan(0);
    expect(lost[1]).toBe(0);
  });
});

describe('The first one who ever knocked', () => {
  const first = (me: CharId = 'zivra') => ring(me, 1, 5, 2);
  it('brings the ceiling down where he heard you', () => {
    const lost = (moves: boolean) => {
      const w = first();
      act(w, 'quake', 6000);
      mind(w).heard = w.f[0].x;
      play(w, 30);
      if (moves) w.f[0].x += 1500;
      const hp = w.f[0].hp;
      play(w, 45);
      return hp - w.f[0].hp;
    };
    expect(lost(false)).toBeGreaterThan(0);
    expect(lost(true)).toBe(0);
  });
  it('gets his own stone on the head when he is lured under it', () => {
    const w = first();
    act(w, 'quake', 2300);
    mind(w).heard = w.f[1].x - 1200;
    const seen = play(w, 90, undefined, () => open(w.f[1]));
    expect(seen).toContain('bonk');
    expect(open(w.f[1])).toBe(true);
  });
  it('heals at the Core, unless he is made to overeat there', () => {
    const w = first();
    act(w, 'gnaw', 5000);
    w.f[1].hp = 300;
    mind(w).belly = 0;
    expect(play(w, 260)).toContain('sated');
    expect(w.f[1].hp).toBeGreaterThan(300);
    const q = first();
    act(q, 'gnaw', 1900);
    mind(q).belly = 520;
    const seen = play(
      q,
      260,
      (i) => (i % 24 < 2 ? HEAVY : 0),
      () => q.f[1].move === 'gorge',
    );
    expect(seen).toContain('glut');
    expect(seen).not.toContain('sated');
  });
  const last = () => {
    const w = first();
    act(w, 'gorge', 1900);
    w.f[1].hp = 5;
    const seen = play(
      w,
      400,
      (i) => (i < 2 ? HEAVY : 0),
      () => mind(w).stage === 3 && w.f[1].state !== 'attack',
    );
    expect(seen).toContain('shed');
    expect(w.phase).toBe('fight');
    expect(w.f[1].form).toBe(-1);
    return w;
  };
  it('lets the light go home instead of falling, and the little one is fed with a single touch', () => {
    const w = last();
    w.f[0].x = w.f[1].x - 900;
    const seen = play(
      w,
      400,
      (i) => (i % 30 < 2 ? LIGHT : 0),
      () => w.phase !== 'fight',
    );
    expect(seen).toContain('fed');
    expect(seen).toContain('doze');
    expect(w.winner).toBe(0);
  });
  it('falls asleep beside whoever does not touch him, and hurts nobody', () => {
    const w = last(),
      hp = w.f[0].hp;
    const seen = play(w, 1800, undefined, () => w.phase !== 'fight');
    expect(seen).toContain('tap');
    expect(seen).toContain('doze');
    expect(w.f[0].hp).toBe(hp);
    expect(w.winner).toBe(0);
  });
});

describe('The chapter “Root”', () => {
  it('opens after the first meeting, with one fight for each of his later shapes', () => {
    for (const me of CAST) {
      const c = chaptersOf(me).find((x) => x.id === 'root')!,
        roads = CAST.map((q) => `${q}/road`);
      expect(opened(me, c, roads)).toBe(false);
      expect(opened(me, c, [...roads, `${me}/below`])).toBe(true);
      expect(c.trials.map((t) => [t.boss, t.mods?.fixed])).toEqual([
        [true, 1],
        [true, 2],
      ]);
    }
  });
  it('has a body for every shape of his', () => {
    const { body, nano, cub, divine } = BEASTS.nadrohryz.sculpt;
    for (const f of [body, nano, cub, divine]) expect(existsSync(`src/assets/models/${f}.glb.gz`), f).toBe(true);
  });
  it.each(CAST.map((me) => [me]))('can be walked to its end by %s', (me) => {
    for (const fixed of [1, 2] as const) {
      let won = 0;
      for (const seed of [3, 11]) {
        const w = ring(me, 0, seed, fixed),
          h = new Hunter(12, seed * 31, 1);
        for (let i = 0; i < 18000 && w.phase !== 'end'; i++) step(w, h.think(w), 0);
        expect(w.phase, `${me} ${fixed}`).toBe('end');
        if (w.winner === 0) won++;
      }
      expect(won, `${me} ${fixed}`).toBeGreaterThan(0);
    }
  });
});
