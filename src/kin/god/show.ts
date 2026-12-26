import { least, type Desk } from '../../render/desk';
import { PALETTE } from '../../render/fx/pool';
import type { Show } from '../../render/show';
import { AXES, FALL, GRIP, PART, SKY, TURN } from './rules';

const P = PALETTE.thunder;
/** One bolt from the clouds to a place on the floor, with the light it throws on everything. */
export const strike = (k: Desk, x: number, big = 1) => {
  k.fx.thunder(x, big);
  least(k, 'bolt', 0.55 * big);
  least(k, 'shake', 0.2 * big);
  least(k, 'punch', 0.32 * big);
};
const down = (k: Desk, x: number) => {
  k.fx.crater(x, 'thunder');
  k.fx.crash(x, 'thunder');
  k.shake = 0.5;
  k.punch = 1;
  k.hop(3);
};

export const god: Show = {
  size: 1.16,
  jump: 8,
  land(k, x) {
    k.fx.dust(x, 10, 1.3);
    least(k, 'shake', 0.06);
  },
  fall(k, x) {
    k.fx.dust(x, 18, 1.8);
    k.fx.debris(x, 7);
    least(k, 'shake', 0.22);
  },
  hush({ k, w, m, x, y }, u) {
    if (w.freeze % 2 === 0) k.fx.aura(x, y, 2.4, 'thunder', true);
    if (m.id === 'super' && w.freeze % 7 === 0) k.fx.feathers(x, y + 1.2, 3 + Math.round(u * 5), 2.2);
    if (m.id === 'comet' && w.freeze % 8 === 0) k.fx.loom(x, 0.5);
  },
  chain(k, e) {
    const x = e.x / 1000,
      y = e.y / 1000;
    if (e.heavy) {
      strike(k, x, 1.3);
      k.fx.feathers(x, y, 14, 5);
      k.hop(2.6);
    } else k.fx.feathers(x, y, 5, 3);
  },
  moves: {
    heavy({ k, n, x, d }) {
      if (!n) k.fx.dust(x - d * 0.4, 6, 1.1);
    },
    rush({ k, f, m, st, n, x, y, d }) {
      if (st === 1) k.fx.trail(x - d * 0.4, y + 1.2, 'thunder');
      if (st === 1 && f.t % 5 === 0) {
        k.fx.dust(x - d * 0.7, 6, 1);
        least(k, 'shake', 0.07);
      }
      if (st === 2 && !f.touched && n === m.active) k.fx.dust(x + d * 0.5, 12, 1.4);
    },
    rise({ k, n, st, x, y, d }) {
      if (!n) {
        k.fx.crawl(x + d * 0.4, 1, 0.03, 1);
        k.fx.dust(x, 10, 1.4);
        least(k, 'bolt', 0.35);
        least(k, 'shake', 0.18);
      }
      if (st === 1) k.fx.trail(x + d * 0.5, y + 2, 'thunder');
    },
    dive({ k, w, f, st, x, y, d }) {
      if (st === 1 && f.y > 0 && w.tick % 2 === 0) k.fx.trail(x + d * 0.4, y + 0.9, 'thunder');
    },
    shot({ k, f, m, n, x, d, tip }) {
      if (n < -2 && f.t > 4 && f.t % 3 === 0) k.fx.spark(tip.x, tip.y, tip.z);
      if (!n) {
        k.fx.dust(x + d * 0.9, 9, 1.2);
        k.fx.shock(x + d * 0.9, 0.05, P.mid, 1.7, 0.3, true);
        least(k, 'shake', 0.12);
      }
      if (n === m.active + 6) k.fx.dust(x, 3, 0.8);
    },
    trick({ k, n, x, y }) {
      if (n === 0) {
        k.fx.shock(x, y + 2.9, P.mid, 1.4, 0.3);
        least(k, 'bolt', 0.3);
      }
    },
    lunge({ k, f, st, x, d }) {
      if (st === 1 && f.t % 2 === 0) k.fx.dust(x - d * 0.5, 2, 1);
    },
    sweep({ k, n, d, tip }) {
      if (n >= -3 && n < 7) {
        k.fx.scrape(tip, d, 'thunder');
        if (!n) least(k, 'shake', 0.09);
      }
    },
    crown({ k, n, x, d }) {
      if (n !== 1) return;
      const at = x + d * 1.3;
      k.fx.dust(at, 11, 1.4);
      k.fx.debris(at, 8);
      k.fx.shock(at, 0.05, P.mid, 2, 0.32, true);
      least(k, 'shake', 0.2);
    },
    stamp({ k, n, x, d }) {
      if (n) return;
      k.fx.dust(x + d * 0.9, 8, 1);
      k.fx.debris(x + d * 0.9, 4);
      least(k, 'shake', 0.12);
    },
    whirl({ k, f, n, tip }) {
      if (n >= -5 && n < 8 && f.t % 2 === 0) k.fx.trail(tip.x, tip.y, 'thunder');
    },
    super({ k, m, n, st, x, y, d }) {
      if (st === 0) return;
      const { up, hang } = m.soar!;
      if (!n) {
        k.fx.feathers(x, 1.2, 22, 4.5);
        k.fx.dust(x, 16, 1.9);
        k.fx.shock(x, 0.05, P.mid, 3, 0.45, true);
        least(k, 'shake', 0.22);
      }
      if (n > up && n < up + hang && n % 2 === 0) k.fx.aura(x, y, 1.2, 'thunder', true);
      if (n >= up + hang) {
        k.fx.trail(x - d * 0.2, y + 1, 'thunder');
        k.fx.trail(x + d * 0.2, y + 0.6, 'thunder');
      }
    },
    aerie({ k, f, x, d }) {
      if (f.t !== 1) return;
      down(k, x + d * 0.3);
      strike(k, x + d * 0.3, 1.5);
      k.fx.feathers(x, 1, 26, 6);
    },
    comet({ k, w, st, x, y, d }) {
      if (st === 0) return;
      k.fx.trail(x + d * 0.4, y + 1, 'thunder');
      k.fx.trail(x, y + 1.6, 'thunder');
      if (w.tick % 5 === 0) k.fx.spark(x + d * 0.5, y + 0.8, 0.4);
    },
    crater({ k, f, x, d }) {
      if (f.t === 1) {
        down(k, x + d * 0.4);
        strike(k, x + d * 0.4, 1.3);
      } else if (f.t === 9) for (const s of [-1.5, 1.5]) k.fx.crawl(x + s, 1.2, 0.03, 1);
    },
    finale({ k, f, m, st, n, x, y, d }) {
      if (st === 1 && !f.touched) {
        k.fx.dust(x - d * 0.6, 3, 1);
        least(k, 'shake', n ? 0.05 : 0.2);
      }
      if (st === 2 && f.touched && n < m.active + 30 && f.t % 3 === 0) k.fx.aura(x, y, 2.4, 'thunder', true);
    },
  },
  cues: {
    string(k, x) {
      strike(k, x, 0.9);
    },
    heave(k, x) {
      k.fx.dust(x, 7, 1);
      least(k, 'shake', 0.07);
    },
    call(k, x) {
      k.fx.loom(x, 0.26);
    },
    slam(k, x) {
      strike(k, x, 1.1);
      k.fx.dust(x, 16, 1.8);
      k.fx.debris(x, 14);
      k.shake = 0.42;
      least(k, 'punch', 0.6);
    },
    turn(k, x, y) {
      k.fx.feathers(x, y + 0.2, 28, 5);
      k.fx.shock(x, y, P.core, 2.4, 0.35);
      least(k, 'bolt', 0.7);
    },
    grip(k, x, y) {
      k.fx.feathers(x, y, 9, 3);
      k.fx.shock(x, y, P.mid, 1.4, 0.25);
      least(k, 'punch', 0.5);
      least(k, 'shake', 0.16);
    },
    part(k, x, y) {
      k.fx.feathers(x, y, 16, 4);
      k.fx.shock(x, y, P.core, 2.6, 0.3);
      least(k, 'bolt', 0.8);
      least(k, 'shake', 0.14);
    },
    fall(k, x, y) {
      k.fx.feathers(x, y, 20, 5);
      k.fx.shock(x, y, P.mid, 1.8, 0.3);
    },
  },
  finale({ k, t, a, v, ax, ay, vx }) {
    const { fx } = k,
      y = v.y / 1000,
      d = a.facing;
    if (AXES.includes(t as 16)) {
      fx.arc(ax + d * 0.9, ay + (t === AXES[0] ? 1.4 : 1.7), d, 1.8, t === AXES[0] ? -0.6 : 0.9, 'thunder');
      fx.debris(vx, 8);
      least(k, 'shake', 0.26);
    }
    if (t < TURN && t % 10 === 0) fx.loom(vx, 0.4);
    if (t > GRIP && t < PART) {
      if (t % 4 === 0) fx.feathers(vx, y + 2.1, 2, 2);
      if (t % 9 === 0) fx.spark(vx + (Math.random() - 0.5) * 2, y + 1.6, 0.2);
      if (t < GRIP + 16) fx.dust(vx, 3, 1.6);
    }
    if (t > PART && t < FALL && t % 3 === 0) fx.trail(vx, y + 1, 'thunder');
    if (t > FALL) {
      fx.trail(ax + d * 0.3, ay + 1, 'thunder');
      fx.trail(ax, ay + 1.7, 'thunder');
      if (t % 5 === 0) {
        fx.thunder(vx + (t % 2 ? 1.6 : -1.6), 0.7);
        least(k, 'bolt', 0.5);
      }
      least(k, 'shake', 0.07);
    }
  },
  film({ t, a, v, ax, vx, d, far }) {
    const mid = (ax + vx) / 2,
      y = v.y / 1000,
      up = y / (SKY / 1000);
    if (t < TURN) return { x: mid, y: 1.35, z: 6.6 * far - t * 0.01, turn: d * -0.34, up: -0.4, rate: 9 };
    if (t < GRIP) return { x: mid, y: 2.5, z: 9.2 * far, turn: d * -0.3, up: -0.9, rate: 9 };
    // up with them, looking from below
    if (t < PART) return { x: vx, y: 2.35 + y, z: (8.6 + up) * far, turn: d * (-0.3 + (t - GRIP) * 0.007), up: -1.3, rate: 11 };
    if (t < FALL) return { x: mid, y: 2.1 + y, z: 10 * far, turn: d * 0.1, up: -0.5, rate: 10 };
    // and down between the two of them
    return { x: mid, y: 1.5 + (a.y + v.y) / 2300, z: 10 * far, turn: d * 0.18, up: -0.5, rate: 16 };
  },
  pause: { attack: [0.3, 1.5, 6.2], form: [0.3, 1.5, 6.3], air: 0.3 },
  rite: {
    light: '#ffe9a0',
    sign(k, x) {
      k.fx.thunder(x, 0.6);
      least(k, 'bolt', 0.4);
    },
    down(k, x) {
      k.fx.dust(x, 14, 1.5);
      k.fx.debris(x, 7);
      least(k, 'shake', 0.24);
    },
  },
};
