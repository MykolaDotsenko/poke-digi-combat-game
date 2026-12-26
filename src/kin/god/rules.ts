import { cue, lerp } from '../../sim/cue';
import type { Rules } from '../../sim/rules';
import { set } from '../../sim/state';

/** Ticks of the finale: two blows of the axe, the man becomes an eagle, takes the opponent up, and they part above the clouds. */
export const AXES = [16, 32] as const;
export const TURN = 44,
  GRIP = 58,
  ALOFT = 96,
  PART = 112,
  FALL = 124,
  END = 142;
/** How high the eagle climbs, thousandths of a metre. */
export const SKY = 5600;

export const god: Rules = {
  finale: {
    stop: 2,
    away: [1, 56, 178],
    open: (v) => {
      set(v, 'hit');
      v.stun = 200;
    },
    place(w, a, v, t, dir, from) {
      if (t === 1) cue(w, 'step', a.x, 0);
      if (t < TURN) {
        a.y = 0;
        a.x = v.x - dir * lerp(from, 1450, t, 9);
        return;
      }
      if (t === TURN) cue(w, 'turn', a.x, 1100);
      if (t < GRIP) {
        // Up and back in a bow, and down on the shoulders of the opponent.
        const k = t - TURN,
          n = GRIP - TURN;
        a.x = v.x - dir * (1450 - Math.trunc((1450 * k) / n) + Math.trunc((900 * 4 * k * (n - k)) / (n * n)));
        a.y = Math.trunc((2300 * k) / n) + Math.trunc((1100 * 4 * k * (n - k)) / (n * n));
        return;
      }
      if (t === GRIP) {
        cue(w, 'grip', v.x, 1700);
        set(v, 'launched');
      }
      v.vx = v.vy = 0;
      if (t < PART) {
        const k = Math.min(1000, Math.trunc(((t - GRIP) * 1000) / (ALOFT - GRIP))),
          // slow off the floor, fast in the middle, and a breath at the top
          up = Math.trunc((k * k * (3000 - 2 * k)) / 1000000);
        v.y = Math.max(1, Math.trunc((SKY * up) / 1000));
        a.y = v.y + 2300 - Math.trunc((500 * up) / 1000);
        a.x = v.x;
        return;
      }
      if (t === PART) cue(w, 'part', v.x, SKY + 1200);
      // The opponent falls first, and the thunder overtakes him.
      const d = t - PART;
      v.y = Math.max(160, SKY - 7 * d * d);
      a.x = v.x - dir * lerp(0, 1150, d, FALL - PART);
      a.y = t < FALL ? SKY + 1800 : Math.max(0, Math.trunc(((SKY + 1800) * (END - 3 - t)) / (END - 3 - FALL)));
      if (t === FALL) cue(w, 'fall', a.x, SKY + 1800);
    },
    blow(v, b) {
      if (b.t < GRIP) {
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
      { id: 'heave', at: [10], y: 'own' },
      { id: 'call', at: [30], y: 'victim' },
    ],
  },
};
