import { least, type Desk } from '../../render/desk';
import { PALETTE } from '../../render/fx/pool';
import type { Show } from '../../render/show';
import { BACK, DOWN, HIGH, KICK, MAN, NOON, PASS, TOSS, TURN } from './rules';

const P = PALETTE.sun;
/** Where the second sun hangs: over the head of the one it is meant for, metres. */
const ZENITH = 5.1;
/** A burst of light, and there is somebody else in it. */
const change = (k: Desk, x: number, y: number) => {
  k.fx.dawn(x, y, 2.6, 0.5, -0.4);
  k.fx.glints(x, y, 26, 6);
  k.fx.shock(x, 0.05, P.mid, 3, 0.45, true);
  k.fx.dust(x, 9, 1.5);
  least(k, 'bolt', 0.5);
};
const clatter = (k: Desk, x: number, big = 1) => {
  k.fx.dust(x, Math.round(9 * big), 1.4);
  k.fx.debris(x, Math.round(5 * big));
  least(k, 'shake', 0.12 * big);
};

const show: Partial<Show> = {
  size: 1.14,
  jump: 5,
  always({ k, w, f, x, y }) {
    if (f.form === 2 && f.state !== 'surging' && w.tick % 8 === 0) k.fx.glints(x, y + 1.3, 1, 1.2);
  },
  hush({ k, w, m, x, y, rig }, u) {
    if (w.freeze % 2 === 0) k.fx.gather(rig.core, 'sun', u);
    if (w.freeze % 12 === 0) k.fx.dawn(x, y + 1.3, 1.2 + 1.6 * u, 0.4, -0.5);
    if (m.id === 'comet' && w.freeze % 5 === 0) k.fx.glints(x, y + 1.6, 4, 4);
  },
  chain(k, e) {
    const x = e.x / 1000;
    k.fx.dawn(x, 1.4, 2.4, 0.4);
    k.fx.shock(x, 1.3, P.core, 2.8, 0.35);
    k.fx.spray(x, 1.2, 26, P.mid, 9, 5, 0.6);
    clatter(k, x, 2);
    least(k, 'punch', 0.9);
    least(k, 'bolt', 0.4);
    k.hop(2.4);
  },
  moves: {
    heavy({ k, n, x, d, tip }) {
      if (n >= -2 && n < 3) k.fx.trail(tip.x, tip.y, 'sun');
      if (!n) {
        k.fx.dust(x - d * 0.4, 5, 1);
        k.fx.shock(x + d * 1.9, 1.35, P.mid, 0.7, 0.18);
      }
    },
    rush({ k, f, m, st, n, x, y, d }) {
      if (st !== 1) return;
      if (f.t % 2 === 0) k.fx.wake(x, y + 1.2, d);
      if (!n) k.fx.dawn(x + d * 0.7, 1.3, 1.1, 0.3, 0.7);
      if (n % 4 === 0) k.fx.dust(x - d * 0.6, 4, 1);
      if (n === m.active - 1 && !f.touched) k.fx.dust(x + d * 0.4, 8, 1.2);
    },
    rise({ k, n, st, x, y, d }) {
      if (!n) {
        k.fx.dawn(x + d * 0.4, 0.5, 1.9, 0.45);
        k.fx.shock(x + d * 0.4, 0.05, P.mid, 2.2, 0.4, true);
        least(k, 'shake', 0.14);
      }
      if (st === 1) {
        k.fx.trail(x + d * 0.4, y + 2.4, 'sun');
        k.fx.glints(x + d * 0.4, y + 1.8, 1, 2);
      }
    },
    dive({ k, w, f, st, x, y, d }) {
      if (st === 1 && f.y > 0 && w.tick % 2 === 0) k.fx.trail(x + d * 0.6, y + 0.7, 'sun');
    },
    shot({ k, m, n, x, y, d, tip }) {
      if (n < -2 && n > -m.startup + 3 && n % 2 === 0) k.fx.glints(tip.x, tip.y, 1, 1.4);
      if (!n) {
        k.fx.dawn(x + d * 0.9, y + 1.3, 1.1, 0.25, 0.7);
        least(k, 'shake', 0.05);
      }
    },
    trick({ k, n, x, d }) {
      if (n > -8 && n < 0 && n % 2 === 0) k.fx.glints(x + d * 0.8, 1.6, 2, 2);
      if (!n) {
        k.fx.dawn(x + d * 1, 1.6, 2.7, 0.5, 0.7);
        k.fx.shock(x + d * 1, 1.6, P.core, 2.2, 0.35);
        least(k, 'bolt', 0.35);
        least(k, 'punch', 0.2);
      }
    },
    lunge({ k, f, st, x, y, d }) {
      if (st === 1 && f.t % 2 === 0) k.fx.wake(x, y + 1.3, d);
    },
    sweep({ k, n, d, tip }) {
      if (n >= -3 && n < 7) {
        k.fx.scrape(tip, d, 'sun');
        if (!n) least(k, 'shake', 0.08);
      }
    },
    crown({ k, n, x, d }) {
      if (n !== 1) return;
      const at = x + d * 1.8;
      clatter(k, at, 1.2);
      k.fx.shock(at, 0.05, P.mid, 1.9, 0.32, true);
      k.fx.scar(at, 0.1, 1.2, 0.09, P.mid, 0.9);
    },
    whirl({ k, f, n, tip }) {
      if (n >= -5 && n < 8 && f.t % 2 === 0) k.fx.trail(tip.x, tip.y, 'sun');
    },
    super({ k, m, n, st, x, y, d }) {
      if (n === -9) change(k, x, y + 1.2);
      if (n === -3) k.fx.shock(x, 0.05, P.core, 2.2, 0.3, true);
      if (st === 1) {
        k.fx.wake(x, y + 1.5, d);
        if (n % 6 === 0) clatter(k, x + d * 0.5, 0.8);
        if (n % 3 === 0) least(k, 'shake', 0.07);
      }
      if (n === m.active + 1) clatter(k, x + d * 0.6, 1.6);
      if (n === m.active + 9) change(k, x, y + 1.1);
    },
    comet({ k, w, st, x, y, d }) {
      if (st === 0) return;
      k.fx.trail(x + d * 0.4, y + 0.6, 'sun');
      k.fx.trail(x, y + 1.8, 'sun');
      if (w.tick % 3 === 0) k.fx.glints(x, y + 1.2, 2, 3);
    },
    crater({ k, f, x, d }) {
      if (f.t !== 1) return;
      k.fx.noon(x + d * 0.3, 1.1, 0.7);
      k.bolt = Math.max(k.bolt, 0.8);
      k.punch = 1;
      least(k, 'shake', 0.34);
    },
    finale({ k, f, st, n, x, d }) {
      if (st === 1 && !f.touched) {
        k.fx.dust(x - d * 0.6, 3, 1);
        if (n % 2 === 0) k.fx.wake(x, 1.3, d);
        least(k, 'shake', n ? 0.04 : 0.16);
      }
    },
  },
  cues: {
    string(k, x, y) {
      k.fx.dawn(x, y, 1.9, 0.4);
      k.fx.glints(x, y, 16, 5);
    },
    heave(k, x) {
      k.fx.dust(x, 6, 1);
      least(k, 'shake', 0.06);
    },
    call(k, x, y) {
      k.fx.glints(x, y, 10, 3);
    },
    slam(k, x) {
      k.fx.dawn(x, 0.3, 1.8, 0.45);
      clatter(k, x, 2.2);
      k.fx.shock(x, 0.05, P.mid, 2.8, 0.42, true);
      least(k, 'punch', 0.6);
    },
    toss(k, x, y) {
      k.fx.dawn(x, y, 1.3, 0.35);
      k.fx.spray(x, y, 16, P.mid, 3, 11, 0.5);
      least(k, 'bolt', 0.3);
    },
    turn(k, x, y) {
      change(k, x, y);
    },
    hoof(k, x) {
      clatter(k, x, 1.4);
    },
    man(k, x, y) {
      change(k, x, y);
    },
    noon(k, x) {
      k.fx.beam(x, 0.1, 0.9, '#ffe9a0');
      k.fx.shock(x, ZENITH, P.core, 3.4, 0.5);
      k.bolt = Math.max(k.bolt, 0.9);
      least(k, 'shake', 0.24);
      least(k, 'punch', 0.7);
    },
  },
  finale({ k, t, a, v, ax, vx }) {
    const { fx } = k,
      y = v.y / 1000,
      d = a.facing;
    // the shield climbs, and stays up there as a second sun
    if (t > TOSS && t < DOWN + 4) {
      const u = Math.min(1, (t - TOSS) / 14),
        rise = 1 - (1 - u) ** 2;
      fx.second(ax * (1 - rise) + vx * rise, 2.3 + (ZENITH - 2.3) * rise, t < NOON ? 0.15 + 0.5 * u : Math.min(1, 0.65 + (t - NOON) / 14));
    }
    if (t > TURN + 8 && t < KICK - 12) {
      fx.wake(ax, 1.5, d);
      if (t % 5 === 0) fx.hoof(ax - d * 0.5, d, 0.7);
      if (t % 6 === 0) least(k, 'shake', 0.12);
    }
    if (t === BACK) clatter(k, ax, 1.6);
    if (PASS.includes(t as 62)) {
      fx.dawn(vx, 1.4, 1.9, 0.35);
      fx.spray(vx, 1.2, 20, P.mid, 8, 4, 0.5);
      least(k, 'shake', 0.26);
      least(k, 'punch', 0.45);
    }
    if (t === KICK) {
      fx.dawn(vx, 1.5, 2.2, 0.4);
      fx.shock(vx, 1.4, P.core, 2.4, 0.3);
      clatter(k, vx, 1.6);
      least(k, 'punch', 0.7);
    }
    if (t > KICK && t < NOON && t % 3 === 0) fx.trail(vx, y + 0.8, 'sun');
    if (t > NOON && t < DOWN) {
      if (t % 2 === 0) fx.beam(vx, 0.04, 0.12, '#fff2b8');
      fx.glints(vx, y + 1, 2, 4);
      least(k, 'shake', 0.1);
    }
    if (t === DOWN) fx.noon(vx, HIGH / 1500, 0.8);
  },
  film({ t, a, v, ax, vx, d, far }) {
    const mid = (ax + vx) / 2;
    if (t < TOSS) return { x: mid, y: 1.35, z: 6.6 * far, turn: d * -0.32, up: -0.4, rate: 9 };
    if (t < TURN) return { x: mid, y: 2.5, z: 8.6 * far, turn: d * -0.26, up: -1.1, rate: 9 };
    // low beside the track, the horse goes by
    if (t < KICK - 8) return { x: vx + (ax - vx) * 0.3, y: 1.5, z: 8 * far, turn: a.facing * 0.2, up: -0.9, rate: 8 };
    if (t < MAN) return { x: mid, y: 1.9, z: 7.4 * far, turn: d * -0.22, up: -0.9, rate: 12 };
    // up with him into the light, and down
    if (t < DOWN) return { x: mid, y: 2 + v.y / 2100, z: 9.4 * far, turn: d * 0.08, up: -0.9, rate: 11 };
    return { x: mid, y: 1.6, z: 9 * far, turn: d * 0.16, up: -0.5, rate: 14 };
  },
  pause: { attack: [0.3, 1.5, 6.1], form: [0.3, 1.5, 6.3], air: 0.3 },
  rite: {
    light: '#ffe08a',
    sign(k, x) {
      k.fx.dawn(x, 0.4, 1.5, 0.5);
      k.fx.beam(x, 0.05, 0.3, '#ffd98a');
      least(k, 'bolt', 0.3);
    },
    down(k, x) {
      k.fx.noon(x, 0.7, 0.5);
    },
  },
};
export default show;
