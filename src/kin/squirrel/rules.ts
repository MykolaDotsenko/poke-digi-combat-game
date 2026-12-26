import { STAGE } from '../../sim/constants';
import { cue, lerp } from '../../sim/cue';
import type { Rules } from '../../sim/rules';
import { set } from '../../sim/state';

/** Ticks of the finale: she calls the trunk, winds up it round him, kicks him into the crown, overtakes him there and brings him down. */
export const CALL = 14,
  PASSES = [44, 55, 65] as const,
  KICK = 74,
  CLIMB = 82,
  CATCH = 110,
  DOWN = 126;
/** How high the opponent has been kicked when she gets there, thousandths of a metre. */
export const PEAK = 3000;
const AWAY = 1700,
  WIDE = 1150;

/** Where she is on her way round the trunk: 1 = on the side she came from. She is level with him exactly at every pass. */
export function side(t: number) {
  const at = [33, ...PASSES, 76];
  let i = 0;
  while (i < at.length - 2 && t >= at[i + 1]) i++;
  return Math.cos(Math.PI * (i - 0.5 + Math.max(0, Math.min(1, (t - at[i]) / (at[i + 1] - at[i])))));
}

export const squirrel: Rules = {
  finale: {
    stop: 3,
    away: [1, 86, 128],
    open: (v) => {
      set(v, 'hit');
      v.stun = 200;
    },
    place(w, a, v, t, dir, from) {
      const at = (d: number) => Math.max(-STAGE - 200, Math.min(STAGE + 200, v.x - dir * d));
      a.facing = dir;
      v.vx = v.vy = 0;
      if (t < 34) {
        a.y = 0;
        a.x = at(lerp(from, AWAY, t, 9));
        if (t === 1) cue(w, 'back', a.x, 0);
        if (t === CALL) cue(w, 'trunk', v.x, 0);
      } else if (t < 69) {
        // Round and up. The side is a cosine, so she is quickest where she meets him.
        const s = side(t),
          next = side(t + 1);
        a.x = at(Math.trunc(-s * WIDE * (t < 40 ? 1 + (40 - t) * 0.08 : 1)));
        a.y = lerp(0, 1500, t - 34, 34);
        a.facing = (next > s ? dir : -dir) as 1 | -1;
        for (const [i, b] of PASSES.entries()) if (t === b - 4) cue(w, 'pass', a.x, i);
      } else if (t < CLIMB) {
        a.x = at(620);
        a.y = t < KICK - 1 ? lerp(1500, 0, t - 69, KICK - 70) : 0;
        if (t === KICK) cue(w, 'hoist', v.x, 900);
      } else if (t < CATCH) {
        if (t === CLIMB) cue(w, 'climb', a.x, 0);
        a.x = at(lerp(620, 420, t - CLIMB, CATCH - CLIMB));
        a.y = lerp(0, PEAK + 900, t - CLIMB, CATCH - CLIMB - 4);
      } else {
        if (t === CATCH) cue(w, 'catch', v.x, PEAK + 900);
        a.x = at(200);
        a.y = t >= DOWN - 1 ? 0 : lerp(PEAK + 900, 500, t - CATCH, DOWN - 1 - CATCH);
      }
      if (t >= KICK) v.y = Math.max(1, t < CATCH ? lerp(0, PEAK, t - KICK, 24) : lerp(PEAK, 60, t - CATCH, DOWN - 1 - CATCH));
    },
    blow(v, b) {
      if (b.t < KICK) {
        set(v, 'hit');
        v.stun = 200;
      } else set(v, 'launched');
      v.vx = v.vy = 0;
    },
    fall: () => 0,
  },
  grab: {
    side: 1,
    cues: [
      { id: 'scurry', at: [6, 11, 16], y: 'victim' },
      { id: 'fling', at: [32], y: 'victim' },
    ],
  },
};
