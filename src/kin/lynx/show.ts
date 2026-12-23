import { PALETTE } from '../../render/fx/pool';
import { least, type Desk } from '../../render/desk';
import { type Act, type Show } from '../../render/show';

const P = PALETTE.storm;
/** The paw draws a line of sparks. */
const scrape =
  (from: number, to: number) =>
  ({ k, f, m, rig, d }: Act) => {
    if (f.t >= m.startup + from && f.t < m.startup + to) k.fx.scrape(rig.foot, d, 'storm');
  };
const streak = ({ k, st, x, y }: Act) => {
  if (st === 1) {
    k.fx.trail(x, y + 1.2, 'storm');
    k.fx.trail(x, y + 0.8, 'storm');
  }
};
/** Dust and a ring where a thrown body meets the floor. */
export const slam = (color: string) => (k: Desk, x: number) => {
  k.fx.dust(x, 20, 1.9);
  k.fx.debris(x, 9);
  k.fx.shock(x, 0.05, color, 2.6, 0.45, true);
  k.shake = 0.3;
  least(k, 'punch', 0.6);
};

export const lynx: Show = {
  size: 1,
  jump: 5,
  land: ({ fx }, x) => fx.dust(x, 6),
  fall(k, x) {
    k.fx.dust(x, 12, 1.4);
    k.fx.debris(x, 4);
    least(k, 'shake', 0.13);
  },
  hush({ k, w, x, y }) {
    if (w.freeze % 5 === 0) k.fx.charge(x, y + 1.1);
    if (w.freeze % 2) k.fx.aura(x, y, 2, 'storm', true);
  },
  chain(k, e, f) {
    if (e.heavy) {
      k.fx.charge(e.x / 1000, e.y / 1000, true);
      k.fx.debris(e.x / 1000, 10);
      k.bolt = 1;
    } else k.fx.cut(e.x / 1000, f.facing, f.nth, e.y / 1000);
  },
  moves: {
    rush: streak,
    rise: streak,
    flick: scrape(-1, 3),
    sweep: scrape(-2, 7),
    dive({ k, w, f, n, st, x, y, d, rig }) {
      if (f.y <= 0) return;
      if (!n) {
        k.fx.shock(x, y + 1, P.mid, 1.5, 0.24);
        k.fx.spray(x, y + 1, 12, P.mid, 6, 0, 0.3);
      } else if (st === 1 && w.tick % 2 === 0) k.fx.heel(rig.foot, d);
    },
    // Lightning gathers in two paws.
    fang({ k, f, n, x, y, d }) {
      if (n < 0) {
        if (f.t % 3 === 1) k.fx.charge(x - d * 0.1, y + 1);
      } else if (!n) {
        const at = x + d * 1.35;
        k.fx.shock(at, 1.35, P.mid, 1.9, 0.28);
        k.fx.spray(at, 1.35, 16, P.mid, 9, 0, 0.34);
        least(k, 'bolt', 0.5);
      }
    },
    crown({ k, n, x, d }) {
      if (n === 1) k.fx.dust(x + d * 1.2, 5, 0.8);
    },
    trick({ k, f, m, n, st, x, y, memo }) {
      if (n < 0) {
        if (f.t % 3 === 0) k.fx.charge(x, y + 0.9);
        memo.x = x;
      } else if (n === m.active) {
        k.fx.step(memo.x, x, 1.1);
        least(k, 'shake', 0.1);
      } else if (st === 1) k.fx.trail(x, y + 1.1, 'storm');
    },
    lunge({ k, f, m, n, rig, d }) {
      if (f.t > 4 && n < m.active) k.fx.scrape(rig.foot, d, 'storm');
    },
    super({ k, st, x, y }) {
      if (st === 1) k.fx.trail(x, y + 1.1, 'storm');
    },
    comet({ k, f, m, x, y, d }) {
      if (m.volley?.some(([t]) => t === f.t)) {
        k.fx.shock(x + d * 0.5, y + 1, P.mid, 1.4, 0.22);
        least(k, 'shake', 0.06);
      }
    },
    finale({ k, f, st, n, x, y, d }) {
      if (st === 1 && !f.touched) {
        if (n % 3 === 0) k.fx.cut(x, d, n / 3, 1.1);
        k.fx.trail(x, y + 1.1, 'storm');
      }
      if (st === 2 && f.touched && f.lastHit < f.t && n < 34 && f.t % 3 === 0) k.fx.aura(x, y, 2.2, 'storm', true);
    },
  },
  cues: {
    leap(k, x) {
      k.fx.dust(x, 16, 1.7);
      k.fx.debris(x, 8);
      least(k, 'shake', 0.12);
    },
    bolt(k, x, y) {
      k.fx.charge(x, y + 1.2, true);
      k.bolt = 1;
      k.shake = 0.2;
    },
    dive(k) {
      k.punch = 0.5;
      k.bolt = 1;
    },
    roll(k, x) {
      k.fx.dust(x, 9, 1.1);
      least(k, 'shake', 0.07);
    },
    slam: slam(P.mid),
    string(k) {
      least(k, 'bolt', 0.7);
    },
  },
  finale({ k, t, a, ax, ay, vx }) {
    const { fx } = k,
      i = [7, 18, 27, 35, 42].indexOf(t);
    if (i >= 0) {
      fx.cut(vx, a.facing, i, 1 + (i % 2) * 0.25);
      k.bolt = 0.7;
      least(k, 'punch', 0.25);
    }
    if (t < 46) fx.trail(ax, 1, 'storm');
    if (t > 70 && t < 88 && t % 2) fx.trail(ax, ay + 0.8, 'storm');
    if (t > 88 && t < 104 && t % 4 === 0) {
      fx.charge(ax, ay + 1.2);
      k.bolt = 0.6;
    }
    if (t > 104) fx.fall(ax, ay + 0.4);
  },
  film({ t, a, v, ax, vx, d, far }) {
    const ay = a.y / 1000,
      vy = v.y / 1000;
    if (t < 46) return { x: vx, y: 1.3, z: 6.6 * far, turn: d * (0.42 - t * 0.018), up: -0.35, rate: 9 };
    if (t < 70) return { x: vx + d * 0.2, y: 1.5 + vy * 0.55, z: 7.6 * far, turn: d * -0.3, up: -0.7, rate: 8 };
    if (t < 105)
      return {
        x: (ax + vx) / 2,
        y: Math.max(1.6, ay * 0.72 + vy * 0.28 + 1.75),
        z: 7.8 * far,
        turn: d * (-0.3 + (t - 70) * 0.012),
        up: -1.3,
        rate: 12,
      };
    return { x: vx, y: 1.8 + ay * 0.62, z: 9 * far, turn: d * 0.12, up: -0.6, rate: 16 };
  },
  pause: { attack: [0.7, 1.05, 5.6], form: [0.35, 1.6, 6.4], air: 0.75 },
  rite: {
    light: '#c8ffee',
    sign({ fx }, x) {
      fx.fall(x, 0.1);
      fx.shock(x, 0.05, P.mid, 1.3, 0.3, true);
    },
    down(k, x) {
      k.fx.dust(x, 18, 1.7);
      least(k, 'shake', 0.12);
    },
  },
};
