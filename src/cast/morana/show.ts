import { least, type Desk } from '../../render/desk';
import { PALETTE } from '../../render/fx/pool';
import type { Show } from '../../render/show';
import { AXES, FALL, GRIP, PART, TURN } from '../../kin/god/rules';

const P = PALETTE.hush;
/** Where the others have a thunderclap she has a hush: a pale ring runs out over the floor, feathers come down, and for a moment it is night. */
const still = (k: Desk, x: number, big = 1) => {
  k.fx.shock(x, 0.05, P.core, 4.4 * big, 0.8, true);
  k.fx.shock(x, 0.06, P.mid, 2.6 * big, 0.6, true);
  k.fx.down(x, 1.5, Math.round(8 * big), 2.6);
  k.fx.sand(x, 1.6, Math.round(14 * big), 2.4);
  k.night = Math.max(k.night, 0.5 * big);
  least(k, 'shake', 0.1 * big);
  least(k, 'punch', 0.3 * big);
};
const fallen = (k: Desk, x: number) => {
  k.fx.crater(x, 'hush');
  k.fx.crash(x, 'hush');
  k.shake = 0.4;
  k.punch = 1;
  k.hop(2.6);
};
/** Feathers in the air, and there is somebody else in them. */
const change = (k: Desk, x: number, y: number) => {
  k.fx.down(x, y + 0.2, 30, 5);
  k.fx.shock(x, y, P.core, 2.4, 0.4);
  k.night = Math.max(k.night, 0.7);
};

