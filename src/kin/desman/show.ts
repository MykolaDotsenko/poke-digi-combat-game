import { least, type Desk } from '../../render/desk';
import type { Show } from '../../render/show';
import { KNOCKS, LAKE, LOOSE, PART } from './rules';

/** The ring that runs out of a fist: first one, then the answer. */
const rap = (k: Desk, x: number, y: number, r: number) => {
  k.fx.toll(x, y, r, 2);
  k.fx.toll(x, 0.05, r * 0.8, 1, true);
};

export const desman: Show = {
  size: 1.05,
  jump: 7,
  land(k, x) {
    k.fx.dust(x, 9, 1.2);
    k.fx.toll(x, 0.05, 1.2, 2, true);
    least(k, 'shake', 0.06);
  },
  fall(k, x) {
    k.fx.dust(x, 16, 1.7);
    k.fx.debris(x, 6);
    k.fx.toll(x, 0.05, 2, 3, true);
    least(k, 'shake', 0.2);
  },
  hush({ k, w, m, x, y }, u) {
    if (w.freeze % 9 === 0) k.fx.toll(x, y + 1.1, 1.2 + u * 1.4, 2);
    if (w.freeze % 3 === 0) k.fx.bubbles(x, y + 0.6, 2, 0.8, 1.6);
    if (m.id === 'comet' && w.freeze % 9 === 4) k.fx.toll(x, 0.05, 2.4, 2, true);
  },
  chain(k, e) {
    const x = e.x / 1000,
      y = e.y / 1000;
    if (e.heavy) {
      k.fx.bell(x, y, 1.6);
      least(k, 'bolt', 0.8);
      least(k, 'punch', 1);
      least(k, 'shake', 0.36);
      k.hop(2.6);
    } else {
      rap(k, x, y, 1.1);
      least(k, 'shake', 0.09);
    }
  },
  moves: {
    heavy({ k, n, x, y, d }) {
      if (!n) rap(k, x + d * 1.1, y + 1.3, 1);
    },
    rush({ k, f, m, n, x, d }) {
      const { fx } = k,
        [deep] = m.invuln!;
      if (f.t === deep - 2) {
        fx.splash(x, 0.9);
        least(k, 'shake', 0.1);
      } else if (f.t > deep && n < -3) fx.swim(x + d * 0.2, d);
      else if (n >= -3 && n < 0 && f.t % 2 === 0) fx.toll(x, 0.05, 1.1, 1, true);
      if (!n) {
        fx.splash(x + d * 0.2, 1.7);
        fx.debris(x, 8);
        least(k, 'shake', 0.24);
        least(k, 'punch', 0.35);
      }
      if (n === m.active + 8) {
        fx.dust(x, 10, 1.2);
        fx.toll(x, 0.05, 1.5, 2, true);
      }
    },
    rise({ k, n, x, d }) {
      if (n) return;
      k.fx.splash(x + d * 0.4, 1.9);
      k.fx.toll(x, 1, 1.8, 3);
      k.fx.dust(x, 10, 1.6);
      least(k, 'shake', 0.26);
      least(k, 'punch', 0.3);
    },
    dive({ k, w, f, st, x, y }) {
      if (st === 1 && f.y > 0 && w.tick % 2 === 0) k.fx.bubbles(x, y + 1.2, 1, 0.6, 2);
    },
    shot({ k, f, m, n, x, d }) {
      if (f.t === Math.round(m.startup * 0.55)) k.fx.toll(x + d * 0.1, 2, 0.5, 2);
      if (!n) {
        k.fx.knock(x + d * 0.85, 0.7);
        least(k, 'shake', 0.12);
      }
    },
    trick({ k, n, x, d }) {
      if (n === 6) k.fx.toll(x + d * 0.4, 0.05, 0.7, 2, true);
    },
    lunge({ k, f, st, x, d }) {
      if (st !== 1) return;
      k.fx.drops(x - d * 0.5, 2, 3, 0.3);
      if (f.t % 3 === 0) k.fx.toll(x - d * 0.3, 0.05, 0.9, 1, true);
    },
    sweep({ k, n, d, tip }) {
      if (n >= -4 && n < 9) {
        k.fx.scrape(tip, d, 'hum');
        if (n === 0) least(k, 'shake', 0.09);
      }
    },
    tail({ k, f, n, tip }) {
      if (n >= -4 && n < 7 && f.t % 2 === 0) k.fx.trail(tip.x, tip.y, 'hum');
    },
    crown({ k, n, x, d }) {
      if (n !== 1) return;
      k.fx.knock(x + d * 1.15, 1);
      least(k, 'shake', 0.18);
    },
    stamp({ k, n, x, d }) {
      if (n) return;
      k.fx.knock(x + d * 0.85, 0.5);
      least(k, 'shake', 0.1);
    },
    blast({ k, f, m, n, x, d }) {
      if (f.t === Math.round(m.startup * 0.4)) k.fx.toll(x - d * 0.2, 1.4, 0.7, 2);
      if (n) return;
      rap(k, x + d * 1.4, 1.3, 1.9);
      k.fx.dust(x - d * 0.4, 9, 1.3);
      least(k, 'shake', 0.18);
    },
    super({ k, f, m, n, st, x, d }) {
      if (st === 0 && f.t % 4 === 0) k.fx.toll(x + d * 0.4, 1.4, 0.6 + (f.t / m.startup) * 0.6, 1);
      if (st === 1 && f.nth < 7 && n % 8 === 0) k.fx.toll(x + d * 0.9, 1.3, 0.8, 1);
    },
    comet({ k, w, st, x, y }) {
      if (st === 0) return;
      k.fx.trail(x - 0.4, y + 1.2, 'hum');
      k.fx.trail(x + 0.4, y + 1.2, 'hum');
      if (w.tick % 4 === 0) k.fx.toll(x, y + 0.9, 1.3, 1);
      if (w.tick % 2 === 0) k.fx.bubbles(x, y + 1.6, 1, 0.7, 2.4);
    },
    crater({ k, f, x }) {
      if (f.t === 1) {
        k.fx.crater(x, 'hum');
        k.fx.crash(x, 'hum');
        k.shake = 0.48;
        k.punch = 1;
        k.hop(3);
      } else if (f.t < 24 && f.t % 6 === 0) k.fx.toll(x, 0.05, 2 + f.t * 0.12, 2, true);
    },
    finale({ k, f, m, st, n, x, d }) {
      if (st === 1 && !f.touched && n % 2 === 0) {
        k.fx.toll(x + d * (1 + (n * m.wave!) / 1000), 0.05, 1, 1, true);
        k.fx.drops(x + d * (1 + (n * m.wave!) / 1000), 3, 3.5, 0.2);
        least(k, 'shake', n ? 0.06 : 0.2);
      }
    },
  },
  cues: {
    listen(k, x) {
      k.fx.toll(x, 0.05, 1.6, 2, true);
    },
    knock(k, x) {
      k.fx.knock(x, 1.2);
      k.fx.toll(x, 1, 1.6, 2);
      least(k, 'shake', 0.22);
      least(k, 'punch', 0.35);
    },
    // The floor lets go of the opponent, and a second lake opens overhead.
    part(k, x) {
      k.fx.splash(x, 2.2);
      k.fx.above(x, 6.2, (LOOSE + 14 - PART) / 60);
      least(k, 'shake', 0.2);
      least(k, 'bolt', 0.5);
    },
    lake(k, x, y) {
      k.fx.toll(x, y, 2.6, 4);
      k.fx.bubbles(x, y, 14, 1.2, 0.6);
      least(k, 'punch', 0.7);
      least(k, 'shake', 0.2);
    },
    loose(k, x, y) {
      k.fx.toll(x, y, 2, 2);
      k.fx.drops(x, 10, 1.5, 0.8);
    },
    spin(k, x, y) {
      k.fx.toll(x, y, 1.6, 2);
      k.fx.dust(x, 5, 1.2);
    },
    slam(k, x) {
      k.fx.splash(x, 1.9);
      k.fx.debris(x, 14);
      k.fx.dust(x, 18, 1.9);
      k.shake = 0.44;
      least(k, 'punch', 0.7);
    },
  },
  finale({ k, t, v, vx }) {
    const { fx } = k,
      y = v.y / 1000;
    if (t < KNOCKS[0] - 6 && t % 8 === 0) fx.toll(vx, 0.05, 0.9, 1, true);
    if (t > PART && t < LAKE) {
      // Rain that falls upwards.
      fx.bubbles(vx, 0.3 + ((t - PART) / 34) * 4, 2, 0.9, 5);
      if (t % 5 === 0) fx.toll(vx, 0.05, 1.5, 2, true);
      if (t % 4 === 0) fx.trail(vx, y, 'hum');
    }
    if (t >= LAKE && t < LOOSE && t % 7 === 0) fx.toll(vx, y + 0.5, 1.6, 2);
    if (t > LOOSE) {
      fx.trail(vx, y + 1, 'hum');
      fx.trail(vx, y + 1.5, 'hum');
      least(k, 'shake', 0.05);
    }
  },
  film({ t, v, ax, vx, d, far }) {
    const mid = (ax + vx) / 2,
      y = v.y / 1000;
    if (t < PART) return { x: mid, y: 1.25, z: 6.8 * far - t * 0.012, turn: d * -0.34, up: -0.35, rate: 9 };
    if (t < LOOSE) return { x: mid + (vx - mid) * 0.5, y: 1.6 + y * 0.56, z: (9.4 + y * 0.5) * far, turn: d * -0.18, up: -1.5, rate: 8 };
    return { x: mid, y: 1.7 + y * 0.32, z: 9 * far, turn: d * 0.16, up: -0.3, rate: 11 };
  },
  pause: { attack: [0.35, 1.35, 6], form: [0.3, 1.4, 6.2], air: 0.3 },
  rite: {
    light: '#ffc0e0',
    sign({ fx }, x) {
      fx.splash(x, 0.9);
      fx.toll(x, 1.1, 1.1, 3);
    },
    down(k, x) {
      k.fx.splash(x, 1.5);
      k.fx.dust(x, 10, 1.3);
      least(k, 'shake', 0.18);
    },
  },
};
