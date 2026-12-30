import { describe, expect, it } from 'vitest';
import { Triumph, closeup } from '../src/render/triumph';
import { createWorld } from '../src/sim/world';

const ended = () => Object.assign(createWorld('perun', 'zivra'), { phase: 'end', winner: 1 });

describe('the word of the winner', () => {
  it('belongs to the winner, and only for his time', () => {
    const t = new Triumph(),
      w = ended();
    expect(t.now).toBeNull();
    expect(t.at).toBe(-1);
    t.begin(w, 100);
    t.tick(w, 50);
    expect(t.now).toEqual({ who: 1, k: 0.5 });
    t.tick(w, 500);
    expect(t.now?.k).toBe(1);
    t.over();
    expect(t.now).toBeNull();
  });
  it('is over with the next fight', () => {
    const t = new Triumph();
    t.begin(ended(), 100);
    t.tick(createWorld('perun', 'zivra'), 1);
    expect(t.now).toBeNull();
  });
  it.each([
    ['cub', 0.6, 0.85],
    ['fighter', 1, 2.03],
    ['divine', 1.15, 2.2],
  ] as const)('the camera comes up to the face of a %s and keeps it in the picture', (_n, size, y) => {
    for (const facing of [1, -1] as const)
      for (const tall of [false, true]) {
        const mouth = { x: 0.4 * facing, y },
          far = closeup(0, facing, 0, mouth, size, tall),
          near = closeup(1, facing, 0, mouth, size, tall);
        expect(near.z).toBeLessThan(far.z);
        expect(Math.sign(near.turn)).toBe(facing);
        expect(Math.abs(near.y - mouth.y)).toBeLessThan(0.12 * near.z);
        expect(Math.abs(near.x - mouth.x)).toBeLessThan(0.15);
      }
  });
});