const show: Partial<Show> = {
  size: 1.1,
  jump: 4,
  land(k, x) {
    k.fx.dust(x, 5, 1);
  },
  always({ k, w, f, x, y }) {
    // She is cold to stand next to: now and then a feather leaves the mantle.
    if (f.state !== 'surging' && f.state !== 'ko' && w.tick % (f.form === 2 ? 9 : 34) === 0) k.fx.down(x, y + 1.5, 1, 0.5);
  },
  hush({ k, w, m, x, y }, u) {
    if (w.freeze % 2 === 0) k.fx.aura(x, y, 2.4, 'hush', true);
    if (m.id === 'super' && w.freeze % 6 === 0) k.fx.down(x, y + 1.2, 2 + Math.round(u * 4), 2);
    if (m.id === 'comet' && w.freeze % 8 === 0) k.fx.sand(x, y + 2.4, 8, 2);
  },
  chain(k, e) {
    const x = e.x / 1000,
      y = e.y / 1000;
    if (e.heavy) {
      still(k, x, 1.2);
      k.fx.down(x, y, 12, 5);
      k.hop(2.2);
    } else k.fx.down(x, y, 5, 3);
  },
  moves: {
    heavy({ k, n, x, d, tip }) {
      if (!n) k.fx.dust(x - d * 0.4, 4, 0.9);
      if (n >= -3 && n < 3) k.fx.sand(tip.x, tip.y, 1, 0.2);
    },
    rush({ k, f, st, x, y, d }) {
      if (st === 1) k.fx.trail(x - d * 0.4, y + 1.2, 'hush');
      if (st === 1 && f.t % 4 === 0) k.fx.down(x - d * 0.6, y + 1.1, 1, 1.4);
    },
    rise({ k, n, st, x, y, d }) {
      if (!n) {
        k.fx.down(x, 0.6, 8, 3);
        k.fx.dust(x, 6, 1.2);
      }
      if (st === 1) k.fx.trail(x + d * 0.5, y + 2, 'hush');
    },
    dive({ k, w, f, st, x, y, d }) {
      if (st === 1 && f.y > 0 && w.tick % 2 === 0) k.fx.trail(x + d * 0.4, y + 0.9, 'hush');
    },
    // she blows it off the palm
    shot({ k, f, n, x, y, d, tip }) {
      if (n < -2 && f.t > 4 && f.t % 3 === 0) k.fx.sand(tip.x, tip.y, 1, 0.3);
      if (!n) {
        k.fx.down(x + d * 0.8, y + 1.3, 3, 1.6);
        k.fx.shock(x + d * 0.8, y + 1.3, P.mid, 0.7, 0.25);
      }
    },
    // The lullaby: rings go out from the poppy head, slow enough to count.
    trick({ k, f, m, n, x, y, d }) {
      if (n < 0 && f.t > 3 && f.t % 7 === 0) k.fx.shock(x + d * 0.3, y + 1.7, P.mid, 0.3 + (f.t / m.startup) * 0.5, 0.4);
      if (n < 0 && f.t % 2 === 0) k.fx.sand(x + d * 0.3, y + 1.8, 1, 0.5);
      if (!n) {
        for (const [r, life] of [
          [2.6, 0.7],
          [1.7, 0.55],
          [0.9, 0.4],
        ])
          k.fx.shock(x, y + 1.3, r > 2 ? P.mid : P.core, r, life);
        k.fx.shock(x, 0.05, P.mid, 3, 0.7, true);
        k.fx.sand(x, y + 1.4, 26, 4.4);
        k.night = Math.max(k.night, 0.45);
      }
    },
    lunge({ k, f, st, x, y, d }) {
      if (st === 1 && f.t % 2 === 0) k.fx.trail(x - d * 0.4, y + 1.2, 'hush');
    },
    sweep({ k, n, d, tip }) {
      if (n >= -3 && n < 7) k.fx.scrape(tip, d, 'hush');
    },
    crown({ k, n, x, d }) {
      if (n !== 1) return;
      const at = x + d * 1.3;
      k.fx.dust(at, 8, 1.2);
      k.fx.shock(at, 0.05, P.mid, 1.8, 0.4, true);
      k.fx.sand(at, 0.5, 10, 1.4);
      least(k, 'shake', 0.14);
    },
    stamp({ k, n, x, d }) {
      if (n) return;
      k.fx.dust(x + d * 0.9, 5, 0.9);
      least(k, 'shake', 0.07);
    },
    whirl({ k, f, n, tip }) {
      if (n >= -5 && n < 8 && f.t % 2 === 0) k.fx.trail(tip.x, tip.y, 'hush');
    },
    super({ k, m, n, st, x, y, d }) {
      if (st === 0) return;
      const { up, hang } = m.soar!;
      if (!n) {
        change(k, x, 1.1);
        k.fx.dust(x, 10, 1.6);
      }
      if (n > up && n < up + hang && n % 2 === 0) k.fx.aura(x, y, 1.2, 'hush', true);
      if (n >= up + hang) {
        k.fx.trail(x - d * 0.2, y + 1, 'hush');
        if (n % 2 === 0) k.fx.down(x, y + 0.8, 1, 1.5);
      }
    },
    aerie({ k, f, x, d }) {
      if (f.t !== 1) return;
      fallen(k, x + d * 0.3);
      still(k, x + d * 0.3, 1.5);
      k.fx.down(x, 1, 22, 6);
    },
    comet({ k, w, st, x, y, d }) {
      if (st === 0) return;
      k.fx.trail(x + d * 0.4, y + 1, 'hush');
      k.fx.trail(x, y + 1.6, 'hush');
      if (w.tick % 4 === 0) k.fx.down(x, y + 1.2, 1, 1.4);
    },
    crater({ k, f, x, d }) {
      if (f.t === 1) {
        fallen(k, x + d * 0.4);
        still(k, x + d * 0.4, 1.3);
      } else if (f.t === 9) for (const s of [-1.6, 1.6]) k.fx.shock(x + s, 0.05, P.mid, 1.2, 0.5, true);
    },
    finale({ k, f, m, st, n, x, y, d }) {
      if (st === 1 && !f.touched) {
        k.fx.dust(x - d * 0.6, 2, 0.9);
        least(k, 'shake', n ? 0.03 : 0.12);
      }
      if (st === 2 && f.touched && n < m.active + 30 && f.t % 3 === 0) k.fx.aura(x, y, 2.4, 'hush', true);
    },
  },
  cues: {
    string(k, x) {
      still(k, x, 0.8);
    },
    heave(k, x) {
      k.fx.dust(x, 5, 1);
      least(k, 'shake', 0.05);
    },
    call(k, x, y) {
      k.fx.shock(x, y, P.mid, 1.1, 0.4);
      k.fx.sand(x, y, 8, 1.4);
    },
    slam(k, x) {
      still(k, x, 1.1);
      k.fx.dust(x, 12, 1.6);
      k.shake = 0.3;
      least(k, 'punch', 0.6);
    },
    turn(k, x, y) {
      change(k, x, y);
    },
    grip(k, x, y) {
      k.fx.down(x, y, 9, 3);
      k.fx.shock(x, y, P.mid, 1.4, 0.3);
      least(k, 'punch', 0.5);
      least(k, 'shake', 0.12);
    },
    part(k, x, y) {
      k.fx.down(x, y, 16, 4);
      k.fx.shock(x, y, P.core, 2.6, 0.4);
      k.night = Math.max(k.night, 0.8);
    },
    fall(k, x, y) {
      k.fx.down(x, y, 18, 5);
      k.fx.shock(x, y, P.mid, 1.8, 0.3);
    },
  },
  finale({ k, t, a, v, ax, ay, vx }) {
    const { fx } = k,
      y = v.y / 1000,
      d = a.facing;
    if (AXES.includes(t as 16)) {
      fx.arc(ax + d * 0.9, ay + (t === AXES[0] ? 1.4 : 1.7), d, 1.8, t === AXES[0] ? -0.6 : 0.9, 'hush');
      fx.sand(vx, 1.2, 12, 1.4);
      least(k, 'shake', 0.18);
    }
    if (t < TURN && t % 8 === 0) fx.sand(vx, 2.2, 6, 1.6);
    if (t > GRIP && t < PART) {
      if (t % 3 === 0) fx.down(vx, y + 2.1, 1, 2);
      if (t < GRIP + 16) fx.dust(vx, 2, 1.4);
    }
    if (t > PART && t < FALL && t % 3 === 0) fx.trail(vx, y + 1, 'hush');
    if (t > FALL) {
      fx.trail(ax + d * 0.3, ay + 1, 'hush');
      fx.trail(ax, ay + 1.7, 'hush');
      if (t % 4 === 0) fx.down(vx + (t % 8 ? 1.4 : -1.4), 2.6, 2, 1);
      k.night = Math.max(k.night, 0.6);
    }
  },
  rite: {
    light: '#c8c0ff',
    sign(k, x) {
      k.fx.shock(x, 0.05, P.mid, 1.6, 0.6, true);
      k.fx.down(x, 2.2, 4, 1);
      k.night = Math.max(k.night, 0.5);
    },
    down(k, x) {
      still(k, x, 1.4);
    },
  },
};
export default show;
