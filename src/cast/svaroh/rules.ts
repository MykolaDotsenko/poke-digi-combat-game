import { cue, lerp } from '../../sim/cue';
import type { Rules } from '../../sim/rules';
import { set } from '../../sim/state';

/** Ticks of the finale: two blows of the hammer, the second one upwards; a falcon draws four lines through him, which makes eight rays; and the hammer sets its seal. */
export const BLOWS = [14, 28] as const,
  TURN = 42,
  /** each line begins here, and lasts so long */ LINES = [48, 60, 72, 84] as const,
  LINE = 9,
  MAN = 107,
  SEAL = 122,
  DOWN = 132;
/** How high the opponent hangs, and where the middle of his body is, thousandths of a metre. */
export const HIGH = 1860,
  MIDDLE = 2950;
const WIDE = 3300,
  TALL = 2500;
/** From where to where each line goes, in thousandths of the two radii above. */
const WAY = [
  [-1000, 0, 1000, 0],
  [740, -680, -740, 680],
  [0, 1000, 0, -940],
  [-740, -680, 740, 680],
] as const;
/** The falcon at tick `t`: ahead of the opponent and above the floor. */
export function flight(t: number): readonly [x: number, y: number] {
  const at = (i: number, end: 0 | 2) => [(WAY[i][end] * WIDE) / 1000, MIDDLE + (WAY[i][end + 1] * TALL) / 1000] as const,
    between = (a: readonly [number, number], b: readonly [number, number], n: number, d: number) =>
      [lerp(a[0], b[0], n, d), lerp(a[1], b[1], n, d)] as const;
  if (t < LINES[0]) return between([-1400, 1200], at(0, 0), t - TURN, LINES[0] - TURN);
  for (let i = 0; i < 4; i++) {
    const n = t - LINES[i];
    if (n <= LINE) return between(at(i, 0), at(i, 2), n, LINE);
    if (i < 3 && t < LINES[i + 1]) return between(at(i, 2), at(i + 1, 0), n - LINE, LINES[i + 1] - LINES[i] - LINE);
  }
  return between(at(3, 2), [-300, MIDDLE + 3100], t - LINES[3] - LINE, MAN - LINES[3] - LINE);
}

const rules: Partial<Rules> = {
  finale: {
    stop: 2,
    away: [1, 58, 172],
    open: (v) => {
      set(v, 'hit');
      v.stun = 200;
    },
    place(w, a, v, t, dir, from) {
      v.vx = v.vy = 0;
      if (t === 1) cue(w, 'step', a.x, 0);
      if (t > BLOWS[1]) v.y = t < SEAL ? lerp(1, HIGH, t - BLOWS[1], 11) : Math.max(1, lerp(HIGH, 0, t - SEAL, DOWN - SEAL));
      if (t < TURN) {
        a.y = 0;
        a.x = v.x - dir * lerp(from, 1420, t, 8);
        return;
      }
      if (t === TURN) cue(w, 'turn', a.x, 1200);
      if (t < MAN) {
        const [x, y] = flight(t),
          [next] = flight(t + 1);
        a.x = v.x + dir * x;
        a.y = Math.max(1, y - 1000);
        if (next !== x) a.facing = (next > x ? dir : -dir) as 1 | -1;
        const n = LINES.indexOf((t - 4) as 48);
        if (n >= 0) cue(w, 'line', v.x, MIDDLE);
        return;
      }
      a.facing = dir;
      if (t === MAN) cue(w, 'man', v.x, MIDDLE + 3000);
      // A breath above him, and down with everything that was in the forge.
      const top = MIDDLE + 1900;
      a.x = v.x - dir * lerp(300, 760, t - MAN, SEAL - MAN);
      a.y =
        t < SEAL - 7
          ? top
          : t < SEAL
            ? lerp(top, HIGH + 500, t - SEAL + 7, 7)
            : Math.max(0, lerp(HIGH + 500, 0, t - SEAL, DOWN - SEAL - 1));
      if (t === SEAL) cue(w, 'seal', v.x, MIDDLE);
    },
    blow(v, b) {
      set(v, b.t < BLOWS[1] ? 'hit' : 'launched');
      if (b.t < BLOWS[1]) v.stun = 200;
      v.vx = v.vy = 0;
    },
    fall: () => 0,
  },
  grab: {
    side: 1,
    cues: [
      { id: 'heave', at: [9], y: 'own' },
      { id: 'anvil', at: [23], y: 'floor' },
    ],
  },
};
export default rules;
