import { STAGE } from '../../sim/constants';
import { cue, lerp } from '../../sim/cue';
import type { Rules } from '../../sim/rules';
import { set } from '../../sim/state';

/** Ticks of the finale: a bash, the shield goes up and stays there as a second sun; there and back as a horse, hoofs under the chin, and noon. */
export const BASH = 14,
  TOSS = 28,
  TURN = 42,
  /** the horse meets the opponent, going there and coming back */ PASS = [62, 84] as const,
  /** where each run ends */ BACK = 73,
  KICK = 104,
  MAN = 114,
  NOON = 124,
  DOWN = 138;
/** How high the opponent is thrown, thousandths of a metre. */
export const HIGH = 2100;

const rules: Partial<Rules> = {
  finale: {
    stop: 2,
    away: [1, 58, 176],
    open: (v) => {
      set(v, 'hit');
      v.stun = 200;
    },
    place(w, a, v, t, dir, from) {
      a.y = 0;
      v.vx = v.vy = 0;
      // Behind him there may be less room than a horse would like.
      const at = (d: number) => Math.max(-STAGE, Math.min(STAGE, v.x + dir * d));
      if (t === 1) cue(w, 'step', a.x, 0);
      if (t < TURN) a.x = at(-lerp(from, 1350, t, 9));
      if (t === TOSS) cue(w, 'toss', a.x, 2200);
      if (t === TURN) cue(w, 'turn', a.x, 1200);
      a.facing = (t >= BACK && t < KICK + 40 ? -dir : dir) as 1 | -1;
      if (t >= TURN && t < BACK)
        a.x = t < TURN + 8 ? at(-lerp(1350, 1900, t - TURN, 8)) : at(lerp(-1900, 2500, t - TURN - 8, BACK - TURN - 8));
      else if (t >= BACK && t < 94) a.x = at(lerp(2500, -2100, t - BACK, 21));
      else if (t >= 94) {
        // Round on the hind legs, one jump back to him.
        a.facing = dir;
        a.x = at(-lerp(2100, 1450, t - 94, 7));
      }
      if (t === PASS[0] - 2 || t === PASS[1] - 2) cue(w, 'hoof', v.x, 0);
      if (t >= KICK) v.y = t < NOON ? Math.max(1, lerp(0, HIGH, t - KICK, 14)) : Math.max(1, HIGH - 12 * Math.max(0, t - NOON - 4) ** 2);
      if (t === MAN) cue(w, 'man', a.x, 1200);
      if (t === NOON) cue(w, 'noon', v.x, HIGH);
    },
    blow(v, b) {
      set(v, b.t < KICK ? 'hit' : 'launched');
      if (b.t < KICK) v.stun = 200;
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
