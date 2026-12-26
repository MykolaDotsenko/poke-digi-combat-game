import { STAGE } from '../../sim/constants';
import { cue, lerp } from '../../sim/cue';
import type { Rules } from '../../sim/rules';
import { set } from '../../sim/state';

/** Ticks of the finale: he howls, four of them come out of the dark, and he himself comes down out of the moon. */
export const HOWL = 14,
  BITES = [44, 55, 65, 74] as const,
  VAULT = 84,
  CATCH = 110,
  DOWN = 126;
/** How high the opponent has been thrown when he gets there, thousandths of a metre. */
export const PEAK = 2700;
const AWAY = 2500;

export const wolf: Rules = {
  finale: {
    stop: 3,
    away: [1, 86, 128],
    open: (v) => {
      set(v, 'hit');
      v.stun = 200;
    },
    place(w, a, v, t, dir, from) {
      const at = (d: number) => Math.max(-STAGE, Math.min(STAGE, v.x - dir * d));
      a.facing = dir;
      v.vx = v.vy = 0;
      if (t < VAULT) {
        a.y = 0;
        // one leap back, and then he only has to watch
        a.x = at(lerp(from, AWAY, t, 9));
        if (t === 1) cue(w, 'back', a.x, 0);
        if (t === HOWL) cue(w, 'howl', a.x, 1900);
        for (const [i, b] of BITES.entries()) if (t === b - 7) cue(w, 'rush', v.x, i);
      } else {
        if (t === VAULT) cue(w, 'vault', a.x, 0);
        const n = CATCH - VAULT,
          k = Math.min(n, t - VAULT);
        if (t < CATCH) {
          a.x = at(lerp(AWAY, 380, k, n));
          // up past the moon and down on him
          a.y = Math.trunc((9400 * k * (n - k)) / (n * n)) + lerp(0, PEAK + 500, k, n);
        } else {
          if (t === CATCH) cue(w, 'catch', v.x, PEAK + 900);
          a.x = at(260);
          a.y = t >= DOWN - 1 ? 0 : lerp(PEAK + 500, 420, t - CATCH, DOWN - 1 - CATCH);
        }
      }
      // The last bite throws him up, and there he hangs until he is met.
      if (t >= BITES[3]) v.y = Math.max(1, t < CATCH ? lerp(0, PEAK, t - BITES[3], 22) : lerp(PEAK, 60, t - CATCH, DOWN - 1 - CATCH));
    },
    blow(v, b) {
      if (b.t < BITES[3]) {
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
      { id: 'shake', at: [14, 20, 26], y: 'victim' },
      { id: 'fling', at: [36], y: 'victim' },
    ],
  },
};
