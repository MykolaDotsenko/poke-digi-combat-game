import { least, type Desk } from '../../render/desk';
import { PALETTE } from '../../render/fx/pool';
import type { Show } from '../../render/show';
import { DOWN, LIFT, PAWS, SQUEEZE, TURN } from './rules';

const P = PALETTE.root;
/** Something very heavy has come down on the floor. */
const thump = (k: Desk, x: number, big = 1) => {
  k.fx.dust(x, Math.round(16 * big), 1.7);
  k.fx.debris(x, Math.round(12 * big));
  k.fx.shock(x, 0.05, P.mid, 2.8 * big, 0.42, true);
  k.fx.leaves(x, 0.5, Math.round(16 * big), 5);
  least(k, 'shake', 0.3 * big);
  k.hop(2.4 * big);
};
/** The old man steps into the dark, and it is not he who steps out. */
const change = (k: Desk, x: number, y: number) => {
  k.fx.leaves(x, y, 30, 5.5);
  k.fx.murk(x, 12, 0.8);
  k.fx.shock(x, 0.05, P.mid, 2.6, 0.45, true);
  k.night = 1;
};

const show: Partial<Show> = {
  size: 1.18,
  jump: 9,
  always({ k, w, f, x, y }) {
    if (f.form === 2 && f.state !== 'surging' && w.tick % 9 === 0) k.fx.leaves(x, y + 1, 1, 1.4);
  },
  hush({ k, w, m, x, y }, u) {
    k.night = 1;
    k.fx.murk(x, 2, 1 + u);
    if (w.freeze % 3 === 0) k.fx.leaves(x, y + 0.6 + u, 2, 3);
    if (m.id === 'super' && w.freeze % 14 === 0) k.fx.thicket(x, 0.4, 0.5);
  },
  chain(k, e) {
    const x = e.x / 1000,
      d = e.dir,
      last = e.heavy;
    k.night = 1;
    if (last) {
      k.fx.claws(x, 1.9, d, 1.2, -0.9);
      k.fx.claws(x + d * 0.3, 1.7, -d, 1.1, -0.9);
      thump(k, x, 1.2);
      least(k, 'punch', 0.9);
    } else {
      k.fx.claws(x + d * 0.25, 1.7, d, 1.1);
      least(k, 'shake', 0.18);
      least(k, 'punch', 0.45);
    }
  },
  moves: {
    heavy({ k, n, x, d, tip }) {
      if (n >= -2 && n < 4) k.fx.trail(tip.x, tip.y, 'root');
      if (!n) k.fx.dust(x - d * 0.4, 5, 1);
    },
    rush({ k, f, m, st, n, x, y, d }) {
      if (st === 1 && f.t % 2 === 0) k.fx.leaves(x - d * 0.5, y + 0.9, 1, 2.6);
      if (st === 1 && f.t % 5 === 0) {
        k.fx.dust(x - d * 0.7, 7, 1.1);
        k.fx.debris(x - d * 0.6, 2);
        least(k, 'shake', 0.08);
      }
      if (st === 2 && !f.touched && n === m.active) k.fx.dust(x + d * 0.5, 12, 1.4);
    },
    rise({ k, n, st, x, y, d }) {
      if (!n) {
        k.fx.thicket(x + d * 0.5, 0.35, 1.25);
        least(k, 'shake', 0.18);
      }
      if (st === 1) k.fx.leaves(x + d * 0.5, y + 1.8, 1, 2.4);
    },
    dive({ k, w, f, st, x, y, d }) {
      if (st === 1 && f.y > 0 && w.tick % 2 === 0) k.fx.leaves(x + d * 0.3, y + 1.2, 1, 2);
    },
    shot({ k, n, x, d }) {
      if (n === -1 || !n) {
        const at = x + d * 0.6;
        k.fx.dust(at, 8, 1.1);
        if (!n) {
          k.fx.shock(at, 0.05, P.mid, 1.9, 0.34, true);
          k.fx.debris(at, 8);
          least(k, 'shake', 0.14);
        }
      }
    },
    trick({ k, f, m, n }) {
      const at = f.mark / 1000,
        lead = m.seek![0];
      if (f.t > m.startup - lead && n < 0) k.fx.stir(at, 1 - -n / lead);
      if (n === -2) k.fx.thicket(at, 0.62, 1.05);
      if (!n) {
        least(k, 'shake', 0.2);
        least(k, 'punch', 0.25);
      }
    },
    lunge({ k, f, st, x, d }) {
      if (st === 1 && f.t % 2 === 0) k.fx.dust(x - d * 0.5, 2, 1);
    },
    sweep({ k, n, d, tip }) {
      if (n >= -3 && n < 7) {
        k.fx.scrape(tip, d, 'root');
        if (n % 2 === 0) k.fx.leaves(tip.x, 0.15, 2, 2.4);
        if (!n) least(k, 'shake', 0.09);
      }
    },
    crown({ k, n, x, d }) {
      if (n !== 1) return;
      const at = x + d * 1.5;
      k.fx.dust(at, 11, 1.4);
      k.fx.debris(at, 9);
      k.fx.leaves(at, 0.4, 8, 4);
      k.fx.shock(at, 0.05, P.mid, 2, 0.32, true);
      least(k, 'shake', 0.2);
    },
    whirl({ k, f, n, tip }) {
      if (n >= -5 && n < 8 && f.t % 2 === 0) k.fx.leaves(tip.x, tip.y, 1, 1.6);
    },
    super({ k, m, n, st, x, y, d }) {
      if (n >= -6 && n <= m.active) k.night = 1;
      if (n === -5) change(k, x, y + 1.1);
      if (st === 1 && n % 3 === 0) k.fx.murk(x + d * 0.4, 1, 1.3);
      if (n === m.active + 9) k.fx.leaves(x, y + 1.1, 22, 4);
    },
    comet({ k, w, f, m, st, x, y }) {
      k.night = 1;
      if (f.t === m.startup - 4) change(k, x, y + 0.8);
      if (st === 1 && w.tick % 2 === 0) k.fx.leaves(x, y + 1.6, 2, 2.4);
    },
    crater({ k, f, x, d }) {
      if (f.t < 20) k.night = 1;
      if (f.t === 1) {
        thump(k, x + d * 0.2, 1.4);
        k.fx.crater(x + d * 0.2, 'root');
        k.punch = 1;
      }
      if (f.t === 21) k.fx.leaves(x, 1.1, 20, 4);
    },
    finale({ k, f, st, n, x, d }) {
      if (st === 1 && !f.touched) {
        k.fx.dust(x - d * 0.6, 3, 1);
        least(k, 'shake', n ? 0.05 : 0.2);
      }
    },
  },
  cues: {
    string(k, x, y) {
      k.fx.leaves(x, y, 18, 5);
      k.fx.shock(x, y, P.mid, 1.6, 0.3);
    },
    heave(k, x) {
      k.fx.leaves(x, 1.4, 6, 2.6);
      least(k, 'shake', 0.07);
    },
    call(k, x) {
      k.fx.dust(x, 6, 1);
    },
    slam(k, x) {
      thump(k, x, 1.1);
      k.fx.thicket(x, 0.4, 0.7);
      least(k, 'punch', 0.6);
    },
    grow(k, x) {
      k.fx.tree(x, 1.9, (DOWN - 8 - LIFT) / 60);
      k.night = 1;
      least(k, 'shake', 0.34);
      least(k, 'punch', 0.5);
    },
    turn(k, x, y) {
      change(k, x, y);
      k.fx.murk(x, 16, 1.2);
    },
    part(k, x, y) {
      k.fx.leaves(x, y, 30, 6);
      k.fx.debris(x, 14);
      least(k, 'shake', 0.2);
    },
  },
  finale({ k, t, v, a, ax, vx }) {
    const { fx } = k,
      y = v.y / 1000,
      d = a.facing;
    if (t > LIFT) k.night = 1;
    if (t < LIFT && t % 4 === 0) fx.stir(vx, t / LIFT);
    if (t % 3 === 0) fx.murk(vx, 1, 2);
    if (SQUEEZE.includes(t as 44)) {
      fx.leaves(vx, y + 1, 14, 4);
      fx.shock(vx, y + 1, P.mid, 1.5, 0.3);
      least(k, 'shake', 0.2);
    }
    // it can be heard before it can be seen
    if (t > TURN && t < PAWS[0] && t % 11 === 0) {
      fx.dust(ax + d * 0.3, 7, 1.2);
      least(k, 'shake', 0.12);
    }
    if (PAWS.includes(t as 96)) {
      fx.claws(vx, y + 1.1, d * (t === PAWS[0] ? 1 : -1), 1.7);
      fx.leaves(vx, y + 1.1, 16, 5);
      least(k, 'shake', 0.32);
      least(k, 'punch', 0.6);
    }
    if (t === DOWN - 1) {
      fx.claws(vx, 1.8, d, 2, -1);
      fx.claws(vx, 1.6, -d, 1.9, -1);
    }
  },
  film({ t, ax, vx, d, far }) {
    const mid = (ax + vx) / 2;
    if (t < LIFT) return { x: mid, y: 1.35, z: 6.8 * far, turn: d * -0.3, up: -0.4, rate: 9 };
    // round the tree, a little from below
    if (t < TURN) return { x: vx - d * 0.3, y: 2, z: 7.6 * far, turn: d * (-0.3 + (t - LIFT) * 0.006), up: -0.9, rate: 8 };
    // over the shoulder of the one who waits in the tree
    if (t < PAWS[0] - 6) return { x: mid, y: 1.75, z: 7 * far, turn: d * 0.42, up: -1, rate: 7 };
    return { x: mid + d * 0.2, y: 1.9, z: 8.4 * far, turn: d * 0.12, up: -0.7, rate: 12 };
  },
  pause: { attack: [0.3, 1.5, 6.2], form: [0.3, 1.5, 6.3], air: 0.3 },
  rite: {
    light: '#d8f59a',
    sign(k, x) {
      k.fx.thicket(x, 0.7, 0.9);
    },
    down(k, x) {
      thump(k, x, 0.9);
    },
  },
};
export default show;
