import { least, type Desk } from '../../render/desk';
import { PALETTE } from '../../render/fx/pool';
import type { Act, Show } from '../../render/show';
import { span } from '../../render/units';
import { MEET, STINGS, TOSS, TREETOPS, WAIT } from './rules';

const P = PALETTE.honey;
/** A paw like a shovel leaves four furrows in the air. */
const furrow =
  (from: number, to: number) =>
  ({ k, n, rig, d }: Act) => {
    if (n >= from && n < to) k.fx.scrape(rig.foot, d, 'honey');
  };
const thud = (k: Desk, x: number, hard: number) => {
  k.fx.dust(x, Math.round(10 + 12 * hard), 1.2 + hard);
  k.fx.shock(x, 0.05, P.mid, 1.6 + 1.6 * hard, 0.36, true);
  least(k, 'shake', 0.1 + 0.2 * hard);
};
const slam = (k: Desk, x: number) => {
  thud(k, x, 1);
  k.fx.debris(x, 12);
  k.fx.wax(x, 0.4, 12, 0, 6);
  least(k, 'punch', 0.7);
};

export const bear: Show = {
  size: 1.1,
  jump: 9,
  land({ fx }, x) {
    fx.dust(x, 11, 1.2);
  },
  fall(k, x) {
    k.fx.dust(x, 18, 1.8);
    k.fx.debris(x, 6);
    least(k, 'shake', 0.2);
  },
  always({ k, w, f, x, y, d }) {
    // a few of them never go home
    if (w.sceneOn || f.state === 'ko' || w.tick % 70 !== (f.facing > 0 ? 0 : 35)) return;
    k.fx.swarm(x - d * 0.25, y + 1.1, 2, 1, 1.4, 0.35);
  },
  hush({ k, w, x, y }, u) {
    if (w.freeze % 5 === 0) k.fx.swarm(x, y + 1.6, 8, 1.6, 0.8);
    if (w.freeze % 9 === 0) k.fx.cell(x, y + 1.3, 0.5 + 0.7 * u, 0.4, true);
    least(k, 'night', 0.25 + 0.35 * u);
  },
  chain(k, e) {
    const x = e.x / 1000,
      y = e.y / 1000;
    k.fx.cell(x, y, e.heavy ? 0.7 : 0.4, 0.34, e.heavy);
    k.fx.wax(x, y, e.heavy ? 16 : 6, e.dir, e.heavy ? 8 : 5);
    if (!e.heavy) return;
    k.fx.debris(x, 12);
    k.fx.bloom(x, y, 14, 4, e.dir);
    least(k, 'punch', 1);
    least(k, 'shake', 0.34);
    k.hop(2.6);
  },
  moves: {
    heavy: furrow(-4, 1),
    sweep: furrow(-3, 5),
    cuff: furrow(-3, 1),
    bump({ k, n, x, d }) {
      if (!n) k.fx.shock(x + d * 0.7, 1.1, P.mid, 1.1, 0.22);
    },
    clap({ k, n, x, d }) {
      if (n) return;
      k.fx.shock(x + d * 1.4, 1.6, P.core, 1.9, 0.28);
      k.fx.cell(x + d * 1.4, 1.6, 0.4, 0.34, true);
      least(k, 'punch', 0.3);
    },
    stamp({ k, n, x, d }) {
      if (!n) thud(k, x + d * 0.8, 0.3);
    },
    crown({ k, n, x, d }) {
      if (!n) {
        thud(k, x + d * 1.2, 0.6);
        k.fx.debris(x + d * 1.2, 5);
      }
    },
    lift({ k, n, x, d }) {
      if (n === -2) k.fx.dust(x + d * 0.8, 8, 1.2);
    },
    shot({ k, n, rig }) {
      if (n === -5) k.fx.swarm(rig.hand.x, rig.hand.y, 12, 0.4, 0.4);
    },
    rush({ k, n, st, x, d }) {
      if (!n) thud(k, x - d * 0.3, 0.3);
      if (st === 1 && n % 4 === 0) {
        k.fx.dust(x - d * 0.4, 4, 1.2);
        least(k, 'shake', 0.05);
      }
    },
    lunge({ k, n, m, x, d }) {
      if (n < m.active && n % 5 === 0) k.fx.dust(x - d * 0.5, 5, 1.2);
    },
    rise({ k, n, x }) {
      if (n === -3) {
        thud(k, x, 0.4);
        k.fx.leaves(x, 1.2, 8, 3);
      }
    },
    dive({ k, w, st, x, y, f }) {
      if (st === 1 && f.y > 0 && w.tick % 3 === 0) k.fx.dust(x, 1, 0.8);
      if (st === 1 && f.y > 0 && w.tick % 4 === 0) k.fx.leaves(x, y + 1.4, 2, 2);
    },
    trick({ k, f, m, x }) {
      if (f.t === m.startup) {
        k.fx.dust(x, 8, 1.1);
        k.fx.leaves(x, 0.4, 8, 2);
      }
    },
    wake({ k, n, x, d }) {
      if (n !== 0) return;
      thud(k, x, 0.8);
      k.fx.cell(x + d * 0.9, 1.5, 0.5, 0.4, true);
      k.fx.spill(x + d * 0.8, 1.4, 16, 2.4, d);
      least(k, 'punch', 0.4);
    },
    super({ k, n, m, x, d, w }) {
      least(k, 'night', 0.4);
      if (n < 0) {
        if (w.tick % 3 === 0) k.fx.swarm(x, 2.2, 3, 1.4, 0.5);
        return;
      }
      const every = m.multi?.[1] ?? 9;
      if (n >= m.active || n % every) return;
      const i = n / every;
      thud(k, x + d * 0.7, 0.5 + 0.1 * i);
      for (let j = 0; j <= i; j++) {
        const at = x + d * (1.1 + j * 0.62);
        k.fx.cell(at, 0.5, 0.3 + 0.05 * j, 0.36);
        k.fx.debris(at, 3);
        k.fx.spill(at, 0.3, 4, 2);
        if (j > 2) k.fx.bloom(at, 0.3, 2, 2);
      }
    },
    comet({ k, st, x, y, w }) {
      if (st === 1 && w.tick % 2 === 0) k.fx.swarm(x, y + 1, 4, 1.2, 0.5);
    },
    crater({ k, f, x }) {
      if (f.t !== 1) return;
      slam(k, x);
      k.fx.crater(x, 'honey');
      for (const s of [-1, 1]) for (let i = 1; i < 5; i++) k.fx.cell(x + s * i * 0.62, 0.45, 0.38 - i * 0.04, 0.3 + i * 0.05);
      k.hop(2.2);
    },
    finale({ k, st, f, x, d, w }) {
      if (st === 1 && !f.touched && w.tick % 4 === 0) k.fx.dust(x - d * 0.4, 5, 1.3);
    },
  },
  cues: {
    squeeze(k, x, y) {
      k.fx.shock(x, y, P.mid, 1, 0.2);
      k.fx.dust(x, 3, 0.7);
      least(k, 'shake', 0.09);
      least(k, 'punch', 0.2);
    },
    topple(k, x) {
      k.fx.dust(x, 6, 1);
    },
    hug(k, x, y) {
      k.fx.shock(x, y, P.core, 1.4, 0.26);
      k.fx.cell(x, y, 0.5, 0.36);
      least(k, 'punch', 0.7);
      least(k, 'shake', 0.14);
    },
    toss(k, x) {
      thud(k, x, 0.8);
      k.fx.leaves(x, 1.4, 20, 5);
      k.fx.path(x, 1.4, x, 6.5, 0.8, 0.7);
      least(k, 'punch', 0.8);
    },
    swarm(k, x, y) {
      k.fx.swarm(x, y, 60, 0.8, 1.6);
      k.fx.cell(x, y, 0.6, 0.44, true);
    },
    ready(k, x) {
      k.fx.dust(x, 5, 0.9);
    },
    slam,
    crash(k, x) {
      slam(k, x);
      k.fx.crater(x, 'honey');
      k.fx.shock(x, 0.06, P.core, 5, 0.8, true);
      k.fx.cell(x, 0.7, 0.9, 0.7, true);
      k.fx.bloom(x, 0.4, 60, 6);
      k.fx.leaves(x, 0.4, 22, 5);
      k.fx.spill(x, 0.4, 30, 4);
      k.shake = 0.55;
      k.punch = 1;
      k.hop(3.4);
    },
  },
  finale({ k, t, vx, v, ax }) {
    const { fx } = k,
      vy = v.y / 1000 + 1.1;
    least(k, 'night', 0.35);
    if (t > TOSS + 12 && t < WAIT + 8) {
      // the whole hive goes up, and stays with him up there
      fx.beckon(vx, vy, 1.15, 0.35);
      if (t % 3 === 0) fx.swarm(vx, Math.max(1.6, vy - 1.6), 3, 0.9, 0.7);
    }
    if ((STINGS as readonly number[]).includes(t)) {
      fx.cell(vx, vy, 0.34, 0.3);
      fx.spill(vx, vy, 8, 1.8);
      least(k, 'shake', 0.08);
      least(k, 'punch', 0.25);
    }
    // where he will come down, the ground is already getting warm
    if (t > WAIT && t < MEET && t % 7 === 0) fx.cell(vx, 0.1 + 0.02 * (t - WAIT), 0.5, 0.4, true);
    if (t > MEET && t < MEET + 26 && t % 4 === 0) fx.bloom(vx + (Math.random() - 0.5) * 3, 0.3, 5, 2.4);
    if (t === WAIT) fx.path(vx, TREETOPS / 1000 + 1, vx, 0.6, 0.7, 0.5);
    if (t === MEET - 5) fx.dust(ax, 5, 1);
  },
  film({ t, v, ax, vx, d, far }) {
    const vy = v.y / 1000;
    if (t < TOSS) return { x: (ax + vx) / 2, y: 1.5, z: 5.6 * far, turn: d * 0.42, up: -0.3, rate: t < 2 ? 14 : 8 };
    if (t < TOSS + 16) return { x: vx, y: 1.6 + vy * 0.72, z: 8.2 * far, turn: d * 0.16, up: -1.5, rate: 14 };
    if (t < WAIT) return { x: vx, y: 1.3 + vy, z: 6.4 * far, turn: d * (0.1 - span(t, [42, 84, 999, 1000]) * 0.9), up: -0.7, rate: 9 };
    if (t < MEET - 8) return { x: (ax + vx) / 2, y: 1.7 + vy * 0.12, z: 6 * far, turn: d * -0.5, up: 0.4, rate: 10 };
    return { x: vx, y: 1.45, z: 7.6 * far, turn: d * 0.12, up: -0.4, rate: 17 };
  },
  pause: { attack: [0.6, 1.4, 5.8], form: [0.3, 1.6, 6.6], air: 0.8, super: [1.6, 5.6] },
  rite: {
    light: '#ffe2a0',
    // one cell after another, and in the last of them it is already morning
    sign(k, x, t) {
      const n = Math.floor(t / 14) % 7,
        a = (n / 6) * Math.PI * 2;
      const r = n ? 1.35 : 0;
      k.fx.cell(x + Math.cos(a) * r, 1.4 + Math.sin(a) * r, 0.62, 0.7);
      k.fx.swarm(x, 1.5, 5, 2.2, 1);
      k.fx.bloom(x, 0.2, 4, 2);
      k.fx.shock(x, 0.05, P.mid, 1.4, 0.3, true);
    },
    down(k, x) {
      k.fx.dust(x, 24, 2);
      k.fx.bloom(x, 0.3, 24, 4);
      least(k, 'shake', 0.18);
    },
  },
};
