import { STAGE } from '../../sim/constants';
import { cue, lerp } from '../../sim/cue';
import type { Rules } from '../../sim/rules';
import { set } from '../../sim/state';

/** Ticks of the finale: two loops, he spins like a spindle; a ewe and her flock, three waves; the knot is tied, and she pulls. */
export const LOOPS = [16, 26] as const,
  SPIN = 32,
  TURN = 46,
  /** the flock comes through */ WAVES = [68, 80, 92] as const,
  WOMAN = 102,
  KNOT = 116,
  /** hangs up there, wound from head to foot */ HUNG = 124,
  PULLED = 140;
/** How high the opponent hangs, thousandths of a metre. */
export const HIGH = 2300;

const rules: Partial<Rules> = {
  finale: {
    stop: 2,
    away: [1, 50, 182],
    open: (v) => {
      set(v, 'hit');
      v.stun = 200;
    },
    place(w, a, v, t, dir, from) {
      a.y = 0;
      v.vx = v.vy = 0;
      a.facing = dir;
      if (t === 1) cue(w, 'step', a.x, 0);
      const at = (d: number) => Math.max(-STAGE, Math.min(STAGE, v.x - dir * d));
      a.x = at(t < SPIN ? lerp(from, 1700, t, 10) : lerp(1700, 2500, t - SPIN, 10));
      if (t === LOOPS[0] - 3 || t === LOOPS[1] - 3) cue(w, 'loop', v.x, 1100);
      if (t === SPIN) cue(w, 'spin', v.x, 900);
      if (t === TURN) cue(w, 'turn', a.x, 900);
      if (WAVES.includes(t as 68)) cue(w, 'flock', v.x, 0);
      if (t === WOMAN) cue(w, 'woman', a.x, 1100);
      if (t === KNOT) cue(w, 'knot', v.x, HIGH + 900);
      if (t === HUNG) cue(w, 'draw', a.x, 1300);
      // Up on the thread, slowly, and there he stays until she pulls.
      if (t >= WOMAN) v.y = Math.max(1, t < PULLED - 5 ? lerp(0, HIGH, t - WOMAN, 16) : lerp(HIGH, 300, t - PULLED + 5, 5));
    },
    blow(v, b) {
      set(v, b.t < WOMAN ? 'hit' : 'launched');
      if (b.t < WOMAN) v.stun = 200;
      v.vx = v.vy = 0;
    },
    fall: () => 0,
  },
  grab: {
    side: 1,
    cues: [
      { id: 'heave', at: [8, 26], y: 'victim' },
      { id: 'call', at: [17], y: 'victim' },
    ],
  },
};
export default rules;
