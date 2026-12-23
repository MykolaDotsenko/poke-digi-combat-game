import { cue, lerp } from '../../sim/finale';
import type { Rules } from '../../sim/rules';
import { set } from '../../sim/state';

/** Ticks of the five cuts, and the distance at which she stops between them. */
const CUTS = [7, 18, 27, 35, 42],
  REST = 1750;

export const lynx: Rules = {
  finale: {
    stop: 3,
    away: [-1, 96, 120],
    fall: (t) => (t > 74 ? 2 : 6),
    open: (v) => {
      if (v.y > 0) set(v, 'launched');
    },
    /** Five passes through the victim, a kick into the clouds, and one bolt back down. */
    place(w, a, v, t, dir, from) {
      if (t <= 45) {
        const i = CUTS.findIndex((c) => t <= c + 3),
          k = i < 0 ? 4 : i,
          s = (k % 2 ? 1 : -1) * dir;
        a.facing = -s as 1 | -1;
        a.x = v.x + (k === 0 ? lerp(-dir * from, dir * REST, t - 4, 6) : lerp(s * REST, -s * REST, t - (CUTS[k] - 3), 6));
        a.y = 0;
        if (t === CUTS[k] - 3) cue(w, 'cut', a.x, 1200);
      } else if (t <= 66) {
        // Back in under the guard for the kick that sends the victim up.
        a.facing = -dir as 1 | -1;
        a.x = v.x + dir * lerp(REST, 1080, t - 46, 9);
      } else if (t <= 104) {
        if (t === 70) cue(w, 'leap', a.x, 0);
        if (t === 88) cue(w, 'bolt', a.x, a.y);
        const u = Math.max(0, Math.min(22, t - 70));
        a.y = Math.trunc((5000 * (44 * u - u * u)) / 484);
        a.x = v.x + dir * lerp(1080, 420, t - 70, 22);
      } else {
        if (t === 105) cue(w, 'dive', a.x, a.y);
        if (t < 111) {
          a.y = lerp(5000, v.y + 700, t - 104, 7);
          a.x = v.x + dir * lerp(420, 200, t - 104, 7);
        } else {
          v.y = Math.max(1, lerp(v.y, 0, t - 110, 118 - 110));
          v.vy = 0;
          a.y = t >= 117 ? 0 : v.y + 500;
          a.x = v.x + dir * 200;
        }
      }
    },
    blow(v, b) {
      if (b.t < 58) {
        set(v, v.y > 0 ? 'launched' : 'hit');
        v.stun = 99;
        if (v.y > 0) v.vy = 30;
      } else if (b.t === 58) {
        set(v, 'launched');
        v.y = Math.max(1, v.y);
        v.vy = 180;
        v.vx = 0;
      } else set(v, 'launched');
    },
  },
  grab: { side: -1, cues: [{ id: 'roll', at: [17], y: 'floor' }] },
};
