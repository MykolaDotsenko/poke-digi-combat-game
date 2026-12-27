import { cue, lerp } from '../../sim/cue';
import type { Rules } from '../../sim/rules';
import { set } from '../../sim/state';

/** Ticks of the finale: he takes hold, throws the opponent over the trees, the bees go up after him, and at the bottom two paws are waiting. */
export const HOLD = 10,
  TOSS = 26,
  STINGS = [46, 53, 60, 67, 74] as const,
  WAIT = 84,
  MEET = 112;
/** How high it goes, thousandths of a metre. */
export const TREETOPS = 4300;

export const bear: Rules = {
  finale: {
    stop: 2,
    away: [1, 34, 190],
    open: (v) => {
      set(v, 'thrown');
    },
    place(w, a, v, t, dir, from) {
      a.y = 0;
      v.vx = v.vy = 0;
      if (t < TOSS) {
        // into his arms, down to the knees, and
        a.x = v.x - dir * lerp(from, 760, t, HOLD);
        v.y = t < HOLD ? lerp(0, 260, t, HOLD) : lerp(260, 60, t - HOLD, TOSS - HOLD - 5);
        if (t === HOLD) cue(w, 'hug', v.x, 1300);
        return;
      }
      if (t === TOSS) cue(w, 'toss', v.x, 1500);
      a.x = v.x - dir * lerp(760, 640, t - TOSS, 30);
      if (t === TOSS + 12) cue(w, 'swarm', a.x, 1900);
      if (t === WAIT) cue(w, 'ready', a.x, 1600);
      const up = t - TOSS,
        hang = WAIT + 6;
      // up in a hurry, a long moment among the bees, and down in a hurry again
      v.y =
        t < hang
          ? Math.max(
              1,
              Math.trunc((TREETOPS * (1000 - Math.trunc((1000 * Math.max(0, 22 - up) ** 2) / 484))) / 1000) + (t % 14 < 7 ? 40 : 0),
            )
          : Math.max(700, TREETOPS - Math.trunc(((TREETOPS - 700) * (t - hang) ** 2) / (MEET - hang) ** 2));
    },
    blow(v, b) {
      set(v, b.t < TOSS ? 'thrown' : 'launched');
      v.vx = v.vy = 0;
    },
    fall: () => 0,
  },
  grab: {
    side: 1,
    cues: [
      { id: 'squeeze', at: [12, 21, 30], y: 'victim' },
      { id: 'topple', at: [38], y: 'victim' },
    ],
  },
};
