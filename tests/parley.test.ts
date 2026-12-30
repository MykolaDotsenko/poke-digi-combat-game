import { describe, expect, it } from 'vitest';
import { Parley } from '../src/render/parley';
import { mannerOf } from '../src/render/manner';
import { Shape, grounded } from '../src/render/body';
import { createWorld } from '../src/sim/world';
import { CAST, isBoss } from '../src/sim/types';

const HEROES = CAST.filter((c) => !isBoss(c) && c !== 'morana');

const talk = (c: (typeof HEROES)[number]) => createWorld(c, c).f[0];
const run = (p: Parley, f: ReturnType<typeof talk>, ticks: number, open = 0.5) => {
  for (let i = 0; i < ticks; i++) p.tick(1, f, open);
};
describe('the word before a fight', () => {
  it.each(HEROES)('%s shows a gesture first, then puts the guard down, and takes it up again', (c) => {
    const p = new Parley(),
      f = talk(c);
    run(p, f, 30);
    expect(p.k).toBe(0);
    p.on = true;
    run(p, f, 10);
    expect(p.k).toBe(0);
    run(p, f, 40);
    expect(p.k).toBe(1);
    p.on = false;
    run(p, f, 20);
    expect(p.k).toBe(0);
  });
  it.each(HEROES)('%s keeps the jaw for the words and never throws a hand over the face', (c) => {
    const p = new Parley(),
      f = talk(c),
      s = new Shape();
    p.on = true;
    run(p, f, 60, 1);
    s.jaw = -40;
    s.squint = 1;
    p.shape(f, 1, s);
    expect(s.jaw).toBeCloseTo(0);
    expect(s.squint).toBeCloseTo(0);
    const { hold = [], beat } = mannerOf(c).speaks!;
    for (const arm of [
      [4, 5],
      [7, 8],
    ]) {
      const up = [...hold, ...beat].filter(([j]) => arm.includes(j)).reduce((n, [, a]) => n + a, 0);
      expect(up).toBeLessThan(115);
    }
  });
  it('a body that has nothing to say is left alone', () => {
    const p = new Parley(),
      s = new Shape(),
      f = talk('perun');
    s.jaw = -40;
    run(p, f, 60);
    p.shape(f, 1, s);
    expect(s.jaw).toBe(-40);
  });
  it('what the other one does meanwhile does not move the hands of the speaker', () => {
    const p = new Parley(),
      f = talk('medobir'),
      shape = () => {
        const s = new Shape();
        p.shape(f, 1, s);
        return s.q.flatMap((q) => q.toArray());
      };
    p.on = true;
    run(p, f, 60);
    const before = shape();
    grounded(mannerOf('perun').poses.guard);
    expect(shape()).toEqual(before);
  });
});
