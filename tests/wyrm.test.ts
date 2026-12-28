import { describe, expect, it } from 'vitest';
import { settles } from '../src/sim/hunger';
import { tame, type Deed } from '../src/sim/giant';
import { LETTERS, NIGHT, SILENT, bared, gulping, wyrmOf } from '../src/sim/wyrm';
import { createWorld, step } from '../src/sim/world';
import { CAST, D, DASH, HEAVY, L, LIGHT, SPECIAL, U, type CharId, type World } from '../src/sim/types';
import { ARENAS, COMMON } from '../src/lands';
import { chapterOf, chaptersOf, foeOf, open as opened } from '../src/tale';
import { voiceOf } from '../src/audio/voice';
import { deeds } from '../src/kin/wyrm/show';
import { DEEDS, gnawed } from '../src/app/names';
import { Angler } from './angler';

const mind = (w: World) => wyrmOf(w)!;
const ring = (me: CharId = 'zivra', level: 0 | 1 | 2 = 1, seed = 5, fixed: 0 | 1 = 0) => {
  const w = createWorld(me, 'nenaid', { seed, boss: level, wins: 1, mods: [{}, { fixed, ...(fixed ? { hp: 75 } : {}) }] });
  for (let i = 0; i < 700 && !(w.phase === 'fight' && w.f[1].state === 'idle'); i++) step(w, 0, 0);
  expect(w.phase).toBe('fight');
  mind(w).wait = 1e6;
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
/** Puts the head whose turn it is into a move, `gap` away from the player. */
const act = (w: World, move: string, gap = 1700, y = 0) => {
  mind(w).side = 1;
  Object.assign(w.f[0], { x: -gap / 2, y: 0, state: 'idle', t: 0 });
  Object.assign(w.f[1], { x: gap / 2, y, facing: -1, state: 'attack', move, t: 0, touched: false });
};
const hit = (i: number) => (i < 2 ? HEAVY : 0);

describe('The serpent with three hungers', () => {
  it('hardly feels a blow on the scales; a neck in the stone feels all of it', () => {
    const [scales, sore] = [false, true].map((stuck) => {
      const w = ring();
      act(w, stuck ? 'stuck' : 'yield');
      if (!stuck) Object.assign(w.f[1], { state: 'idle', move: '' });
      const hp = w.f[1].hp,
        seen = play(w, 34, (i) => (stuck ? hit(i - 6) : hit(i)));
      if (!stuck) expect(seen).toContain('scale');
      return hp - w.f[1].hp;
    });
    expect(scales).toBeGreaterThan(0);
    expect(sore).toBeGreaterThan(scales * 3);
  });
  it('eats the song: while it is gone no string of blows holds together, and it comes back', () => {
    const w = ring();
    act(w, 'gasp', 9000);
    expect(play(w, 120)).toContain('mute');
    expect(mind(w).mute).toBeGreaterThan(SILENT - 60);
    w.f[0].hp = 900;
    expect(play(w, SILENT + 5)).toContain('song');
  });
  it('chokes when somebody gets at the throat while it swallows', () => {
    const w = ring('perun');
    mind(w).head = 0;
    act(w, 'gasp', 1500, 200);
    w.f[1].t = 40;
    const seen = play(
      w,
      110,
      (i) => (i % 26 < 2 ? HEAVY : 0),
      () => w.f[1].state === 'hit',
    );
    expect(seen).toContain('choke');
    expect(bared(w.f[1])).toBe(true);
    expect(mind(w).mute).toBe(0);
  });
  it('bites letters out of a name; without a name the element does not hear, and a heavy blow brings them home', () => {
    const w = ring();
    mind(w).lost = LETTERS;
    w.f[0].x = -3000;
    play(w, 80, (i) => (i < 2 ? SPECIAL : 0));
    expect(w.shots.some((s) => s.owner === 0)).toBe(false);
    act(w, 'stuck');
    const seen = play(w, 40, (i) => hit(i - 6));
    expect(seen).toContain('letter');
    expect(mind(w).lost).toBe(LETTERS - 1);
  });
  it('is ducked when the tongue comes', () => {
    const lost = [0, D].map((b) => {
      const w = ring();
      act(w, 'lick', 3000, 800);
      w.f[0].state = b ? 'crouch' : 'idle';
      const hp = w.f[0].hp;
      play(w, 60, () => b);
      return hp - w.f[0].hp;
    });
    expect(lost[0]).toBeGreaterThan(0);
    expect(lost[1]).toBe(0);
  });
  it('swallows the light, and strength runs out until an element shines at him', () => {
    const w = ring();
    w.f[0].meter = 900;
    mind(w).dark = NIGHT;
    w.f[0].x = -1700;
    play(w, 100);
    expect(w.f[0].meter).toBeLessThan(900);
    const before = mind(w).dark;
    act(w, 'stuck', 1700);
    w.f[1].t = 10;
    play(w, 40, (i) => (i < 2 ? SPECIAL : 0));
    expect(mind(w).dark).toBeLessThan(before - 100);
  });
  it('sticks in the stone when the shadow is empty, and does not when somebody stood in it', () => {
    for (const away of [true, false]) {
      const w = ring();
      act(w, 'slam', 0, 1600);
      const seen = play(w, 100, (i) => {
        if (away && i === 44) w.f[0].x += 1700;
        return 0;
      });
      expect(seen.includes('crash')).toBe(away);
    }
  });
  it('gives everybody an eighth of a second to notice the shadow, and then time to leap out of the shadow', () => {
    for (const me of CAST) {
      const w = ring(me);
      act(w, 'slam', 0, 1600);
      const hp = w.f[0].hp;
      let n = 0;
      play(w, 100, () => (w.f[1].move === 'slam' && w.f[1].t > settles(w.f[0]) + 7 ? L | (n++ % 6 < 2 ? DASH : 0) : 0));
      expect(w.f[0].hp, me).toBe(hp);
    }
  });
  it('is jumped over when the whole neck comes along the floor', () => {
    const lost = [false, true].map((jumps) => {
      const w = ring();
      act(w, 'sweep', 0);
      w.f[0].x = 0;
      const hp = w.f[0].hp;
      play(w, 130, () => {
        const way = w.f[1].x - w.f[0].x;
        return jumps && w.f[1].t > 46 && way < 3300 && way > 0 && w.f[0].y === 0 ? U : 0;
      });
      return hp - w.f[0].hp;
    });
    expect(lost[0]).toBeGreaterThan(0);
    expect(lost[1]).toBe(0);
  });
  it('loses no head: the beaten one is chained, and the next one comes hungrier', () => {
    const w = ring(),
      power = w.f[1].mods.power;
    mind(w).heads[0].hp = 2;
    act(w, 'stuck');
    const seen = play(
      w,
      400,
      (i) => hit(i - 6),
      () => mind(w).head !== 0 && w.f[1].state === 'attack',
    );
    expect(seen).toContain('bound');
    expect(mind(w).heads.map((h) => h.held)).toEqual([true, false, false]);
    expect(w.f[1].mods.power).toBeGreaterThan(power);
    expect(w.phase).toBe('fight');
  });
  it('cannot be thrown', () => {
    const w = ring();
    act(w, 'stuck', 1100);
    const hp = w.f[1].hp;
    play(w, 40, (i) => (i < 2 ? LIGHT | HEAVY : 0));
    expect(w.f[1].state).toBe('attack');
    expect(hp - w.f[1].hp).toBeLessThan(200);
  });
  it('tries to leave twice in harness, and twice somebody holds the tail', () => {
    const w = ring('zivra', 1, 5, 1),
      seen: Deed[] = [];
    for (const part of [0.6, 0.3]) {
      Object.assign(w.f[1], { state: 'idle', move: '', hp: Math.trunc(w.f[1].hp * part) });
      mind(w).wait = 0;
      w.f[0].hp = 900;
      seen.push(...play(w, 300, undefined, () => w.f[1].move === 'yank' && bared(w.f[1])));
      expect(w.f[1].move).toBe('yank');
    }
    expect(seen.filter((d) => d === 'held')).toHaveLength(2);
  });
  it('ends without a last blow: two letters less, and he sleeps', () => {
    for (const touch of [true, false]) {
      const w = ring('mys', 1, 5, 1);
      w.f[1].hp = 3;
      act(w, 'stuck');
      const seen = play(
        w,
        1500,
        (i) => (i < 12 ? hit(i - 6) : touch && i % 30 < 2 ? LIGHT : 0),
        () => w.phase === 'ko',
      );
      expect(seen).toEqual(expect.arrayContaining(['yield', 'unname', 'doze']));
      expect(w.winner).toBe(0);
      expect(tame(w)).toBe(true);
    }
  });
  it('looks at nobody who only stands there: that fight is lost', () => {
    const w = ring('medobir', 1);
    mind(w).wait = 0;
    play(w, 12000, undefined, () => w.phase === 'end');
    expect(w.winner).toBe(1);
  });
  it('happens the same way twice', () => {
    const end = () => {
      const w = createWorld('tykhovii', 'nenaid', { seed: 77, boss: 2, wins: 1 }),
        h = new Angler(14, 9, 3);
      for (let i = 0; i < 3000 && w.phase !== 'end'; i++) step(w, h.think(w), 0);
      return JSON.stringify([w.f, mind(w), w.tick]);
    };
    expect(end()).toBe(end());
  });
  it('is seen and heard in everything he does', () => {
    const all = Object.keys({
      ...{ come: 0, bound: 0, scale: 0, choke: 0, mute: 0, song: 0, nibble: 0, letter: 0, nameless: 0, dusk: 0, dawn: 0 },
      ...{ shade: 0, land: 0, flee: 0, held: 0, yield: 0, unname: 0, doze: 0, crash: 0, shrug: 0 },
    } satisfies Partial<Record<Deed, 0>>) as Deed[];
    for (const d of all) {
      expect(deeds[d], d).toBeTypeOf('function');
      expect(voiceOf('nenaid').sounds[d], d).toBeTypeOf('function');
    }
    expect(DEEDS.held?.[0]).toBe(0);
  });
  it('shows a name with fewer letters after every bite, never an empty one before the last', () => {
    for (const name of ['Мись', 'Зівра', 'Вихлуна', 'Білий Громокрил']) {
      const left = [0, 1, 2, 3, 4].map((n) => [...gnawed(name, n)].filter((c) => /\p{L}/u.test(c)).length);
      expect(left[0]).toBe([...name].filter((c) => /\p{L}/u.test(c)).length);
      for (let n = 1; n < 5; n++) expect(left[n]).toBeLessThanOrEqual(left[n - 1]);
      expect(left[1]).toBeLessThan(left[0]);
      expect(left[3]).toBeGreaterThan(0);
      expect(left[4]).toBe(0);
    }
  });
  it('waits behind the wheel of the year, on a stone nobody gets onto by accident', () => {
    expect(COMMON).not.toContain('mezha');
    expect(ARENAS.mezha.deep).toBe('nenaid');
    for (const me of CAST) {
      const c = chaptersOf(me).find((x) => x.id === 'nenaid')!;
      expect(opened(me, c, [])).toBe(false);
      expect(opened(me, c, [`${me}/wheel`])).toBe(true);
      expect(c.trials.map((t) => foeOf(me, t))).toEqual(['nenaid', 'nenaid']);
    }
    expect(chapterOf('zivra', 'nenaid').film!.length).toBeGreaterThan(2);
  });
  it('opens his throat only while he swallows', () => {
    const w = ring();
    act(w, 'dusk', 2300);
    w.f[1].t = 40;
    expect(gulping(w.f[1])).toBe(true);
    act(w, 'lunge', 2300);
    expect(gulping(w.f[1])).toBe(false);
  });
});

describe.each(CAST.map((c) => [c]))('Against the serpent, %s', (me) => {
  it.each([
    [0, 0],
    [1, 0],
    [1, 1],
    [2, 1],
  ] as const)('can win at level %i, part %i', (level, fixed) => {
    let won = 0;
    for (const s of [3, 11, 29, 41]) {
      const w = createWorld(me, 'nenaid', { seed: s, boss: level, wins: 1, mods: [{}, { fixed, ...(fixed ? { hp: 75 } : {}) }] }),
        h = new Angler(14, s * 31, [1, 2, 2][level]);
      for (let i = 0; i < 26000 && w.phase !== 'end'; i++) step(w, h.think(w), 0);
      expect(w.phase).toBe('end');
      if (!w.winner && ++won) break;
    }
    expect(won).toBe(1);
  });
});
