import type { Element } from '../../sim/types';
import { least } from '../desk';
import { PALETTE } from '../fx/pool';
import type { Act, Show } from '../show';

/** The show around a cub: the same element, but sparks instead of storms, and everything close to the floor. */
export function younger(big: Show, el: Element): Show {
  const P = PALETTE[el],
    /** where the middle of a cub is, metres */ MID = 0.6;
  const ball = ({ k, f, st, x, y, d }: Act) => {
      if (st !== 1) return;
      k.fx.trail(x - d * 0.2, y + MID, el);
      if (f.t % 4 === 0) k.fx.dust(x - d * 0.4, 2, 0.6);
    },
    puff =
      (at: number, up: number) =>
      ({ k, n, x, y, d }: Act) => {
        if (n) return;
        k.fx.shock(x + d * at, y + up, P.mid, 0.9, 0.2);
        k.fx.spray(x + d * at, y + up, 7, P.mid, 4, 0, 0.26);
      };
  return {
    ...big,
    size: 0.62,
    jump: 3,
    always: undefined,
    land: ({ fx }, x) => fx.dust(x, 4, 0.8),
    fall(k, x) {
      k.fx.dust(x, 8, 1);
      least(k, 'shake', 0.07);
    },
    hush({ k, w, x, y }) {
      if (w.freeze % 5 === 0) k.fx.shock(x, y + MID, P.mid, 1.1, 0.26);
      if (w.freeze % 3 === 0) k.fx.aura(x, y, 1.2, el, true);
    },
    chain(k, e) {
      const x = e.x / 1000,
        y = e.y / 1000;
      k.fx.shock(x, y, P.core, e.heavy ? 2.4 : 1.1, 0.24);
      k.fx.spray(x, y, e.heavy ? 18 : 7, P.mid, e.heavy ? 8 : 5, 0, 0.3);
      if (e.heavy) {
        least(k, 'bolt', 0.6);
        least(k, 'shake', 0.18);
      }
    },
    moves: {
      heavy: puff(0.9, 0.8),
      lift: puff(0.8, 1.2),
      rush: ball,
      super: ball,
      trick: ball,
      rise({ k, st, x, y }) {
        if (st === 1) k.fx.trail(x, y + MID, el);
      },
      dive({ k, w, f, st, x, y }) {
        if (st === 1 && f.y > 0 && w.tick % 2 === 0) k.fx.trail(x, y + MID, el);
      },
      sweep({ k, f, st, x }) {
        if (st === 1 && f.t % 2 === 0) k.fx.dust(x, 2, 0.8);
      },
      lunge({ k, f, st, x, d }) {
        if (st < 2 && f.t % 3 === 0) k.fx.dust(x - d * 0.3, 2, 0.8);
      },
      shot: puff(0.95, 0.72),
      comet({ k, f, m, x, y, d }) {
        if (m.volley?.some(([t]) => t === f.t)) k.fx.shock(x + d * 0.5, y + 0.8, P.mid, 0.9, 0.2);
      },
    },
    cues: { slam: big.cues.slam },
    pause: { attack: [0.4, 0.75, 4.4], form: [0.2, 0.95, 5], air: 0.6 },
  };
}
