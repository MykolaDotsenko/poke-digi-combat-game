import { describe, expect, it } from 'vitest';
import { Chatter } from '../src/render/pup/chat';
import { mannersOf } from '../src/render/pup/moves';
import { KEYS, put, rest } from '../src/render/pup/pose';
import { CAST, isBoss } from '../src/sim/types';

const HEROES = CAST.filter((c) => !isBoss(c) && c !== 'morana');
const run = (c: Chatter, ticks: number, open = 0.5) => {
  for (let i = 0; i < ticks; i++) c.follow(1, 24, open);
};
describe('the young have the word', () => {
  it('waits for the roar, then the whole body talks, and it calms down again', () => {
    const c = new Chatter();
    c.on = true;
    run(c, 20);
    expect(c.k).toBe(0);
    run(c, 40);
    expect(c.k).toBe(1);
    c.on = false;
    run(c, 20);
    expect(c.k).toBe(0);
  });
  it.each(HEROES)('%s moves with a loud word and keeps mouth and eyes for the face', (name) => {
    const { chat, stand } = mannersOf(name),
      pose = (open: number) => {
        const c = new Chatter(),
          out = put(rest(), { ...stand, jaw: 1, shut: 1 });
        c.on = true;
        run(c, 90, open);
        c.shape(chat, stand, 1, out);
        return out;
      },
      low = pose(0),
      loud = pose(1);
    for (const p of [low, loud]) {
      for (const k of KEYS) expect(Number.isFinite(p[k])).toBe(true);
      expect(p.jaw).toBeCloseTo(0);
      expect(p.shut).toBeCloseTo(0);
      expect(p.sq).toBeGreaterThan(0.8);
      expect(p.sq).toBeLessThan(1.2);
      expect(Math.max(p.fr, p.fl)).toBeLessThan(100);
    }
    expect(KEYS.reduce((n, k) => n + Math.abs(loud[k] - low[k]), 0)).toBeGreaterThan(5);
  });
  it('no two kins talk in the same way', () => {
    const ways = HEROES.map((c) => JSON.stringify(mannersOf(c).chat(0.7, 0.4, 1)));
    expect(new Set(ways).size).toBe(HEROES.length);
  });
  it('a cub that is silent stands as it stood', () => {
    const c = new Chatter(),
      out = put(rest(), { jaw: 1, yaw: 7 });
    run(c, 50);
    c.shape(mannersOf('perun').chat, {}, 1, out);
    expect(out.jaw).toBe(1);
    expect(out.yaw).toBe(7);
  });
});
