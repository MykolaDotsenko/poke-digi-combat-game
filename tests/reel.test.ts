import { describe, expect, it } from 'vitest';
import { REEL } from '../src/tale/reel';
import { SAGA } from '../src/tale/saga';
import { due, glide, line } from '../src/tale/shot';
import { CHARS } from '../src/sim/chars';
import { CAST } from '../src/sim/types';
import { PLACES } from '../src/lands';
import { chapterOf } from '../src/tale';
import type { Shot } from '../src/tale/shot';

const FILMS: [string, readonly Shot[]][] = [
  ['opening', REEL],
  ['legend', SAGA],
  ...CAST.map((c): [string, readonly Shot[]] => [c, chapterOf(c).film!]),
];

describe.each(FILMS)('film: %s', (_, shots) => {
  it.each(shots.map((s, i) => [i, s] as const))('shot %i can be played as written', (_, s) => {
    for (const [a, b, text] of s.lines) {
      expect(b).toBeLessThanOrEqual(s.long);
      // time enough to read it twice
      expect(b - a).toBeGreaterThan(text.length / 28 + 1);
    }
    for (const [i, l] of s.lines.entries()) if (i) expect(l[0]).toBeGreaterThanOrEqual(s.lines[i - 1][1]);
    for (const [t, what, by = 0] of s.cues) {
      expect(t).toBeLessThan(s.long);
      // nobody is asked to do anything who is not there
      if (typeof what === 'object' && !('wonder' in what)) expect(s.cast![by]).toBeDefined();
      if (typeof what === 'object' && 'move' in what) expect(CHARS[s.cast![by]!].moves[what.move]).toBeDefined();
      // whatever lasts is over before the picture changes
      if (typeof what === 'object' && 'sec' in what) expect(t + what.sec).toBeLessThanOrEqual(s.long + 0.6);
    }
    if (!s.cast) return;
    expect([...PLACES, 'saga']).toContain(s.place);
    expect(!!s.cast[2]).toBe(!!s.third);
  });
});
describe('the last scenes', () => {
  it.each([...CAST])('%s: three shots, the last one carries the name', (c) => {
    const film = chapterOf(c).film!;
    expect(film.reduce((n, s) => n + s.long, 0)).toBeLessThan(35);
    expect(film.at(-1)!.cast![0]).toBe(c);
    expect(film.at(-1)!.named).toBeDefined();
    expect(film.slice(0, -1).every((s) => s.named === undefined)).toBe(true);
  });
});

describe('the opening', () => {
  it('is short, and everybody who can be played has a shot of his own', () => {
    expect(REEL.reduce((n, s) => n + s.long, 0)).toBeLessThan(60);
    expect(REEL.filter((s) => s.named !== undefined).map((s) => s.cast![0])).toEqual([...CAST]);
  });
  it('does not name who knocks: that is for the player to find out', () => {
    const said = REEL.flatMap((s) => s.lines.map((l) => l[2])).join(' ');
    expect(said).not.toMatch(/гриз|Першостук|Сліпк|Осерд|Корін/);
  });
  it('gives every cue exactly once, however the ticks fall', () => {
    for (const s of FILMS.flatMap(([, f]) => f)) {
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
    expect(line(s, 0)).toBeUndefined();
    expect(line(s, 3)?.[2]).toMatch(/грому/);
  });
});
