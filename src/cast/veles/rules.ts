import { cue, lerp } from '../../sim/cue';
import type { Rules } from '../../sim/rules';
import { set } from '../../sim/state';

/** Ticks of the finale: the staff goes into the floor, a tree lifts the opponent, and out of the fog comes the bear. */
export const PLANT = 16,
  LIFT = 24,
  SQUEEZE = [44, 58] as const,
  TURN = 66,
  PAWS = [96, 114] as const,
  DOWN = 136;
/** How high the tree holds the opponent, thousandths of a metre. */
export const CROWN = 1500;

const rules: Partial<Rules> = {
  finale: {
    stop: 2,
    away: [1, 60, 172],
    open: (v) => {
      set(v, 'hit');
      v.stun = 200;
    },
    place(w, a, v, t, dir, from) {
      a.y = 0;
      v.vx = v.vy = 0;
      if (t === 1) cue(w, 'step', a.x, 0);
      if (t < TURN) a.x = v.x - dir * lerp(from, 1900, t, 10);
      if (t === LIFT) {
        cue(w, 'grow', v.x, 0);
        set(v, 'launched');
      }
      if (t >= LIFT && t < DOWN) v.y = Math.max(1, lerp(0, CROWN, t - LIFT, 14));
      if (t === TURN) cue(w, 'turn', a.x, 1200);
      // It takes its time.
      if (t >= TURN && t < PAWS[0]) a.x = v.x - dir * lerp(1900, 1500, t - TURN, PAWS[0] - TURN);
      if (t === DOWN - 6) cue(w, 'part', v.x, CROWN + 900);
      if (t >= DOWN - 6) v.y = Math.max(1, lerp(CROWN, 0, t - DOWN + 6, 6));
    },
    blow(v, b) {
      set(v, b.t < LIFT ? 'hit' : 'launched');
      if (b.t < LIFT) v.stun = 200;
      v.vx = v.vy = 0;
    },
    fall: () => 0,
  },
  grab: {
    side: 1,
    cues: [
      { id: 'heave', at: [8], y: 'victim' },
      { id: 'call', at: [26], y: 'victim' },
    ],
  },
};
export default rules;
