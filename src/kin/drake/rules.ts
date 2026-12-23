import { cue, lerp } from '../../sim/finale';
import type { Rules } from '../../sim/rules';
import { set } from '../../sim/state';

export const drake: Rules = {
  finale: {
    stop: 1,
    away: [1, 62, 185],
    open: (v) => {
      set(v, 'launched');
      v.vy = 165;
      v.y = Math.max(1, v.y);
    },
    /** The fissure throws them up, two hammers bring them down, and then the furnace opens. */
    place(w, a, v, t, dir, from) {
      if (t === 1) cue(w, 'quake', v.x, 0);
      const mark = v.x - dir * 1150;
      if (t <= 40) {
        a.x = lerp(v.x - dir * from, mark, t - 4, 30);
        const u = Math.max(0, Math.min(18, t - 26));
        a.y = Math.trunc((1100 * u * (22 - u)) / 121);
      } else if (t <= 46) a.y = Math.max(0, a.y - 180);
      else if (t >= 70 && t <= 84) {
        if (t === 70) w.events.push({ type: 'dash', by: w.sceneBy });
        a.x = v.x - dir * lerp(1150, 3000, t - 70, 14);
        const u = t - 70;
        a.y = Math.trunc((180 * u * (14 - u)) / 49);
      }
      if (t === 78 && v.state === 'down') {
        v.state = 'getup';
        v.t = 0;
      }
      if (t === 84) cue(w, 'inhale', a.x, 1900);
      if (t === 100) cue(w, 'breath', a.x, 1900);
    },
    blow(v, b, dir) {
      if (b.t === 40) {
        set(v, 'launched');
        v.vy = -330;
      } else if (b.t === 58) {
        set(v, 'launched');
        v.y = 1;
        v.vy = 34;
      } else {
        set(v, 'hit');
        v.stun = 99;
        v.vx = dir * 34;
      }
    },
  },
  grab: { side: 1, cues: [{ id: 'hoist', at: [24], y: 'victim' }] },
};
