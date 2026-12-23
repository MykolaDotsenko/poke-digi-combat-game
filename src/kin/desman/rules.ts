import { cue, lerp } from '../../sim/cue';
import type { Rules } from '../../sim/rules';
import { set } from '../../sim/state';

/** Ticks of the finale: three knocks, the floor parts, the lake above closes over the opponent, lets go, and the floor is back. */
export const KNOCKS = [24, 39, 54] as const;
export const PART = 66,
  LAKE = 100,
  LOOSE = 134;
/** Height of the lake that hangs upside down, thousandths of a metre. */
export const ABOVE = 5000;

export const desman: Rules = {
  finale: {
    stop: 2,
    away: [1, 58, 170],
    open: (v) => {
      set(v, 'hit');
      v.stun = 200;
    },
    /** She takes her place, knocks, listens, and the way up opens. */
    place(w, a, v, t, dir, from) {
      if (t === 1) cue(w, 'listen', v.x, 0);
      a.y = 0;
      a.x = v.x - dir * lerp(from, 1500, t - 4, 14);
      const n = KNOCKS.indexOf(t as (typeof KNOCKS)[number]);
      if (n >= 0) cue(w, 'knock', v.x, 0);
      if (t === PART) {
        cue(w, 'part', v.x, 0);
        set(v, 'launched');
        v.y = 1;
      }
      if (t >= PART) {
        // Up, slowly at first; a while under the surface; and down faster than anybody can fall.
        const up = Math.min(1000, Math.trunc(((t - PART) * (t - PART) * 1000) / (LAKE - PART) ** 2)),
          down = Math.max(0, t - LOOSE);
        v.vx = v.vy = 0;
        v.y =
          t < LOOSE
            ? Math.max(1, Math.trunc((ABOVE * up) / 1000) + (t > LAKE ? lerp(0, 700, t - LAKE, 10) : 0))
            : Math.max(120, ABOVE + 700 - 18 * down * down);
      }
      if (t === LAKE) cue(w, 'lake', v.x, ABOVE + 900);
      if (t === LOOSE) cue(w, 'loose', v.x, ABOVE + 700);
    },
    blow(v, b) {
      if (b.t < PART) {
        set(v, 'hit');
        v.stun = 200;
      } else set(v, 'launched');
      v.vx = v.vy = 0;
    },
    fall: () => 0,
  },
  grab: { side: 1, cues: [{ id: 'spin', at: [12, 20, 28], y: 'own' }] },
};
