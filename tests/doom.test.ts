import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { CAST, GUARD, HEAVY, LIGHT, SURGE, type CharId, type GameEvent, type World } from '../src/sim/types';
import { createWorld, step, type Setup } from '../src/sim/world';
import { BEASTS } from '../src/cast';
import { OFFER, TOLLS, doomed, judging } from '../src/sim/doom';
import { Ai } from '../src/sim/ai';
import { STAGE } from '../src/sim/constants';
import { fateOf } from '../src/render/doom';
import { gestures } from '../src/duets/gestures';
import { EASE } from '../src/render/poses';
import { TOLL } from '../src/audio/toll';

/** The last blow is about to fall: one more light strike ends the match. */
function brink(a: CharId, b: CharId, o: Setup = {}, by: 0 | 1 = 0) {
  const w = createWorld(a, b, { doom: true, ...o });
  w.phase = 'fight';
  w.f[by].rounds = w.wins - 1;
  w.f[1 - by].hp = 1;
  w.f[0].x = -400;
  w.f[1].x = 400;
  return w;
}
/** Goes on until `end`, and collects what happened. */
function on(w: World, end: (w: World) => boolean, press: (w: World) => [number, number] = () => [0, 0], most = 1500) {
  const seen: GameEvent[] = [];
  for (let i = 0; i < most; i++) {
    step(w, ...press(w));
    seen.push(...w.events);
    if (end(w)) return seen;
  }
  throw new Error(`still ${w.phase} ${w.doom?.stage}`);
}
const strike = (by: 0 | 1) => (w: World) =>
  (w.phase === 'fight' && w.f[by].state === 'idle' ? (by ? [0, LIGHT] : [LIGHT, 0]) : [0, 0]) as [number, number];
const offered = (w: World) => w.doom?.stage === 'offer';
const press = (by: 0 | 1, bit: number) => {
  let n = 0;
  return () => (++n % 40 === 39 ? (by ? [0, bit] : [bit, 0]) : [0, 0]) as [number, number];
};
const count = (e: GameEvent[], type: string) => e.filter((x) => x.type === type).length;

describe('the sentence', () => {
  it('lets the beaten one get up and waits for the winner', () => {
    const w = brink('zivra', 'kordrak'),
      seen = on(w, offered, strike(0));
    expect(count(seen, 'ko')).toBe(1);
    expect(count(seen, 'judge')).toBe(1);
    expect(w.f[1].state).toBe('hit');
    expect(w.f[1].hp).toBe(0);
    expect(w.phase).toBe('ko');
  });
  it('is passed with one button, whichever side has won', () => {
    for (const by of [0, 1] as const) {
      const w = brink('zivra', 'kordrak', {}, by);
      on(w, offered, strike(by));
      const seen = on(w, (q) => q.phase === 'end', press(by, SURGE));
      expect([count(seen, 'doom'), count(seen, 'doomed'), count(seen, 'spare'), count(seen, 'matchEnd')]).toEqual([1, 1, 0, 1]);
      expect(w.doom!.stage).toBe('done');
      expect(w.winner).toBe(by);
    }
  });
  it('is not passed for somebody who only hammers the buttons, and the loser has no say in it', () => {
    const w = brink('zivra', 'kordrak');
    on(w, offered, strike(0));
    let n = 0;
    const seen = on(
      w,
      (q) => q.phase === 'end',
      () => (++n % 2 ? [LIGHT | HEAVY, SURGE | GUARD] : [0, 0]),
    );
    expect([count(seen, 'doom'), count(seen, 'spare')]).toEqual([0, 1]);
  });
  it('gives way to mercy: at once on request, by itself when the time is up', () => {
    for (const bit of [GUARD, 0]) {
      const w = brink('mokosha', 'veles');
      on(w, offered, strike(0));
      let ticks = 0;
      const seen = on(w, (q) => (ticks++, q.phase === 'end'), press(0, bit));
      expect(count(seen, 'spare')).toBe(1);
      expect(w.f[1].state).toBe('ko');
      if (bit) expect(ticks).toBeLessThan(OFFER);
      else expect(ticks).toBeGreaterThan(OFFER);
    }
  });
  it('does not answer to a button that was held since the last blow', () => {
    const w = brink('zivra', 'kordrak');
    on(w, offered, (q) => (q.phase === 'fight' ? strike(0)(q) : [SURGE, 0]));
    on(
      w,
      (q) => q.doom!.t > 60,
      () => [SURGE, 0],
    );
    expect(w.doom!.stage).toBe('offer');
  });
  it('belongs to the last round only, not to time, not to a duel without it', () => {
    const first = brink('zivra', 'kordrak');
    first.f[0].rounds = 0;
    on(first, (w) => w.phase === 'ko', strike(0));
    expect(judging(first)).toBe(false);
    const late = brink('zivra', 'kordrak');
    late.f[1].hp = 40;
    late.clock = 2;
    on(late, (w) => w.phase === 'ko');
    expect(late.winner).toBe(0);
    expect(judging(late)).toBe(false);
    const plain = brink('zivra', 'kordrak', { doom: false });
    on(plain, (w) => w.phase === 'ko', strike(0));
    expect(plain.doom).toBeUndefined();
    const boss = createWorld('zivra', 'nadrohryz', { boss: 1, doom: true } as Setup);
    expect(boss.doom).toBeUndefined();
  });
  it('has room for its scene at both edges', () => {
    for (const c of CAST)
      for (const at of [-STAGE, STAGE]) {
        const w = brink(c, 'zivra');
        on(w, offered, strike(0));
        w.f[0].x = Math.max(-STAGE, Math.min(STAGE, at + (at < 0 ? 700 : -700)));
        w.f[1].x = at;
        on(w, () => doomed(w) >= 0, press(0, SURGE));
        expect(Math.abs(Math.abs(w.f[0].x - w.f[1].x) - BEASTS[c].doom!.gap)).toBeLessThan(3);
        for (const f of w.f) expect(Math.abs(f.x)).toBeLessThanOrEqual(STAGE);
      }
  });
  it('burns out no form while it lasts', () => {
    const w = brink('zivra', 'kordrak');
    for (const f of w.f) Object.assign(f, { form: 1, surge: 200 });
    on(w, offered, strike(0));
    on(w, (q) => q.doom!.stage === 'done', press(0, SURGE));
    expect(w.f.map((f) => f.form)).toEqual([1, 1]);
  });
  it('is passed by the machine sometimes, and mercy is shown sometimes', () => {
    const ends = new Set<string>();
    for (let seed = 1; seed < 24; seed++) {
      const w = brink('zivra', 'kordrak', { seed }, 1),
        ai = new Ai(1, 1, seed);
      on(w, offered, strike(1));
      on(
        w,
        (q) => q.phase === 'end',
        (q) => [0, ai.think(q)],
      );
      ends.add(w.doom!.stage);
    }
    expect([...ends].sort()).toEqual(['done', 'spared']);
  });
  it('runs the same way twice', () => {
    const run = () => {
      const w = brink('siroman', 'mys', { seed: 9 });
      on(w, offered, strike(0));
      on(w, (q) => q.phase === 'end', press(0, SURGE));
      return JSON.stringify(w);
    };
    expect(run()).toBe(run());
  });
});

