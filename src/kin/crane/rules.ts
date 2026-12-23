import { cue, lerp } from '../../sim/finale';
import type { Rules } from '../../sim/rules';
import { set } from '../../sim/state';

/** Ticks of the silence: he has arrived, he moves, he has passed. */
export const STILL = [34, 62, 68] as const;
const CRACKS = [80, 88, 98, 106, 112];

export const crane: Rules = {
  finale: {
    stop: 2,
    away: [-1, 62, 185],
    open: (v) => {
      v.y = 0;
    },
    /** He skates up on one leg, waits a breath longer than is bearable, and is suddenly on the other side. */
    place(w, a, v, t, dir, from) {
      if (t === 1) cue(w, 'hush', v.x, 0);
      a.y = 0;
      v.vx = 0;
      const [here, go, past] = STILL;
      a.x = v.x - dir * (t <= here ? lerp(from, 1700, t - 6, here - 6) : t < go ? 1700 : lerp(1700, -1650, t - go, past - go));
      if (t === go) cue(w, 'pass', a.x, 1300);
      if (CRACKS.includes(t)) cue(w, 'crack', v.x, 1100);
    },
    blow(v) {
      set(v, 'hit');
      v.stun = 99;
    },
  },
  grab: { side: 1, cues: [{ id: 'lift', at: [10, 18, 26], y: 'own' }] },
};
