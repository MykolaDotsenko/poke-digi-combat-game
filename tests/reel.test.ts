import { describe, expect, it } from 'vitest';
import { REEL, due, glide, line } from '../src/tale/reel';
import { CHARS } from '../src/sim/chars';
import { CAST } from '../src/sim/types';
import { PLACES } from '../src/lands';

describe('the opening', () => {
  it('is short, and everybody who can be played has a shot of his own', () => {
    expect(REEL.reduce((n, s) => n + s.long, 0)).toBeLessThan(50);
    expect(REEL.filter((s) => s.named !== undefined).map((s) => s.cast![0])).toEqual([...CAST]);
  });
  it.each(REEL.map((s, i) => [i, s] as const))('shot %i can be played as written', (_, s) => {
    for (const [a, b, text] of s.lines) {
      expect(b).toBeLessThanOrEqual(s.long);
      // time enough to read it twice
      expect(b - a).toBeGreaterThan(text.length / 28 + 1);
    }
    for (const [i, l] of s.lines.entries()) if (i) expect(l[0]).toBeGreaterThanOrEqual(s.lines[i - 1][1]);
    for (const [t, what, by = 0] of s.cues) {
      expect(t).toBeLessThan(s.long);
      if (typeof what === 'object' && 'move' in what) expect(CHARS[s.cast![by]!].moves[what.move]).toBeDefined();
    }
    if (s.cast) expect(PLACES).toContain(s.place);
  });
  it('does not name who knocks: that is for the player to find out', () => {
    const said = REEL.flatMap((s) => s.lines.map((l) => l[2])).join(' ');
    expect(said).not.toMatch(/гриз|Першостук|Сліпк|Осерд|Корін/);
  });
  it('gives every cue exactly once, however the ticks fall', () => {
    for (const s of REEL) {
      let n = 0,
        t = 0;
      while (t < s.long) n += due(s, t, (t += 1 / 60)).length;
      expect(n).toBe(s.cues.length);
    }
  });
  it('moves the camera from one end to the other, further away on a tall screen', () => {
    const s = REEL[1];
    expect(glide(s, 0, 1.78).z).toBeCloseTo(s.from.z);
    expect(glide(s, 2, 1.78).y).toBeCloseTo(s.to.y);
    expect(glide(s, 0, 0.46).z).toBeGreaterThan(s.from.z * 1.2);
    expect(line(s, 0)).toBe('');
    expect(line(s, 3)).toMatch(/грому/);
  });
});