describe('the scenes', () => {
  it('stand for every fighter, each with a name and a matter of its own', () => {
    expect(new Set(CAST.map((c) => BEASTS[c].doom!.name)).size).toBe(CAST.length);
    expect(new Set(CAST.map((c) => fateOf(c)!.matter)).size).toBe(CAST.length);
  });
  it.each(CAST.map((c) => [c]))('%s: goes from start to end in order', (c) => {
    const { time, beats, gap } = BEASTS[c].doom!,
      f = fateOf(c)!,
      g = gestures(EASE);
    expect(f.when[0]).toBeLessThan(f.when[1]);
    expect(f.when[1]).toBeLessThan(f.away);
    // the spark needs a while to get home
    expect(time - f.away).toBeGreaterThan(55);
    expect(gap).toBeGreaterThan(1200);
    beats.forEach(([at, what], i) => {
      expect(TOLLS).toContain(what);
      expect(at).toBeGreaterThan(i ? beats[i - 1][0] : 0);
      expect(at).toBeLessThan(time);
    });
    expect(beats.at(-1)![1]).toBe('home');
    const { keys, mood, sounds } = f.winner(g);
    keys.forEach(([at], i) => expect(at).toBeGreaterThan(i ? keys[i - 1][0] : -1));
    expect(keys[0][1]).toBe(g.ease);
    expect(keys.at(-1)![1]).toBe(g.ease);
    expect(keys.at(-1)![0]).toBeLessThanOrEqual(time);
    expect(mood[0][0]).toBe(0);
    for (const [at] of sounds) expect(at).toBeLessThan(time);
    if (f.shape) for (let t = 0; t <= f.away; t++) for (const v of Object.values(f.shape(t))) expect(Number.isFinite(v)).toBe(true);
  });
  it('have a sound for every cue', () => {
    let n = 0;
    const count = () => void n++,
      desk = { tone: count, air: count, hiss: count, cry: count, shout: count };
    for (const t of TOLLS) {
      n = 0;
      TOLL[t](desk);
      expect(n, t).toBeGreaterThan(0);
    }
  });
});

it('no two animations of the page share a name: the later one would silently replace the first', () => {
  const names = readdirSync('src/ui')
    .filter((f) => f.endsWith('.css'))
    .flatMap((f) => [...readFileSync(`src/ui/${f}`, 'utf8').matchAll(/@keyframes ([\w-]+)/g)].map((m) => m[1]));
  expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
});
